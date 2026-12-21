# Arsitektur: Smartens

Versi: 0.1 (draf) · Tanggal: 17 Desember 2026 · Acuan: `docs/PRD.md` v0.3 (disetujui) · Status: **disetujui** (Gerbang 2, 17-12-2026)

## 1. Gambaran umum

```
 Komputer admin                                 Cloud
 ┌──────────────────────────────┐              ┌───────────────────────────────────────┐
 │ Claude Code (langganan)      │              │ Vercel (Next.js)                      │
 │  /buat-soal, /periksa-soal,  │              │  ├─ Halaman (React Server Components) │
 │  /buat-materi, /buat-soal-skb│              │  ├─ Server Actions + Route Handlers   │
 │        │ tulis JSON          │              │  └─ Better Auth (/api/auth/*)         │
 │        ▼                     │              │              │ peran: app_rw          │
 │ content/**/*.json  (git)     │              │              ▼                        │
 │        │ pnpm content:validate│             │ Neon Postgres (Singapura)             │
 │        │ pnpm content:import ─┼── peran ────▶│  ├─ data pengguna & progres           │
 │        │   (role: content_import)           │  └─ bank soal, materi, kisi-kisi      │
 └──────────────────────────────┘              └───────────────────────────────────────┘
```

Prinsip:

1. **Website tidak memanggil AI.** Semua konten AI dibuat di komputer admin, disimpan di git, lalu diimpor.
2. **Server adalah sumber kebenaran.** Penilaian, timer simulasi, kunci jawaban, dan otorisasi semuanya di server.
3. **Peraturan adalah data.** Komposisi soal, durasi, bobot, dan ambang batas disimpan di tabel `settings` dengan rujukan Kepmen. Tidak ada angka resmi yang ditulis mati di komponen.
4. **Minim layanan.** Hanya Vercel (fungsi di wilayah `sin1`, lihat `vercel.json`) + Neon (Singapura). Tanpa Redis, antrean, atau cron: simulasi yang lewat batas waktu difinalkan saat diakses.

## 2. Stack & versi

Versi diperiksa di npm pada 17-12-2026; dikunci di `pnpm-lock.yaml` pada T-01.

| Komponen                          | Versi        | Alasan / catatan                                                                                                 |
| --------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------- |
| Node.js                           | 22 LTS       | Sudah terpasang (v22.23) dan didukung Vercel                                                                     |
| pnpm                              | via corepack | Belum terpasang; diaktifkan dengan `corepack enable`                                                             |
| Next.js (App Router)              | 16.5         | Server Components + Server Actions; `proxy.ts` untuk pengecekan sesi ringan                                      |
| React                             | 19.3         | —                                                                                                                |
| TypeScript                        | 5.x (strict) | Mengikuti bawaan template Next 16.5 (`typescript ^5`); TS 7 ditunda sampai plugin `next` dan alat lain mendukung |
| Tailwind CSS                      | 4.3          | Tema terang/gelap memakai variabel CSS                                                                           |
| shadcn/ui (Radix)                 | terbaru      | Komponen aksesibel; kodenya disalin ke repo                                                                      |
| next-themes                       | terbaru      | Mode terang/gelap tanpa kedipan                                                                                  |
| (tanpa pustaka grafik)            | —            | Grafik SVG dirender di server (`components/grafik`); Recharts tidak dipakai karena CSP melarang `style` inline   |
| Drizzle ORM / drizzle-kit         | 0.45 / 0.31  | Skema bertipe, migrasi SQL yang di-commit                                                                        |
| @neondatabase/serverless          | 1.2          | Driver Neon untuk serverless                                                                                     |
| Better Auth (+ plugin admin)      | 1.7          | Email + kata sandi (hash scrypt), sesi DB, batasan laju DB, peran, setel kata sandi oleh admin                   |
| Zod                               | 4.6          | **Satu skema** dipakai validator konten, impor, dan Server Actions                                               |
| Vitest                            | 5.1          | Unit + integrasi (Postgres dalam proses via PGlite)                                                              |
| Playwright + @axe-core/playwright | 1.66         | End-to-end dan aksesibilitas                                                                                     |
| ESLint (flat config) + Prettier   | terbaru      | Next 16 tidak lagi menyediakan `next lint`; ESLint dipanggil langsung                                            |

## 3. Struktur folder

