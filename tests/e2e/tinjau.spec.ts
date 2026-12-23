import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E } from "./data-uji";

let ip = 100;
async function masukAdmin(page: Page) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.0.2.${++ip}` });
  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(E2E.admin.email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.admin.sandi);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

/** Pintasan keyboard baru aktif setelah hidrasi; tunggu penandanya sebelum menekan tombol. */
async function pintasanSiap(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-pintasan-tinjau", "siap");
}

async function axe(page: Page) {
  const h = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(h.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

const aktif = (page: Page) =>
  page.getByRole("navigation", { name: "Antrean soal" }).locator('[aria-current="true"]');

test("tinjauan: filter, pintasan keyboard, setujui, tolak, edit", async ({ page, isMobile }) => {
  test.skip(isMobile, "alur mengubah data dijalankan sekali (desktop)");
  test.setTimeout(120_000);
  await masukAdmin(page);

  // Filter TIU, pratinjau tampilan peserta + pembahasan
  await page.goto("/admin/tinjau?subtes=TIU");
  await axe(page);
  const antrean = page.getByRole("navigation", { name: "Antrean soal" }).getByRole("link");
  // 10 soal TIU, 3 di antaranya (soal cerita) sudah diverifikasi saat persiapan e2e
  await expect(antrean).toHaveCount(7);
  await expect(page.getByText("Pratinjau (tampilan peserta)")).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(5);
  await expect(page.getByText("Jawaban benar:")).toBeVisible();

  // J/K navigasi
  const pertama = await aktif(page).textContent();
  await pintasanSiap(page);
  await page.keyboard.press("j");
  await expect(aktif(page)).not.toHaveText(pertama!);
  await page.keyboard.press("k");
  await expect(aktif(page)).toHaveText(pertama!);

  // S setujui → pindah ke berikutnya, antrean berkurang
  await page.keyboard.press("s");
  await expect(antrean).toHaveCount(6);
  await expect(aktif(page)).not.toHaveText(pertama!);

  // T fokus ke alasan → tolak
  await page.keyboard.press("t");
  await expect(page.getByLabel(/Alasan tolak/)).toBeFocused();
  await page.getByRole("button", { name: "Tolak" }).click();
  // Tanpa alasan: tidak terkirim (validasi bawaan), antrean tetap
  expect(
    await page
      .getByLabel(/Alasan tolak/)
      .evaluate((e: HTMLTextAreaElement) => e.validity.valueMissing),
  ).toBe(true);
  await expect(antrean).toHaveCount(6);
  await page.getByLabel(/Alasan tolak/).fill("Pengecoh terlalu lemah");
  await page.getByRole("button", { name: "Tolak" }).click();
  await expect(antrean).toHaveCount(5);

  // Soal yang ditolak tampil di filter ditolak beserta alasannya
  await page.goto("/admin/tinjau?status=ditolak");
  await expect(page.getByText("Alasan tolak: Pengecoh terlalu lemah")).toBeVisible();

  // E → edit; isian tidak hilang saat validasi gagal; simpan & setujui
  await page.goto("/admin/tinjau?subtes=TWK");
  await pintasanSiap(page);
  await page.keyboard.press("e");
  await expect(page).toHaveURL(/\/admin\/soal\//);
  await axe(page);
  const pertanyaan = page.getByLabel("Pertanyaan");
  const asli = await pertanyaan.inputValue();
  await page.getByLabel("Versi sederhana").fill("");
  await pertanyaan.fill(`${asli} [disunting]`);
  await page.getByRole("button", { name: "Simpan saja" }).click();
  await expect(page.getByText("versi sederhana wajib diisi")).toBeVisible();
  await expect(pertanyaan).toHaveValue(`${asli} [disunting]`);
  await page.getByLabel("Versi sederhana").fill("Penjelasan singkat yang baru.");
  await page.getByRole("button", { name: "Simpan & setujui" }).click();
  await expect(page).toHaveURL(/\/admin\/tinjau$/);

  // Peta cakupan, laporan, impor
  await page.goto("/admin");
  await axe(page);
  await expect(
    page.getByRole("heading", { name: /Peta cakupan soal \(99 terverifikasi\)/ }),
  ).toBeVisible();
  await page.goto("/admin/laporan");
  // Isi bergantung pada spec lain (latihan mengirim laporan); cukup pastikan halaman tampil.
  await expect(page.getByRole("heading", { name: "Laporan soal dari peserta" })).toBeVisible();
  await page.goto("/admin/impor");
  // 30 soal batch uji + 90 soal figural + 30 soal SKB contoh
  await expect(
    page.getByRole("table").getByRole("cell", { name: "150", exact: true }),
  ).toBeVisible();
});

test("halaman admin tinjau muat di 360 px", async ({ page, isMobile }) => {
  test.skip(!isMobile, "khusus seluler");
  await masukAdmin(page);
  for (const path of ["/admin", "/admin/tinjau", "/admin/laporan", "/admin/impor"]) {
    await page.goto(path);
    const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(lebar, path).toBeLessThanOrEqual(360);
  }
  await axe(page);
});
