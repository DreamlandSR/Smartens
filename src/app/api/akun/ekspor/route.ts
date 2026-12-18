import { getDb } from "@/db/client";
import { eksporData } from "@/server/akun";
import { ambilPengguna } from "@/server/sesi";

/**
 * Unduh semua data milik pengguna (JSON). Tetap tersedia walau persetujuan privasi belum
 * diperbarui atau sandi sementara belum diganti, karena ini hak akses data (UU PDP).
 */
export async function GET() {
  const p = await ambilPengguna();
  if (!p) return Response.json({ galat: "belum-masuk" }, { status: 401 });
  const data = await eksporData(getDb(), p);
  const tanggal = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="smartens-data-${tanggal}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
