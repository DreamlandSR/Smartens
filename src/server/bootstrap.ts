import { eq } from "drizzle-orm";
import { auditLog, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { SANDI_MIN, VERSI_PERSETUJUAN } from "@/lib/auth/konstanta";
import type { Auth } from "./auth";

/** Membuat admin pertama. Ditolak bila sudah ada admin atau email sudah terdaftar. */
export async function bootstrapAdmin(
  db: Db,
  auth: Auth,
  { email, nama, sandi }: { email: string; nama: string; sandi: string },
): Promise<string> {
  const adaAdmin = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.role, "admin"))
    .limit(1);
  if (adaAdmin.length) throw new Error("Admin sudah ada. Bootstrap hanya untuk admin pertama.");
  if (sandi.length < SANDI_MIN) throw new Error(`Kata sandi minimal ${SANDI_MIN} karakter.`);

  const hasil = await auth.api.signUpEmail({
    body: { name: nama, email: email.trim().toLowerCase(), password: sandi },
  });
  await db
    .update(user)
    .set({ role: "admin", consentVersion: VERSI_PERSETUJUAN, consentAt: new Date() })
    .where(eq(user.id, hasil.user.id));
  await db.insert(auditLog).values({ actorId: hasil.user.id, aksi: "admin.bootstrap" });
  return hasil.user.id;
}
