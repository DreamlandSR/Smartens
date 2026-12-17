import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

export function hashPendek(teks: string): string {
  return createHash("sha256").update(teks).digest("hex").slice(0, 32);
}

/** Sidik IP (hash, bukan IP mentah) untuk kunci batas laju: data minimal sesuai UU PDP. */
export async function sidikKlien(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "tidak-diketahui";
  return hashPendek(ip);
}
