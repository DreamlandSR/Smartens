/**
 * Admin kisi-kisi (US-04): kelengkapan konten per topik resmi, subtopik turunan (setujui/ubah
 * nama), dan soal tanpa versi sederhana. Topik resmi berasal dari Kepmen dan tidak diubah di sini.
 */
import { and, asc, eq, isNotNull, isNull, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { auditLog, jabatan, kartu, materi, soal, subtes, topik } from "@/db/schema";
import type { Db } from "@/db/types";
import { pastikanAdmin, type Pengguna } from "./akses";

type Aktor = Pick<Pengguna, "id" | "role">;

const tanpaVersiSederhana = sql`(${soal.versiSederhana} is null or btrim(${soal.versiSederhana}) = '')`;

/** Kelengkapan konten tiap topik resmi: soal, versi sederhana, materi, kartu. */
export async function kelengkapanKonten(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  const [topikRows, soalRows, materiRows, kartuRows] = await Promise.all([
    db
      .select({
        id: topik.id,
        subtes: topik.subtesKode,
        slug: topik.slug,
        nama: topik.nama,
        kelompok: topik.kelompok,
      })
      .from(topik)
      .innerJoin(subtes, eq(subtes.kode, topik.subtesKode))
      .where(and(eq(topik.resmi, true), isNull(topik.parentId)))
      .orderBy(asc(subtes.urutan), asc(topik.urutan)),
    db
      .select({
        topikId: soal.topikId,
        total: sql<number>`count(*)::int`,
        terverifikasi: sql<number>`count(*) filter (where ${soal.status} = 'terverifikasi')::int`,
        tanpaVs: sql<number>`count(*) filter (where ${tanpaVersiSederhana})::int`,
      })
      .from(soal)
      .where(ne(soal.status, "ditolak"))
      .groupBy(soal.topikId),
    db.select({ topikId: materi.topikId, status: materi.status }).from(materi),
    db
      .select({
        topikId: kartu.topikId,
        total: sql<number>`count(*)::int`,
        draf: sql<number>`count(*) filter (where ${kartu.status} = 'draf')::int`,
      })
      .from(kartu)
      .groupBy(kartu.topikId),
  ]);

  return topikRows.map((t) => {
    const s = soalRows.find((x) => x.topikId === t.id);
    const m = materiRows.find((x) => x.topikId === t.id);
    const k = kartuRows.find((x) => x.topikId === t.id);
    const kurang: string[] = [];
    if (!s) kurang.push("belum ada soal");
    else if (s.terverifikasi === 0) kurang.push("belum ada soal terverifikasi");
    if (s && s.tanpaVs > 0) kurang.push(`${s.tanpaVs} soal tanpa versi sederhana`);
    if (!m) kurang.push("materi belum ada");
    else if (m.status === "draf") kurang.push("materi masih draf");
    if (!k) kurang.push("belum ada kartu hafalan");
    return {
      ...t,
      soal: s?.total ?? 0,
      terverifikasi: s?.terverifikasi ?? 0,
      tanpaVersiSederhana: s?.tanpaVs ?? 0,
      materi: m?.status ?? null,
      kartu: k?.total ?? 0,
      kartuDraf: k?.draf ?? 0,
      kurang,
    };
  });
}
export type BarisKelengkapan = Awaited<ReturnType<typeof kelengkapanKonten>>[number];

/** Soal (bukan ditolak) tanpa versi sederhana, untuk dilengkapi lewat form edit. */
export async function soalTanpaVersiSederhana(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  return db
    .select({
      id: soal.id,
      subtes: soal.subtesKode,
      // Soal SKB tidak punya topik: tampilkan nama jabatannya.
      topik: sql<string | null>`coalesce(${topik.nama}, ${jabatan.nama})`,
      status: soal.status,
    })
    .from(soal)
    .leftJoin(topik, eq(topik.id, soal.topikId))
    .leftJoin(jabatan, eq(jabatan.id, soal.jabatanId))
    .where(and(ne(soal.status, "ditolak"), tanpaVersiSederhana))
    .orderBy(asc(soal.id))
    .limit(100);
}

/** Subtopik turunan (bukan teks resmi) beserta topik induk dan jumlah soalnya. */
export async function daftarSubtopik(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  const induk = alias(topik, "induk");
  return db
    .select({
      id: topik.id,
      subtes: topik.subtesKode,
      slug: topik.slug,
      nama: topik.nama,
      status: topik.status,
      induk: induk.nama,
      jumlahSoal: sql<number>`(select count(*)::int from ${soal} where ${soal.subtopikId} = ${topik.id} and ${soal.status} <> 'ditolak')`,
    })
    .from(topik)
    .innerJoin(induk, eq(induk.id, topik.parentId))
    .where(and(isNotNull(topik.parentId), eq(topik.resmi, false)))
    .orderBy(asc(topik.status), asc(topik.subtesKode), asc(induk.urutan), asc(topik.nama));
}

const idSubtopik = z.uuid();
export const inputUbahSubtopik = z.object({
  id: idSubtopik,
  nama: z.string().trim().min(3, "nama minimal 3 karakter").max(120, "nama maksimal 120 karakter"),
});

const syaratTurunan = (id: string) =>
  and(eq(topik.id, id), eq(topik.resmi, false), isNotNull(topik.parentId));

export async function setujuiSubtopik(db: Db, aktor: Aktor, id: string) {
  pastikanAdmin(aktor);
  const [r] = await db
    .update(topik)
    .set({ status: "disetujui" })
    .where(and(syaratTurunan(idSubtopik.parse(id)), eq(topik.status, "draf")))
    .returning({ id: topik.id, slug: topik.slug, subtes: topik.subtesKode });
  if (!r) throw new Error("Subtopik tidak ditemukan atau sudah disetujui");
  await db.insert(auditLog).values({
    actorId: aktor.id,
    aksi: "topik.setujui",
    target: `${r.subtes}/${r.slug}`,
  });
}

export async function ubahSubtopik(db: Db, aktor: Aktor, raw: z.input<typeof inputUbahSubtopik>) {
  pastikanAdmin(aktor);
  const v = inputUbahSubtopik.parse(raw);
  return db.transaction(async (tx) => {
    const [lama] = await tx.select().from(topik).where(syaratTurunan(v.id));
    if (!lama) throw new Error("Subtopik tidak ditemukan");
    if (lama.nama === v.nama) return;
    await tx.update(topik).set({ nama: v.nama }).where(eq(topik.id, v.id));
    await tx.insert(auditLog).values({
      actorId: aktor.id,
      aksi: "topik.ubah",
      target: `${lama.subtesKode}/${lama.slug}`,
      meta: { sebelum: { nama: lama.nama }, sesudah: { nama: v.nama } },
    });
  });
}
