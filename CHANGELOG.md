# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/).

## [Belum dirilis]

### Ditambahkan

- T-25: laporan review R3 (`docs/REVIEW-R3.md`, tanpa temuan Kritis/Tinggi) dan daftar UAT R3 di `docs/RILIS.md`.

- Konten SKB putaran 1: 270 soal orisinal baru (90 per jabatan, batch b–d) sehingga Guru, Pranata Komputer, dan Analis SDM Aparatur Ahli Pertama masing-masing memiliki 100 soal; status awal `perlu_ditinjau`, belum melalui `/periksa-soal`. Data uji SKB tetap memakai batch a saja.

- T-24: latihan dan simulasi SKB per jabatan — `/skb` (pilih jabatan sasaran), `/skb/[jabatan]` (kompetensi, latihan, simulasi SKB 80/100 soal, 90 menit atau 120 diperpanjang, benar 5, layar CAT yang sama), `/skb/[jabatan]/latihan`; menu SKB, saran SKB di beranda, nama jabatan di riwayat dan hasil simulasi.

- T-23: jabatan SKB (Guru, Pranata Komputer, dan Analis SDM Aparatur Ahli Pertama) di `content/skb/` beserta kompetensi dan sumber publiknya; perintah `/buat-soal-skb`; validator memeriksa lokasi berkas jabatan dan soal SKB; `/admin/jabatan` (stok soal per jabatan, setujui jabatan) dan filter Jabatan di antrean tinjau; 30 soal SKB contoh.

- T-22: laporan review R2 (`docs/REVIEW-R2.md`, tanpa temuan Kritis/Tinggi) dan daftar UAT R2 di `docs/RILIS.md`.

- T-21: `/admin/kisi-kisi` (laporan konten belum lengkap per topik, soal tanpa versi sederhana, setujui/ubah nama subtopik turunan) dan `/admin/pengaturan` (ubah komposisi, durasi, bobot, ambang batas, dan campuran kesulitan beserta rujukan peraturan; tercatat di log audit).

- T-20: soal TIU figural (serial, analogi, penalaran matriks) dari generator SVG deterministik (`pnpm figural:generate`, `/bahas-figural`); kunci dan teks alternatif dihitung kode dan diverifikasi ulang oleh `content:validate`; tampil di latihan, simulasi (sesuai kuota topik), hasil, dan tinjauan admin; 90 soal awal.

- T-19: dasbor di `/beranda` — streak harian menurut zona waktu pengguna (latihan, simulasi, dan ulasan kartu dihitung), simulasi terakhir, saran berikutnya (kartu jatuh tempo, topik terlemah), progres latihan per subtes, dan 10 lencana pencapaian dengan progres; aktivitas kartu dan simulasi kini dicatat di `aktivitas_harian`.

- T-18: `/analisis` dengan grafik skor simulasi per subtes (SVG dari server, garis ambang batas umum berlabel, teks alternatif, tabel alternatif bertaut ke hasil) dan 5 topik terlemah 30 hari terakhir (minimal 5 jawaban, latihan + simulasi) dengan tombol latihan; menu Analisis.

- T-17: kartu hafalan Leitner (`lib/belajar/leitner`, kotak 1–5, jeda 1/2/4/8/16 hari menurut zona waktu pengguna), `/belajar/kartu` dan `/belajar/[subtes]/[topik]/kartu` (lihat jawaban, "Ulangi"/"Sudah hafal"), jumlah kartu jatuh tempo dan kartu baru di beranda, daftar belajar, dan halaman materi.

- T-16: mode belajar `/belajar` dan `/belajar/[subtes]/[topik]` (ringkasan materi, "versi lebih sederhana", tautan ke latihan topik, label materi belum ditinjau), `/admin/materi` (setujui materi beserta kartunya, tercatat di `audit_log`), perintah `/buat-materi`, pengurai Markdown terbatas yang dirender tanpa HTML (`lib/tampilan/markdown`), validator menolak HTML mentah dan lokasi berkas materi yang salah; materi contoh TIU deret angka (10 kartu).

- Konten putaran 1: 120 soal baru (TWK 40, TIU 40 non-figural, TKP 40), semua lolos `/periksa-soal`; status awal `perlu_ditinjau`. Topik silogisme, penalaran induktif, dan analitis kini terisi.

