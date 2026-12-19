import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { antreanKartu, BATAS_ANTREAN } from "@/server/kartu";
import { requireUser } from "@/server/sesi";
import { SesiKartu } from "../sesi-kartu";

export const metadata: Metadata = { title: "Kartu hafalan — Smartens" };

export default async function HalamanKartu() {
  const p = await requireUser();
  const antrean = await antreanKartu(getDb(), p);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8">
      <div>
        <Link href="/belajar" className="text-utama underline underline-offset-2">
          ← Belajar
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Kartu hafalan</h1>
        <p className="text-teks-lembut">
          Ingat jawabannya dulu, lalu buka kartu. Kartu yang sudah hafal muncul lagi makin jarang
          (1, 2, 4, 8, lalu 16 hari); kartu yang perlu diulang kembali ke kotak 1.
        </p>
      </div>
      <SesiKartu
        key={antrean.map((k) => k.id).join()}
        awal={antrean}
        adaLagi={antrean.length === BATAS_ANTREAN}
        kembali={{ href: "/belajar", label: "Kembali ke Belajar" }}
      />
    </main>
  );
}
