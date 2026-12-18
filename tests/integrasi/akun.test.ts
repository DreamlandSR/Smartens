import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kartu, lencanaPengguna, soal, topik, ulasanKartu, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { VERSI_PERSETUJUAN } from "@/lib/auth/konstanta";
import { kePengguna } from "@/server/akses";
import { eksporData, hapusAkun, profil, setujuiPersetujuan, ubahProfil } from "@/server/akun";
import { buatAuth, type Auth } from "@/server/auth";
import { jawabLatihan, laporkanSoal } from "@/server/latihan";
import { mulaiSimulasi, simpanJawaban } from "@/server/simulasi";
import { buatDbUji } from "../bantuan/db-uji";
import { imporKontenNyata } from "../bantuan/impor-nyata";

let db: Db;
let tutup: () => Promise<void>;
let auth: Auth;
const SANDI = "sandi-uji-panjang-1";

async function buatPengguna(email: string, peran: "admin" | "peserta" = "peserta") {
  const r = await auth.api.signUpEmail({ body: { name: "Uji", email, password: SANDI } });
  await db
    .update(user)
    .set({ role: peran, consentVersion: VERSI_PERSETUJUAN, consentAt: new Date() })
    .where(eq(user.id, r.user.id));
  return { id: r.user.id };
}

/** Isi semua tabel milik pengguna. */
async function isiData(p: { id: string }) {
  const [s] = await db.select().from(soal).limit(1);
  await jawabLatihan(db, p, { soalId: s.id, pilihan: "A" });
  await laporkanSoal(db, p, { soalId: s.id, alasan: "Laporan dengan teks bebas" });
  const { id } = await mulaiSimulasi(
    db,
    p,
    { jenis: "skd" },
    { uji: { kuota: { TWK: 1, TIU: 1, TKP: 1 } } },
  );
  await simpanJawaban(db, p, id, { posisi: 0, pilihan: "B", ragu: true });
  const [t] = await db.select().from(topik).limit(1);
  await db
    .insert(kartu)
    .values({ id: `kartu-${p.id}`, topikId: t.id, depan: "D", belakang: "B", contentHash: "x" })
    .onConflictDoNothing();
  await db
    .insert(ulasanKartu)
    .values({ userId: p.id, kartuId: `kartu-${p.id}`, jatuhTempo: new Date() });
  await db.insert(lencanaPengguna).values({ userId: p.id, kode: "pertama" });
  await auth.api.signInEmail({ body: { email: (await profil(db, p))!.email, password: SANDI } });
}

/** Jumlah kemunculan `id` di SEMUA kolom teks semua tabel publik (kecuali target audit_log). */
async function jejak(id: string) {
  const kolom = (await db.execute(sql`
    select table_name, column_name from information_schema.columns
    where table_schema = 'public' and data_type in ('text', 'character varying')
  `)) as unknown as { rows: { table_name: string; column_name: string }[] };
  const temuan: string[] = [];
  for (const k of kolom.rows) {
    if (k.table_name === "audit_log" && k.column_name === "target") continue;
    const r = (await db.execute(
      sql`select count(*)::int as n from ${sql.identifier(k.table_name)} where ${sql.identifier(k.column_name)} = ${id}`,
    )) as unknown as { rows: { n: number }[] };
    if (r.rows[0].n) temuan.push(`${k.table_name}.${k.column_name}`);
  }
  return temuan;
}

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  auth = buatAuth({
    db,
    secret: "rahasia-uji-yang-cukup-panjang-untuk-tes-0123",
    baseURL: "http://localhost:3000",
    denganNextCookies: false,
    batasLaju: false,
  });
  await imporKontenNyata(db);
  await db.update(soal).set({ status: "terverifikasi" });
}, 60_000);
afterAll(async () => tutup());

describe("persetujuan", () => {
  it("versi lama/kosong → perlu persetujuan; setujui mencatat versi & waktu", async () => {
    const p = await buatPengguna("setuju@contoh.test");
    await db.update(user).set({ consentVersion: "2026-01-01" }).where(eq(user.id, p.id));
    const lama = (await db.select().from(user).where(eq(user.id, p.id)))[0];
    expect(kePengguna(lama).perluPersetujuan).toBe(true);
    expect(kePengguna({ ...lama, consentVersion: null }).perluPersetujuan).toBe(true);
    await setujuiPersetujuan(db, p, new Date("2026-12-18T00:00:00Z"));
    const baru = (await db.select().from(user).where(eq(user.id, p.id)))[0];
    expect(baru).toMatchObject({
      consentVersion: VERSI_PERSETUJUAN,
      consentAt: new Date("2026-12-18T00:00:00Z"),
    });
    expect(kePengguna(baru).perluPersetujuan).toBe(false);
  });
});

