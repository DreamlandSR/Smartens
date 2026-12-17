# PRD: Smartens — Latihan Tes CPNS (SKD & SKB)

Versi: 0.3 (draf) · Tanggal: 17 Desember 2026 · Pemilik: Admin proyek · Status: **disetujui** (Gerbang 1, 17-12-2026)

## 1. Latar belakang & tujuan

Smartens adalah website latihan CPNS untuk pemilik dan beberapa teman. Tujuannya membantu peserta
**memahami materi**, bukan menghafal kunci jawaban. Soal dan materi dibuat dengan AI (**Claude Code yang dijalankan
admin di komputernya**) berdasarkan materi resmi seleksi. Hasilnya disimpan sebagai file konten, diimpor ke Smartens,
ditinjau admin, lalu dipakai ulang. Website sendiri **tidak memanggil AI** dan tidak menyimpan API key apa pun.

### Sumber acuan resmi

- **Keputusan MenPANRB No. 674 Tahun 2026** tentang Mekanisme Seleksi Pengadaan PNS dan Nilai Ambang Batas SKD
  Tahun Anggaran 2026 (ditetapkan 20 November 2026). Salinan: `docs/sumber/2026kepmenpanrb674.pdf` (sumber: jdih.menpan.go.id).
  - Lampiran I huruf F: materi SKD, durasi, jumlah soal, dan pembobotan.
  - Lampiran I huruf G: ketentuan SKB.
  - Lampiran II: nilai ambang batas SKD.
- Peraturan MenPANRB No. 18 Tahun 2026 tentang Pengadaan Pegawai ASN (dirujuk oleh Kepmen di atas).

### Keputusan yang sudah diambil

| Tanggal    | Keputusan                                                                                                                                                                                                                                                                                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 17-12-2026 | Login dengan email + kata sandi; pendaftaran hanya dengan kode undangan dari admin                                                                                                                                                                                                                                                                                  |
| 17-12-2026 | Hanya admin yang membuat soal/materi dengan AI                                                                                                                                                                                                                                                                                                                      |
| 17-12-2026 | **AI dijalankan lewat Claude Code di komputer admin (langganan pribadi), bukan dari website.** Opsi 9router dengan OAuth langganan ditolak karena melanggar ketentuan Anthropic (kredensial konsumen tidak boleh dipakai di aplikasi yang melayani orang lain) dan berisiko keamanan. "Jelaskan lebih sederhana" menjadi versi sederhana yang disiapkan sebelumnya. |
| 17-12-2026 | Hosting gratis/murah (serverless + Postgres terkelola)                                                                                                                                                                                                                                                                                                              |
| 17-12-2026 | Kisi-kisi diambil dari PDF Kepmen 674/2026 yang diunggah admin                                                                                                                                                                                                                                                                                                      |
| 17-12-2026 | Tenggat mengikuti jadwal seleksi resmi CPNS 2026 (lihat §1.1)                                                                                                                                                                                                                                                                                                       |
| 17-12-2026 | Di mode latihan, soal "perlu ditinjau" boleh tampil dengan label; simulasi hanya memakai soal terverifikasi                                                                                                                                                                                                                                                         |
| 17-12-2026 | Jabatan SKB awal mengikuti rekomendasi (§4, butir 9)                                                                                                                                                                                                                                                                                                                |
| 17-12-2026 | Nama produk: **Smartens**                                                                                                                                                                                                                                                                                                                                           |

### 1.1 Jadwal resmi & target rilis

Sumber resmi BKN (artikel 23 dan 25 November 2026) menyebut pendaftaran mulai 27 November 2026, seleksi administrasi
pada Desember 2026, dan **SKD serta SKB direncanakan Januari–Maret 2027**. Target penetapan NIP adalah 1 Juni 2027.
Beberapa portal informasi non-resmi menyebut SKD pada 2–21 Februari 2027 (mengutip surat Kepala BKN), tetapi tanggal ini
belum terverifikasi dari sumber resmi. **Perencanaan memakai asumsi terburuk: SKD paling cepat awal Februari 2027.**
Begitu BKN mengumumkan jadwal peserta di SSCASN, tanggal pastinya dicek ulang dan rencana ini diperbarui.

