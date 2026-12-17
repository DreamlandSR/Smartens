import { describe, expect, it } from "vitest";
import { formatAngka } from "@/lib/format";

describe("formatAngka", () => {
  it("memakai titik sebagai pemisah ribuan", () => {
    expect(formatAngka(1234)).toBe("1.234");
  });

  it("tidak mengubah angka kecil", () => {
    expect(formatAngka(550)).toBe("550");
  });
});
