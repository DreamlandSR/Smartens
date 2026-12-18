import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E } from "./data-uji";

async function axe(page: Page) {
  const h = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    h.violations.map(
      (v) =>
        `${v.id}: ${v.help} ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    ),
  ).toEqual([]);
}

async function daftarPeserta(page: Page, label: string) {
  const unik = `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page
    .context()
    .setExtraHTTPHeaders({ "x-forwarded-for": `10.0.3.${Math.floor(Math.random() * 250) + 1}` });
  await page.goto(`/daftar?kode=${E2E.undangan}`);
  await page.getByLabel("Nama panggilan", { exact: true }).fill("Peserta Uji");
  await page.getByLabel("Email", { exact: true }).fill(`${unik}@contoh.test`);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await page.getByLabel("Ulangi kata sandi").fill(E2E.sandiPeserta);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Daftar/ }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

test("latihan: pilih topik → jawab → pembahasan → berikutnya → laporkan", async ({ page }) => {
  test.setTimeout(90_000);
  await daftarPeserta(page, "latihan");
  await page.getByRole("link", { name: "Mulai latihan" }).click();
  await expect(page).toHaveURL(/\/latihan$/);
  await axe(page);
  await expect(page.getByRole("heading", { name: /TIU/ })).toBeVisible();

  // TKP: tidak disentuh e2e tinjauan, jadi pasti masih "perlu ditinjau"
  await page.getByRole("link", { name: /Jejaring/ }).click();
  await expect(page).toHaveURL(/\/latihan\/TKP\/jejaring-kerja$/);
  await expect(page.locator("section").getByText("Perlu ditinjau")).toBeVisible();
  await expect(page.getByText(/belum diverifikasi/)).toBeVisible();

  // Kunci & pembahasan belum ada di halaman sebelum menjawab
  await expect(page.getByText("Jawaban benar:")).toHaveCount(0);
  const html = await page.content();
  expect(html).not.toMatch(/"kunci"|"langkah"|"bobot"/);

  // Jawab tanpa memilih → pesan galat
  await page.getByRole("button", { name: "Jawab" }).click();
  await expect(page.locator("#konten").getByRole("alert")).toHaveText(
    "Pilih salah satu jawaban dulu.",
  );

  const judulPertama = await page.locator("[id^=soal-][id$=-judul]").textContent();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Jawab" }).click();
  await expect(page.locator("#hasil-jawaban")).toBeFocused();
  await expect(page.locator("#hasil-jawaban")).toHaveText(/Benar|Belum tepat|Skor Anda/);
  await expect(page.getByRole("heading", { name: "Langkah" })).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeDisabled();
  await expect(page.getByText(/Sesi ini: 1 soal dijawab/)).toBeVisible();

  // Versi lebih sederhana
  await page.getByText("Jelaskan lebih sederhana").click();
  await axe(page);

  // Soal berikutnya berbeda (soal belum dijawab diprioritaskan)
  await page.getByRole("button", { name: /Soal berikutnya/ }).click();
  await expect(page.getByRole("button", { name: "Jawab" })).toBeVisible();
  await expect(page.locator("[id^=soal-][id$=-judul]")).not.toHaveText(judulPertama!);
  await expect(page.locator("[id^=soal-][id$=-judul]")).toBeFocused();

  // Laporkan soal
  await page.getByText("Laporkan soal", { exact: true }).click();
  await page.getByLabel(/Apa yang salah/).fill("Opsi B dan C tampak sama.");
  await page.getByRole("button", { name: "Kirim laporan" }).click();
  await expect(page.getByRole("status").filter({ hasText: "laporan terkirim" })).toBeVisible();
});

test("latihan TKP: skor bobot dan alasan tiap opsi", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali");
  await daftarPeserta(page, "tkp");
  await page.goto("/latihan/TKP/pelayanan-publik");
  await page.getByRole("radio").nth(2).check();
  await page.getByRole("button", { name: "Jawab" }).click();
  await expect(page.locator("#hasil-jawaban")).toHaveText(/Skor Anda [1-5] dari 5/);
  await expect(page.getByRole("heading", { name: "Bobot jawaban" })).toBeVisible();
  await expect(page.getByText(/· bobot [1-5]/)).toHaveCount(5);
  await expect(page.getByText("(jawaban Anda)")).toHaveCount(1);
});

test("latihan: topik & filter kesulitan, 360 px", async ({ page, isMobile }) => {
  test.skip(!isMobile, "khusus seluler");
  await daftarPeserta(page, "seluler");
  for (const p of [
    "/latihan",
    "/latihan/TWK/nasionalisme",
    "/latihan/TWK/nasionalisme?kesulitan=sulit",
  ]) {
    await page.goto(p);
    const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(lebar, p).toBeLessThanOrEqual(360);
  }
  await expect(page.getByRole("link", { name: "Sulit" })).toHaveAttribute("aria-current", "page");
  await page.goto("/latihan/TIU/tidak-ada");
  await expect(page.getByRole("heading", { name: /tidak ditemukan|404/i })).toBeVisible();
});

test("latihan hanya untuk pengguna yang masuk", async ({ page }) => {
  await page.goto("/latihan/TIU/berhitung");
  await expect(page).toHaveURL(/\/masuk/);
});