describe("profil", () => {
  it("ubah nama & zona; validasi", async () => {
    const p = await buatPengguna("profil@contoh.test");
    await ubahProfil(db, p, { nama: "  Rina  ", zona: "Asia/Makassar" });
    expect(await profil(db, p)).toMatchObject({ nama: "Rina", zona: "Asia/Makassar" });
    await expect(ubahProfil(db, p, { nama: "R", zona: "Asia/Jakarta" })).rejects.toThrow();
    await expect(ubahProfil(db, p, { nama: "Rina", zona: "Europe/London" })).rejects.toThrow();
  });
});

describe("ekspor", () => {
  it("memuat semua data milik pengguna, tanpa rahasia, tanpa data orang lain", async () => {
    const a = await buatPengguna("ekspor-a@contoh.test");
    const b = await buatPengguna("ekspor-b@contoh.test");
    await isiData(a);
    await isiData(b);
    const e = await eksporData(db, a);
    expect(e.profil).toMatchObject({ id: a.id, email: "ekspor-a@contoh.test" });
    expect(e.jawabanLatihan).toHaveLength(1);
    expect(e.aktivitasHarian).toHaveLength(1);
    expect(e.simulasi).toHaveLength(1);
    expect(e.simulasi[0].jawaban).toEqual([
      expect.objectContaining({ nomor: 1, pilihan: "B", ragu: true }),
    ]);
    expect(e.kartuBelajar).toHaveLength(1);
    expect(e.lencana).toHaveLength(1);
    expect(e.laporanSoal).toEqual([
      expect.objectContaining({ alasan: "Laporan dengan teks bebas" }),
    ]);
    expect(e.sesiMasuk.length).toBeGreaterThan(0);
    const teks = JSON.stringify(e);
    expect(teks).not.toContain(b.id);
    expect(teks).not.toMatch(/"password"|"token"|"accessToken"|"\$2|scrypt/i);
  });
});

describe("hapus akun", () => {
  it("konfirmasi harus tepat HAPUS; sandi salah ditolak tanpa menghapus", async () => {
    const p = await buatPengguna("hapus-salah@contoh.test");
    await expect(
      hapusAkun(db, auth, p, { konfirmasi: "hapus" as "HAPUS", sandi: SANDI }),
    ).rejects.toThrow();
    expect(await hapusAkun(db, auth, p, { konfirmasi: "HAPUS", sandi: "salah-sandi-123" })).toEqual(
      {
        ok: false,
        alasan: "sandi-salah",
      },
    );
    expect(await profil(db, p)).not.toBeNull();
  });

  it("cascade: tidak ada baris tersisa yang memuat ID pengguna; pengguna lain utuh", async () => {
    const p = await buatPengguna("hapus@contoh.test");
    const lain = await buatPengguna("tetap@contoh.test");
    await isiData(p);
    await isiData(lain);
    expect((await jejak(p.id)).length).toBeGreaterThan(5);
    expect(await hapusAkun(db, auth, p, { konfirmasi: "HAPUS", sandi: SANDI })).toEqual({
      ok: true,
    });
    expect(await jejak(p.id)).toEqual([]);
    expect(await profil(db, p)).toBeNull();
    // Laporan (teks bebas) ikut terhapus, bukan hanya dilepas (user_id null) dari pengguna
    const yatim = (await db.execute(
      sql`select count(*)::int as n from laporan_soal where user_id is null`,
    )) as unknown as { rows: { n: number }[] };
    expect(yatim.rows[0].n).toBe(0);
    expect((await jejak(lain.id)).length).toBeGreaterThan(5);
  });

  it("admin terakhir tidak bisa menghapus dirinya; bila ada admin lain boleh", async () => {
    const a1 = await buatPengguna("admin1@contoh.test", "admin");
    expect(await hapusAkun(db, auth, a1, { konfirmasi: "HAPUS", sandi: SANDI })).toEqual({
      ok: false,
      alasan: "admin-terakhir",
    });
    await buatPengguna("admin2@contoh.test", "admin");
    expect(await hapusAkun(db, auth, a1, { konfirmasi: "HAPUS", sandi: SANDI })).toEqual({
      ok: true,
    });
  });
});
