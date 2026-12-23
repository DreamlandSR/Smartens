import { bacaSemuaKonten } from "@/lib/content/baca-berkas";

/**
 * Tes memakai batch percobaan yang tetap (30 soal, 2026-12-17), bukan seluruh `content/`,
 * agar penambahan soal baru tidak mengubah angka yang diharapkan tes.
 */
export const TANGGAL_BATCH_UJI = "20261217";
/** Batch figural tetap (90 soal: serial, analogi, penalaran matriks; 2026-12-21). */
export const TANGGAL_FIGURAL_UJI = "20261221";
/** Jabatan SKB + batch contoh tetap (3 jabatan × 10 soal; 2026-12-23, batch "a" saja). */
export const TANGGAL_SKB_UJI = "20261223";
const BATCH_SKB_UJI = `-${TANGGAL_SKB_UJI}-a.json`;

export async function bacaKontenUji(opsi: { figural?: boolean; skb?: boolean } = {}) {
  const berkas = await bacaSemuaKonten();
  const bagian = (p: string) => p.split(/[\\/]/);
  return {
    ...berkas,
    soal: berkas.soal.filter(
      (b) =>
        b.path.includes(`-${TANGGAL_BATCH_UJI}-`) ||
        (opsi.figural &&
          bagian(b.path).includes("figural") &&
          b.path.includes(`-${TANGGAL_FIGURAL_UJI}-`)) ||
        (opsi.skb && bagian(b.path).includes("skb") && b.path.endsWith(BATCH_SKB_UJI)),
    ),
    jabatan: opsi.skb ? berkas.jabatan : [],
  };
}
