# Laporan Review: Smartens R3 (T-23, T-24, konten SKB)

Tanggal: 2026-12-23 · Cakupan: perubahan R3, `30a0015` (staging setelah T-22 dan perbaikan CI) →
`origin/staging` `589e669` (41 berkas di luar `content/`, 15 berkas konten) · Skill:
`review-standar-website`

## Keputusan: ✅ LAYAK MERGE; simulasi SKB menunggu tinjauan soal dan persetujuan jabatan

Tidak ada temuan Kritis atau Tinggi. R3 tidak menambah migrasi DB. Kode R3 sudah ada di `main`
(PR #28) dan sudah berjalan di produksi: `/skb` mengarahkan ke `/masuk`, dan header CSP serta HSTS
terpasang. Fitur SKB baru bisa dipakai penuh setelah konten diimpor ke produksi, jabatan disetujui,
dan minimal 100 soal per jabatan terverifikasi.

## Pemeriksaan otomatis

| Pemeriksaan       | Hasil               | Catatan                                                                                                       |
| ----------------- | ------------------- | ------------------------------------------------------------------------------------------------------------- |
| Lint (ESLint)     | ✅                  | 0 galat, 0 peringatan                                                                                         |
| Format (Prettier) | ✅                  |                                                                                                               |
| Type-check        | ✅                  | `next typegen && tsc --noEmit`                                                                                |
| Validasi konten   | ✅                  | 540 soal (300 SKB), 1 materi, 3 jabatan, kisi-kisi 21 topik                                                   |
| Test unit+integr. | ✅                  | 355 lulus / 0 gagal, 40 berkas (coverage tidak diukur)                                                        |
| Build produksi    | ✅                  | Rute baru: `/skb`, `/skb/[jabatan]`, `/skb/[jabatan]/latihan`, `/admin/jabatan`                               |
| E2E + axe         | ✅                  | 95 lulus, 9 dilewati sengaja, 0 gagal (DB baru, build produksi lokal)                                         |
| CI GitHub Actions | ✅                  | Semua run R3 hijau; di `main` `2bb32f6`: check 71 detik, e2e 126 detik (image Playwright mengatasi apt macet) |
| Audit dependensi  | ✅                  | `pnpm audit --prod`: tidak ada kerentanan                                                                     |
| Secret scan       | ⚠️ tidak dijalankan | `gitleaks` tidak terpasang; grep pola rahasia pada berkas R3 tidak menemukan apa pun                          |
| Pola berisiko     | ✅                  | Tanpa `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`sql.raw`; interpolasi `sql` hanya kolom; tanpa `.env`     |
| Lighthouse        | tidak dijalankan    | Halaman R3 semuanya butuh masuk; halaman publik tidak berubah                                                 |

## Temuan

| #   | Tingkat | Kategori            | Lokasi                           | Masalah                                                                                                                                                                                           | Status / rekomendasi                                                                                                                       |
| --- | ------- | ------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Sedang  | Fungsional / konten | `content/skb`, DB                | 300 soal SKB berstatus `perlu_ditinjau` setelah impor; simulasi SKB butuh 100 soal terverifikasi per jabatan dan jabatan berstatus disetujui. Penulis dan pemeriksa `/periksa-soal` model sejenis | Impor ke produksi, setujui jabatan di `/admin/jabatan`, tinjau soal di `/admin/tinjau` (filter Jabatan). Tinjauan manusia tetap diperlukan |
| 2   | Sedang  | Fungsional / konten | `content/materi`                 | Dibawa dari R2 #2: baru 1 materi; 20 dari 21 topik belum punya materi belajar                                                                                                                     | Buat lewat `/buat-materi`, setujui di `/admin/materi`                                                                                      |
| 3   | Rendah  | Konvensi            | `src/server/skb.ts:57`           | Slug jabatan dari URL tidak divalidasi Zod (dipakai lewat query berparameter, jadi tidak ada injeksi)                                                                                             | Tambahkan skema slug (huruf kecil, angka, tanda hubung, ≤ 100) bila menyentuh berkas ini lagi                                              |
| 4   | Rendah  | Fungsional / UX     | `src/server/dasbor.ts`, analisis | "Simulasi terakhir" di beranda dan grafik `/analisis` hanya menghitung SKD; hasil SKB hanya terlihat di halaman jabatan dan riwayat `/simulasi`                                                   | Disengaja (grafik per subtes SKD dan ambang batas). Pertimbangkan ringkasan SKB di beranda setelah ada pengguna SKB                        |
| 5   | Rendah  | Pengujian           | `tests/e2e/belajar.spec.ts`      | Pernah sekali gagal axe `document-title` saat T-24 (halaman belum selesai memuat `<title>`); lolos di semua run berikutnya dan di CI                                                              | Pantau; bila berulang, tunggu `toHaveTitle` sebelum memanggil axe                                                                          |
| 6   | Rendah  | Dokumentasi         | `docs/TASKS.md`                  | T-22 masih `doing`, T-23/T-24 `review` padahal sudah di `main`                                                                                                                                    | Ditandai `done` di branch ini                                                                                                              |

Hal yang diperiksa dan tidak bermasalah:

- **Otorisasi:** `aksiSetujuiJabatan` memanggil `requireAdmin`, dan `daftarJabatanAdmin`/`setujuiJabatan` memanggil `pastikanAdmin`. Semua halaman `/skb/**` memanggil `requireUser`. Aksi sasaran mengambil `user_id` dari sesi.
- **IDOR:** riwayat, hasil, dan sesi simulasi memfilter `user_id`. Hasil hanya tersedia setelah sesi selesai. Jabatan sasaran hanya mengubah baris pengguna sendiri.
- **Validasi:** `inputSasaran` (`z.uuid().nullable()`), `permintaanSoal` (tepat satu dari `topikId`/`jabatanId`), `inputMulai` (union SKD/SKB; `ZodError` dikembalikan sebagai galat), dan `z.uuid()` di aksi admin.
- **Jabatan draf:** tidak tampil di `/skb`, tidak memberi soal latihan, tidak dapat dijadikan sasaran atau dipakai memulai simulasi. Sasaran yang jabatannya kembali draf tidak lagi dianggap sasaran.
- **Kunci simulasi:** sesi SKB tidak mengirim `kunci` atau pembahasan sebelum selesai (diuji integrasi). Soal dari simulasi yang sedang berjalan tidak muncul di latihan jabatan.
- **Mode uji:** `SMARTENS_SIMULASI_UJI` hanya berlaku bila `DATABASE_URL` menunjuk host lokal.
- **Penilaian:** SKB benar 5, salah/kosong 0, tanpa ambang batas (Kepmen 674/2026 tidak menetapkannya). Jumlah soal 80/100 dan durasi 90/120 menit dibaca dari jabatan dan `pengaturan`.
- **Data pribadi:** jabatan sasaran sudah tercantum di kebijakan privasi, ikut dalam ekspor data (`jabatanSasaranId`, `jabatanId` per sesi), dan terhapus bersama akun. Tidak ada data pribadi baru.
- **Konten:** 270 soal baru orisinal; `/periksa-soal`: 270 cocok, dua catatan pengecoh diperbaiki lalu diperiksa ulang. Kunci A–E merata, panjang opsi seimbang, dan soal yang mirip batch a sudah diganti.
- **Aksesibilitas:** axe di `/skb`, halaman jabatan, latihan SKB, layar CAT SKB, hasil SKB, dan `/admin/jabatan` pada desktop dan 360 px. Tangkapan layar terang dan gelap sudah dicek.

## Checklist Definition of Done

- [x] Kriteria penerimaan T-23 dan T-24 terpenuhi (lihat `docs/TASKS.md`)
- [x] Lint, type-check, test, build, e2e, dan CI lolos
- [x] Tidak ada temuan Kritis/Tinggi
- [x] Aksesibilitas (axe) dan 360 px terang/gelap dicek
- [x] Dokumentasi diperbarui (README, CHANGELOG, TASKS, RILIS)

## Tidak dapat diverifikasi (perlu manusia/infrastruktur)

- Isi DB produksi: apakah konten SKB sudah diimpor, jabatan disetujui, dan soal ditinjau
- UAT R3 di ponsel dan laptop (daftar periksa di `docs/RILIS.md`)
- Kecocokan fakta regulasi pada soal Analis SDM (lihat catatan pada laporan konten SKB putaran 1)
