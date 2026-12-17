import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { tujuanAman } from "@/lib/auth/konstanta";
import { ambilPengguna } from "@/server/sesi";
import { FormMasuk } from "./form-masuk";

export const metadata: Metadata = { title: "Masuk — Smartens" };

export default async function HalamanMasuk({ searchParams }: PageProps<"/masuk">) {
  if (await ambilPengguna()) redirect("/beranda");
  const { ke } = await searchParams;
  const tujuan = tujuanAman(ke, "");
  return <FormMasuk ke={tujuan || undefined} />;
}
