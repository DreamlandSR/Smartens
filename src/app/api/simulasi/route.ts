import { bacaJson, opsiUji, tanganiApi } from "@/server/api-simulasi";
import { mulaiSimulasi, riwayatSimulasi } from "@/server/simulasi";

/** Riwayat simulasi milik pengguna. */
export function GET(req: Request) {
  return tanganiApi(req, (p, db) => riwayatSimulasi(db, p));
}

/** Mulai sesi: { jenis: "skd", durasi?: "standar"|"diperpanjang" } atau { jenis: "skb", jabatanId }. */
export function POST(req: Request) {
  return tanganiApi(
    req,
    async (p, db) => mulaiSimulasi(db, p, await bacaJson(req), { uji: opsiUji() }),
    201,
  );
}