| Rilis                       | Target               | Isi                                                                                                     | Alasan                                      |
| --------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **R1 — Inti SKD**           | **10 Januari 2027**  | Akun, kisi-kisi, bank soal + tinjauan, latihan + pembahasan, simulasi CAT, skor dasar                   | Memberi ±3–4 minggu latihan sebelum SKD     |
| **R2 — Belajar & analisis** | **24 Januari 2027**  | Mode belajar, kartu hafalan, versi sederhana, analisis lengkap, dasbor/streak/lencana, soal TIU figural | Memperdalam pemahaman menjelang SKD         |
| **R3 — SKB**                | **28 Februari 2027** | Soal SKB per jabatan dan simulasi SKB                                                                   | SKB berlangsung setelah hasil SKD diumumkan |

## 2. Ukuran keberhasilan (KPI)

| KPI                                           | Target                                                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Bank soal SKD terverifikasi                   | ≥ 500 saat R1 (cukup untuk beberapa simulasi berbeda); ≥ 1.500 sebelum SKD                        |
| Soal AI yang ditolak/diperbaiki saat tinjauan | < 15%                                                                                             |
| Peserta mengerjakan simulasi CAT              | ≥ 2 kali per minggu per peserta selama Januari 2027                                               |
| Perkembangan skor                             | Rata-rata skor simulasi terakhir > simulasi pertama; mayoritas peserta melewati ambang batas umum |
| Biaya AI tambahan                             | Rp0 (memakai langganan Claude yang sudah ada)                                                     |
| Biaya hosting bulanan                         | Rp0                                                                                               |

## 3. Pengguna & peran

| Peran               | Jumlah | Hak akses                                                                                                                                                                                                                                                          |
| ------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Admin** (pemilik) | 1      | Semua akses peserta, ditambah: membuat konten dengan Claude Code dan mengimpornya, kelola kisi-kisi, tinjau/edit/tolak soal dan materi, kelola jabatan SKB, buat kode undangan, atur parameter seleksi (komposisi, durasi, ambang batas), reset kata sandi peserta |
| **Peserta**         | ± 5–20 | Latihan, mode belajar, simulasi, analisis hasil, SKB, laporkan soal, kelola data pribadinya sendiri                                                                                                                                                                |
| Tamu                | —      | Halaman depan, tentang/disclaimer/sumber, kebijakan privasi, masuk, daftar                                                                                                                                                                                         |

Perangkat utama: ponsel (browser), lalu laptop. Lebar minimum 360 px.

## 4. Ruang lingkup

### 4.1 Struktur materi (dari Kepmen 674/2026, Lampiran I huruf F)

| Subtes            | Topik / subtopik resmi                                                                                                                                                       |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TWK** (30 soal) | Nasionalisme · Integritas · Bela negara · Empat konsensus kebangsaan (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika) · Bahasa Indonesia                                    |
| **TIU** (35 soal) | _Verbal:_ silogisme, penalaran induktif, analitis · _Numerik:_ berhitung, deret angka, perbandingan kuantitatif, soal cerita · _Figural:_ serial, analogi, penalaran matriks |
| **TKP** (45 soal) | Pelayanan publik · Jejaring kerja · Sosial budaya · Adaptasi terhadap perkembangan TIK · Profesionalisme · Anti radikalisme                                                  |

Kepmen hanya merinci sampai tingkat ini. Rincian yang lebih kecil (misalnya "silogisme: modus ponens") dibuat AI sebagai
**draf** dengan label "turunan, bukan teks resmi", lalu diverifikasi admin.

Parameter resmi yang disimpan sebagai pengaturan (bisa diubah bila ada peraturan baru):

