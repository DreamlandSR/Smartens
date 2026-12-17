import type { Auth } from "./auth";

/** Endpoint Better Auth yang ditutup: pendaftaran hanya lewat aksi `daftar` (kode undangan). */
const DITUTUP = [/\/sign-up(\/|$)/, /\/admin\/impersonate-user$/];

export async function tanganiAuth(auth: Auth, req: Request): Promise<Response> {
  const path = new URL(req.url).pathname;
  if (DITUTUP.some((r) => r.test(path))) {
    return Response.json({ message: "Tidak tersedia" }, { status: 404 });
  }
  return auth.handler(req);
}
