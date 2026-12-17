/**
 * Impor konten tervalidasi ke DB (docs/ARSITEKTUR.md §4). Idempoten:
 * - soal baru → `perlu_ditinjau`
 * - isi berubah → versi naik; soal `terverifikasi` kembali `perlu_ditinjau`
 * - soal `ditolak` tidak ditimpa
 * - bendera selalu diperbarui dari hasil validasi terbaru
 * Semua dalam satu transaksi; `dryRun` menghitung hasil lalu membatalkan transaksi.
 */
import { createHash } from "node:crypto";
import { eq, inArray, isNotNull, sql } from "drizzle-orm";
import { importRun, jabatan, kartu, materi, soal, topik } from "./schema";
import { seedDasar } from "./seed";
import type { Db } from "./types";
import type { KisiKisi, PengaturanSeleksi, SoalKonten } from "@/lib/content/schema";
import type { LaporanValidasi } from "@/lib/content/validasi";

export type HasilImpor = {
  baru: number;
  diperbarui: number;
  kembaliDitinjau: number;
  tetap: number;
  dilewatiDitolak: number;
  ditolakValidasi: number;
  materi: { baru: number; diperbarui: number };
  kartu: { baru: number; diperbarui: number };
  jabatan: { baru: number; diperbarui: number };
  tidakAdaDiKonten: number;
  log: string[];
};