- SKD: 110 soal, 100 menit (130 menit untuk penyandang disabilitas sensorik netra pada kebutuhan khusus).
- Bobot: TWK dan TIU benar 5, salah/kosong 0; TKP 1–5, kosong 0. Nilai maksimum TWK 150, TIU 175, TKP 225 (total 550).
- **Ambang batas kebutuhan umum:** TWK 65, TIU 80, TKP 166.
- **Kebutuhan khusus cum laude dan diaspora:** total ≥ 311 dan TIU ≥ 85.
- **Kebutuhan khusus disabilitas dan putra/putri Papua:** total ≥ 286 dan TIU ≥ 60.
- **Olahragawan berprestasi:** ambang batas relatif (nilai terendah pelamar), jadi tidak bisa disimulasikan.
- SKB: 90 menit (120 menit untuk disabilitas sensorik netra); 80 soal bila materi dominan perhitungan, 100 soal bila tidak; benar 5, salah/kosong 0.

### 4.2 Termasuk (MVP, R1–R3)

1. **Kisi-kisi terstruktur** seperti §4.1, setiap butir menyertakan rujukan peraturan. _(R1)_
2. **Bank soal AI lewat alur konten (R1):**
   - Admin menjalankan perintah Claude Code di repo (misalnya `/buat-soal TIU deret-angka sedang 20`) untuk membuat soal TWK/TIU (verbal dan numerik)/TKP per subtopik dan tingkat kesulitan.
   - Hasilnya ditulis ke `content/` sebagai file JSON, lalu diperiksa skrip validasi.
   - Soal diimpor ke basis data dengan status "perlu ditinjau" dan ditinjau di halaman admin.
3. **TIU figural**: soal gambar dibuat oleh **generator berbasis kode** (SVG berparameter: rotasi, jumlah, pola), jadi kuncinya pasti benar. Pembahasannya ditulis lewat alur konten. _(R2)_
4. **Pembahasan** tiap soal: langkah demi langkah, rumus cepat, trik; cara hitung singkat untuk TIU; alasan bobot 1–5 tiap opsi untuk TKP. _(R1)_
5. **Latihan** per subtopik/subtes dengan pembahasan langsung. Soal yang belum diverifikasi tampil dengan label "perlu ditinjau". _(R1)_
6. **Simulasi CAT SKD**: 110 soal, 100 menit (opsi 130 menit), navigasi nomor, ragu-ragu, kirim otomatis. Hanya memakai soal terverifikasi. _(R1; sebelum figural tersedia di R2, kuota TIU diisi soal verbal/numerik dengan catatan)_
7. **Mode belajar**: ringkasan materi per subtopik, kartu hafalan, dan tombol **"versi lebih sederhana"** yang menampilkan penjelasan sederhana yang sudah disiapkan untuk setiap pembahasan dan ringkasan. _(R2)_
8. **Analisis hasil**: skor per subtes, status terhadap **semua skema ambang batas** (umum, cum laude/diaspora, disabilitas/Papua), grafik perkembangan, subtopik terlemah, dan rekomendasi. _(R1 skor dasar, R2 lengkap)_
9. **SKB** _(R3)_:
   - Admin menambah jabatan beserta uraian tugas dan kompetensinya (dari sumber publik jabatan fungsional terkait).
   - Soal dibuat lewat alur konten Claude Code, lalu melewati alur tinjauan yang sama.
   - Jabatan awal yang disarankan:
     - **Guru** (kompetensi pedagogik dan profesional umum; Kepmen memuat ketentuan khusus JF Guru)
     - **Pranata Komputer Ahli Pertama**
     - **Analis Sumber Daya Manusia Aparatur Ahli Pertama**
   - Admin bisa menambah jabatan sesuai formasi yang benar-benar dilamar teman-teman.
   - Simulasi SKB: 80 atau 100 soal, 90 menit.
   - Catatan: soal SKB resmi disusun instansi pembina JF, jadi soal Smartens hanya **latihan berbasis kompetensi jabatan**, bukan prediksi soal.
