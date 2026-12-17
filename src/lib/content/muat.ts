import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  kisiKisiSchema,
  pengaturanSeleksiSchema,
  type KisiKisi,
  type PengaturanSeleksi,
} from "./schema";

export const BERKAS_KISI_KISI = "content/kisi-kisi/kepmen-674-2026.json";
export const BERKAS_SELEKSI = "content/pengaturan/seleksi-2026.json";

async function bacaJson(akar: string, relatif: string): Promise<unknown> {
  return JSON.parse(await readFile(path.join(akar, relatif), "utf8"));
}

/** Membaca dan memvalidasi kisi-kisi + pengaturan seleksi dari folder `content/`. */
export async function muatKontenDasar(
  akar = process.cwd(),
): Promise<{ kisiKisi: KisiKisi; seleksi: PengaturanSeleksi }> {
  const kisiKisi = kisiKisiSchema.parse(await bacaJson(akar, BERKAS_KISI_KISI));
  const seleksi = pengaturanSeleksiSchema.parse(await bacaJson(akar, BERKAS_SELEKSI));
  return { kisiKisi, seleksi };
}
