# Rencana Tugas: Smartens

Acuan: `docs/PRD.md` v0.3, `docs/ARSITEKTUR.md` v0.1 (keduanya disetujui 17-12-2026).
Satu tugas = satu branch = satu PR. Status: todo | doing | review | done.

| Rilis                   | Target      | Tugas       |
| ----------------------- | ----------- | ----------- |
| R1 — Inti SKD           | 10 Jan 2027 | T-01 … T-15 |
| R2 — Belajar & analisis | 24 Jan 2027 | T-16 … T-22 |
| R3 — SKB                | 28 Feb 2027 | T-23 … T-25 |

Jalur paralel: begitu T-05 selesai (sekitar 21 Des), admin mulai membuat dan meninjau soal setiap hari sambil fitur lain dikerjakan.
Target R1: ≥ 500 soal terverifikasi.

---

## R1 — Inti SKD

## T-01: Setup repo, tooling, dan CI

- Status: review
- User story: — (fondasi)
- Kriteria penerimaan:
  - [x] Next.js 16 + TypeScript strict + Tailwind 4 + `src/` + alias `@/*`; `pnpm dev` jalan
  - [x] ESLint (flat) + Prettier; skrip `lint`, `format`, `typecheck`, `test`, `e2e`, `build`
  - [x] Vitest dengan 1 tes contoh; Playwright terpasang dengan 1 tes smoke
  - [x] `.env.example` (semua variabel ARSITEKTUR §10, tanpa nilai), `.gitignore` menolak `.env*`
  - [x] README dasar (prasyarat, perintah, struktur), CHANGELOG
  - [x] `.github/workflows/ci.yml`: install → lint → typecheck → test → build → audit
- Catatan teknis: pnpm via corepack. Repo GitHub belum ditentukan, jadi CI belum dijalankan di remote.

## T-02: Skema DB, migrasi, dan seed kisi-kisi

- Status: review
- User story: US-04, US-10
- Kriteria penerimaan:
  - [x] Skema Drizzle semua tabel ARSITEKTUR §5 + migrasi SQL (`0000_awal`). Tabel inti Better Auth ikut dibuat di sini karena dirujuk FK; dicocokkan ulang dengan `better-auth generate` di T-06
  - [x] `content/kisi-kisi/kepmen-674-2026.json`: 3 subtes, kelompok TIU, 21 topik resmi + tujuan pengukuran + acuan lampiran
  - [x] `content/pengaturan/seleksi-2026.json`: komposisi 30/35/45, durasi 100/130, bobot, 3 skema ambang batas, parameter SKB
  - [x] Seed idempoten; tes integrasi PGlite memastikan migrasi + seed berhasil
  - [x] Skrip SQL pembuatan peran `app_rw`, `content_import`, `migrator` (ARSITEKTUR §5.4)

## T-03: Skema konten + `content:validate`

- Status: review
- User story: US-05
- Kriteria penerimaan:
  - [x] Skema Zod untuk batch soal, materi, jabatan (`src/lib/content/schema.ts`)
  - [x] Validasi: 5 opsi, kunci valid, bobot TKP {1..5} unik + alasan, topik ada di kisi-kisi, `versiSederhana` wajib
  - [x] Hitung ulang `hitung` (deret, aritmetika dasar, perbandingan) dan cocokkan dengan opsi kunci
  - [x] Kemiripan trigram/Jaccard: > 0,8 diberi bendera, > 0,95 ditolak
  - [x] Pesan galat menyebut file, ID soal, dan aturan yang dilanggar; kode keluar ≠ 0 bila gagal
  - [x] Tes unit untuk setiap aturan

## T-04: `content:import` + peran impor

- Status: review
- User story: US-05, US-07
- Kriteria penerimaan:
  - [x] Upsert per ID; soal baru berstatus `perlu_ditinjau`; soal terverifikasi yang berubah kembali ditinjau (versi naik); soal ditolak tidak ditimpa
  - [x] `--dry-run` menampilkan ringkasan tanpa menulis
  - [x] Mencatat `import_run`; berjalan dengan `CONTENT_IMPORT_DATABASE_URL`
  - [x] Tes integrasi: impor dua kali tidak menggandakan; perubahan memicu tinjau ulang

## T-05: Perintah Claude Code untuk konten (+ batch percobaan)