```
Smartens/
├─ .claude/
│  └─ commands/                 # perintah Claude Code untuk alur konten
│     ├─ buat-soal.md           # /buat-soal <subtes> <topik> <kesulitan> <jumlah>
│     ├─ periksa-soal.md        # /periksa-soal <file|folder>  (kerjakan ulang tanpa kunci)
│     ├─ buat-materi.md         # /buat-materi <topik>  (ringkasan, kartu, versi sederhana)
│     ├─ bahas-figural.md       # /bahas-figural <file>  (pembahasan soal figural)
│     └─ buat-soal-skb.md       # /buat-soal-skb <jabatan> <kesulitan> <jumlah>
├─ content/                     # SUMBER KONTEN (di-commit, ditinjau lewat git diff)
│  ├─ kisi-kisi/kepmen-674-2026.json
│  ├─ pengaturan/seleksi-2026.json        # komposisi, durasi, bobot, ambang batas + rujukan
│  ├─ soal/<subtes>/<topik>/<batch>.json
│  ├─ figural/<topik>/<batch>.json        # parameter generator + pembahasan
│  ├─ materi/<subtes>/<topik>.json
│  └─ skb/<jabatan>/{jabatan.json, soal/<batch>.json}
├─ docs/  (PRD.md, ARSITEKTUR.md, TASKS.md, sumber/)
├─ scripts/
│  ├─ content-validate.ts       # skema, hitung ulang numerik, kemiripan, kelengkapan
│  ├─ content-import.ts         # upsert ke DB (idempoten), catat import_runs
│  ├─ figural-generate.ts       # buat parameter soal figural dari seed
│  └─ bootstrap-admin.ts        # buat akun admin pertama
├─ src/
│  ├─ app/
│  │  ├─ (publik)/              # /, /tentang, /privasi, /masuk, /daftar
│  │  ├─ (peserta)/             # /dasbor, /belajar, /latihan, /simulasi, /analisis, /skb, /akun
│  │  ├─ admin/                 # /admin/**
│  │  └─ api/                   # auth, simulasi (autosave), ekspor data
│  ├─ components/ (ui/, cat/, soal/, grafik/, tata-letak/)
│  ├─ db/ (schema.ts, client.ts, migrations/)
│  ├─ lib/
│  │  ├─ content/schema.ts      # skema Zod konten (dipakai bersama)
│  │  ├─ penilaian/             # skor, evaluasi ambang batas (fungsi murni)
│  │  ├─ simulasi/              # pemilihan soal, status sesi, finalisasi
│  │  ├─ figural/               # generator SVG deterministik
│  │  ├─ belajar/               # Leitner, streak, lencana, analisis kelemahan
│  │  └─ auth.ts, auth-client.ts
│  ├─ server/                   # akses data & aksi per domain (selalu cek sesi/peran)
│  │  ├─ dal.ts                 # requireUser(), requireAdmin()
│  │  └─ soal/, simulasi/, latihan/, belajar/, admin/, akun/
│  └─ proxy.ts                  # cek cookie sesi (optimistis) + header keamanan/CSP nonce
├─ tests/ (unit/, integrasi/, e2e/)
├─ .github/workflows/ci.yml
├─ .env.example · CLAUDE.md · README.md · CHANGELOG.md
```

## 4. Format konten (sumber di `content/`)

Satu file batch berisi metadata dan daftar soal. Skema Zod di `src/lib/content/schema.ts`.

```jsonc
{
  "batch": "tiu-deret-angka-sedang-2026-12-20-a",
  "dibuat": { "alat": "claude-code", "model": "claude-opus-5-5", "tanggal": "2026-12-20" },
  "acuan": "Kepmen PANRB 674/2026 Lampiran I F.1.b.2.b",
  "soal": [{
    "id": "tiu-dereta-7f3c2a",            // ID tetap, dipakai untuk upsert
    "subtes": "TIU", "topik": "deret-angka", "subtopik": "deret-bertingkat",
    "kesulitan": "sedang",                 // mudah | sedang | sulit
    "tipe": "pilihan_tunggal",             // pilihan_tunggal | tkp_berbobot | figural
    "pertanyaan": "2, 5, 11, 23, 47, ...",
    "opsi": [{ "k": "A", "teks": "93" }, { "k": "B", "teks": "95" }, …],  // tepat 5 opsi A–E
    "kunci": "B",                          // TKP: tidak ada; bobot ada di tiap opsi ("bobot": 1–5)
    "hitung": { "jenis": "deret", "suku": [2,5,11,23,47], "aturan": "x*2+1" }, // opsional, untuk verifikasi kode
    "pembahasan": {
      "langkah": ["Selisih: 3, 6, 12, 24 → dikali 2", "…"],
      "rumusCepat": "uₙ₊₁ = 2uₙ + 1",
      "trik": "Jika selisih membentuk deret geometri, …",
      "alasanBobot": null                  // TKP: { "A": "…(5) karena…", … }
    },
    "versiSederhana": "Lihat jaraknya: …"
  }]
}
```

