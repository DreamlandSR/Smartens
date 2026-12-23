"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { opsiUji } from "@/server/api-simulasi";
import { GalatSimulasi, mulaiSimulasi } from "@/server/simulasi";
import { requireUser } from "@/server/sesi";

export type HasilMulai = { galat?: string };

export async function aksiMulai(_: HasilMulai, fd: FormData): Promise<HasilMulai> {
  const p = await requireUser();
  let id: string;
  try {
    const durasi: "standar" | "diperpanjang" =
      fd.get("durasi") === "diperpanjang" ? "diperpanjang" : "standar";
    const input =
      fd.get("jenis") === "skb"
        ? { jenis: "skb" as const, jabatanId: String(fd.get("jabatanId") ?? ""), durasi }
        : { jenis: "skd" as const, durasi };
    ({ id } = await mulaiSimulasi(getDb(), p, input, { uji: opsiUji() }));
  } catch (e) {
    if (e instanceof GalatSimulasi && e.kode === "sesi-berjalan")
      redirect(`/simulasi/${(e.detail as { id: string }).id}`);
    if (e instanceof GalatSimulasi) return { galat: e.message };
    if (e instanceof z.ZodError) return { galat: "Permintaan tidak valid." };
    throw e;
  }
  redirect(`/simulasi/${id}`);
}
