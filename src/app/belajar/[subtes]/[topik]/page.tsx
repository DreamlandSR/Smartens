import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { getDb } from "@/db/client";
import { ambilMateriTopik } from "@/server/belajar";
import { ringkasanKartu } from "@/server/kartu";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Belajar — Smartens" };

export default async function HalamanMateri({ params }: PageProps<"/belajar/[subtes]/[topik]">) {
  const p = await requireUser();
  const { subtes, topik } = await params;
  const db = getDb();
  const t = await ambilMateriTopik(db, subtes.toUpperCase(), topik);
  if (!t) notFound();
  const kartu = t.jumlahKartu > 0 ? await ringkasanKartu(db, p, { topikId: t.id }) : null;
  const m = t.materi;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-8">
      <div>
        <Link href="/belajar" className="text-utama underline underline-offset-2">
          ← Semua topik
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          {t.nama} <span className="text-teks-lembut font-normal">· {t.subtes}</span>
        </h1>
        {t.tujuan && <p className="text-teks-lembut mt-1">{t.tujuan}</p>}
      </div>

      {!m ? (
        <p className="border-garis bg-permukaan text-teks-lembut rounded-xl border p-6">
          Materi untuk topik ini belum tersedia.
        </p>
      ) : (
        <>
          {m.status === "draf" && (
            <p className="border-aksen bg-aksen-lembut rounded-lg border px-3 py-2 text-sm">
              Materi ini disusun dengan bantuan AI dan <strong>belum ditinjau</strong> admin.
            </p>
          )}
          <section
            aria-labelledby="judul-ringkasan"
            className="border-garis bg-permukaan flex flex-col gap-3 rounded-2xl border p-4 sm:p-6"
          >
            <h2 id="judul-ringkasan" className="text-lg font-bold">
              Ringkasan materi
            </h2>
            <Markdown md={m.ringkasan} judulMulai={3} labelTabel="Tabel ringkasan" />
          </section>
          {m.versiSederhana && (
            <details className="border-garis bg-permukaan rounded-2xl border px-4 py-2 sm:px-6">
              <summary className="min-h-11 cursor-pointer content-center font-semibold">
                Tampilkan versi lebih sederhana
              </summary>
              <div className="pt-1 pb-3">
                <Markdown md={m.versiSederhana} judulMulai={3} labelTabel="Tabel versi sederhana" />
              </div>
            </details>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-3">
        {t.jumlahSoal > 0 ? (
          <Link
            href={`/latihan/${t.subtes}/${t.slug}`}
            className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-4 font-semibold"
          >
            Latihan soal topik ini
          </Link>
        ) : (
          <p className="text-teks-lembut">Soal latihan untuk topik ini belum tersedia.</p>
        )}
        {kartu && (
          <Link
            href={`/belajar/${t.subtes}/${t.slug}/kartu`}
            className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-4 font-medium"
          >
            Kartu hafalan ({kartu.jatuhTempo + kartu.baru} siap diulas)
          </Link>
        )}
      </div>
      {t.acuan && <p className="text-teks-lembut text-sm">Acuan: {t.acuan}</p>}
    </main>
  );
}
