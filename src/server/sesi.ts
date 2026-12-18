import "server-only";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { kePengguna, type Pengguna } from "./akses";
import { getAuth } from "./auth";

/** Pengguna dari sesi saat ini (sekali per permintaan). Null bila belum masuk atau diblokir. */
export const ambilPengguna = cache(async (): Promise<Pengguna | null> => {
  const h = await headers();
  if (!getSessionCookie(h)) return null; // tanpa cookie: tidak perlu ke DB
  const auth = await getAuth();
  const sesi = await auth.api.getSession({ headers: h });
  if (!sesi || sesi.user.banned) return null;
  return kePengguna(sesi.user);
});

/**
 * Wajib masuk. Urutan: sandi sementara harus diganti dulu (/ganti-sandi), lalu persetujuan
 * privasi versi terbaru (/persetujuan). Halaman hak data (/akun) memakai `bolehBelumSetuju`
 * agar pengguna yang tidak setuju tetap bisa mengunduh atau menghapus datanya.
 */
export async function requireUser(
  opsi: { bolehWajibGantiSandi?: boolean; bolehBelumSetuju?: boolean } = {},
): Promise<Pengguna> {
  const p = await ambilPengguna();
  if (!p) redirect("/masuk");
  if (p.mustChangePassword && !opsi.bolehWajibGantiSandi) redirect("/ganti-sandi");
  if (p.perluPersetujuan && !opsi.bolehBelumSetuju && !p.mustChangePassword)
    redirect("/persetujuan");
  return p;
}

/** Wajib admin. Peserta mendapat 404 agar halaman admin tidak terungkap. */
export async function requireAdmin(): Promise<Pengguna> {
  const p = await requireUser();
  if (p.role !== "admin") notFound();
  return p;
}
