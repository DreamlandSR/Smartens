/**
 * Pengulangan berjarak sistem Leitner (fungsi murni).
 *
 * - Kotak 1–5 dengan jeda 1/2/4/8/16 hari.
 * - "Sudah hafal": naik satu kotak (kartu baru masuk kotak 1, kotak 5 tetap 5), lalu jatuh tempo
 *   pada awal hari (00.00 waktu lokal pengguna) setelah jeda kotak barunya.
 * - "Ulangi": kembali ke kotak 1 dan langsung jatuh tempo lagi (muncul lagi di sesi yang sama).
 */
import { tanggalLokal } from "@/lib/latihan/tanggal";

export const JEDA_HARI = [1, 2, 4, 8, 16] as const;
export const KOTAK_MAKS = JEDA_HARI.length;
export type HasilUlas = "hafal" | "ulangi";

/** Kotak baru; `lama` null = kartu belum pernah diulas. */
export function kotakBerikutnya(lama: number | null, hasil: HasilUlas): number {
  if (hasil === "ulangi") return 1;
  return Math.min((lama ?? 0) + 1, KOTAK_MAKS);
}

/** Menambah `n` hari pada tanggal kalender YYYY-MM-DD. */
export function tambahHari(tanggal: string, n: number): string {
  const [y, m, d] = tanggal.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Saat 00.00 tanggal kalender `tanggal` di zona `zona` (zona tidak dikenal → Asia/Jakarta). */
export function awalHariLokal(tanggal: string, zona: string): Date {
  const [y, m, d] = tanggal.split("-").map(Number);
  const tebakan = Date.UTC(y, m - 1, d);
  const bagian = (tz: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(new Date(tebakan));
  let p;
  try {
    p = bagian(zona);
  } catch {
    p = bagian("Asia/Jakarta");
  }
  const n = (t: string) => Number(p.find((x) => x.type === t)!.value);
  const lokalSebagaiUtc = Date.UTC(
    n("year"),
    n("month") - 1,
    n("day"),
    n("hour"),
    n("minute"),
    n("second"),
  );
  return new Date(tebakan - (lokalSebagaiUtc - tebakan));
}

export function jadwalUlas(
  lama: number | null,
  hasil: HasilUlas,
  sekarang: Date,
  zona: string,
): { kotak: number; jatuhTempo: Date } {
  const kotak = kotakBerikutnya(lama, hasil);
  if (hasil === "ulangi") return { kotak, jatuhTempo: sekarang };
  const hari = tambahHari(tanggalLokal(sekarang, zona), JEDA_HARI[kotak - 1]);
  return { kotak, jatuhTempo: awalHariLokal(hari, zona) };
}
