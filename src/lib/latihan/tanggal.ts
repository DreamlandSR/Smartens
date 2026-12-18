/** Tanggal kalender (YYYY-MM-DD) pada zona waktu pengguna; zona tidak dikenal → Asia/Jakarta. */
export function tanggalLokal(waktu: Date, zona: string): string {
  const fmt = (tz: string) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(waktu);
  try {
    return fmt(zona);
  } catch {
    return fmt("Asia/Jakarta");
  }
}
