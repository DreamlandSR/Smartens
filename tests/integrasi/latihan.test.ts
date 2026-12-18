import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { aktivitasHarian, jawabanLatihan, laporanSoal, soal, topik, user } from "@/db/schema";
import type { Db } from "@/db/types";
import {
  ambilTopikLatihan,
  daftarTopikLatihan,
  jawabLatihan,
  laporkanSoal,
  soalLatihanBerikutnya,
} from "@/server/latihan";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const a = { id: "peserta-a" };
const b = { id: "peserta-b" };
let topikBerhitung: string;

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: a.id, name: "Ani", email: "a@contoh.test" },
    { id: b.id, name: "Budi", email: "b@contoh.test", timezone: "Asia/Jayapura" },
  ]);
  await imporKontenNyata(db);
  const t = await ambilTopikLatihan(db, "TIU", "berhitung");
  topikBerhitung = t!.id;
}, 60_000);
afterAll(async () => tutup());

const soalTopik = () => db.select().from(soal).where(eq(soal.topikId, topikBerhitung));

describe("daftar & topik", () => {
  it("topik resmi TWK/TIU/TKP dengan jumlah soal", async () => {
    const d = await daftarTopikLatihan(db, a);
    expect(new Set(d.map((t) => t.subtes))).toEqual(new Set(["TWK", "TIU", "TKP"]));
    expect(d.reduce((n, t) => n + t.total, 0)).toBe(30);
    expect(d.every((t) => t.dijawab === 0)).toBe(true);
  });
  it("topik tidak dikenal / SKB → null", async () => {
    expect(await ambilTopikLatihan(db, "TIU", "tidak-ada")).toBeNull();
    expect(await ambilTopikLatihan(db, "TWK", "berhitung")).toBeNull();
  });
});

describe("soal berikutnya", () => {
  it("tanpa kunci, bobot, atau pembahasan", async () => {
    const s = (await soalLatihanBerikutnya(db, a, { topikId: topikBerhitung }))!;
    expect(s).not.toHaveProperty("kunci");
    expect(s).not.toHaveProperty("pembahasan");
    expect(s.opsi.every((o) => Object.keys(o).sort().join() === "k,teks")).toBe(true);
    expect(JSON.stringify(s)).not.toMatch(/bobot|langkah|kunci/);
  });

  it("filter kesulitan; soal ditolak dan topik tanpa soal tidak tampil", async () => {
    const semua = await soalTopik();
    const k = semua[0].kesulitan;
    const s = (await soalLatihanBerikutnya(db, a, { topikId: topikBerhitung, kesulitan: k }))!;
    expect(s.kesulitan).toBe(k);
    await db.update(soal).set({ status: "ditolak" }).where(eq(soal.topikId, topikBerhitung));
    expect(await soalLatihanBerikutnya(db, a, { topikId: topikBerhitung })).toBeNull();
    await db.update(soal).set({ status: "perlu_ditinjau" }).where(eq(soal.topikId, topikBerhitung));
    const [kosong] = await db.select().from(topik).where(eq(topik.slug, "figural"));
    if (kosong) expect(await soalLatihanBerikutnya(db, a, { topikId: kosong.id })).toBeNull();
  });

  it("mendahulukan soal yang belum dijawab pengguna ini", async () => {
    const semua = await soalTopik();
    const [pertama, ...sisa] = semua;
    await jawabLatihan(db, a, { soalId: pertama.id, pilihan: "A" });
    for (let i = 0; i < 10; i++) {
      const s = (await soalLatihanBerikutnya(db, a, { topikId: topikBerhitung }))!;
      expect(s.id).not.toBe(pertama.id);
      expect(s.sudahPernah).toBe(false);
    }
    // Pengguna lain tidak terpengaruh riwayat a
    const ids = new Set<string>();
    for (let i = 0; i < 30; i++)
      ids.add((await soalLatihanBerikutnya(db, b, { topikId: topikBerhitung }))!.id);
    expect(ids.size).toBeGreaterThan(1);
    // Semua sudah dijawab → tetap ada soal, ditandai sudah pernah
    for (const s of sisa) await jawabLatihan(db, a, { soalId: s.id, pilihan: "A" });
    const ulang = (await soalLatihanBerikutnya(db, a, { topikId: topikBerhitung }))!;
    expect(ulang.sudahPernah).toBe(true);
  });

  it("kecuali: soal yang baru tampil dihindari", async () => {
    const semua = await soalTopik();
    const kecuali = semua.slice(1).map((s) => s.id);
    const s = (await soalLatihanBerikutnya(db, b, { topikId: topikBerhitung, kecuali }))!;
    expect(s.id).toBe(semua[0].id);
  });
});

