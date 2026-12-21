import { describe, expect, it } from "vitest";
import { GENERATOR_FIGURAL, buatSoalFigural, type KesulitanFigural } from "@/lib/figural/generator";
import { panelSvg } from "@/lib/figural/geometri";
import { kunciVisual, samaVisual, teksAlternatif, type Keadaan } from "@/lib/figural/model";

const KESULITAN: KesulitanFigural[] = ["mudah", "sedang", "sulit"];
const SEED = Array.from({ length: 150 }, (_, i) => i * 7919 + 13);

describe("generator figural", () => {
  it("deterministik per seed", () => {
    for (const g of GENERATOR_FIGURAL)
      for (const k of KESULITAN)
        expect(buatSoalFigural(g, 42, k)).toEqual(buatSoalFigural(g, 42, k));
    expect(buatSoalFigural("serial", 1, "mudah")).not.toEqual(
      buatSoalFigural("serial", 2, "mudah"),
    );
  });

  for (const g of GENERATOR_FIGURAL)
    for (const k of KESULITAN)
      it(`${g}/${k}: 5 opsi berbeda, kunci menunjuk jawaban, teks alternatif unik`, () => {
        for (const seed of SEED) {
          const s = buatSoalFigural(g, seed, k);
          const { opsi, panel, tata } = s.tampilan;
          expect(opsi).toHaveLength(5);
          expect(new Set(opsi.map(kunciVisual)).size).toBe(5);
          expect(new Set(s.opsiTeks).size).toBe(5);
          expect(s.opsiTeks).toEqual(opsi.map(teksAlternatif));
          for (const o of [...opsi, ...panel.filter((p): p is Keadaan => p !== null)]) {
            expect(o.jumlah).toBeGreaterThanOrEqual(1);
            expect(o.jumlah).toBeLessThanOrEqual(6);
          }
          expect(panel.filter((p) => p === null)).toHaveLength(1);
          expect(panel).toHaveLength(tata === "matriks" ? 9 : tata === "analogi" ? 4 : 5);
          expect(s.pembahasan.langkah.at(-1)).toContain(`Jawaban: ${s.kunci}.`);
        }
      });

  it("serial: jawaban = lanjutan aturan (perubahan 3→4 sama dengan 4→jawaban)", () => {
    for (const k of KESULITAN)
      for (const seed of SEED) {
        const s = buatSoalFigural("serial", seed, k);
        const [p1, p2, , p4] = s.tampilan.panel as Keadaan[];
        const jawab = s.tampilan.opsi["ABCDE".indexOf(s.kunci)];
        const beda = (x: Keadaan, y: Keadaan) => ({
          rot: (((y.rotasi - x.rotasi) % 360) + 360) % 360,
          jumlah: y.jumlah - x.jumlah,
          titik: x.titik === null ? null : (((y.titik! - x.titik) % 8) + 8) % 8,
        });
        // Aturan tidak bergantung urutan: selisih 1→2 sama dengan selisih 4→5
        expect(beda(p4, jawab)).toEqual(beda(p1, p2));
        if (s.aturan.some((a) => a.includes("bergantian"))) expect(jawab.isi).not.toBe(p4.isi);
        else expect(jawab.isi).toBe(p4.isi);
      }
  });

  it("matriks: tiap baris memuat bentuk yang sama himpunannya", () => {
    for (const k of KESULITAN)
      for (const seed of SEED) {
        const s = buatSoalFigural("penalaran-matriks", seed, k);
        const p = [...s.tampilan.panel];
        p[8] = s.tampilan.opsi["ABCDE".indexOf(s.kunci)];
        const baris = [0, 1, 2].map((r) =>
          p
            .slice(r * 3, r * 3 + 3)
            .map((x) => `${x!.bentuk}`)
            .sort()
            .join(),
        );
        if (k !== "mudah") expect(new Set(baris).size).toBe(1);
        const jumlah = [0, 1, 2].map((r) =>
          p
            .slice(r * 3, r * 3 + 3)
            .map((x) => x!.jumlah)
            .sort()
            .join(),
        );
        expect(new Set(jumlah).size).toBe(k === "mudah" ? new Set(jumlah).size : 1);
      }
  });

  it("analogi: gambar 3 berbeda bentuk dari gambar 1 dan jawaban berbeda dari gambar 3", () => {
    for (const k of KESULITAN)
      for (const seed of SEED) {
        const s = buatSoalFigural("analogi", seed, k);
        const [a, , c] = s.tampilan.panel as Keadaan[];
        expect(c.bentuk).not.toBe(a.bentuk);
        expect(samaVisual(s.tampilan.opsi["ABCDE".indexOf(s.kunci)], c)).toBe(false);
      }
  });
});

describe("model & geometri figural", () => {
  const k: Keadaan = { bentuk: "segitiga", isi: "terisi", rotasi: 90, jumlah: 3, titik: 2 };
  it("teks alternatif", () => {
    expect(teksAlternatif(k)).toBe("3 segitiga terisi, lancip ke kanan; titik di pojok kanan atas");
    expect(teksAlternatif({ ...k, bentuk: "siku", rotasi: 180, jumlah: 1, titik: null })).toBe(
      "bentuk siku (L) terisi, sudut di kanan atas",
    );
    expect(
      teksAlternatif({ ...k, bentuk: "belah-ketupat", isi: "kosong", rotasi: 0, titik: null }),
    ).toBe("3 belah ketupat kosong");
  });
  it("kesamaan visual memperhitungkan simetri putar", () => {
    const persegi: Keadaan = {
      bentuk: "persegi",
      isi: "kosong",
      rotasi: 0,
      jumlah: 1,
      titik: null,
    };
    expect(samaVisual(persegi, { ...persegi, rotasi: 90 })).toBe(true);
    expect(samaVisual(persegi, { ...persegi, rotasi: 45 })).toBe(false);
    expect(
      samaVisual({ ...persegi, bentuk: "panah" }, { ...persegi, bentuk: "panah", rotasi: 360 }),
    ).toBe(true);
  });
  it("panel SVG: jumlah elemen, bingkai, dan titik", () => {
    const p = panelSvg(k);
    expect(p.elemen).toHaveLength(3);
    expect(p.bingkai).toBe(true);
    expect(p.titik).toEqual({ cx: 83, cy: 17, r: 5.5 });
    expect(p.elemen[0].transform).toMatch(
      /^translate\([\d.]+ [\d.]+\) rotate\(90\) scale\([\d.]+\)$/,
    );
    expect(panelSvg({ ...k, titik: null }).bingkai).toBe(false);
  });
});

describe("analogi tidak ambigu terhadap pencerminan", () => {
  const cerminH = (k: Keadaan): Keadaan | null =>
    k.bentuk === "siku"
      ? null
      : {
          ...k,
          rotasi: (360 - k.rotasi) % 360,
          titik: k.titik === null ? null : [2, 1, 0, 7, 6, 5, 4, 3][k.titik],
        };
  it("bila gambar 2 = cermin kiri–kanan gambar 1, jawaban = cermin gambar 3", () => {
    for (const kes of KESULITAN)
      for (const seed of SEED) {
        const s = buatSoalFigural("analogi", seed, kes);
        const [a, b, c] = s.tampilan.panel as Keadaan[];
        const ab = cerminH(a);
        if (!ab || !samaVisual(ab, b)) continue;
        const cd = cerminH(c);
        expect(cd && samaVisual(cd, s.tampilan.opsi["ABCDE".indexOf(s.kunci)])).toBe(true);
      }
  });
});
