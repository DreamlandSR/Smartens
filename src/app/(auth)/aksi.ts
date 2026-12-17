"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { user } from "@/db/schema";
import { SANDI_MAKS, SANDI_MIN, tujuanAman } from "@/lib/auth/konstanta";
import { getAuth } from "@/server/auth";
import { izinkanLaju } from "@/server/batas-laju";
import { hashPendek, sidikKlien } from "@/server/klien";
import { requireUser } from "@/server/sesi";
import { daftarInput, daftarPeserta } from "@/server/undangan";

const LIMA_BELAS_MENIT = 15 * 60;

export type StatusForm = {
  galat?: string;
  galatField?: Record<string, string>;
  nilai?: Record<string, string>;
};

const TERLALU_SERING = "Terlalu banyak percobaan. Coba lagi dalam 15 menit.";

function galatField(e: z.ZodError): Record<string, string> {
  const hasil: Record<string, string> = {};
  for (const i of e.issues) {
    const k = String(i.path[0] ?? "form");
    hasil[k] ??= i.message;
  }
  return hasil;
}

const teks = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

// ─── Masuk ───────────────────────────────────────────────────────────────────
const masukInput = z.object({
  email: z.email("Format email tidak valid").max(254).toLowerCase(),
  sandi: z.string().min(1, "Isi kata sandi").max(SANDI_MAKS),
});

export async function masuk(_: StatusForm, fd: FormData): Promise<StatusForm> {
  const nilai = { email: teks(fd, "email") };
  const v = masukInput.safeParse({ email: teks(fd, "email"), sandi: teks(fd, "sandi") });
  if (!v.success) return { galatField: galatField(v.error), nilai };

  const sidik = await sidikKlien();
  const bolehIp = await izinkanLaju(getDb(), `masuk:${sidik}`, 5, LIMA_BELAS_MENIT);
  const bolehEmail = await izinkanLaju(
    getDb(),
    `masuk-email:${hashPendek(v.data.email)}`,
    10,
    LIMA_BELAS_MENIT,
  );
  if (!bolehIp || !bolehEmail) return { galat: TERLALU_SERING, nilai };

  try {
    const auth = await getAuth();
    await auth.api.signInEmail({
      body: { email: v.data.email, password: v.data.sandi, rememberMe: true },
      headers: await headers(),
    });
  } catch {
    return { galat: "Email atau kata sandi salah, atau akun dinonaktifkan.", nilai };
  }
  redirect(tujuanAman(teks(fd, "ke")));
}

// ─── Daftar ──────────────────────────────────────────────────────────────────
export async function daftar(_: StatusForm, fd: FormData): Promise<StatusForm> {
  const nilai = { kode: teks(fd, "kode"), nama: teks(fd, "nama"), email: teks(fd, "email") };
  const v = daftarInput.safeParse({
    kode: teks(fd, "kode"),
    nama: teks(fd, "nama"),
    email: teks(fd, "email"),
    sandi: teks(fd, "sandi"),
    setuju: fd.get("setuju") === "on",
  });
  if (!v.success) return { galatField: galatField(v.error), nilai };
  if (teks(fd, "sandi") !== teks(fd, "ulangi")) {
    return { galatField: { ulangi: "Kata sandi tidak sama" }, nilai };
  }

  const sidik = await sidikKlien();
  if (!(await izinkanLaju(getDb(), `daftar:${sidik}`, 5, LIMA_BELAS_MENIT))) {
    return { galat: TERLALU_SERING, nilai };
  }

  const hasil = await daftarPeserta(getDb(), await getAuth(), v.data, await headers());
  if (!hasil.ok) {
    return {
      galat:
        hasil.alasan === "kode-tidak-berlaku"
          ? "Kode undangan tidak berlaku (salah, kedaluwarsa, atau kuotanya habis)."
          : "Pendaftaran gagal. Jika email ini sudah terdaftar, silakan masuk.",
      nilai,
    };
  }
  redirect("/beranda");
}

// ─── Ganti sandi ─────────────────────────────────────────────────────────────
const gantiInput = z
  .object({
    sandiLama: z.string().min(1, "Isi kata sandi saat ini").max(SANDI_MAKS),
    sandiBaru: z
      .string()
      .min(SANDI_MIN, `Kata sandi minimal ${SANDI_MIN} karakter`)
      .max(SANDI_MAKS),
    ulangi: z.string(),
  })
  .refine((d) => d.sandiBaru === d.ulangi, { path: ["ulangi"], message: "Kata sandi tidak sama" })
  .refine((d) => d.sandiBaru !== d.sandiLama, {
    path: ["sandiBaru"],
    message: "Kata sandi baru harus berbeda",
  });

export async function gantiSandi(_: StatusForm, fd: FormData): Promise<StatusForm> {
  const p = await requireUser({ bolehWajibGantiSandi: true });
  const v = gantiInput.safeParse({
    sandiLama: teks(fd, "sandiLama"),
    sandiBaru: teks(fd, "sandiBaru"),
    ulangi: teks(fd, "ulangi"),
  });
  if (!v.success) return { galatField: galatField(v.error) };
  if (!(await izinkanLaju(getDb(), `ganti-sandi:${p.id}`, 5, LIMA_BELAS_MENIT))) {
    return { galat: TERLALU_SERING };
  }

  try {
    const auth = await getAuth();
    await auth.api.changePassword({
      body: {
        currentPassword: v.data.sandiLama,
        newPassword: v.data.sandiBaru,
        revokeOtherSessions: true,
      },
      headers: await headers(),
    });
  } catch {
    return { galatField: { sandiLama: "Kata sandi saat ini salah" } };
  }
  await getDb().update(user).set({ mustChangePassword: false }).where(eq(user.id, p.id));
  redirect("/beranda");
}

// ─── Keluar ──────────────────────────────────────────────────────────────────
export async function keluar(): Promise<void> {
  const auth = await getAuth();
  await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
  redirect("/masuk");
}
