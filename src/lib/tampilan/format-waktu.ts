/** Format tanggal/waktu Indonesia (WIB bawaan). */
export function formatTanggal(d: Date | null | undefined, zona = "Asia/Jakarta"): string {
  if (!d) return "—";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: zona,
  });
}

export function formatWaktu(d: Date | null | undefined, zona = "Asia/Jakarta"): string {
  if (!d) return "—";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zona,
  });
}
