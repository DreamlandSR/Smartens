import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E } from "./data-uji";

let ip = 0;

async function axe(page: Page) {
  const h = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(h.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

async function masukAdmin(page: Page) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.0.5.${++ip}` });
  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(E2E.admin.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.admin.sandi);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

test("belajar: daftar topik → materi → versi sederhana → latihan topik", async ({ page }) => {
  await masukAdmin(page);
  await page.getByRole("link", { name: "Baca materi" }).click();
  await expect(page).toHaveURL(/\/belajar$/);
  await axe(page);
  await expect(page.getByText("Materi belum tersedia").first()).toBeVisible();

  await page.getByRole("link", { name: /Deret angka/ }).click();
  await expect(page).toHaveURL(/\/belajar\/TIU\/deret-angka$/);
  await expect(page.getByRole("heading", { level: 1, name: /Deret angka/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "Cara mengerjakan soal" }),
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Tabel ringkasan 1" })).toBeVisible();
  await expect(page.locator("main strong", { hasText: "pola hubungan antarangka" })).toBeVisible();
  // Markdown tidak tampil mentah
  await expect(page.getByText("## Konsep inti")).toHaveCount(0);
  await axe(page);

  const sederhana = page.getByText("Tampilkan versi lebih sederhana");
  await expect(page.getByText(/seperti anak tangga/)).toBeHidden();
  await sederhana.click();
  await expect(page.getByText(/seperti anak tangga/)).toBeVisible();
  await axe(page);

  await page.getByRole("link", { name: "Latihan soal topik ini" }).click();
  await expect(page).toHaveURL(/\/latihan\/TIU\/deret-angka$/);
});

test("belajar: topik tidak dikenal → 404; admin melihat daftar materi", async ({ page }) => {
  await masukAdmin(page);
  const r = await page.goto("/belajar/TIU/tidak-ada");
  expect(r?.status()).toBe(404);
  await page.goto("/admin/materi");
  await expect(page.getByRole("heading", { name: "Materi belajar" })).toBeVisible();
  await expect(page.getByRole("link", { name: /TIU · Deret angka/ })).toBeVisible();
  await axe(page);
});

test("belajar: materi dan versi sederhana lolos axe di tema gelap", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([{ name: "smartens-tema", value: "gelap", url: baseURL! }]);
  await masukAdmin(page);
  await page.goto("/belajar/TIU/deret-angka");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "gelap");
  await page.getByText("Tampilkan versi lebih sederhana").click();
  await axe(page);
});
