# Smartens

Website latihan SKD dan SKB CPNS untuk kalangan terbatas. Fokusnya membantu peserta memahami materi,
bukan menghafal jawaban. Acuan resminya Kepmen PANRB No. 674 Tahun 2026.

> Smartens tidak berafiliasi dengan BKN maupun KemenPANRB. Soal dibuat dengan bantuan AI dan
> ditinjau admin; soal yang belum ditinjau diberi label "perlu ditinjau".

## Prasyarat

- Node.js 22 LTS
- pnpm (lewat corepack): `corepack enable pnpm`
- Disarankan (WSL): simpan repo di sistem berkas Linux (mis. `~/Project/Smartens`), bukan `/mnt/c`, karena instalasi dan build jauh lebih cepat.

## Mulai

```bash
pnpm install
cp .env.example .env.local   # isi nilainya
pnpm dev                     # http://localhost:3000
```

## Perintah

| Perintah                                             | Fungsi                                                                                                                   |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pnpm dev`                                           | Server pengembangan                                                                                                      |
| `pnpm lint` / `pnpm format` / `pnpm format:check`    | ESLint / Prettier                                                                                                        |
| `pnpm typecheck`                                     | Pemeriksaan tipe TypeScript                                                                                              |
| `pnpm test`                                          | Tes unit & integrasi (Vitest)                                                                                            |
| `pnpm e2e`                                           | Tes end-to-end (Playwright); pertama kali jalankan `pnpm exec playwright install`                                        |
| `pnpm build`                                         | Build produksi                                                                                                           |
| `pnpm check`                                         | lint + format:check + typecheck + test + build sekaligus                                                                 |
| `pnpm db:generate`                                   | Membuat migrasi SQL dari `src/db/schema.ts`                                                                              |
| `pnpm db:hak-akses`                                  | Hak tabel untuk `app_rw`/`content_import` (sebagai `migrator`), setelah migrasi                                          |
| `pnpm db:migrate`                                    | Menjalankan migrasi (peran `migrator`; staging dulu, produksi setelah persetujuan)                                       |
| `pnpm db:seed [--timpa-pengaturan]`                  | Memuat kisi-kisi + pengaturan seleksi dari `content/` (idempoten; pengaturan yang ada tidak ditimpa kecuali dengan flag) |
| `pnpm db:lokal`                                      | Menjalankan Postgres lokal (PGlite) untuk mencoba tanpa Neon                                                             |
| `pnpm bootstrap:admin [--undangan=N]`                | Membuat admin pertama dari `ADMIN_EMAIL` (sandi diminta interaktif); opsional sekaligus kode undangan untuk N orang      |
| `pnpm content:validate [--bendera]`                  | Memeriksa seluruh `content/` (gagal bila ada galat; `--bendera` merinci bendera)                                         |
| `pnpm content:import [--dry-run]`                    | Validasi lalu impor `content/` ke DB (peran `content_import`); soal bermasalah dilewati                                  |
| `pnpm content:tanpa-kunci <berkas/folder> [--semua]` | Mencetak soal tanpa kunci/bobot/pembahasan (dipakai `/periksa-soal`)                                                     |
| `pnpm content:tulis-periksa <jawaban.json>`          | Membandingkan jawaban pemeriksa dengan kunci (oleh kode) dan menulis `periksa`                                           |
| `pnpm figural:generate <topik> <jumlah> [--seed N]`  | Membuat batch soal TIU figural dari generator kode ke `content/figural/<topik>/` (kunci dihitung kode)                   |

Hak akses peran DB: `scripts/sql/peran.sql`.

## Mencoba di lokal tanpa Neon

1. Terminal 1: `pnpm db:lokal` (Postgres PGlite di port 5433, data di `.data/`).
2. Di `.env.local`: `DATABASE_URL`, `DATABASE_URL_MIGRATOR`, dan `CONTENT_IMPORT_DATABASE_URL` diisi `postgres://postgres:postgres@127.0.0.1:5433/postgres`, `BETTER_AUTH_SECRET` (hasil `openssl rand -base64 32`), `BETTER_AUTH_URL=http://localhost:3000`, `ADMIN_EMAIL`.
3. Terminal 2: `pnpm db:migrate && pnpm db:seed && pnpm bootstrap:admin --undangan=5 && pnpm dev`.

