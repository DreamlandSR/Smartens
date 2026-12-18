import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditLog, inviteCode, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { VERSI_PERSETUJUAN } from "@/lib/auth/konstanta";
import { GalatAkses, kePengguna } from "@/server/akses";
import { buatAuth, type Auth } from "@/server/auth";
import { izinkanLaju } from "@/server/batas-laju";
import { buatUndangan, daftarInput, daftarPeserta, normalisasiKode } from "@/server/undangan";
import { buatDbUji } from "../bantuan/db-uji";

let db: Db;
let tutup: () => Promise<void>;
let auth: Auth;
const admin = { id: "", role: "admin" as const };
let n = 0;

const input = (kode: string, ekstra: Partial<Record<string, unknown>> = {}) =>
  daftarInput.parse({
    kode,
    nama: "Peserta Uji",
    email: `peserta${++n}@contoh.test`,
    sandi: "sandi-uji-panjang-1",
    setuju: true,
    ...ekstra,
  });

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
    body: { name: "Admin Uji", email: "admin@contoh.test", password: "sandi-admin-uji-1" },
  });
  await db.update(user).set({ role: "admin" }).where(eq(user.id, r.user.id));
  admin.id = r.user.id;
}, 60_000);

afterAll(async () => tutup());

async function kode(opsi: { maxUses?: number; berlakuHari?: number } = {}) {
  return (await buatUndangan(db, admin, opsi)).code;
}

describe("buatUndangan", () => {
  it("membuat kode berformat SMT-XXXX-XXXX dan mencatat audit", async () => {
    const u = await buatUndangan(db, admin, { maxUses: 3, note: "teman kantor" });
    expect(u.code).toMatch(/^SMT-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(u.maxUses).toBe(3);
    const log = await db.select().from(auditLog).where(eq(auditLog.target, u.id));
    expect(log[0]).toMatchObject({ actorId: admin.id, aksi: "undangan.buat" });
  });

  it("peserta ditolak di aksi admin", async () => {
    await expect(buatUndangan(db, { id: "x", role: "peserta" }, {})).rejects.toBeInstanceOf(
      GalatAkses,
    );
  });
});

describe("daftarPeserta", () => {
  it("berhasil: peran peserta, persetujuan tercatat, kuota bertambah", async () => {
    const k = await kode();
    const h = await daftarPeserta(db, auth, input(k.toLowerCase().replace(/-/g, "- ")));
    expect(h.ok).toBe(true);
    if (!h.ok) return;
    const [u] = await db.select().from(user).where(eq(user.id, h.userId));
    expect(u.role).toBe("peserta");
    expect(u.consentVersion).toBe(VERSI_PERSETUJUAN);
    expect(u.consentAt).toBeInstanceOf(Date);
    const [i] = await db.select().from(inviteCode).where(eq(inviteCode.code, k));
    expect(i.usedCount).toBe(1);
  });

  it("kode tidak dikenal ditolak", async () => {
    expect(await daftarPeserta(db, auth, input("SMT-TIDAK-ADA"))).toEqual({
      ok: false,
      alasan: "kode-tidak-berlaku",
    });
  });

  it("kode kedaluwarsa ditolak", async () => {
    const k = await kode();
    await db
      .update(inviteCode)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(inviteCode.code, k));
    expect((await daftarPeserta(db, auth, input(k))).ok).toBe(false);
  });

  it("kode nonaktif ditolak", async () => {
    const k = await kode();
    await db.update(inviteCode).set({ aktif: false }).where(eq(inviteCode.code, k));
    expect((await daftarPeserta(db, auth, input(k))).ok).toBe(false);
  });

  it("kode habis ditolak", async () => {
    const k = await kode({ maxUses: 1 });
    expect((await daftarPeserta(db, auth, input(k))).ok).toBe(true);
    expect(await daftarPeserta(db, auth, input(k))).toMatchObject({ alasan: "kode-tidak-berlaku" });
  });

  it("balapan: 5 pendaftaran serentak pada kode berkuota 2 → tepat 2 berhasil", async () => {
    const k = await kode({ maxUses: 2 });
    const hasil = await Promise.all(
      Array.from({ length: 5 }, () => daftarPeserta(db, auth, input(k))),
    );
    expect(hasil.filter((h) => h.ok)).toHaveLength(2);
    const [i] = await db.select().from(inviteCode).where(eq(inviteCode.code, k));
    expect(i.usedCount).toBe(2);
  });

  it("email sudah terdaftar: gagal umum dan slot dikembalikan", async () => {
    const k = await kode({ maxUses: 2 });
    const pertama = input(k);
    expect((await daftarPeserta(db, auth, pertama)).ok).toBe(true);
    expect(await daftarPeserta(db, auth, { ...pertama })).toEqual({
      ok: false,
      alasan: "gagal-membuat-akun",
    });
    const [i] = await db.select().from(inviteCode).where(eq(inviteCode.code, k));
    expect(i.usedCount).toBe(1);
  });

  it("validasi input: sandi pendek, tanpa persetujuan, email salah", () => {
    expect(
      daftarInput.safeParse({
        kode: "x",
        nama: "Ab",
        email: "a@b.id",
        sandi: "pendek",
        setuju: true,
      }).success,
    ).toBe(false);
    expect(
      daftarInput.safeParse({
        kode: "x",
        nama: "Ab",
        email: "a@b.id",
        sandi: "cukup-panjang-1",
        setuju: false,
      }).success,
    ).toBe(false);
    expect(
      daftarInput.safeParse({
        kode: "x",
        nama: "Ab",
        email: "bukan-email",
        sandi: "cukup-panjang-1",
        setuju: true,
      }).success,
    ).toBe(false);
  });

  it("normalisasiKode", () => {
    expect(normalisasiKode("  smt-ab12 -cd34 ")).toBe("SMT-AB12-CD34");
  });
});

