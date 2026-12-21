import { describe, expect, it } from "vitest";
import type { KisiKisi } from "@/lib/content/schema";
import { validasiKonten } from "@/lib/content/validasi";
import { buatSoalFigural, type GeneratorFigural } from "@/lib/figural/generator";
import { batch, kisiKisiUji } from "../../bantuan/pabrik-soal";

const kisi: KisiKisi = {
  ...kisiKisiUji,
  topik: [
    ...kisiKisiUji.topik,
    ...(["serial", "analogi"] as const).map((slug) => ({
      subtes: "TIU" as const,
      kelompok: "figural" as const,
      slug,
      nama: slug,
      acuan: "x",
      tujuan: "x",
    })),
  ],
};

function soalFigural(id: string, seed: number, g: GeneratorFigural = "serial") {
  const s = buatSoalFigural(g, seed, "sedang");
  return {
    id,
    subtes: "TIU",
    topik: g,
    kesulitan: "sedang",
    tipe: "figural",
    pertanyaan: s.pertanyaan,
    figur: { generator: g, versi: 1, seed, tampilan: s.tampilan },
    opsi: s.opsiTeks.map((teks, i) => ({ k: "ABCDE"[i], teks })),
    kunci: s.kunci,
    pembahasan: s.pembahasan,
    versiSederhana: s.versiSederhana,
  };
}

const jalankan = (soal: unknown[]) =>
  validasiKonten({
    kisiKisi: kisi,
    soal: [{ path: "content/figural/x.json", data: batch(soal as never[]) }],
    materi: [],
    jabatan: [],
  });
const aturan = (lap: ReturnType<typeof jalankan>, tingkat: "galat" | "bendera") =>
  lap.temuan.filter((t) => t.tingkat === tingkat).map((t) => `${t.id ?? "-"}:${t.aturan}`);

describe("validasi soal figural", () => {
  it("soal hasil generator lolos tanpa bendera belum-diperiksa; teks seragam tidak dianggap mirip", () => {
    const lap = jalankan([
      soalFigural("f1", 1),
      soalFigural("f2", 2),
      soalFigural("f3", 3, "analogi"),
    ]);
    expect(aturan(lap, "galat")).toEqual([]);
    expect(aturan(lap, "bendera")).toEqual([]);
    expect(lap.soal).toHaveLength(3);
  });

  it("kunci, gambar, atau teks opsi yang disunting ditolak", () => {
    const asli = soalFigural("f1", 1);
    const kunciLain = "ABCDE".split("").find((k) => k !== asli.kunci)!;
    const gambar = structuredClone(asli);
    gambar.figur.tampilan.panel[0]!.jumlah = gambar.figur.tampilan.panel[0]!.jumlah === 1 ? 2 : 1;
    const teks = structuredClone(asli);
    teks.opsi[0].teks = "gambar apa saja";
    const lap = jalankan([
      { ...asli, id: "k", kunci: kunciLain },
      { ...gambar, id: "g" },
      { ...teks, id: "t" },
    ]);
    expect(aturan(lap, "galat")).toEqual(["k:figural", "g:figural", "t:figural"]);
    expect(lap.soal).toHaveLength(0);
  });

  it("gambar ganda ditolak", () => {
    const lap = jalankan([soalFigural("a", 5), soalFigural("b", 5)]);
    expect(aturan(lap, "galat")).toEqual(["b:figural-ganda"]);
    expect(lap.soal.map((x) => x.soal.id)).toEqual(["a"]);
  });

  it("generator harus sama dengan topik", () => {
    const lap = jalankan([{ ...soalFigural("c", 6), topik: "analogi" }]);
    expect(lap.temuan[0]).toMatchObject({ aturan: "skema" });
    expect(lap.temuan[0].pesan).toMatch(/generator serial tidak cocok dengan topik analogi/);
  });
});
