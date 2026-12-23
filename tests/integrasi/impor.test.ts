import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { importRun, jabatan, kartu, materi, pengaturan, soal, topik } from "@/db/schema";
import { hashSoal, imporKonten, jsonStabil } from "@/db/impor-konten";
import type { Db } from "@/db/types";
import { muatKontenDasar } from "@/lib/content/muat";
import { soalSchema, type KisiKisi, type PengaturanSeleksi } from "@/lib/content/schema";
import { validasiKonten, type BerkasKonten } from "@/lib/content/validasi";
import { buatDbUji } from "../bantuan/db-uji";
import { batch, soalTiu, soalTkp } from "../bantuan/pabrik-soal";

let db: Db;
let tutup: () => Promise<void>;
let kisiKisi: KisiKisi;
let seleksi: PengaturanSeleksi;

beforeEach(async () => {
  ({ db, tutup } = await buatDbUji());
  const dasar = await muatKontenDasar();
  seleksi = dasar.seleksi;
  kisiKisi = {
    ...dasar.kisiKisi,
    subtopik: [
      {
        subtes: "TIU",
        topik: "deret-angka",
        slug: "deret-bertingkat",
        nama: "Bertingkat",
        status: "draf",
      },
    ],
  };
});
afterEach(async () => tutup());

const jabatanPk = {
  path: "content/skb/pranata-komputer-ap/jabatan.json",
  data: {
    slug: "pranata-komputer-ap",
    nama: "Pranata Komputer Ahli Pertama",
    uraian: "Melaksanakan kegiatan teknologi informasi berbasis komputer.",
    kompetensi: ["Jaringan komputer", "Basis data"],
    dominanHitung: false,
    sumber: ["Peraturan jabatan fungsional terkait"],
  },
};

const materiDeret = {
  path: "content/materi/TIU/deret-angka.json",
  data: {
    subtes: "TIU",
    topik: "deret-angka",
    dibuat: { alat: "claude-code", model: "uji", tanggal: "2026-12-18" },
    ringkasan: "Deret angka: cari selisih, rasio, atau pola bertingkat.",
    versiSederhana: "Lihat jarak antar angka.",
    kartu: [{ id: "kartu-deret-1", depan: "Deret aritmetika?", belakang: "Selisih tetap." }],
  },
};

const BERKAS_SKD = "content/soal/a.json";
const BERKAS_SKB = "content/skb/pranata-komputer-ap/soal/a.json";

/** Soal SKB wajib berada di content/skb/<jabatan>/soal/, jadi dipisah ke berkasnya sendiri. */
function konten(soalList: Record<string, unknown>[]) {
  const skd = soalList.filter((x) => x.subtes !== "SKB");
  const skb = soalList.filter((x) => x.subtes === "SKB");
  const s: BerkasKonten[] = [
    ...(skd.length ? [{ path: BERKAS_SKD, data: batch(skd) }] : []),
    ...(skb.length ? [{ path: BERKAS_SKB, data: batch(skb, { batch: "batch-skb" }) }] : []),
  ];
  return validasiKonten({ kisiKisi, soal: s, materi: [materiDeret], jabatan: [jabatanPk] });
}

const impor = (soalList: Record<string, unknown>[], dryRun = false) =>
  imporKonten(
    db,
    { kisiKisi, seleksi, laporan: konten(soalList), berkas: [BERKAS_SKD, BERKAS_SKB] },
    { dryRun },
  );

const ambil = async (id: string) => (await db.select().from(soal).where(eq(soal.id, id)))[0];

const tiu = soalTiu({ subtopik: "deret-bertingkat" });
const skb = soalTiu({
  id: "skb-pk-1",
  subtes: "SKB",
  topik: undefined,
  jabatan: "pranata-komputer-ap",
  hitung: undefined,
  pertanyaan: "Protokol untuk mengirim surel adalah",
  opsi: [
    { k: "A", teks: "SMTP" },
    { k: "B", teks: "FTP" },
    { k: "C", teks: "DHCP" },
    { k: "D", teks: "SNMP" },
    { k: "E", teks: "ARP" },
  ],
  kunci: "A",
});

