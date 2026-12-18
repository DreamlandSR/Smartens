import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditLog, inviteCode, session, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { GalatAkses } from "@/server/akses";
import {
  buatSandiSementara,
  daftarPengguna,
  daftarUndangan,
  nonaktifkanUndangan,
  ringkasanAdmin,
  setelAktifPengguna,
  setelSandiSementara,
  statusUndangan,
} from "@/server/admin-pengguna";
import { buatAuth, type Auth } from "@/server/auth";
import { buatUndangan, daftarInput, daftarPeserta } from "@/server/undangan";
import { buatDbUji } from "../bantuan/db-uji";

let db: Db;
let tutup: () => Promise<void>;
let auth: Auth;
const admin = { id: "", role: "admin" as const };
const peserta = { id: "", role: "peserta" as const };
const SANDI = "sandi-peserta-uji-1";
let n = 0;

async function pesertaBaru() {
  const k = (await buatUndangan(db, admin, {})).code;
  const email = `p${++n}@contoh.test`;
  const h = await daftarPeserta(
    db,
    auth,
    daftarInput.parse({ kode: k, nama: "Uji", email, sandi: SANDI, setuju: true }),
  );
  if (!h.ok) throw new Error("gagal daftar");
  return { id: h.userId, email };
}

const auditUntuk = (target: string) =>
  db.select().from(auditLog).where(eq(auditLog.target, target));

beforeAll(async () => {
  ({ db, tutup } = await buatDbUji());
  auth = buatAuth({
    db,
    secret: "rahasia-uji-yang-cukup-panjang-untuk-tes-0123",
    baseURL: "http://localhost:3000",
    denganNextCookies: false,
    batasLaju: false,
  });
  const r = await auth.api.signUpEmail({
    body: { name: "Admin", email: "admin@contoh.test", password: "sandi-admin-uji-1" },
  });
  await db.update(user).set({ role: "admin" }).where(eq(user.id, r.user.id));
  admin.id = r.user.id;
  peserta.id = (await pesertaBaru()).id;
}, 60_000);

afterAll(async () => tutup());

describe("otorisasi", () => {
  it("peserta ditolak di semua fungsi admin", async () => {
    const tolak = (p: Promise<unknown>) => expect(p).rejects.toBeInstanceOf(GalatAkses);
    await tolak(daftarUndangan(db, peserta));
    await tolak(nonaktifkanUndangan(db, peserta, "x"));
    await tolak(daftarPengguna(db, peserta));
    await tolak(setelSandiSementara(db, auth, peserta, admin.id));
    await tolak(setelAktifPengguna(db, peserta, admin.id, false));
    await tolak(ringkasanAdmin(db, peserta));
  });

  it("admin tidak bisa menargetkan dirinya sendiri", async () => {
    await expect(setelAktifPengguna(db, admin, admin.id, false)).rejects.toBeInstanceOf(GalatAkses);
    await expect(setelSandiSementara(db, auth, admin, admin.id)).rejects.toBeInstanceOf(GalatAkses);
  });
});

describe("undangan", () => {
  it("statusUndangan", () => {
    const dasar = { aktif: true, expiresAt: null, usedCount: 0, maxUses: 2 };
    expect(statusUndangan(dasar)).toBe("aktif");
    expect(statusUndangan({ ...dasar, aktif: false })).toBe("nonaktif");
    expect(statusUndangan({ ...dasar, usedCount: 2 })).toBe("habis");
    expect(statusUndangan({ ...dasar, expiresAt: new Date(Date.now() - 1) })).toBe("kedaluwarsa");
  });

  it("nonaktifkan: kode tidak bisa dipakai lagi dan tercatat di audit", async () => {
    const u = await buatUndangan(db, admin, { maxUses: 5 });
    await nonaktifkanUndangan(db, admin, u.id);
    const daftar = await daftarUndangan(db, admin);
    expect(daftar.find((d) => d.id === u.id)?.status).toBe("nonaktif");
    const h = await daftarPeserta(
      db,
      auth,
      daftarInput.parse({
        kode: u.code,
        nama: "Xi",
        email: "x@contoh.test",
        sandi: SANDI,
        setuju: true,
      }),
    );
    expect(h.ok).toBe(false);
    expect((await auditUntuk(u.id)).map((a) => a.aksi)).toEqual([
      "undangan.buat",
      "undangan.nonaktifkan",
    ]);
  });

  it("daftar memuat pemakaian", async () => {
    const [u] = await db.select().from(inviteCode).limit(1);
    const d = (await daftarUndangan(db, admin)).find((x) => x.id === u.id);
    expect(d).toMatchObject({ usedCount: u.usedCount, maxUses: u.maxUses });
  });
});

