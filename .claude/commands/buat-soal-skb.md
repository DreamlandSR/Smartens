---
description: Buat batch soal SKB orisinal (latihan berbasis kompetensi jabatan) untuk satu jabatan di content/skb
argument-hint: <slug-jabatan> <mudah|sedang|sulit|campur> <jumlah 1-30> [nomor-kompetensi,...]
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(pnpm -s content:validate:*), Bash(pnpm content:validate:*), Bash(mkdir -p content/skb/*)
---

# Buat soal SKB Smartens

Argumen: jabatan=`$1`, kesulitan=`$2`, jumlah=`$3`, kompetensi=`$4` (opsional, nomor urut kompetensi di `jabatan.json` mulai 1, dipisah koma).
Bila argumen kurang atau tidak valid, berhenti dan jelaskan format yang benar.

## 1. Baca acuan dulu (wajib)

1. `CLAUDE.md` (larangan proyek).
2. `content/skb/$1/jabatan.json`. Bila berkas ini belum ada, **berhenti**: jabatan baru harus dibuat dulu oleh admin (uraian tugas, kompetensi, dan minimal satu sumber publik). Baca `uraian`, `kompetensi`, dan `sumber`; soal harus mengukur kompetensi itu.
3. `src/lib/content/schema.ts` (`batchSoalSchema`, `soalSchema`): format wajib.
4. Semua berkas di `content/skb/$1/soal/` (bila ada): catat pertanyaan yang sudah ada agar **tidak membuat soal yang mirip**, dan catat kompetensi yang masih sedikit soalnya.

## 2. Posisi soal SKB Smartens

Soal SKB resmi disusun oleh instansi pembina jabatan fungsional dan tidak dipublikasikan. Soal Smartens adalah **latihan berbasis kompetensi jabatan**, bukan prediksi atau tiruan soal resmi. Jangan menulis klaim "soal SKB asli", "bocoran", atau "pasti keluar".

## 3. Aturan isi

- **Orisinal.** Jangan menyalin atau memparafrasakan soal dari buku, bimbel, situs latihan, modul diklat, atau soal ujian asli. Susun dari uraian tugas dan kompetensi di `jabatan.json`.
- **Sebaran kompetensi.** Bila `$4` kosong, sebar soal merata ke semua kompetensi dan utamakan kompetensi yang soalnya masih sedikit. Bila `$4` diisi, buat soal hanya untuk kompetensi itu.
- **Soal kasus kerja.** Utamakan situasi kerja nyata pada jenjang jabatan itu (mis. guru menghadapi kelas, pranata komputer menangani gangguan layanan, analis SDM menyusun kebutuhan pegawai), bukan hafalan definisi semata. Paling banyak sepertiga soal berupa konsep/definisi.
- **Bahasa Indonesia baku** (EYD V, KBBI). Istilah teknis boleh dalam bahasa Inggris bila memang lazim (mis. _primary key_, _router_), dicetak biasa tanpa format. Satu tafsiran, tanpa negasi ganda; kata kunci negatif (BUKAN, KECUALI) ditulis kapital.
- **Tepat 5 opsi A–E**, `tipe: "pilihan_tunggal"`, satu `kunci`. Panjang dan gaya opsi setara; pengecoh berasal dari miskonsepsi umum praktisi; tanpa opsi "semua benar/salah". Letak kunci bervariasi antarsoal.
- **Fakta harus pasti dan stabil.** Untuk regulasi, sebut nomor dan tahun peraturan di pembahasan hanya bila Anda yakin; hindari nomor pasal, angka, atau nama program yang cepat berubah (kurikulum, aplikasi, nomenklatur instansi terbaru). **Bila ragu akan suatu fakta, jangan jadikan soal.** Soal konsep/praktik baik lebih aman daripada soal pasal.
- **Tokoh & tempat fiktif/umum.** Jangan memakai nama orang nyata, instansi nyata dalam kasus negatif, merek dagang sebagai jawaban, atau isu SARA.
- **Kesulitan:** mudah = satu konsep; sedang = menerapkan konsep pada kasus; sulit = menimbang beberapa faktor atau memilih tindakan terbaik dengan pengecoh kuat. `campur` = ±30% mudah, 50% sedang, 20% sulit.
- Jabatan dengan `dominanHitung: true`: sebagian soal boleh berupa hitungan dengan angka ramah (tanpa kalkulator); sertakan blok `hitung` bila jawabannya bisa dihitung kode (lihat `/buat-soal`).

## 4. Pembahasan (tujuan Smartens: paham, bukan hafal)

- `pembahasan.langkah`: alasan jawaban benar **dan** mengapa tiap pengecoh kurang tepat, dikaitkan dengan kompetensi jabatan.
- `pembahasan.rumusCepat`: prinsip/kerangka inti yang bisa dipakai ulang (mis. "urutan penanganan insiden: identifikasi → isolasi → pulihkan → catat"), atau `null`.
- `pembahasan.trik`: cara cepat mengenali jawaban terbaik di ujian.
- `versiSederhana`: penjelasan 1–3 kalimat untuk pemula, bahasa sehari-hari.

## 5. Tulis berkas

- Nama batch & berkas: `skb-<slug-jabatan>-<YYYYMMDD>-<huruf>` (huruf a, b, … agar unik), mis. `skb-guru-ahli-pertama-20261223-a`.
- Lokasi: `content/skb/$1/soal/<batch>.json` (validator menolak lokasi lain).
- Setiap soal: `"subtes": "SKB"`, `"jabatan": "$1"`, tanpa `topik`.
- ID soal: `<batch>-<nn>` (01, 02, …).
- `dibuat`: `{ "alat": "claude-code", "model": "<ID model yang sedang Anda pakai>", "tanggal": "<hari ini, YYYY-MM-DD>" }`.
- `acuan`: "Kepmen PANRB 674/2026, Lampiran I huruf G; kompetensi dari content/skb/$1/jabatan.json".
- **Jangan** mengisi `periksa`; itu tugas `/periksa-soal`.

## 6. Validasi

Jalankan `pnpm -s content:validate --bendera`. Perbaiki semua **galat** pada berkas baru (bendera `belum-diperiksa` wajar). Ulangi sampai tidak ada galat.

## 7. Laporan singkat

Sebutkan berkas yang dibuat, jumlah soal per kesulitan, sebaran kunci (A–E), sebaran per kompetensi, dan fakta/regulasi yang perlu dicek admin. Sarankan langkah berikutnya: `/periksa-soal content/skb/$1/soal/<batch>.json`, lalu `pnpm content:import` dan tinjau di `/admin/tinjau` (filter Jabatan).
