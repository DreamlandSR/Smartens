# Laporan Review: Smartens R2 (T-16 … T-21)

Tanggal: 2026-12-22 · Cakupan: perubahan R2, `e361e5d` (akhir R1) → `origin/main` `36ff487`
(92 berkas di luar `content/`) · Skill: `review-standar-website`

## Keputusan: ✅ LAYAK MERGE, rilis produksi menunggu R1 di produksi + konten + UAT

Tidak ada temuan Kritis atau Tinggi. R2 tidak menambah migrasi DB. Rilis produksi masih bergantung
pada butir T-15 yang belum selesai (Neon `main`, env Production, UAT, stok soal) dan pada konten
belajar yang baru berisi satu materi.

## Pemeriksaan otomatis

| Pemeriksaan       | Hasil               | Catatan                                                                                                                 |
| ----------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Lint (ESLint)     | ✅                  | 0 galat, 0 peringatan                                                                                                   |
| Format (Prettier) | ✅                  |                                                                                                                         |
| Type-check        | ✅                  | `next typegen && tsc --noEmit`                                                                                          |
| Validasi konten   | ✅                  | 240 soal (termasuk 90 figural), 1 materi, kisi-kisi 21 topik                                                            |
| Test unit+integr. | ✅                  | 341 lulus / 0 gagal, 38 berkas (coverage tidak diukur)                                                                  |
| Build produksi    | ✅                  | Pohon `origin/main` identik dengan `423e707` (T-21) yang di-build dan diuji 22 Des                                      |
| E2E + axe         | ✅                  | 91 lulus, 9 dilewati sengaja, 0 gagal (DB baru, build produksi lokal, pohon yang sama)                                  |
| Audit dependensi  | ✅                  | `pnpm audit --prod --audit-level=high`: tidak ada kerentanan                                                            |
| Secret scan       | ⚠️ tidak dijalankan | `gitleaks` tidak terpasang; grep pola rahasia di `src/` dan `scripts/` tidak menemukan apa pun                          |
| Pola berisiko     | ✅                  | tanpa `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`sql.raw`; `console.log` hanya di skrip CLI; `.env` tidak ter-commit |
| Lighthouse        | tidak dijalankan    | Halaman publik tidak berubah sejak R1; halaman R2 semuanya butuh masuk                                                  |

## Temuan

| #   | Tingkat | Kategori            | Lokasi                     | Masalah                                                                                                                           | Status / rekomendasi                                                                                        |
| --- | ------- | ------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1   | Sedang  | Proses / CI         | `.github/workflows/ci.yml` | Job e2e memasang dependensi Chromium lewat `apt` setiap run; mirror Ubuntu bisa macet (>7 menit, 22 Des)                          | Perbaikan siap di branch `fix/ci-e2e-kontainer` (image resmi Playwright), menunggu PR/merge                 |
| 2   | Sedang  | Fungsional / konten | `content/materi`, DB       | Baru 1 materi (TIU deret angka, draf) dan 10 kartu draf; 20 dari 21 topik belum punya materi, jadi fitur belajar R2 nyaris kosong | Buat materi lewat `/buat-materi` dan setujui di `/admin/materi`; pantau di `/admin/kisi-kisi`               |
| 3   | Sedang  | Fungsional / konten | `content/figural`          | 90 soal figural berstatus `perlu_ditinjau` setelah impor; simulasi hanya memakai soal terverifikasi                               | Admin meninjau di `/admin/tinjau` setelah impor ke staging/produksi                                         |
| 4   | Rendah  | Kualitas kode       | `src/server/dasbor.ts`     | Lencana baru disimpan saat `/beranda` dirender (efek samping pada GET)                                                            | Dicatat: idempoten (`onConflictDoNothing`) dan hanya untuk pengguna yang masuk; tidak perlu diubah sekarang |
| 5   | Rendah  | Dokumentasi         | `docs/TASKS.md`            | T-16 … T-21 masih `review` padahal sudah di-merge ke `main`                                                                       | Ditandai `done` di branch ini                                                                               |

Hal yang diperiksa dan tidak bermasalah:

- **Otorisasi:** semua aksi admin baru (`aksiSetujuiMateri`, `aksiSimpanPengaturan`, `aksiSetujuiSubtopik`, `aksiUbahSubtopik`, edit soal) memanggil `requireAdmin`. Layout admin dan setiap halaman R2 memanggil `requireAdmin`/`requireUser`.
- **IDOR:** analisis, dasbor, kartu, aktivitas, dan lencana memfilter `user_id` dari sesi. `ulasKartu` hanya menulis baris milik aktor.
- **Validasi:** input aksi divalidasi Zod (`inputUlas`, `inputPengaturan`, `inputUbahSubtopik`, `z.uuid()`). `bentukBersarang` menolak `__proto__`/`constructor`/`prototype`.
- **Kunci simulasi:** soal figural hanya mengirim `tampilan` (tanpa seed/generator), di latihan maupun simulasi. Kunci dan pembahasan tetap baru dikirim setelah menjawab atau sesi selesai.
- **XSS:** Markdown materi dirender sebagai elemen React dan `content:validate` menolak tag HTML. SVG figural dan grafik memakai atribut presentasi tanpa `style` inline (sesuai CSP bernonce).
- **Data pribadi:** tabel baru (`ulasan_kartu`, `aktivitas_harian`, `lencana_pengguna`) ikut dalam ekspor data akun dan terhapus lewat `ON DELETE CASCADE` saat akun dihapus. Tidak ada data pribadi baru yang dikumpulkan. Zona waktu streak memakai kolom yang sudah ada.
- **Audit:** perubahan pengaturan seleksi, subtopik, dan materi tercatat di `audit_log` (pengaturan dengan nilai sebelum/sesudah).
- **Aksesibilitas:** axe di halaman R2 (belajar, kartu, analisis, dasbor, figural, admin kisi-kisi/pengaturan) pada 360 px. Grafik punya tabel alternatif, figural punya teks alternatif, dan kartu hafalan bisa dipakai dengan keyboard.

## Checklist Definition of Done

- [x] Kriteria penerimaan T-16 … T-21 terpenuhi (lihat `docs/TASKS.md`)
- [x] Lint, type-check, test, build lolos
- [x] Tidak ada temuan Kritis/Tinggi
- [x] Aksesibilitas (axe, keyboard) dan 360 px terang/gelap dicek
- [x] Dokumentasi diperbarui (README, CHANGELOG, ARSITEKTUR, TASKS)

## Tidak dapat diverifikasi (perlu manusia/infrastruktur)

- Hasil CI GitHub Actions untuk `main` (CLI `gh` tidak tersedia di sini)
- Produksi belum ada: Neon `main`, env Production, dan UAT dari T-15 belum selesai
- UAT fitur R2 di ponsel dan laptop sungguhan, termasuk Safari iOS (e2e memakai Chromium)
- Impor konten figural ke DB staging dan tinjauannya oleh admin
