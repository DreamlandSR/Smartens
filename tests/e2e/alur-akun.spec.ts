import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E } from "./data-uji";

let ipKe = 0;

/** Masuk lalu tunggu hasilnya. IP berbeda per percobaan agar batas laju per IP tidak terpicu. */
async function masuk(
  page: Page,
  email: string,
  sandi: string,
  harapan: RegExp = /\/(beranda|ganti-sandi)$/,
) {
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.0.0.${++ipKe}` });
  await page.goto("/masuk");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(sandi);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  if (harapan) await expect(page).toHaveURL(harapan);
}

async function masukGagal(page: Page, email: string, sandi: string, pesan: string) {
  await masuk(page, email, sandi, /\/masuk/);
  await expect(page.locator("#konten").getByRole("alert")).toContainText(pesan);
}

async function keluar(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByText("Menu", { exact: true }).click();
  await page.getByRole("button", { name: "Keluar" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/masuk$/);
}

async function axe(page: Page) {
  const h = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(h.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

test("alur akun: undangan → daftar → sandi sementara → wajib ganti → nonaktif", async ({
  page,
  isMobile,
}, info) => {
  test.setTimeout(120_000);
  const email = `peserta-${info.project.name}-${Date.now()}@contoh.test`;
  const nama = `Peserta ${info.project.name === "mobile-360" ? "Seluler" : "Desktop"}`;

  // 1. Admin membuat kode undangan
  await masuk(page, E2E.admin.email, E2E.admin.sandi, /\/beranda$/);
  await page.goto("/admin/undangan");
  await axe(page);
  await page.getByLabel("Catatan (opsional)").fill("e2e");
  await page.getByRole("button", { name: "Buat kode" }).click();
  const kode = (await page.locator("strong.font-mono").textContent())!.trim();
  expect(kode).toMatch(/^SMT-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  await expect(page.getByRole("row").filter({ hasText: kode })).toContainText("0 / 1");
  await keluar(page, isMobile);

  // 2. Peserta mendaftar lewat tautan undangan
  await page.context().setExtraHTTPHeaders({ "x-forwarded-for": `10.0.1.${++ipKe}` });
  await page.goto(`/daftar?kode=${kode}`);
  await page.getByLabel("Nama panggilan", { exact: true }).fill(nama);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await page.getByLabel("Ulangi kata sandi").fill(E2E.sandiPeserta);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Halo, ${nama}`);

  // Peserta tidak bisa membuka halaman admin
  const r = await page.goto("/admin/pengguna");
  expect(r?.status()).toBe(404);
  await page.goto("/beranda");
  await keluar(page, isMobile);

  // Kode berkuota 1 sudah habis
  await page.goto(`/daftar?kode=${kode}`);
  await page.getByLabel("Nama panggilan", { exact: true }).fill("Lain");
  await page.getByLabel("Email", { exact: true }).fill(`lain-${email}`);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await page.getByLabel("Ulangi kata sandi").fill(E2E.sandiPeserta);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.locator("#konten").getByRole("alert")).toContainText(
    "Kode undangan tidak berlaku",
  );

  // 3. Admin menyetel sandi sementara
  await masuk(page, E2E.admin.email, E2E.admin.sandi);
  await page.goto("/admin/pengguna");
  await axe(page);
  const baris = page.getByRole("row").filter({ hasText: email });
  await baris.getByText("Sandi sementara…").click();
  await baris.getByRole("button", { name: `Ya, buat sandi sementara untuk ${nama}` }).click();
  const sementara = (await baris.locator("strong.font-mono").textContent())!.trim();
  expect(sementara).toMatch(/^[A-Za-z2-9]{5}-[A-Za-z2-9]{5}-[A-Za-z2-9]{5}$/);
  await keluar(page, isMobile);

  // 4. Sandi lama ditolak; sandi sementara memaksa ganti sandi
  await masukGagal(page, email, E2E.sandiPeserta, "Email atau kata sandi salah");
  await masuk(page, email, sementara);
  await expect(page).toHaveURL(/\/ganti-sandi$/);
  await page.goto("/beranda");
  await expect(page).toHaveURL(/\/ganti-sandi$/);
  await page.getByLabel("Kata sandi sementara").fill(sementara);
  await page.getByLabel("Kata sandi baru", { exact: true }).fill("sandi-baru-e2e-456");
  await page.getByLabel("Ulangi kata sandi baru").fill("sandi-baru-e2e-456");
  await page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
  await keluar(page, isMobile);

  // 5. Admin menonaktifkan peserta → tidak bisa masuk
  await masuk(page, E2E.admin.email, E2E.admin.sandi);
  await page.goto("/admin/pengguna");
  await baris.getByRole("button", { name: `Nonaktifkan ${nama}` }).click();
  await expect(baris).toContainText("Nonaktif");
  await keluar(page, isMobile);
  await masukGagal(page, email, "sandi-baru-e2e-456", "dinonaktifkan");
});
