---
description: Buat batch soal SKD orisinal (TWK/TIU/TKP) untuk satu topik kisi-kisi Kepmen 674/2026
argument-hint: <TWK|TIU|TKP> <slug-topik> <mudah|sedang|sulit|campur> <jumlah 1-30> [slug-subtopik]
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(pnpm -s content:validate:*), Bash(pnpm content:validate:*), Bash(mkdir -p content/*)
---

# Buat soal Smartens

Argumen: subtes=`$1`, topik=`$2`, kesulitan=`$3`, jumlah=`$4`, subtopik=`$5` (opsional).
Bila argumen kurang atau tidak valid, berhenti dan jelaskan format yang benar.

## 1. Baca acuan dulu (wajib)

1. `CLAUDE.md` (larangan proyek).
2. `content/kisi-kisi/kepmen-674-2026.json`: pastikan topik `$2` ada di subtes `$1`, baca **tujuan pengukurannya**; soal harus mengukur tujuan itu. Bila `$5` diisi, subtopik harus terdaftar di `subtopik[]`; bila belum, tambahkan dengan `"status": "draf"` (slug unik per subtes).
3. `src/lib/content/schema.ts` (`batchSoalSchema`, `soalSchema`, `hitungSchema`): format wajib.
4. Semua berkas di `content/soal/$1/$2/` (bila ada): catat pertanyaan yang sudah ada agar **tidak membuat soal yang mirip**.

## 2. Aturan isi

- **Orisinal.** Jangan menyalin atau memparafrasakan soal dari buku, bimbel, situs latihan, atau soal ujian asli. Susun dari tujuan pengukuran Kepmen.
- **Bahasa Indonesia baku** (EYD V, KBBI). Kalimat jelas, satu tafsiran, tanpa negasi ganda. Kata kunci negatif (BUKAN, KECUALI) ditulis kapital.
- **Tepat 5 opsi A–E**, panjang dan gaya setara; pengecoh masuk akal (berasal dari kesalahan umum), tidak ada opsi "semua benar/salah". Letak kunci bervariasi antarsoal.
- **Tokoh & tempat fiktif/umum.** Jangan memakai nama orang nyata, partai, atau isu SARA yang memecah.
- **Fakta TWK harus pasti dan stabil.** Utamakan UUD 1945 (sebut pasal/ayat di pembahasan), undang-undang yang jelas nomornya, dan sejarah yang tidak diperdebatkan. Hindari fakta yang cepat berubah (pejabat saat ini, angka statistik terbaru). **Bila ragu akan suatu fakta, jangan jadikan soal.**
- **TIU numerik:** angka “ramah” untuk hitungan manual (CAT tanpa kalkulator). Sertakan blok `hitung` bila jawabannya bisa dihitung kode:
  - deret → `{"jenis":"deret","suku":[...],"aturan":"2*x+1"}` (x = suku sebelumnya, y = dua suku sebelumnya, n = urutan suku; daftar aturan dipakai bergiliran; pakai `"mulaiDari": 3` bila aturan memakai y),
  - hitungan → `{"jenis":"ekspresi","ekspresi":"..."}` (`+ - * / ^`, kurung, `25%` = 0,25),
  - perbandingan kuantitatif → `{"jenis":"perbandingan","x":"...","y":"..."}` dengan opsi kunci tepat "X > Y", "X < Y", atau "X = Y".
    Angka di opsi ditulis gaya Indonesia ("1.250", "12,5", "Rp15.000").
- **TKP (`tipe: "tkp_berbobot"`):** tanpa `kunci`; setiap opsi punya `bobot` 1–5, masing-masing tepat sekali. Semua opsi tampak wajar (tidak ada yang jelas jahat kecuali bobot 1). Bobot 5 = tindakan paling tepat sesuai tujuan pengukuran aspek tersebut: proaktif, dalam kewenangan, sesuai aturan, mengutamakan kepentingan publik/organisasi. `pembahasan.alasanBobot` wajib menjelaskan **kelima** opsi.
- **Kesulitan:** mudah = satu langkah/konsep; sedang = 2–3 langkah atau penerapan konsep pada kasus; sulit = beberapa langkah, pengecoh kuat, atau analisis. `campur` = ±30% mudah, 50% sedang, 20% sulit.

## 3. Pembahasan (tujuan Smartens: paham, bukan hafal)

- `pembahasan.langkah`: langkah demi langkah yang bisa diikuti; TIU berisi cara hitung singkat.
- `pembahasan.rumusCepat`: rumus/pola inti (TIU), atau `null`.
- `pembahasan.trik`: cara cepat mengenali jawaban/pengecoh di ujian.
- `versiSederhana`: penjelasan 1–3 kalimat untuk pemula, bahasa sehari-hari.

## 4. Tulis berkas

- Nama batch & berkas: `<subtes-kecil>-<topik>-<YYYYMMDD>-<huruf>` (huruf a, b, … agar unik), mis. `tiu-deret-angka-20261218-a`.
- Lokasi: `content/soal/$1/$2/<batch>.json`.
- ID soal: `<batch>-<nn>` (01, 02, …).
- `dibuat`: `{ "alat": "claude-code", "model": "<ID model yang sedang Anda pakai>", "tanggal": "<hari ini, YYYY-MM-DD>" }`.
- `acuan`: "Kepmen PANRB 674/2026, <acuan topik dari kisi-kisi>".
- **Jangan** mengisi `periksa`; itu tugas `/periksa-soal`.

## 5. Validasi

Jalankan `pnpm -s content:validate --bendera`. Perbaiki semua **galat** pada berkas baru (bendera `belum-diperiksa` wajar). Ulangi sampai tidak ada galat.

## 6. Laporan singkat

Sebutkan berkas yang dibuat, jumlah soal per kesulitan, sebaran kunci (A–E) atau ringkasan bobot TKP, dan fakta TWK yang perlu dicek admin. Sarankan langkah berikutnya: `/periksa-soal <berkas>`.
