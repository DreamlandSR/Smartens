/**
 * Pesan galat untuk skrip CLI: menyertakan penyebab (`cause`) yang dibungkus Drizzle,
 * mis. "connect ECONNREFUSED" saat DB belum berjalan. Tidak memuat parameter query.
 */
export function pesanGalat(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  const utama = e.message.split("\nparams:")[0];
  const sebab =
    e.cause instanceof Error ? e.cause.message || (e.cause as { code?: string }).code : null;
  if (!sebab) return utama;
  const saran = /ECONNREFUSED/.test(String(sebab) + String((e.cause as { code?: string }).code))
    ? "\n  → DB tidak dapat dihubungi. Untuk lokal, jalankan `pnpm db:lokal` di terminal lain."
    : "";
  return `${utama}\n  sebab: ${sebab}${saran}`;
}
