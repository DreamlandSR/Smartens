import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditLog, laporanSoal, soal, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { GalatAkses } from "@/server/akses";
import {
  ambilSoalAdmin,
  antreanTinjau,
  daftarLaporan,
  editSoal,
  filterTinjau,
  petaCakupan,
  riwayatImpor,
  selesaikanLaporan,
  setujuiSoal,
  tolakSoal,
} from "@/server/tinjau";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const admin = { id: "admin-uji", role: "admin" as const };
const peserta = { id: "peserta-uji", role: "peserta" as const };
const f = (x: Record<string, unknown> = {}) => filterTinjau.parse(x);
const TIU = "tiu-berhitung-20261217-a-01";
const TKP = "tkp-jejaring-kerja-20261217-a-01";

type SoalAdmin = NonNullable<Awaited<ReturnType<typeof ambilSoalAdmin>>>;
const isiDari = (s: SoalAdmin) => ({
  kesulitan: s.kesulitan,
  pertanyaan: s.pertanyaan,
  opsi: s.opsi,
  kunci: s.kunci as "A" | "B" | "C" | "D" | "E" | null,
  pembahasan: s.pembahasan,
  versiSederhana: s.versiSederhana ?? "",
});

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: admin.id, name: "Admin", email: "admin@contoh.test", role: "admin" },
    { id: peserta.id, name: "Peserta", email: "p@contoh.test" },
  ]);
  await imporKontenNyata(db);
}, 60_000);
afterAll(async () => tutup());

describe("otorisasi", () => {
  it("peserta ditolak di semua fungsi tinjauan", async () => {
    const tolak = (p: Promise<unknown>) => expect(p).rejects.toBeInstanceOf(GalatAkses);
    await tolak(antreanTinjau(db, peserta, f()));
    await tolak(ambilSoalAdmin(db, peserta, TIU));
    await tolak(setujuiSoal(db, peserta, TIU));
    await tolak(tolakSoal(db, peserta, TIU, "alasan panjang"));
    await tolak(daftarLaporan(db, peserta));
    await tolak(riwayatImpor(db, peserta));
    await tolak(petaCakupan(db, peserta));
  });
});

describe("antrean", () => {
  it("memuat 30 soal perlu ditinjau; filter subtes & kesulitan", async () => {
    expect(await antreanTinjau(db, admin, f())).toHaveLength(30);
    const tkp = await antreanTinjau(db, admin, f({ subtes: "TKP" }));
    expect(tkp).toHaveLength(10);
    expect(tkp.every((s) => s.subtes === "TKP")).toBe(true);
    const sulit = await antreanTinjau(db, admin, f({ kesulitan: "sulit" }));
    expect(sulit.length).toBeGreaterThan(0);
    expect(sulit.every((s) => s.kesulitan === "sulit")).toBe(true);
  });

  it("soal berbendera dan berlaporan tampil paling atas; filter bendera", async () => {
    const terakhir = (await antreanTinjau(db, admin, f())).at(-1)!.id;
    await db
      .update(soal)
      .set({ bendera: ["mirip"] })
      .where(eq(soal.id, terakhir));
    await db
      .insert(laporanSoal)
      .values({ soalId: TKP, userId: peserta.id, alasan: "Bobot janggal" });
    const a = await antreanTinjau(db, admin, f());
    expect(
      a
        .slice(0, 2)
        .map((s) => s.id)
        .sort(),
    ).toEqual([terakhir, TKP].sort());
    expect(a.find((s) => s.id === TKP)?.laporan).toBe(1);
    const berbendera = await antreanTinjau(db, admin, f({ bendera: "ada" }));
    expect(berbendera.map((s) => s.id)).toEqual([terakhir]);
  });

  it("filter tidak valid ditolak", () => {
    expect(filterTinjau.safeParse({ subtes: "XYZ" }).success).toBe(false);
    expect(filterTinjau.safeParse({ topik: "bukan-uuid" }).success).toBe(false);
  });
});

