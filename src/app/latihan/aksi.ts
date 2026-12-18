"use server";

import { z } from "zod";
import { getDb } from "@/db/client";
import { izinkanLaju } from "@/server/batas-laju";
import {
  inputJawab,
  inputLaporan,
  jawabLatihan,
  laporkanSoal,
  permintaanSoal,
  soalLatihanBerikutnya,
  type HasilJawab,
  type SoalLatihan,
} from "@/server/latihan";
import { requireUser } from "@/server/sesi";

export async function aksiSoalBerikutnya(
  input: z.input<typeof permintaanSoal>,
): Promise<SoalLatihan | null> {
  const p = await requireUser();
  return soalLatihanBerikutnya(getDb(), p, permintaanSoal.parse(input));
}

export async function aksiJawab(
  input: z.input<typeof inputJawab>,
): Promise<{ ok: true; hasil: HasilJawab } | { ok: false; galat: string }> {
  const p = await requireUser();
  const v = inputJawab.safeParse(input);
  if (!v.success) return { ok: false, galat: "Pilih salah satu jawaban dulu." };
  try {
    return { ok: true, hasil: await jawabLatihan(getDb(), p, v.data) };
  } catch {
    return { ok: false, galat: "Soal ini tidak lagi tersedia. Lanjut ke soal berikutnya." };
  }
}

export type HasilLapor = { galat?: string; sukses?: string };

export async function aksiLaporkan(_: HasilLapor, fd: FormData): Promise<HasilLapor> {
  const p = await requireUser();
  const v = inputLaporan.safeParse({ soalId: fd.get("soalId"), alasan: fd.get("alasan") });
  if (!v.success) return { galat: v.error.issues[0].message };
  const db = getDb();
  if (!(await izinkanLaju(db, `lapor:${p.id}`, 20, 60 * 60)))
    return { galat: "Terlalu banyak laporan. Coba lagi nanti." };
  try {
    const r = await laporkanSoal(db, p, v.data);
    return {
      sukses: r.baru
        ? "Terima kasih, laporan terkirim ke admin."
        : "Anda sudah melaporkan soal ini; admin sedang meninjaunya.",
    };
  } catch {
    return { galat: "Soal ini tidak lagi tersedia." };
  }
}
