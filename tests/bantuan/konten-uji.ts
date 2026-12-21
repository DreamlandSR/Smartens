import { bacaSemuaKonten } from "@/lib/content/baca-berkas";

/**
 * Tes memakai batch percobaan yang tetap (30 soal, 2026-12-17), bukan seluruh `content/`,
 * agar penambahan soal baru tidak mengubah angka yang diharapkan tes.
 */
export const TANGGAL_BATCH_UJI = "20261217";
/** Batch figural tetap (90 soal: serial, analogi, penalaran matriks; 2026-12-21). */
export const TANGGAL_FIGURAL_UJI = "20261221";

export async function bacaKontenUji(opsi: { figural?: boolean } = {}) {
  const berkas = await bacaSemuaKonten();
  return {
    ...berkas,
    soal: berkas.soal.filter(
      (b) =>
        b.path.includes(`-${TANGGAL_BATCH_UJI}-`) ||
        (opsi.figural &&
          b.path.split(/[\\/]/).includes("figural") &&
          b.path.includes(`-${TANGGAL_FIGURAL_UJI}-`)),
    ),
  };
}
