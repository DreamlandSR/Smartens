import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("404 berbahasa Indonesia dan aksesibel", async ({ page }) => {
  const r = await page.goto("/tidak-ada-halaman-ini");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Halaman tidak ditemukan");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  const h = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
  expect(h.violations.map((v) => v.id)).toEqual([]);
});

test("robots.txt hanya membuka halaman publik; sitemap tersedia", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /");
  expect(robots).toContain("Allow: /tentang");
  expect(robots).toContain("Allow: /privasi");
  expect(robots).toMatch(/Sitemap: .*\/sitemap\.xml/);
  const peta = await (await request.get("/sitemap.xml")).text();
  expect(peta).toContain("/privasi</loc>");
  expect(peta).not.toContain("/admin");
});

test("header keamanan terpasang", async ({ request }) => {
  const r = await request.get("/");
  const h = r.headers();
  expect(h["content-security-policy"]).toMatch(/default-src 'self'/);
  expect(h["content-security-policy"]).toMatch(/frame-ancestors 'none'/);
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
});
