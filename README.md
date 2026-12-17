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

| Perintah                                          | Fungsi                                                                            |
| ------------------------------------------------- | --------------------------------------------------------------------------------- |
| `pnpm dev`                                        | Server pengembangan                                                               |
| `pnpm lint` / `pnpm format` / `pnpm format:check` | ESLint / Prettier                                                                 |
| `pnpm typecheck`                                  | Pemeriksaan tipe TypeScript                                                       |
| `pnpm test`                                       | Tes unit & integrasi (Vitest)                                                     |
| `pnpm e2e`                                        | Tes end-to-end (Playwright); pertama kali jalankan `pnpm exec playwright install` |
| `pnpm build`                                      | Build produksi                                                                    |
| `pnpm check`                                      | lint + format:check + typecheck + test + build sekaligus                          |

| `pnpm db:generate` | Membuat migrasi SQL dari `src/db/schema.ts` |
| `pnpm db:migrate` | Menjalankan migrasi (peran `migrator`; staging dulu, produksi setelah persetujuan) |
| `pnpm db:seed [--timpa-pengaturan]` | Memuat kisi-kisi + pengaturan seleksi dari `content/` (idempoten; pengaturan yang ada tidak ditimpa kecuali dengan flag) |

| `pnpm content:validate [--bendera]` | Memeriksa seluruh `content/` (gagal bila ada galat; `--bendera` merinci bendera) |

| `pnpm content:import [--dry-run]` | Validasi lalu impor `content/` ke DB (peran `content_import`); soal bermasalah dilewati |

Hak akses peran DB: `scripts/sql/peran.sql`.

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
