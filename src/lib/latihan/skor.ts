import type { OpsiSoal } from "@/db/schema";

export type HurufOpsi = OpsiSoal["k"];

/**
 * Skor satu jawaban (Kepmen 674/2026 §4.1): TWK/TIU/SKB benar 5, salah/kosong 0;
 * TKP memakai bobot opsi 1–5, kosong 0.
 */
export function skorJawaban(
  soal: {
    tipe: "pilihan_tunggal" | "tkp_berbobot" | "figural";
    kunci: string | null;
    opsi: OpsiSoal[];
  },
  pilihan: HurufOpsi | null,
): number {
  if (!pilihan) return 0;
  if (soal.tipe === "tkp_berbobot") return soal.opsi.find((o) => o.k === pilihan)?.bobot ?? 0;
  return pilihan === soal.kunci ? 5 : 0;
}
