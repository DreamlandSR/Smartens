"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db/client";
import { inputSasaran, setelJabatanSasaran } from "@/server/skb";
import { requireUser } from "@/server/sesi";

/** Menyetel jabatan sasaran (`jabatanId` kosong = hapus sasaran). */
export async function aksiSetelSasaran(fd: FormData): Promise<void> {
  const p = await requireUser();
  const raw = String(fd.get("jabatanId") ?? "");
  const v = inputSasaran.safeParse({ jabatanId: raw || null });
  if (!v.success) return;
  try {
    await setelJabatanSasaran(getDb(), p, v.data);
  } catch {
    // Jabatan tidak (lagi) tersedia: halaman dimuat ulang tanpa perubahan.
  }
  revalidatePath("/skb", "layout");
  revalidatePath("/beranda");
}
