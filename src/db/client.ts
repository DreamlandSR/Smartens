import "server-only";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";
import type { Db } from "./types";

let db: Db | undefined;

/**
 * Klien DB aplikasi (peran app_rw). Dibuat saat pertama dipakai agar build tidak butuh env.
 * Pool WebSocket mendukung transaksi interaktif.
 */
export function getDb(): Db {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum diset (lihat .env.example)");
    db = drizzle({ client: new Pool({ connectionString: url }), schema }) as unknown as Db;
  }
  return db;
}
