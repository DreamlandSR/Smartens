/**
 * Kartu hafalan (US-11), pengulangan berjarak Leitner. Semua fungsi menerima pengguna dari sesi
 * (requireUser) dan hanya membaca/menulis `ulasan_kartu` miliknya.
 * Kartu `draf` ikut tampil (berlabel), sama seperti materinya.
 */
import { and, asc, eq, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { kartu, topik, ulasanKartu } from "@/db/schema";
import type { Db } from "@/db/types";
import { jadwalUlas } from "@/lib/belajar/leitner";
import type { Pengguna } from "./akses";
import { catatAktivitas, zonaPengguna } from "./aktivitas";

type Aktor = Pick<Pengguna, "id">;
export const BATAS_ANTREAN = 20;

const gabungUlasan = (userId: string) =>
  and(eq(ulasanKartu.kartuId, kartu.id), eq(ulasanKartu.userId, userId));

/** Kartu yang perlu dibuka sekarang: yang jatuh tempo lebih dulu (terlama), lalu kartu baru. */
export async function antreanKartu(
  db: Db,
  aktor: Aktor,
  opsi: { topikId?: string; batas?: number } = {},
  sekarang = new Date(),
) {
  const syarat: SQL[] = [or(isNull(ulasanKartu.kartuId), lte(ulasanKartu.jatuhTempo, sekarang))!];
  if (opsi.topikId) syarat.push(eq(kartu.topikId, opsi.topikId));
  return db
    .select({
      id: kartu.id,
      depan: kartu.depan,
      belakang: kartu.belakang,
      status: kartu.status,
      topik: topik.nama,
      subtes: topik.subtesKode,
      kotak: ulasanKartu.kotak,
    })
    .from(kartu)
    .innerJoin(topik, eq(topik.id, kartu.topikId))
    .leftJoin(ulasanKartu, gabungUlasan(aktor.id))
    .where(and(...syarat))
    .orderBy(
      sql`${ulasanKartu.jatuhTempo} asc nulls last`,
      asc(topik.subtesKode),
      asc(topik.urutan),
      asc(kartu.id),
    )
    .limit(opsi.batas ?? BATAS_ANTREAN);
}
export type KartuAntrean = Awaited<ReturnType<typeof antreanKartu>>[number];

/** Jumlah kartu yang perlu diulang (sudah pernah dibuka, jatuh tempo) dan kartu baru. */
export async function ringkasanKartu(
  db: Db,
  aktor: Aktor,
  opsi: { topikId?: string } = {},
  sekarang = new Date(),
) {
  const [r] = await db
    .select({
      total: sql<number>`count(*)::int`,
      jatuhTempo: sql<number>`count(*) filter (where ${ulasanKartu.jatuhTempo} <= ${sekarang})::int`,
      baru: sql<number>`count(*) filter (where ${ulasanKartu.kartuId} is null)::int`,
    })
    .from(kartu)
    .leftJoin(ulasanKartu, gabungUlasan(aktor.id))
    .where(opsi.topikId ? eq(kartu.topikId, opsi.topikId) : undefined);
  return r ?? { total: 0, jatuhTempo: 0, baru: 0 };
}

export const inputUlas = z.object({
  kartuId: z.string().min(1).max(100),
  hasil: z.enum(["hafal", "ulangi"]),
});

/** Mencatat hasil ulasan satu kartu dan menghitung kotak & jatuh tempo baru. */
export async function ulasKartu(
  db: Db,
  aktor: Aktor,
  input: z.input<typeof inputUlas>,
  sekarang = new Date(),
) {
  const { kartuId, hasil } = inputUlas.parse(input);
  const [k] = await db.select({ id: kartu.id }).from(kartu).where(eq(kartu.id, kartuId));
  if (!k) throw new Error("Kartu tidak ditemukan");
  const zona = await zonaPengguna(db, aktor.id);
  const [lama] = await db
    .select({ kotak: ulasanKartu.kotak })
    .from(ulasanKartu)
    .where(and(eq(ulasanKartu.userId, aktor.id), eq(ulasanKartu.kartuId, kartuId)));
  const jadwal = jadwalUlas(lama?.kotak ?? null, hasil, sekarang, zona);
  await db.transaction(async (tx) => {
    await tx
      .insert(ulasanKartu)
      .values({ userId: aktor.id, kartuId, ...jadwal })
      .onConflictDoUpdate({ target: [ulasanKartu.userId, ulasanKartu.kartuId], set: jadwal });
    await catatAktivitas(tx, aktor.id, sekarang, 1, zona);
  });
  return jadwal;
}
