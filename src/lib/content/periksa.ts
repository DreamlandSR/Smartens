/**
 * Logika `/periksa-soal`: AI pemeriksa mengerjakan soal TANPA kunci/bobot/pembahasan,
 * lalu kode (bukan AI) membandingkan jawabannya dengan kunci.
 */
import type { KunciOpsi, SoalKonten } from "./schema";

export type SoalTanpaKunci = {
  id: string;
  subtes: SoalKonten["subtes"];
  tipe: SoalKonten["tipe"];
  pertanyaan: string;
  opsi: { k: KunciOpsi; teks: string }[];
};

/** Hanya yang boleh dilihat pemeriksa: tanpa kunci, bobot, pembahasan, hitung, atau versi sederhana. */
export function tanpaKunci(s: SoalKonten): SoalTanpaKunci {
  return {
    id: s.id,
    subtes: s.subtes,
    tipe: s.tipe,
    pertanyaan: s.pertanyaan,
    opsi: s.opsi.map(({ k, teks }) => ({ k, teks })),
  };
}

/** Jawaban pemeriksa. TKP: `urutanAi` dari sikap terbaik ke terburuk (5 opsi). */
export type JawabanPemeriksa = {
  id: string;
  jawabanAi?: KunciOpsi;
  urutanAi?: KunciOpsi[];
  catatan?: string;
};

export type HasilPeriksa = {
  hasil: "cocok" | "beda" | "ragu";
  jawabanAi?: KunciOpsi;
  catatan?: string;
  tanggal: string;
};

export function nilaiPeriksa(s: SoalKonten, j: JawabanPemeriksa, tanggal: string): HasilPeriksa {
  if (s.tipe === "tkp_berbobot") {
    const u = j.urutanAi ?? [];
    if (u.length !== 5 || new Set(u).size !== 5) {
      return {
        hasil: "ragu",
        catatan: j.catatan ?? "urutan TKP dari pemeriksa tidak lengkap",
        tanggal,
      };
    }
    const bobot = (k: KunciOpsi) => s.opsi.find((o) => o.k === k)?.bobot ?? 0;
    const terbaik = bobot(u[0]);
    const terburuk = bobot(u[4]);
    const ringkas = `pemeriksa: terbaik ${u[0]} (bobot ${terbaik}), terburuk ${u[4]} (bobot ${terburuk})`;
    const catatan = [ringkas, j.catatan].filter(Boolean).join("; ");
    if (terbaik === 5 && terburuk === 1)
      return { hasil: "cocok", jawabanAi: u[0], catatan, tanggal };
    if (terbaik >= 4 && terburuk <= 2) return { hasil: "ragu", jawabanAi: u[0], catatan, tanggal };
    return { hasil: "beda", jawabanAi: u[0], catatan, tanggal };
  }

  if (!j.jawabanAi)
    return { hasil: "ragu", catatan: j.catatan ?? "pemeriksa tidak menjawab", tanggal };
  return {
    hasil: j.jawabanAi === s.kunci ? "cocok" : "beda",
    jawabanAi: j.jawabanAi,
    ...(j.catatan ? { catatan: j.catatan } : {}),
    tanggal,
  };
}
