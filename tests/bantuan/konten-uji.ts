import { bacaSemuaKonten } from "@/lib/content/baca-berkas";

/**
 * Tes memakai batch percobaan yang tetap (30 soal, 2026-12-17), bukan seluruh `content/`,
 * agar penambahan soal baru tidak mengubah angka yang diharapkan tes.
 */
export const TANGGAL_BATCH_UJI = "20261217";

export async function bacaKontenUji() {
  const berkas = await bacaSemuaKonten();
  return { ...berkas, soal: berkas.soal.filter((b) => b.path.includes(`-${TANGGAL_BATCH_UJI}-`)) };
}