10. **Akun**: daftar dengan kode undangan, masuk/keluar, profil, unduh dan hapus data. _(R1)_
11. **Dasbor motivasi**: progres per subtes, streak harian, lencana pencapaian. _(R2)_
12. **Tampilan**: modern, ramah mobile, mode terang/gelap, identitas visual Smartens sendiri (bukan tiruan aplikasi CAT BKN). _(R1)_
13. **Kepatuhan**: halaman sumber, disclaimer tidak berafiliasi dengan BKN/KemenPANRB, kebijakan privasi (UU PDP), tanpa logo resmi (termasuk Garuda dan logo PANRB yang ada di PDF sumber). _(R1)_

### 4.3 Tidak termasuk (bisa menyusul)

- Pembayaran/langganan, pendaftaran publik terbuka
- Notifikasi email/WhatsApp (reset kata sandi dilakukan admin secara manual)
- Aplikasi native atau mode offline (PWA bisa menyusul)
- Forum, peringkat antarpeserta
- Peserta membuat soal sendiri; impor soal dari sumber luar
- Pemanggilan AI langsung dari website (penjelasan langsung, membuat soal dari halaman admin). Bisa ditambahkan nanti dengan API key resmi, karena kode AI dipisahkan.
- Menyimpan jenis kebutuhan khusus peserta (disabilitas atau asal Papua termasuk data pribadi spesifik). Hasil simulasi cukup ditampilkan terhadap semua skema ambang batas.

## 5. User story & kriteria penerimaan

**Akun & akses (R1)**

- US-01: Sebagai calon peserta, saya ingin mendaftar dengan kode undangan agar hanya teman yang diundang yang bisa masuk.
  - [ ] Pendaftaran gagal tanpa kode yang valid, belum kedaluwarsa, dan belum habis kuotanya.
  - [ ] Hanya meminta nama panggilan, email, dan kata sandi (minimal 10 karakter).
  - [ ] Ada centang persetujuan kebijakan privasi (tidak tercentang otomatis); waktu persetujuan dan versi kebijakan dicatat.
  - [ ] Kata sandi disimpan dalam bentuk hash (argon2id/scrypt) dan tidak pernah ditulis ke log.
- US-02: Sebagai pengguna, saya ingin masuk dan keluar dengan aman.
  - [ ] Percobaan masuk dibatasi (5 kali gagal per 15 menit per email/IP).
  - [ ] Sesi memakai cookie httpOnly, Secure, SameSite=Lax.
  - [ ] Admin dapat membuat kata sandi sementara; peserta wajib menggantinya saat masuk.
- US-03: Sebagai peserta, saya ingin melihat, mengunduh (JSON), dan menghapus data saya.
  - [ ] Hapus akun menghapus profil, jawaban, progres, dan riwayat AI milik peserta secara permanen, dengan konfirmasi.

**Kisi-kisi & bank soal — admin (R1)**

- US-04: Sebagai admin, saya ingin kisi-kisi Kepmen 674/2026 tersedia sebagai data terstruktur yang bisa saya koreksi.
  - [ ] Subtes dan subtopik resmi (§4.1) dimuat sebagai data awal (seed) beserta rujukan lampiran dan hurufnya.
  - [ ] Rincian turunan buatan AI berstatus "draf" sampai disetujui; soal hanya bisa dibuat untuk subtopik yang disetujui.
- US-05: Sebagai admin, saya ingin membuat soal per subtopik dan tingkat kesulitan lewat Claude Code di komputer saya.
  - [ ] Ada perintah proyek Claude Code (`/buat-soal <subtes> <subtopik> <kesulitan> <jumlah>`) dengan instruksi baku: dasar Kepmen 674/2026, gaya soal, format JSON, dan larangan menyalin soal dari buku, bimbel, atau ujian asli.
  - [ ] Keluaran ditulis ke `content/soal/<subtes>/<subtopik>/*.json`. Setiap soal berlabel **"dibuat AI"** beserta nama model dan tanggal pembuatannya.
  - [ ] TWK/TIU: 5 opsi, tepat 1 kunci. TKP: 5 opsi dengan bobot 1–5 yang semuanya berbeda. Setiap soal punya pembahasan lengkap dan versi sederhana.
  - [ ] `pnpm content:validate` memeriksa skema, menghitung ulang TIU numerik bila bisa dihitung, dan menandai soal yang terlalu mirip dengan soal yang sudah ada.
  - [ ] Perintah `/periksa-soal` meminta Claude mengerjakan ulang soal tanpa melihat kunci, lalu menandai soal yang jawabannya berbeda.
  - [ ] `pnpm content:import` memasukkan soal ke basis data dengan status **"perlu ditinjau"**. Impor bisa diulang tanpa menggandakan soal, karena setiap soal punya ID tetap.
