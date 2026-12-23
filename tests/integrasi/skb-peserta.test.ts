import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { jabatan, sesiSimulasi, soal, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { eksporData } from "@/server/akun";
import { jawabLatihan, permintaanSoal, soalLatihanBerikutnya } from "@/server/latihan";
import {
  ambilHasil,
  ambilSesi,
  cekStok,
  GalatSimulasi,
  mulaiSimulasi,
  riwayatSimulasi,
  selesaikanSimulasi,
  simpanJawaban,
} from "@/server/simulasi";
import {
  ambilJabatanPeserta,
  daftarJabatanPeserta,
  jabatanSasaran,
  setelJabatanSasaran,
} from "@/server/skb";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
const peserta = { id: "peserta-skb", role: "peserta" as const };
const id: Record<string, string> = {};

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  await db.insert(user).values({ id: peserta.id, name: "Peserta", email: "skb@contoh.test" });
  await imporKontenNyata(db, { skb: true });
  for (const j of await db.select().from(jabatan)) id[j.slug] = j.id;
  // Guru & Pranata Komputer disetujui; Analis SDM tetap draf (tidak terlihat peserta).
  await db
    .update(jabatan)
    .set({ status: "disetujui" })
    .where(inArray(jabatan.slug, ["guru-ahli-pertama", "pranata-komputer-ahli-pertama"]));
  // Soal Pranata Komputer terverifikasi agar simulasi uji (kuota kecil) bisa dimulai.
  await db
    .update(soal)
    .set({ status: "terverifikasi" })
    .where(eq(soal.jabatanId, id["pranata-komputer-ahli-pertama"]));
}, 60_000);
afterAll(async () => tutup());

describe("jabatan untuk peserta", () => {
  it("hanya jabatan disetujui yang tampil; jabatan sasaran di urutan pertama", async () => {
    let r = await daftarJabatanPeserta(db, peserta);
    expect(r.daftar.map((j) => j.slug)).toEqual([
      "guru-ahli-pertama",
      "pranata-komputer-ahli-pertama",
    ]);
    expect(r.sasaranId).toBeNull();
    expect(await ambilJabatanPeserta(db, peserta, "analis-sdm-aparatur-ahli-pertama")).toBeNull();

    await expect(
      setelJabatanSasaran(db, peserta, { jabatanId: id["analis-sdm-aparatur-ahli-pertama"] }),
    ).rejects.toThrow(/tidak tersedia/);
    await setelJabatanSasaran(db, peserta, { jabatanId: id["pranata-komputer-ahli-pertama"] });
    r = await daftarJabatanPeserta(db, peserta);
    expect(r.daftar[0].slug).toBe("pranata-komputer-ahli-pertama");
    expect(r.sasaranId).toBe(id["pranata-komputer-ahli-pertama"]);
    expect(r.daftar[0]).toMatchObject({ soalLatihan: 10, soalTerverifikasi: 10, dijawab: 0 });
    expect((await jabatanSasaran(db, peserta))?.nama).toBe("Pranata Komputer Ahli Pertama");
  });

  it("sasaran ke jabatan yang kemudian kembali draf tidak lagi dianggap sasaran", async () => {
    await setelJabatanSasaran(db, peserta, { jabatanId: id["guru-ahli-pertama"] });
    await db.update(jabatan).set({ status: "draf" }).where(eq(jabatan.id, id["guru-ahli-pertama"]));
    expect(await jabatanSasaran(db, peserta)).toBeNull();
    await db
      .update(jabatan)
      .set({ status: "disetujui" })
      .where(eq(jabatan.id, id["guru-ahli-pertama"]));
    await setelJabatanSasaran(db, peserta, { jabatanId: null });
    expect(await jabatanSasaran(db, peserta)).toBeNull();
  });
});

describe("latihan SKB per jabatan", () => {
  it("sumber soal harus tepat satu: topik atau jabatan", () => {
    expect(permintaanSoal.safeParse({}).success).toBe(false);
    expect(
      permintaanSoal.safeParse({
        topikId: id["guru-ahli-pertama"],
        jabatanId: id["guru-ahli-pertama"],
      }).success,
    ).toBe(false);
  });

  it("soal jabatan disetujui tampil tanpa kunci; jawaban dinilai dan dihitung di progres", async () => {
    const s = await soalLatihanBerikutnya(db, peserta, { jabatanId: id["guru-ahli-pertama"] });
    expect(s).not.toBeNull();
    expect(s!.topikNama).toBe("Guru Ahli Pertama");
    expect(s!.subtesNama).toBe("Seleksi Kompetensi Bidang");
    expect(s).not.toHaveProperty("kunci");
    expect(s!.status).toBe("perlu_ditinjau");
    const [kunci] = await db.select({ k: soal.kunci }).from(soal).where(eq(soal.id, s!.id));
    const h = await jawabLatihan(db, peserta, { soalId: s!.id, pilihan: kunci.k as "A" });
    expect(h.skor).toBe(5);
    const j = await ambilJabatanPeserta(db, peserta, "guru-ahli-pertama");
    expect(j?.dijawab).toBe(1);
  });

  it("jabatan draf tidak memberi soal latihan", async () => {
    expect(
      await soalLatihanBerikutnya(db, peserta, {
        jabatanId: id["analis-sdm-aparatur-ahli-pertama"],
      }),
    ).toBeNull();
  });
});

