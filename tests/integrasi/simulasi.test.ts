import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sesiSimulasi, soal, user } from "@/db/schema";
import type { Db } from "@/db/types";
import {
  ambilHasil,
  ambilSesi,
  cekStok,
  GalatSimulasi,
  mulaiSimulasi,
  riwayatSimulasi,
  selesaikanSimulasi,
  simpanJawaban,
  type SesiKlien,
} from "@/server/simulasi";
import { jawabLatihan, soalLatihanBerikutnya } from "@/server/latihan";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const a = { id: "sim-a" };
const b = { id: "sim-b" };
const UJI = { kuota: { TWK: 5, TIU: 5, TKP: 5 }, menit: 10 };
const T0 = new Date("2026-12-18T01:00:00Z");
const menit = (m: number) => new Date(T0.getTime() + m * 60_000);

const galat = async (p: Promise<unknown>, kode: string, status: number) => {
  const e = await p.then(
    () => null,
    (x: unknown) => x,
  );
  expect(e).toBeInstanceOf(GalatSimulasi);
  expect(e).toMatchObject({ kode, status });
  return e as GalatSimulasi;
};

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: a.id, name: "Ani", email: "sa@contoh.test" },
    { id: b.id, name: "Budi", email: "sb@contoh.test" },
  ]);
  await imporKontenNyata(db);
}, 60_000);
afterAll(async () => tutup());
beforeEach(async () => {
  await db.delete(sesiSimulasi);
  await db.update(soal).set({ status: "terverifikasi" });
});

describe("mulai", () => {
  it("hanya soal terverifikasi; stok kurang → 422 dengan rincian", async () => {
    await db.update(soal).set({ status: "perlu_ditinjau" });
    const e = await galat(mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI }), "stok-kurang", 422);
    expect(e.detail).toEqual({
      kekurangan: [
        { subtes: "TWK", butuh: 5, tersedia: 0 },
        { subtes: "TIU", butuh: 5, tersedia: 0 },
        { subtes: "TKP", butuh: 5, tersedia: 0 },
      ],
    });
    expect(await db.select().from(sesiSimulasi)).toHaveLength(0);
  });

  it("komposisi resmi 30/35/45 dengan 30 soal → stok kurang; cekStok melaporkan", async () => {
    const c = await cekStok(db, a, { jenis: "skd" });
    expect(c).toMatchObject({ cukup: false, jumlahSoal: 110, durasiMenit: 100 });
    expect((await cekStok(db, a, { jenis: "skd", durasi: "diperpanjang" })).durasiMenit).toBe(130);
    await galat(mulaiSimulasi(db, a, { jenis: "skd" }), "stok-kurang", 422);
  });

  it("membuat sesi: urut TWK→TIU→TKP, batas = mulai + durasi, snapshot tersimpan", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    const [s] = await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, id));
    expect(s.soalIds).toHaveLength(15);
    expect(s.batasPada).toEqual(menit(10));
    expect((s.snapshotPengaturan as { skd: { komposisi: unknown } }).skd.komposisi).toEqual({
      TWK: 30,
      TIU: 35,
      TKP: 45,
    });
    const k = (await ambilSesi(db, a, id, menit(1))) as SesiKlien;
    expect(k.soal.map((x) => x.subtes)).toEqual([
      ...Array(5).fill("TWK"),
      ...Array(5).fill("TIU"),
      ...Array(5).fill("TKP"),
    ]);
  });

  it("satu sesi berjalan per pengguna (409 + id); pengguna lain boleh", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    const e = await galat(
      mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: menit(1) }),
      "sesi-berjalan",
      409,
    );
    expect(e.detail).toEqual({ id });
    await expect(
      mulaiSimulasi(db, b, { jenis: "skd" }, { uji: UJI, sekarang: menit(1) }),
    ).resolves.toHaveProperty("id");
  });

  it("dua permintaan mulai serentak → tepat satu sesi", async () => {
    const r = await Promise.allSettled([
      mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 }),
      mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 }),
    ]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.userId, a.id))).toHaveLength(
      1,
    );
  });

  it("sesi lama yang lewat waktu difinalkan otomatis lalu sesi baru boleh dimulai", async () => {
    const lama = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    const baru = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: menit(11) });
    expect(baru.id).not.toBe(lama.id);
    const [s] = await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, lama.id));
    expect(s.status).toBe("selesai");
    expect(s.selesaiPada).toEqual(menit(10)); // dicatat pada batas, bukan saat diakses
  });

  it("soal yang sudah dilihat di simulasi sebelumnya tidak dipakai lagi selama stok cukup", async () => {
    const s1 = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    await selesaikanSimulasi(db, a, s1.id, menit(1));
    const s2 = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: menit(2) });
    const [x, y] = await Promise.all(
      [s1.id, s2.id].map(
        async (id) =>
          (await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, id)))[0].soalIds,
      ),
    );
    expect(x.filter((i) => y.includes(i))).toEqual([]);
  });
});

