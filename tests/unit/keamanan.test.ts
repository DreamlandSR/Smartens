import { describe, expect, it } from "vitest";
import { ruteTerlindung, tujuanAman } from "@/lib/auth/konstanta";
import { buatCsp } from "@/lib/keamanan/csp";

describe("tujuanAman (cegah open redirect)", () => {
  it.each([
    ["/latihan/twk", "/latihan/twk"],
    ["https://jahat.test", "/beranda"],
    ["//jahat.test", "/beranda"],
    ["/\\jahat.test", "/beranda"],
    ["/api/auth/sign-out", "/beranda"],
    [undefined, "/beranda"],
    [["/a"], "/beranda"],
  ])("%s → %s", (ke, hasil) => expect(tujuanAman(ke)).toBe(hasil));
});

describe("ruteTerlindung", () => {
  it("mengenali rute dan subrute, bukan awalan palsu", () => {
    expect(ruteTerlindung("/admin")).toBe(true);
    expect(ruteTerlindung("/admin/soal/1")).toBe(true);
    expect(ruteTerlindung("/administrasi")).toBe(false);
    expect(ruteTerlindung("/masuk")).toBe(false);
    expect(ruteTerlindung("/")).toBe(false);
  });
});

describe("buatCsp", () => {
  it("produksi: nonce, tanpa unsafe-inline/eval, frame-ancestors none", () => {
    const c = buatCsp("abc", false);
    expect(c).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(c).toContain("style-src 'self' 'nonce-abc'");
    expect(c).toContain("frame-ancestors 'none'");
    expect(c).not.toMatch(/unsafe-(inline|eval)/);
  });
  it("dev: izinkan unsafe-eval untuk React dev tools", () => {
    expect(buatCsp("abc", true)).toContain("'unsafe-eval'");
  });
});

describe("asalSama (pertahanan CSRF API)", () => {
  it("hanya origin yang sama", async () => {
    const { asalSama } = await import("@/lib/keamanan/asal");
    const url = "https://smartens.example/api/simulasi";
    expect(asalSama("https://smartens.example", url)).toBe(true);
    expect(asalSama("https://jahat.example", url)).toBe(false);
    expect(asalSama("https://smartens.example.jahat.example", url)).toBe(false);
    expect(asalSama(null, url)).toBe(false);
    expect(asalSama("null", url)).toBe(false);
    expect(asalSama("bukan url", url)).toBe(false);
  });
});