describe("masuk & sesi", () => {
  it("bisa masuk; sesi memuat peran dan mustChangePassword", async () => {
    const k = await kode();
    const data = input(k);
    await daftarPeserta(db, auth, data);
    const masuk = await auth.api.signInEmail({
      body: { email: data.email, password: data.sandi },
      returnHeaders: true,
    });
    const cookie = masuk.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("session_token");
    const sesi = await auth.api.getSession({
      headers: new Headers({ cookie: cookie.split(";")[0] }),
    });
    expect(sesi).not.toBeNull();
    const p = kePengguna(sesi!.user);
    expect(p).toMatchObject({ role: "peserta", mustChangePassword: false, email: data.email });
  });

  it("sandi salah ditolak", async () => {
    await expect(
      auth.api.signInEmail({ body: { email: "admin@contoh.test", password: "salah-salah-salah" } }),
    ).rejects.toThrow();
  });
});

describe("izinkanLaju", () => {
  it("5 kali per jendela, lalu ditolak", async () => {
    const hasil = [];
    for (let i = 0; i < 6; i++) hasil.push(await izinkanLaju(db, "uji:1.2.3.4", 5, 900));
    expect(hasil).toEqual([true, true, true, true, true, false]);
    expect(await izinkanLaju(db, "uji:5.6.7.8", 5, 900)).toBe(true);
  });
});

