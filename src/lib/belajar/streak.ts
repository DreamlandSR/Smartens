/**
 * Streak harian (fungsi murni). Tanggal aktivitas adalah tanggal kalender lokal pengguna
 * (YYYY-MM-DD) saat kegiatan terjadi; "hari ini" dihitung dengan zona waktu pengguna sekarang.
 * Streak saat ini belum putus selama hari ini atau kemarin aktif (hari ini masih bisa diisi).
 */
import { tanggalLokal } from "@/lib/latihan/tanggal";
import { tambahHari } from "./leitner";

export type Streak = { saatIni: number; terpanjang: number; aktifHariIni: boolean };

export function hitungStreak(tanggalAktif: Iterable<string>, hariIni: string): Streak {
  const aktif = new Set([...tanggalAktif].filter((t) => t <= hariIni));
  const urut = [...aktif].sort();

  let terpanjang = 0;
  let jalan = 0;
  let sebelum: string | null = null;
  for (const t of urut) {
    jalan = sebelum !== null && tambahHari(sebelum, 1) === t ? jalan + 1 : 1;
    terpanjang = Math.max(terpanjang, jalan);
    sebelum = t;
  }

  const aktifHariIni = aktif.has(hariIni);
  let saatIni = 0;
  let hari = aktifHariIni ? hariIni : tambahHari(hariIni, -1);
  while (aktif.has(hari)) {
    saatIni++;
    hari = tambahHari(hari, -1);
  }
  return { saatIni, terpanjang, aktifHariIni };
}

/** Streak pada waktu `sekarang` menurut zona waktu pengguna. */
export function streakPengguna(tanggalAktif: Iterable<string>, sekarang: Date, zona: string) {
  return hitungStreak(tanggalAktif, tanggalLokal(sekarang, zona));
}
