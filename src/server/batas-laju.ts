import { sql } from "drizzle-orm";
import type { Db } from "@/db/types";

/**
 * Batas laju jendela tetap di tabel `rate_limit` (kunci berawalan `smartens:` agar tidak
 * bentrok dengan kunci Better Auth). Mengembalikan true bila permintaan masih diizinkan.
 */
export async function izinkanLaju(db: Db, kunci: string, maks: number, jendelaDetik: number) {
  const sekarang = Date.now();
  const batas = sekarang - jendelaDetik * 1000;
  const key = `smartens:${kunci}`;
  const hasil = (await db.execute(sql`
    INSERT INTO rate_limit (id, key, count, last_request)
    VALUES (${crypto.randomUUID()}, ${key}, 1, ${sekarang})
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limit.last_request < ${batas} THEN 1 ELSE rate_limit.count + 1 END,
      last_request = CASE WHEN rate_limit.last_request < ${batas} THEN ${sekarang} ELSE rate_limit.last_request END
    RETURNING count
  `)) as unknown as { rows: { count: number }[] };
  return Number(hasil.rows[0]?.count ?? 0) <= maks;
}
