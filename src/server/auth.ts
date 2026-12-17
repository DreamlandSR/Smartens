/**
 * Konfigurasi Better Auth. `buatAuth` menerima DB agar bisa diuji dengan PGlite;
 * aplikasi memakai `getAuth()` (lazy, supaya build tidak butuh env).
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import * as schema from "@/db/schema";
import type { Db } from "@/db/types";
import { SANDI_MAKS, SANDI_MIN } from "@/lib/auth/konstanta";

type OpsiAuth = {
  db: Db;
  secret: string;
  baseURL: string;
  /** Plugin nextCookies hanya dipakai di dalam Next (Server Action). */
  denganNextCookies?: boolean;
  /** Paksa batas laju aktif (bawaan Better Auth: hanya produksi). */
  batasLaju?: boolean;
};

export function buatAuth({ db, secret, baseURL, denganNextCookies = true, batasLaju }: OpsiAuth) {
  return betterAuth({
    appName: "Smartens",
    secret,
    baseURL,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: SANDI_MIN,
      maxPasswordLength: SANDI_MAKS,
      // Pendaftaran publik ditutup di route handler; daftar hanya lewat aksi `daftar` (kode undangan).
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 14, // 14 hari
      updateAge: 60 * 60 * 24,
    },
    user: {
      additionalFields: {
        mustChangePassword: { type: "boolean", required: false, defaultValue: false, input: false },
        consentVersion: { type: "string", required: false, input: false },
        timezone: { type: "string", required: false, defaultValue: "Asia/Jakarta", input: false },
      },
    },
    rateLimit: {
      enabled: batasLaju,
      storage: "database",
      modelName: "rateLimit",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 15 * 60, max: 5 },
        "/change-password": { window: 15 * 60, max: 5 },
      },
    },
    advanced: {
      // Header IP yang dipercaya (Vercel mengisi x-forwarded-for).
      ipAddress: { ipAddressHeaders: ["x-forwarded-for", "x-real-ip"] },
    },
    plugins: [
      admin({
        defaultRole: "peserta",
        // Hanya peran "admin" yang punya izin plugin admin; "peserta" tidak punya izin apa pun.
        adminRoles: ["admin"],
      }),
      ...(denganNextCookies ? [nextCookies()] : []),
    ],
  });
}

export type Auth = ReturnType<typeof buatAuth>;

let auth: Auth | undefined;

export async function getAuth(): Promise<Auth> {
  if (!auth) {
    const secret = process.env.BETTER_AUTH_SECRET;
    const baseURL = process.env.BETTER_AUTH_URL;
    if (!secret || secret.length < 32)
      throw new Error("BETTER_AUTH_SECRET belum diset (>= 32 karakter)");
    if (!baseURL) throw new Error("BETTER_AUTH_URL belum diset");
    const { getDb } = await import("@/db/client");
    auth = buatAuth({ db: getDb(), secret, baseURL });
  }
  return auth;
}