describe("jawab", () => {
  it("pilihan tunggal: skor 5/0, kunci & pembahasan dikembalikan, tercatat", async () => {
    const [s] = await soalTopik();
    const salah = (["A", "B", "C", "D", "E"] as const).find((k) => k !== s.kunci)!;
    const h1 = await jawabLatihan(db, b, { soalId: s.id, pilihan: s.kunci as "A" });
    const h2 = await jawabLatihan(db, b, { soalId: s.id, pilihan: salah });
    expect([h1.skor, h1.benar, h2.skor, h2.benar]).toEqual([5, true, 0, false]);
    expect(h1.kunci).toBe(s.kunci);
    expect(h1.pembahasan.langkah.length).toBeGreaterThan(0);
    const rows = await db
      .select()
      .from(jawabanLatihan)
      .where(and(eq(jawabanLatihan.userId, b.id), eq(jawabanLatihan.soalId, s.id)));
    expect(rows.map((r) => r.skor).sort()).toEqual([0, 5]);
  });

  it("TKP: skor = bobot, alasan bobot ikut", async () => {
    const [t] = await db.select().from(soal).where(eq(soal.subtesKode, "TKP")).limit(1);
    const o = t.opsi.find((x) => x.bobot === 3)!;
    const h = await jawabLatihan(db, b, { soalId: t.id, pilihan: o.k });
    expect(h.skor).toBe(3);
    expect(h.benar).toBe(false);
    expect(Object.keys(h.pembahasan.alasanBobot ?? {})).toHaveLength(5);
  });

  it("aktivitas harian per tanggal zona waktu pengguna, bertambah", async () => {
    const [s] = await soalTopik();
    const malam = new Date("2026-06-30T16:30:00Z"); // 23.30 WIB 30 Jun, 01.30 WIT 1 Jul
    await jawabLatihan(db, a, { soalId: s.id, pilihan: "A" }, malam);
    await jawabLatihan(db, a, { soalId: s.id, pilihan: "B" }, malam);
    await jawabLatihan(db, b, { soalId: s.id, pilihan: "A" }, malam);
    const [ha] = await db
      .select()
      .from(aktivitasHarian)
      .where(and(eq(aktivitasHarian.userId, a.id), eq(aktivitasHarian.tanggal, "2026-06-30")));
    expect(ha.jumlahJawaban).toBe(2);
    const [hb] = await db
      .select()
      .from(aktivitasHarian)
      .where(and(eq(aktivitasHarian.userId, b.id), eq(aktivitasHarian.tanggal, "2026-07-01")));
    expect(hb.jumlahJawaban).toBe(1);
  });

  it("input tidak valid / soal ditolak → galat", async () => {
    const [s] = await soalTopik();
    await expect(jawabLatihan(db, a, { soalId: s.id, pilihan: "F" as "A" })).rejects.toThrow();
    await db.update(soal).set({ status: "ditolak" }).where(eq(soal.id, s.id));
    await expect(jawabLatihan(db, a, { soalId: s.id, pilihan: "A" })).rejects.toThrow(
      "tidak tersedia",
    );
    await db.update(soal).set({ status: "perlu_ditinjau" }).where(eq(soal.id, s.id));
  });
});

describe("laporkan soal", () => {
  it("masuk antrean admin; satu laporan terbuka per pengguna per soal", async () => {
    const [s] = await soalTopik();
    await expect(laporkanSoal(db, a, { soalId: s.id, alasan: "ok" })).rejects.toThrow();
    expect(await laporkanSoal(db, a, { soalId: s.id, alasan: "Kunci tampaknya salah" })).toEqual({
      baru: true,
    });
    expect(await laporkanSoal(db, a, { soalId: s.id, alasan: "Laporan kedua" })).toEqual({
      baru: false,
    });
    expect(await laporkanSoal(db, b, { soalId: s.id, alasan: "Opsi C dan D sama" })).toEqual({
      baru: true,
    });
    const l = await db.select().from(laporanSoal).where(eq(laporanSoal.soalId, s.id));
    expect(l).toHaveLength(2);
  });
});
