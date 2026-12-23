import { expect, test } from "@playwright/test";
import { axe, daftarPeserta } from "./pembantu";

const PK = "Pranata Komputer Ahli Pertama";

test("peserta SKB: pilih jabatan sasaran, latihan per jabatan, simulasi SKB", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(120_000);
  await daftarPeserta(page, isMobile ? "skb-hp" : "skb", 14);
  const lebarMuat = async () => {
    if (isMobile)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        360,
      );
  };

  // Daftar jabatan: hanya yang disetujui admin (Analis SDM masih draf).
  await page.goto("/skb");
  await expect(
    page.getByRole("heading", { level: 1, name: "Seleksi Kompetensi Bidang (SKB)" }),
  ).toBeVisible();
  await expect(page.getByText("bukan prediksi soal ujian")).toBeVisible();
  await expect(page.getByRole("link", { name: PK, exact: true })).toBeVisible();
  await expect(page.getByText("Analis Sumber Daya Manusia")).toHaveCount(0);
  await axe(page);
  await lebarMuat();

  // Jadikan sasaran → ditandai dan muncul di beranda
  await page.getByRole("button", { name: `Jadikan ${PK} jabatan sasaran` }).click();
  const kartuPk = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: PK }) });
  await expect(kartuPk.getByText("Jabatan sasaran Anda")).toBeVisible();
  await expect(
    page.getByRole("button", { name: `Hapus ${PK} dari jabatan sasaran` }),
  ).toBeVisible();
  await page.goto("/beranda");
  await expect(page.getByText(`SKB: ${PK}.`)).toBeVisible();

  // Latihan per jabatan
  await page.getByRole("link", { name: "Latihan SKB" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Latihan SKB/ })).toBeVisible();
  await expect(page.getByText("Seleksi Kompetensi Bidang").first()).toBeVisible();
  await axe(page);
  await lebarMuat();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Jawab" }).click();
  await expect(page.locator("#hasil-jawaban")).toBeVisible();
  await expect(page.getByRole("link", { name: "Kembali ke jabatan" })).toBeVisible();

  // Halaman jabatan: progres latihan + simulasi (mode uji lokal: 6 soal)
  await page.getByRole("link", { name: "Kembali ke jabatan" }).click();
  await expect(page.getByRole("heading", { level: 1, name: PK })).toBeVisible();
  await expect(page.getByText(/10 soal · 1 sudah Anda jawab/)).toBeVisible();
  await page.getByText(/Uraian tugas dan \d+ kompetensi/).click();
  await expect(page.getByText("Konsep dan desain basis data")).toBeVisible();
  await axe(page);
  await lebarMuat();
  if (isMobile) return; // alur simulasi dijalankan sekali (desktop)

  await expect(page.getByText(/6 soal, 2 menit/)).toBeVisible();
  await page.getByRole("button", { name: "Mulai simulasi" }).click();
  await expect(page).toHaveURL(/\/simulasi\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Soal 1 dari 6")).toBeVisible();
  await axe(page);
  await page.getByRole("radio").first().check();
  await expect(page.getByText("✓ Tersimpan")).toBeVisible();
  await page.getByRole("button", { name: "Selesai", exact: true }).click();
  const dlg = page.getByRole("dialog", { name: "Selesaikan simulasi?" });
  await expect(dlg).toContainText("5 soal kosong");
  await dlg.getByRole("button", { name: "Ya, selesai" }).click();

  // Hasil SKB: skor dari 30, tanpa ambang batas, kembali ke jabatan
  await expect(page).toHaveURL(/\/hasil$/);
  await expect(page.getByRole("heading", { level: 1, name: /Hasil simulasi SKB/ })).toContainText(
    PK,
  );
  await expect(page.getByRole("heading", { name: /Skor: (0|5) dari 30/ })).toBeVisible();
  await expect(page.getByText(/tidak menetapkan nilai ambang batas SKB/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nilai ambang batas" })).toHaveCount(0);
  await axe(page);
  await page.getByRole("link", { name: `← ${PK}` }).click();
  await expect(page.getByRole("heading", { name: "Riwayat simulasi jabatan ini" })).toBeVisible();
});
