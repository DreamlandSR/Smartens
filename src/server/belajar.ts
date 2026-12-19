/**
 * Mode belajar (US-11, US-12): ringkasan materi per topik + versi sederhana.
 * Materi `draf` tetap tampil berlabel (sama seperti soal `perlu_ditinjau` di latihan);
 * admin menyetujuinya di /admin/materi. Fungsi admin memeriksa peran dan mencatat audit_log.
 */
import { and, asc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { auditLog, kartu, materi, soal, subtes, topik } from "@/db/schema";
import type { Db } from "@/db/types";
import { pastikanAdmin, type Pengguna } from "./akses";

export const SUBTES_BELAJAR = ["TWK", "TIU", "TKP"] as const;
type Aktor = Pick<Pengguna, "id" | "role">;

const jumlahKartu = sql<number>`(select count(*)::int from ${kartu} where ${kartu.topikId} = ${topik.id})`;

/** Topik resmi TWK/TIU/TKP beserta status materinya (null = belum ada materi). */
export async function daftarTopikBelajar(db: Db) {
  return db
    .select({
      id: topik.id,
      subtes: topik.subtesKode,
      slug: topik.slug,
      nama: topik.nama,
      statusMateri: materi.status,
      jumlahKartu,
    })
    .from(topik)
    .leftJoin(materi, eq(materi.topikId, topik.id))
    .where(and(isNull(topik.parentId), inArray(topik.subtesKode, [...SUBTES_BELAJAR])))
    .orderBy(asc(topik.subtesKode), asc(topik.urutan), asc(topik.nama));
}

/** Materi satu topik; null bila topik tidak ada. `materi` null bila belum ada materinya. */
export async function ambilMateriTopik(db: Db, subtesKode: string, slug: string) {
  if (!(SUBTES_BELAJAR as readonly string[]).includes(subtesKode)) return null;
  const [t] = await db
    .select({
      id: topik.id,
      subtes: topik.subtesKode,
      subtesNama: subtes.nama,
      slug: topik.slug,
      nama: topik.nama,
      tujuan: topik.tujuanPengukuran,
      acuan: topik.acuan,
      ringkasan: materi.ringkasan,
      versiSederhana: materi.versiSederhana,
      statusMateri: materi.status,
      diperbarui: materi.updatedAt,
      jumlahKartu,
      jumlahSoal: sql<number>`(select count(*)::int from ${soal} where ${soal.topikId} = ${topik.id} and ${soal.status} <> 'ditolak' and ${soal.tipe} <> 'figural')`,
    })
    .from(topik)
    .innerJoin(subtes, eq(subtes.kode, topik.subtesKode))
    .leftJoin(materi, eq(materi.topikId, topik.id))
    .where(and(eq(topik.subtesKode, subtesKode), eq(topik.slug, slug), isNull(topik.parentId)))
    .limit(1);
  if (!t) return null;
  const { ringkasan, versiSederhana, statusMateri, diperbarui, ...dasar } = t;
  return {
    ...dasar,
    materi:
      ringkasan !== null && statusMateri !== null
        ? { ringkasan, versiSederhana, status: statusMateri, diperbarui }
        : null,
  };
}

// ─── Admin ──────────────────────────────────────────────────────────────────

export async function daftarMateriAdmin(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  return db
    .select({
      id: materi.id,
      subtes: topik.subtesKode,
      slug: topik.slug,
      topik: topik.nama,
      status: materi.status,
      diperbarui: materi.updatedAt,
      jumlahKartu,
      kartuDraf: sql<number>`(select count(*)::int from ${kartu} where ${kartu.topikId} = ${topik.id} and ${kartu.status} = 'draf')`,
    })
    .from(materi)
    .innerJoin(topik, eq(topik.id, materi.topikId))
    .orderBy(asc(materi.status), asc(topik.subtesKode), asc(topik.urutan), asc(topik.nama));
}

/** Menyetujui materi beserta semua kartu topiknya. */
export async function setujuiMateri(db: Db, aktor: Aktor, materiId: string) {
  pastikanAdmin(aktor);
  await db.transaction(async (tx) => {
    const [m] = await tx
      .update(materi)
      .set({ status: "disetujui" })
      .where(eq(materi.id, materiId))
      .returning({ topikId: materi.topikId });
    if (!m) throw new Error("Materi tidak ditemukan");
    await tx
      .update(kartu)
      .set({ status: "disetujui" })
      .where(and(eq(kartu.topikId, m.topikId), ne(kartu.status, "disetujui")));
    await tx
      .insert(auditLog)
      .values({ actorId: aktor.id, aksi: "materi.setujui", target: materiId });
  });
}
