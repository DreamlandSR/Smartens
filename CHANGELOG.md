# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/).

## [Belum dirilis]

### Ditambahkan

- T-07: identitas visual Smartens (toska + tembaga, Plus Jakarta Sans, logo sendiri), tema terang/gelap/sistem lewat cookie (tanpa skrip inline, tanpa kedipan), header dengan menu seluler tanpa JS, footer berisi disclaimer/sumber/privasi, halaman `/`, `/tentang` (data dari berkas konten), `/privasi` (UU PDP, transfer ke Singapura), `vercel.json` wilayah `sin1`, tes axe di kedua tema.

- T-06: autentikasi Better Auth (email + sandi, plugin admin): `/masuk`, `/daftar` dengan kode undangan dan persetujuan privasi berversi, `/ganti-sandi` (wajib bila sandi sementara), keluar; `requireUser()`/`requireAdmin()`; batas laju di DB; `proxy.ts` dengan cek sesi optimistis dan CSP bernonce; header keamanan; `pnpm bootstrap:admin`; tes e2e axe.

- T-05: perintah Claude Code `/buat-soal` dan `/periksa-soal` (pemeriksa tidak melihat kunci; perbandingan oleh kode), skrip `content:tanpa-kunci` dan `content:tulis-periksa`, batch percobaan 30 soal (TWK, TIU numerik, TKP).

- T-04: `pnpm content:import [--dry-run]` — impor idempoten (soal baru `perlu_ditinjau`, soal terverifikasi yang berubah kembali ditinjau, soal ditolak tidak ditimpa, bendera diperbarui), subtopik turunan, jabatan, materi & kartu, catatan `import_run`.

### Diubah

- `cacheComponents` dimatikan; semua halaman dirender dinamis agar CSP bernonce berlaku.
- Klien DB dibuat saat pertama dipakai (build tidak butuh `DATABASE_URL`).

- Pembaca angka opsi mengenali satuan gabungan (mis. "48 km/jam").

- `db:seed` tidak lagi menimpa pengaturan seleksi yang sudah ada (pakai `--timpa-pengaturan` untuk menimpa).
- Slug subtopik turunan wajib unik per subtes.

- T-03: skema konten soal/materi/jabatan (Zod), `pnpm content:validate` (aturan struktur, verifikasi hitungan TIU oleh kode, kemiripan trigram, bendera hasil `/periksa-soal`), dijalankan di CI.

- T-02: skema basis data (22 tabel, Drizzle) + migrasi awal, seed idempoten kisi-kisi Kepmen PANRB 674/2026 (21 topik) dan pengaturan seleksi (komposisi, bobot, 3 skema ambang batas), skrip hak akses peran DB.

- T-01: kerangka Next.js 16, TypeScript strict, Tailwind 4, ESLint + Prettier, Vitest, Playwright, CI GitHub Actions.
- Dokumen PRD v0.3, arsitektur v0.1, dan rencana tugas.
