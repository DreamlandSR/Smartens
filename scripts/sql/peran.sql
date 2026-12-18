-- Peran basis data Smartens (docs/ARSITEKTUR.md §5.4).
-- Bagian A dijalankan SEBELUM migrasi pertama, bagian B SETELAH migrasi pertama;
-- keduanya SEKALI per lingkungan (staging, produksi) oleh pemilik DB (neondb_owner) di SQL Editor Neon.
-- Peran dibuat lewat konsol Neon (Roles) agar sandinya dikelola Neon; skrip ini hanya mengatur hak.
--   migrator       : pemilik skema, menjalankan `pnpm db:migrate`
--   app_rw         : aplikasi di Vercel
--   content_import : skrip `pnpm content:import` / `pnpm db:seed` di komputer admin

-- ===== Bagian A: SEBELUM `pnpm db:migrate` =====
-- Postgres 15+: peran baru tidak boleh CREATE di schema public tanpa izin pemilik.
GRANT USAGE, CREATE ON SCHEMA public TO migrator;

-- ===== Bagian B: SETELAH `pnpm db:migrate` =====
-- Pastikan tabel dimiliki migrator (jalankan migrasi dengan peran migrator).
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO app_rw, content_import;

-- Aplikasi: baca/tulis semua tabel.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_rw;
ALTER DEFAULT PRIVILEGES FOR ROLE migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;

-- Impor konten: hanya tabel konten, TANPA akses tabel akun/aktivitas.
GRANT SELECT, INSERT, UPDATE ON subtes, topik, jabatan, soal, materi, kartu, pengaturan, import_run
  TO content_import;
-- Tabel baru TIDAK otomatis diberikan ke content_import; tambahkan GRANT eksplisit bila perlu.
