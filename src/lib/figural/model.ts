/**
 * Model gambar figural (fungsi murni). Satu panel digambarkan oleh `Keadaan`: bentuk, isi,
 * rotasi, jumlah salinan, dan (opsional) posisi titik di bingkai. Geometri SVG dan teks
 * alternatif diturunkan dari keadaan, sehingga gambar dan deskripsinya selalu sesuai.
 */
export const BENTUK = [
  "lingkaran",
  "persegi",
  "segitiga",
  "belah-ketupat",
  "bintang",
  "segilima",
  "panah",
  "siku",
] as const;
export type Bentuk = (typeof BENTUK)[number];
export type Isi = "kosong" | "terisi";

export type Keadaan = {
  bentuk: Bentuk;
  isi: Isi;
  /** Derajat searah jarum jam; 0 = menghadap atas. */
  rotasi: number;
  /** Jumlah salinan bentuk, 1–6. */
  jumlah: number;
  /** Posisi titik di bingkai (0 = pojok kiri atas, lalu searah jarum jam), atau null. */
  titik: number | null;
};

export const GENERATOR_FIGURAL = ["serial", "analogi", "penalaran-matriks"] as const;
export type GeneratorFigural = (typeof GENERATOR_FIGURAL)[number];

export type TataFigural = "deret" | "analogi" | "matriks";
export type TampilanFigural = {
  tata: TataFigural;
  /** Panel soal; null = tanda tanya (yang dicari). */
  panel: (Keadaan | null)[];
  /** Gambar opsi A–E sesuai urutan. */
  opsi: Keadaan[];
};

/** Isi kolom `soal.figur`: parameter generator + hasil gambar. */
export type FigurTersimpan = {
  generator: GeneratorFigural;
  versi: number;
  seed: number;
  tampilan: TampilanFigural;
};
/** Bagian yang boleh dikirim ke peserta: gambar saja, tanpa seed. */
export const tampilanDari = (f: FigurTersimpan | null | undefined): TampilanFigural | null =>
  f?.tampilan ?? null;

export const JUMLAH_MAKS = 6;
export const JUMLAH_TITIK = 8;

/** Sudut terkecil yang memetakan bentuk ke dirinya sendiri (360 = tidak simetris putar). */
const SIMETRI: Record<Bentuk, number> = {
  lingkaran: 1,
  persegi: 90,
  segitiga: 120,
  "belah-ketupat": 180,
  bintang: 72,
  segilima: 72,
  panah: 360,
  siku: 360,
};

/** Bentuk yang arahnya terlihat jelas pada kelipatan 90° (dipakai untuk aturan rotasi). */
export const BENTUK_BERARAH: readonly Bentuk[] = ["segitiga", "panah", "siku"];
/** Bentuk yang tidak diputar (rotasi selalu 0). */
export const BENTUK_DIAM: readonly Bentuk[] = [
  "lingkaran",
  "persegi",
  "belah-ketupat",
  "bintang",
  "segilima",
];

const mod = (a: number, n: number) => ((a % n) + n) % n;
export const normalRotasi = (r: number) => mod(r, 360);

/** Kunci visual: dua keadaan dengan kunci sama tampak identik. */
export function kunciVisual(k: Keadaan): string {
  const r = SIMETRI[k.bentuk] === 1 ? 0 : mod(k.rotasi, SIMETRI[k.bentuk]);
  return `${k.bentuk}|${k.isi}|${r}|${k.jumlah}|${k.titik ?? "-"}`;
}
export const samaVisual = (a: Keadaan, b: Keadaan) => kunciVisual(a) === kunciVisual(b);

// ─── Teks alternatif ─────────────────────────────────────────────────────────
const ARAH = [
  "atas",
  "kanan atas",
  "kanan",
  "kanan bawah",
  "bawah",
  "kiri bawah",
  "kiri",
  "kiri atas",
];
const POSISI_TITIK = [
  "pojok kiri atas",
  "tengah atas",
  "pojok kanan atas",
  "tengah kanan",
  "pojok kanan bawah",
  "tengah bawah",
  "pojok kiri bawah",
  "tengah kiri",
];
// Sudut siku pada rotasi 0 ada di kiri bawah; berputar searah jarum jam.
const SUDUT_SIKU = ["kiri bawah", "kiri atas", "kanan atas", "kanan bawah"];

function arah(k: Keadaan): string {
  const r = normalRotasi(k.rotasi);
  if (k.bentuk === "panah") return `menunjuk ke ${ARAH[Math.round(r / 45) % 8]}`;
  if (k.bentuk === "segitiga") return `lancip ke ${ARAH[Math.round(r / 45) % 8]}`;
  if (k.bentuk === "siku") return `sudut di ${SUDUT_SIKU[Math.round(r / 90) % 4]}`;
  return "";
}

export function namaBentuk(b: Bentuk, jumlah = 1): string {
  const nama = b === "siku" ? "bentuk siku (L)" : b.replace("-", " ");
  return jumlah > 1 ? `${jumlah} ${nama}` : nama;
}

/** Deskripsi satu panel, mis. "3 segitiga terisi, lancip ke kanan; titik di pojok kiri atas". */
export function teksAlternatif(k: Keadaan): string {
  const a = arah(k);
  const dasar = `${namaBentuk(k.bentuk, k.jumlah)} ${k.isi}${a ? `, ${a}` : ""}`;
  return k.titik === null ? dasar : `${dasar}; titik di ${POSISI_TITIK[k.titik]}`;
}
export const namaPosisiTitik = (t: number) => POSISI_TITIK[mod(t, JUMLAH_TITIK)];
