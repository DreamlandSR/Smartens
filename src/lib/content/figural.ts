/**
 * Verifikasi soal figural oleh kode: bangkitkan ulang dari `figur.seed` dan bandingkan
 * gambar, kunci, dan teks alternatif opsi dengan isi berkas. Pembahasan boleh disunting
 * (`/bahas-figural`), tetapi gambar dan kunci tidak.
 */
import { isDeepStrictEqual } from "node:util";
import { buatSoalFigural } from "@/lib/figural/generator";
import type { SoalKonten } from "./schema";

export function periksaFigural(s: SoalKonten): string | null {
  if (!s.figur) return null;
  let g;
  try {
    g = buatSoalFigural(s.figur.generator, s.figur.seed, s.kesulitan);
  } catch (e) {
    return `generator gagal: ${(e as Error).message}`;
  }
  if (!isDeepStrictEqual(g.tampilan, s.figur.tampilan))
    return "gambar tidak sama dengan hasil generator untuk seed ini (jangan sunting figur manual)";
  if (s.kunci !== g.kunci)
    return `kunci ${s.kunci ?? "-"} tidak sama dengan hasil generator ${g.kunci}`;
  const beda = s.opsi.findIndex((o, i) => o.teks !== g.opsiTeks[i]);
  if (beda >= 0)
    return `teks opsi ${s.opsi[beda].k} harus "${g.opsiTeks[beda]}" (teks alternatif gambar)`;
  return null;
}