Untuk URL `localhost`, aplikasi otomatis memakai driver `pg`; selain itu memakai driver Neon. E2E (`pnpm e2e`) menyiapkan DB PGlite-nya sendiri berisi data uji fiktif.

## Alur konten (admin, di komputer sendiri)

Website tidak memanggil AI. Soal dibuat dengan Claude Code memakai langganan admin:

1. `/buat-soal <TWK|TIU|TKP> <slug-topik> <mudah|sedang|sulit|campur> <jumlah>`: menulis batch JSON ke `content/soal/<subtes>/<topik>/` lalu menjalankan validasi. Slug topik ada di `content/kisi-kisi/kepmen-674-2026.json`.
2. `/periksa-soal <berkas atau folder>`: subagen mengerjakan soal **tanpa melihat kunci**, kode membandingkan jawabannya, lalu hasil `cocok`/`beda`/`ragu` ditulis ke berkas.
3. Perbaiki soal yang `beda`/`ragu`, lalu `pnpm content:validate --bendera`.
4. `pnpm content:import --dry-run`, lalu `pnpm content:import`. Soal baru berstatus **perlu ditinjau** sampai admin memverifikasinya di halaman admin.

Aturan isi (orisinal, acuan Kepmen 674/2026, tanpa menyalin soal buku/bimbel/ujian) ada di `.claude/commands/buat-soal.md`.

Soal TIU figural (serial, analogi, penalaran matriks) tidak ditulis AI: `pnpm figural:generate <topik> <jumlah>` membangkitkan gambar, opsi, kunci, dan pembahasan dasar dari seed. `/bahas-figural <berkas>` boleh memperhalus pembahasannya; validator membangkitkan ulang setiap soal dari seed dan menolak berkas bila gambar, opsi, atau kuncinya berubah. Lalu impor seperti soal lain.

Soal SKB: jabatan didefinisikan di `content/skb/<jabatan>/jabatan.json` (uraian tugas, kompetensi, minimal satu sumber publik). `/buat-soal-skb <slug-jabatan> <mudah|sedang|sulit|campur> <jumlah>` menulis batch ke `content/skb/<jabatan>/soal/`; periksa dengan `/periksa-soal`, impor seperti biasa, lalu setujui jabatannya di `/admin/jabatan` dan tinjau soalnya di `/admin/tinjau` (filter Jabatan).

Materi belajar: `/buat-materi <TWK|TIU|TKP> <slug-topik> [jumlah-kartu]` menulis `content/materi/<subtes>/<topik>.json` (ringkasan, versi sederhana, kartu hafalan; Markdown tanpa HTML). Setelah `pnpm content:import`, materi berstatus **draf** sampai disetujui di `/admin/materi`.

## Struktur

```
content/   sumber konten soal & materi (JSON, dibuat lewat Claude Code)
docs/      PRD, arsitektur, rencana tugas, sumber resmi
src/app/   halaman & route (Next.js App Router)
src/lib/   logika murni (penilaian, simulasi, figural, belajar)
src/server/ akses data & aksi server
tests/     unit/, integrasi/, e2e/
```

## Dokumen

- [PRD](docs/PRD.md) · [Arsitektur](docs/ARSITEKTUR.md) · [Rencana tugas](docs/TASKS.md) · [Aturan proyek](CLAUDE.md)

## Rilis

Langkah menyiapkan Neon, Vercel, staging, UAT, produksi, dan rollback: [`docs/RILIS.md`](docs/RILIS.md). Hasil review pra-rilis: [`docs/REVIEW-R1.md`](docs/REVIEW-R1.md).