describe("ambil (tanpa kunci) & IDOR", () => {
  it("tidak memuat kunci, bobot, atau pembahasan", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    const k = await ambilSesi(db, a, id, menit(1));
    const json = JSON.stringify(k);
    expect(json).not.toMatch(/"kunci"|"bobot"|"pembahasan"|"langkah"|"alasanBobot"/);
    expect(k).toMatchObject({ status: "berjalan", sekarangServer: menit(1), batasPada: menit(10) });
  });

  it("sesi orang lain / id asal → 404 di semua operasi", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    await galat(ambilSesi(db, b, id, menit(1)), "tidak-ditemukan", 404);
    await galat(
      simpanJawaban(db, b, id, { posisi: 0, pilihan: "A" }, menit(1)),
      "tidak-ditemukan",
      404,
    );
    await galat(selesaikanSimulasi(db, b, id, menit(1)), "tidak-ditemukan", 404);
    await galat(ambilSesi(db, a, "bukan-uuid"), "tidak-ditemukan", 404);
    await galat(ambilSesi(db, a, crypto.randomUUID()), "tidak-ditemukan", 404);
    const [s] = await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, id));
    expect(s.status).toBe("berjalan");
  });
});

describe("jawaban & batas waktu", () => {
  it("simpan, ubah, ragu, kosongkan; tersimpan dan terbaca lagi", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    await simpanJawaban(db, a, id, { posisi: 0, pilihan: "A" }, menit(1));
    await simpanJawaban(db, a, id, { posisi: 0, pilihan: "C", ragu: true }, menit(2));
    await simpanJawaban(db, a, id, { posisi: 3, pilihan: "B" }, menit(2));
    await simpanJawaban(db, a, id, { posisi: 3, pilihan: null, ragu: true }, menit(3));
    const k = (await ambilSesi(db, a, id, menit(4))) as SesiKlien;
    expect(k.soal[0]).toMatchObject({ pilihan: "C", ragu: true });
    expect(k.soal[3]).toMatchObject({ pilihan: null, ragu: true });
    expect(k.soal[1]).toMatchObject({ pilihan: null, ragu: false });
  });

  it("posisi di luar jumlah soal / pilihan tidak valid ditolak", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    await galat(
      simpanJawaban(db, a, id, { posisi: 15, pilihan: "A" }, menit(1)),
      "posisi-tidak-valid",
      422,
    );
    await expect(
      simpanJawaban(db, a, id, { posisi: 0, pilihan: "F" as "A" }, menit(1)),
    ).rejects.toThrow();
  });

  it("diterima sampai batas + 30 dtk; setelahnya ditolak dan sesi difinalkan", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    const batas = menit(10).getTime();
    await simpanJawaban(db, a, id, { posisi: 0, pilihan: "A" }, new Date(batas + 30_000));
    await galat(
      simpanJawaban(db, a, id, { posisi: 1, pilihan: "A" }, new Date(batas + 30_001)),
      "waktu-habis",
      409,
    );
    const [s] = await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, id));
    expect(s.status).toBe("selesai");
    expect(s.skor!.perSubtes.TWK.dijawab).toBe(1);
    await galat(
      simpanJawaban(db, a, id, { posisi: 1, pilihan: "A" }, menit(9)),
      "sudah-selesai",
      409,
    );
  });

  it("diakses setelah lewat batas → difinalkan otomatis", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    const k = await ambilSesi(db, a, id, menit(20));
    expect(k.status).toBe("selesai");
    expect(k).toHaveProperty("skor.total", 0);
  });
});

