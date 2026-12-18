/**
 * Fungsi inti admin untuk pengguna dan undangan. Setiap fungsi memeriksa peran aktor
 * (pastikanAdmin) dan mencatat aksi ke audit_log (tanpa sandi atau data sensitif).
 */
import { randomInt } from "node:crypto";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { account, auditLog, inviteCode, session, user } from "@/db/schema";
import type { Db } from "@/db/types";
import type { Auth } from "./auth";
import { GalatAkses, pastikanAdmin, type Pengguna } from "./akses";

type Aktor = Pick<Pengguna, "id" | "role">;

async function catat(db: Db, aktor: Aktor, aksi: string, target: string, meta?: object) {
  await db.insert(auditLog).values({ actorId: aktor.id, aksi, target, meta: meta ?? null });
}

// ─── Undangan ────────────────────────────────────────────────────────────────
export type StatusUndangan = "aktif" | "nonaktif" | "kedaluwarsa" | "habis";

export function statusUndangan(
  u: { aktif: boolean; expiresAt: Date | null; usedCount: number; maxUses: number },
  sekarang = new Date(),
): StatusUndangan {
  if (!u.aktif) return "nonaktif";
  if (u.expiresAt && u.expiresAt <= sekarang) return "kedaluwarsa";
  if (u.usedCount >= u.maxUses) return "habis";
  return "aktif";
}

export async function daftarUndangan(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  const baris = await db.select().from(inviteCode).orderBy(desc(inviteCode.createdAt)).limit(200);
  return baris.map((u) => ({ ...u, status: statusUndangan(u) }));
}

export async function nonaktifkanUndangan(db: Db, aktor: Aktor, id: string) {
  pastikanAdmin(aktor);
  const [u] = await db
    .update(inviteCode)
    .set({ aktif: false })
    .where(eq(inviteCode.id, id))
    .returning({ id: inviteCode.id });
  if (!u) throw new Error("Undangan tidak ditemukan");
  await catat(db, aktor, "undangan.nonaktifkan", id);
}

// ─── Pengguna ────────────────────────────────────────────────────────────────
/** Daftar pengguna tanpa data aktivitas per orang. */
export async function daftarPengguna(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
    })
    .from(user)
    .orderBy(asc(user.role), desc(user.createdAt));
}

async function ambilTarget(db: Db, aktor: Aktor, userId: string) {
  if (userId === aktor.id) throw new GalatAkses("Tidak bisa melakukan aksi ini pada akun sendiri");
  const [t] = await db
    .select({ id: user.id, role: user.role })
    .from(user)
    .where(eq(user.id, userId));
  if (!t) throw new Error("Pengguna tidak ditemukan");
  if (t.role === "admin") throw new GalatAkses("Tidak bisa melakukan aksi ini pada admin lain");
  return t;
}

const HURUF_SANDI = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Sandi sementara mudah dibaca: 3 blok × 5 karakter, mis. "k7Qmz-Pa3xR-t9Hwe" (≈ 85 bit). */
export function buatSandiSementara(): string {
  const blok = () =>
    Array.from({ length: 5 }, () => HURUF_SANDI[randomInt(HURUF_SANDI.length)]).join("");
  return `${blok()}-${blok()}-${blok()}`;
}

/**
 * Menyetel sandi sementara: hash disimpan, peserta wajib mengganti saat masuk,
 * semua sesinya dicabut. Sandi dikembalikan SEKALI untuk ditampilkan ke admin.
 */
export async function setelSandiSementara(db: Db, auth: Auth, aktor: Aktor, userId: string) {
  pastikanAdmin(aktor);
  await ambilTarget(db, aktor, userId);
  const sandi = buatSandiSementara();
  const ctx = await auth.$context;
  const hash = await ctx.password.hash(sandi);
  const diubah = await db
    .update(account)
    .set({ password: hash, updatedAt: new Date() })
    .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
    .returning({ id: account.id });
  if (!diubah.length) throw new Error("Akun ini tidak memakai kata sandi");
  await db.update(user).set({ mustChangePassword: true }).where(eq(user.id, userId));
  await db.delete(session).where(eq(session.userId, userId));
  await catat(db, aktor, "pengguna.sandi-sementara", userId);
  return sandi;
}

/** Menonaktifkan (blokir) atau mengaktifkan kembali peserta; menonaktifkan mencabut semua sesinya. */
export async function setelAktifPengguna(db: Db, aktor: Aktor, userId: string, aktif: boolean) {
  pastikanAdmin(aktor);
  await ambilTarget(db, aktor, userId);
  await db
    .update(user)
    .set(
      aktif
        ? { banned: false, banReason: null, banExpires: null }
        : { banned: true, banReason: "Dinonaktifkan admin" },
    )
    .where(eq(user.id, userId));
  if (!aktif) await db.delete(session).where(eq(session.userId, userId));
  await catat(db, aktor, aktif ? "pengguna.aktifkan" : "pengguna.nonaktifkan", userId);
}

export async function ringkasanAdmin(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  const [p] = await db
    .select({
      total: sql<number>`count(*)::int`,
      aktif: sql<number>`count(*) filter (where coalesce(${user.banned}, false) = false)::int`,
    })
    .from(user);
  const undangan = await daftarUndangan(db, aktor);
  return {
    pengguna: p.total,
    penggunaAktif: p.aktif,
    undanganAktif: undangan.filter((u) => u.status === "aktif").length,
  };
}
