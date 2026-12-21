---
description: Perhalus pembahasan soal TIU figural hasil generator (tanpa mengubah gambar atau kunci)
argument-hint: <berkas content/figural/<topik>/<batch>.json>
allowed-tools: Read, Edit, Glob, Grep, Bash(pnpm -s content:validate:*), Bash(pnpm content:validate:*)
---

# Bahas soal figural Smartens

Argumen: berkas batch figural `$1` (dibuat oleh `pnpm figural:generate <topik> <jumlah>`).
Bila berkas tidak ada atau bukan di `content/figural/`, berhenti dan jelaskan cara membuatnya.

## 1. Baca acuan dulu (wajib)

1. `CLAUDE.md` (larangan proyek).
2. `content/kisi-kisi/kepmen-674-2026.json`: tujuan pengukuran topik figural (serial, analogi, penalaran matriks).
3. `src/lib/figural/model.ts` dan `src/lib/figural/generator.ts`: arti `bentuk`, `isi`, `rotasi` (derajat searah jarum jam, 0 = menghadap atas), `jumlah`, `titik` (0 = pojok kiri atas, lalu searah jarum jam), dan tata `deret`/`analogi`/`matriks`.
4. Berkas `$1`.

## 2. Yang BOLEH diubah per soal

- `pembahasan.langkah`: 2–5 langkah singkat yang menuntun peserta menemukan pola dari gambar. Langkah pertama boleh tetap "Bandingkan…"/"Cari perubahan…". Langkah terakhir **wajib** menyebut deskripsi gambar jawaban dan diakhiri `Jawaban: <huruf kunci>.` (huruf sama dengan `kunci`).
- `pembahasan.trik`: satu kiat praktis untuk pola sejenis (mis. periksa satu ciri dulu, lalu eliminasi).
- `versiSederhana`: 1–3 kalimat untuk peserta yang masih bingung, bahasa sehari-hari.

## 3. Yang DILARANG diubah

`id`, `figur` (termasuk `seed` dan `tampilan`), `opsi` (teksnya adalah teks alternatif gambar), `kunci`, `kesulitan`, `pertanyaan`, `topik`. Validator membangkitkan ulang soal dari seed; perubahan pada bagian itu membuat berkas ditolak.

## 4. Aturan isi

- Penjelasan harus sesuai dengan aturan yang benar-benar dipakai generator (lihat langkah bawaan berkas: itu ditulis oleh kode dan pasti benar). Jangan menambah aturan yang tidak ada.
- Bahasa Indonesia baku (EYD V), kalimat pendek. Pakai istilah yang sama dengan teks alternatif: "terisi"/"kosong", "searah jarum jam", "pojok kiri atas".
- Jangan menyebut warna (hitam/putih): tampilan gelap membalik warna. Pakai "terisi"/"kosong".
- Jangan menyalin pembahasan dari buku atau bimbel.

## 5. Selesai

1. Jalankan `pnpm -s content:validate`; perbaiki sampai tidak ada galat.
2. Laporkan ringkas: jumlah soal yang pembahasannya diperhalus. Status soal tetap `perlu_ditinjau` sampai admin menyetujui setelah impor (`pnpm content:import`).
