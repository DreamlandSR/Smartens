/**
 * Geometri SVG panel figural (fungsi murni). Koordinat panel 0–100; bentuk dasar berpusat di
 * (0,0) dengan jari-jari 1 lalu diskalakan, diputar, dan digeser lewat atribut `transform`
 * (tanpa gaya inline, sesuai CSP).
 */
import type { Bentuk, Keadaan } from "./model";

const titikKeliling = (n: number, r: number, mulai = -90) =>
  Array.from({ length: n }, (_, i) => {
    const s = ((mulai + (360 / n) * i) * Math.PI) / 180;
    return [r * Math.cos(s), r * Math.sin(s)] as const;
  });
const poligon = (p: readonly (readonly [number, number])[]) =>
  `M${p.map(([x, y]) => `${+x.toFixed(3)} ${+y.toFixed(3)}`).join("L")}Z`;

const BINTANG = Array.from({ length: 10 }, (_, i) => {
  const s = ((-90 + 36 * i) * Math.PI) / 180;
  const r = i % 2 === 0 ? 1 : 0.45;
  return [r * Math.cos(s), r * Math.sin(s)] as const;
});

export const JALUR: Record<Bentuk, string> = {
  lingkaran: "M-1 0A1 1 0 1 0 1 0A1 1 0 1 0 -1 0Z",
  persegi: poligon([
    [-0.82, -0.82],
    [0.82, -0.82],
    [0.82, 0.82],
    [-0.82, 0.82],
  ]),
  segitiga: poligon(titikKeliling(3, 1)),
  "belah-ketupat": poligon([
    [0, -1],
    [0.6, 0],
    [0, 1],
    [-0.6, 0],
  ]),
  bintang: poligon(BINTANG),
  segilima: poligon(titikKeliling(5, 1)),
  panah: poligon([
    [0, -1],
    [0.62, -0.28],
    [0.22, -0.28],
    [0.22, 1],
    [-0.22, 1],
    [-0.22, -0.28],
    [-0.62, -0.28],
  ]),
  siku: poligon([
    [-0.8, -0.8],
    [-0.36, -0.8],
    [-0.36, 0.36],
    [0.8, 0.36],
    [0.8, 0.8],
    [-0.8, 0.8],
  ]),
};

/** Tata letak salinan (koordinat −1..1) dan skala per jumlah. */
const TATA: Record<number, { p: [number, number][]; s: number }> = {
  1: { p: [[0, 0]], s: 0.85 },
  2: {
    p: [
      [-0.5, 0],
      [0.5, 0],
    ],
    s: 0.42,
  },
  3: {
    p: [
      [0, -0.48],
      [-0.5, 0.45],
      [0.5, 0.45],
    ],
    s: 0.4,
  },
  4: {
    p: [
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
      [0.5, 0.5],
    ],
    s: 0.4,
  },
  5: {
    p: [
      [-0.6, -0.6],
      [0.6, -0.6],
      [0, 0],
      [-0.6, 0.6],
      [0.6, 0.6],
    ],
    s: 0.33,
  },
  6: {
    p: [
      [-0.62, -0.45],
      [0, -0.45],
      [0.62, -0.45],
      [-0.62, 0.45],
      [0, 0.45],
      [0.62, 0.45],
    ],
    s: 0.3,
  },
};

const POS_TITIK: [number, number][] = [
  [17, 17],
  [50, 17],
  [83, 17],
  [83, 50],
  [83, 83],
  [50, 83],
  [17, 83],
  [17, 50],
];

export type ElemenSvg = { d: string; transform: string; terisi: boolean };
export type PanelSvg = {
  elemen: ElemenSvg[];
  bingkai: boolean;
  titik: { cx: number; cy: number; r: number } | null;
};

const angka = (n: number) => +n.toFixed(2);

export function panelSvg(k: Keadaan): PanelSvg {
  const bingkai = k.titik !== null;
  const H = bingkai ? 22 : 36; // setengah lebar area bentuk
  const tata = TATA[k.jumlah] ?? TATA[1];
  const elemen = tata.p.map(([x, y]) => ({
    d: JALUR[k.bentuk],
    transform: `translate(${angka(50 + x * H)} ${angka(50 + y * H)}) rotate(${k.rotasi}) scale(${angka(tata.s * H)})`,
    terisi: k.isi === "terisi",
  }));
  const t = k.titik === null ? null : POS_TITIK[k.titik];
  return { elemen, bingkai, titik: t ? { cx: t[0], cy: t[1], r: 5.5 } : null };
}
