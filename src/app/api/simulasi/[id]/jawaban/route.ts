import { bacaJson, tanganiApi } from "@/server/api-simulasi";
import { simpanJawaban } from "@/server/simulasi";

/** Simpan jawaban: { posisi, pilihan: "A".."E" | null, ragu }. */
export async function PUT(req: Request, ctx: RouteContext<"/api/simulasi/[id]/jawaban">) {
  const { id } = await ctx.params;
  return tanganiApi(req, async (p, db) => simpanJawaban(db, p, id, await bacaJson(req)));
}
