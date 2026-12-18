import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E } from "./data-uji";

async function axe(page: Page) {
  const h = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    h.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`),
  ).toEqual([]);
}
const ip = (page: Page) =>
  page
    .context()
    .setExtraHTTPHeaders({ "x-forwarded-for": `10.0.6.${Math.floor(Math.random() * 250) + 1}` });

async function masuk(page: Page, email: string, sandi: string) {
  await ip(page);
  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(sandi);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
}

test("persetujuan ulang: versi lama diarahkan ke /persetujuan; akun tetap bisa diakses", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "akun uji tunggal; dijalankan sekali");
  await masuk(page, E2E.lama.email, E2E.lama.sandi);
  await expect(page).toHaveURL(/\/persetujuan$/);
  await axe(page);
  await page.goto("/latihan");
  await expect(page).toHaveURL(/\/persetujuan$/);
  expect((await page.request.get("/api/simulasi")).status()).toBe(403);
  // Hak data tetap tersedia
  await page.goto("/akun");
  await expect(page.getByText("Kebijakan privasi telah diperbarui")).toBeVisible();
  expect((await page.request.get("/api/akun/ekspor")).status()).toBe(200);

  await page.goto("/persetujuan");
  await page.getByRole("button", { name: "Setuju dan lanjutkan" }).click();
  await expect(page).toHaveURL(/\/persetujuan$/); // checkbox wajib (validasi bawaan)
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Setuju dan lanjutkan" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await page.goto("/latihan");
  await expect(page).toHaveURL(/\/latihan$/);
  expect((await page.request.get("/api/simulasi")).status()).toBe(200);
  await page.goto("/akun");
  await expect(page.getByText(/versi 2026-12-18/)).toBeVisible();
});

test("akun: ubah profil → unduh data → hapus akun", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  const email = `akun-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@contoh.test`;
  await ip(page);
  await page.goto(`/daftar?kode=${E2E.undangan}`);
  await page.getByLabel("Nama panggilan", { exact: true }).fill("Calon Hapus");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await page.getByLabel("Ulangi kata sandi").fill(E2E.sandiPeserta);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/beranda$/);

  await page.goto("/akun");
  await axe(page);
  if (isMobile)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );

  // Profil
  await page.getByLabel("Nama panggilan").fill("Nama Baru");
  await page.getByLabel("Zona waktu").selectOption("Asia/Jayapura");
  await page.getByRole("button", { name: "Simpan profil" }).click();
  await expect(page.getByText("✓ Profil disimpan.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Nama panggilan")).toHaveValue("Nama Baru");
  await expect(page.getByLabel("Zona waktu")).toHaveValue("Asia/Jayapura");

  // Unduh data
  const [unduhan] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Unduh data (JSON)" }).click(),
  ]);
  expect(unduhan.suggestedFilename()).toMatch(/^smartens-data-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(await readFile((await unduhan.path())!, "utf8"));
  expect(data.profil).toMatchObject({
    email,
    namaPanggilan: "Nama Baru",
    zonaWaktu: "Asia/Jayapura",
  });
  expect(JSON.stringify(data)).not.toMatch(/"password"|"token"/);

  // Hapus: konfirmasi salah, sandi salah, lalu benar
  const hapus = page.getByRole("button", { name: "Hapus akun saya secara permanen" });
  await page.getByLabel(/untuk mengonfirmasi/).fill("hapus");
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await hapus.click();
  await expect(page.getByText(/Ketik HAPUS \(huruf kapital\)/)).toBeVisible();
  await page.getByLabel(/untuk mengonfirmasi/).fill("HAPUS");
  await page.getByLabel("Kata sandi", { exact: true }).fill("sandi-yang-salah-1");
  await hapus.click();
  await expect(page.getByText("Kata sandi salah")).toBeVisible();
  await page.getByLabel(/untuk mengonfirmasi/).fill("HAPUS");
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await hapus.click();
  await expect(page).toHaveURL(/\/\?akun=dihapus$/);
  await expect(page.getByRole("status").filter({ hasText: "telah dihapus" })).toBeVisible();
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/masuk/);

  // Tidak bisa masuk lagi
  await masuk(page, email, E2E.sandiPeserta);
  await expect(page.locator("#konten").getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/masuk/);
});
