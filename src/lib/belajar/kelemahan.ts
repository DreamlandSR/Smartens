/**
 * Topik terlemah (US-13), fungsi murni. Setiap jawaban dinilai sebagai persentase skor maksimum
 * (benar/salah: 5 → 100 %, 0 → 0 %; TKP: bobot 1–5 → 20–100 %). Topik dengan jawaban kurang
 * dari `minimal` diabaikan agar satu-dua jawaban tidak menyesatkan.
 */
export type JawabanTopik = { topikId: string; skor: number; maks: number };
export type RekapTopik = { topikId: string; jumlah: number; persen: number };

export const MINIMAL_JAWABAN = 5;
export const JENDELA_HARI = 30;
export const JUMLAH_TERLEMAH = 5;

export function topikTerlemah(
  jawaban: JawabanTopik[],
  opsi: { minimal?: number; jumlah?: number } = {},
): RekapTopik[] {
  const minimal = opsi.minimal ?? MINIMAL_JAWABAN;
  const peta = new Map<string, { skor: number; maks: number; jumlah: number }>();
  for (const j of jawaban) {
    if (j.maks <= 0) continue;
    const r = peta.get(j.topikId) ?? { skor: 0, maks: 0, jumlah: 0 };
    r.skor += j.skor;
    r.maks += j.maks;
    r.jumlah += 1;
    peta.set(j.topikId, r);
  }
  return (
    [...peta]
      .filter(([, r]) => r.jumlah >= minimal)
      .map(([topikId, r]) => ({
        topikId,
        jumlah: r.jumlah,
        persen: Math.round((r.skor / r.maks) * 1000) / 10,
      }))
      // Terlemah dulu; seri → yang lebih banyak dijawab (lebih meyakinkan), lalu ID agar stabil.
      .sort(
        (a, b) => a.persen - b.persen || b.jumlah - a.jumlah || a.topikId.localeCompare(b.topikId),
      )
      .slice(0, opsi.jumlah ?? JUMLAH_TERLEMAH)
  );
}
