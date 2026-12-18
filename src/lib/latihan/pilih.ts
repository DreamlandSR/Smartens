export type KandidatLatihan = { id: string; kaliDijawab: number };

/**
 * Memilih satu soal latihan secara acak, mendahulukan soal yang paling jarang dijawab
 * pengguna (belum pernah = 0). Soal di `kecuali` (baru saja tampil) dihindari selama masih
 * ada pilihan lain. Mengembalikan null bila tidak ada kandidat.
 */
export function pilihSoalLatihan(
  kandidat: KandidatLatihan[],
  kecuali: readonly string[] = [],
  acak: () => number = Math.random,
): string | null {
  if (kandidat.length === 0) return null;
  const hindari = new Set(kecuali);
  const tersedia = kandidat.filter((k) => !hindari.has(k.id));
  const kolam = tersedia.length > 0 ? tersedia : kandidat;
  const minimum = Math.min(...kolam.map((k) => k.kaliDijawab));
  const prioritas = kolam.filter((k) => k.kaliDijawab === minimum);
  return prioritas[Math.min(prioritas.length - 1, Math.floor(acak() * prioritas.length))].id;
}
