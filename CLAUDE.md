# Aturan Proyek: Smartens

Mewarisi aturan global. Aturan di bawah bersifat tambahan. Aturan keamanan & data pribadi yang lebih ketat selalu menang.

## Stack

- Framework: Next.js 16 (App Router) · Bahasa: TypeScript strict · DB/ORM: Neon Postgres + Drizzle
- Auth: Better Auth (email + sandi, plugin admin) · Styling/UI: Tailwind 4 + shadcn/ui · Validasi: Zod
- Test: Vitest (+ PGlite) · Playwright + axe · Paket: pnpm (corepack)

## Perintah

- Dev: `pnpm dev` · Lint: `pnpm lint` · Type-check: `pnpm typecheck` · Test: `pnpm test` · E2E: `pnpm e2e` · Build: `pnpm build`
- Konten: `pnpm content:validate` · `pnpm content:import [--dry-run]`
- DB: `pnpm db:generate` · `pnpm db:migrate` (manual, staging dulu)

## Struktur & konvensi

- Bahasa domain dan UI: Indonesia (nama tabel/fungsi domain boleh Indonesia: `soal`, `sesiSimulasi`); istilah teknis tetap Inggris.
- Logika murni (penilaian, pemilihan soal, streak, Leitner, figural) di `src/lib/**` dan wajib diuji unit.
- Akses data hanya lewat `src/server/**`; setiap fungsi memanggil `requireUser()`/`requireAdmin()` dan memfilter `user_id` dari sesi.
- Semua input Server Action/route divalidasi Zod. Skema konten hanya di `src/lib/content/schema.ts`.
- Parameter seleksi (komposisi, durasi, bobot, ambang batas) dibaca dari tabel `pengaturan`; jangan tulis angka resmi di komponen.
- Konten AI hanya dibuat lewat `.claude/commands/*` ke folder `content/`, lalu `content:validate` → `content:import`. Status awal selalu `perlu_ditinjau`.
- Komponen UI aksesibel (WCAG 2.2 AA), diuji pada lebar 360 px, mode terang dan gelap.
- Satu tugas `docs/TASKS.md` = satu branch `feat/T-xx-…` = satu PR.

## Larangan khusus proyek

- Website tidak boleh memanggil API AI dan tidak boleh menyimpan API key atau kredensial langganan Claude.
- Jangan pakai proxy OAuth langganan (9router dan sejenisnya).
- Jangan kirim kunci jawaban/pembahasan simulasi ke klien sebelum sesi selesai.
- Jangan menyalin soal dari buku, bimbel, atau soal ujian asli; soal harus orisinal berdasarkan Kepmen 674/2026.
- Jangan pakai logo resmi (Garuda, BKN, PANRB) atau meniru tampilan aplikasi CAT BKN.
- Jangan simpan jenis kebutuhan khusus peserta (disabilitas, asal daerah) atau data pribadi di luar PRD.
- Jangan pakai data pribadi nyata di seed/test; jangan log sandi, token, atau isi jawaban.
- Jangan deploy produksi atau jalankan migrasi produksi tanpa persetujuan eksplisit.

## Dokumen acuan

- docs/PRD.md, docs/ARSITEKTUR.md, docs/TASKS.md
- docs/sumber/2026kepmenpanrb674.pdf (Kepmen PANRB 674/2026)

@AGENTS.md
