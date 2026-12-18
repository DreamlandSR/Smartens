/** Origin harus ada, valid, dan sama dengan host permintaan (Origin "null"/rusak → ditolak). */
export function asalSama(asal: string | null, url: string): boolean {
  if (!asal) return false;
  try {
    return new URL(asal).host === new URL(url).host;
  } catch {
    return false;
  }
}
