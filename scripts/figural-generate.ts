/**
 * Membuat batch soal TIU figural dari generator kode (kunci pasti benar).
 * Pakai: `pnpm figural:generate <topik> <jumlah> [--seed N] [--mudah N --sedang N --sulit N]`
 *   topik: serial | analogi | penalaran-matriks
 * Tanpa --mudah/--sedang/--sulit, jumlah dibagi menurut campuran kesulitan di pengaturan.
 * Hasil: content/figural/<topik>/tiu-<topik>-<YYYYMMDD>-<huruf>.json (status awal perlu_ditinjau
 * saat diimpor). Pembahasan otomatis bisa diperhalus dengan `/bahas-figural <berkas>`.
 * Berkas yang sudah ada tidak pernah ditimpa; gambar yang sudah dipakai dilewati.
 */
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { bacaSemuaKonten } from "../src/lib/content/baca-berkas";
import { muatKontenDasar } from "../src/lib/content/muat";
import type { BatchSoal, SoalKonten } from "../src/lib/content/schema";
import {
  GENERATOR_FIGURAL,
  VERSI_GENERATOR,
  buatSoalFigural,
  type GeneratorFigural,
  type KesulitanFigural,
} from "../src/lib/figural/generator";
import { bagiKesulitan } from "../src/lib/simulasi/pilih-soal";

function argumen(nama: string): number | undefined {
  const i = process.argv.indexOf(`--${nama}`);
  return i > 0 ? Number(process.argv[i + 1]) : undefined;
}

async function main() {
  const [topik, jumlahTeks] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const jumlah = Number(jumlahTeks);
  if (!GENERATOR_FIGURAL.includes(topik as GeneratorFigural) || !(jumlah >= 1 && jumlah <= 99)) {
    console.error(`Pakai: pnpm figural:generate <${GENERATOR_FIGURAL.join("|")}> <jumlah 1–99>`);
    process.exit(1);
  }
  const generator = topik as GeneratorFigural;
  const { kisiKisi, seleksi } = await muatKontenDasar();
  const t = kisiKisi.topik.find((x) => x.subtes === "TIU" && x.slug === generator);
  if (!t) throw new Error(`topik TIU/${generator} tidak ada di kisi-kisi`);

  const manual = ["mudah", "sedang", "sulit"].map(argumen);
  const bagian: Record<KesulitanFigural, number> = manual.some((n) => n !== undefined)
    ? { mudah: manual[0] ?? 0, sedang: manual[1] ?? 0, sulit: manual[2] ?? 0 }
    : bagiKesulitan(jumlah, seleksi.simulasi.campuranKesulitan);
  if (bagian.mudah + bagian.sedang + bagian.sulit !== jumlah)
    throw new Error("jumlah --mudah/--sedang/--sulit harus sama dengan <jumlah>");

  // Gambar yang sudah dipakai di berkas lain tidak boleh muncul lagi.
  const { soal: berkas } = await bacaSemuaKonten();
  const terpakai = new Set<string>();
  for (const b of berkas)
    for (const s of (b.data as BatchSoal).soal ?? [])
      if (s.figur) terpakai.add(JSON.stringify(s.figur.tampilan.panel));

  const tanggal = new Date().toISOString().slice(0, 10);
  const folder = path.join("content", "figural", generator);
  let huruf = "a";
  while (
    existsSync(path.join(folder, `tiu-${generator}-${tanggal.replaceAll("-", "")}-${huruf}.json`))
  )
    huruf = String.fromCharCode(huruf.charCodeAt(0) + 1);
  const batch = `tiu-${generator}-${tanggal.replaceAll("-", "")}-${huruf}`;

  let seed = argumen("seed") ?? Math.floor(Math.random() * 2 ** 31);
  const soal: SoalKonten[] = [];
  for (const kesulitan of ["mudah", "sedang", "sulit"] as const) {
    for (let n = 0; n < bagian[kesulitan]; n++) {
      let g;
      do {
        seed = (seed + 1) >>> 0;
        g = buatSoalFigural(generator, seed, kesulitan);
      } while (terpakai.has(JSON.stringify(g.tampilan.panel)));
      terpakai.add(JSON.stringify(g.tampilan.panel));
      soal.push({
        id: `${batch}-${String(soal.length + 1).padStart(2, "0")}`,
        subtes: "TIU",
        topik: generator,
        kesulitan,
        tipe: "figural",
        pertanyaan: g.pertanyaan,
        figur: { generator, versi: VERSI_GENERATOR, seed, tampilan: g.tampilan },
        opsi: g.opsiTeks.map((teks, i) => ({ k: "ABCDE"[i] as "A", teks })),
        kunci: g.kunci,
        pembahasan: g.pembahasan,
        versiSederhana: g.versiSederhana,
      });
    }
  }

  const isi: BatchSoal = {
    batch,
    dibuat: { alat: "figural-generate", model: `generator-figural-v${VERSI_GENERATOR}`, tanggal },
    acuan: `Kepmen PANRB 674/2026, ${t.acuan}`,
    soal,
  };
  await mkdir(folder, { recursive: true });
  const tujuan = path.join(folder, `${batch}.json`);
  await writeFile(tujuan, `${JSON.stringify(isi, null, 2)}\n`, { flag: "wx" });
  console.log(
    `✓ ${soal.length} soal figural → ${tujuan} (mudah ${bagian.mudah}, sedang ${bagian.sedang}, sulit ${bagian.sulit})`,
  );
  console.log("  Lanjut: /bahas-figural (opsional), pnpm content:validate, pnpm content:import");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
