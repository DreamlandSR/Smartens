/**
 * Mencetak soal TANPA kunci/bobot/pembahasan untuk pemeriksa (`/periksa-soal`).
 * Pakai: `pnpm -s content:tanpa-kunci <berkas|folder>... [--semua]`
 * Bawaan hanya soal yang belum punya `periksa`; `--semua` untuk semua soal.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { batchSoalSchema } from "../src/lib/content/schema";
import { tanpaKunci } from "../src/lib/content/periksa";

async function kumpulkan(p: string): Promise<string[]> {
  if ((await stat(p)).isFile()) return [p];
  const hasil: string[] = [];
  for (const e of await readdir(p, { withFileTypes: true })) {
    const q = path.join(p, e.name);
    if (e.isDirectory()) hasil.push(...(await kumpulkan(q)));
    // jabatan.json di content/skb/<jabatan>/ bukan berkas soal.
    else if (e.name.endsWith(".json") && e.name !== "jabatan.json") hasil.push(q);
  }
  return hasil.sort();
}

async function main() {
  const args = process.argv.slice(2);
  const semua = args.includes("--semua");
  const target = args.filter((a) => !a.startsWith("--"));
  if (!target.length) throw new Error("Sebutkan berkas atau folder soal.");
  const keluaran = [];
  for (const t of target) {
    for (const f of await kumpulkan(t)) {
      const batch = batchSoalSchema.parse(JSON.parse(await readFile(f, "utf8")));
      // Soal figural tidak diperiksa AI: kuncinya dihitung generator dan diverifikasi validator.
      for (const s of batch.soal)
        if (s.tipe !== "figural" && (semua || !s.periksa)) keluaran.push(tanpaKunci(s));
    }
  }
  console.log(JSON.stringify(keluaran, null, 2));
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
