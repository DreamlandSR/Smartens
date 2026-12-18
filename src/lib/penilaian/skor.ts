/**
 * Penilaian sesuai Kepmen PANRB 674/2026 (fungsi murni). Bobot dan ambang batas SELALU berasal
 * dari snapshot pengaturan (tabel `pengaturan`), tidak ditulis di sini.
 */
import type { OpsiSoal } from "@/db/schema";
import type { PengaturanSkb, PengaturanSkd } from "@/lib/content/schema";

export type HurufOpsi = OpsiSoal["k"];
export type SubtesSkd = "TWK" | "TIU" | "TKP";
type BobotBenarSalah = { benar: number; salah: number; kosong: number };
type BobotTkp = { kosong: number };

export type SoalDinilai = {
  tipe: "pilihan_tunggal" | "tkp_berbobot" | "figural";
  kunci: string | null;
  opsi: OpsiSoal[];
};

const BAWAAN: BobotBenarSalah = { benar: 5, salah: 0, kosong: 0 };

/** Skor satu jawaban: pilihan tunggal/figural memakai benar/salah/kosong, TKP memakai bobot opsi. */
export function skorJawaban(
  soal: SoalDinilai,
  pilihan: HurufOpsi | null,
  bobot: { benarSalah?: BobotBenarSalah; tkp?: BobotTkp } = {},
): number {
  const bs = bobot.benarSalah ?? BAWAAN;
  if (soal.tipe === "tkp_berbobot") {
    if (!pilihan) return bobot.tkp?.kosong ?? 0;
    return soal.opsi.find((o) => o.k === pilihan)?.bobot ?? 0;
  }
  if (!pilihan) return bs.kosong;
  return pilihan === soal.kunci ? bs.benar : bs.salah;
}

export type RekapSubtes = {
  skor: number;
  maks: number;
  jumlah: number;
  dijawab: number;
  kosong: number;
  /** Pilihan tunggal: jumlah benar. TKP: jumlah jawaban berbobot maksimum. */
  benar: number;
};

export type JawabanDinilai = SoalDinilai & { pilihan: HurufOpsi | null };

function rekap(
  daftar: (JawabanDinilai & { skor: number })[],
  maks: number,
  skorPenuh: number,
): RekapSubtes {
  return {
    skor: daftar.reduce((n, j) => n + j.skor, 0),
    maks,
    jumlah: daftar.length,
    dijawab: daftar.filter((j) => j.pilihan).length,
    kosong: daftar.filter((j) => !j.pilihan).length,
    benar: daftar.filter((j) => j.pilihan && j.skor === skorPenuh).length,
  };
}

export type HasilSkd = { perSubtes: Record<SubtesSkd, RekapSubtes>; total: number; maks: number };

/** Nilai SKD per subtes dan total. Nilai maksimum diambil dari snapshot (bukan jumlah soal). */
export function nilaiSkd(
  jawaban: (JawabanDinilai & { subtes: SubtesSkd })[],
  skd: PengaturanSkd,
): HasilSkd {
  const per = {} as Record<SubtesSkd, RekapSubtes>;
  for (const s of ["TWK", "TIU", "TKP"] as const) {
    const bobot = s === "TKP" ? { tkp: skd.bobot.TKP } : { benarSalah: skd.bobot[s] };
    const daftar = jawaban
      .filter((j) => j.subtes === s)
      .map((j) => ({ ...j, skor: skorJawaban(j, j.pilihan, bobot) }));
    per[s] = rekap(
      daftar,
      skd.nilaiMaksimum[s],
      s === "TKP" ? skd.bobot.TKP.max : skd.bobot[s].benar,
    );
  }
  return {
    perSubtes: per,
    total: per.TWK.skor + per.TIU.skor + per.TKP.skor,
    maks: skd.nilaiMaksimum.total,
  };
}

/** Nilai SKB: semua soal pilihan tunggal; maksimum = jumlah soal × bobot benar. */
export function nilaiSkb(jawaban: JawabanDinilai[], skb: PengaturanSkb): RekapSubtes {
  const daftar = jawaban.map((j) => ({
    ...j,
    skor: skorJawaban(j, j.pilihan, { benarSalah: skb.bobot }),
  }));
  return rekap(daftar, jawaban.length * skb.bobot.benar, skb.bobot.benar);
}

export type SyaratAmbang = {
  kunci: SubtesSkd | "total";
  minimum: number;
  nilai: number;
  terpenuhi: boolean;
};
export type HasilSkema = {
  kode: string;
  nama: string;
  acuan: string;
  memenuhi: boolean;
  syarat: SyaratAmbang[];
};

/** Evaluasi setiap skema ambang batas di snapshot. Syarat terpenuhi bila nilai ≥ minimum. */
export function evaluasiAmbangBatas(
  skor: Record<SubtesSkd | "total", number>,
  skema: PengaturanSkd["skemaAmbangBatas"],
): HasilSkema[] {
  const URUT = ["TWK", "TIU", "TKP", "total"] as const;
  return skema.map((s) => {
    const syarat = URUT.filter((k) => s.minimum[k] !== undefined).map((k) => ({
      kunci: k,
      minimum: s.minimum[k]!,
      nilai: skor[k],
      terpenuhi: skor[k] >= s.minimum[k]!,
    }));
    return {
      kode: s.kode,
      nama: s.nama,
      acuan: s.acuan,
      memenuhi: syarat.every((x) => x.terpenuhi),
      syarat,
    };
  });
}
