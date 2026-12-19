# Laporan Review: Smartens R1 (T-01 … T-14)

Tanggal: 2026-12-18 · Cakupan: seluruh kode aplikasi (`feat/T-15-qa-rilis` vs `main`, 192 berkas)
· Skill: `review-standar-website`

## Keputusan: ✅ LAYAK MERGE (ke staging), rilis produksi menunggu infrastruktur + UAT

Satu temuan Tinggi (kebocoran kunci simulasi lewat latihan) ditemukan dan sudah diperbaiki
beserta tes regresi. Tidak ada temuan Kritis yang tersisa. Butir yang butuh infrastruktur nyata
(Neon, Vercel, UAT, stok soal) belum bisa diverifikasi.

## Pemeriksaan otomatis

| Pemeriksaan                       | Hasil               | Catatan                                                                                                           |
| --------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Lint (ESLint)                     | ✅                  | 0 galat, 0 peringatan                                                                                             |
| Format (Prettier)                 | ✅                  |                                                                                                                   |
| Type-check                        | ✅                  | TypeScript strict                                                                                                 |
| Validasi konten                   | ✅                  | 30 soal, 21 topik                                                                                                 |
| Test unit + integrasi             | ✅                  | 218 lulus / 0 gagal (coverage tidak diukur)                                                                       |
| Build produksi                    | ✅                  |                                                                                                                   |
| E2E + axe                         | ✅                  | 67 lulus, 9 dilewati sengaja (alur sekali-jalan hanya di satu proyek)                                             |
| Audit dependensi                  | ✅                  | `pnpm audit --prod --audit-level=high`: tidak ada kerentanan                                                      |
| Secret scan                       | ⚠️ tidak dijalankan | `gitleaks` tidak terpasang; grep pola rahasia hanya menemukan rahasia uji fiktif di tes                           |
| Pola berisiko                     | ✅                  | tanpa `dangerouslySetInnerHTML`/`innerHTML`/`eval`, tanpa `sql.raw`, tanpa `console.log`, `.env` tidak ter-commit |
| Lighthouse (seluler, build lokal) | ✅                  | `/`, `/tentang`: 98/100/100/100; `/masuk`: SEO 63 karena sengaja `noindex` lewat robots.txt                       |

## Temuan

| #   | Tingkat | Kategori                 | Lokasi                       | Masalah                                                                                                                                     | Status                                                                                                               |
| --- | ------- | ------------------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Tinggi  | Keamanan / aturan proyek | `src/server/latihan.ts`      | Soal yang sedang dipakai di simulasi berjalan bisa muncul dan dijawab di latihan, sehingga kunci/pembahasannya terbuka sebelum sesi selesai | ✅ Diperbaiki: soal di sesi berjalan milik pengguna dikecualikan dari pemilihan dan penilaian latihan; tes integrasi |
| 2   | Sedang  | Aksesibilitas / UX       | `src/app`                    | Halaman 404/galat memakai bawaan Next (bahasa Inggris)                                                                                      | ✅ `not-found.tsx`, `error.tsx` (hanya kode rujukan `digest`), `global-error.tsx`                                    |
| 3   | Sedang  | SEO / privasi            | `src/app`                    | Tidak ada `robots.txt`/`sitemap.xml`; halaman akun bisa diindeks                                                                            | ✅ robots hanya membuka `/`, `/tentang`, `/privasi`; sitemap dinamis dari `BETTER_AUTH_URL`                          |
| 4   | Sedang  | Proses                   | migrasi                      | Migrasi Drizzle tanpa skrip turun                                                                                                           | 📄 Rollback DB lewat Neon PITR + branch cadangan pra-migrasi (`docs/RILIS.md` §5)                                    |
| 5   | Rendah  | Keamanan                 | `src/server/api-simulasi.ts` | Header `Origin: null`/rusak membuat `new URL` melempar galat → 500, bukan 403                                                               | ✅ `lib/keamanan/asal.ts` + tes unit                                                                                 |
| 6   | Rendah  | Dokumentasi              | `README.md`                  | Tabel perintah terpotong (baris kosong)                                                                                                     | ✅                                                                                                                   |
| 7   | Rendah  | Keamanan                 | `src/app/akun/aksi.ts`       | Cookie sesi berawalan `__Secure-` mungkin tidak terhapus di peramban setelah hapus akun                                                     | Dicatat: sesi di DB sudah terhapus (cascade), jadi cookie tidak berlaku lagi                                         |

Hal yang diperiksa dan tidak bermasalah: otorisasi setiap aksi admin (`requireAdmin` 8/8) dan
peserta; IDOR simulasi/ekspor (diuji integrasi + e2e); validasi Zod di semua aksi/route;
kunci tidak dikirim sebelum menjawab/selesai; CSRF (aksi server diperiksa Next, API memeriksa
Origin); batas laju masuk/daftar/ganti sandi/hapus akun/laporan; header keamanan dan CSP
bernonce (diuji e2e); data uji fiktif (`contoh.test`); log tanpa sandi/token/isi jawaban;
hapus akun tanpa sisa baris (tes memindai semua kolom teks).

## Checklist Definition of Done

- [x] Kriteria penerimaan T-01 … T-14 terpenuhi (lihat `docs/TASKS.md`)
- [x] Lint, type-check, test, build lolos
- [x] Tidak ada temuan Kritis/Tinggi tersisa
- [x] Aksesibilitas (axe di semua halaman utama, keyboard-only CAT) dan 360 px dicek
- [x] Dokumentasi diperbarui (README, CHANGELOG, ARSITEKTUR, RILIS)

## Tidak dapat diverifikasi (perlu manusia/infrastruktur)

- Hasil CI di GitHub Actions (CLI `gh` tidak tersedia di sini)
- Koneksi Neon sungguhan (driver serverless, peran `app_rw`/`content_import`, `peran.sql`)
- Perilaku di Vercel (region `sin1`, cookie `Secure`, header di domain produksi)
- UAT di ponsel dan laptop sungguhan; Safari iOS tidak diuji (e2e memakai Chromium)
- Stok ≥ 500 soal terverifikasi (pekerjaan konten admin)
- Secret scan dengan gitleaks
