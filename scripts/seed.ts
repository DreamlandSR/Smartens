/**
 * Menjalankan seed dasar ke DB. Pakai: `pnpm db:seed [--timpa-pengaturan]`
 * Memakai CONTENT_IMPORT_DATABASE_URL (peran content_import), atau DATABASE_URL untuk lokal.
 */
import { config } from "dotenv";
import { pesanGalat } from "../src/lib/pesan-galat";
import { sambungDb } from "../src/db/sambung";
import { seedDasar } from "../src/db/seed";
import { muatKontenDasar } from "../src/lib/content/muat";

config({ path: ".env.local" });

async function main() {
  const url = process.env.CONTENT_IMPORT_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Set CONTENT_IMPORT_DATABASE_URL atau DATABASE_URL di .env.local");
  const { db, tutup } = sambungDb(url);
  try {
    const { kisiKisi, seleksi } = await muatKontenDasar();
    const timpaPengaturan = process.argv.includes("--timpa-pengaturan");
    const hasil = await seedDasar(db, kisiKisi, seleksi, {
      timpaPengaturan,
    });
    console.log(
      `Seed selesai: ${hasil.subtes} subtes, ${hasil.topik} topik, ${hasil.pengaturan} pengaturan.`,
    );
  } finally {
    await tutup();
  }
}

main().catch((e: unknown) => {
  console.error(pesanGalat(e));
  process.exit(1);
});
