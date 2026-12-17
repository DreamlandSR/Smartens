# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/).

## [Belum dirilis]

### Ditambahkan

- T-03: skema konten soal/materi/jabatan (Zod), `pnpm content:validate` (aturan struktur, verifikasi hitungan TIU oleh kode, kemiripan trigram, bendera hasil `/periksa-soal`), dijalankan di CI.

- T-02: skema basis data (22 tabel, Drizzle) + migrasi awal, seed idempoten kisi-kisi Kepmen PANRB 674/2026 (21 topik) dan pengaturan seleksi (komposisi, bobot, 3 skema ambang batas), skrip hak akses peran DB.

- T-01: kerangka Next.js 16, TypeScript strict, Tailwind 4, ESLint + Prettier, Vitest, Playwright, CI GitHub Actions.
- Dokumen PRD v0.3, arsitektur v0.1, dan rencana tugas.
