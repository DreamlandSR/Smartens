import type { Metadata } from "next";
import { requireUser } from "@/server/sesi";
import { FormGantiSandi } from "./form-ganti-sandi";

export const metadata: Metadata = { title: "Ganti kata sandi — Smartens" };

export default async function HalamanGantiSandi() {
  const p = await requireUser({ bolehWajibGantiSandi: true });
  return <FormGantiSandi wajib={p.mustChangePassword} />;
}
