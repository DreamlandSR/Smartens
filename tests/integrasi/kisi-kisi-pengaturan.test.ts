import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditLog, materi, soal, topik, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { GalatAkses } from "@/server/akses";
import {
  daftarSubtopik,
  kelengkapanKonten,
  setujuiSubtopik,
  soalTanpaVersiSederhana,
  ubahSubtopik,
} from "@/server/kisi-kisi";
import { ambilPengaturanAdmin, ambilSnapshotSeleksi, simpanPengaturan } from "@/server/pengaturan";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const admin = { id: "admin-uji", role: "admin" as const };
const peserta = { id: "peserta-uji", role: "peserta" as const };
let idSub: string;

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: admin.id, name: "Admin Uji", email: "admin@contoh.test", role: "admin" },
    { id: peserta.id, name: "Peserta", email: "p@contoh.test" },
  ]);
  await imporKontenNyata(db);
  const [induk] = await db
    .select({ id: topik.id })
    .from(topik)
    .where(and(eq(topik.subtesKode, "TIU"), eq(topik.slug, "deret-angka")));
  const [sub] = await db
    .insert(topik)
    .values({
      subtesKode: "TIU",
      parentId: induk.id,
      slug: "deret-bertingkat",
      nama: "Deret bertingkat",
      resmi: false,
      status: "draf",
    })
    .returning({ id: topik.id });
  idSub = sub.id;
}, 60_000);
afterAll(async () => tutup());

describe("kisi-kisi turunan", () => {
  it("hanya admin", async () => {
    await expect(daftarSubtopik(db, peserta)).rejects.toBeInstanceOf(GalatAkses);
    await expect(setujuiSubtopik(db, peserta, idSub)).rejects.toBeInstanceOf(GalatAkses);
    await expect(kelengkapanKonten(db, peserta)).rejects.toBeInstanceOf(GalatAkses);
  });

  it("ubah nama dan setujui subtopik, tercatat di audit", async () => {
    expect((await daftarSubtopik(db, admin)).map((s) => [s.slug, s.status, s.induk])).toEqual([
      ["deret-bertingkat", "draf", "Deret angka"],
    ]);
    await expect(ubahSubtopik(db, admin, { id: idSub, nama: "x" })).rejects.toThrow();
    await ubahSubtopik(db, admin, { id: idSub, nama: "Deret bertingkat dua" });
    await setujuiSubtopik(db, admin, idSub);
    await expect(setujuiSubtopik(db, admin, idSub)).rejects.toThrow(/sudah disetujui/);
    const [s] = await daftarSubtopik(db, admin);
    expect(s).toMatchObject({ nama: "Deret bertingkat dua", status: "disetujui" });
    const audit = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.target, "TIU/deret-bertingkat"));
    expect(audit.map((a) => a.aksi).sort()).toEqual(["topik.setujui", "topik.ubah"]);
    expect(audit.find((a) => a.aksi === "topik.ubah")!.meta).toEqual({
      sebelum: { nama: "Deret bertingkat" },
      sesudah: { nama: "Deret bertingkat dua" },
    });
  });

  it("topik resmi tidak bisa diubah lewat fungsi subtopik", async () => {
    const [resmi] = await db
      .select({ id: topik.id })
      .from(topik)
      .where(eq(topik.slug, "silogisme"));
    await expect(ubahSubtopik(db, admin, { id: resmi.id, nama: "Ganti nama" })).rejects.toThrow(
      /tidak ditemukan/,
    );
  });
});