- US-06: Sebagai admin, saya ingin meninjau soal: setujui, edit lalu setujui, atau tolak dengan alasan.
  - [ ] Setelah disetujui, status menjadi "terverifikasi" beserta waktu dan peninjaunya.
  - [ ] Antrean tinjauan bisa difilter per subtes, subtopik, dan bendera; soal yang ditandai pemeriksa otomatis tampil paling atas.
  - [ ] Ada pintasan keyboard (setujui/tolak/berikutnya) agar tinjauan cepat.
- US-07: Sebagai admin, saya ingin melihat riwayat impor (tanggal, jumlah soal baru/diperbarui/ditolak validasi) dan jumlah soal per subtopik × kesulitan × status, agar tahu bagian mana yang masih kurang.

**Latihan & simulasi — peserta (R1)**

- US-08: Sebagai peserta, saya ingin latihan per subtopik dan langsung melihat pembahasan setelah menjawab.
  - [ ] Pembahasan berisi langkah, rumus cepat, dan trik; TIU menampilkan cara hitung singkat; TKP menampilkan alasan bobot tiap opsi.
  - [ ] Soal yang belum diverifikasi memakai lencana "perlu ditinjau".
  - [ ] Tombol "laporkan soal" mengirim soal ke antrean tinjauan admin.
- US-09: Sebagai peserta, saya ingin simulasi SKD yang mirip suasana CAT.
  - [ ] 110 soal (TWK 30, TIU 35, TKP 45), 100 menit, plus opsi 130 menit tanpa perlu menyebut alasan. Hanya memakai soal terverifikasi.
  - [ ] Timer dihitung dari waktu mulai di server; jawaban otomatis dikirim saat waktu habis.
  - [ ] Navigasi nomor soal dengan status dijawab, ragu-ragu, dan kosong (dibedakan dengan warna **dan** ikon/teks); tombol sebelumnya/berikutnya.
  - [ ] Jawaban tersimpan otomatis; refresh atau koneksi putus tidak menghilangkan jawaban, dan sesi bisa dilanjutkan.
  - [ ] Kunci dan pembahasan tidak dikirim ke browser sebelum simulasi selesai.
- US-10: Sebagai peserta, saya ingin nilai simulasi dihitung sesuai Kepmen 674/2026.
  - [ ] Skor per subtes dan total memakai bobot §4.1.
  - [ ] Status "memenuhi/tidak memenuhi" ditampilkan untuk skema umum, cum laude/diaspora, dan disabilitas/Papua, lengkap dengan rujukan Lampiran II.

**Belajar, analisis & motivasi (R2)**

- US-11: Sebagai peserta, saya ingin membaca ringkasan materi per subtopik dan berlatih dengan kartu hafalan (pengulangan berjarak sederhana).
- US-12: Sebagai peserta, saya ingin menekan "versi lebih sederhana" pada pembahasan atau materi.
  - [ ] Menampilkan penjelasan sederhana yang sudah tersimpan, seketika dan tanpa panggilan AI.
  - [ ] Bila versi sederhana belum ada, tombol disembunyikan, dan soal itu muncul di laporan "konten belum lengkap" untuk admin.
- US-13: Sebagai peserta, saya ingin grafik perkembangan skor per subtes dan 5 subtopik terlemah beserta tombol langsung ke latihan subtopik itu.
- US-14: Sebagai peserta, saya ingin dasbor dengan progres, streak harian (zona waktu WIB, bisa diubah ke WITA/WIT), dan lencana pencapaian.
- US-15: Sebagai peserta, saya ingin soal TIU figural (serial, analogi, penalaran matriks) yang gambarnya jelas di ponsel dan memiliki teks alternatif.

