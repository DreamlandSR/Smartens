import { expect, test } from "@playwright/test";
import { axe, masukAdminKonten } from "./pembantu";

test("admin: jabatan SKB, antrean tinjau per jabatan, dan persetujuan jabatan", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(120_000);
  await masukAdminKonten(page, 13);

  await page.goto("/admin/jabatan");
  await expect(page.getByRole("heading", { level: 1, name: "Jabatan SKB" })).toBeVisible();
  const guru = page.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: "Guru Ahli Pertama" }),
  });
  await expect(guru.getByText("100 soal · 90 menit")).toBeVisible();
  await guru.getByText(/Uraian tugas dan \d+ kompetensi/).click();
  await expect(guru.getByText(/Pedagogik: asesmen dan evaluasi/)).toBeVisible();
  await axe(page);

  if (isMobile) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
    return;
  }

  // Tautan "perlu ditinjau" membuka antrean yang difilter ke jabatan itu.
  await guru.getByRole("link", { name: "10 perlu ditinjau" }).click();
  await expect(page.getByLabel("Jabatan (SKB)")).toHaveValue(/.+/);
  await expect(page.getByLabel("Jabatan (SKB)").locator("option:checked")).toHaveText(
    "Guru Ahli Pertama",
  );
  const antrean = page.getByRole("navigation", { name: "Antrean soal" }).getByRole("link");
  await expect(antrean).toHaveCount(10);
  await expect(antrean.first()).toContainText("SKB · Guru Ahli Pertama");
  await expect(page.getByText("Pratinjau (tampilan peserta)")).toBeVisible();
  await axe(page);

  // Setujui jabatan
  await page.goto("/admin/jabatan");
  await page.getByRole("button", { name: "Setujui jabatan Guru Ahli Pertama" }).click();
  await expect(page.getByRole("button", { name: "Setujui jabatan Guru Ahli Pertama" })).toHaveCount(
    0,
  );
  await expect(guru.getByText("Disetujui", { exact: true })).toBeVisible();
});
