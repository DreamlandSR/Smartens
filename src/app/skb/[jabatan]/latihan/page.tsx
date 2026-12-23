import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { soalLatihanBerikutnya } from "@/server/latihan";
import { ambilJabatanPeserta } from "@/server/skb";
import { requireUser } from "@/server/sesi";
import { SesiLatihan } from "../../../latihan/[subtes]/[topik]/sesi-latihan";

export const metadata: Metadata = { title: "Latihan SKB — Smartens" };

const PILIHAN = [
  { nilai: undefined, label: "Semua" },
  { nilai: "mudah", label: "Mudah" },
  { nilai: "sedang", label: "Sedang" },
  { nilai: "sulit", label: "Sulit" },
] as const;

export default async function HalamanLatihanSkb({
  params,
  searchParams,
}: PageProps<"/skb/[jabatan]/latihan">) {
  const p = await requireUser();
  const db = getDb();
  const j = await ambilJabatanPeserta(db, p, (await params).jabatan);
  if (!j) notFound();
  const k = (await searchParams).kesulitan;
  const kesulitan = PILIHAN.find((x) => x.nilai && x.nilai === k)?.nilai;
  const awal = await soalLatihanBerikutnya(db, p, { jabatanId: j.id, kesulitan });

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8">
      <div>
        <Link href={`/skb/${j.slug}`} className="text-utama underline underline-offset-2">
          ← {j.nama}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          Latihan SKB <span className="text-teks-lembut font-normal">· {j.nama}</span>
        </h1>
      </div>
      <nav aria-label="Tingkat kesulitan" className="flex flex-wrap gap-2">
        {PILIHAN.map((x) => (
          <Link
            key={x.label}
            href={x.nilai ? `?kesulitan=${x.nilai}` : `/skb/${j.slug}/latihan`}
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
          sumber={{ jabatanId: j.id }}
          kesulitan={kesulitan}
          awal={awal}
          kembali={{ href: `/skb/${j.slug}`, label: "Kembali ke jabatan" }}
        />
      ) : (
        <p className="border-garis bg-permukaan text-teks-lembut rounded-xl border p-6">
          Belum ada soal untuk pilihan ini. Coba tingkat kesulitan lain.
        </p>
      )}
    </main>
  );
}
