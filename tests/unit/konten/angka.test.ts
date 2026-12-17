import { describe, expect, it } from "vitest";
import { bacaAngka } from "@/lib/content/angka";

describe("bacaAngka", () => {
  it.each([
    ["95", 95],
    ["1.234", 1234],
    ["1.234.567", 1234567],
    ["12,5", 12.5],
    ["1.250,75", 1250.75],
    ["Rp 15.000", 15000],
    ["Rp15.000,00", 15000],
    ["3/4", 0.75],
    ["48 km/jam", 48],
    ["7,2 hari", 7.2],
    ["9,8 m/s²", 9.8],
    ["25%", 25],
    ["-7", -7],
    ["0.25", 0.25],
    ["12 cm", 12],
  ])("%s → %d", (teks, nilai) => {
    expect(bacaAngka(teks)).toBeCloseTo(nilai);
  });

  it.each(["X > Y", "tidak dapat ditentukan", "", "1/0", "2 dan 3"])("%j bukan angka", (t) => {
    expect(bacaAngka(t)).toBeNull();
  });
});
