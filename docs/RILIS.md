# Panduan rilis R1 — Smartens

Panduan ini untuk admin (pemilik proyek). Urutannya: siapkan Neon → siapkan Vercel → staging →
UAT → produksi. **Deploy produksi dan migrasi produksi hanya setelah persetujuan eksplisit.**
Jangan pernah menempelkan kata sandi DB, `BETTER_AUTH_SECRET`, atau URL koneksi ke chat, issue, atau
commit. Simpan hanya di `.env.local` (komputer Anda) dan pengaturan Vercel.

## 1. Neon (basis data)

1. Buat akun di neon.tech, lalu **New project**: nama `smartens`, versi Postgres bawaan, region
   **AWS Asia Pacific (Singapore)** (sesuai kebijakan privasi).
2. Branch: branch bawaan (`production`/`main`) = produksi. Buat branch **`staging`** darinya dengan
   **Auto-delete: Never** (bawaannya "After 1 day" akan menghapus staging).
3. Di **Roles**, buat tiga peran (di kedua branch): `migrator`, `app_rw`, `content_import`. Neon
   membuat sandinya; salin langsung ke `.env.local`/Vercel, jangan ke tempat lain.
4. Di **Connect**, salin connection string lengkap (sandi ikut di dalamnya) untuk tiap peran:
   `app_rw` dan `content_import` dengan **pooling ON**, `migrator` dengan **pooling OFF** (koneksi
   langsung, host tanpa `-pooler`).
5. Untuk tiap branch (staging dulu), dari komputer Anda:

   ```bash
   # .env.local berisi URL branch yang sedang disiapkan
   # 1) SQL Editor Neon (neondb_owner, branch yang benar): jalankan seluruh scripts/sql/peran.sql
   pnpm db:migrate                 # membuat tabel (peran migrator, koneksi langsung)
   pnpm db:hak-akses               # hak tabel untuk app_rw & content_import (sebagai migrator)
   pnpm db:seed                    # kisi-kisi + pengaturan seleksi (memakai CONTENT_IMPORT_DATABASE_URL)
   pnpm content:import             # soal dari content/ (status awal perlu_ditinjau)
   pnpm bootstrap:admin --undangan=5   # admin pertama + kode undangan (memakai DATABASE_URL = app_rw)
   ```

6. Pastikan **point-in-time restore** aktif dan catat lama jendela riwayatnya (tergantung paket;
   lihat Settings → Storage/History di konsol Neon). Ini cadangan utama.

## 2. Vercel (aplikasi)

1. **Add New → Project**, impor repo `DreamlandSR/Smartens`. Framework terdeteksi Next.js.
2. Settings → General → **Node.js Version: 22.x**. Region fungsi sudah `sin1` lewat `vercel.json`.
3. Settings → Environment Variables (pisahkan **Preview** = staging dan **Production**):

   | Variabel               | Preview (staging)                                             | Production                                          |
   | ---------------------- | ------------------------------------------------------------- | --------------------------------------------------- |
   | `DATABASE_URL`         | URL pooled `app_rw` branch `staging`                          | URL pooled `app_rw` branch `main`                   |
   | `BETTER_AUTH_SECRET`   | `openssl rand -base64 32` (baru)                              | `openssl rand -base64 32` (berbeda dari staging)    |
   | `BETTER_AUTH_URL`      | URL staging, mis. `https://smartens-git-staging-….vercel.app` | domain produksi, mis. `https://smartens.vercel.app` |
   | `APP_DEFAULT_TIMEZONE` | `Asia/Jakarta`                                                | `Asia/Jakarta`                                      |

   **Jangan** set `SMARTENS_SIMULASI_UJI`, `DATABASE_URL_MIGRATOR`, atau
   `CONTENT_IMPORT_DATABASE_URL` di Vercel; ketiganya hanya untuk komputer admin/tes.

4. Settings → Git: **Production Branch = `main`**. Branch lain otomatis menjadi Preview.
5. Settings → Deployment Protection: aktifkan **Vercel Authentication** untuk Preview agar
   staging tidak bisa dibuka publik.

## 3. Staging dan UAT

1. Gabungkan tumpukan branch `feat/T-01 … T-15` ke branch `staging` (atau buka PR ke `main` dan
   pakai Preview deployment-nya). Pastikan CI hijau di GitHub.
2. Buka URL staging di **ponsel dan laptop**, lalu jalankan daftar periksa UAT:
   - [ ] Masuk sebagai admin; buat undangan; daftar sebagai peserta di jendela lain
   - [ ] Tinjau soal (S/T/E/J/K), edit, tolak dengan alasan; peta cakupan bertambah
   - [ ] Latihan per topik: jawab, pembahasan, "jelaskan lebih sederhana", laporkan soal
   - [ ] Laporan muncul di `/admin/laporan`
   - [ ] Simulasi SKD penuh (110 soal, 100 menit) — butuh stok terverifikasi cukup
   - [ ] Matikan Wi-Fi sebentar saat simulasi: banner "belum tersimpan", lalu tersimpan lagi
   - [ ] Hasil: skor per subtes, tiga skema ambang batas, pembahasan
   - [ ] Akun: ubah zona waktu, unduh data, hapus akun uji
   - [ ] Mode gelap/terang; tampilan di layar 360 px