- T-15: halaman 404/galat berbahasa Indonesia, `robots.txt` (hanya halaman publik) dan `sitemap.xml`, tes header keamanan; `docs/REVIEW-R1.md` dan panduan rilis `docs/RILIS.md`.

- T-14: `/akun` (nama panggilan, zona waktu WIB/WITA/WIT, ubah sandi, unduh data JSON lewat `GET /api/akun/ekspor`, hapus akun dengan "HAPUS" + sandi), `/persetujuan` (persetujuan ulang saat versi kebijakan naik).

- T-13: `/simulasi` (cek stok, durasi standar/diperpanjang, riwayat), layar CAT `/simulasi/[id]` (timer dari jam server dengan teks + ikon, panel nomor dijawab/ragu/kosong dengan ikon dan label, ragu-ragu, kosongkan, sebelumnya/berikutnya, autosave dengan antrean `localStorage` dan banner "belum tersimpan", lanjut setelah refresh, dialog konfirmasi selesai, kirim otomatis saat waktu habis), `/simulasi/[id]/hasil` (skor per subtes, tiga skema ambang batas dengan rincian syarat dan rujukan Lampiran II, pembahasan semua soal dengan saringan).

- T-12: API sesi simulasi `POST/GET /api/simulasi`, `GET /api/simulasi/[id]` (tanpa kunci), `PUT …/jawaban`, `POST …/selesai`; satu sesi berjalan per pengguna, cek stok, batas waktu + toleransi dari snapshot, finalisasi idempoten dan otomatis saat diakses, pemeriksaan Origin.

- T-11: pustaka penilaian SKD/SKB dan evaluasi tiga skema ambang batas dari snapshot `pengaturan` (`lib/penilaian`); pemilihan soal simulasi dengan kuota rata per topik, campuran kesulitan, prioritas soal belum dilihat, pengisian dari kesulitan/topik lain, dan laporan kekurangan stok (`lib/simulasi`); `ambilSnapshotSeleksi`.

- T-10: `/latihan` (daftar topik TWK/TIU/TKP dengan progres) dan `/latihan/[subtes]/[topik]` (filter kesulitan, soal acak yang belum dijawab didahulukan, pembahasan langsung setelah menjawab, skor bobot TKP, "jelaskan lebih sederhana", lencana "perlu ditinjau", tombol "laporkan soal" dengan batas laju); mencatat `jawaban_latihan` dan `aktivitas_harian` per tanggal zona waktu pengguna. Kunci/pembahasan baru dikirim setelah menjawab.

- T-09: `/admin/tinjau` (filter subtes/topik/kesulitan/bendera/status, soal berbendera & berlaporan di atas, pintasan S/T/E/J/K, setujui, tolak dengan alasan), `/admin/soal/[id]` (edit lalu setujui, audit sebelum/sesudah), `/admin/laporan`, `/admin/impor`, peta cakupan topik × kesulitan × status di `/admin`; komponen `TampilanSoal`/`TampilanPembahasan` dipakai bersama pratinjau admin dan peserta.

- T-08: admin `/admin` (ringkasan), `/admin/undangan` (buat dengan kuota/masa berlaku/catatan, salin kode & tautan, nonaktifkan, pemakaian), `/admin/pengguna` (daftar, sandi sementara tampil sekali, nonaktifkan/aktifkan); semua aksi tercatat di `audit_log`.
- E2E dengan DB sungguhan (PGlite socket): alur undangan → daftar → sandi sementara → wajib ganti → nonaktif; `pnpm db:lokal` untuk mencoba tanpa Neon.

- T-07: identitas visual Smartens (toska + tembaga, Plus Jakarta Sans, logo sendiri), tema terang/gelap/sistem lewat cookie (tanpa skrip inline, tanpa kedipan), header dengan menu seluler tanpa JS, footer berisi disclaimer/sumber/privasi, halaman `/`, `/tentang` (data dari berkas konten), `/privasi` (UU PDP, transfer ke Singapura), `vercel.json` wilayah `sin1`, tes axe di kedua tema.

