import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("rute terlindung tanpa sesi diarahkan ke /masuk", async ({ page }) => {
  await page.goto("/admin/soal");
  await expect(page).toHaveURL(/\/masuk\?ke=%2Fadmin%2Fsoal$/);
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/masuk$/);
});

test("halaman berisi CSP bernonce dan header keamanan", async ({ page }) => {
  const res = await page.goto("/masuk");
  const h = res!.headers();
  expect(h["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("tidak ada pelanggaran CSP di konsol", async ({ page }) => {
  const pelanggaran: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to/.test(m.text())) pelanggaran.push(m.text());
  });
  await page.goto("/daftar");
  await page.getByLabel("Kode undangan", { exact: true }).fill("SMT");
  expect(pelanggaran).toEqual([]);
});

for (const path of ["/masuk", "/daftar"]) {
  test(`${path} aksesibel (axe, WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const hasil = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(hasil.violations).toEqual([]);
  });
}

test("/daftar: validasi sisi server menampilkan galat per kolom", async ({ page }) => {
  await page.goto("/daftar?kode=SMT-AB12-CD34");
  await expect(page.getByLabel("Kode undangan", { exact: true })).toHaveValue("SMT-AB12-CD34");
  await page.getByLabel("Nama panggilan", { exact: true }).fill("Uji");
  await page.getByLabel("Email", { exact: true }).fill("bukan-email");
  await page.getByLabel("Kata sandi", { exact: true }).fill("pendek");
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByText("Format email tidak valid")).toBeVisible();
  await expect(page.getByText("Kata sandi minimal 10 karakter")).toBeVisible();
  await expect(page.getByText("Anda perlu menyetujui kebijakan privasi")).toBeVisible();
  await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute("aria-invalid", "true");
});
