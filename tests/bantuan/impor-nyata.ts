import { imporKonten } from "@/db/impor-konten";
import type { Db } from "@/db/types";
import { muatKontenDasar } from "@/lib/content/muat";
import { validasiKonten } from "@/lib/content/validasi";
import { bacaKontenUji } from "./konten-uji";

/** Mengimpor isi `content/` yang sebenarnya (hanya batch percobaan tetap, lihat konten-uji.ts) ke DB uji. */
export async function imporKontenNyata(db: Db, opsi: { figural?: boolean; skb?: boolean } = {}) {
  const { kisiKisi, seleksi } = await muatKontenDasar();
  const berkas = await bacaKontenUji(opsi);
  const laporan = validasiKonten({ kisiKisi, ...berkas });
  return imporKonten(db, {
    kisiKisi,
    seleksi,
    laporan,
    berkas: [...berkas.soal, ...berkas.materi, ...berkas.jabatan].map((b) => b.path),
  });
}