- T-06: autentikasi Better Auth (email + sandi, plugin admin): `/masuk`, `/daftar` dengan kode undangan dan persetujuan privasi berversi, `/ganti-sandi` (wajib bila sandi sementara), keluar; `requireUser()`/`requireAdmin()`; batas laju di DB; `proxy.ts` dengan cek sesi optimistis dan CSP bernonce; header keamanan; `pnpm bootstrap:admin`; tes e2e axe.

- T-05: perintah Claude Code `/buat-soal` dan `/periksa-soal` (pemeriksa tidak melihat kunci; perbandingan oleh kode), skrip `content:tanpa-kunci` dan `content:tulis-periksa`, batch percobaan 30 soal (TWK, TIU numerik, TKP).

- T-04: `pnpm content:import [--dry-run]` — impor idempoten (soal baru `perlu_ditinjau`, soal terverifikasi yang berubah kembali ditinjau, soal ditolak tidak ditimpa, bendera diperbarui), subtopik turunan, jabatan, materi & kartu, catatan `import_run`.

### Diubah

- Hak tabel kini diberikan oleh `pnpm db:hak-akses` (sebagai `migrator`, pemilik tabel); `peran.sql` hanya mengatur schema dan dijalankan sebelum migrasi. Diuji di Neon staging: migrasi, seed, dan impor 150 soal berhasil dengan peran terbatas.

- `pnpm db:migrate` memakai `scripts/migrasi.ts` (menampilkan sebab galat dan saran); `peran.sql` kini punya Bagian A (`GRANT CREATE ON SCHEMA public TO migrator`, sebelum migrasi pertama, wajib di Postgres 15+) dan Bagian B; panduan Neon di `docs/RILIS.md` diperjelas (auto-delete, pooling per peran).

- `pnpm db:lokal` membuat folder `.data/` bila belum ada (sebelumnya gagal ENOENT); skrip CLI (seed, impor, bootstrap admin) menampilkan penyebab galat DB, mis. ECONNREFUSED, beserta saran.

- Tes memakai batch percobaan tetap (`tests/bantuan/konten-uji.ts`) agar penambahan konten tidak mengubah angka uji.

- Keamanan: soal di simulasi yang sedang berjalan tidak lagi muncul/dinilai di latihan (kunci tidak bocor sebelum sesi selesai); Origin tidak valid di API simulasi kini 403.

- Kebijakan privasi versi 2026-12-18: menambahkan laporan soal ke daftar data dan menjelaskan catatan audit admin; pengguna lama diminta menyetujui ulang.

- Pemilihan soal simulasi: soal baru dari topik lain didahulukan atas soal lama di topik sendiri. Bentuk `SkorSimulasi` kini menyimpan rekap per subtes dan rincian syarat tiap skema.

- `skorJawaban` dipindah ke `lib/penilaian/skor.ts` dan kini menerima bobot dari snapshot.

- Aturan isi soal dipisah (`periksaIsiSoal`) dan dipakai bersama validator berkas dan form edit admin (`isiSoalSchema`).

- Koneksi DB memilih driver sesuai URL (`pg` untuk localhost, Neon untuk lainnya) di aplikasi dan semua skrip.

- `cacheComponents` dimatikan; semua halaman dirender dinamis agar CSP bernonce berlaku.
- Klien DB dibuat saat pertama dipakai (build tidak butuh `DATABASE_URL`).

- Pembaca angka opsi mengenali satuan gabungan (mis. "48 km/jam").

- `db:seed` tidak lagi menimpa pengaturan seleksi yang sudah ada (pakai `--timpa-pengaturan` untuk menimpa).
- Slug subtopik turunan wajib unik per subtes.

- T-03: skema konten soal/materi/jabatan (Zod), `pnpm content:validate` (aturan struktur, verifikasi hitungan TIU oleh kode, kemiripan trigram, bendera hasil `/periksa-soal`), dijalankan di CI.

- T-02: skema basis data (22 tabel, Drizzle) + migrasi awal, seed idempoten kisi-kisi Kepmen PANRB 674/2026 (21 topik) dan pengaturan seleksi (komposisi, bobot, 3 skema ambang batas), skrip hak akses peran DB.

- T-01: kerangka Next.js 16, TypeScript strict, Tailwind 4, ESLint + Prettier, Vitest, Playwright, CI GitHub Actions.
- Dokumen PRD v0.3, arsitektur v0.1, dan rencana tugas.
