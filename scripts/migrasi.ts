/**
 * Menjalankan migrasi Drizzle dengan peran `migrator`. Pakai: `pnpm db:migrate`.
 * Pengganti `drizzle-kit migrate`, yang tidak menampilkan sebab galat (mis. izin schema).
 * Tabel riwayat sama (drizzle.__drizzle_migrations), jadi keduanya saling kompatibel.
 */
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { pesanGalat } from "../src/lib/pesan-galat";

config({ path: ".env.local", quiet: true });

async function main() {
  const url = process.env.DATABASE_URL_MIGRATOR;
  if (!url) throw new Error("Set DATABASE_URL_MIGRATOR di .env.local");
  const host = new URL(url).hostname;
  if (host.includes("-pooler")) {
    console.warn("⚠ DATABASE_URL_MIGRATOR memakai pooler; untuk migrasi pakai koneksi langsung.");
  }
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    console.log(`Migrasi ke ${host.split(".")[0]} …`);
    await migrate(drizzle(c), { migrationsFolder: "src/db/migrations" });
    console.log("✓ Migrasi selesai.");
  } finally {
    await c.end();
  }
}

main().catch((e: unknown) => {
  const p = pesanGalat(e);
  console.error(`✗ ${p}`);
  if (p.includes("permission denied for schema public")) {
    console.error(
      "  → Jalankan di SQL Editor Neon (sebagai neondb_owner):\n" +
        "    GRANT USAGE, CREATE ON SCHEMA public TO migrator;",
    );
  }
  process.exit(1);
});
