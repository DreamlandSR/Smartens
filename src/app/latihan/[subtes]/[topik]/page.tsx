import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { ambilTopikLatihan, soalLatihanBerikutnya } from "@/server/latihan";
import { requireUser } from "@/server/sesi";
import { SesiLatihan } from "./sesi-latihan";

export const metadata: Metadata = { title: "Latihan — Smartens" };

const PILIHAN = [
  { nilai: undefined, label: "Semua" },
  { nilai: "mudah", label: "Mudah" },
  { nilai: "sedang", label: "Sedang" },
  { nilai: "sulit", label: "Sulit" },
] as const;

export default async function HalamanLatihanTopik({
  params,
  searchParams,
}: PageProps<"/latihan/[subtes]/[topik]">) {
  const p = await requireUser();
  const { subtes, topik } = await params;
  const t = await ambilTopikLatihan(getDb(), subtes.toUpperCase(), topik);
  if (!t) notFound();
  const k = (await searchParams).kesulitan;
  const kesulitan = PILIHAN.find((x) => x.nilai && x.nilai === k)?.nilai;
  const awal = await soalLatihanBerikutnya(getDb(), p, { topikId: t.id, kesulitan });

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8">
      <div>
        <Link href="/latihan" className="text-utama underline underline-offset-2">
          ← Semua topik
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          {t.nama} <span className="text-teks-lembut font-normal">· {t.subtes}</span>
        </h1>
      </div>
      <nav aria-label="Tingkat kesulitan" className="flex flex-wrap gap-2">
        {PILIHAN.map((x) => (
          <Link
            key={x.label}
            href={x.nilai ? `?kesulitan=${x.nilai}` : `/latihan/${t.subtes}/${t.slug}`}
            aria-current={x.nilai === kesulitan ? "page" : undefined}
            className="border-garis hover:bg-permukaan-2 aria-[current=page]:border-utama aria-[current=page]:bg-utama-lembut inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium"
          >
            {x.label}
          </Link>
        ))}
      </nav>
      {awal ? (
        <SesiLatihan
          key={kesulitan ?? "semua"}
          sumber={{ topikId: t.id }}
          kesulitan={kesulitan}
          awal={awal}
        />
      ) : (
        <p className="border-garis bg-permukaan text-teks-lembut rounded-xl border p-6">
          Belum ada soal untuk pilihan ini. Coba tingkat kesulitan lain atau topik lain.
        </p>
      )}
    </main>
  );
}
