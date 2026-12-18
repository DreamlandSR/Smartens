import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { ambilSesi, GalatSimulasi } from "@/server/simulasi";
import { requireUser } from "@/server/sesi";
import { CatKlien } from "./cat-klien";

export const metadata: Metadata = { title: "Simulasi berjalan — Smartens" };

export default async function HalamanCat({ params }: PageProps<"/simulasi/[id]">) {
  const p = await requireUser();
  const { id } = await params;
  let sesi;
  try {
    sesi = await ambilSesi(getDb(), p, id);
  } catch (e) {
    if (e instanceof GalatSimulasi && e.status === 404) notFound();
    throw e;
  }
  if (sesi.status === "selesai") redirect(`/simulasi/${id}/hasil`);
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 pb-8">
      <h1 className="sr-only">Simulasi {sesi.jenis.toUpperCase()}</h1>
      <CatKlien sesi={sesi} />
    </main>
  );
}