describe("laporan konten belum lengkap", () => {
  it("menandai topik tanpa materi, materi draf, dan soal tanpa versi sederhana", async () => {
    const id = "tiu-berhitung-20261217-a-01";
    await db.update(soal).set({ versiSederhana: null }).where(eq(soal.id, id));
    const lap = await kelengkapanKonten(db, admin);
    expect(lap.length).toBeGreaterThanOrEqual(21);
    const berhitung = lap.find((t) => t.subtes === "TIU" && t.slug === "berhitung")!;
    expect(berhitung.tanpaVersiSederhana).toBe(1);
    expect(berhitung.kurang).toContain("1 soal tanpa versi sederhana");
    expect(berhitung.kurang).toContain("materi belum ada");
    const deret = lap.find((t) => t.slug === "deret-angka")!;
    expect(deret.materi).toBe("draf");
    expect(deret.kurang).toContain("materi masih draf");
    expect(deret.kartu).toBeGreaterThan(0);
    // Topik figural tanpa soal di konten uji
    expect(lap.find((t) => t.slug === "serial")!.kurang).toContain("belum ada soal");

    await db.update(materi).set({ status: "disetujui" });
    const lagi = (await kelengkapanKonten(db, admin)).find((t) => t.slug === "deret-angka")!;
    expect(lagi.kurang).not.toContain("materi masih draf");

    expect((await soalTanpaVersiSederhana(db, admin)).map((s) => s.id)).toEqual([id]);
  });
});

describe("pengaturan seleksi", () => {
  it("hanya admin", async () => {
    await expect(ambilPengaturanAdmin(db, peserta)).rejects.toBeInstanceOf(GalatAkses);
    await expect(simpanPengaturan(db, peserta, {})).rejects.toBeInstanceOf(GalatAkses);
  });

  it("tanpa perubahan tidak menulis apa pun", async () => {
    const { isian } = await ambilPengaturanAdmin(db, admin);
    expect(await simpanPengaturan(db, admin, isian)).toEqual({ ok: true, berubah: [] });
  });

  it("menyimpan perubahan beserta rujukan; snapshot berikutnya memakai nilai baru; audit sebelum/sesudah", async () => {
    const { isian } = await ambilPengaturanAdmin(db, admin);
    isian.skd.durasiMenit = 110;
    isian.peraturan = "Keputusan Menteri PANRB Nomor 999 Tahun 2027";
    isian.catatan = "Uji perubahan";
    const h = await simpanPengaturan(db, admin, isian);
    expect(h).toEqual({ ok: true, berubah: ["seleksi.skd", "seleksi.skb"] });

    const snap = await ambilSnapshotSeleksi(db);
    expect(snap.skd.durasiMenit).toBe(110);
    const lagi = await ambilPengaturanAdmin(db, admin);
    expect(lagi.isian.peraturan).toBe("Keputusan Menteri PANRB Nomor 999 Tahun 2027");
    expect(lagi.baris.find((b) => b.key === "seleksi.skd")).toMatchObject({
      acuan: `Keputusan Menteri PANRB Nomor 999 Tahun 2027, ${snap.skd.acuan}`,
      diubahOleh: "Admin Uji",
    });
    expect(lagi.riwayat.map((r) => [r.key, r.catatan, r.oleh])).toEqual(
      expect.arrayContaining([
        ["seleksi.skd", "Uji perubahan", "Admin Uji"],
        ["seleksi.skb", "Uji perubahan", "Admin Uji"],
      ]),
    );
    const [a] = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.aksi, "pengaturan.ubah"), eq(auditLog.target, "seleksi.skd")));
    const meta = a.meta as {
      sebelum: { value: { durasiMenit: number } };
      sesudah: { value: { durasiMenit: number } };
    };
    expect([meta.sebelum.value.durasiMenit, meta.sesudah.value.durasiMenit]).toEqual([100, 110]);
  });

  it("isian tidak valid tidak menyimpan apa pun", async () => {
    const { isian } = await ambilPengaturanAdmin(db, admin);
    isian.simulasi.mudah = 50;
    const h = await simpanPengaturan(db, admin, isian);
    expect(h.ok).toBe(false);
    expect((await ambilSnapshotSeleksi(db)).simulasi.campuranKesulitan.mudah).toBe(0.3);
  });
});
