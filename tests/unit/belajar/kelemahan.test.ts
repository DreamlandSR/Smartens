import { describe, expect, it } from "vitest";
import { topikTerlemah, type JawabanTopik } from "@/lib/belajar/kelemahan";

const n = (topikId: string, skor: number[], maks = 5): JawabanTopik[] =>
  skor.map((s) => ({ topikId, skor: s, maks }));

describe("topikTerlemah", () => {
  it("persentase skor; topik dengan < 5 jawaban diabaikan", () => {
    const r = topikTerlemah([
      ...n("a", [5, 0, 0, 0, 5]), // 40 %
      ...n("b", [5, 5, 5, 5, 0, 0]), // 66,7 %
      ...n("c", [0, 0, 0, 0]), // 4 jawaban → diabaikan
    ]);
    expect(r).toEqual([
      { topikId: "a", jumlah: 5, persen: 40 },
      { topikId: "b", jumlah: 6, persen: 66.7 },
    ]);
  });

  it("TKP: bobot 1–5 dari maks 5", () => {
    expect(topikTerlemah(n("tkp", [1, 2, 3, 4, 5]))).toEqual([
      { topikId: "tkp", jumlah: 5, persen: 60 },
    ]);
  });

  it("maksimal 5 topik, terlemah dulu; seri → lebih banyak jawaban dulu, lalu ID", () => {
    const data = [
      ...n("f", [0, 0, 0, 0, 0]),
      ...n("e", [5, 5, 5, 5, 5]),
      ...n("d", [0, 0, 5, 5, 5]),
      ...n("c", [0, 0, 0, 5, 5]),
      ...n("b", [0, 0, 0, 0, 5, 0, 0, 0, 0, 5]),
      ...n("a", [0, 0, 0, 0, 5]),
    ];
    expect(topikTerlemah(data).map((t) => t.topikId)).toEqual(["f", "b", "a", "c", "d"]);
  });

  it("opsi minimal/jumlah, data kosong, maks 0 diabaikan", () => {
    expect(topikTerlemah([])).toEqual([]);
    expect(topikTerlemah(n("a", [5, 0]), { minimal: 2 })).toEqual([
      { topikId: "a", jumlah: 2, persen: 50 },
    ]);
    expect(topikTerlemah(n("a", [0, 0, 0, 0, 0], 0))).toEqual([]);
  });
});
