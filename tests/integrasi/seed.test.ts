import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { pengaturan, subtes, topik } from "@/db/schema";
import { seedDasar } from "@/db/seed";
import type { Db } from "@/db/types";
import { muatKontenDasar } from "@/lib/content/muat";
import { pengaturanSkdSchema } from "@/lib/content/schema";
import { buatDbUji } from "../bantuan/db-uji";

/** Drizzle membungkus galat Postgres; pesan aslinya (nama constraint) ada di `cause`. */
async function galatDb(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    const sebab = (e as { cause?: { message?: string } }).cause;
    return sebab?.message ?? String(e);
  }
  throw new Error("query seharusnya gagal");
}

let db: Db;
let tutup: () => Promise<void>;

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
});
afterAll(async () => tutup());

describe("migrasi + seed dasar", () => {
  it("memuat 4 subtes, 21 topik resmi, dan 3 pengaturan", async () => {
    const { kisiKisi, seleksi } = await muatKontenDasar();
    const hasil = await seedDasar(db, kisiKisi, seleksi);
    expect(hasil).toEqual({ subtes: 4, topik: 21, pengaturan: 3 });

    const jumlahTopik = await db
      .select({ subtes: topik.subtesKode, n: sql<number>`count(*)::int` })
      .from(topik)
      .groupBy(topik.subtesKode);
    expect(Object.fromEntries(jumlahTopik.map((r) => [r.subtes, r.n]))).toEqual({
      TWK: 5,
      TIU: 10,
      TKP: 6,
    });
  });

  it("idempoten: dijalankan ulang tidak menggandakan data", async () => {
    const { kisiKisi, seleksi } = await muatKontenDasar();
    await seedDasar(db, kisiKisi, seleksi);
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(topik);
    expect(n).toBe(21);
    const [{ n: nSubtes }] = await db.select({ n: sql<number>`count(*)::int` }).from(subtes);
    expect(nSubtes).toBe(4);
  });

  it("menyimpan ambang batas Kepmen 674/2026 yang valid", async () => {
    const [baris] = await db.select().from(pengaturan).where(eq(pengaturan.key, "seleksi.skd"));
    const skd = pengaturanSkdSchema.parse(baris.value);
    expect(skd.komposisi).toEqual({ TWK: 30, TIU: 35, TKP: 45 });
    expect(skd.nilaiMaksimum.total).toBe(550);
    expect(skd.skemaAmbangBatas.find((s) => s.kode === "umum")?.minimum).toEqual({
      TWK: 65,
      TIU: 80,
      TKP: 166,
    });
    expect(baris.acuan).toContain("674 Tahun 2026");
  });

  it("topik TIU punya kelompok verbal/numerik/figural", async () => {
    const baris = await db
      .select({ kelompok: topik.kelompok, n: sql<number>`count(*)::int` })
      .from(topik)
      .where(eq(topik.subtesKode, "TIU"))
      .groupBy(topik.kelompok);
    expect(Object.fromEntries(baris.map((r) => [r.kelompok, r.n]))).toEqual({
      verbal: 3,
      numerik: 4,
      figural: 3,
    });
  });
});

describe("batasan skema", () => {
  it("menolak soal TKP yang punya kunci", async () => {
    const [t] = await db.select().from(topik).where(eq(topik.slug, "pelayanan-publik"));
    expect(
      await galatDb(
        db.execute(sql`
          INSERT INTO soal (id, subtes_kode, topik_id, kesulitan, tipe, pertanyaan, opsi, kunci, pembahasan, content_hash)
          VALUES ('uji-1', 'TKP', ${t.id}, 'mudah', 'tkp_berbobot', 'x', '[]'::jsonb, 'A', '{"langkah":[]}'::jsonb, 'h')
        `),
      ),
    ).toMatch(/soal_kunci_sesuai_tipe/);
    // Kontrol: baris yang sama tanpa kunci diterima.
    await db.execute(sql`
      INSERT INTO soal (id, subtes_kode, topik_id, kesulitan, tipe, pertanyaan, opsi, kunci, pembahasan, content_hash)
      VALUES ('uji-1', 'TKP', ${t.id}, 'mudah', 'tkp_berbobot', 'x', '[]'::jsonb, NULL, '{"langkah":[]}'::jsonb, 'h')
    `);
  });

  it("hanya boleh ada satu sesi simulasi berjalan per pengguna", async () => {
    await db.execute(
      sql`INSERT INTO "user" (id, name, email) VALUES ('u1', 'Uji', 'uji@contoh.test')`,
    );
    const sesi = sql`
      INSERT INTO sesi_simulasi (user_id, jenis, durasi_menit, batas_pada, soal_ids, snapshot_pengaturan)
      VALUES ('u1', 'skd', 100, now() + interval '100 minutes', '{}', '{}'::jsonb)`;
    await db.execute(sesi);
    expect(await galatDb(db.execute(sesi))).toMatch(/sesi_satu_berjalan_uq/);
  });

  it("menghapus pengguna ikut menghapus data aktivitasnya", async () => {
    await db.execute(
      sql`INSERT INTO aktivitas_harian (user_id, tanggal, jumlah_jawaban) VALUES ('u1', '2026-12-17', 3)`,
    );
    await db.execute(sql`DELETE FROM "user" WHERE id = 'u1'`);
    const sisa = (await db.execute(
      sql`SELECT (SELECT count(*) FROM aktivitas_harian WHERE user_id='u1')::int AS a,
                 (SELECT count(*) FROM sesi_simulasi WHERE user_id='u1')::int AS s`,
    )) as unknown as { rows: { a: number; s: number }[] };
    expect(sisa.rows[0]).toEqual({ a: 0, s: 0 });
  });
});
