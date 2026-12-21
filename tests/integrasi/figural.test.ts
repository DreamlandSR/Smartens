import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { soal, topik, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { soalLatihanBerikutnya, jawabLatihan } from "@/server/latihan";
import { ambilHasil, ambilSesi, mulaiSimulasi, selesaikanSimulasi } from "@/server/simulasi";
import { ambilSoalAdmin, editSoal } from "@/server/tinjau";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const admin = { id: "admin-uji", role: "admin" as const };
const a = { id: "peserta-a", role: "peserta" as const };

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values([
    { id: admin.id, name: "Admin", email: "admin@contoh.test", role: "admin" },
    { id: a.id, name: "Ani", email: "a@contoh.test" },
  ]);
  await imporKontenNyata(db, { figural: true });
  await db.update(soal).set({ status: "terverifikasi" });
}, 60_000);
afterAll(async () => tutup());

describe("soal figural", () => {
  it("diimpor 30 per topik dengan figur tersimpan", async () => {
    const rows = await db
      .select({ topik: topik.slug, figur: soal.figur })
      .from(soal)
      .innerJoin(topik, eq(topik.id, soal.topikId))
      .where(eq(soal.tipe, "figural"));
    expect(rows).toHaveLength(90);
    for (const t of ["serial", "analogi", "penalaran-matriks"])
      expect(rows.filter((r) => r.topik === t)).toHaveLength(30);
    expect(rows[0].figur).toMatchObject({ versi: 1, seed: expect.any(Number) });
  });

  it("latihan mengirim gambar tanpa seed dan tanpa kunci", async () => {
    const [t] = await db
      .select({ id: topik.id })
      .from(topik)
      .where(and(eq(topik.subtesKode, "TIU"), eq(topik.slug, "penalaran-matriks")));
    const s = (await soalLatihanBerikutnya(db, a, { topikId: t.id }))!;
    expect(s.figur).toMatchObject({ tata: "matriks" });
    expect(s.figur!.panel).toHaveLength(9);
    expect(s.figur!.panel[8]).toBeNull();
    const json = JSON.stringify(s);
    expect(json).not.toMatch(/"seed"|"kunci"|"generator"|"pembahasan"/);
    // Penilaian figural = benar/salah seperti pilihan tunggal
    const [k] = await db.select({ kunci: soal.kunci }).from(soal).where(eq(soal.id, s.id));
    const h = await jawabLatihan(db, a, { soalId: s.id, pilihan: k.kunci as "A" });
    expect(h.skor).toBe(5);
  });

  it("simulasi memilih soal figural sesuai kuota topik; sesi tidak membocorkan seed", async () => {
    const uji = { kuota: { TWK: 1, TIU: 10, TKP: 1 }, menit: 10 };
    const { id } = await mulaiSimulasi(db, a, { jenis: "skd" }, { uji, seed: 7 });
    const sesi = await ambilSesi(db, a, id);
    if (sesi?.status !== "berjalan") throw new Error("sesi tidak berjalan");
    const figural = sesi.soal.filter((x) => x.figur);
    // 10 topik TIU resmi → kuota 1 per topik; tiap topik figural mendapat minimal 1 soal.
    // (Topik TIU lain yang belum punya stok di konten uji diisi dari topik lain, termasuk figural.)
    expect(figural.length).toBeGreaterThanOrEqual(3);
    expect(new Set(figural.map((x) => x.figur!.tata))).toEqual(
      new Set(["deret", "analogi", "matriks"]),
    );
    expect(JSON.stringify(sesi)).not.toMatch(/"seed"|"generator"/);

    await selesaikanSimulasi(db, a, id);
    const hasil = (await ambilHasil(db, a, id))!;
    expect(hasil.soal.filter((x) => x.figur)).toHaveLength(figural.length);
    expect(JSON.stringify(hasil)).not.toMatch(/"seed"/);
  });

  it("edit admin tidak bisa mengubah opsi atau kunci soal figural", async () => {
    const id = "tiu-serial-20261221-a-01";
    const s = (await ambilSoalAdmin(db, admin, id))!;
    const kunciLain = ["A", "B", "C", "D", "E"].find((k) => k !== s.kunci) as "A";
    await editSoal(
      db,
      admin,
      id,
      {
        kesulitan: s.kesulitan,
        pertanyaan: s.pertanyaan,
        opsi: s.opsi.map((o) => ({ ...o, teks: "diubah" })),
        kunci: kunciLain,
        pembahasan: { ...s.pembahasan, trik: "Trik baru." },
        versiSederhana: s.versiSederhana ?? "",
      },
      false,
    );
    const baru = (await ambilSoalAdmin(db, admin, id))!;
    expect(baru.opsi).toEqual(s.opsi);
    expect(baru.kunci).toBe(s.kunci);
    expect(baru.pembahasan.trik).toBe("Trik baru.");
    expect(baru.figur).toEqual(s.figur);
  });
});
