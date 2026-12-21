import { expect, test } from "@playwright/test";
import { axe, daftarPeserta } from "./pembantu";

test("latihan figural: gambar berteks alternatif, jawab, pembahasan", async ({ page }) => {
  test.setTimeout(90_000);
  await daftarPeserta(page, "figural", 12);

  // Serial: deret 5 gambar, gambar ke-5 tanda tanya
  await page.goto("/latihan/TIU/serial");
  const deret = page.getByRole("list", { name: "Deret gambar" });
  await expect(deret.getByRole("img")).toHaveCount(5);
  await expect(deret.getByRole("img", { name: /^Gambar 5: tanda tanya/ })).toBeVisible();
  await expect(deret.getByRole("img", { name: /^Gambar 1: .+/ })).toBeVisible();
  // Opsi: radio yang diberi nama oleh gambar (teks alternatif)
  await expect(page.getByRole("radio")).toHaveCount(5);
  await expect(page.getByRole("radio", { name: /^A\. .+/ })).toBeVisible();
  await axe(page);
  const html = await page.content();
  expect(html).not.toMatch(/"seed"|"kunci"|"generator"/);

  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Jawab" }).click();
  await expect(page.locator("#hasil-jawaban")).toBeFocused();
  await expect(page.getByText(/Jawaban: [A-E]\./)).toBeVisible();
  await axe(page);

  // Analogi dan matriks
  await page.goto("/latihan/TIU/analogi");
  await expect(page.getByRole("group", { name: /^Analogi gambar/ }).getByRole("img")).toHaveCount(
    4,
  );
  await page.goto("/latihan/TIU/penalaran-matriks");
  const m = page.getByRole("group", { name: "Susunan gambar 3 × 3" });
  await expect(m.getByRole("img")).toHaveCount(9);
  await expect(m.getByRole("img", { name: /^Baris 3, kolom 3: tanda tanya/ })).toBeVisible();
  await axe(page);
});

test("latihan figural: tema gelap lolos axe", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "smartens-tema", value: "gelap", url: baseURL! }]);
  await daftarPeserta(page, "figural-gelap", 12);
  await page.goto("/latihan/TIU/penalaran-matriks");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "gelap");
  await expect(page.getByRole("group", { name: "Susunan gambar 3 × 3" })).toBeVisible();
  await axe(page);
});
