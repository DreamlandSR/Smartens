import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { kartu, materi, topik, ulasanKartu, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { antreanKartu, ringkasanKartu, ulasKartu } from "@/server/kartu";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
let topikDeret: string;
let topikLain: string;
const a = { id: "peserta-a" };
const b = { id: "peserta-b" };
// 19 Des 2026 22.30 WIB
const sekarang = new Date("2026-12-19T15:30:00Z");
const jam = (n: number) => new Date(sekarang.getTime() + n * 3600_000);

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: a.id, name: "Ani", email: "a@contoh.test" },
    { id: b.id, name: "Budi", email: "b@contoh.test", timezone: "Asia/Jayapura" },
  ]);
  await imporKontenNyata(db);
  // Data kartu uji sendiri, agar tes tidak bergantung pada isi content/materi.
  await db.delete(kartu);
  await db.delete(materi);
  const [t1] = await db.select({ id: topik.id }).from(topik).where(eq(topik.slug, "deret-angka"));
  const [t2] = await db.select({ id: topik.id }).from(topik).where(eq(topik.slug, "nasionalisme"));
  topikDeret = t1.id;
  topikLain = t2.id;
  await db.insert(kartu).values([
    { id: "k-1", topikId: topikDeret, depan: "d1", belakang: "b1", contentHash: "1" },
    { id: "k-2", topikId: topikDeret, depan: "d2", belakang: "b2", contentHash: "2" },
    { id: "k-3", topikId: topikLain, depan: "d3", belakang: "b3", contentHash: "3" },
  ]);
}, 60_000);
afterAll(async () => tutup());
beforeEach(async () => {
  await db.delete(ulasanKartu);
});

const ids = (l: { id: string }[]) => l.map((k) => k.id).sort();

describe("antrean & ringkasan", () => {
  it("awal: semua kartu baru; filter topik", async () => {
    expect(ids(await antreanKartu(db, a, {}, sekarang))).toEqual(["k-1", "k-2", "k-3"]);
    expect(ids(await antreanKartu(db, a, { topikId: topikDeret }, sekarang))).toEqual([
      "k-1",
      "k-2",
    ]);
    expect(await ringkasanKartu(db, a, {}, sekarang)).toEqual({ total: 3, jatuhTempo: 0, baru: 3 });
    expect(await ringkasanKartu(db, a, { topikId: topikLain }, sekarang)).toEqual({
      total: 1,
      jatuhTempo: 0,
      baru: 1,
    });
  });

  it("hafal menyembunyikan kartu sampai jatuh tempo (00.00 lokal besok)", async () => {
    const r = await ulasKartu(db, a, { kartuId: "k-1", hasil: "hafal" }, sekarang);
    expect(r).toEqual({ kotak: 1, jatuhTempo: new Date("2026-12-19T17:00:00Z") });
    expect(ids(await antreanKartu(db, a, {}, sekarang))).toEqual(["k-2", "k-3"]);
    // 20 Des 00.30 WIB: jatuh tempo, dan tampil sebelum kartu baru
    const besok = jam(3);
    const antrean = await antreanKartu(db, a, {}, besok);
    expect(antrean[0]).toMatchObject({ id: "k-1", kotak: 1 });
    expect(await ringkasanKartu(db, a, {}, besok)).toEqual({ total: 3, jatuhTempo: 1, baru: 2 });
  });

  it("naik kotak 1→5 dengan jeda 1/2/4/8/16 hari; ulangi kembali ke kotak 1", async () => {
    let t = sekarang;
    const kotak: number[] = [];
    const jeda: number[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await ulasKartu(db, a, { kartuId: "k-2", hasil: "hafal" }, t);
      kotak.push(r.kotak);
      jeda.push(Math.round((r.jatuhTempo.getTime() - t.getTime()) / 86_400_000));
      t = new Date(r.jatuhTempo.getTime() + 60_000);
    }
    expect(kotak).toEqual([1, 2, 3, 4, 5, 5]);
    // Dari 22.30 → 00.00 lokal, jadi selisih dibulatkan ke jumlah hari jeda.
    expect(jeda).toEqual([0, 2, 4, 8, 16, 16]);
    const u = await ulasKartu(db, a, { kartuId: "k-2", hasil: "ulangi" }, t);
    expect(u).toEqual({ kotak: 1, jatuhTempo: t });
    expect((await antreanKartu(db, a, {}, t)).find((k) => k.id === "k-2")?.kotak).toBe(1);
  });

  it("ulasan milik pengguna lain tidak terpengaruh; zona waktu pengguna dipakai", async () => {
    await ulasKartu(db, a, { kartuId: "k-3", hasil: "hafal" }, sekarang);
    expect(ids(await antreanKartu(db, b, {}, sekarang))).toEqual(["k-1", "k-2", "k-3"]);
    // Budi (WIT): 15.30 UTC sudah 20 Des 00.30 → jatuh tempo 21 Des 00.00 WIT
    const r = await ulasKartu(db, b, { kartuId: "k-3", hasil: "hafal" }, sekarang);
    expect(r.jatuhTempo).toEqual(new Date("2026-12-20T15:00:00Z"));
    const baris = await db.select().from(ulasanKartu).where(eq(ulasanKartu.kartuId, "k-3"));
    expect(baris).toHaveLength(2);
  });

  it("kartu tidak ada / input tidak valid ditolak", async () => {
    await expect(ulasKartu(db, a, { kartuId: "tidak-ada", hasil: "hafal" })).rejects.toThrow(
      "Kartu tidak ditemukan",
    );
    await expect(ulasKartu(db, a, { kartuId: "k-1", hasil: "lupa" as "hafal" })).rejects.toThrow();
  });

  it("batas antrean", async () => {
    expect(await antreanKartu(db, a, { batas: 2 }, sekarang)).toHaveLength(2);
  });
});
