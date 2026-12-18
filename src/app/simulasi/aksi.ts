"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { opsiUji } from "@/server/api-simulasi";
import { GalatSimulasi, mulaiSimulasi } from "@/server/simulasi";
import { requireUser } from "@/server/sesi";

export type HasilMulai = { galat?: string };

export async function aksiMulai(_: HasilMulai, fd: FormData): Promise<HasilMulai> {
  const p = await requireUser();
  let id: string;
  try {
    ({ id } = await mulaiSimulasi(
      getDb(),
      p,
      { jenis: "skd", durasi: fd.get("durasi") === "diperpanjang" ? "diperpanjang" : "standar" },
      { uji: opsiUji() },
    ));
  } catch (e) {
    if (e instanceof GalatSimulasi && e.kode === "sesi-berjalan")
      redirect(`/simulasi/${(e.detail as { id: string }).id}`);
    if (e instanceof GalatSimulasi) return { galat: e.message };
    throw e;
  }
  redirect(`/simulasi/${id}`);
}
