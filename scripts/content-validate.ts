/**
 * Memvalidasi seluruh `content/`. Pakai: `pnpm content:validate [--bendera]`
 * Keluar dengan kode 1 bila ada galat. `--bendera` juga menampilkan rincian bendera.
 */
import { bacaSemuaKonten } from "../src/lib/content/baca-berkas";
import { muatKontenDasar } from "../src/lib/content/muat";
import { validasiKonten, type Temuan } from "../src/lib/content/validasi";

async function main() {
  const tampilkanBendera = process.argv.includes("--bendera");

  let dasar;
  try {
    dasar = await muatKontenDasar();
  } catch (e) {
    console.error("✗ kisi-kisi/pengaturan tidak valid:\n", e instanceof Error ? e.message : e);
    process.exit(1);
  }

  const berkas = await bacaSemuaKonten();
  const lap = validasiKonten({ kisiKisi: dasar.kisiKisi, ...berkas });
  const temuan: Temuan[] = [
    ...berkas.rusak.map((r) => ({
      tingkat: "galat" as const,
      berkas: r.path,
      aturan: "json",
      pesan: r.pesan,
    })),
    ...lap.temuan,
  ];
  const galat = temuan.filter((t) => t.tingkat === "galat");
  const bendera = temuan.filter((t) => t.tingkat === "bendera");

  const cetak = (t: Temuan) => `  ${t.berkas}${t.id ? ` [${t.id}]` : ""} (${t.aturan}): ${t.pesan}`;

  if (galat.length) {
    console.error(`✗ ${galat.length} galat:`);
    galat.forEach((t) => console.error(cetak(t)));
  }
  if (bendera.length) {
    const perAturan = new Map<string, number>();
    bendera.forEach((t) => perAturan.set(t.aturan, (perAturan.get(t.aturan) ?? 0) + 1));
    console.log(
      `⚑ ${bendera.length} bendera: ${[...perAturan].map(([a, n]) => `${a} ${n}`).join(", ")}`,
    );
    if (tampilkanBendera) bendera.forEach((t) => console.log(cetak(t)));
  }
  console.log(
    `${galat.length ? "✗" : "✓"} ${lap.soal.length} soal valid, ${lap.materi.length} materi, ${lap.jabatan.length} jabatan; kisi-kisi ${dasar.kisiKisi.topik.length} topik.`,
  );
  if (galat.length) process.exit(1);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
