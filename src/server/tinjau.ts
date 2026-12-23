/**
 * Tinjauan soal oleh admin. Setiap fungsi memeriksa peran (pastikanAdmin) dan mencatat ke audit_log.
 * Edit di sini hanya mengubah DB; contentHash berkas tidak diubah, sehingga impor ulang dari
 * berkas yang sama tidak menimpa edit (lihat docs/ARSITEKTUR.md §4).
 */
import { and, asc, desc, eq, isNull, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { auditLog, importRun, jabatan, laporanSoal, soal, subtes, topik } from "@/db/schema";
import type { Db } from "@/db/types";
import { isiSoalSchema, type IsiSoal } from "@/lib/content/schema";
import { pastikanAdmin, type Pengguna } from "./akses";

type Aktor = Pick<Pengguna, "id" | "role">;
type Status = "perlu_ditinjau" | "terverifikasi" | "ditolak";

export const filterTinjau = z.object({
  status: z.enum(["perlu_ditinjau", "terverifikasi", "ditolak"]).default("perlu_ditinjau"),
  subtes: z.enum(["TWK", "TIU", "TKP", "SKB"]).optional(),
  topik: z.uuid().optional(),
  jabatan: z.uuid().optional(),
  kesulitan: z.enum(["mudah", "sedang", "sulit"]).optional(),
  bendera: z.enum(["ada", "tidak"]).optional(),
});
export type FilterTinjau = z.infer<typeof filterTinjau>;

/** Antrean: soal berbendera di atas, lalu yang terlama. */
export async function antreanTinjau(db: Db, aktor: Aktor, f: FilterTinjau) {
  pastikanAdmin(aktor);
  const syarat: SQL[] = [eq(soal.status, f.status)];
  if (f.subtes) syarat.push(eq(soal.subtesKode, f.subtes));
  if (f.topik) syarat.push(eq(soal.topikId, f.topik));
  if (f.jabatan) syarat.push(eq(soal.jabatanId, f.jabatan));
  if (f.kesulitan) syarat.push(eq(soal.kesulitan, f.kesulitan));
  if (f.bendera === "ada") syarat.push(sql`cardinality(${soal.bendera}) > 0`);
  if (f.bendera === "tidak") syarat.push(sql`cardinality(${soal.bendera}) = 0`);
  const laporanTerbuka = sql<number>`(select count(*)::int from ${laporanSoal} where ${laporanSoal.soalId} = ${soal.id} and ${laporanSoal.selesaiPada} is null)`;
  return db
    .select({
      id: soal.id,
      subtes: soal.subtesKode,
      // Soal SKB tidak punya topik: tampilkan nama jabatannya.
      topik: sql<string | null>`coalesce(${topik.nama}, ${jabatan.nama})`,
      kesulitan: soal.kesulitan,
      pertanyaan: soal.pertanyaan,
      bendera: soal.bendera,
      laporan: laporanTerbuka,
    })
    .from(soal)
    .leftJoin(topik, eq(topik.id, soal.topikId))
    .leftJoin(jabatan, eq(jabatan.id, soal.jabatanId))
    .where(and(...syarat))
    .orderBy(
      desc(sql`(cardinality(${soal.bendera}) > 0 or ${laporanTerbuka} > 0)`),
      asc(soal.createdAt),
      asc(soal.id),
    )
    .limit(300);
}

export async function ambilSoalAdmin(db: Db, aktor: Aktor, id: string) {
  pastikanAdmin(aktor);
  const [s] = await db
    .select({ soal, topikNama: topik.nama, jabatanNama: jabatan.nama, subtesNama: subtes.nama })
    .from(soal)
    .leftJoin(topik, eq(topik.id, soal.topikId))
    .leftJoin(jabatan, eq(jabatan.id, soal.jabatanId))
    .innerJoin(subtes, eq(subtes.kode, soal.subtesKode))
    .where(eq(soal.id, id));
  if (!s) return null;
  const laporan = await db
    .select()
    .from(laporanSoal)
    .where(and(eq(laporanSoal.soalId, id), isNull(laporanSoal.selesaiPada)))
    .orderBy(desc(laporanSoal.dibuatPada));
  return {
    ...s.soal,
    topikNama: s.topikNama ?? s.jabatanNama,
    subtesNama: s.subtesNama,
    laporan,
  };
}

async function ubahStatus(
  db: Db,
  aktor: Aktor,
  id: string,
  status: Status,
  alasanTolak: string | null,
  aksi: string,
) {
  const [r] = await db
    .update(soal)
    .set({ status, ditinjauOleh: aktor.id, ditinjauPada: new Date(), alasanTolak })
    .where(eq(soal.id, id))
    .returning({ id: soal.id });
  if (!r) throw new Error("Soal tidak ditemukan");
  await db.insert(auditLog).values({
    actorId: aktor.id,
    aksi,
    target: id,
    meta: alasanTolak ? { alasan: alasanTolak } : null,
  });
}

export async function setujuiSoal(db: Db, aktor: Aktor, id: string) {
  pastikanAdmin(aktor);
  await ubahStatus(db, aktor, id, "terverifikasi", null, "soal.setujui");
}

export const alasanTolak = z.string().trim().min(5, "Alasan minimal 5 karakter").max(500);

export async function tolakSoal(db: Db, aktor: Aktor, id: string, alasan: string) {
  pastikanAdmin(aktor);
  await ubahStatus(db, aktor, id, "ditolak", alasanTolak.parse(alasan), "soal.tolak");
}

/** Mengubah isi soal; bila `setujui`, sekaligus menandai terverifikasi. */
export async function editSoal(
  db: Db,
  aktor: Aktor,
  id: string,
  isi: Omit<IsiSoal, "subtes" | "tipe">,
  setujui: boolean,
) {
  pastikanAdmin(aktor);
  const [lama] = await db.select().from(soal).where(eq(soal.id, id));
  if (!lama) throw new Error("Soal tidak ditemukan");
  // Soal figural: gambar, teks alternatif opsi, dan kunci berasal dari generator, tidak disunting.
  const tetap =
    lama.tipe === "figural" ? { opsi: lama.opsi, kunci: lama.kunci as IsiSoal["kunci"] } : {};
  const v = isiSoalSchema.parse({ ...isi, ...tetap, subtes: lama.subtesKode, tipe: lama.tipe });
  const baru = {
    kesulitan: v.kesulitan,
    pertanyaan: v.pertanyaan,
    opsi: v.opsi,
    kunci: v.tipe === "tkp_berbobot" ? null : (v.kunci ?? null),
    pembahasan: v.pembahasan,
    versiSederhana: v.versiSederhana,
  };
  await db
    .update(soal)
    .set({
      ...baru,
      versi: lama.versi + 1,
      ...(setujui
        ? {
            status: "terverifikasi" as const,
            ditinjauOleh: aktor.id,
            ditinjauPada: new Date(),
            alasanTolak: null,
          }
        : {}),
    })
    .where(eq(soal.id, id));
  const sebelum = {
    kesulitan: lama.kesulitan,
    pertanyaan: lama.pertanyaan,
    opsi: lama.opsi,
    kunci: lama.kunci,
    pembahasan: lama.pembahasan,
    versiSederhana: lama.versiSederhana,
  };
  await db.insert(auditLog).values({
    actorId: aktor.id,
    aksi: setujui ? "soal.edit-setujui" : "soal.edit",
    target: id,
    meta: { sebelum, sesudah: baru },
  });
}

// ─── Laporan peserta ─────────────────────────────────────────────────────────
export async function daftarLaporan(db: Db, aktor: Aktor, terbuka = true) {
  pastikanAdmin(aktor);
  return db
    .select({
      id: laporanSoal.id,
      soalId: laporanSoal.soalId,
      alasan: laporanSoal.alasan,
      dibuatPada: laporanSoal.dibuatPada,
      selesaiPada: laporanSoal.selesaiPada,
      pertanyaan: soal.pertanyaan,
      status: soal.status,
    })
    .from(laporanSoal)
    .innerJoin(soal, eq(soal.id, laporanSoal.soalId))
    .where(terbuka ? isNull(laporanSoal.selesaiPada) : sql`${laporanSoal.selesaiPada} is not null`)
    .orderBy(desc(laporanSoal.dibuatPada))
    .limit(300);
}

export async function selesaikanLaporan(db: Db, aktor: Aktor, id: string) {
  pastikanAdmin(aktor);
  const [r] = await db
    .update(laporanSoal)
    .set({ selesaiPada: new Date() })
    .where(and(eq(laporanSoal.id, id), isNull(laporanSoal.selesaiPada)))
    .returning({ id: laporanSoal.id, soalId: laporanSoal.soalId });
  if (!r) return;
  await db.insert(auditLog).values({
    actorId: aktor.id,
    aksi: "laporan.selesai",
    target: r.id,
    meta: { soalId: r.soalId },
  });
}

// ─── Impor & cakupan ─────────────────────────────────────────────────────────
export async function riwayatImpor(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  return db.select().from(importRun).orderBy(desc(importRun.mulai)).limit(50);
}

export type SelCakupan = { perlu_ditinjau: number; terverifikasi: number; ditolak: number };

/** Jumlah soal per topik × kesulitan × status (semua topik resmi tampil, termasuk yang kosong). */
export async function petaCakupan(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  const daftarTopik = await db
    .select({ id: topik.id, subtes: topik.subtesKode, nama: topik.nama, urutan: topik.urutan })
    .from(topik)
    .where(isNull(topik.parentId))
    .orderBy(asc(topik.subtesKode), asc(topik.urutan), asc(topik.nama));
  const hitung = await db
    .select({
      topikId: soal.topikId,
      kesulitan: soal.kesulitan,
      status: soal.status,
      n: sql<number>`count(*)::int`,
    })
    .from(soal)
    .groupBy(soal.topikId, soal.kesulitan, soal.status);

  const kosong = (): SelCakupan => ({ perlu_ditinjau: 0, terverifikasi: 0, ditolak: 0 });
  const peta = new Map(
    daftarTopik.map((t) => [t.id, { mudah: kosong(), sedang: kosong(), sulit: kosong() }]),
  );
  for (const h of hitung) {
    const baris = h.topikId ? peta.get(h.topikId) : undefined;
    if (baris) baris[h.kesulitan][h.status] = h.n;
  }
  return daftarTopik.map((t) => ({ ...t, sel: peta.get(t.id)! }));
}
