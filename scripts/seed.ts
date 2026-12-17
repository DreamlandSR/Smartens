/**
 * Menjalankan seed dasar ke DB. Pakai: `pnpm db:seed [--timpa-pengaturan]`
 * Memakai CONTENT_IMPORT_DATABASE_URL (peran content_import), atau DATABASE_URL untuk lokal.
 */
import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../src/db/schema";
import { seedDasar } from "../src/db/seed";
import { muatKontenDasar } from "../src/lib/content/muat";

config({ path: ".env.local" });

async function main() {
  const url = process.env.CONTENT_IMPORT_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Set CONTENT_IMPORT_DATABASE_URL atau DATABASE_URL di .env.local");
  const pool = new Pool({ connectionString: url });
  try {
    const { kisiKisi, seleksi } = await muatKontenDasar();
    const timpaPengaturan = process.argv.includes("--timpa-pengaturan");
    const hasil = await seedDasar(drizzle({ client: pool, schema }), kisiKisi, seleksi, {
      timpaPengaturan,
    });
    console.log(
      `Seed selesai: ${hasil.subtes} subtes, ${hasil.topik} topik, ${hasil.pengaturan} pengaturan.`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
