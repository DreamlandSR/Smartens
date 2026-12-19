import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { E2E } from "./data-uji";

export async function axe(page: Page) {
  const h = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(h.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

/**
 * Mendaftarkan peserta baru (data fiktif) lewat kode undangan uji.
 * Dipakai alih-alih login admin, karena login per email dibatasi 10 kali / 15 menit.
 */
export async function daftarPeserta(page: Page, label: string, subnet: number) {
  const unik = `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.0.${subnet}.${Math.floor(Math.random() * 250) + 1}`,
  });
  await page.goto(`/daftar?kode=${E2E.undangan}`);
  await page.getByLabel("Nama panggilan", { exact: true }).fill("Peserta Uji");
  await page.getByLabel("Email", { exact: true }).fill(`${unik}@contoh.test`);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await page.getByLabel("Ulangi kata sandi").fill(E2E.sandiPeserta);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Daftar/ }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

/** Masuk sebagai admin konten (bukan admin utama; lihat E2E.adminKonten). */
export async function masukAdminKonten(page: Page, subnet: number) {
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.0.${subnet}.${Math.floor(Math.random() * 250) + 1}`,
  });
  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(E2E.adminKonten.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.adminKonten.sandi);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}
