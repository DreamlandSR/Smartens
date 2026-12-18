"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { GalatAkses } from "@/server/akses";
import {
  nonaktifkanUndangan,
  setelAktifPengguna,
  setelSandiSementara,
} from "@/server/admin-pengguna";
import { getAuth } from "@/server/auth";
import { requireAdmin } from "@/server/sesi";
import { buatUndangan, undanganInput } from "@/server/undangan";

export type HasilAksi = {
  galat?: string;
  sukses?: string;
  kode?: string;
  sandi?: string;
  untuk?: string;
};

const id = z.string().min(1).max(100);

function pesanGalat(e: unknown): string {
  if (e instanceof GalatAkses) return e.message;
  if (e instanceof z.ZodError) return "Isian tidak valid.";
  return "Terjadi kesalahan. Coba lagi.";
}

export async function aksiBuatUndangan(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const admin = await requireAdmin();
  const v = undanganInput.safeParse({
    maxUses: Number(fd.get("maxUses")),
    berlakuHari: Number(fd.get("berlakuHari")),
    note: String(fd.get("note") ?? "") || undefined,
  });
  if (!v.success)
    return { galat: "Kuota 1–50 orang, masa berlaku 1–90 hari, catatan maks. 200 karakter." };
  try {
    const u = await buatUndangan(getDb(), admin, v.data);
    revalidatePath("/admin/undangan");
    return { kode: u.code };
  } catch (e) {
    return { galat: pesanGalat(e) };
  }
}

export async function aksiNonaktifkanUndangan(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await nonaktifkanUndangan(getDb(), admin, id.parse(fd.get("id")));
  revalidatePath("/admin/undangan");
}

export async function aksiSandiSementara(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const admin = await requireAdmin();
  const v = id.safeParse(fd.get("userId"));
  if (!v.success) return { galat: "Pengguna tidak valid." };
  try {
    const sandi = await setelSandiSementara(getDb(), await getAuth(), admin, v.data);
    revalidatePath("/admin/pengguna");
    return { sandi, untuk: String(fd.get("nama") ?? "") };
  } catch (e) {
    return { galat: pesanGalat(e) };
  }
}

export async function aksiSetelAktif(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = id.parse(fd.get("userId"));
  const aktif = z.enum(["ya", "tidak"]).parse(fd.get("aktif")) === "ya";
  await setelAktifPengguna(getDb(), admin, userId, aktif);
  revalidatePath("/admin/pengguna");
}