describe("imporKonten", () => {
  it("impor pertama: soal baru berstatus perlu_ditinjau dengan relasi & bendera", async () => {
    const h = await impor([tiu, soalTkp({ periksa: undefined }), skb]);
    expect(h).toMatchObject({ baru: 3, diperbarui: 0, kembaliDitinjau: 0, tetap: 0 });
    expect(h.jabatan.baru).toBe(1);
    expect(h.materi.baru).toBe(1);
    expect(h.kartu.baru).toBe(1);

    const s = await ambil("tiu-deret-1");
    expect(s.status).toBe("perlu_ditinjau");
    expect(s.versi).toBe(1);
    expect(s.dibuatAi).toBe(true);
    expect(s.bendera).toEqual(["subtopik-draf"]);
    const [st] = await db.select().from(topik).where(eq(topik.id, s.subtopikId!));
    expect(st).toMatchObject({ slug: "deret-bertingkat", resmi: false, status: "draf" });

    expect((await ambil("tkp-pelayanan-1")).bendera).toEqual(["belum-diperiksa"]);
    const sk = await ambil("skb-pk-1");
    const [j] = await db.select().from(jabatan).where(eq(jabatan.id, sk.jabatanId!));
    expect(j).toMatchObject({ jumlahSoal: 100, durasiMenit: 90 });

    const runs = await db.select().from(importRun);
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ baru: 3, file: [BERKAS_SKD, BERKAS_SKB] });
  });

  it("idempoten: impor ulang tanpa perubahan tidak menulis ulang isi", async () => {
    await impor([tiu, skb]);
    const h = await impor([tiu, skb]);
    expect(h).toMatchObject({ baru: 0, diperbarui: 0, kembaliDitinjau: 0, tetap: 2 });
    expect(h.materi).toEqual({ baru: 0, diperbarui: 0 });
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(soal);
    expect(n).toBe(2);
  });

  it("isi berubah pada soal belum ditinjau → diperbarui, versi naik", async () => {
    await impor([tiu]);
    const h = await impor([{ ...tiu, versiSederhana: "Kali dua, tambah satu." }]);
    expect(h).toMatchObject({ diperbarui: 1, kembaliDitinjau: 0 });
    const s = await ambil("tiu-deret-1");
    expect(s).toMatchObject({
      versi: 2,
      status: "perlu_ditinjau",
      versiSederhana: "Kali dua, tambah satu.",
    });
  });

  it("soal terverifikasi yang isinya berubah kembali perlu ditinjau", async () => {
    await impor([tiu]);
    await db
      .update(soal)
      .set({ status: "terverifikasi", ditinjauPada: new Date() })
      .where(eq(soal.id, "tiu-deret-1"));

    // mengubah hasil periksa saja tidak memicu tinjau ulang
    await impor([{ ...tiu, periksa: { hasil: "ragu", catatan: "x", tanggal: "2026-12-19" } }]);
    let s = await ambil("tiu-deret-1");
    expect(s.status).toBe("terverifikasi");
    expect(s.bendera).toContain("periksa-ragu");

    const h = await impor([{ ...tiu, pertanyaan: "Lanjutkan deret: 2, 5, 11, 23, 47, ..." }]);
    expect(h.kembaliDitinjau).toBe(1);
    s = await ambil("tiu-deret-1");
    expect(s).toMatchObject({ status: "perlu_ditinjau", versi: 2, ditinjauPada: null });
  });

  it("soal berstatus ditolak tidak ditimpa", async () => {
    await impor([tiu]);
    await db
      .update(soal)
      .set({ status: "ditolak", alasanTolak: "ambigu" })
      .where(eq(soal.id, "tiu-deret-1"));
    const h = await impor([{ ...tiu, pertanyaan: "Versi baru" }]);
    expect(h.dilewatiDitolak).toBe(1);
    const s = await ambil("tiu-deret-1");
    expect(s).toMatchObject({ status: "ditolak", versi: 1, alasanTolak: "ambigu" });
    expect(s.pertanyaan).not.toBe("Versi baru");
  });

  it("soal gagal validasi tidak diimpor dan dihitung", async () => {
    const h = await impor([
      tiu,
      soalTiu({ id: "salah-kunci", kunci: "A", pertanyaan: "Deret 2,5,11,23,47 lagi?" }),
    ]);
    expect(h.baru).toBe(1);
    expect(h.ditolakValidasi).toBe(1);
    expect(await ambil("salah-kunci")).toBeUndefined();
  });

  it("dry-run tidak menulis apa pun", async () => {
    const h = await impor([tiu, skb], true);
    expect(h.baru).toBe(2);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(soal);
    expect(n).toBe(0);
    expect(await db.select().from(importRun)).toHaveLength(0);
  });

  it("status subtopik yang sudah disetujui tidak turun kembali ke draf", async () => {
    await impor([tiu]);
    await db.update(topik).set({ status: "disetujui" }).where(eq(topik.slug, "deret-bertingkat"));
    await impor([tiu]);
    const [st] = await db.select().from(topik).where(eq(topik.slug, "deret-bertingkat"));
    expect(st.status).toBe("disetujui");
  });

  it("materi dan kartu yang berubah kembali menjadi draf", async () => {
    await impor([tiu]);
    await db.update(materi).set({ status: "disetujui" });
    await db.update(kartu).set({ status: "disetujui" });
    materiDeret.data.ringkasan = "Ringkasan baru.";
    materiDeret.data.kartu[0].belakang = "Beda tetap.";
    try {
      const h = await impor([tiu]);
      expect(h.materi.diperbarui).toBe(1);
      expect(h.kartu.diperbarui).toBe(1);
      expect((await db.select().from(materi))[0]).toMatchObject({
        status: "draf",
        ringkasan: "Ringkasan baru.",
      });
      expect((await db.select().from(kartu))[0].status).toBe("draf");
    } finally {
      materiDeret.data.ringkasan = "Deret angka: cari selisih, rasio, atau pola bertingkat.";
      materiDeret.data.kartu[0].belakang = "Selisih tetap.";
    }
  });

  it("tidak menimpa pengaturan yang sudah diubah admin", async () => {
    await impor([tiu]);
    await db.execute(
      sql`UPDATE pengaturan SET value = jsonb_set(value, '{durasiMenit}', '90') WHERE key = 'seleksi.skd'`,
    );
    await impor([tiu]);
    const [p] = await db.select().from(pengaturan).where(eq(pengaturan.key, "seleksi.skd"));
    expect((p.value as { durasiMenit: number }).durasiMenit).toBe(90);
  });
});

describe("hash konten", () => {
  it("jsonStabil tidak bergantung urutan kunci", () => {
    expect(jsonStabil({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(
      jsonStabil({ a: [{ c: 3, d: 2 }], b: 1 }),
    );
  });

  it("hashSoal mengabaikan periksa dan hitung", () => {
    const a = soalSchema.parse(soalTiu());
    const b = soalSchema.parse(soalTiu({ periksa: undefined, hitung: undefined }));
    expect(hashSoal(a)).toBe(hashSoal(b));
    expect(hashSoal(a)).not.toBe(hashSoal(soalSchema.parse(soalTiu({ kesulitan: "sulit" }))));
  });
});
