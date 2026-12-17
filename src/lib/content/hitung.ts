/**
 * Verifikasi jawaban TIU numerik oleh kode, berdasarkan blok `hitung` di soal.
 */
import { bacaAngka, samaAngka } from "./angka";
import { GalatEkspresi, hitungEkspresi } from "./ekspresi";
import type { Hitung, SoalKonten } from "./schema";

export type HasilHitung = { ok: true; nilai: string } | { ok: false; pesan: string };

function lanjutkanDeret(h: Extract<Hitung, { jenis: "deret" }>): number {
  const aturan = Array.isArray(h.aturan) ? h.aturan : [h.aturan];
  const suku = [...h.suku];
  const hitungSuku = (n: number) => {
    // n = urutan suku (1-based) yang dihitung; aturan dipakai bergiliran mulai suku ke-mulaiDari
    const a = aturan[(n - h.mulaiDari) % aturan.length];
    return hitungEkspresi(a, { x: suku[n - 2], y: suku[n - 3] ?? NaN, n });
  };
  // Aturan harus menghasilkan kembali suku yang diberikan.
  for (let n = h.mulaiDari; n <= suku.length; n++) {
    const v = hitungSuku(n);
    if (!samaAngka(v, suku[n - 1])) {
      throw new GalatEkspresi(
        `aturan tidak cocok pada suku ke-${n}: hitung ${v}, tertulis ${suku[n - 1]}`,
      );
    }
  }
  return hitungSuku(suku.length + 1);
}

function hubungan(x: number, y: number): "X>Y" | "X<Y" | "X=Y" {
  if (samaAngka(x, y)) return "X=Y";
  return x > y ? "X>Y" : "X<Y";
}

/** Memeriksa apakah opsi kunci sesuai hasil hitungan kode. */
export function periksaHitung(s: SoalKonten): HasilHitung | null {
  if (!s.hitung || !s.kunci) return null;
  const opsiKunci = s.opsi.find((o) => o.k === s.kunci);
  if (!opsiKunci) return { ok: false, pesan: "opsi kunci tidak ditemukan" };

  try {
    if (s.hitung.jenis === "perbandingan") {
      const rel = hubungan(hitungEkspresi(s.hitung.x), hitungEkspresi(s.hitung.y));
      const teksKunci = opsiKunci.teks.toUpperCase().replace(/\s+/g, "");
      if (teksKunci !== rel) {
        return {
          ok: false,
          pesan: `hitungan memberi ${rel}, tetapi opsi kunci "${opsiKunci.teks}"`,
        };
      }
      return { ok: true, nilai: rel };
    }

    const nilai =
      s.hitung.jenis === "deret" ? lanjutkanDeret(s.hitung) : hitungEkspresi(s.hitung.ekspresi);
    const cocok = s.opsi.filter((o) => {
      const a = bacaAngka(o.teks);
      return a !== null && samaAngka(a, nilai);
    });
    if (cocok.length === 0) {
      return { ok: false, pesan: `hasil hitungan ${nilai} tidak ada di opsi` };
    }
    if (cocok.length > 1) {
      return { ok: false, pesan: `hasil hitungan ${nilai} muncul di lebih dari satu opsi` };
    }
    if (cocok[0].k !== s.kunci) {
      return {
        ok: false,
        pesan: `hasil hitungan ${nilai} ada di opsi ${cocok[0].k}, bukan kunci ${s.kunci}`,
      };
    }
    return { ok: true, nilai: String(nilai) };
  } catch (e) {
    if (e instanceof GalatEkspresi) return { ok: false, pesan: e.message };
    throw e;
  }
}