- Status: review
- User story: US-05
- Kriteria penerimaan:
  - [x] `.claude/commands/buat-soal.md` dan `periksa-soal.md` dengan instruksi baku (acuan Kepmen, format, larangan menyalin, panduan kesulitan, pembahasan + versi sederhana)
  - [x] Panduan singkat alur konten di README
  - [x] Batch percobaan: 10 soal per subtes (TWK, TIU numerik, TKP) lolos `content:validate`
  - [x] Admin menilai kualitas batch percobaan; prompt diperbaiki sebelum produksi massal

## T-06: Autentikasi

- Status: review
- User story: US-01, US-02
- Kriteria penerimaan:
  - [x] Better Auth (email + sandi, plugin admin), tabel + migrasi, batasan laju di DB (5 kali per 15 menit)
  - [x] `/daftar` dengan kode undangan (transaksi + kunci baris), persetujuan privasi berversi
  - [x] `/masuk`, keluar, `/ganti-sandi` wajib bila `must_change_password`
  - [x] `requireUser()`/`requireAdmin()`; `proxy.ts` (cek optimistis) + header keamanan + CSP nonce
  - [x] `pnpm bootstrap:admin`
  - [x] Tes integrasi: undangan kedaluwarsa/habis/balapan, peserta ditolak di aksi admin

## T-07: Tata letak, tema, halaman publik

- Status: review
- User story: US-18, US-19
- Kriteria penerimaan:
  - [x] Identitas visual Smartens (warna, tipografi, logo teks sendiri); mode terang/gelap mengikuti sistem + tombol ganti
  - [x] Navigasi mobile-first (360 px) dan desktop; footer dengan sumber, disclaimer, privasi
  - [x] `/`, `/tentang` (Kepmen 674/2026, disclaimer, penjelasan soal AI), `/privasi` (UU PDP, transfer ke Singapura, hak pengguna, kontak)
  - [x] Tes axe: tidak ada pelanggaran serius di kedua tema

## T-08: Admin — undangan & pengguna

- Status: review
- User story: US-01, US-02
- Kriteria penerimaan:
  - [x] `/admin/undangan`: buat (kuota, kedaluwarsa, catatan), nonaktifkan, lihat pemakaian
  - [x] `/admin/pengguna`: daftar, setel sandi sementara (tampil sekali), nonaktifkan
  - [x] Semua aksi tercatat di `audit_log`

## T-09: Admin — tinjauan soal & laporan

- Status: review
- User story: US-06, US-07
- Kriteria penerimaan:
  - [x] `/admin/tinjau`: filter subtes/topik/kesulitan/bendera; soal berbendera di atas; pintasan keyboard (S setujui, T tolak, E edit, J/K navigasi)
  - [x] Setujui / edit lalu setujui / tolak dengan alasan; tercatat siapa dan kapan
  - [x] `/admin/laporan` untuk laporan peserta; `/admin/impor` riwayat impor; peta jumlah soal per topik × kesulitan × status
  - [x] Pratinjau soal sama persis dengan tampilan peserta

## T-10: Latihan per topik

- Status: review
- User story: US-08
- Kriteria penerimaan:
  - [x] Pilih subtes → topik → kesulitan; soal acak (yang belum dijawab diprioritaskan)
  - [x] Setelah menjawab: benar/salah atau bobot, pembahasan (langkah, rumus cepat, trik, alasan bobot TKP), tombol "versi lebih sederhana"
  - [x] Lencana "perlu ditinjau" untuk soal yang belum diverifikasi; tombol "laporkan soal"
  - [x] Mencatat `jawaban_latihan` dan `aktivitas_harian`
- Catatan: soal figural belum ditampilkan di latihan sampai penampil figural tersedia; skor per soal (`src/lib/latihan/skor.ts`) dipakai ulang di T-11.

## T-11: Pustaka penilaian & pemilihan soal

- Status: review
- User story: US-09, US-10
- Kriteria penerimaan:
  - [x] Fungsi murni skor SKD/SKB dan evaluasi 3 skema ambang batas dari snapshot pengaturan
  - [x] Pemilihan soal: kuota per topik, campuran kesulitan, prioritas soal belum dilihat, deteksi stok kurang
  - [x] Tes unit termasuk nilai batas (65/80/166, total 311 & TIU 85, total 286 & TIU 60) dan kasus kosong
