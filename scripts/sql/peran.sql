-- Peran basis data Smartens (docs/ARSITEKTUR.md §5.4, docs/RILIS.md §1).
-- Peran dibuat lewat konsol Neon (Roles) agar sandinya dikelola Neon; skrip ini hanya mengatur hak.
--   migrator       : pemilik tabel, menjalankan `pnpm db:migrate` dan `pnpm db:hak-akses`
--   app_rw         : aplikasi di Vercel
--   content_import : skrip `pnpm content:import` / `pnpm db:seed` di komputer admin
--
-- Jalankan SEKALI per branch (staging, produksi) di SQL Editor Neon sebagai neondb_owner,
-- SEBELUM `pnpm db:migrate`. Hak tingkat TABEL tidak diatur di sini: tabel dimiliki migrator,
-- jadi GRANT tabel dari neondb_owner tidak berlaku ("No privileges were granted").
-- Setelah migrasi, jalankan `pnpm db:hak-akses` (sebagai migrator).

-- Postgres 15+: peran baru tidak boleh CREATE di schema public tanpa izin pemilik.
GRANT USAGE, CREATE ON SCHEMA public TO migrator;

-- Tutup akses bawaan, lalu buka USAGE schema untuk peran aplikasi dan impor.
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO app_rw, content_import;
