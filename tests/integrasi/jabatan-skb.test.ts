import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditLog, jabatan, soal, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { GalatAkses } from "@/server/akses";
import { daftarJabatanAdmin, setujuiJabatan } from "@/server/jabatan";
import { daftarTopikLatihan } from "@/server/latihan";
import { ambilSoalAdmin, antreanTinjau, filterTinjau, petaCakupan } from "@/server/tinjau";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const admin = { id: "admin-uji", role: "admin" as const };
const peserta = { id: "peserta-uji", role: "peserta" as const };

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: admin.id, name: "Admin Uji", email: "admin@contoh.test", role: "admin" },
    { id: peserta.id, name: "Peserta", email: "p@contoh.test" },
  ]);
}, 60_000);
afterAll(async () => tutup());

const idJabatan = async (slug: string) =>
  (await db.select({ id: jabatan.id }).from(jabatan).where(eq(jabatan.slug, slug)))[0].id;

describe("jabatan dan soal SKB", () => {
  it("impor membuat 3 jabatan draf (100 soal, 90 menit) dan 30 soal SKB perlu ditinjau", async () => {
    const h = await imporKontenNyata(db, { skb: true });
    expect(h.jabatan).toEqual({ baru: 3, diperbarui: 0 });
    const daftar = await db.select().from(jabatan);
    expect(daftar.map((j) => [j.slug, j.status, j.jumlahSoal, j.durasiMenit]).sort()).toEqual([
      ["analis-sdm-aparatur-ahli-pertama", "draf", 100, 90],
      ["guru-ahli-pertama", "draf", 100, 90],
      ["pranata-komputer-ahli-pertama", "draf", 100, 90],
    ]);
    const skb = await db.select().from(soal).where(eq(soal.subtesKode, "SKB"));
    expect(skb).toHaveLength(30);
    expect(skb.every((s) => s.status === "perlu_ditinjau" && s.jabatanId && !s.topikId)).toBe(true);
  });

  it("daftar jabatan admin: hanya admin, dengan stok soal per jabatan", async () => {
    await expect(daftarJabatanAdmin(db, peserta)).rejects.toBeInstanceOf(GalatAkses);
    const daftar = await daftarJabatanAdmin(db, admin);
    expect(daftar.map((j) => [j.nama, j.perluDitinjau, j.terverifikasi])).toEqual([
      ["Analis Sumber Daya Manusia Aparatur Ahli Pertama", 10, 0],
      ["Guru Ahli Pertama", 10, 0],
      ["Pranata Komputer Ahli Pertama", 10, 0],
    ]);
    expect(daftar[1].kompetensi.length).toBeGreaterThanOrEqual(5);
  });

  it("antrean tinjau bisa difilter per jabatan dan menampilkan nama jabatan", async () => {
    const guru = await idJabatan("guru-ahli-pertama");
    const antrean = await antreanTinjau(
      db,
      admin,
      filterTinjau.parse({ subtes: "SKB", jabatan: guru }),
    );
    expect(antrean).toHaveLength(10);
    expect(new Set(antrean.map((s) => s.topik))).toEqual(new Set(["Guru Ahli Pertama"]));
    const rinci = await ambilSoalAdmin(db, admin, antrean[0].id);
    expect(rinci?.topikNama).toBe("Guru Ahli Pertama");
    expect(filterTinjau.safeParse({ jabatan: "bukan-uuid" }).success).toBe(false);
  });

  it("setujui jabatan tercatat di audit dan tidak turun lagi saat impor ulang", async () => {
    const pk = await idJabatan("pranata-komputer-ahli-pertama");
    await expect(setujuiJabatan(db, peserta, pk)).rejects.toBeInstanceOf(GalatAkses);
    await setujuiJabatan(db, admin, pk);
    await expect(setujuiJabatan(db, admin, pk)).rejects.toThrow(/sudah disetujui/);
    const [log] = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.aksi, "jabatan.setujui"), eq(auditLog.actorId, admin.id)));
    expect(log.target).toBe("SKB/pranata-komputer-ahli-pertama");

    await imporKontenNyata(db, { skb: true });
    const [j] = await db.select().from(jabatan).where(eq(jabatan.id, pk));
    expect(j.status).toBe("disetujui");
  });

  it("soal SKB tidak masuk peta cakupan dan daftar latihan SKD", async () => {
    const cakupan = await petaCakupan(db, admin);
    const totalCakupan = cakupan.reduce(
      (n, t) =>
        n +
        Object.values(t.sel).reduce(
          (m, c) => m + c.perlu_ditinjau + c.terverifikasi + c.ditolak,
          0,
        ),
      0,
    );
    const latihan = await daftarTopikLatihan(db, peserta);
    const totalLatihan = latihan.reduce((n, t) => n + t.total, 0);
    const skd = (await db.select({ s: soal.subtesKode }).from(soal)).filter(
      (s) => s.s !== "SKB",
    ).length;
    expect(totalCakupan).toBe(skd);
    expect(totalLatihan).toBe(skd);
  });
});