- Catatan: `src/lib/penilaian/{skor,snapshot}.ts`, `src/lib/simulasi/{pilih-soal,acak}.ts`, `src/server/pengaturan.ts`. Pemilihan deterministik per seed (mulberry32) agar sesi bisa direproduksi.

## T-12: Simulasi — API sesi

- Status: review
- User story: US-09
- Kriteria penerimaan:
  - [x] `POST /api/simulasi`, `GET /api/simulasi/[id]` (tanpa kunci), `PUT …/jawaban`, `POST …/selesai` sesuai ARSITEKTUR §7
  - [x] Satu sesi berjalan per pengguna; jawaban ditolak setelah batas + 30 dtk; finalisasi idempoten dan otomatis saat diakses
  - [x] Tes integrasi: IDOR (sesi orang lain → 404), lewat batas waktu, selesai ganda

## T-13: Simulasi — antarmuka CAT & hasil

- Status: review
- User story: US-09, US-10
- Kriteria penerimaan:
  - [x] Layar CAT: soal, opsi, ragu-ragu, sebelumnya/berikutnya, panel nomor (status warna + ikon), timer yang tidak hanya mengandalkan warna
  - [x] Autosave dengan antrean `localStorage` + banner "belum tersimpan"; lanjut setelah refresh
  - [x] Konfirmasi selesai (menampilkan jumlah kosong/ragu); kirim otomatis saat waktu habis
  - [x] `/simulasi/[id]/hasil`: skor per subtes, status 3 skema, pembahasan semua soal
  - [x] E2E: simulasi singkat (durasi uji) di 360 px + keyboard-only

## T-14: Akun & hak data pribadi

- Status: review
- User story: US-03
- Kriteria penerimaan:
  - [x] `/akun`: nama panggilan, ubah sandi, zona waktu (WIB/WITA/WIT)
  - [x] Unduh data JSON (semua tabel milik pengguna)
  - [x] Hapus akun (ketik "HAPUS" + sandi) → cascade; tes integrasi memastikan tidak ada sisa baris
  - [x] Persetujuan ulang: bila `consent_version` pengguna < `VERSI_PERSETUJUAN`, minta setuju versi baru saat masuk (dijanjikan di `/privasi`)

## T-15: QA & rilis R1

- Status: done
- User story: semua R1
- Kriteria penerimaan:
  - [x] Repo GitHub + Vercel + Neon `staging` + peran DB; env Preview diset di Vercel (staging jalan dan dicek admin, 19 Des)
  - [x] Neon `production`: peran, `peran.sql`, migrasi, hak akses, seed, impor, admin; env Production di Vercel (pemilik, 23 Des)
  - [x] Skill `review-standar-website` dijalankan; temuan kritis diperbaiki (`docs/REVIEW-R1.md`)
  - [ ] UAT admin di staging (ponsel + laptop); ≥ 500 soal terverifikasi
  - [ ] Checklist Fase 6 (HTTPS, header, privasi, backup, rollback); deploy produksi setelah persetujuan eksplisit
- Catatan: panduan langkah Neon/Vercel/UAT/produksi/rollback di `docs/RILIS.md`. Butir lain menunggu admin.

## R2 — Belajar & analisis

## T-16: Materi — `/buat-materi`, impor, halaman belajar

- Status: done · User story: US-11, US-12
- Kriteria penerimaan:
  - [x] Perintah `/buat-materi`; skema + impor materi dan kartu
  - [x] `/belajar/[subtes]/[topik]`: ringkasan, versi sederhana, tautan ke latihan topik
  - [x] Markdown dirender tanpa HTML mentah
- Catatan: pengurai Markdown sendiri (subset: judul, paragraf, daftar, kutipan, tabel, tebal/miring/kode) menghasilkan pohon data yang dirender sebagai elemen React, jadi tidak ada `dangerouslySetInnerHTML`; `content:validate` juga menolak tag HTML. Materi `draf` tetap tampil berlabel; admin menyetujuinya di `/admin/materi` (kartu ikut disetujui). Tampilan kartu hafalan menyusul di T-17. Satu materi contoh: TIU deret angka.

## T-17: Kartu hafalan (Leitner)

- Status: done · User story: US-11
- Kriteria penerimaan:
  - [x] Kotak 1–5 dengan jeda 1/2/4/8/16 hari; tombol "sudah hafal"/"ulangi"; jumlah kartu jatuh tempo di dasbor
  - [x] Tes unit Leitner