describe("simulasi SKB", () => {
  it("stok: 100 soal dibutuhkan; jabatan draf ditolak", async () => {
    const stok = await cekStok(db, peserta, {
      jenis: "skb",
      jabatanId: id["pranata-komputer-ahli-pertama"],
    });
    expect(stok).toMatchObject({ cukup: false, jumlahSoal: 100, durasiMenit: 90 });
    expect(stok.kekurangan).toEqual([{ subtes: "SKB", butuh: 100, tersedia: 10 }]);
    await expect(
      mulaiSimulasi(db, peserta, {
        jenis: "skb",
        jabatanId: id["analis-sdm-aparatur-ahli-pertama"],
      }),
    ).rejects.toMatchObject({ kode: "jabatan-tidak-tersedia" });
    await expect(
      mulaiSimulasi(db, peserta, { jenis: "skb", jabatanId: id["guru-ahli-pertama"] }),
    ).rejects.toBeInstanceOf(GalatSimulasi);
  });

  it("mulai → jawab → selesai: skor benar 5, hasil memuat jabatan, durasi diperpanjang 120", async () => {
    const pk = id["pranata-komputer-ahli-pertama"];
    const { id: sesiId } = await mulaiSimulasi(
      db,
      peserta,
      { jenis: "skb", jabatanId: pk, durasi: "diperpanjang" },
      { uji: { kuota: { SKB: 4 } }, seed: 7 },
    );
    const sesi = await ambilSesi(db, peserta, sesiId);
    if (sesi.status !== "berjalan") throw new Error("sesi harus berjalan");
    expect(sesi.jenis).toBe("skb");
    expect(sesi.durasiMenit).toBe(120);
    expect(sesi.soal).toHaveLength(4);
    expect(sesi.soal.every((x) => x.subtes === "SKB")).toBe(true);
    expect(JSON.stringify(sesi)).not.toMatch(/"kunci"|pembahasan/);

    const kunci = new Map(
      (
        await db.select({ id: soal.id, k: soal.kunci }).from(soal).where(eq(soal.jabatanId, pk))
      ).map((r) => [r.id, r.k]),
    );
    const [{ soalIds: daftarId }] = await db
      .select({ soalIds: sesiSimulasi.soalIds })
      .from(sesiSimulasi)
      .where(eq(sesiSimulasi.id, sesiId));
    // Dua benar, satu salah, satu kosong.
    await simpanJawaban(db, peserta, sesiId, { posisi: 0, pilihan: kunci.get(daftarId[0]) as "A" });
    await simpanJawaban(db, peserta, sesiId, { posisi: 1, pilihan: kunci.get(daftarId[1]) as "A" });
    const salah = (["A", "B", "C", "D", "E"] as const).find((h) => h !== kunci.get(daftarId[2]))!;
    await simpanJawaban(db, peserta, sesiId, { posisi: 2, pilihan: salah });
    const { skor } = await selesaikanSimulasi(db, peserta, sesiId);
    expect(skor).toMatchObject({ total: 10, maks: 20, skema: [] });
    expect(skor.perSubtes.SKB).toMatchObject({ skor: 10, benar: 2, kosong: 1, jumlah: 4 });

    const hasil = await ambilHasil(db, peserta, sesiId);
    expect(hasil?.jabatan).toEqual({
      nama: "Pranata Komputer Ahli Pertama",
      slug: "pranata-komputer-ahli-pertama",
    });
    expect(hasil?.soal[0].topikNama).toBe("Pranata Komputer Ahli Pertama");
    expect(hasil?.soal.map((x) => x.skor)).toEqual([5, 5, 0, 0]);

    const riwayat = await riwayatSimulasi(db, peserta);
    expect(riwayat[0]).toMatchObject({
      jenis: "skb",
      jabatanId: pk,
      jabatanNama: "Pranata Komputer Ahli Pertama",
    });
  });

  it("ekspor data memuat jabatan sasaran dan jabatan tiap sesi", async () => {
    await setelJabatanSasaran(db, peserta, { jabatanId: id["guru-ahli-pertama"] });
    const e = await eksporData(db, peserta);
    expect(e.profil?.jabatanSasaranId).toBe(id["guru-ahli-pertama"]);
    expect(e.simulasi[0]).toMatchObject({
      jenis: "skb",
      jabatanId: id["pranata-komputer-ahli-pertama"],
    });
  });
});