Aturan validasi (`pnpm content:validate`, juga dijalankan di CI):

- Skema valid; `id` unik secara global; opsi tepat 5; TWK/TIU/SKB punya 1 kunci yang ada di opsi; TKP punya bobot {1,2,3,4,5} masing-masing tepat sekali, beserta `alasanBobot` untuk kelima opsi.
- `topik` dan `subtopik` ada di kisi-kisi; subtopik turunan harus berstatus disetujui di `kisi-kisi/*.json`.
- Bila ada `hitung`, kode menghitung ulang jawaban dan harus sama dengan teks opsi kunci.
- Kemiripan: n-gram trigram + Jaccard terhadap semua soal lain. Kemiripan > 0,8 diberi bendera, > 0,95 ditolak.
- `pembahasan.langkah` minimal 1 butir dan `versiSederhana` wajib ada.

Tambahan format (diputuskan di T-03, lihat `src/lib/content/schema.ts`):

- `hitung.jenis`: `deret` (`aturan` dengan variabel `x` = suku sebelumnya, `y` = dua suku sebelumnya, `n` = urutan suku; daftar aturan dipakai bergiliran; `mulaiDari` bawaan 2), `ekspresi`, atau `perbandingan` (`x`, `y` → opsi kunci "X > Y"/"X < Y"/"X = Y"). Ekspresi dihitung evaluator aman tanpa `eval`.
- `periksa` (opsional): hasil `/periksa-soal` (`cocok`/`beda`/`ragu`). Soal tanpa `periksa` diberi bendera `belum-diperiksa` (kecuali figural).
- Figural (T-20): `tipe: "figural"`, `topik` = nama generator (`serial`/`analogi`/`penalaran-matriks`), dan `figur: { generator, versi: 1, seed, tampilan }`. `tampilan` = `{ tata: deret|analogi|matriks, panel: (Keadaan|null)[], opsi: Keadaan[5] }`, dengan `Keadaan = { bentuk, isi: kosong|terisi, rotasi (derajat searah jarum jam), jumlah 1–6, titik 0–7|null }`. Teks opsi = teks alternatif gambar. Validator membangkitkan ulang dari `seed` + `kesulitan`; `tampilan`, `kunci`, dan teks opsi harus sama persis (hanya pembahasan dan versi sederhana yang boleh disunting). Kemiripan teks tidak dipakai untuk figural; gambar soal harus unik. Peserta hanya menerima `tampilan` (tanpa seed). Mengubah perilaku generator = versi baru; versi 1 harus tetap menghasilkan soal yang sama.
- Subtopik turunan didaftarkan di `kisi-kisi/*.json` → `subtopik[]` (status `draf`/`disetujui`). Subtopik tak terdaftar = galat; `draf` = bendera.
- Kode bendera: `belum-diperiksa`, `periksa-beda`, `periksa-ragu`, `subtopik-draf`, `mirip`.

`pnpm content:import` (lokal, memakai `CONTENT_IMPORT_DATABASE_URL`):

- Upsert per `id`. Soal baru masuk dengan status `perlu_ditinjau`.
- Soal yang sudah `terverifikasi` tetapi isinya berubah (hash berbeda) **kembali ke `perlu_ditinjau`** dan versinya naik. Status `ditolak` tidak ditimpa.
- Satu baris `import_runs` dicatat per eksekusi. Mode `--dry-run` tersedia.

**Edit soal oleh admin (T-09):** edit di `/admin/soal/[id]` hanya mengubah DB (versi naik, isi sebelum/sesudah dicatat di `audit_log`); `content_hash` tetap hash berkas. Impor ulang berkas yang sama tidak menimpa edit; bila berkas diubah, isi berkas dipakai dan soal kembali `perlu_ditinjau`. Perubahan permanen sebaiknya juga ditulis ke berkas `content/`.

## 5. Skema basis data (Postgres)

Konvensi: `snake_case`, PK `uuid` (kecuali dicatat), `created_at`/`updated_at` `timestamptz`.

### 5.1 Akun (tabel Better Auth + kolom tambahan)

