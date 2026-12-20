import { expect, test, type Page } from "@playwright/test";
import { axe, daftarPeserta } from "./pembantu";

/** Menyelesaikan satu simulasi singkat (kuota uji) lewat API: jawab semua dengan "A". */
async function selesaikanSimulasi(page: Page, baseURL: string) {
  const r = page.request;
  const asal = { origin: baseURL };
  const mulai = await r.post("/api/simulasi", { data: { jenis: "skd" }, headers: asal });
  expect(mulai.status()).toBe(201);
  const { id } = await mulai.json();
  const sesi = await (await r.get(`/api/simulasi/${id}`)).json();
  for (let posisi = 0; posisi < sesi.soal.length; posisi++) {
    const put = await r.put(`/api/simulasi/${id}/jawaban`, {
      data: { posisi, pilihan: "A", ragu: false },
      headers: asal,
    });
    expect(put.status()).toBe(200);
  }
  expect((await r.post(`/api/simulasi/${id}/selesai`, { headers: asal })).status()).toBe(200);
}

test("analisis: kosong → simulasi → grafik + tabel; topik terlemah", async ({ page, baseURL }) => {
  test.setTimeout(90_000);
  await daftarPeserta(page, "analisis", 8);
  await page.goto("/analisis");
  await expect(page.getByText(/Belum ada simulasi yang selesai/)).toBeVisible();
  await expect(page.getByText(/Belum cukup data/)).toBeVisible();
  await axe(page);

  // Dua simulasi selesai → 3 grafik (TWK/TIU/TKP) dengan garis ambang + tabel alternatif
  await selesaikanSimulasi(page, baseURL!);
  await selesaikanSimulasi(page, baseURL!);
  await page.reload();
  const grafik = page.getByRole("img", { name: /^Grafik skor (TWK|TIU|TKP)\./ });
  await expect(grafik).toHaveCount(3);
  await expect(
    page.getByRole("img", { name: /Grafik skor TWK\. Skor TWK pada 2 simulasi/ }),
  ).toBeVisible();
  await expect(page.getByText("Ambang 65")).toBeVisible();
  await axe(page);

  await page.getByText("Lihat sebagai tabel").click();
  const tabel = page.getByRole("table");
  await expect(tabel.getByRole("row")).toHaveCount(3); // kepala + 2 simulasi
  await expect(tabel.getByRole("link", { name: "S2" })).toHaveAttribute(
    "href",
    /\/simulasi\/.+\/hasil$/,
  );
  await expect(tabel.getByText("✗ Belum").first()).toBeVisible();
  await axe(page);
});

test("analisis: tema gelap lolos axe", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "smartens-tema", value: "gelap", url: baseURL! }]);
  await daftarPeserta(page, "analisis-gelap", 8);
  await selesaikanSimulasi(page, baseURL!);
  await page.goto("/analisis");
  await expect(page.locator("html")).toHaveAttribute("data-tema", "gelap");
  await expect(page.getByRole("img", { name: /^Grafik skor TIU\./ })).toBeVisible();
  await axe(page);
});
