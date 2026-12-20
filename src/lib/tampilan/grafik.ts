/** Geometri grafik garis SVG sederhana (fungsi murni; dirender di server tanpa JS/inline style). */

/** Langkah tick "rapi" (1, 2, 2,5, 5 × 10^k) yang ≥ maks / jumlah. */
export function langkahRapi(maks: number, jumlah = 4): number {
  if (maks <= 0) return 1;
  const kasar = maks / jumlah;
  const pangkat = 10 ** Math.floor(Math.log10(kasar));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pangkat >= kasar) return m * pangkat;
  return 10 * pangkat;
}

/** Tick sumbu-y dari 0 sampai ≤ maks. */
export function tickNilai(maks: number, jumlah = 4): number[] {
  const l = langkahRapi(maks, jumlah);
  const hasil: number[] = [];
  for (let v = 0; v <= maks + 1e-9; v += l) hasil.push(Math.round(v * 100) / 100);
  return hasil;
}

export type Bidang = {
  lebar: number;
  tinggi: number;
  kiri: number;
  kanan: number;
  atas: number;
  bawah: number;
};

/** Fungsi skala x (indeks titik) dan y (nilai 0..maks), dibatasi ke dalam bidang plot. */
export function skala(b: Bidang, jumlahTitik: number, maks: number) {
  const x0 = b.kiri;
  const x1 = b.lebar - b.kanan;
  const y0 = b.tinggi - b.bawah;
  const y1 = b.atas;
  const x = (i: number) =>
    jumlahTitik <= 1 ? (x0 + x1) / 2 : x0 + (i * (x1 - x0)) / (jumlahTitik - 1);
  const y = (v: number) => {
    const t = maks > 0 ? Math.min(Math.max(v / maks, 0), 1) : 0;
    return y0 - t * (y0 - y1);
  };
  return { x, y, x0, x1, y0, y1 };
}

/** Atribut `d` path garis yang menghubungkan titik-titik. */
export function pathGaris(titik: { x: number; y: number }[]): string {
  return titik.map((t, i) => `${i === 0 ? "M" : "L"}${t.x.toFixed(1)} ${t.y.toFixed(1)}`).join(" ");
}
