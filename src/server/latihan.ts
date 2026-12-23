/**
 * Latihan per topik (US-08). Semua fungsi menerima pengguna dari sesi (requireUser) dan hanya
 * membaca/menulis data miliknya. Kunci, bobot, dan pembahasan baru dikirim SETELAH menjawab.
 * Soal `ditolak` tidak pernah tampil; soal `perlu_ditinjau` tampil berlabel.
 */
import { and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { jabatan, jawabanLatihan, laporanSoal, soal, subtes, topik } from "@/db/schema";
import type { Db } from "@/db/types";
import { pilihSoalLatihan } from "@/lib/latihan/pilih";
import { skorJawaban } from "@/lib/penilaian/skor";
import { tampilanDari } from "@/lib/figural/model";
import type { Pengguna } from "./akses";
import { catatAktivitas, zonaPengguna } from "./aktivitas";

type Aktor = Pick<Pengguna, "id">;
const HURUF = ["A", "B", "C", "D", "E"] as const;
export const SUBTES_LATIHAN = ["TWK", "TIU", "TKP"] as const;
export type SubtesLatihan = (typeof SUBTES_LATIHAN)[number];

const tampilDiLatihan = ne(soal.status, "ditolak");

/**
 * Soal yang sedang dipakai di simulasi BERJALAN milik pengguna tidak boleh muncul/dinilai di
 * latihan, karena latihan membuka kunci dan pembahasan (aturan: kunci simulasi tidak dikirim
 * sebelum sesi selesai).
 */
const bukanSoalSimulasiBerjalan = (userId: string) =>
  sql`not exists (
    select 1 from sesi_simulasi ss
    where ss.user_id = ${userId} and ss.status = 'berjalan' and "soal"."id" = any(ss.soal_ids)
  )`;

/** Daftar topik resmi per subtes beserta jumlah soal tersedia dan yang sudah pernah dijawab. */
export async function daftarTopikLatihan(db: Db, aktor: Aktor) {
  const daftar = await db
    .select({ id: topik.id, subtes: topik.subtesKode, slug: topik.slug, nama: topik.nama })
    .from(topik)
    .where(and(isNull(topik.parentId), inArray(topik.subtesKode, [...SUBTES_LATIHAN])))
    .orderBy(asc(topik.subtesKode), asc(topik.urutan), asc(topik.nama));
  const hitung = await db
    .select({
      topikId: soal.topikId,
      total: sql<number>`count(*)::int`,
      dijawab: sql<number>`count(*) filter (where exists (
        select 1 from jawaban_latihan j where j.soal_id = "soal"."id" and j.user_id = ${aktor.id}
      ))::int`,
    })
    .from(soal)
    .where(tampilDiLatihan)
    .groupBy(soal.topikId);
  const peta = new Map(hitung.map((h) => [h.topikId, h]));
  return daftar.map((t) => ({
    ...t,
    total: peta.get(t.id)?.total ?? 0,
    dijawab: peta.get(t.id)?.dijawab ?? 0,
  }));
}

export async function ambilTopikLatihan(db: Db, subtesKode: string, slug: string) {
  const [t] = await db
    .select({
      id: topik.id,
      subtes: topik.subtesKode,
      subtesNama: subtes.nama,
      slug: topik.slug,
      nama: topik.nama,
    })
    .from(topik)
    .innerJoin(subtes, eq(subtes.kode, topik.subtesKode))
    .where(and(eq(topik.subtesKode, subtesKode), eq(topik.slug, slug), isNull(topik.parentId)))
    .limit(1);
  return t && (SUBTES_LATIHAN as readonly string[]).includes(t.subtes) ? t : null;
}

/** Sumber soal: satu topik SKD (`topikId`) atau satu jabatan SKB (`jabatanId`). */
export const permintaanSoal = z
  .object({
    topikId: z.uuid().optional(),
    jabatanId: z.uuid().optional(),
    kesulitan: z.enum(["mudah", "sedang", "sulit"]).optional(),
    kecuali: z.array(z.string().max(120)).max(50).default([]),
  })
  .refine((p) => Boolean(p.topikId) !== Boolean(p.jabatanId), {
    message: "Pilih satu topik atau satu jabatan",
  });

/** Soal berikutnya TANPA kunci/bobot/pembahasan. Null bila topik belum punya soal. */
export async function soalLatihanBerikutnya(
  db: Db,
  aktor: Aktor,
  input: z.input<typeof permintaanSoal>,
) {
  const p = permintaanSoal.parse(input);
  const syarat = [
    tampilDiLatihan,
    p.topikId
      ? eq(soal.topikId, p.topikId)
      : and(
          eq(soal.jabatanId, p.jabatanId!),
          // Peserta hanya berlatih soal jabatan yang sudah disetujui admin.
          sql`exists (select 1 from jabatan jb where jb.id = "soal"."jabatan_id" and jb.status = 'disetujui')`,
        )!,
    bukanSoalSimulasiBerjalan(aktor.id),
  ];
  if (p.kesulitan) syarat.push(eq(soal.kesulitan, p.kesulitan));
  const kandidat = await db
    .select({
      id: soal.id,
      kaliDijawab: sql<number>`(select count(*) from jawaban_latihan j where j.soal_id = "soal"."id" and j.user_id = ${aktor.id})::int`,
    })
    .from(soal)
    .where(and(...syarat));
  const id = pilihSoalLatihan(kandidat, p.kecuali);
  if (!id) return null;
  const [s] = await db
    .select({
      id: soal.id,
      subtesNama: subtes.nama,
      // Soal SKB tidak punya topik: tampilkan nama jabatannya.
      topikNama: sql<string | null>`coalesce(${topik.nama}, ${jabatan.nama})`,
      kesulitan: soal.kesulitan,
      status: soal.status,
      pertanyaan: soal.pertanyaan,
      opsi: soal.opsi,
      figur: soal.figur,
    })
    .from(soal)
    .innerJoin(subtes, eq(subtes.kode, soal.subtesKode))
    .leftJoin(topik, eq(topik.id, soal.topikId))
    .leftJoin(jabatan, eq(jabatan.id, soal.jabatanId))
    .where(eq(soal.id, id));
  return {
    ...s,
    status: s.status as "perlu_ditinjau" | "terverifikasi",
    opsi: s.opsi.map(({ k, teks }) => ({ k, teks })),
    figur: tampilanDari(s.figur),
    sudahPernah: kandidat.find((k) => k.id === id)!.kaliDijawab > 0,
  };
}
export type SoalLatihan = NonNullable<Awaited<ReturnType<typeof soalLatihanBerikutnya>>>;

export const inputJawab = z.object({ soalId: z.string().min(1).max(120), pilihan: z.enum(HURUF) });

/** Mencatat jawaban + aktivitas harian, lalu mengembalikan skor, kunci/bobot, dan pembahasan. */
export async function jawabLatihan(
  db: Db,
  aktor: Aktor,
  input: z.input<typeof inputJawab>,
  sekarang = new Date(),
) {
  const { soalId, pilihan } = inputJawab.parse(input);
  const [s] = await db
    .select({
      id: soal.id,
      tipe: soal.tipe,
      kunci: soal.kunci,
      opsi: soal.opsi,
      pembahasan: soal.pembahasan,
      versiSederhana: soal.versiSederhana,
    })
    .from(soal)
    .where(and(eq(soal.id, soalId), tampilDiLatihan, bukanSoalSimulasiBerjalan(aktor.id)));
  if (!s) throw new Error("Soal tidak tersedia");
  const skor = skorJawaban(s, pilihan);
  const zona = await zonaPengguna(db, aktor.id);
  await db.transaction(async (tx) => {
    await tx
      .insert(jawabanLatihan)
      .values({ userId: aktor.id, soalId, pilihan, skor, dijawabPada: sekarang });
    await catatAktivitas(tx, aktor.id, sekarang, 1, zona);
  });
  return {
    soalId,
    pilihan,
    skor,
    benar: skor === 5,
    tipe: s.tipe,
    kunci: s.kunci,
    opsi: s.opsi,
    pembahasan: s.pembahasan,
    versiSederhana: s.versiSederhana,
  };
}
export type HasilJawab = Awaited<ReturnType<typeof jawabLatihan>>;

export const inputLaporan = z.object({
  soalId: z.string().min(1).max(120),
  alasan: z
    .string()
    .trim()
    .min(5, "Jelaskan masalahnya minimal 5 karakter")
    .max(500, "Maksimal 500 karakter"),
});

/** Laporan soal ke antrean admin. Satu laporan terbuka per pengguna per soal. */
export async function laporkanSoal(db: Db, aktor: Aktor, input: z.input<typeof inputLaporan>) {
  const { soalId, alasan } = inputLaporan.parse(input);
  const [ada] = await db
    .select({ id: soal.id })
    .from(soal)
    .where(and(eq(soal.id, soalId), tampilDiLatihan));
  if (!ada) throw new Error("Soal tidak tersedia");
  const [terbuka] = await db
    .select({ id: laporanSoal.id })
    .from(laporanSoal)
    .where(
      and(
        eq(laporanSoal.soalId, soalId),
        eq(laporanSoal.userId, aktor.id),
        isNull(laporanSoal.selesaiPada),
      ),
    );
  if (terbuka) return { baru: false };
  await db.insert(laporanSoal).values({ soalId, userId: aktor.id, alasan });
  return { baru: true };
}
