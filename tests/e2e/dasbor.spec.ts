import { expect, test } from "@playwright/test";
import { axe, daftarPeserta } from "./pembantu";

test("dasbor: streak, progres, dan lencana setelah menjawab soal", async ({ page }) => {
  test.setTimeout(90_000);
  await daftarPeserta(page, "dasbor", 10);
  await expect(page.getByRole("heading", { level: 1, name: /^Halo,/ })).toBeVisible();
  const streak = page.getByRole("region", { name: "Streak harian" });
  await expect(streak).toContainText("0 hari");
  await expect(streak).toContainText("Mulai streak dengan belajar hari ini.");
  await expect(streak).toContainText("zona waktu WIB");
  await expect(page.getByText("0 dari 10 lencana diraih.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Simulasi terakhir" })).toContainText(
    "Belum ada simulasi yang selesai.",
  );
  await axe(page);

  // Jawab satu soal latihan
  await page.goto("/latihan/TIU/deret-angka");
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Jawab" }).click();
  await expect(page.locator("#hasil-jawaban")).toBeFocused();

  await page.goto("/beranda");
  await expect(streak).toContainText("1 hari");
  await expect(streak).toContainText("✓ Hari ini sudah belajar.");
  await expect(page.getByRole("status")).toContainText("Lencana baru: Langkah pertama");
  await expect(page.getByText("1 dari 10 lencana diraih.")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Progres TIU" })).toHaveAttribute(
    "value",
    "1",
  );
  await expect(page.getByText(/Skor rata-rata latihan \d+% dari 1 jawaban/)).toBeVisible();
  await axe(page);

  // Dibuka lagi: pengumuman lencana baru tidak muncul lagi
  await page.reload();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.getByText("1 dari 10 lencana diraih.")).toBeVisible();
});

test("dasbor: tema gelap lolos axe", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "smartens-tema", value: "gelap", url: baseURL! }]);
  await daftarPeserta(page, "dasbor-gelap", 10);
  await expect(page.locator("html")).toHaveAttribute("data-tema", "gelap");
  await expect(page.getByText("0 dari 10 lencana diraih.")).toBeVisible();
  await axe(page);
});