| Tabel                        | Kolom penting                                                                                                                                                                                   | Catatan                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `user`                       | id, email (unik), name (= nama panggilan), role (`admin`/`peserta`), banned, must_change_password, timezone (bawaan `Asia/Jakarta`), consent_version, consent_at, target_jabatan_id → `jabatan` | Tidak ada kolom kebutuhan khusus              |
| `session`                    | id, user_id, token (unik), expires_at, ip_address, user_agent                                                                                                                                   | Kedaluwarsa 30 hari, diperbarui tiap hari     |
| `account`                    | user_id, provider_id (`credential`), password (hash scrypt)                                                                                                                                     | —                                             |
| `verification`, `rate_limit` | bawaan Better Auth                                                                                                                                                                              | Batasan laju disimpan di DB (serverless)      |
| `invite_code`                | id, code (unik), max_uses, used_count, expires_at, created_by → user, note                                                                                                                      | Dicek dan dinaikkan secara atomik saat daftar |

### 5.2 Kisi-kisi, konten, dan pengaturan

| Tabel          | Kolom penting                                                                                                                                                                                                                                                                                                                                             | Index / catatan                                                                                                   |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `subtes`       | code PK (`TWK`,`TIU`,`TKP`,`SKB`), nama, urutan                                                                                                                                                                                                                                                                                                           | —                                                                                                                 |
| `topik`        | id, subtes_code, kelompok (`verbal`/`numerik`/`figural`/null), slug (unik per subtes), nama, tujuan_pengukuran, acuan, resmi (bool), parent_id → topik (subtopik turunan), status (`draf`/`disetujui`)                                                                                                                                                    | idx (subtes_code, parent_id)                                                                                      |
| `jabatan`      | id, slug (unik), nama, uraian, kompetensi jsonb, jumlah_soal (80/100), durasi_menit (90), status                                                                                                                                                                                                                                                          | —                                                                                                                 |
| `soal`         | id **text** (ID konten), subtes_code, topik_id, subtopik_id?, jabatan_id?, kesulitan, tipe, pertanyaan, figur jsonb?, opsi jsonb, kunci?, pembahasan jsonb, versi_sederhana, status (`perlu_ditinjau`/`terverifikasi`/`ditolak`), bendera text[], dibuat_ai bool, model_ai, batch, content_hash, versi int, ditinjau_oleh?, ditinjau_pada?, alasan_tolak? | idx (subtes_code, topik_id, kesulitan, status); idx (jabatan_id, status); idx (status, cardinality(bendera) desc) |
| `materi`       | id, topik_id (unik), ringkasan md, versi_sederhana md, status, content_hash                                                                                                                                                                                                                                                                               | —                                                                                                                 |
| `kartu`        | id text, topik_id, depan, belakang, status                                                                                                                                                                                                                                                                                                                | idx topik_id                                                                                                      |
| `laporan_soal` | id, soal_id, user_id, alasan, dibuat_pada, selesai_pada?                                                                                                                                                                                                                                                                                                  | idx (selesai_pada nulls first)                                                                                    |
| `pengaturan`   | key PK, value jsonb, acuan, diubah_oleh, diubah_pada                                                                                                                                                                                                                                                                                                      | Mis. `seleksi.skd` = komposisi, durasi, bobot, skema ambang batas                                                 |
| `import_run`   | id, mulai, selesai, file jsonb, baru, diperbarui, kembali_ditinjau, ditolak, log jsonb                                                                                                                                                                                                                                                                    | —                                                                                                                 |
| `audit_log`    | id, actor_id, aksi, target, meta jsonb, waktu                                                                                                                                                                                                                                                                                                             | Aksi admin: tinjau, setel kata sandi, undangan, pengaturan                                                        |

### 5.3 Aktivitas belajar (data pribadi; ikut terhapus saat akun dihapus melalui `ON DELETE CASCADE`)

| Tabel              | Kolom penting                                                                                                                                                                                     | Index / catatan                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `jawaban_latihan`  | id, user_id, soal_id, pilihan, skor (0/5 atau 1–5), dijawab_pada                                                                                                                                  | idx (user_id, dijawab_pada); idx (user_id, soal_id)                                            |
| `sesi_simulasi`    | id, user_id, jenis (`skd`/`skb`), jabatan_id?, durasi_menit, mulai_pada, batas_pada, selesai_pada?, status (`berjalan`/`selesai`), soal_ids text[] (urut), skor jsonb?, snapshot_pengaturan jsonb | idx (user_id, mulai_pada desc); maksimal 1 sesi `berjalan` per pengguna (unique partial index) |
| `jawaban_simulasi` | sesi_id, posisi (PK gabungan), soal_id, pilihan?, ragu bool, diubah_pada                                                                                                                          | —                                                                                              |
| `ulasan_kartu`     | user_id, kartu_id (PK gabungan), kotak (Leitner 1–5), jatuh_tempo                                                                                                                                 | idx (user_id, jatuh_tempo)                                                                     |
| `aktivitas_harian` | user_id, tanggal (PK gabungan), jumlah_jawaban (jawaban latihan, soal simulasi yang dijawab, ulasan kartu)                                                                                        | Dasar perhitungan streak                                                                       |
| `lencana_pengguna` | user_id, kode (PK gabungan), diraih_pada                                                                                                                                                          | Definisi lencana ada di kode                                                                   |

