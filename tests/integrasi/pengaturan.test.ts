import { afterAll, beforeAll, expect, it } from "vitest";
import { seedDasar } from "@/db/seed";
import type { Db } from "@/db/types";
import { muatKontenDasar } from "@/lib/content/muat";
import { evaluasiAmbangBatas } from "@/lib/penilaian/skor";
import { ambilSnapshotSeleksi } from "@/server/pengaturan";
import { buatDbUji } from "../bantuan/db-uji";

let db: Db;
let tutup: () => Promise<void>;
beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
}, 60_000);
afterAll(async () => tutup());

it("tanpa seed → galat jelas; setelah seed → snapshot Kepmen 674/2026", async () => {
  await expect(ambilSnapshotSeleksi(db)).rejects.toThrow(/db:seed/);
  const { kisiKisi, seleksi } = await muatKontenDasar();
  await seedDasar(db, kisiKisi, seleksi);
  const s = await ambilSnapshotSeleksi(db);
  expect(s.skd).toMatchObject({ durasiMenit: 100, komposisi: { TWK: 30, TIU: 35, TKP: 45 } });
  expect(s.skb).toMatchObject({
    durasiMenit: 90,
    jumlahSoalDominanHitung: 80,
    jumlahSoalLainnya: 100,
  });
  const h = evaluasiAmbangBatas({ TWK: 65, TIU: 80, TKP: 166, total: 311 }, s.skd.skemaAmbangBatas);
  expect(h.map((x) => [x.kode, x.memenuhi])).toEqual([
    ["umum", true],
    ["cumlaude-diaspora", false],
    ["disabilitas-papua", true],
  ]);
});