- Catatan: "sudah hafal" naik satu kotak (kartu baru → kotak 1) dan jatuh tempo pada 00.00 waktu lokal pengguna setelah jedanya; "ulangi" kembali ke kotak 1 dan muncul lagi di akhir sesi yang sama. Antrean: kartu jatuh tempo terlama dulu, lalu kartu baru, maksimal 20 per muatan. Jumlah jatuh tempo tampil di `/beranda` (dasbor sementara sampai T-19) dan `/belajar`. Ulasan kartu belum dihitung ke `aktivitas_harian`; diputuskan bersama aturan streak di T-19.

## T-18: Analisis hasil

- Status: done · User story: US-13
- Kriteria penerimaan:
  - [x] Grafik skor per subtes per simulasi (dengan garis ambang batas umum), aksesibel (tabel alternatif)
  - [x] 5 topik terlemah (minimal 5 jawaban, 30 hari terakhir) + tombol latihan
- Catatan: grafik SVG buatan sendiri yang dirender di server (bukan Recharts), karena CSP produksi melarang atribut `style` inline yang dipakai pustaka grafik. Tiga grafik kecil (TWK/TIU/TKP) dengan sumbu-y masing-masing; ambang batas umum diambil dari skor tersimpan tiap sesi (snapshot), digambar putus-putus dan berlabel; teks alternatif ringkas + tabel. Kelemahan dihitung per **topik** (bukan subtopik, karena kebanyakan soal belum bersubtopik dan latihan berjalan per topik) dari jawaban latihan + simulasi selesai; persentase skor (TKP: bobot/5); jawaban kosong di simulasi tidak dihitung.

## T-19: Dasbor, streak, lencana

- Status: done · User story: US-14
- Kriteria penerimaan:
  - [x] Progres per subtes, streak sesuai zona waktu pengguna, minimal 8 lencana (simulasi pertama, lolos ambang batas umum, streak 7/30 hari, 100/500 soal, semua topik dicoba, …)
  - [x] Tes unit streak lintas zona waktu
- Catatan: dasbor memakai rute `/beranda` yang sudah ada (tujuan setelah masuk), bukan `/dasbor`. Hari aktif = menjawab soal latihan, menyelesaikan simulasi (dicatat pada tanggal sesi selesai), atau mengulas kartu (keputusan pemilik, 20 Des). Streak belum putus selama hari ini atau kemarin aktif. 10 lencana di `lib/belajar/lencana.ts`; disimpan saat dasbor dibuka dan tidak dicabut. "Semua topik" = semua topik SKD yang sudah punya soal.

## T-20: TIU figural

- Status: done · User story: US-15
- Kriteria penerimaan:
  - [x] Generator SVG deterministik untuk serial, analogi, penalaran matriks (+ teks alternatif)
  - [x] `figural-generate` + `/bahas-figural` → `content/figural/`; impor seperti soal lain
  - [x] Simulasi memakai figural sesuai kuota topik; tampil jelas di 360 px dan mode gelap
- Catatan: 90 soal figural awal (30 per topik, campuran 9/15/6) berstatus `perlu_ditinjau` setelah impor. Analogi diperiksa tidak ambigu terhadap semua perubahan lain di pustaka (termasuk pencerminan). Gambar, opsi, dan kunci figural tidak bisa disunting di form admin; soal yang gambarnya bermasalah ditolak. Pembahasan otomatis ditulis kode; `/bahas-figural` opsional.

## T-21: Admin — kisi-kisi turunan & pengaturan

- Status: done · User story: US-04, US-10
- Kriteria penerimaan:
  - [x] Setujui/ubah subtopik turunan; ubah pengaturan seleksi beserta rujukan (tercatat di audit)
  - [x] Laporan "konten belum lengkap" (tanpa versi sederhana/materi)
- Catatan: `/admin/kisi-kisi` (kelengkapan per topik resmi: soal terverifikasi, versi sederhana, materi disetujui, kartu; soal tanpa versi sederhana; subtopik turunan setujui/ubah nama) dan `/admin/pengaturan` (form terstruktur; nilai maksimum dihitung dari komposisi × bobot; ambang batas ≤ nilai maksimum; audit `pengaturan.ubah` sebelum/sesudah + catatan). Sesi simulasi memakai snapshot, jadi tidak terpengaruh. Perubahan di DB tidak menulis balik ke `content/`; nama subtopik tertimpa bila berkas kisi-kisi diimpor dengan nama berbeda (status tidak pernah turun).