**SKB (R3)**

- US-16: Sebagai admin, saya ingin menambah jabatan beserta uraian tugas dan kompetensinya (`content/skb/<jabatan>/jabatan.json`), lalu membuat soal SKB lewat `/buat-soal-skb` dan meninjaunya dengan alur yang sama.
- US-17: Sebagai peserta, saya ingin memilih jabatan sasaran, latihan soal SKB-nya, dan mengerjakan simulasi SKB (80 atau 100 soal, 90 menit; opsi 120 menit).

**Tampilan & kepatuhan (R1)**

- US-18: Sebagai pengguna, saya ingin memilih mode terang/gelap (bawaan mengikuti sistem).
- US-19: Sebagai pengunjung, saya ingin melihat sumber acuan, disclaimer tidak berafiliasi dengan BKN/KemenPANRB, dan kebijakan privasi di footer setiap halaman.

## 6. Kebutuhan non-fungsional

- **Keamanan**:
  - Website tidak memanggil AI dan tidak menyimpan API key; kredensial langganan Claude hanya ada di Claude Code di komputer admin dan tidak pernah masuk repo atau server.
  - Otorisasi peran dicek di server untuk setiap endpoint admin. Input divalidasi dengan skema.
  - Header keamanan: CSP, HSTS, X-Content-Type-Options.
  - Batasan laju untuk login dan endpoint sensitif.
- **Data pribadi (UU No. 27/2022)**:
  - Data minimal: nama panggilan, email, hash kata sandi, aktivitas belajar. Tidak menyimpan jenis kebutuhan khusus.
  - Persetujuan eksplisit dan kebijakan privasi berbahasa Indonesia.
  - Hak akses, unduh, dan hapus data.
  - Tidak ada data pengguna yang dikirim ke layanan AI; alur konten hanya memakai kisi-kisi dan konten soal.
  - Basis data berada di Singapura; transfer lintas batas ini disebutkan dalam kebijakan privasi dan persetujuan.
  - Rencana pemberitahuan kegagalan pelindungan data maksimal 3×24 jam.
  - Log tidak memuat kata sandi atau token.
- **Aksesibilitas**:
  - WCAG 2.2 AA; navigasi CAT bisa memakai keyboard.
  - Kontras memenuhi syarat di kedua tema.
  - Status soal dan timer tidak hanya dibedakan dengan warna.
  - Gambar figural punya teks alternatif.
- **Performa**: LCP < 2,5 dtk di 4G; INP < 200 ms; pindah soal di simulasi < 100 ms (soal dimuat di awal sesi).
- **Browser**: Chrome/Edge/Firefox/Safari dua versi terakhir; Android Chrome dan iOS Safari.

## 7. Integrasi & dependensi eksternal

| Layanan                               | Kegunaan                                                                               | Catatan                                                        |
| ------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Claude Code (langganan pribadi admin) | Membuat soal, pembahasan, ringkasan, kartu, dan versi sederhana, **di komputer admin** | Tidak terhubung ke website; dibatasi kuota pemakaian langganan |
| Neon Postgres                         | Data aplikasi                                                                          | Paket gratis, region Singapura                                 |
| Vercel                                | Hosting                                                                                | Paket Hobby (non-komersial)                                    |
| Kepmen PANRB 674/2026                 | Acuan materi dan parameter                                                             | `docs/sumber/`                                                 |

## 8. Pilihan stack & perkiraan biaya (difinalkan di ARSITEKTUR.md)

### Rekomendasi stack

