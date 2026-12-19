import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditLog, kartu, materi, topik, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { GalatAkses } from "@/server/akses";
import {
  ambilMateriTopik,
  daftarMateriAdmin,
  daftarTopikBelajar,
  setujuiMateri,
} from "@/server/belajar";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
let materiId: string;
let topikDeret: string;
const admin = { id: "admin-1", role: "admin" as const };
const peserta = { id: "peserta-1", role: "peserta" as const };

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: admin.id, name: "Admin", email: "admin@contoh.test", role: "admin" },
    { id: peserta.id, name: "Ani", email: "ani@contoh.test" },
  ]);
  await imporKontenNyata(db);
  // Data materi uji sendiri, agar tes tidak bergantung pada isi content/materi.
  await db.delete(kartu);
  await db.delete(materi);
  const [t] = await db.select({ id: topik.id }).from(topik).where(eq(topik.slug, "deret-angka"));
  topikDeret = t.id;
  const [m] = await db
    .insert(materi)
    .values({
      topikId: t.id,
      ringkasan: "## Konsep\n\nSelisih.",
      versiSederhana: "Jarak.",
      contentHash: "h",
    })
    .returning({ id: materi.id });
  materiId = m.id;
  await db.insert(kartu).values([
    { id: "kartu-uji-01", topikId: t.id, depan: "a", belakang: "b", contentHash: "h1" },
    { id: "kartu-uji-02", topikId: t.id, depan: "c", belakang: "d", contentHash: "h2" },
  ]);
}, 60_000);
afterAll(async () => tutup());

describe("peserta", () => {
  it("daftar topik resmi TWK/TIU/TKP dengan status materi dan jumlah kartu", async () => {
    const d = await daftarTopikBelajar(db);
    expect(new Set(d.map((t) => t.subtes))).toEqual(new Set(["TWK", "TIU", "TKP"]));
    const deret = d.find((t) => t.id === topikDeret)!;
    expect(deret).toMatchObject({ statusMateri: "draf", jumlahKartu: 2 });
    expect(d.filter((t) => t.statusMateri !== null)).toHaveLength(1);
  });

  it("materi topik: ringkasan, versi sederhana, jumlah soal latihan", async () => {
    const t = (await ambilMateriTopik(db, "TIU", "deret-angka"))!;
    expect(t.materi).toMatchObject({
      ringkasan: "## Konsep\n\nSelisih.",
      versiSederhana: "Jarak.",
      status: "draf",
    });
    expect(t.jumlahSoal).toBeGreaterThan(0);
    expect(t.jumlahKartu).toBe(2);
  });

  it("topik tanpa materi → materi null; topik tak dikenal / SKB → null", async () => {
    const t = (await ambilMateriTopik(db, "TWK", "nasionalisme"))!;
    expect(t.materi).toBeNull();
    expect(await ambilMateriTopik(db, "TIU", "tidak-ada")).toBeNull();
    expect(await ambilMateriTopik(db, "SKB", "deret-angka")).toBeNull();
    expect(await ambilMateriTopik(db, "TWK", "deret-angka")).toBeNull();
  });
});

describe("admin", () => {
  it("peserta tidak boleh melihat daftar atau menyetujui materi", async () => {
    await expect(daftarMateriAdmin(db, peserta)).rejects.toBeInstanceOf(GalatAkses);
    await expect(setujuiMateri(db, peserta, materiId)).rejects.toBeInstanceOf(GalatAkses);
  });

  it("setujui materi → materi & kartu disetujui, tercatat di audit_log", async () => {
    expect((await daftarMateriAdmin(db, admin))[0]).toMatchObject({ status: "draf", kartuDraf: 2 });
    await setujuiMateri(db, admin, materiId);
    expect((await daftarMateriAdmin(db, admin))[0]).toMatchObject({
      status: "disetujui",
      kartuDraf: 0,
      jumlahKartu: 2,
    });
    const kartuDb = await db.select().from(kartu);
    expect(kartuDb.every((k) => k.status === "disetujui")).toBe(true);
    const log = await db.select().from(auditLog).where(eq(auditLog.aksi, "materi.setujui"));
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ actorId: admin.id, target: materiId });
  });

  it("materi tidak ada → galat", async () => {
    await expect(setujuiMateri(db, admin, "00000000-0000-4000-8000-000000000000")).rejects.toThrow(
      "Materi tidak ditemukan",
    );
  });
});
