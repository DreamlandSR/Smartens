"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { tujuanAman } from "@/lib/auth/konstanta";
import { hapusAkun, hapusInput, profilInput, setujuiPersetujuan, ubahProfil } from "@/server/akun";
import { getAuth } from "@/server/auth";
import { izinkanLaju } from "@/server/batas-laju";
import { requireUser } from "@/server/sesi";

export type HasilAkun = { galat?: string; galatField?: Record<string, string>; sukses?: string };

const teks = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

export async function aksiProfil(_: HasilAkun, fd: FormData): Promise<HasilAkun> {
  const p = await requireUser({ bolehBelumSetuju: true });
  const v = profilInput.safeParse({ nama: teks(fd, "nama"), zona: teks(fd, "zona") });
  if (!v.success) {
    const galatField: Record<string, string> = {};
    for (const i of v.error.issues) galatField[String(i.path[0])] ??= i.message;
    return { galatField };
  }
  await ubahProfil(getDb(), p, v.data);
  return { sukses: "Profil disimpan." };
}

export async function aksiHapusAkun(_: HasilAkun, fd: FormData): Promise<HasilAkun> {
  const p = await requireUser({ bolehBelumSetuju: true, bolehWajibGantiSandi: true });
  const v = hapusInput.safeParse({ konfirmasi: teks(fd, "konfirmasi"), sandi: teks(fd, "sandi") });
  if (!v.success) {
    const galatField: Record<string, string> = {};
    for (const i of v.error.issues) galatField[String(i.path[0])] ??= i.message;
    return { galatField };
  }
  const db = getDb();
  if (!(await izinkanLaju(db, `hapus-akun:${p.id}`, 5, 15 * 60)))
    return { galat: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };
  const r = await hapusAkun(db, await getAuth(), p, v.data);
  if (!r.ok) {
    if (r.alasan === "sandi-salah") return { galatField: { sandi: "Kata sandi salah" } };
    if (r.alasan === "admin-terakhir")
      return {
        galat: "Anda admin terakhir. Jadikan pengguna lain admin dulu sebelum menghapus akun ini.",
      };
    return { galat: "Akun tidak ditemukan." };
  }
  // Sesi sudah terhapus (cascade); bersihkan cookie sesi di peramban.
  const jar = await cookies();
  for (const c of jar.getAll()) if (c.name.includes("better-auth")) jar.delete(c.name);
  redirect("/?akun=dihapus");
}

export async function aksiSetuju(_: HasilAkun, fd: FormData): Promise<HasilAkun> {
  const p = await requireUser({ bolehBelumSetuju: true });
  if (fd.get("setuju") !== "ya") return { galat: "Centang persetujuan untuk melanjutkan." };
  await setujuiPersetujuan(getDb(), p);
  redirect(tujuanAman(teks(fd, "ke") || undefined));
}
