import { describe, expect, it } from "vitest";
import { pesanGalat } from "@/lib/pesan-galat";

describe("pesanGalat", () => {
  it("menyertakan sebab koneksi dan saran, tanpa parameter query", () => {
    const sebab = Object.assign(new Error(""), { code: "ECONNREFUSED" });
    const e = new Error('Failed query: select "id" from "user"\nparams: admin,1', { cause: sebab });
    const p = pesanGalat(e);
    expect(p).toContain("Failed query");
    expect(p).toContain("ECONNREFUSED");
    expect(p).toContain("pnpm db:lokal");
    expect(p).not.toContain("params");
  });
  it("galat biasa tetap apa adanya", () => {
    expect(pesanGalat(new Error("x"))).toBe("x");
    expect(pesanGalat("y")).toBe("y");
  });
});
