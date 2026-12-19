import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { daftarTopikBelajar, SUBTES_BELAJAR } from "@/server/belajar";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Belajar — Smartens" };

const NAMA_SUBTES = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
} as const;

export default async function HalamanBelajar() {
  await requireUser();
  const topik = await daftarTopikBelajar(getDb());
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Belajar per topik</h1>
        <p className="text-teks-lembut">
          Baca ringkasan materi tiap topik. Bila terasa sulit, buka versi yang lebih sederhana, lalu
          lanjutkan ke latihan soal topik itu.
        </p>
      </div>
      {SUBTES_BELAJAR.map((kode) => {
        const daftar = topik.filter((t) => t.subtes === kode);
        return (
          <section key={kode} aria-labelledby={`subtes-${kode}`} className="flex flex-col gap-3">
            <h2 id={`subtes-${kode}`} className="text-lg font-bold">
              {kode} <span className="text-teks-lembut font-normal">· {NAMA_SUBTES[kode]}</span>
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {daftar.map((t) => (
                <li key={t.id}>
                  {t.statusMateri === null ? (
                    <div className="border-garis flex h-full flex-col gap-1 rounded-2xl border border-dashed p-4">
                      <span className="font-semibold">{t.nama}</span>
                      <span className="text-teks-lembut text-sm">Materi belum tersedia</span>
                    </div>
                  ) : (
                    <Link
                      href={`/belajar/${kode}/${t.slug}`}
                      className="border-garis bg-permukaan hover:border-utama hover:bg-permukaan-2 flex h-full flex-col gap-1 rounded-2xl border p-4"
                    >
                      <span className="font-semibold">{t.nama}</span>
                      <span className="text-teks-lembut text-sm">
                        {t.statusMateri === "draf" ? "Belum ditinjau admin" : "Sudah ditinjau"}
                        {t.jumlahKartu > 0 && ` · ${t.jumlahKartu} kartu hafalan`}
                      </span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
