import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { BerkasKonten } from "./validasi";

async function jelajahi(dir: string): Promise<string[]> {
  let entri;
  try {
    entri = await readdir(dir, { withFileTypes: true });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  const hasil: string[] = [];
  for (const e of entri) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) hasil.push(...(await jelajahi(p)));
    else if (e.isFile() && e.name.endsWith(".json")) hasil.push(p);
  }
  return hasil.sort();
}

export type BerkasRusak = { path: string; pesan: string };

/** Membaca semua berkas konten di bawah `akar/content`. Path dikembalikan relatif terhadap akar. */
export async function bacaSemuaKonten(akar = process.cwd()): Promise<{
  soal: BerkasKonten[];
  materi: BerkasKonten[];
  jabatan: BerkasKonten[];
  rusak: BerkasRusak[];
}> {
  const content = path.join(akar, "content");
  const rusak: BerkasRusak[] = [];
  const baca = async (files: string[]) => {
    const hasil: BerkasKonten[] = [];
    for (const f of files) {
      const rel = path.relative(akar, f);
      try {
        hasil.push({ path: rel, data: JSON.parse(await readFile(f, "utf8")) });
      } catch (e) {
        rusak.push({ path: rel, pesan: `JSON tidak valid: ${(e as Error).message}` });
      }
    }
    return hasil;
  };

  const skb = await jelajahi(path.join(content, "skb"));
  const soal = await baca([
    ...(await jelajahi(path.join(content, "soal"))),
    ...(await jelajahi(path.join(content, "figural"))),
    ...skb.filter((f) => f.split(path.sep).includes("soal")),
  ]);
  const jabatan = await baca(skb.filter((f) => path.basename(f) === "jabatan.json"));
  const materi = await baca(await jelajahi(path.join(content, "materi")));
  return { soal, materi, jabatan, rusak };
}
