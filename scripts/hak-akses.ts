/**
 * Memberi hak tabel kepada `app_rw` dan `content_import`. Pakai: `pnpm db:hak-akses`
 * (setelah `pnpm db:migrate`). Dijalankan sebagai `migrator` karena tabel dimiliki migrator;
 * GRANT dari neondb_owner di SQL Editor tidak berlaku untuk tabel milik peran lain.
 * Idempoten. Lihat juga scripts/sql/peran.sql (bagian schema, oleh neondb_owner).
 */
import { config } from "dotenv";
import { Client } from "pg";
import { pesanGalat } from "../src/lib/pesan-galat";

config({ path: ".env.local", quiet: true });

const TABEL_KONTEN = [
  "subtes",
  "topik",
  "jabatan",
  "soal",
  "materi",
  "kartu",
  "pengaturan",
  "import_run",
];

async function main() {
  const url = process.env.DATABASE_URL_MIGRATOR;
  if (!url) throw new Error("Set DATABASE_URL_MIGRATOR di .env.local");
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("BEGIN");
    await c.query("GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_rw");
    await c.query(
      "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw",
    );
    await c.query(`GRANT SELECT, INSERT, UPDATE ON ${TABEL_KONTEN.join(", ")} TO content_import`);
    await c.query("COMMIT");

    const { rows } = await c.query<{ peran: string; tabel: string; hak: string }>(`
      select grantee as peran, table_name as tabel, string_agg(privilege_type, ',' order by privilege_type) as hak
      from information_schema.role_table_grants
      where table_schema = 'public' and grantee in ('app_rw', 'content_import')
      group by 1, 2`);
    const app = rows.filter((r) => r.peran === "app_rw").length;
    const imp = rows
      .filter((r) => r.peran === "content_import")
      .map((r) => r.tabel)
      .sort();
    const { rows: t } = await c.query(
      "select count(*)::int n from pg_tables where schemaname = 'public'",
    );
    console.log(`✓ app_rw: ${app}/${t[0].n} tabel (SELECT, INSERT, UPDATE, DELETE)`);
    console.log(`✓ content_import: ${imp.join(", ")}`);
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await c.end();
  }
}

main().catch((e: unknown) => {
  console.error(`✗ ${pesanGalat(e)}`);
  process.exit(1);
});
