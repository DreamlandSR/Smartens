import { tanganiApi } from "@/server/api-simulasi";
import { ambilSesi } from "@/server/simulasi";

/** Keadaan sesi tanpa kunci/pembahasan (difinalkan otomatis bila lewat waktu). */
export async function GET(req: Request, ctx: RouteContext<"/api/simulasi/[id]">) {
  const { id } = await ctx.params;
  return tanganiApi(req, (p, db) => ambilSesi(db, p, id));
}