describe("handler HTTP", () => {
  const req = (path: string, body: unknown, ip = "9.9.9.9") =>
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": ip,
        origin: "http://localhost:3000",
      },
      body: JSON.stringify(body),
    });

  it("pendaftaran publik ditutup", async () => {
    const { tanganiAuth } = await import("@/server/auth-handler");
    const r = await tanganiAuth(
      auth,
      req("/sign-up/email", { name: "X", email: "x@contoh.test", password: "sandi-panjang-1" }),
    );
    expect(r.status).toBe(404);
    expect(await db.select().from(user).where(eq(user.email, "x@contoh.test"))).toHaveLength(0);
  });

  it("masuk dibatasi 5 kali per 15 menit per IP (disimpan di DB)", async () => {
    const { tanganiAuth } = await import("@/server/auth-handler");
    const authTerbatas = buatAuth({
      db,
      secret: "rahasia-uji-yang-cukup-panjang-untuk-tes-0123",
      baseURL: "http://localhost:3000",
      denganNextCookies: false,
      batasLaju: true,
    });
    const status: number[] = [];
    for (let i = 0; i < 6; i++) {
      const r = await tanganiAuth(
        authTerbatas,
        req(
          "/sign-in/email",
          { email: "admin@contoh.test", password: "salah-salah-salah" },
          "7.7.7.7",
        ),
      );
      status.push(r.status);
    }
    expect(status.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(status[5]).toBe(429);
    // IP lain belum terkena
    const lain = await tanganiAuth(
      authTerbatas,
      req(
        "/sign-in/email",
        { email: "admin@contoh.test", password: "salah-salah-salah" },
        "8.8.8.8",
      ),
    );
    expect(lain.status).toBe(401);
  });
});

describe("bootstrapAdmin", () => {
  it("ditolak bila admin sudah ada", async () => {
    const { bootstrapAdmin } = await import("@/server/bootstrap");
    await expect(
      bootstrapAdmin(db, auth, {
        email: "admin2@contoh.test",
        nama: "A",
        sandi: "sandi-panjang-sekali",
      }),
    ).rejects.toThrow(/Admin sudah ada/);
  });

  it("membuat admin pertama di DB kosong", async () => {
    const { bootstrapAdmin } = await import("@/server/bootstrap");
    const baru = await buatDbUji();
    try {
      const authBaru = buatAuth({
        db: baru.db,
        secret: "rahasia-uji-yang-cukup-panjang-untuk-tes-0123",
        baseURL: "http://localhost:3000",
        denganNextCookies: false,
      });
      const id = await bootstrapAdmin(baru.db, authBaru, {
        email: "Admin@Contoh.test",
        nama: "Admin",
        sandi: "sandi-panjang-sekali",
      });
      const [u] = await baru.db.select().from(user).where(eq(user.id, id));
      expect(u).toMatchObject({ role: "admin", email: "admin@contoh.test" });
    } finally {
      await baru.tutup();
    }
  }, 30_000);
});

describe("plugin admin", () => {
  it("peserta tidak bisa memanggil endpoint admin (mis. setel sandi)", async () => {
    const k = await kode();
    const data = input(k);
    const h = await daftarPeserta(db, auth, data);
    const masuk = await auth.api.signInEmail({
      body: { email: data.email, password: data.sandi },
      returnHeaders: true,
    });
    const cookie = (masuk.headers.get("set-cookie") ?? "").split(";")[0];
    await expect(
      auth.api.setUserPassword({
        body: { userId: h.ok ? h.userId : "", newPassword: "sandi-baru-panjang-1" },
        headers: new Headers({ cookie }),
      }),
    ).rejects.toThrow();
  });

  it("admin bisa menyetel sandi sementara", async () => {
    const k = await kode();
    const data = input(k);
    const h = await daftarPeserta(db, auth, data);
    const masuk = await auth.api.signInEmail({
      body: { email: "admin@contoh.test", password: "sandi-admin-uji-1" },
      returnHeaders: true,
    });
    const cookie = (masuk.headers.get("set-cookie") ?? "").split(";")[0];
    await auth.api.setUserPassword({
      body: { userId: h.ok ? h.userId : "", newPassword: "sandi-sementara-1" },
      headers: new Headers({ cookie }),
    });
    const lagi = await auth.api.signInEmail({
      body: { email: data.email, password: "sandi-sementara-1" },
    });
    expect(lagi.user.id).toBe(h.ok ? h.userId : "");
  });
});
