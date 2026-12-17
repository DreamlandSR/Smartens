/** Format skor dengan pemisah ribuan gaya Indonesia, mis. 1234 → "1.234". */
export function formatAngka(nilai: number): string {
  return new Intl.NumberFormat("id-ID").format(nilai);
}