## T-22: QA & rilis R2

- Status: doing
- Kriteria penerimaan:
  - [x] Skill `review-standar-website` dijalankan untuk T-16 … T-21; tidak ada temuan Kritis/Tinggi (`docs/REVIEW-R2.md`)
  - [ ] Konten belajar: materi + kartu disetujui untuk topik resmi; soal figural ditinjau
  - [x] UAT fitur oleh pemilik; dinyatakan sesuai (23 Des)
  - [ ] Deploy produksi setelah persetujuan eksplisit (bergantung pada T-15)
- Catatan: R2 tidak menambah migrasi DB. Perbaikan CI e2e (image Playwright) ada di branch `fix/ci-e2e-kontainer`. Daftar UAT R2 di `docs/RILIS.md`.

## R3 — SKB

## T-23: Jabatan & konten SKB

- Status: done · User story: US-16
- Kriteria penerimaan:
  - [x] `content/skb/<jabatan>/jabatan.json` untuk Guru, Pranata Komputer AP, Analis SDM Aparatur AP
  - [x] Perintah `/buat-soal-skb`; validasi + impor; tinjauan memakai antrean yang sama (filter jabatan)
- Catatan: kompetensi tiap jabatan diambil dari daftar materi pokok SKB BKN (Surat B/1625/M.SM.01.00/2021, Lampiran I) dan peraturan JF terkait (PermenPANRB 21/2024 Guru, 32/2020 Pranata Komputer, 37/2020 Analis SDM Aparatur); uraiannya ditulis sendiri. Ketiganya tidak dominan hitungan, jadi 100 soal/90 menit (Kepmen Lampiran I huruf G). Validator mewajibkan `content/skb/<slug>/jabatan.json` dan soal SKB hanya di `content/skb/<jabatan>/soal/`. `/admin/jabatan`: stok soal per jabatan, tautan antrean tinjau per jabatan, setujui jabatan (audit `jabatan.setujui`; impor tidak menurunkan status). Batch contoh 10 soal per jabatan (`perlu_ditinjau`, belum melalui `/periksa-soal`). `/periksa-soal` kini menerima folder `content/skb/`. Soal SKB tidak muncul di latihan/peta cakupan SKD; latihan dan simulasi SKB menyusul di T-24.

## T-24: Latihan & simulasi SKB

- Status: done · User story: US-17
- Kriteria penerimaan:
  - [x] Pilih jabatan sasaran; latihan per jabatan
  - [x] Simulasi SKB 80/100 soal, 90 menit (opsi 120), skor benar 5; memakai komponen CAT yang sama
- Catatan: `/skb` (daftar jabatan yang sudah disetujui admin, jadikan/hapus sasaran; sasaran tampil pertama dan di saran beranda), `/skb/[jabatan]` (uraian & kompetensi, progres latihan, simulasi SKB dengan cek stok, riwayat per jabatan), `/skb/[jabatan]/latihan` (filter kesulitan, komponen latihan yang sama). Jumlah soal dan durasi diambil dari jabatan dan `pengaturan` (snapshot `skb`); hasil SKB tanpa ambang batas karena Kepmen 674/2026 tidak menetapkannya. Jabatan yang kembali draf tidak dianggap sasaran dan soalnya tidak tampil. Ekspor data memuat jabatan sasaran dan jabatan tiap sesi. Simulasi SKB baru bisa dimulai setelah ≥100 soal jabatan itu terverifikasi (saat ini 10 per jabatan).

## T-25: QA & rilis R3

- Status: doing
- Kriteria penerimaan:
  - [x] Review standar (`docs/REVIEW-R3.md`: layak merge, tanpa temuan Kritis/Tinggi)
  - [ ] UAT R3 (daftar periksa di `docs/RILIS.md`) oleh pemilik
  - [x] Deploy setelah persetujuan (kode R3 di `main` lewat PR #28; tanpa migrasi; produksi sudah melayani `/skb`)
- Catatan: tersisa di sisi pemilik: impor konten SKB ke produksi, setujui jabatan, tinjau ≥ 100 soal per jabatan, lalu UAT R3.
