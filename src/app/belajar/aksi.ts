"use server";

import { z } from "zod";
import { getDb } from "@/db/client";
import { inputUlas, ulasKartu } from "@/server/kartu";
import { requireUser } from "@/server/sesi";

export async function aksiUlasKartu(
  input: z.input<typeof inputUlas>,
): Promise<{ ok: true; kotak: number } | { ok: false; galat: string }> {
  const p = await requireUser();
  const v = inputUlas.safeParse(input);
  if (!v.success) return { ok: false, galat: "Permintaan tidak valid." };
  try {
    const r = await ulasKartu(getDb(), p, v.data);
    return { ok: true, kotak: r.kotak };
  } catch {
    return { ok: false, galat: "Kartu ini tidak lagi tersedia. Lanjut ke kartu berikutnya." };
  }
}
