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
        `${v.id}: ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(" "))
          .join(" | ")}`,
    ),
  ).toEqual([]);
}

async function daftar(page: Page, label: string) {
  const unik = `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.0.5.${Math.floor(Math.random() * 250) + 1}`,
  });
  await page.goto(`/daftar?kode=${E2E.undangan}`);
  await page.getByLabel("Nama panggilan", { exact: true }).fill("Peserta CAT");
  await page.getByLabel("Email", { exact: true }).fill(`${unik}@contoh.test`);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await page.getByLabel("Ulangi kata sandi").fill(E2E.sandiPeserta);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

const lebarMuat = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
const tombolNomor = (page: Page, n: number) =>
  page
    .getByRole("navigation", { name: "Nomor soal" })
    .getByRole("button", { name: new RegExp(`^Soal ${n}:`) });

test("simulasi hanya dengan keyboard: mulai → jawab → ragu → refresh → luring → selesai → hasil", async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  await daftar(page, "cat");
  await page.goto("/simulasi");
  await axe(page);
  await lebarMuat(page);
  await expect(page.getByText(/Mode uji lokal: 6 soal/)).toBeVisible();

  // Mulai: fokus ke tombol lalu Enter
  await page.getByRole("button", { name: "Mulai simulasi" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/simulasi\/[0-9a-f-]{36}$/);
  const timer = page.getByRole("timer", { name: "Sisa waktu" });
  await expect(timer).toHaveText(/0[12]:\d\d/);
  await expect(page.getByText("Soal 1 dari 6")).toBeVisible();
  await axe(page);
  await lebarMuat(page);
  // Timer tetap terlihat (tidak tertutup header) saat halaman digulir
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(timer).toBeInViewport({ ratio: 1 });
  const [kotakTimer, kotakHeader] = await Promise.all([
    timer.boundingBox(),
    page.locator("header").boundingBox(),
  ]);
  expect(kotakTimer!.y).toBeGreaterThanOrEqual(kotakHeader!.y + kotakHeader!.height - 1);
  await page.evaluate(() => window.scrollTo(0, 0));

  // Soal 1: pilih opsi B dengan keyboard, tandai ragu
  await page.getByRole("radio").first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio").nth(1)).toBeChecked();
  await page.getByRole("checkbox", { name: "Ragu-ragu" }).focus();
  await page.keyboard.press("Space");
  await expect(tombolNomor(page, 1)).toHaveAccessibleName("Soal 1: dijawab B, ragu-ragu");

  // Berikutnya → fokus pindah ke soal 2
  await page.getByRole("button", { name: "Berikutnya →" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Soal 2 dari 6")).toBeVisible();
  await expect(page.locator("[id$=-judul]")).toBeFocused();
  await page.getByRole("radio").first().focus();
  await page.keyboard.press("Space");
  await expect(tombolNomor(page, 2)).toHaveAccessibleName("Soal 2: dijawab A");
  await expect(page.getByText("✓ Tersimpan")).toBeVisible();

  // Refresh: jawaban tetap ada
  await page.reload();
  await expect(tombolNomor(page, 1)).toHaveAccessibleName("Soal 1: dijawab B, ragu-ragu");
  await expect(tombolNomor(page, 2)).toHaveAccessibleName("Soal 2: dijawab A");

  // Luring: jawaban masuk antrean lokal + banner; kembali daring → terkirim
  await tombolNomor(page, 3).focus();
  await page.keyboard.press("Enter");
  // Tunggu soal 3 tampil dulu; tanpa ini Space bisa jatuh ke soal lama saat mesin sibuk.
  await expect(page.getByText("Soal 3 dari 6")).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("radio").nth(2).focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio").nth(2)).toBeChecked();
  await expect(page.getByRole("alert").filter({ hasText: "Belum tersimpan" })).toBeVisible();
  expect(
    await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("smartens-sim-"))),
  ).toBe(true);
  await context.setOffline(false);
  await expect(page.getByRole("alert").filter({ hasText: "Belum tersimpan" })).toHaveCount(0, {
    timeout: 10_000,
  });
  await expect(page.getByText("✓ Tersimpan")).toBeVisible();

  // Selesai: dialog menampilkan jumlah kosong & ragu; "Kembali" terfokus
  await page.getByRole("button", { name: "Selesai", exact: true }).focus();
  await page.keyboard.press("Enter");
  const dlg = page.getByRole("dialog", { name: "Selesaikan simulasi?" });
  await expect(dlg).toContainText("3 soal kosong");
  await expect(dlg).toContainText("1 soal ragu-ragu");
  await expect(dlg.getByRole("button", { name: "Kembali" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");

  // Hasil
  await expect(page).toHaveURL(/\/hasil$/);
  await expect(page.getByRole("heading", { name: /Skor: \d+ dari 550/ })).toBeVisible();
  for (const nama of ["Kebutuhan umum", "cum laude", "disabilitas"])
    await expect(page.locator("li").filter({ hasText: nama }).first()).toContainText(
      /Memenuhi|Belum memenuhi/,
    );
  await expect(page.getByText("Lampiran II huruf B")).toBeVisible();
  const ringkasan = page.locator("summary").filter({ hasText: "Soal 1" });
  await expect(ringkasan).toContainText("(ragu-ragu)");
  await ringkasan.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Langkah" }).first()).toBeVisible();
  await axe(page);
  await lebarMuat(page);

  // Saringan "Salah & kosong" memuat 3 soal kosong
  await page.getByRole("link", { name: "Salah & kosong" }).click();
  await expect(page.locator("summary").filter({ hasText: "— kosong" })).toHaveCount(3);

  // Sesi selesai tidak bisa dibuka lagi sebagai CAT
  await page.goto(page.url().replace(/\/hasil.*$/, ""));
  await expect(page).toHaveURL(/\/hasil$/);
  await page.goto("/simulasi");
  await expect(page.getByRole("link", { name: /SKD ·/ })).toHaveCount(1);
});

test("waktu habis → jawaban dikirim otomatis", async ({ page, isMobile }) => {
  test.skip(isMobile, "cukup sekali");
  await daftar(page, "cat-waktu");
  await page.clock.install();
  await page.goto("/simulasi");
  await page.getByRole("button", { name: "Mulai simulasi" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("radio").first().check();
  await expect(page.getByText("✓ Tersimpan")).toBeVisible();
  await page.clock.fastForward(E2E.simulasiUji.menit * 60_000 + 1_000);
  await expect(page).toHaveURL(/\/hasil$/, { timeout: 15_000 });
  await expect(page.locator("summary").filter({ hasText: "Soal 1" })).not.toContainText("kosong");
});

test("sesi simulasi orang lain → 404", async ({ page, browser, baseURL, isMobile }) => {
  test.skip(isMobile, "cukup sekali");
  await daftar(page, "cat-pemilik");
  await page.goto("/simulasi");
  await page.getByRole("button", { name: "Mulai simulasi" }).click();
  await expect(page).toHaveURL(/\/simulasi\/[0-9a-f-]{36}$/);
  const url = page.url();
  const lain = await browser.newPage({ baseURL });
  await daftar(lain, "cat-penyusup");
  const r = await lain.goto(url);
  expect(r?.status()).toBe(404);
  expect((await lain.goto(`${url}/hasil`))?.status()).toBe(404);
});
