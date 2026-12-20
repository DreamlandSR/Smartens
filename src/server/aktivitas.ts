/**
 * Pencatatan aktivitas harian (dasar streak). Satu hari dihitung aktif bila pengguna menjawab
 * soal latihan, menyelesaikan simulasi, atau mengulas kartu hafalan (keputusan pemilik, 20 Des
 * 2026). Tanggal = tanggal kalender di zona waktu pengguna saat kegiatan terjadi.
 */
import { eq, sql } from "drizzle-orm";
import { aktivitasHarian, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { tanggalLokal } from "@/lib/latihan/tanggal";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function zonaPengguna(db: Db | Tx, userId: string): Promise<string> {
  const [u] = await db.select({ zona: user.timezone }).from(user).where(eq(user.id, userId));
  return u?.zona ?? "Asia/Jakarta";
}

/** Menambah `jumlah` kegiatan pada tanggal lokal `waktu` (diabaikan bila jumlah ≤ 0). */
export async function catatAktivitas(
  db: Db | Tx,
  userId: string,
  waktu: Date,
  jumlah = 1,
  zona?: string,
) {
  if (jumlah <= 0) return;
  const tanggal = tanggalLokal(waktu, zona ?? (await zonaPengguna(db, userId)));
  await db
    .insert(aktivitasHarian)
    .values({ userId, tanggal, jumlahJawaban: jumlah })
    .onConflictDoUpdate({
      target: [aktivitasHarian.userId, aktivitasHarian.tanggal],
      set: { jumlahJawaban: sql`${aktivitasHarian.jumlahJawaban} + ${jumlah}` },
    });
}
