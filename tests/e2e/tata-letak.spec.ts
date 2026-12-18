import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const HALAMAN = ["/", "/tentang", "/privasi", "/masuk", "/daftar"];

for (const tema of ["terang", "gelap"] as const) {
  for (const path of HALAMAN) {
    test(`axe ${path} (tema ${tema})`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: "smartens-tema", value: tema, url: baseURL! }]);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-tema", tema);
      const hasil = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(hasil.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
}

test("footer: disclaimer, sumber, dan privasi di setiap halaman", async ({ page }) => {
  for (const path of HALAMAN) {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("tidak berafiliasi");
    await expect(footer.getByRole("link", { name: "Kebijakan privasi" })).toHaveAttribute(
      "href",
      "/privasi",
    );
    await expect(footer.getByRole("link", { name: "Sumber acuan" })).toBeVisible();
  }
});

test("tombol tema mengganti dan mengingat pilihan", async ({ page, isMobile }) => {
  await page.goto("/tentang");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "sistem");
  if (isMobile) await page.getByText("Menu", { exact: true }).click();
  await page.getByRole("button", { name: "Gelap" }).filter({ visible: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "gelap");
  await expect(
    page.getByRole("button", { name: "Gelap" }).filter({ visible: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-tema", "gelap");
});

test("tema sistem mengikuti preferensi OS", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const latar = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(latar).toBe("rgb(10, 19, 17)");
});

test("navigasi seluler 360 px tanpa gulir horizontal", async ({ page, isMobile }) => {
  test.skip(!isMobile, "khusus seluler");
  for (const path of HALAMAN) {
    await page.goto(path);
    const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(lebar, path).toBeLessThanOrEqual(360);
  }
  await page.goto("/");
  await page.getByText("Menu", { exact: true }).click();
  const menu = page.getByRole("navigation", { name: "Utama (seluler)" });
  await menu.getByRole("link", { name: "Tentang" }).click();
  await expect(page).toHaveURL(/\/tentang$/);
  await expect(page.getByRole("heading", { level: 1, name: "Tentang Smartens" })).toBeVisible();
});

test("/tentang memuat sumber Kepmen dan komposisi dari berkas konten", async ({ page }) => {
  await page.goto("/tentang");
  await expect(page.locator("#sumber")).toBeVisible();
  await expect(
    page.getByText("Keputusan Menteri PANRB Nomor 674 Tahun 2026").first(),
  ).toBeVisible();
  const tabel = page.getByRole("table");
  await expect(tabel.getByRole("row", { name: /TWK/ })).toContainText("30");
  await expect(tabel.getByRole("row", { name: /TIU/ })).toContainText("175");
});
