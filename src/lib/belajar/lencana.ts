/**
 * Lencana pencapaian (fungsi murni). Definisi ada di kode; yang disimpan di DB hanya kode dan
 * waktu diraih. Lencana yang sudah diraih tidak dicabut walau syaratnya tidak lagi terpenuhi
 * (mis. streak putus).
 */
export type StatistikLencana = {
  soalDijawab: number;
  simulasiSelesai: number;
  lolosAmbangUmum: boolean;
  streakTerpanjang: number;
  topikDicoba: number;
  topikTersedia: number;
  kartuKotak5: number;
};

type DefinisiLencana = {
  kode: string;
  nama: string;
  syarat: string;
  /** Progres menuju syarat (nilai, target) untuk lencana yang belum diraih. */
  progres: (s: StatistikLencana) => { nilai: number; target: number };
};

const ambang = (nilai: number, target: number) => ({ nilai: Math.min(nilai, target), target });

export const DAFTAR_LENCANA: DefinisiLencana[] = [
  {
    kode: "langkah-pertama",
    nama: "Langkah pertama",
    syarat: "Jawab 1 soal",
    progres: (s) => ambang(s.soalDijawab, 1),
  },
  {
    kode: "soal-100",
    nama: "Seratus soal",
    syarat: "Jawab 100 soal (latihan + simulasi)",
    progres: (s) => ambang(s.soalDijawab, 100),
  },
  {
    kode: "soal-500",
    nama: "Lima ratus soal",
    syarat: "Jawab 500 soal (latihan + simulasi)",
    progres: (s) => ambang(s.soalDijawab, 500),
  },
  {
    kode: "simulasi-pertama",
    nama: "Simulasi pertama",
    syarat: "Selesaikan 1 simulasi SKD",
    progres: (s) => ambang(s.simulasiSelesai, 1),
  },
  {
    kode: "simulasi-5",
    nama: "Pejuang simulasi",
    syarat: "Selesaikan 5 simulasi SKD",
    progres: (s) => ambang(s.simulasiSelesai, 5),
  },
  {
    kode: "lolos-ambang-umum",
    nama: "Lolos ambang batas",
    syarat: "Memenuhi ambang batas kebutuhan umum di satu simulasi",
    progres: (s) => ambang(s.lolosAmbangUmum ? 1 : 0, 1),
  },
  {
    kode: "streak-7",
    nama: "Seminggu penuh",
    syarat: "Belajar 7 hari berturut-turut",
    progres: (s) => ambang(s.streakTerpanjang, 7),
  },
  {
    kode: "streak-30",
    nama: "Sebulan konsisten",
    syarat: "Belajar 30 hari berturut-turut",
    progres: (s) => ambang(s.streakTerpanjang, 30),
  },
  {
    kode: "semua-topik",
    nama: "Penjelajah topik",
    syarat: "Coba semua topik SKD yang sudah punya soal",
    progres: (s) => ambang(s.topikDicoba, Math.max(s.topikTersedia, 1)),
  },
  {
    kode: "kartu-mantap",
    nama: "Ingatan mantap",
    syarat: "Bawa 10 kartu hafalan ke kotak 5",
    progres: (s) => ambang(s.kartuKotak5, 10),
  },
];

/** Kode lencana yang syaratnya terpenuhi menurut statistik. */
export function lencanaTerpenuhi(s: StatistikLencana): string[] {
  return DAFTAR_LENCANA.filter((l) => {
    const p = l.progres(s);
    return p.nilai >= p.target;
  }).map((l) => l.kode);
}
