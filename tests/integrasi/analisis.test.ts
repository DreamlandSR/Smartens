import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  jawabanLatihan,
  jawabanSimulasi,
  sesiSimulasi,
  soal,
  topik,
  user,
  type SkorSimulasi,
} from "@/db/schema";
import type { Db } from "@/db/types";
import { riwayatSkor, topikTerlemah } from "@/server/analisis";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const a = { id: "peserta-a" };
const b = { id: "peserta-b" };
const sekarang = new Date("2026-12-20T05:00:00Z");
const hariLalu = (n: number) => new Date(sekarang.getTime() - n * 86_400_000);

const skor = (twk: number, tiu: number, tkp: number, memenuhi: boolean): SkorSimulasi => ({
  perSubtes: {
    TWK: { skor: twk, maks: 150, jumlah: 30, dijawab: 30, kosong: 0, benar: twk / 5 },
    TIU: { skor: tiu, maks: 175, jumlah: 35, dijawab: 35, kosong: 0, benar: tiu / 5 },
    TKP: { skor: tkp, maks: 225, jumlah: 45, dijawab: 45, kosong: 0, benar: 0 },
  },
  total: twk + tiu + tkp,
  maks: 550,
  skema: [
    {
      kode: "umum",
      nama: "Kebutuhan umum",
      acuan: "x",
      memenuhi,
      syarat: [
        { kunci: "TWK", minimum: 65, nilai: twk, terpenuhi: twk >= 65 },
        { kunci: "TIU", minimum: 80, nilai: tiu, terpenuhi: tiu >= 80 },
        { kunci: "TKP", minimum: 166, nilai: tkp, terpenuhi: tkp >= 166 },
      ],
    },
  ],
});

async function sesi(
  userId: string,
  selesai: Date | null,
  s: SkorSimulasi | null,
  soalIds: string[] = [],
) {
  const [r] = await db
    .insert(sesiSimulasi)
    .values({
      userId,
      jenis: "skd",
      durasiMenit: 100,
      mulaiPada: new Date((selesai ?? sekarang).getTime() - 3600_000),
      batasPada: selesai ?? sekarang,
      selesaiPada: selesai,
      status: selesai ? "selesai" : "berjalan",
      soalIds,
      skor: s,
      snapshotPengaturan: {},
    })
    .returning({ id: sesiSimulasi.id });
  return r.id;
}

let soalDeret: { id: string; kunci: string | null }[];
let soalTkp: { id: string; opsi: { k: string; bobot?: number }[] }[];
let topikDeret: string;
let topikTkp: string;

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: a.id, name: "Ani", email: "a@contoh.test" },
    { id: b.id, name: "Budi", email: "b@contoh.test" },
  ]);
  await imporKontenNyata(db);
  const [t1] = await db.select().from(topik).where(eq(topik.slug, "deret-angka"));
  const [t2] = await db.select().from(topik).where(eq(topik.slug, "pelayanan-publik"));
  topikDeret = t1.id;
  topikTkp = t2.id;
  soalDeret = await db
    .select({ id: soal.id, kunci: soal.kunci })
    .from(soal)
    .where(eq(soal.topikId, topikDeret));
  soalTkp = await db
    .select({ id: soal.id, opsi: soal.opsi })
    .from(soal)
    .where(eq(soal.topikId, topikTkp));
}, 60_000);
afterAll(async () => tutup());

describe("riwayatSkor", () => {
  it("hanya sesi SKD selesai milik pengguna, urut lama → baru, ambang dari snapshot skor", async () => {
    await sesi(a.id, hariLalu(3), skor(60, 70, 150, false));
    await sesi(a.id, hariLalu(1), skor(80, 95, 170, true));
    await sesi(a.id, null, null); // berjalan → diabaikan
    await sesi(b.id, hariLalu(2), skor(100, 100, 200, true)); // milik orang lain
    const r = await riwayatSkor(db, a);
    expect(r.map((x) => x.perSubtes.TWK.skor)).toEqual([60, 80]);
    expect(r[1]).toMatchObject({
      total: 345,
      maksTotal: 550,
      memenuhiUmum: true,
      ambangUmum: { TWK: 65, TIU: 80, TKP: 166 },
      perSubtes: { TIU: { skor: 95, maks: 175 } },
    });
    expect(await riwayatSkor(db, a, 1)).toHaveLength(1);
    expect((await riwayatSkor(db, a, 1))[0].perSubtes.TWK.skor).toBe(80);
  });
});

describe("topikTerlemah", () => {
  it("menggabungkan latihan + simulasi selesai, 30 hari terakhir, minimal 5 jawaban", async () => {
    // Deret: 3 latihan benar + 1 latihan lama (31 hari, diabaikan)
    const [s0, s1, s2] = soalDeret;
    const s3 = s0;
    await db.insert(jawabanLatihan).values([
      ...[s0, s1, s2].map((s) => ({
        userId: a.id,
        soalId: s.id,
        pilihan: s.kunci!,
        skor: 5,
        dijawabPada: hariLalu(1),
      })),
      { userId: a.id, soalId: s3.id, pilihan: "A", skor: 0, dijawabPada: hariLalu(31) },
    ]);
    expect(await topikTerlemah(db, a, sekarang)).toEqual([]); // baru 3 jawaban

    // Simulasi selesai: 2 jawaban deret salah + 1 kosong (tidak dihitung)
    const salah = (k: string | null) => ["A", "B", "C", "D", "E"].find((h) => h !== k) as string;
    const idSesi = await sesi(a.id, hariLalu(2), skor(0, 0, 0, false));
    await db.insert(jawabanSimulasi).values([
      { sesiId: idSesi, posisi: 0, soalId: s3.id, pilihan: salah(s3.kunci) },
      { sesiId: idSesi, posisi: 1, soalId: s1.id, pilihan: salah(s1.kunci) },
      { sesiId: idSesi, posisi: 2, soalId: s2.id, pilihan: null },
      // TKP: 5 jawaban dengan bobot 1 (terendah)
      ...[0, 1, 0, 1, 0]
        .map((j) => soalTkp[j])
        .map((s, i) => ({
          sesiId: idSesi,
          posisi: 3 + i,
          soalId: s.id,
          pilihan: s.opsi.find((o) => o.bobot === 1)!.k,
        })),
    ]);
    // Simulasi milik orang lain tidak dihitung
    const lain = await sesi(b.id, hariLalu(1), skor(0, 0, 0, false));
    await db
      .insert(jawabanSimulasi)
      .values({ sesiId: lain, posisi: 0, soalId: s0.id, pilihan: s0.kunci });

    const r = await topikTerlemah(db, a, sekarang);
    expect(r).toEqual([
      {
        topikId: topikTkp,
        jumlah: 5,
        persen: 20,
        nama: expect.any(String),
        slug: "pelayanan-publik",
        subtes: "TKP",
      },
      {
        topikId: topikDeret,
        jumlah: 5,
        persen: 60,
        nama: expect.any(String),
        slug: "deret-angka",
        subtes: "TIU",
      },
    ]);
    expect(await topikTerlemah(db, b, sekarang)).toEqual([]);
  });

  it("jawaban simulasi yang sudah lewat 30 hari tidak dihitung", async () => {
    await db
      .update(sesiSimulasi)
      .set({ selesaiPada: hariLalu(40) })
      .where(and(eq(sesiSimulasi.userId, a.id), inArray(sesiSimulasi.status, ["selesai"])));
    expect(await topikTerlemah(db, a, sekarang)).toEqual([]);
  });
});
