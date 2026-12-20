import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { aktivitasHarian, kartu, lencanaPengguna, soal, topik, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { ringkasanDasbor } from "@/server/dasbor";
import { ulasKartu } from "@/server/kartu";
import { jawabLatihan } from "@/server/latihan";
import { mulaiSimulasi, selesaikanSimulasi, simpanJawaban } from "@/server/simulasi";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const a = { id: "peserta-a" };
const wit = { id: "peserta-wit" };
const UJI = { kuota: { TWK: 2, TIU: 2, TKP: 2 }, menit: 10 };

const aktivitas = async (userId: string) =>
  (await db.select().from(aktivitasHarian).where(eq(aktivitasHarian.userId, userId)))
    .map((r) => [r.tanggal, r.jumlahJawaban])
    .sort();

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: a.id, name: "Ani", email: "a@contoh.test" },
    { id: wit.id, name: "Wati", email: "w@contoh.test", timezone: "Asia/Jayapura" },
  ]);
  await imporKontenNyata(db);
  await db.update(soal).set({ status: "terverifikasi" });
  await db.delete(kartu);
  const [t] = await db.select({ id: topik.id }).from(topik).where(eq(topik.slug, "deret-angka"));
  await db
    .insert(kartu)
    .values({ id: "k-1", topikId: t.id, depan: "d", belakang: "b", contentHash: "1" });
}, 60_000);
afterAll(async () => tutup());

describe("aktivitas harian (dasar streak)", () => {
  it("ulasan kartu dicatat pada tanggal lokal pengguna", async () => {
    // 19 Des 16.30 UTC = 23.30 WIB (19 Des) = 01.30 WIT (20 Des)
    const t = new Date("2026-12-19T16:30:00Z");
    await ulasKartu(db, a, { kartuId: "k-1", hasil: "ulangi" }, t);
    await ulasKartu(db, wit, { kartuId: "k-1", hasil: "ulangi" }, t);
    expect(await aktivitas(a.id)).toEqual([["2026-12-19", 1]]);
    expect(await aktivitas(wit.id)).toEqual([["2026-12-20", 1]]);
  });

  it("simulasi selesai mencatat jumlah soal yang dijawab pada tanggal selesai", async () => {
    const mulai = new Date("2026-12-18T03:00:00Z");
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: mulai });
    for (const posisi of [0, 1, 2])
      await simpanJawaban(db, a, id, { posisi, pilihan: "A", ragu: false }, mulai);
    // Hasil baru dibuka 2 hari kemudian: tanggal aktivitas tetap = batas waktu sesi (18 Des)
    await selesaikanSimulasi(db, a, id, new Date("2026-12-20T03:00:00Z"));
    expect(await aktivitas(a.id)).toEqual([
      ["2026-12-18", 3],
      ["2026-12-19", 1],
    ]);
  });
});

describe("ringkasanDasbor", () => {
  it("streak, progres, simulasi terakhir, dan lencana tersimpan sekali", async () => {
    const sekarang = new Date("2026-12-20T05:00:00Z"); // 20 Des 12.00 WIB
    const s = (await db.select().from(soal).where(eq(soal.subtesKode, "TIU")))[0];
    await jawabLatihan(db, a, { soalId: s.id, pilihan: "A" }, sekarang);

    const d = await ringkasanDasbor(db, a, sekarang);
    expect(d.streak).toEqual({ saatIni: 3, terpanjang: 3, aktifHariIni: true });
    expect(d.zona).toBe("Asia/Jakarta");
    const tiu = d.progres.find((p) => p.subtes === "TIU")!;
    expect(tiu.dicoba).toBe(1);
    expect(tiu.total).toBeGreaterThan(1);
    expect(tiu.jumlahJawaban).toBe(1);
    expect(d.simulasiTerakhir).toMatchObject({ maks: 550, memenuhiUmum: expect.any(Boolean) });
    expect(d.statistik).toMatchObject({ soalDijawab: 4, simulasiSelesai: 1 });
    expect(d.statistik.topikDicoba).toBeGreaterThanOrEqual(1);

    const diraih = d.lencana.filter((l) => l.diraihPada).map((l) => l.kode);
    expect(diraih).toEqual(["langkah-pertama", "simulasi-pertama"]);
    expect(d.lencana.filter((l) => l.baru).map((l) => l.kode)).toEqual(diraih);
    expect(d.lencana.find((l) => l.kode === "soal-100")!.progres).toEqual({
      nilai: 4,
      target: 100,
    });

    // Dibuka lagi: tidak ada lencana "baru", waktu diraih tetap
    const lagi = await ringkasanDasbor(db, a, new Date("2026-12-21T05:00:00Z"));
    expect(lagi.lencana.some((l) => l.baru)).toBe(false);
    expect(lagi.lencana.find((l) => l.kode === "langkah-pertama")!.diraihPada).toEqual(sekarang);
    const baris = await db.select().from(lencanaPengguna).where(eq(lencanaPengguna.userId, a.id));
    expect(baris).toHaveLength(2);
    // 21 Des belum aktif, streak belum putus
    expect(lagi.streak).toEqual({ saatIni: 3, terpanjang: 3, aktifHariIni: false });
  });

  it("pengguna lain tidak melihat data orang lain; zona WIT dipakai", async () => {
    const d = await ringkasanDasbor(db, wit, new Date("2026-12-20T05:00:00Z"));
    expect(d.zona).toBe("Asia/Jayapura");
    expect(d.streak).toEqual({ saatIni: 1, terpanjang: 1, aktifHariIni: true });
    expect(d.simulasiTerakhir).toBeNull();
    expect(d.statistik.soalDijawab).toBe(0);
    expect(d.lencana.filter((l) => l.diraihPada)).toEqual([]);
  });
});
