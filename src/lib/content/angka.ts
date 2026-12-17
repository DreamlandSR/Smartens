/**
 * Membaca angka dari teks opsi berformat Indonesia:
 * "1.234" → 1234, "12,5" → 12.5, "Rp 15.000" → 15000, "3/4" → 0.75, "25%" → 25, "-7" → -7.
 * Mengembalikan null bila teks bukan angka tunggal.
 */
export function bacaAngka(teks: string): number | null {
  let s = teks
    .trim()
    .replace(/^rp\.?\s*/i, "")
    .replace(/\s+/g, "")
    .replace(/%$/, "")
    .replace(/−/g, "-");
  // satuan umum di akhir (mis. "12 cm", "3 jam", "48 km/jam", "5 m/s²") diabaikan
  s = s.replace(/[a-z²³]+(\/[a-z²³]+)?\.?$/i, "");
  if (s === "") return null;

  const pecahan = /^(-?\d+)\/(\d+)$/.exec(s);
  if (pecahan) {
    const b = Number(pecahan[2]);
    return b === 0 ? null : Number(pecahan[1]) / b;
  }
  // Pemisah ribuan titik (grup tepat 3 digit), desimal koma.
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    return Number(s.replace(/\./g, "").replace(",", "."));
  }
  if (/^-?\d+(,\d+)?$/.test(s)) return Number(s.replace(",", "."));
  // Desimal titik (mis. "0.25") diterima bila bukan pola ribuan.
  if (/^-?\d+\.\d+$/.test(s)) return Number(s);
  return null;
}

export function samaAngka(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}
