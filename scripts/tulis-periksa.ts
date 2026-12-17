/**
 * Menulis hasil `/periksa-soal` ke berkas konten. Perbandingan dengan kunci dilakukan KODE.
 * Pakai: `pnpm -s content:tulis-periksa <jawaban.json>`
 * jawaban.json: [{ "id": "...", "jawabanAi": "B", "catatan": "..." }, { "id": "...", "urutanAi": ["A","C","B","D","E"] }]
 */
import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";
import { bacaSemuaKonten } from "../src/lib/content/baca-berkas";
import { nilaiPeriksa } from "../src/lib/content/periksa";
import { batchSoalSchema, kunciOpsi } from "../src/lib/content/schema";

const jawabanSchema = z.array(
  z.object({
    id: z.string(),
    jawabanAi: kunciOpsi.optional(),
    urutanAi: z.array(kunciOpsi).optional(),
    catatan: z.string().optional(),
  }),
);

async function main() {
  const berkasJawaban = process.argv[2];
  if (!berkasJawaban) throw new Error("Sebutkan berkas jawaban pemeriksa (JSON).");
  const jawaban = new Map(
    jawabanSchema.parse(JSON.parse(await readFile(berkasJawaban, "utf8"))).map((j) => [j.id, j]),
  );
  const tanggal = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
  const ringkasan = { cocok: 0, beda: 0, ragu: 0 };
  const terpakai = new Set<string>();

  const { soal: berkasSoal } = await bacaSemuaKonten();
  for (const b of berkasSoal) {
    const mentah = b.data as { soal: Record<string, unknown>[] };
    const batch = batchSoalSchema.safeParse(b.data);
    if (!batch.success) continue;
    let berubah = false;
    batch.data.soal.forEach((s, i) => {
      const j = jawaban.get(s.id);
      if (!j) return;
      const h = nilaiPeriksa(s, j, tanggal);
      mentah.soal[i].periksa = h; // tulis ke data mentah agar urutan/isi lain tidak berubah
      ringkasan[h.hasil]++;
      terpakai.add(s.id);
      berubah = true;
      if (h.hasil !== "cocok")
        console.log(`  ${h.hasil.toUpperCase()} ${s.id}: ${h.catatan ?? ""}`);
    });
    if (berubah) await writeFile(b.path, JSON.stringify(mentah, null, 2) + "\n");
  }

  const hilang = [...jawaban.keys()].filter((id) => !terpakai.has(id));
  if (hilang.length) console.warn(`⚠ ID tidak ditemukan di content/: ${hilang.join(", ")}`);
  console.log(
    `Hasil periksa: ${ringkasan.cocok} cocok, ${ringkasan.beda} beda, ${ringkasan.ragu} ragu.`,
  );
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
