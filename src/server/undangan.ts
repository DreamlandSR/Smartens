/**
 * Kode undangan: pembuatan (admin) dan pendaftaran peserta.
 * Slot undangan dipesan dengan satu UPDATE bersyarat (atomik, aman dari balapan),
 * lalu dikembalikan bila pembuatan akun gagal.
 */
import { randomInt } from "node:crypto";
import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import { auditLog, inviteCode, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { SANDI_MAKS, SANDI_MIN, VERSI_PERSETUJUAN } from "@/lib/auth/konstanta";
import type { Auth } from "./auth";
import { pastikanAdmin, type Pengguna } from "./akses";

// ─── Pembuatan kode (admin) ──────────────────────────────────────────────────
const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa 0/O/1/I agar mudah dibaca

export function buatKodeAcak(): string {
  const blok = () => Array.from({ length: 4 }, () => HURUF[randomInt(HURUF.length)]).join("");
  return `SMT-${blok()}-${blok()}`;
}

export const undanganInput = z.object({
  maxUses: z.number().int().min(1).max(50).default(1),
  berlakuHari: z.number().int().min(1).max(90).default(14),
  note: z.string().trim().max(200).optional(),
});

export async function buatUndangan(
  db: Db,
  aktor: Pick<Pengguna, "id" | "role">,
  input: z.input<typeof undanganInput>,
) {
  pastikanAdmin(aktor);
  const v = undanganInput.parse(input);
  const code = buatKodeAcak();
  const expiresAt = new Date(Date.now() + v.berlakuHari * 24 * 60 * 60 * 1000);
  const [baris] = await db
    .insert(inviteCode)
    .values({ code, maxUses: v.maxUses, expiresAt, note: v.note, createdBy: aktor.id })
    .returning();
  await db.insert(auditLog).values({
    actorId: aktor.id,
    aksi: "undangan.buat",
    target: baris.id,
    meta: { maxUses: v.maxUses, berlakuHari: v.berlakuHari },
  });
  return baris;
}

// ─── Pendaftaran peserta ─────────────────────────────────────────────────────
export function normalisasiKode(kode: string): string {
  return kode.trim().toUpperCase().replace(/\s+/g, "");
}

export const daftarInput = z.object({
  kode: z.string().trim().min(1, "Isi kode undangan").max(40).transform(normalisasiKode),
  nama: z.string().trim().min(2, "Nama panggilan minimal 2 huruf").max(50),
  email: z.email("Format email tidak valid").max(254).toLowerCase(),
  sandi: z
    .string()
    .min(SANDI_MIN, `Kata sandi minimal ${SANDI_MIN} karakter`)
    .max(SANDI_MAKS, `Kata sandi maksimal ${SANDI_MAKS} karakter`),
  setuju: z.literal(true, { error: "Anda perlu menyetujui kebijakan privasi" }),
});

export type HasilDaftar =
  { ok: true; userId: string } | { ok: false; alasan: "kode-tidak-berlaku" | "gagal-membuat-akun" };

/** Memesan satu slot undangan. Null bila kode tidak ada, nonaktif, kedaluwarsa, atau habis. */
export async function pesanSlot(db: Db, kode: string): Promise<string | null> {
  const [baris] = await db
    .update(inviteCode)
    .set({ usedCount: sql`${inviteCode.usedCount} + 1` })
    .where(
      and(
        eq(inviteCode.code, kode),
        eq(inviteCode.aktif, true),
        or(isNull(inviteCode.expiresAt), gt(inviteCode.expiresAt, sql`now()`)),
        lt(inviteCode.usedCount, inviteCode.maxUses),
      ),
    )
    .returning({ id: inviteCode.id });
  return baris?.id ?? null;
}

async function kembalikanSlot(db: Db, id: string) {
  await db
    .update(inviteCode)
    .set({ usedCount: sql`GREATEST(${inviteCode.usedCount} - 1, 0)` })
    .where(eq(inviteCode.id, id));
}

export async function daftarPeserta(
  db: Db,
  auth: Auth,
  input: z.output<typeof daftarInput>,
  headers?: Headers,
): Promise<HasilDaftar> {
  const slot = await pesanSlot(db, input.kode);
  if (!slot) return { ok: false, alasan: "kode-tidak-berlaku" };

  let userId: string;
  try {
    const hasil = await auth.api.signUpEmail({
      body: { name: input.nama, email: input.email, password: input.sandi },
      headers,
    });
    userId = hasil.user.id;
  } catch {
    // Mis. email sudah terdaftar. Pesan dibuat umum agar tidak membocorkan email terdaftar.
    await kembalikanSlot(db, slot);
    return { ok: false, alasan: "gagal-membuat-akun" };
  }

  await db
    .update(user)
    .set({ consentVersion: VERSI_PERSETUJUAN, consentAt: new Date() })
    .where(eq(user.id, userId));
  return { ok: true, userId };
}