describe("sandi sementara", () => {
  it("format mudah dibaca dan acak", () => {
    const a = buatSandiSementara();
    expect(a).toMatch(/^[A-Za-z2-9]{5}-[A-Za-z2-9]{5}-[A-Za-z2-9]{5}$/);
    expect(a.length).toBeGreaterThanOrEqual(10);
    expect(buatSandiSementara()).not.toBe(a);
  });

  it("sandi lama tidak berlaku, sandi sementara berlaku, wajib ganti, sesi dicabut", async () => {
    const p = await pesertaBaru();
    await auth.api.signInEmail({ body: { email: p.email, password: SANDI } });
    expect(await db.select().from(session).where(eq(session.userId, p.id))).toHaveLength(2);

    const sementara = await setelSandiSementara(db, auth, admin, p.id);

    expect(await db.select().from(session).where(eq(session.userId, p.id))).toHaveLength(0);
    await expect(
      auth.api.signInEmail({ body: { email: p.email, password: SANDI } }),
    ).rejects.toThrow();
    const masuk = await auth.api.signInEmail({ body: { email: p.email, password: sementara } });
    expect(masuk.user.id).toBe(p.id);
    const [u] = await db.select().from(user).where(eq(user.id, p.id));
    expect(u.mustChangePassword).toBe(true);

    const log = await auditUntuk(p.id);
    expect(log.map((a) => a.aksi)).toContain("pengguna.sandi-sementara");
    expect(JSON.stringify(log)).not.toContain(sementara);
  });

  it("tidak bisa menargetkan admin lain", async () => {
    const r = await auth.api.signUpEmail({
      body: { name: "Admin 2", email: "admin2@contoh.test", password: "sandi-admin-uji-2" },
    });
    await db.update(user).set({ role: "admin" }).where(eq(user.id, r.user.id));
    await expect(setelSandiSementara(db, auth, admin, r.user.id)).rejects.toBeInstanceOf(
      GalatAkses,
    );
  });
});

describe("nonaktifkan pengguna", () => {
  it("peserta nonaktif tidak bisa masuk, sesi dicabut; bisa diaktifkan lagi", async () => {
    const p = await pesertaBaru();
    await auth.api.signInEmail({ body: { email: p.email, password: SANDI } });

    await setelAktifPengguna(db, admin, p.id, false);
    expect(await db.select().from(session).where(eq(session.userId, p.id))).toHaveLength(0);
    await expect(
      auth.api.signInEmail({ body: { email: p.email, password: SANDI } }),
    ).rejects.toThrow();

    await setelAktifPengguna(db, admin, p.id, true);
    const masuk = await auth.api.signInEmail({ body: { email: p.email, password: SANDI } });
    expect(masuk.user.id).toBe(p.id);
    expect((await auditUntuk(p.id)).map((a) => a.aksi)).toEqual(
      expect.arrayContaining(["pengguna.nonaktifkan", "pengguna.aktifkan"]),
    );
  });

  it("daftar pengguna dan ringkasan", async () => {
    const daftar = await daftarPengguna(db, admin);
    expect(daftar[0].role).toBe("admin");
    expect(Object.keys(daftar[0])).not.toContain("password");
    const r = await ringkasanAdmin(db, admin);
    expect(r.pengguna).toBe(daftar.length);
  });
});