`snapshot_pengaturan` menyimpan bobot dan ambang batas saat sesi dimulai, sehingga hasil lama tidak berubah bila pengaturan diubah.

### 5.4 Peran basis data

- `app_rw`: dipakai aplikasi di Vercel. Hak baca/tulis semua tabel.
- `content_import`: hanya dipakai di komputer admin. `SELECT/INSERT/UPDATE` pada `topik`, `jabatan`, `soal`, `materi`, `kartu`, `pengaturan`, `import_run`. **Tidak punya akses** ke tabel akun dan aktivitas.
- `migrator`: pemilik skema; hanya untuk `db:migrate`.

## 6. Route halaman

| Route                                                 | Akses        | Isi                                                                                                           |
| ----------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------- |
| `/`                                                   | publik       | Pengantar, ajakan masuk, disclaimer                                                                           |
| `/tentang`                                            | publik       | Sumber acuan (Kepmen 674/2026), disclaimer tidak berafiliasi dengan BKN/KemenPANRB, penjelasan soal buatan AI |
| `/privasi`                                            | publik       | Kebijakan privasi (UU PDP), versi tercantum                                                                   |
| `/masuk`, `/daftar`                                   | tamu         | Form; `/daftar` wajib kode undangan dan persetujuan                                                           |
| `/ganti-sandi`                                        | login        | Wajib bila `must_change_password`                                                                             |
| `/beranda` (dasbor)                                   | peserta      | Progres per subtes, streak, lencana, simulasi terakhir, rekomendasi                                           |
| `/belajar`, `/belajar/[subtes]/[topik]`               | peserta      | Ringkasan materi (+ versi sederhana), kartu hafalan                                                           |
| `/belajar/kartu`, `/belajar/[subtes]/[topik]/kartu`   | peserta      | Sesi kartu hafalan (Leitner): semua topik atau satu topik                                                     |
| `/latihan`, `/latihan/[subtes]/[topik]`               | peserta      | Pilih topik/kesulitan; soal + pembahasan langsung                                                             |
| `/simulasi`                                           | peserta      | Riwayat, mulai SKD (100 atau 130 menit)                                                                       |
| `/simulasi/[id]`                                      | pemilik sesi | Antarmuka CAT                                                                                                 |
| `/simulasi/[id]/hasil`                                | pemilik sesi | Skor, status semua skema ambang batas, pembahasan semua soal                                                  |
| `/analisis`                                           | peserta      | Grafik perkembangan, topik terlemah                                                                           |
| `/skb`, `/skb/[jabatan]`                              | peserta      | Pilih jabatan, latihan, simulasi SKB                                                                          |
| `/akun`                                               | login        | Profil, ubah sandi, zona waktu, unduh data, hapus akun                                                        |
| `/admin`                                              | admin        | Ringkasan: antrean tinjauan, laporan, peta cakupan soal                                                       |
| `/admin/tinjau`                                       | admin        | Antrean tinjauan dengan pintasan keyboard                                                                     |
| `/admin/soal/[id]`                                    | admin        | Detail, edit, riwayat                                                                                         |
| `/admin/kisi-kisi`, `/admin/jabatan`                  | admin        | Lihat/setujui topik turunan, kelola jabatan                                                                   |
| `/admin/undangan`, `/admin/pengguna`                  | admin        | Kode undangan; setel kata sandi sementara, nonaktifkan                                                        |
| `/admin/pengaturan`, `/admin/impor`, `/admin/laporan` | admin        | Parameter seleksi, riwayat impor, laporan soal                                                                |
| `/admin/materi`                                       | admin        | Daftar materi, setujui materi beserta kartunya                                                                |

## 7. Endpoint & aksi server

Semua aksi memvalidasi input dengan Zod dan memeriksa sesi/peran di server lewat `requireUser()`/`requireAdmin()`. Proxy hanya pengecekan optimistis.

