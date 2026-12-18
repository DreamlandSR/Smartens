/**
 * Membuka koneksi DB sesuai URL:
 * - host lokal (localhost/127.0.0.1) → driver `pg` (Postgres lokal, PGlite socket untuk e2e)
 * - selain itu → Neon serverless (Pool WebSocket, mendukung transaksi interaktif)
 */
import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";
import type { Db } from "./types";

export function hostLokal(url: string): boolean {
  try {
    return ["localhost", "127.0.0.1", "::1", "[::1]"].includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

export function sambungDb(url: string): { db: Db; tutup: () => Promise<void> } {
  if (hostLokal(url)) {
    const pool = new pg.Pool({ connectionString: url, max: 5 });
    return { db: drizzlePg({ client: pool, schema }) as unknown as Db, tutup: () => pool.end() };
  }
  const pool = new NeonPool({ connectionString: url });
  return { db: drizzleNeon({ client: pool, schema }) as unknown as Db, tutup: () => pool.end() };
}