/** JSON dengan kunci terurut, agar hash tidak bergantung urutan properti. */
export function jsonStabil(nilai: unknown): string {
  if (Array.isArray(nilai)) return `[${nilai.map(jsonStabil).join(",")}]`;
  if (nilai && typeof nilai === "object") {
    const entri = Object.entries(nilai as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entri.map(([k, v]) => `${JSON.stringify(k)}:${jsonStabil(v)}`).join(",")}}`;
  }
  return JSON.stringify(nilai);
}

export const hash = (nilai: unknown) =>
  createHash("sha256").update(jsonStabil(nilai)).digest("hex");

/** Hash isi soal yang dilihat peserta. `periksa` & `hitung` tidak ikut: mengubahnya tidak memicu tinjau ulang. */
export function hashSoal(s: SoalKonten): string {
  const { periksa: _p, hitung: _h, ...isi } = s;
  return hash(isi);
}

class BatalkanDryRun extends Error {
  constructor(readonly hasil: HasilImpor) {
    super("dry-run");
  }
}

export async function imporKonten(
  db: Db,
  input: {
    kisiKisi: KisiKisi;
    seleksi: PengaturanSeleksi;
    laporan: LaporanValidasi;
    berkas: string[];
  },
  { dryRun = false }: { dryRun?: boolean } = {},
): Promise<HasilImpor> {
  const { kisiKisi, seleksi, laporan } = input;
  const hasil: HasilImpor = {
    baru: 0,
    diperbarui: 0,
    kembaliDitinjau: 0,
    tetap: 0,
    dilewatiDitolak: 0,
    ditolakValidasi: new Set(
      laporan.temuan.filter((t) => t.tingkat === "galat" && t.id).map((t) => t.id),
    ).size,
    materi: { baru: 0, diperbarui: 0 },
    kartu: { baru: 0, diperbarui: 0 },
    jabatan: { baru: 0, diperbarui: 0 },
    tidakAdaDiKonten: 0,
    log: [],
  };

  try {
    await db.transaction(async (tx) => {
      const mulai = new Date();
      await seedDasar(tx as unknown as Db, kisiKisi, seleksi);

      // ── Topik resmi & subtopik turunan ──────────────────────────────────────
      const topikResmi = await tx
        .select({ id: topik.id, subtes: topik.subtesKode, slug: topik.slug })
        .from(topik)
        .where(eq(topik.resmi, true));
      const idTopik = new Map(topikResmi.map((t) => [`${t.subtes}/${t.slug}`, t.id]));

      for (const st of kisiKisi.subtopik) {
        const parentId = idTopik.get(`${st.subtes}/${st.topik}`)!;
        // Slug subtopik unik per subtes (indeks topik_subtes_slug_uq); status tidak pernah turun.
        await tx
          .insert(topik)
          .values({
            subtesKode: st.subtes,
            parentId,
            slug: st.slug,
            nama: st.nama,
            resmi: false,
            status: st.status,
          })
          .onConflictDoUpdate({
            target: [topik.subtesKode, topik.slug],
            set: {
              nama: sql`excluded.nama`,
              parentId: sql`excluded.parent_id`,
              status: sql`CASE WHEN ${topik.status} = 'disetujui' THEN 'disetujui'::status_konten ELSE excluded.status END`,
            },
          });
      }
      const subtopik = await tx
        .select({ id: topik.id, subtes: topik.subtesKode, slug: topik.slug })
        .from(topik)
        .where(isNotNull(topik.parentId));
      const idSubtopik = new Map(subtopik.map((t) => [`${t.subtes}/${t.slug}`, t.id]));

      // ── Jabatan ─────────────────────────────────────────────────────────────
      for (const { jabatan: j } of laporan.jabatan) {
        const nilai = {
          slug: j.slug,
          nama: j.nama,
          uraian: j.uraian,
          kompetensi: j.kompetensi,
          jumlahSoal: j.dominanHitung
            ? seleksi.skb.jumlahSoalDominanHitung
            : seleksi.skb.jumlahSoalLainnya,
          durasiMenit: seleksi.skb.durasiMenit,
          contentHash: hash(j),
        };
        const [ada] = await tx
          .select({ hash: jabatan.contentHash })
          .from(jabatan)
          .where(eq(jabatan.slug, j.slug));
        if (!ada) {
          await tx.insert(jabatan).values(nilai);
          hasil.jabatan.baru++;
        } else if (ada.hash !== nilai.contentHash) {
          await tx.update(jabatan).set(nilai).where(eq(jabatan.slug, j.slug));
          hasil.jabatan.diperbarui++;
        }
      }
      const idJabatan = new Map(
        (await tx.select({ id: jabatan.id, slug: jabatan.slug }).from(jabatan)).map((j) => [
          j.slug,
          j.id,
        ]),
      );

      // ── Soal ────────────────────────────────────────────────────────────────
      const idKonten = laporan.soal.map((s) => s.soal.id);
      const lama = new Map(
        idKonten.length
          ? (
              await tx
                .select({
                  id: soal.id,
                  hash: soal.contentHash,
                  status: soal.status,
                  versi: soal.versi,
                })
                .from(soal)
                .where(inArray(soal.id, idKonten))
            ).map((r) => [r.id, r])
          : [],
      );

      for (const { soal: s, batch } of laporan.soal) {
        const contentHash = hashSoal(s);
        const bendera = laporan.bendera.get(s.id) ?? [];
        const isi = {
          subtesKode: s.subtes,
          topikId: s.topik ? (idTopik.get(`${s.subtes}/${s.topik}`) ?? null) : null,
          subtopikId: s.subtopik ? (idSubtopik.get(`${s.subtes}/${s.subtopik}`) ?? null) : null,
          jabatanId: s.jabatan ? (idJabatan.get(s.jabatan) ?? null) : null,
          kesulitan: s.kesulitan,
          tipe: s.tipe,
          pertanyaan: s.pertanyaan,
          figur: s.figur ?? null,
          opsi: s.opsi,
          kunci: s.kunci ?? null,
          pembahasan: {
            langkah: s.pembahasan.langkah,
            rumusCepat: s.pembahasan.rumusCepat ?? null,
            trik: s.pembahasan.trik ?? null,
            alasanBobot: s.pembahasan.alasanBobot ?? null,
          },
          versiSederhana: s.versiSederhana,
          dibuatAi: true,
          modelAi: batch.dibuat.model,
          batch: batch.batch,
          contentHash,
        };
        const r = lama.get(s.id);

        if (!r) {
          await tx.insert(soal).values({ id: s.id, ...isi, bendera, status: "perlu_ditinjau" });
          hasil.baru++;
        } else if (r.status === "ditolak") {
          if (r.hash !== contentHash) {
            hasil.dilewatiDitolak++;
            hasil.log.push(`${s.id}: berstatus ditolak, perubahan isi diabaikan`);
          }
          await tx.update(soal).set({ bendera }).where(eq(soal.id, s.id));
        } else if (r.hash === contentHash) {
          await tx.update(soal).set({ bendera }).where(eq(soal.id, s.id));
          hasil.tetap++;
        } else {
          const kembali = r.status === "terverifikasi";
          await tx
            .update(soal)
            .set({
              ...isi,
              bendera,
              versi: r.versi + 1,
              ...(kembali
                ? { status: "perlu_ditinjau" as const, ditinjauOleh: null, ditinjauPada: null }
                : {}),
            })
            .where(eq(soal.id, s.id));
          if (kembali) {
            hasil.kembaliDitinjau++;
            hasil.log.push(`${s.id}: isi berubah, kembali perlu ditinjau (versi ${r.versi + 1})`);
          } else {
            hasil.diperbarui++;
          }
        }
      }

      const [{ n: jumlahDb }] = await tx.select({ n: sql<number>`count(*)::int` }).from(soal);
      hasil.tidakAdaDiKonten = jumlahDb - idKonten.length;
      if (hasil.tidakAdaDiKonten > 0) {
        hasil.log.push(
          `${hasil.tidakAdaDiKonten} soal ada di DB tetapi tidak di content/ (tidak dihapus)`,
        );
      }

      // ── Materi & kartu (konten berubah → kembali draf) ──────────────────────
      for (const { materi: m } of laporan.materi) {
        const topikId = idTopik.get(`${m.subtes}/${m.topik}`)!;
        const h = hash({ ringkasan: m.ringkasan, versiSederhana: m.versiSederhana });
        const [ada] = await tx
          .select({ hash: materi.contentHash })
          .from(materi)
          .where(eq(materi.topikId, topikId));
        if (!ada) {
          await tx.insert(materi).values({
            topikId,
            ringkasan: m.ringkasan,
            versiSederhana: m.versiSederhana,
            contentHash: h,
          });
          hasil.materi.baru++;
        } else if (ada.hash !== h) {
          await tx
            .update(materi)
            .set({
              ringkasan: m.ringkasan,
              versiSederhana: m.versiSederhana,
              contentHash: h,
              status: "draf",
            })
            .where(eq(materi.topikId, topikId));
          hasil.materi.diperbarui++;
        }

        for (const k of m.kartu) {
          const hk = hash({ depan: k.depan, belakang: k.belakang });
          const [adaK] = await tx
            .select({ hash: kartu.contentHash })
            .from(kartu)
            .where(eq(kartu.id, k.id));
          if (!adaK) {
            await tx
              .insert(kartu)
              .values({ id: k.id, topikId, depan: k.depan, belakang: k.belakang, contentHash: hk });
            hasil.kartu.baru++;
          } else if (adaK.hash !== hk) {
            await tx
              .update(kartu)
              .set({
                topikId,
                depan: k.depan,
                belakang: k.belakang,
                contentHash: hk,
                status: "draf",
              })
              .where(eq(kartu.id, k.id));
            hasil.kartu.diperbarui++;
          }
        }
      }

      if (dryRun) throw new BatalkanDryRun(hasil);

      await tx.insert(importRun).values({
        mulai,
        selesai: new Date(),
        file: input.berkas,
        baru: hasil.baru,
        diperbarui: hasil.diperbarui,
        kembaliDitinjau: hasil.kembaliDitinjau,
        ditolak: hasil.ditolakValidasi,
        log: hasil.log,
      });
    });
  } catch (e) {
    if (e instanceof BatalkanDryRun) return e.hasil;
    throw e;
  }
  return hasil;
}
