import { expect, test } from "@playwright/test";
import { axe, daftarPeserta } from "./pembantu";

test("kartu hafalan: buka → ulangi → hafal → jumlah jatuh tempo berkurang", async ({ page }) => {
  test.setTimeout(90_000);
  await daftarPeserta(page, "kartu", 6);
  await expect(page.getByText("0 kartu hafalan", { exact: true })).toBeVisible();
  await expect(page.getByText(/10 kartu baru/)).toBeVisible();

  await page.goto("/belajar/TIU/deret-angka");
  await page.getByRole("link", { name: /Kartu hafalan \(10 siap diulas\)/ }).click();
  await expect(page).toHaveURL(/\/belajar\/TIU\/deret-angka\/kartu$/);
  await axe(page);

  const judul = page.locator("#judul-kartu");
  const pertama = await judul.innerText();
  await expect(page.getByText("Kartu baru")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sudah hafal" })).toHaveCount(0);

  // Ulangi: kartu pindah ke akhir antrean
  await page.getByRole("button", { name: "Lihat jawaban" }).click();
  await expect(page.locator("#jawaban-kartu")).toBeFocused();
  await axe(page);
  await page.getByRole("button", { name: "Ulangi" }).click();
  await expect(page.getByText("Kartu diulang lagi di akhir sesi ini.")).toBeVisible();
  await expect(judul).not.toHaveText(pertama);
  await expect(page.getByText("10 kartu tersisa")).toBeVisible();

  // Hafal semua sampai selesai
  for (let i = 0; i < 10; i++) {
    await page.getByRole("button", { name: "Lihat jawaban" }).click();
    await page.getByRole("button", { name: "Sudah hafal" }).click();
    if (i === 0)
      await expect(page.getByText(/Masuk kotak 1\. Muncul lagi 1 hari lagi\./)).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Sesi selesai" })).toBeVisible();
  await expect(page.getByText("10 kartu hafal, 1 kali diulang.")).toBeVisible();
  await axe(page);

  // Kartu yang diulang terakhir kini di kotak 1 (pernah diulas), semua tidak jatuh tempo hari ini
  await page.goto("/belajar/kartu");
  await expect(page.getByRole("heading", { name: "Tidak ada kartu untuk diulas" })).toBeVisible();
  await page.goto("/beranda");
  await expect(page.getByText("0 kartu hafalan", { exact: true })).toBeVisible();
  await expect(page.getByText(/kartu baru/)).toHaveCount(0);
});
