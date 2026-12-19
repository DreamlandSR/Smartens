import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { ambilMateriTopik } from "@/server/belajar";
import { antreanKartu, BATAS_ANTREAN } from "@/server/kartu";
import { requireUser } from "@/server/sesi";
import { SesiKartu } from "../../../sesi-kartu";

export const metadata: Metadata = { title: "Kartu hafalan — Smartens" };

export default async function HalamanKartuTopik({
  params,
}: PageProps<"/belajar/[subtes]/[topik]/kartu">) {
  const p = await requireUser();
  const { subtes, topik } = await params;
  const db = getDb();
  const t = await ambilMateriTopik(db, subtes.toUpperCase(), topik);
  if (!t) notFound();
  const antrean = await antreanKartu(db, p, { topikId: t.id });
  const href = `/belajar/${t.subtes}/${t.slug}`;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8">
      <div>
        <Link href={href} className="text-utama underline underline-offset-2">
          ← Materi {t.nama}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          Kartu hafalan <span className="text-teks-lembut font-normal">· {t.nama}</span>
        </h1>
      </div>
      <SesiKartu
        key={antrean.map((k) => k.id).join()}
        awal={antrean}
        adaLagi={antrean.length === BATAS_ANTREAN}
        kembali={{ href, label: "Kembali ke materi" }}
      />
    </main>
  );
}
