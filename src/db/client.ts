import "server-only";
import { sambungDb } from "./sambung";
import type { Db } from "./types";

let db: Db | undefined;

/** Klien DB aplikasi (peran app_rw). Dibuat saat pertama dipakai agar build tidak butuh env. */
export function getDb(): Db {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum diset (lihat .env.example)");
    db = sambungDb(url).db;
  }
  return db;
}
