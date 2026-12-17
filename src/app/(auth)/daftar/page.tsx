import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ambilPengguna } from "@/server/sesi";
import { FormDaftar } from "./form-daftar";

export const metadata: Metadata = { title: "Daftar — Smartens" };

export default async function HalamanDaftar({ searchParams }: PageProps<"/daftar">) {
  if (await ambilPengguna()) redirect("/beranda");
  const { kode } = await searchParams;
  return <FormDaftar kode={typeof kode === "string" ? kode.slice(0, 40) : undefined} />;
}
