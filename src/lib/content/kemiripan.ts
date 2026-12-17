/**
 * Deteksi soal yang terlalu mirip: trigram karakter + indeks Jaccard,
 * dibandingkan di dalam topik (atau jabatan) yang sama.
 */
export const AMBANG_BENDERA = 0.8;
export const AMBANG_TOLAK = 0.95;

export function normalisasi(teks: string): string {
  return teks
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function trigram(teks: string): Set<string> {
  const s = ` ${normalisasi(teks)} `;
  const hasil = new Set<string>();
  for (let i = 0; i + 3 <= s.length; i++) hasil.add(s.slice(i, i + 3));
  return hasil;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  let irisan = 0;
  const [kecil, besar] = a.size <= b.size ? [a, b] : [b, a];
  for (const g of kecil) if (besar.has(g)) irisan++;
  return irisan / (a.size + b.size - irisan);
}

export type ItemKemiripan = { id: string; kelompok: string; teks: string };
export type PasanganMirip = { a: string; b: string; skor: number };

/** Mengembalikan pasangan dengan skor ≥ AMBANG_BENDERA, urut menurun. */
export function cariMirip(item: ItemKemiripan[]): PasanganMirip[] {
  const perKelompok = new Map<string, { id: string; g: Set<string> }[]>();
  for (const it of item) {
    const daftar = perKelompok.get(it.kelompok) ?? [];
    daftar.push({ id: it.id, g: trigram(it.teks) });
    perKelompok.set(it.kelompok, daftar);
  }
  const hasil: PasanganMirip[] = [];
  for (const daftar of perKelompok.values()) {
    for (let i = 0; i < daftar.length; i++) {
      for (let j = i + 1; j < daftar.length; j++) {
        const skor = jaccard(daftar[i].g, daftar[j].g);
        if (skor >= AMBANG_BENDERA) hasil.push({ a: daftar[i].id, b: daftar[j].id, skor });
      }
    }
  }
  return hasil.sort((x, y) => y.skor - x.skor);
}