3. **Stok soal:** target R1 ≥ 500 soal terverifikasi, minimal komposisi simulasi
   (TWK 30, TIU 35, TKP 45) dan idealnya ≥ 2× agar simulasi kedua tidak mengulang soal.
   Peta cakupan di `/admin` menunjukkan topik yang masih kosong.

### UAT R2 (belajar & analisis)

R2 tidak menambah migrasi DB. Sebelum UAT, impor konten terbaru ke staging
(`pnpm content:import`, termasuk `content/figural/` dan `content/materi/`).

- [ ] Admin: `/admin/materi` setujui materi (kartunya ikut disetujui); `/admin/kisi-kisi` menunjukkan topik yang belum lengkap
- [ ] Admin: tinjau soal figural (gambar jelas di 360 px dan mode gelap; opsi tidak bisa disunting)
- [ ] Admin: `/admin/pengaturan` ubah lalu kembalikan satu nilai SKB; riwayat dan log audit bertambah
- [ ] Peserta: `/belajar` → materi topik → "versi lebih sederhana" → latihan topik
- [ ] Peserta: kartu hafalan "Ulangi"/"Sudah hafal"; jumlah jatuh tempo di beranda berkurang
- [ ] Peserta: latihan dan simulasi dengan soal figural (gambar, teks alternatif, pembahasan setelah menjawab)
- [ ] Peserta: `/analisis` setelah ≥ 2 simulasi selesai (grafik + tabel, topik terlemah)
- [ ] Peserta: `/beranda` streak bertambah setelah latihan; lencana "langkah pertama" muncul
- [ ] Akun: unduh data berisi kartu, aktivitas harian, dan lencana

### UAT R3 (SKB)

R3 tidak menambah migrasi DB. Impor konten terbaru (`pnpm content:import`, termasuk `content/skb/`),
lalu:

- [ ] Admin: `/admin/jabatan` menampilkan 3 jabatan dengan stok soal; setujui minimal satu jabatan
- [ ] Admin: `/admin/tinjau` dengan filter Jabatan; verifikasi soal sampai jabatan itu punya ≥ 100 soal terverifikasi
- [ ] Peserta: `/skb` hanya menampilkan jabatan yang disetujui; "Jadikan sasaran" lalu "Hapus sasaran"; saran SKB muncul di beranda
- [ ] Peserta: latihan SKB per jabatan (filter kesulitan, pembahasan setelah menjawab, laporkan soal)
- [ ] Peserta: simulasi SKB (100 soal, 90 menit; coba juga opsi 120 menit) di layar CAT yang sama
- [ ] Peserta: hasil SKB (skor benar 5, tanpa ambang batas, nama jabatan) dan riwayat di halaman jabatan
- [ ] Akun: unduh data berisi jabatan sasaran
- [ ] Tampilan 360 px dan mode gelap di halaman SKB

## 4. Produksi (setelah persetujuan)

1. Cadangan: di Neon, buat branch **`cadangan-pra-rilis-<tanggal>`** dari `main` (salinan instan).
2. `peran.sql` (SQL Editor), `db:migrate`, `db:hak-akses`, `db:seed`, `content:import`, `bootstrap:admin`.
3. Merge ke `main` → Vercel men-deploy Production.
4. Uji asap: `/`, `/masuk`, masuk admin, `/admin`, satu latihan, `/robots.txt`, header keamanan
   (`curl -sI https://<domain>/` → `content-security-policy`, `strict-transport-security`).

## 5. Rollback

- **Aplikasi:** Vercel → Deployments → pilih deployment sebelumnya → **Promote to Production**
  (instan, tanpa build ulang).
- **Basis data:** migrasi Drizzle tidak punya skrip turun. Pulihkan dengan Neon **Restore**
  (point-in-time ke sebelum migrasi) atau arahkan `DATABASE_URL` ke branch cadangan. Karena itu,
  setiap migrasi produksi wajib didahului branch cadangan (langkah 4.1).
- Migrasi selalu diuji di `staging` dulu.

## 6. Daftar periksa Fase 6

- [x] HTTPS (Vercel) + HSTS, CSP bernonce, X-Frame-Options, nosniff, Referrer-Policy,
      Permissions-Policy (diuji e2e `rilis.spec.ts`)
- [x] Kebijakan privasi (UU PDP) aktif, persetujuan berversi + persetujuan ulang
- [x] `robots.txt` (hanya halaman publik) dan `sitemap.xml`
- [x] Halaman 404 dan galat berbahasa Indonesia, tanpa detail teknis
- [x] README, CHANGELOG, panduan ini
- [x] Neon `staging` + peran DB; env Preview Vercel diset; staging berjalan (19 Des)
- [ ] Neon `main` + peran DB; env Production Vercel diset (admin)
- [ ] Cadangan (PITR aktif + branch cadangan pra-rilis) dan rencana rollback dicoba di staging
- [x] Migrasi diuji di staging
- [ ] UAT ponsel + laptop lulus; ≥ 500 soal terverifikasi
- [ ] Pemantauan: Vercel → Logs (galat server ditandai kode rujukan `digest` di halaman galat).
      Opsional: Vercel Web Analytics (tanpa cookie) — bila diaktifkan, tambahkan ke kebijakan privasi.
- [ ] **Persetujuan eksplisit pemilik** sebelum deploy produksi
