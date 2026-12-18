import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { daftarTopikLatihan, SUBTES_LATIHAN } from "@/server/latihan";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Latihan — Smartens" };

const NAMA_SUBTES = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
} as const;

export default async function HalamanLatihan() {
  const p = await requireUser();
  const topik = await daftarTopikLatihan(getDb(), p);
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Latihan per topik</h1>
        <p className="text-teks-lembut">
          Pilih topik, jawab satu soal, lalu langsung baca pembahasannya. Soal yang belum pernah
          Anda jawab tampil lebih dulu.
        </p>
      </div>
      {SUBTES_LATIHAN.map((kode) => {
        const daftar = topik.filter((t) => t.subtes === kode);
        return (
          <section key={kode} aria-labelledby={`subtes-${kode}`} className="flex flex-col gap-3">
            <h2 id={`subtes-${kode}`} className="text-lg font-bold">
              {kode} <span className="text-teks-lembut font-normal">· {NAMA_SUBTES[kode]}</span>
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {daftar.map((t) => {
                const isi = (
                  <>
                    <span className="font-semibold">{t.nama}</span>
                    <span className="text-teks-lembut text-sm">
                      {t.total === 0
                        ? "Belum ada soal"
                        : `${t.dijawab} dari ${t.total} soal sudah dicoba`}
                    </span>
                    {t.total > 0 && (
                      <progress
                        aria-hidden="true"
                        value={t.dijawab}
                        max={t.total}
                        className="bg-permukaan-2 [&::-moz-progress-bar]:bg-utama [&::-webkit-progress-bar]:bg-permukaan-2 [&::-webkit-progress-value]:bg-utama mt-1 h-1.5 w-full appearance-none overflow-hidden rounded-full"
                      />
                    )}
                  </>
                );
                return (
                  <li key={t.id}>
                    {t.total === 0 ? (
                      <div className="border-garis flex h-full flex-col gap-1 rounded-2xl border border-dashed p-4">
                        {isi}
                      </div>
                    ) : (
                      <Link
                        href={`/latihan/${kode}/${t.slug}`}
                        className="border-garis bg-permukaan hover:border-utama hover:bg-permukaan-2 flex h-full flex-col gap-1 rounded-2xl border p-4"
                      >
                        {isi}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