| Lapisan   | Pilihan                                                                                                                   | Alasan                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Framework | **Next.js (App Router) + TypeScript**                                                                                     | Frontend dan backend dalam satu proyek; logika penilaian dan kunci jawaban tetap di server |
| UI        | Tailwind CSS + shadcn/ui, Recharts                                                                                        | Cepat dibuat, mode gelap mudah, komponen aksesibel                                         |
| DB/ORM    | **Neon Postgres (Singapura) + Drizzle ORM**                                                                               | Skema bertipe, migrasi jelas; tidak dijeda saat sepi                                       |
| Auth      | Better Auth (email + kata sandi)                                                                                          | Hash kata sandi, sesi, dan batasan laju bawaan; data tetap di DB sendiri                   |
| Konten AI | **Claude Code** + perintah proyek (`.claude/commands/`), skema Zod bersama, skrip `content:validate` dan `content:import` | Tanpa biaya API; skema yang sama dipakai validator dan aplikasi                            |
| Figural   | Generator SVG di kode sendiri                                                                                             | Kunci pasti benar, tanpa biaya API                                                         |
| Test      | Vitest, Playwright                                                                                                        | Unit (penilaian, generator) dan end-to-end (alur CAT)                                      |
| Hosting   | **Vercel Hobby**                                                                                                          | Gratis; tidak ada pekerjaan AI di server                                                   |

### Perkiraan biaya AI

- Biaya tambahan **Rp0**, karena memakai langganan Claude yang sudah ada.
- Batasnya adalah kuota pemakaian langganan. Membuat ±1.500 soal SKD, 3 jabatan SKB, dan materi kemungkinan perlu dicicil dalam beberapa sesi selama beberapa hari. Rencana: satu sesi per subtes per hari, mulai segera setelah T-xx alur konten selesai.
- Bila nanti ingin fitur AI langsung di website, pilihannya API key resmi Anthropic (perkiraan sebelumnya: ±US$15–20 sekali + US$1–5/bulan).

### Perkiraan biaya hosting

Vercel Hobby Rp0 · Neon Free (0,5 GB) Rp0 · domain opsional (subdomain `*.vercel.app` gratis). **Total Rp0/bulan, termasuk AI.**

## 9. Asumsi, risiko, pertanyaan terbuka

**Asumsi**

- Jumlah peserta ≤ 20; antarmuka berbahasa Indonesia; pemakaian non-komersial.
- SKD paling cepat awal Februari 2027 (§1.1).
- Admin punya waktu meninjau ±50–80 soal per hari selama akhir Desember 2026 sampai Januari 2027.

**Risiko**

| Risiko                                               | Mitigasi                                                                                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Jadwal SKD lebih awal dari asumsi                    | R1 sudah berisi semua yang dibutuhkan untuk latihan SKD; R2 dan R3 bisa digeser                                                                 |
| Waktu tinjauan admin tidak cukup                     | Pemeriksa otomatis mengurutkan soal bermasalah; latihan boleh memakai soal belum terverifikasi berlabel; target R1 hanya 500 soal terverifikasi |
| Soal AI salah kunci atau ambigu                      | Pemeriksa otomatis, status "perlu ditinjau", simulasi hanya memakai soal terverifikasi, tombol "laporkan soal"                                  |
| Soal mirip soal berhak cipta                         | Larangan di prompt, pembuatan berbasis tujuan pengukuran Kepmen, pemeriksaan kemiripan, tinjauan admin                                          |
| Peraturan berubah (Kepmen baru)                      | Parameter disimpan sebagai data beserta rujukannya; admin bisa memperbarui                                                                      |
| Kuota langganan Claude habis saat mengejar target R1 | Mulai membuat soal sejak minggu pertama; prioritaskan subtopik dengan bobot terbesar; 500 soal terverifikasi cukup untuk R1                     |
| Ketergantungan pada komputer admin untuk konten baru | Konten tersimpan di repo (dengan riwayat versi); bank soal yang sudah ada tetap berjalan tanpa komputer admin                                   |
| Kebocoran data                                       | Data minimal, hash kata sandi, HTTPS, otorisasi di server, tanpa data pengguna ke AI                                                            |

**Pertanyaan terbuka** (tidak menghambat Fase 2)

- Q1. Tanggal pasti SKD: dicek saat BKN mengumumkan jadwal peserta di SSCASN.
- Q2. Jabatan yang benar-benar dilamar teman-teman: bisa ditambahkan admin kapan saja sebelum R3.