| Method & path / aksi                                     | Auth    | Input                                           | Output                                                                            |
| -------------------------------------------------------- | ------- | ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET/POST /api/auth/*`                                   | —       | Better Auth (masuk, keluar, sesi)               | —                                                                                 |
| aksi `daftar`                                            | tamu    | email, nama, sandi, kodeUndangan, setuju        | ok / error per field. Kode dicek dan dinaikkan dalam satu transaksi               |
| aksi `jawabLatihan`                                      | peserta | soalId, pilihan                                 | benar/skor, kunci, pembahasan, versiSederhana; catat aktivitas                    |
| aksi `laporkanSoal`                                      | peserta | soalId, alasan (≤ 500 karakter)                 | ok                                                                                |
| aksi `ulasKartu`                                         | peserta | kartuId, hasil (`hafal`/`ulangi`)               | kotak & jatuh tempo baru                                                          |
| `POST /api/simulasi`                                     | peserta | jenis, jabatanId?, durasi (100/130 atau 90/120) | { id }. Ditolak bila masih ada sesi berjalan                                      |
| `GET /api/simulasi/[id]`                                 | pemilik | —                                               | soal **tanpa kunci/pembahasan**, jawaban tersimpan, `batasPada`, `sekarangServer` |
| `PUT /api/simulasi/[id]/jawaban`                         | pemilik | posisi, pilihan?, ragu                          | { tersimpanPada }. Ditolak bila lewat `batasPada` + 30 dtk                        |
| `POST /api/simulasi/[id]/selesai`                        | pemilik | —                                               | { skor }. Idempoten                                                               |
| `GET /api/akun/ekspor`                                   | login   | —                                               | JSON semua data milik pengguna                                                    |
| aksi `hapusAkun`                                         | login   | konfirmasi teks "HAPUS" + sandi                 | menghapus user (cascade), keluar                                                  |
| aksi `tinjauSoal`                                        | admin   | soalId, keputusan, perubahan?, alasan?          | soal terbaru; catat audit                                                         |
| aksi `setujuiTopik`, `simpanJabatan`, `simpanPengaturan` | admin   | sesuai skema                                    | ok; catat audit                                                                   |
| aksi `buatUndangan`                                      | admin   | maxUses, berlakuSampai, catatan                 | kode                                                                              |
| aksi `setelSandiSementara`                               | admin   | userId                                          | sandi sementara (sekali tampil); `must_change_password = true`                    |

Perilaku simulasi:

- **Pemilihan soal:** hanya soal terverifikasi. Kuota per subtes dibagi rata ke topik resmi (sisa dibagi bergiliran), dengan campuran kesulitan bawaan 30% mudah, 50% sedang, 20% sulit. Soal yang belum pernah dilihat pengguna di simulasi diprioritaskan. Bila stok kurang, pengguna diberi tahu sebelum mulai.
- **Timer:** klien menghitung mundur dari `batasPada` dengan koreksi selisih jam server. Saat waktu habis, klien memanggil `selesai`. Sesi yang lewat batas juga difinalkan otomatis setiap kali sesi atau dasbor diakses.
- **Autosave:** setiap perubahan dikirim (debounce 300 ms) dan juga disimpan di `localStorage` sebagai antrean. Bila jaringan putus, antrean dikirim ulang dan banner "belum tersimpan" ditampilkan.
- **API (T-12):** route handler di `src/app/api/simulasi/**` lewat `tanganiApi`: 401 bila belum masuk, 403 bila sandi sementara belum diganti atau header `Origin` bukan situs sendiri (pertahanan CSRF untuk PUT/POST), 404 untuk sesi milik orang lain, 409 untuk sesi berjalan/sudah selesai/waktu habis, 422 untuk input tidak valid atau stok kurang. Semua respons `Cache-Control: no-store`. Jawaban dan finalisasi mengunci baris sesi (`SELECT … FOR UPDATE`) sehingga jawaban yang datang bersamaan dengan finalisasi tidak hilang/tercampur. `selesai_pada` sesi yang difinalkan otomatis dicatat sama dengan `batas_pada`.
- **Prioritas soal baru (revisi T-12):** soal yang belum dilihat didahulukan secara ketat: bila topik kehabisan soal baru, kuotanya diisi soal baru dari topik lain sebelum memakai soal lama.
- **Mode uji:** `SMARTENS_SIMULASI_UJI` (JSON durasi/kuota kecil) hanya berlaku bila `DATABASE_URL` menunjuk host lokal; dipakai e2e.
- **Penilaian** (`lib/penilaian`, fungsi murni): TWK/TIU/SKB benar 5, lainnya 0; TKP sesuai bobot opsi, kosong 0. Hasilnya dievaluasi terhadap setiap skema di snapshot: umum (per subtes), cum laude/diaspora (total + TIU), disabilitas/Papua (total + TIU).

## 8. Autentikasi & otorisasi

- **Daftar:** form → aksi `daftar` (batas laju 5×/15 menit per IP) → **pesan slot** undangan dengan satu `UPDATE … SET used_count = used_count + 1 WHERE code = ? AND aktif AND belum kedaluwarsa AND used_count < max_uses RETURNING id` (atomik, aman dari balapan; diuji 5 pendaftar serentak pada kuota 2) → `auth.api.signUpEmail` → bila gagal, slot dikembalikan → simpan versi dan waktu persetujuan. Peran bawaan `peserta`. Endpoint publik `/api/auth/sign-up/*` ditutup (404); pendaftaran hanya lewat aksi ini. _(Revisi T-06: menggantikan rencana `SELECT … FOR UPDATE` yang menahan transaksi selama pembuatan akun.)_
- **Masuk:** Better Auth email + kata sandi lewat Server Action. Batasan laju di tabel `rate_limit`: 5 percobaan per 15 menit per IP (+10 per email), baik di aksi `masuk` maupun endpoint `/api/auth/sign-in/email`. Kunci batas laju memakai hash IP/email, bukan nilai mentah. Cookie sesi `httpOnly`, `Secure`, `SameSite=Lax`, prefiks `__Secure-`.
- **Admin pertama:** `pnpm bootstrap:admin` (sekali, lokal) membuat akun admin dari `ADMIN_EMAIL` dengan kata sandi yang diminta interaktif.
- **Lupa sandi:** admin menekan "setel sandi sementara" (plugin admin Better Auth) → peserta wajib mengganti saat masuk.
- **Otorisasi:**

| Sumber daya                                           | Peserta                           | Admin                                                    |
| ----------------------------------------------------- | --------------------------------- | -------------------------------------------------------- |
| Soal terverifikasi (latihan, simulasi)                | baca                              | baca/tulis                                               |
| Soal `perlu_ditinjau`                                 | baca di latihan, berlabel         | baca/tulis                                               |
| Soal `ditolak`                                        | —                                 | baca/tulis                                               |
| Kunci & pembahasan soal simulasi yang sedang berjalan | — (baru tersedia setelah selesai) | baca                                                     |
| Data aktivitas                                        | hanya miliknya                    | ringkasan agregat; tidak melihat jawaban per orang di UI |
| Pengaturan, undangan, pengguna, kisi-kisi, jabatan    | —                                 | baca/tulis                                               |

- Setiap query data pribadi selalu menyertakan `user_id = sesi.user.id` (diuji dalam tes integrasi IDOR).

## 9. Keamanan & privasi (ringkas)

- **Render dinamis:** `cacheComponents` tidak dipakai, karena CSP bernonce tidak kompatibel dengan static shell/partial prerendering (dokumentasi Next 16). Layout akar memanggil `connection()` sehingga setiap halaman mendapat nonce. Untuk skala Smartens, biaya render per permintaan tidak berarti.
- **Header** (di `proxy.ts`/`next.config`): CSP dengan nonce (`default-src 'self'`, tanpa sumber pihak ketiga), HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, `frame-ancestors 'none'`.
- Markdown konten dirender **tanpa HTML mentah** (sanitasi), dan SVG figural dibuat oleh kode sendiri, sehingga konten impor tidak bisa menyisipkan skrip.
- **Tanpa analitik pihak ketiga** di MVP; log server tidak memuat kata sandi, token, atau isi jawaban.
- **Retensi:** sesi kedaluwarsa dihapus; akun yang dihapus terhapus seluruhnya (cascade); log audit menyimpan ID aktor, bukan email.
- **Hapus akun (T-14):** verifikasi teks "HAPUS" + sandi (batas laju 5×/15 menit), lalu dalam satu transaksi menghapus `laporan_soal` milik pengguna (teks bebas; FK-nya `set null` sehingga harus dihapus eksplisit) dan baris `user` (sisanya cascade). Admin terakhir tidak bisa menghapus dirinya. `target` di `audit_log` tetap menyimpan ID acak akun yang dihapus (tidak bisa dihubungkan lagi; disebut di kebijakan privasi). Tes integrasi memindai semua kolom teks semua tabel untuk memastikan ID pengguna tidak tersisa.
- **Persetujuan ulang (T-14):** `requireUser` mengarahkan ke `/persetujuan` bila `consent_version` < `VERSI_PERSETUJUAN` (setelah ganti sandi sementara); API simulasi menjawab 403 `perlu-persetujuan`. `/akun` dan `GET /api/akun/ekspor` tetap bisa diakses agar pengguna yang tidak setuju bisa mengunduh atau menghapus datanya.
- Teks persetujuan dan kebijakan privasi diberi versi (`consent_version`).
- Konten dari PDF sumber: logo Garuda dan logo PANRB **tidak** dipakai di aset situs.

## 10. Variabel environment (tanpa nilai)

| Nama                          | Dipakai di               | Keterangan                             |
| ----------------------------- | ------------------------ | -------------------------------------- |
| `DATABASE_URL`                | Vercel, lokal            | Koneksi pooled, peran `app_rw`         |
| `DATABASE_URL_MIGRATOR`       | lokal/CI manual          | Peran `migrator`, untuk `db:migrate`   |
| `CONTENT_IMPORT_DATABASE_URL` | **hanya komputer admin** | Peran `content_import`                 |
| `BETTER_AUTH_SECRET`          | Vercel, lokal            | ≥ 32 byte acak, berbeda per lingkungan |
| `BETTER_AUTH_URL`             | Vercel, lokal            | URL dasar aplikasi                     |
| `ADMIN_EMAIL`                 | lokal (bootstrap)        | Email admin pertama                    |
| `APP_DEFAULT_TIMEZONE`        | semua                    | `Asia/Jakarta`                         |

`.env*` masuk `.gitignore`; hanya `.env.example` yang di-commit.

## 11. Strategi test

| Lapisan   | Alat                                                                                  | Cakupan wajib                                                                                                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit      | Vitest                                                                                | Penilaian & ambang batas (termasuk batas tepat 65/80/166, 311, 286), pemilihan soal, Leitner, streak lintas zona waktu, lencana, generator figural (deterministik per seed), hitung ulang numerik, skema konten, kemiripan |
| Integrasi | Vitest + PGlite + migrasi Drizzle (E2E: PGlite socket + driver `pg`, data uji fiktif) | Daftar dengan undangan (kuota, kedaluwarsa, balapan), otorisasi IDOR simulasi/ekspor, autosave lewat batas waktu, finalisasi idempoten, impor idempoten + kembali ditinjau, hapus akun cascade                             |
| E2E       | Playwright (Chromium + WebKit mobile 360 px) + axe                                    | Daftar → latihan → simulasi singkat (durasi uji 1 menit) → hasil; tinjauan admin; mode gelap; nol pelanggaran axe serius                                                                                                   |
| Konten    | `content:validate`                                                                    | Seluruh `content/` di setiap PR                                                                                                                                                                                            |

Target: logika di `lib/` tercakup ≥ 90%; alur utama tercakup E2E.

## 12. CI/CD & lingkungan

**CI (GitHub Actions, setiap push/PR):** `pnpm install --frozen-lockfile` → lint + format check → type-check → `content:validate` → unit + integrasi → build → `pnpm audit --prod --audit-level=high` → E2E (Postgres service container).

| Lingkungan | Aplikasi                   | DB                    | Catatan                                                                                              |
| ---------- | -------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------- |
| Lokal      | `pnpm dev`                 | Neon branch `dev`     | Data dummy (seed), tanpa data pribadi nyata                                                          |
| Staging    | Vercel Preview (tiap PR)   | Neon branch `staging` | Uji UAT, migrasi dicoba di sini dulu                                                                 |
| Produksi   | Vercel Production (`main`) | Neon `main`           | Deploy hanya setelah persetujuan eksplisit; migrasi dijalankan manual (`db:migrate`) sebelum promote |

- **Backup:** Neon point-in-time restore (paket gratis: riwayat terbatas) + `pg_dump` mingguan oleh admin. Konten selalu bisa dipulihkan dari `content/` di git.
- **Rollback:** Vercel "Instant Rollback"; migrasi ditulis aditif (kolom baru nullable dulu).
- **Monitoring:** log Vercel + halaman `/admin` (laporan soal, impor gagal). Error tracking pihak ketiga ditunda (privasi/biaya).

## 13. Keputusan yang perlu dikonfirmasi

1. ~~Repo GitHub~~ → `DreamlandSR/Smartens` (sudah dibuat admin).
2. ~~TypeScript 7~~ → diputuskan di T-01: memakai TS 5.x bawaan Next 16.5.
