import { describe, expect, it } from "vitest";
import { langkahRapi, pathGaris, skala, tickNilai } from "@/lib/tampilan/grafik";

describe("tick", () => {
  it("langkah rapi untuk nilai maksimum TWK/TIU/TKP", () => {
    expect(langkahRapi(150)).toBe(50);
    expect(langkahRapi(175)).toBe(50);
    expect(langkahRapi(225)).toBe(100);
    expect(langkahRapi(10)).toBe(2.5);
    expect(langkahRapi(0)).toBe(1);
  });
  it("tick dari 0 sampai ≤ maks", () => {
    expect(tickNilai(150)).toEqual([0, 50, 100, 150]);
    expect(tickNilai(175)).toEqual([0, 50, 100, 150]);
    expect(tickNilai(225)).toEqual([0, 100, 200]);
    expect(tickNilai(10)).toEqual([0, 2.5, 5, 7.5, 10]);
  });
});

describe("skala", () => {
  const b = { lebar: 300, tinggi: 200, kiri: 40, kanan: 20, atas: 10, bawah: 30 };
  it("y: 0 di dasar, maks di atas, dibatasi", () => {
    const s = skala(b, 3, 150);
    expect(s.y(0)).toBe(170);
    expect(s.y(150)).toBe(10);
    expect(s.y(75)).toBe(90);
    expect(s.y(-10)).toBe(170);
    expect(s.y(999)).toBe(10);
  });
  it("x: titik tersebar rata; satu titik di tengah", () => {
    const s = skala(b, 3, 150);
    expect([0, 1, 2].map(s.x)).toEqual([40, 160, 280]);
    expect(skala(b, 1, 150).x(0)).toBe(160);
  });
  it("path garis", () => {
    expect(
      pathGaris([
        { x: 1, y: 2 },
        { x: 3.25, y: 4 },
      ]),
    ).toBe("M1.0 2.0 L3.3 4.0");
    expect(pathGaris([])).toBe("");
  });
});
