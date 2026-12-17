import { describe, expect, it } from "vitest";
import { GalatEkspresi, hitungEkspresi } from "@/lib/content/ekspresi";

describe("hitungEkspresi", () => {
  it.each([
    ["1 + 2 * 3", 7],
    ["(1 + 2) * 3", 9],
    ["2 ^ 3 ^ 2", 512],
    ["-2 ^ 2", -4],
    ["10 / 4", 2.5],
    ["25% * 80", 20],
    ["(3/4) * 120 + 15", 105],
    ["12 × 3 : 4", 9],
    ["2 ^ -1", 0.5],
  ])("%s = %d", (eks, hasil) => {
    expect(hitungEkspresi(eks)).toBeCloseTo(hasil);
  });

  it("memakai variabel", () => {
    expect(hitungEkspresi("2*x + y - n", { x: 10, y: 3, n: 4 })).toBe(19);
  });

  it.each(["", "2 3", "1 +", "(1 + 2", "z + 1", "1 / 0", "alert(1)", "1;2"])(
    "menolak %j",
    (eks) => {
      expect(() => hitungEkspresi(eks)).toThrow(GalatEkspresi);
    },
  );
});