describe("selesai", () => {
  it("skor dihitung dari kunci/bobot; idempoten (selesai ganda & serentak)", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    const [s] = await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, id));
    const daftar = await db.select().from(soal);
    const peta = new Map(daftar.map((x) => [x.id, x]));
    // Jawab benar semua TWK/TIU; TKP pilih bobot 3
    for (const [posisi, sid] of s.soalIds.entries()) {
      const x = peta.get(sid)!;
      const pilihan = (x.kunci ?? x.opsi.find((o) => o.bobot === 3)!.k) as "A";
      await simpanJawaban(db, a, id, { posisi, pilihan }, menit(1));
    }
    const [h1, h2] = await Promise.all([
      selesaikanSimulasi(db, a, id, menit(2)),
      selesaikanSimulasi(db, a, id, menit(2)),
    ]);
    expect([h1.sudahSelesai, h2.sudahSelesai].sort()).toEqual([false, true]);
    expect(h1.skor).toEqual(h2.skor);
    expect(h1.skor.perSubtes.TWK).toMatchObject({ skor: 25, benar: 5, maks: 150 });
    expect(h1.skor.perSubtes.TKP).toMatchObject({ skor: 15, benar: 0 });
    expect(h1.skor.total).toBe(65);
    expect(h1.skor.skema.map((x) => x.kode)).toEqual([
      "umum",
      "cumlaude-diaspora",
      "disabilitas-papua",
    ]);
    const h3 = await selesaikanSimulasi(db, a, id, menit(5));
    expect(h3).toEqual({ skor: h1.skor, sudahSelesai: true });
    const [akhir] = await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, id));
    expect(akhir.selesaiPada).toEqual(menit(2));
  });

  it("riwayat hanya milik sendiri, terbaru dulu", async () => {
    const s1 = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    await selesaikanSimulasi(db, a, s1.id, menit(1));
    await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: menit(2) });
    await mulaiSimulasi(db, b, { jenis: "skd" }, { uji: UJI, sekarang: menit(2) });
    const r = await riwayatSimulasi(db, a, menit(3));
    expect(r.map((x) => x.status)).toEqual(["berjalan", "selesai"]);
  });
});

describe("hasil", () => {
  it("null selama berjalan; setelah selesai memuat kunci, pembahasan, pilihan, skor per soal; IDOR 404", async () => {
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: UJI, sekarang: T0 });
    expect(await ambilHasil(db, a, id, menit(1))).toBeNull();
    await simpanJawaban(db, a, id, { posisi: 0, pilihan: "A", ragu: true }, menit(1));
    await galat(ambilHasil(db, b, id, menit(1)), "tidak-ditemukan", 404);
    // Lewat waktu → difinalkan otomatis saat hasil dibuka
    const h = (await ambilHasil(db, a, id, menit(30)))!;
    expect(h.soal).toHaveLength(15);
    expect(h.soal[0]).toMatchObject({ pilihan: "A", ragu: true });
    expect(h.soal[0].pembahasan.langkah.length).toBeGreaterThan(0);
    const total = h.soal.reduce((n, x) => n + x.skor, 0);
    expect(total).toBe(h.skor.total);
    expect(h.soal.filter((x) => x.subtes !== "TKP").every((x) => x.kunci)).toBe(true);
  });
});

describe("kunci simulasi tidak bocor lewat latihan", () => {
  it("soal di sesi berjalan tidak muncul & tidak bisa dijawab di latihan; setelah selesai boleh", async () => {
    // Kuota = seluruh stok TKP topik pertama agar pasti semuanya terpakai di sesi
    const [s0] = await db.select().from(soal).where(eq(soal.subtesKode, "TKP")).limit(1);
    const stokTopik = await db.select().from(soal).where(eq(soal.topikId, s0.topikId!));
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji: { kuota: { TKP: 10 } } });
    const [sesi] = await db.select().from(sesiSimulasi).where(eq(sesiSimulasi.id, id));
    expect(stokTopik.every((x) => sesi.soalIds.includes(x.id))).toBe(true);

    expect(await soalLatihanBerikutnya(db, a, { topikId: s0.topikId! })).toBeNull();
    await expect(jawabLatihan(db, a, { soalId: s0.id, pilihan: "A" })).rejects.toThrow(
      "tidak tersedia",
    );
    // Pengguna lain tidak terpengaruh
    expect(await soalLatihanBerikutnya(db, b, { topikId: s0.topikId! })).not.toBeNull();

    await selesaikanSimulasi(db, a, id);
    expect(await soalLatihanBerikutnya(db, a, { topikId: s0.topikId! })).not.toBeNull();
    await expect(jawabLatihan(db, a, { soalId: s0.id, pilihan: "A" })).resolves.toHaveProperty(
      "kunci",
    );
  });
});
