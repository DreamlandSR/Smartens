---
description: Buat materi belajar (ringkasan, versi sederhana, kartu hafalan) untuk satu topik kisi-kisi Kepmen 674/2026
argument-hint: <TWK|TIU|TKP> <slug-topik> [jumlah-kartu 5-20, bawaan 10]
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(pnpm -s content:validate:*), Bash(pnpm content:validate:*), Bash(mkdir -p content/*)
---

# Buat materi Smartens

Argumen: subtes=`$1`, topik=`$2`, jumlah kartu=`$3` (bawaan 10, rentang 5–20).
Bila argumen kurang atau tidak valid, berhenti dan jelaskan format yang benar.

## 1. Baca acuan dulu (wajib)

1. `CLAUDE.md` (larangan proyek).
2. `content/kisi-kisi/kepmen-674-2026.json`: pastikan topik `$2` ada di subtes `$1`. Baca **tujuan pengukuran** dan **acuan**-nya; materi harus menyiapkan peserta untuk tujuan itu. Catat subtopik yang terdaftar untuk topik ini.
3. `src/lib/content/schema.ts` (`materiSchema`): format wajib.
4. Bila `content/materi/$1/$2.json` sudah ada, baca dan **perbarui** berkas itu (pertahankan ID kartu lama yang isinya tetap; kartu yang isinya berubah boleh memakai ID yang sama).
5. Beberapa soal di `content/soal/$1/$2/` (bila ada): lihat konsep yang diuji agar materi menutupinya. **Jangan** menyalin soal ke dalam materi.

## 2. Aturan isi

- **Orisinal.** Jangan menyalin atau memparafrasakan buku, modul bimbel, atau situs latihan. Susun dari tujuan pengukuran Kepmen.
- **Bahasa Indonesia baku** (EYD V, KBBI), kalimat pendek dan jelas.
- **Tujuan Smartens: paham, bukan hafal.** Jelaskan konsep, alasan, dan cara berpikirnya, lalu beri contoh kecil buatan sendiri.
- **Fakta TWK harus pasti dan stabil.** Utamakan UUD 1945 (sebut pasal/ayat), undang-undang yang jelas nomornya, dan sejarah yang tidak diperdebatkan. Hindari pejabat saat ini dan angka statistik terbaru. **Bila ragu akan suatu fakta, jangan tulis.**
- **TIU:** jelaskan pola/rumus dengan contoh angka “ramah”; tunjukkan langkah hitung manual (CAT tanpa kalkulator). Angka gaya Indonesia ("1.250", "12,5").
- **TKP:** jelaskan perilaku yang diharapkan pada aspek itu, contoh situasi kerja fiktif, dan cara membedakan respons terbaik dari respons yang tampak baik tetapi kurang tepat (di luar kewenangan, menunda, mengabaikan aturan). Jangan memberi “daftar jawaban hafalan”.
- **Tokoh & tempat fiktif/umum**, tanpa nama orang nyata, partai, atau isu SARA yang memecah.

## 3. Format Markdown (ditampilkan tanpa HTML)

Hanya yang berikut ini yang dirender; **HTML apa pun ditolak validator** (termasuk `<br>`, `<b>`).
Tulis "kurang dari"/"lebih dari" atau `≤`/`≥` alih-alih tanda kurung sudut yang menyerupai tag.

- Judul `## …` dan `### …` (jangan memakai `#` tunggal; judul halaman sudah ada).
- Paragraf, daftar `- …` dan `1. …`, kutipan `> …` (untuk "Ingat" atau "Trik").
- `**tebal**`, `*miring*`, `` `kode` `` (rumus singkat).
- Tabel sederhana `| A | B |` + baris pemisah `|---|---|`, maksimal ±4 kolom agar terbaca di ponsel 360 px.
- Tidak ada tautan, gambar, atau daftar bersarang.

## 4. Isi berkas

- `ringkasan` (±400–900 kata): susunan yang disarankan
  1. `## Apa yang diukur` – 2–3 kalimat dari tujuan pengukuran.
  2. `## Konsep inti` – satu `###` per subtopik/konsep, penjelasan + contoh kecil.
  3. `## Cara mengerjakan soal` – langkah berpikir atau pola/rumus.
  4. `## Kesalahan umum` – jebakan yang sering muncul dan cara menghindarinya.
- `versiSederhana` (±100–250 kata): bahasa sehari-hari untuk pemula, analogi sederhana, tanpa istilah teknis yang tidak dijelaskan.
- `kartu` (`$3` buah, bawaan 10): `depan` = satu pertanyaan atau istilah singkat; `belakang` = jawaban 1–3 kalimat. Satu konsep per kartu, tidak ada kartu ganda, dan isinya konsisten dengan ringkasan.
- ID kartu: `kartu-<subtes-kecil>-<topik>-<nn>` (01, 02, …), mis. `kartu-tiu-deret-angka-01`.
- `dibuat`: `{ "alat": "claude-code", "model": "<ID model yang sedang Anda pakai>", "tanggal": "<hari ini, YYYY-MM-DD>" }`.
- Lokasi wajib: `content/materi/$1/$2.json` dengan `"subtes": "$1"` dan `"topik": "$2"`.

## 5. Validasi

Jalankan `pnpm -s content:validate`. Perbaiki semua **galat** pada berkas ini (mis. `html-mentah`, `lokasi`, `id-ganda`). Ulangi sampai tidak ada galat.

## 6. Laporan singkat

Sebutkan berkas yang dibuat/diubah, judul bagian ringkasan, jumlah kartu, dan fakta (pasal, nomor UU, tahun) yang perlu dicek admin. Langkah berikutnya: `pnpm content:import`, lalu baca dan setujui di `/admin/materi`.
