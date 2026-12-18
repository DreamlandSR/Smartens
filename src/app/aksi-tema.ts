"use server";

import { cookies } from "next/headers";
import { COOKIE_TEMA, bacaTema } from "@/lib/tampilan/tema";

/** Menyimpan pilihan tema di cookie (bukan data pribadi; tanpa JS pun berfungsi). */
export async function setelTema(fd: FormData): Promise<void> {
  const tema = bacaTema(String(fd.get("tema") ?? ""));
  (await cookies()).set(COOKIE_TEMA, tema, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
