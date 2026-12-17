/**
 * Mengimpor `content/` ke DB. Pakai: `pnpm content:import [--dry-run]`
 * Dijalankan di komputer admin dengan CONTENT_IMPORT_DATABASE_URL (peran content_import).
 */
import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../src/db/schema";
import { imporKonten } from "../src/db/impor-konten";
import type { Db } from "../src/db/types";
import { bacaSemuaKonten } from "../src/lib/content/baca-berkas";
import { muatKontenDasar } from "../src/lib/content/muat";
import { validasiKonten } from "../src/lib/content/validasi";

config({ path: ".env.local" });

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  let url = process.env.CONTENT_IMPORT_DATABASE_URL;
  if (!url && process.env.DATABASE_URL) {
    console.warn("⚠ CONTENT_IMPORT_DATABASE_URL kosong; memakai DATABASE_URL (hanya untuk lokal).");
    url = process.env.DATABASE_URL;
  }
  if (!url) throw new Error("Set CONTENT_IMPORT_DATABASE_URL di .env.local");

  const { kisiKisi, seleksi } = await muatKontenDasar();
  const berkas = await bacaSemuaKonten();
  if (berkas.rusak.length) {
    berkas.rusak.forEach((r) => console.error(`✗ ${r.path}: ${r.pesan}`));
    throw new Error("Ada berkas JSON rusak; jalankan `pnpm content:validate`.");
  }
  const laporan = validasiKonten({ kisiKisi, ...berkas });
  const galat = laporan.temuan.filter((t) => t.tingkat === "galat");
  if (galat.length) {
    console.warn(`⚠ ${galat.length} galat validasi; soal bermasalah TIDAK diimpor:`);
    galat.forEach((t) =>
      console.warn(`  ${t.berkas}${t.id ? ` [${t.id}]` : ""} (${t.aturan}): ${t.pesan}`),
    );
  }

  const pool = new Pool({ connectionString: url });
  try {
    const db = drizzle({ client: pool, schema }) as unknown as Db;
    const h = await imporKonten(
      db,
      {
        kisiKisi,
        seleksi,
        laporan,
        berkas: [...berkas.soal, ...berkas.materi, ...berkas.jabatan].map((b) => b.path),
      },
      { dryRun },
    );
    console.log(`${dryRun ? "[DRY RUN — tidak ada yang ditulis] " : ""}Hasil impor:`);
    console.log(
      `  soal: ${h.baru} baru, ${h.diperbarui} diperbarui, ${h.kembaliDitinjau} kembali ditinjau, ${h.tetap} tetap, ${h.dilewatiDitolak} dilewati (ditolak), ${h.ditolakValidasi} gagal validasi`,
    );
    console.log(
      `  materi: ${h.materi.baru} baru, ${h.materi.diperbarui} diperbarui · kartu: ${h.kartu.baru} baru, ${h.kartu.diperbarui} diperbarui`,
    );
    console.log(`  jabatan: ${h.jabatan.baru} baru, ${h.jabatan.diperbarui} diperbarui`);
    h.log.forEach((l) => console.log(`  · ${l}`));
  } finally {
    await pool.end();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
