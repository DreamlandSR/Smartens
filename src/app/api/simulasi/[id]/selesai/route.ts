import { tanganiApi } from "@/server/api-simulasi";
import { selesaikanSimulasi } from "@/server/simulasi";

/** Finalisasi (idempoten). */
export async function POST(req: Request, ctx: RouteContext<"/api/simulasi/[id]/selesai">) {
  const { id } = await ctx.params;
  return tanganiApi(req, (p, db) => selesaikanSimulasi(db, p, id));
}
