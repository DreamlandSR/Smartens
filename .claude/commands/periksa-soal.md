---
description: Periksa ulang soal secara independen (pemeriksa tidak melihat kunci), lalu tulis hasilnya ke berkas konten
argument-hint: <berkas-atau-folder di content/soal atau content/skb> [--semua]
allowed-tools: Read, Write, Bash(pnpm -s content:tanpa-kunci:*), Bash(pnpm -s content:tulis-periksa:*), Bash(pnpm -s content:validate:*), Agent
---

# Periksa soal Smartens

Target: `$ARGUMENTS`

Tujuan: menemukan soal yang kuncinya salah atau ambigu. Pemeriksa **tidak boleh melihat** kunci, bobot, pembahasan, atau blok `hitung`. Karena itu **jangan membaca berkas soal aslinya** di sesi ini sebelum langkah 3 selesai.

## 1. Ambil soal tanpa kunci

Jalankan `pnpm -s content:tanpa-kunci $ARGUMENTS` (tambahkan `--semua` bila ingin memeriksa ulang soal yang sudah diperiksa). Keluarannya JSON: `id`, `subtes`, `tipe`, `pertanyaan`, `opsi`. Bila kosong, laporkan bahwa semua soal sudah diperiksa lalu berhenti.

## 2. Minta pemeriksa independen menjawab

Jalankan **satu subagen** (Agent tool, tipe general-purpose) dengan prompt berisi HANYA JSON dari langkah 1 dan instruksi berikut:

> Kerjakan setiap soal seleksi CPNS ini secara mandiri dan teliti (soal `SKB` menguji kompetensi bidang jabatan; jawab sebagai praktisi jabatan itu). Untuk soal `pilihan_tunggal`, tentukan satu jawaban paling benar (`jawabanAi`). Untuk soal `tkp_berbobot`, urutkan kelima opsi dari sikap paling tepat ke paling tidak tepat bagi seorang ASN (`urutanAi`, 5 huruf). Isi `catatan` singkat bila soal ambigu, ada lebih dari satu jawaban benar, faktanya meragukan, atau bahasanya bermasalah. Jangan mencari kunci di berkas mana pun. Balas HANYA array JSON: `[{"id":"...","jawabanAi":"B","catatan":"..."}, {"id":"...","urutanAi":["A","C","B","D","E"]}]`.

## 3. Tulis hasil (perbandingan dilakukan kode)

1. Simpan balasan subagen ke `/tmp/periksa-<waktu>.json` (pastikan JSON valid).
2. Jalankan `pnpm -s content:tulis-periksa /tmp/periksa-<waktu>.json`. Skrip ini membandingkan jawaban dengan kunci/bobot dan mengisi `periksa` (`cocok`/`beda`/`ragu`) di berkas konten.
3. Jalankan `pnpm -s content:validate --bendera`.

## 4. Laporan

Ringkas jumlah cocok/beda/ragu. Untuk setiap soal **beda** atau **ragu**, sekarang boleh baca soal aslinya: jelaskan kemungkinan penyebab (kunci salah, soal ambigu, atau pemeriksa keliru) dan usulkan perbaikan. **Jangan mengubah kunci sendiri** tanpa persetujuan admin; perubahan isi soal akan membuatnya ditinjau ulang setelah diimpor.
