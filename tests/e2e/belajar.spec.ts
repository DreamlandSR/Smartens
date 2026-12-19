import { expect, test } from "@playwright/test";
import { axe, daftarPeserta, masukAdmin } from "./pembantu";

test("belajar: daftar topik → materi → versi sederhana → latihan topik", async ({ page }) => {
  await daftarPeserta(page, "belajar", 7);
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

test("belajar: topik tidak dikenal → 404", async ({ page }) => {
  await daftarPeserta(page, "belajar-404", 7);
  const r = await page.goto("/belajar/TIU/tidak-ada");
  expect(r?.status()).toBe(404);
});

test("admin melihat daftar materi", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali (batas login admin)");
  await masukAdmin(page, 7);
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
  await daftarPeserta(page, "belajar-gelap", 7);
  await page.goto("/belajar/TIU/deret-angka");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "gelap");
  await page.getByText("Tampilkan versi lebih sederhana").click();
  await axe(page);
});
