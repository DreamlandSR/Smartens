import { imporKonten } from "@/db/impor-konten";
import type { Db } from "@/db/types";
import { bacaSemuaKonten } from "@/lib/content/baca-berkas";
import { muatKontenDasar } from "@/lib/content/muat";
import { validasiKonten } from "@/lib/content/validasi";

/** Mengimpor isi `content/` yang sebenarnya (batch percobaan) ke DB uji. */
export async function imporKontenNyata(db: Db) {
  const { kisiKisi, seleksi } = await muatKontenDasar();
  const berkas = await bacaSemuaKonten();
  const laporan = validasiKonten({ kisiKisi, ...berkas });
  return imporKonten(db, {
    kisiKisi,
    seleksi,
    laporan,
    berkas: [...berkas.soal, ...berkas.materi, ...berkas.jabatan].map((b) => b.path),
  });
}
