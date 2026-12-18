import { expect, test, type Page } from "@playwright/test";
import { E2E } from "./data-uji";

async function daftar(page: Page, label: string) {
  const unik = `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `10.0.4.${Math.floor(Math.random() * 250) + 1}`,
  });
  await page.goto(`/daftar?kode=${E2E.undangan}`);
  await page.getByLabel("Nama panggilan", { exact: true }).fill("Peserta Sim");
  await page.getByLabel("Email", { exact: true }).fill(`${unik}@contoh.test`);
  await page.getByLabel("Kata sandi", { exact: true }).fill(E2E.sandiPeserta);
  await page.getByLabel("Ulangi kata sandi").fill(E2E.sandiPeserta);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page).toHaveURL(/\/beranda$/);
}

test("API simulasi: otorisasi, mulai, tanpa kunci, jawaban, selesai idempoten", async ({
  page,
  browser,
  baseURL,
  isMobile,
}) => {
  test.skip(isMobile, "API cukup diuji sekali");
  const asal = { origin: baseURL! };

  // Belum masuk → 401
  const anon = await browser.newContext({ baseURL });
  expect((await anon.request.get("/api/simulasi")).status()).toBe(401);

  await daftar(page, "api-sim");
  const r = page.request;

  // Tanpa Origin (mis. permintaan lintas situs) → 403
  expect((await r.post("/api/simulasi", { data: { jenis: "skd" } })).status()).toBe(403);
  expect(
    (
      await r.post("/api/simulasi", {
        data: { jenis: "skd" },
        headers: { origin: "https://jahat.test" },
      })
    ).status(),
  ).toBe(403);
  // Input tidak valid → 422
  expect((await r.post("/api/simulasi", { data: { jenis: "xyz" }, headers: asal })).status()).toBe(
    422,
  );

  const mulai = await r.post("/api/simulasi", { data: { jenis: "skd" }, headers: asal });
  expect(mulai.status()).toBe(201);
  const { id } = await mulai.json();

  const lagi = await r.post("/api/simulasi", { data: { jenis: "skd" }, headers: asal });
  expect(lagi.status()).toBe(409);
  expect(await lagi.json()).toMatchObject({ galat: "sesi-berjalan", detail: { id } });

  const g = await r.get(`/api/simulasi/${id}`);
  expect(g.status()).toBe(200);
  expect(g.headers()["cache-control"]).toContain("no-store");
  const teks = await g.text();
  expect(teks).not.toMatch(/"kunci"|"bobot"|"pembahasan"|"langkah"/);
  const sesi = JSON.parse(teks);
  expect(sesi.soal).toHaveLength(6);
  expect(sesi.soal.map((s: { subtes: string }) => s.subtes)).toEqual([
    "TWK",
    "TWK",
    "TIU",
    "TIU",
    "TKP",
    "TKP",
  ]);
  expect(new Date(sesi.batasPada).getTime() - new Date(sesi.mulaiPada).getTime()).toBe(
    E2E.simulasiUji.menit * 60_000,
  );

  const put = await r.put(`/api/simulasi/${id}/jawaban`, {
    data: { posisi: 0, pilihan: "B", ragu: true },
    headers: asal,
  });
  expect(put.status()).toBe(200);
  expect(
    (
      await r.put(`/api/simulasi/${id}/jawaban`, {
        data: { posisi: 99, pilihan: "A" },
        headers: asal,
      })
    ).status(),
  ).toBe(422);
  expect((await (await r.get(`/api/simulasi/${id}`)).json()).soal[0]).toMatchObject({
    pilihan: "B",
    ragu: true,
  });

  // Pengguna lain → 404 (IDOR)
  const lain = await browser.newPage({ baseURL });
  await daftar(lain, "api-sim-lain");
  expect((await lain.request.get(`/api/simulasi/${id}`)).status()).toBe(404);
  expect(
    (
      await lain.request.put(`/api/simulasi/${id}/jawaban`, {
        data: { posisi: 0, pilihan: "A" },
        headers: asal,
      })
    ).status(),
  ).toBe(404);
  expect((await lain.request.post(`/api/simulasi/${id}/selesai`, { headers: asal })).status()).toBe(
    404,
  );

  // Selesai ganda → skor sama
  const s1 = await (await r.post(`/api/simulasi/${id}/selesai`, { headers: asal })).json();
  const s2 = await (await r.post(`/api/simulasi/${id}/selesai`, { headers: asal })).json();
  expect(s1.skor).toEqual(s2.skor);
  expect([s1.sudahSelesai, s2.sudahSelesai]).toEqual([false, true]);
  expect(s1.skor.skema).toHaveLength(3);

  const telat = await r.put(`/api/simulasi/${id}/jawaban`, {
    data: { posisi: 1, pilihan: "A" },
    headers: asal,
  });
  expect(telat.status()).toBe(409);
  expect((await (await r.get(`/api/simulasi/${id}`)).json()).status).toBe("selesai");
  const riwayat = await (await r.get("/api/simulasi")).json();
  expect(riwayat).toHaveLength(1);
  await anon.close();
});
