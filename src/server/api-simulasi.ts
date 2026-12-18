import "server-only";
import { ZodError } from "zod";
import { getDb } from "@/db/client";
import { hostLokal } from "@/db/sambung";
import type { Pengguna } from "./akses";
import { ambilPengguna } from "./sesi";
import { GalatSimulasi, type OpsiUji } from "./simulasi";

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Pembungkus route handler simulasi: wajib masuk (401), sandi sementara harus diganti (403),
 * permintaan yang mengubah data harus dari origin yang sama (403), galat dipetakan ke JSON.
 */
export async function tanganiApi(
  req: Request,
  kerja: (p: Pengguna, db: ReturnType<typeof getDb>) => Promise<unknown>,
  status = 200,
) {
  if (req.method !== "GET") {
    const asal = req.headers.get("origin");
    if (!asal || new URL(asal).host !== new URL(req.url).host)
      return json(403, { galat: "asal-tidak-sah", pesan: "Permintaan ditolak" });
  }
  const p = await ambilPengguna();
  if (!p) return json(401, { galat: "belum-masuk", pesan: "Silakan masuk dulu" });
  if (p.mustChangePassword)
    return json(403, { galat: "wajib-ganti-sandi", pesan: "Ganti kata sandi sementara dulu" });
  if (p.perluPersetujuan)
    return json(403, {
      galat: "perlu-persetujuan",
      pesan: "Setujui kebijakan privasi terbaru dulu",
    });
  try {
    return json(status, await kerja(p, getDb()));
  } catch (e) {
    if (e instanceof GalatSimulasi)
      return json(e.status, {
        galat: e.kode,
        pesan: e.message,
        ...(e.detail ? { detail: e.detail } : {}),
      });
    if (e instanceof ZodError || e instanceof SyntaxError)
      return json(422, { galat: "input-tidak-valid", pesan: "Data yang dikirim tidak valid" });
    console.error("api simulasi", e instanceof Error ? e.message : "galat");
    return json(500, { galat: "galat-server", pesan: "Terjadi kesalahan. Coba lagi." });
  }
}

/**
 * Durasi/kuota uji untuk e2e. HANYA berlaku bila DB lokal (localhost) dan variabel
 * SMARTENS_SIMULASI_UJI diset, mis. {"menit":1,"kuota":{"TWK":2,"TIU":2,"TKP":2}}.
 * Di Vercel/Neon fungsi ini selalu mengembalikan undefined.
 */
export function opsiUji(): OpsiUji | undefined {
  const mentah = process.env.SMARTENS_SIMULASI_UJI;
  if (!mentah || !hostLokal(process.env.DATABASE_URL ?? "")) return undefined;
  try {
    return JSON.parse(mentah) as OpsiUji;
  } catch {
    return undefined;
  }
}

export const bacaJson = async (req: Request) => {
  const teks = await req.text();
  if (teks.length > 4096) throw new SyntaxError("terlalu besar");
  return teks ? JSON.parse(teks) : {};
};
