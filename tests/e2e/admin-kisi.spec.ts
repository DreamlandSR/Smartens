import { expect, test } from "@playwright/test";
import { axe, masukAdminKonten } from "./pembantu";

test("admin: kisi-kisi turunan, konten belum lengkap, dan pengaturan seleksi", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(120_000);
  await masukAdminKonten(page, 8);

  // Kisi-kisi
  await page.goto("/admin/kisi-kisi");
  await expect(page.getByRole("heading", { level: 1, name: "Kisi-kisi" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Konten belum lengkap" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Kelengkapan konten per topik" })).toBeVisible();
  await expect(page.getByText(/materi belum ada/).first()).toBeVisible();
  await axe(page);
  if (isMobile) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
  } else {
    const nama = page.getByLabel("Nama subtopik deret-bertingkat-uji", { exact: true });
    await nama.fill("x");
    await page.getByRole("button", { name: "Simpan nama subtopik deret-bertingkat-uji" }).click();
    await expect(page.getByText("nama minimal 3 karakter")).toBeVisible();
    await expect(nama).toHaveValue("x");
    await nama.fill("Deret bertingkat (uji e2e)");
    await page.getByRole("button", { name: "Simpan nama subtopik deret-bertingkat-uji" }).click();
    await expect(page.getByText("Nama disimpan.")).toBeVisible();
    await page.getByRole("button", { name: "Setujui subtopik deret-bertingkat-uji" }).click();
    await expect(
      page.getByRole("button", { name: "Setujui subtopik deret-bertingkat-uji" }),
    ).toHaveCount(0);
    await expect(page.getByText("0 menunggu persetujuan")).toBeVisible();
  }

  // Pengaturan
  await page.goto("/admin/pengaturan");
  await expect(page.getByRole("heading", { level: 1, name: "Pengaturan seleksi" })).toBeVisible();
  await expect(page.getByLabel("Peraturan yang menjadi rujukan")).toHaveValue(
    "Keputusan Menteri PANRB Nomor 674 Tahun 2026",
  );
  await axe(page);
  if (isMobile) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
    return;
  }
  const sulit = page.getByLabel("Soal sulit (%)");
  await sulit.fill("25");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.locator("#konten").getByRole("alert")).toHaveText(
    "Periksa kembali isian yang ditandai.",
  );
  await expect(page.getByText("jumlah mudah + sedang + sulit harus 100%")).toBeVisible();
  await expect(sulit).toHaveValue("25");
  await expect(page.getByLabel("Soal mudah (%)")).toHaveAttribute("aria-invalid", "true");

  // SKB tidak dipakai spec lain; ubah lalu kembalikan agar data uji tetap sama.
  await sulit.fill("20");
  const netraSkb = page.locator('[name="skb.durasiMenitDisabilitasNetra"]');
  await netraSkb.fill("121");
  await page.getByLabel(/^Catatan perubahan/).fill("Uji e2e");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.getByText(/^Pengaturan disimpan \(seleksi\.skb\)/)).toBeVisible();
  await page.reload();
  await expect(netraSkb).toHaveValue("121");
  await expect(page.getByRole("region", { name: "Riwayat perubahan pengaturan" })).toContainText(
    "Uji e2e",
  );
  await netraSkb.fill("120");
  await page.getByRole("button", { name: "Simpan pengaturan" }).click();
  await expect(page.getByText(/^Pengaturan disimpan \(seleksi\.skb\)/)).toBeVisible();
});