describe("setujui & tolak", () => {
  it("setujui: terverifikasi + peninjau + waktu + audit", async () => {
    await setujuiSoal(db, admin, TIU);
    const s = (await ambilSoalAdmin(db, admin, TIU))!;
    expect(s.status).toBe("terverifikasi");
    expect(s.ditinjauOleh).toBe(admin.id);
    expect(s.ditinjauPada).toBeInstanceOf(Date);
    const log = await db.select().from(auditLog).where(eq(auditLog.target, TIU));
    expect(log.map((l) => l.aksi)).toContain("soal.setujui");
  });

  it("tolak wajib alasan ≥ 5 karakter; alasan tersimpan", async () => {
    const id = "twk-nasionalisme-20261217-a-02";
    await expect(tolakSoal(db, admin, id, "x")).rejects.toThrow();
    await tolakSoal(db, admin, id, "Terlalu mudah ditebak");
    const s = (await ambilSoalAdmin(db, admin, id))!;
    expect(s).toMatchObject({ status: "ditolak", alasanTolak: "Terlalu mudah ditebak" });
  });

  it("soal tidak dikenal", async () => {
    await expect(setujuiSoal(db, admin, "tidak-ada")).rejects.toThrow("tidak ditemukan");
    expect(await ambilSoalAdmin(db, admin, "tidak-ada")).toBeNull();
  });
});

describe("edit", () => {
  it("edit lalu setujui: isi berubah, versi naik, audit menyimpan sebelum/sesudah", async () => {
    const id = "tiu-deret-angka-20261217-a-01";
    const lama = (await ambilSoalAdmin(db, admin, id))!;
    await editSoal(
      db,
      admin,
      id,
      {
        kesulitan: "mudah",
        pertanyaan: `${lama.pertanyaan} (diedit)`,
        opsi: lama.opsi,
        kunci: lama.kunci as "D",
        pembahasan: lama.pembahasan,
        versiSederhana: lama.versiSederhana!,
      },
      true,
    );
    const baru = (await ambilSoalAdmin(db, admin, id))!;
    expect(baru).toMatchObject({
      kesulitan: "mudah",
      status: "terverifikasi",
      versi: lama.versi + 1,
    });
    expect(baru.pertanyaan).toContain("(diedit)");
    const [log] = await db.select().from(auditLog).where(eq(auditLog.aksi, "soal.edit-setujui"));
    expect(log.meta).toMatchObject({ sebelum: { pertanyaan: lama.pertanyaan } });
  });

  it("edit yang melanggar aturan ditolak (TKP bobot ganda, kunci hilang)", async () => {
    const tkp = (await ambilSoalAdmin(db, admin, TKP))!;
    const opsi = tkp.opsi.map((o) => ({ ...o, bobot: 5 }));
    await expect(editSoal(db, admin, TKP, { ...isiDari(tkp), opsi }, false)).rejects.toThrow(
      /bobot TKP/,
    );
    const tiu = (await ambilSoalAdmin(db, admin, TIU))!;
    await expect(editSoal(db, admin, TIU, { ...isiDari(tiu), kunci: null }, false)).rejects.toThrow(
      /kunci wajib/,
    );
  });

  it("impor ulang berkas yang sama tidak menimpa edit admin", async () => {
    const id = "tiu-deret-angka-20261217-a-01";
    const h = await imporKontenNyata(db);
    expect(h.baru).toBe(0);
    const s = (await ambilSoalAdmin(db, admin, id))!;
    expect(s.pertanyaan).toContain("(diedit)");
    expect(s.status).toBe("terverifikasi");
  });
});

describe("laporan, impor, cakupan", () => {
  it("laporan terbuka → selesai (audit), idempoten", async () => {
    const [l] = await daftarLaporan(db, admin);
    expect(l).toMatchObject({ soalId: TKP, alasan: "Bobot janggal" });
    await selesaikanLaporan(db, admin, l.id);
    await selesaikanLaporan(db, admin, l.id);
    expect(await daftarLaporan(db, admin)).toHaveLength(0);
    expect(await daftarLaporan(db, admin, false)).toHaveLength(1);
    const log = await db.select().from(auditLog).where(eq(auditLog.aksi, "laporan.selesai"));
    expect(log).toHaveLength(1);
  });

  it("riwayat impor tercatat", async () => {
    const r = await riwayatImpor(db, admin);
    expect(r.length).toBeGreaterThanOrEqual(2);
    expect(r.at(-1)!.baru).toBe(30);
  });

  it("peta cakupan: semua 21 topik resmi, jumlah per kesulitan × status", async () => {
    const p = await petaCakupan(db, admin);
    expect(p).toHaveLength(21);
    const total = p.reduce(
      (n, t) =>
        n +
        (["mudah", "sedang", "sulit"] as const).reduce(
          (m, k) => m + t.sel[k].perlu_ditinjau + t.sel[k].terverifikasi + t.sel[k].ditolak,
          0,
        ),
      0,
    );
    expect(total).toBe(30);
    const berhitung = p.find((t) => t.nama.toLowerCase().includes("berhitung"))!;
    expect(berhitung.sel.mudah.terverifikasi + berhitung.sel.sedang.terverifikasi).toBeGreaterThan(
      0,
    );
  });
});
