import type { Metadata } from "next";
import Link from "next/link";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { daftarSubtopik, kelengkapanKonten, soalTanpaVersiSederhana } from "@/server/kisi-kisi";
import { requireAdmin } from "@/server/sesi";
import { aksiSetujuiSubtopik } from "../aksi";
import { FormUbahSubtopik } from "./form-subtopik";

export const metadata: Metadata = { title: "Kisi-kisi — Admin Smartens" };

export default async function HalamanKisiKisi({ searchParams }: PageProps<"/admin/kisi-kisi">) {
  const admin = await requireAdmin();
  const semua = (await searchParams).tampil === "semua";
  const db = getDb();
  const [lengkap, subtopik, tanpaVs] = await Promise.all([
    kelengkapanKonten(db, admin),
    daftarSubtopik(db, admin),
    soalTanpaVersiSederhana(db, admin),
  ]);
  const belum = lengkap.filter((t) => t.kurang.length > 0);
  const baris = semua ? lengkap : belum;
  const draf = subtopik.filter((s) => s.status === "draf").length;

  return (
    <main className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Kisi-kisi</h1>
        <p className="text-teks-lembut">
          Topik resmi berasal dari Kepmen PANRB 674/2026 dan tidak diubah di sini. Subtopik turunan
          dibuat lewat alur konten dan berstatus draf sampai disetujui.
        </p>
      </div>

      <section aria-labelledby="judul-lengkap" className="flex flex-col gap-3">
        <h2 id="judul-lengkap" className="text-lg font-bold">
          Konten belum lengkap
        </h2>
        <p>
          <strong>{belum.length}</strong> dari {lengkap.length} topik resmi belum lengkap (soal
          terverifikasi, versi sederhana, materi disetujui, kartu hafalan).{" "}
          <Link
            href={semua ? "/admin/kisi-kisi" : "/admin/kisi-kisi?tampil=semua"}
            className="text-utama underline underline-offset-2"
          >
            {semua ? "Tampilkan yang belum lengkap saja" : "Tampilkan semua topik"}
          </Link>
        </p>
        {baris.length > 0 && (
          <div className="prosa">
            <TabelGulir label="Kelengkapan konten per topik">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Topik</th>
                    <th scope="col">Soal (terverifikasi)</th>
                    <th scope="col">Materi</th>
                    <th scope="col">Kartu</th>
                    <th scope="col">Yang kurang</th>
                  </tr>
                </thead>
                <tbody>
                  {baris.map((t) => (
                    <tr key={t.id}>
                      <th scope="row">
                        {t.subtes} · {t.nama}
                      </th>
                      <td>
                        {t.soal} ({t.terverifikasi})
                      </td>
                      <td>
                        {t.materi === null ? "—" : t.materi === "draf" ? "Draf" : "Disetujui"}
                      </td>
                      <td>
                        {t.kartu}
                        {t.kartuDraf > 0 && ` (${t.kartuDraf} draf)`}
                      </td>
                      <td>{t.kurang.length ? t.kurang.join("; ") : "Lengkap"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TabelGulir>
          </div>
        )}
      </section>

      <section aria-labelledby="judul-tanpa-vs" className="flex flex-col gap-3">
        <h2 id="judul-tanpa-vs" className="text-lg font-bold">
          Soal tanpa versi sederhana
        </h2>
        {tanpaVs.length === 0 ? (
          <p className="text-teks-lembut">Semua soal sudah punya versi sederhana.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {tanpaVs.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/admin/soal/${encodeURIComponent(s.id)}`}
                  className="text-utama underline underline-offset-2"
                >
                  {s.id}
                </Link>{" "}
                <span className="text-teks-lembut">
                  · {s.subtes}
                  {s.topik ? ` · ${s.topik}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="judul-subtopik" className="flex flex-col gap-3">
        <h2 id="judul-subtopik" className="text-lg font-bold">
          Subtopik turunan
        </h2>
        <p className="text-teks-lembut text-sm">
          Soal untuk subtopik draf diberi bendera saat validasi. Persetujuan di sini tidak
          diturunkan lagi oleh impor; perubahan nama tertimpa bila nama di{" "}
          <code>content/kisi-kisi/kepmen-674-2026.json</code> berbeda, jadi perbarui juga berkas itu
          (termasuk <code>status: &quot;disetujui&quot;</code>).
        </p>
        {subtopik.length === 0 ? (
          <p className="text-teks-lembut">Belum ada subtopik turunan.</p>
        ) : (
          <>
            <p>
              {subtopik.length} subtopik · <strong>{draf}</strong> menunggu persetujuan
            </p>
            <ul className="flex flex-col gap-3">
              {subtopik.map((s) => (
                <li
                  key={s.id}
                  className="border-garis flex flex-col gap-2 rounded-2xl border p-4 sm:flex-row sm:items-start"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-teks-lembut text-sm">
                      {s.subtes} · {s.induk} · <code>{s.slug}</code> · {s.jumlahSoal} soal ·{" "}
                      <strong className="text-teks">
                        {s.status === "draf" ? "Draf" : "Disetujui"}
                      </strong>
                    </p>
                    <FormUbahSubtopik id={s.id} nama={s.nama} slug={s.slug} />
                  </div>
                  {s.status === "draf" && (
                    <form action={aksiSetujuiSubtopik}>
                      <input type="hidden" name="id" value={s.id} />
                      <button
                        type="submit"
                        aria-label={`Setujui subtopik ${s.slug}`}
                        className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-3 font-semibold"
                      >
                        Setujui
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
