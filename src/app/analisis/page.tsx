import type { Metadata } from "next";
import Link from "next/link";
import { GrafikGaris } from "@/components/grafik/grafik-garis";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { JENDELA_HARI, MINIMAL_JAWABAN } from "@/lib/belajar/kelemahan";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { riwayatSkor, SUBTES_ANALISIS, topikTerlemah } from "@/server/analisis";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Analisis — Smartens" };

const NAMA_SUBTES = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
} as const;

const kartu = "border-garis bg-permukaan flex flex-col gap-3 rounded-2xl border p-4 sm:p-5";

export default async function HalamanAnalisis() {
  const p = await requireUser();
  const db = getDb();
  const [riwayat, lemah] = await Promise.all([riwayatSkor(db, p), topikTerlemah(db, p)]);
  const terbaru = riwayat.at(-1);
  const labelX = riwayat.map((_, i) => `S${i + 1}`);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analisis hasil</h1>
        <p className="text-teks-lembut">
          Perkembangan skor simulasi SKD dan topik yang paling perlu Anda latih.
        </p>
      </div>

      <section aria-labelledby="judul-perkembangan" className="flex flex-col gap-4">
        <div>
          <h2 id="judul-perkembangan" className="text-lg font-bold">
            Perkembangan skor simulasi
          </h2>
          {riwayat.length > 0 && (
            <p className="text-teks-lembut text-sm">
              {riwayat.length} simulasi terakhir (S1 = paling lama). Garis putus-putus = ambang
              batas kebutuhan umum.
            </p>
          )}
        </div>
        {!terbaru ? (
          <div className={kartu}>
            <p className="text-teks-lembut">
              Belum ada simulasi yang selesai. Grafik muncul setelah Anda menyelesaikan simulasi SKD
              pertama.
            </p>
            <Link
              href="/simulasi"
              className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center self-start rounded-lg px-4 font-semibold"
            >
              Mulai simulasi
            </Link>
          </div>
        ) : (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SUBTES_ANALISIS.map((k) => {
                const nilai = riwayat.map((r) => r.perSubtes[k].skor);
                const maks = terbaru.perSubtes[k].maks;
                const ambang = terbaru.ambangUmum[k];
                const akhir = terbaru.perSubtes[k].skor;
                const status =
                  ambang === undefined
                    ? ""
                    : akhir >= ambang
                      ? ` Memenuhi ambang batas ${ambang}.`
                      : ` Kurang ${ambang - akhir} poin dari ambang batas ${ambang}.`;
                return (
                  <li key={k} className={kartu}>
                    <h3 className="font-bold">
                      {k} <span className="text-teks-lembut font-normal">· {NAMA_SUBTES[k]}</span>
                    </h3>
                    <p className="text-sm">
                      Terakhir <strong>{akhir}</strong> dari {maks}.
                      <span className="text-teks-lembut">{status}</span>
                    </p>
                    <GrafikGaris
                      judul={`Grafik skor ${k}`}
                      ringkasan={`Skor ${k} pada ${nilai.length} simulasi: ${nilai.join(", ")} dari ${maks}.${status}`}
                      nilai={nilai}
                      labelX={labelX}
                      maks={maks}
                      ambang={
                        ambang === undefined
                          ? undefined
                          : { nilai: ambang, label: `Ambang ${ambang}` }
                      }
                    />
                  </li>
                );
              })}
            </ul>
            <details className={kartu}>
              <summary className="min-h-11 cursor-pointer content-center font-semibold">
                Lihat sebagai tabel
              </summary>
              <div className="prosa">
                <TabelGulir label="Tabel skor simulasi">
                  <table>
                    <caption className="sr-only">Skor per subtes tiap simulasi</caption>
                    <thead>
                      <tr>
                        <th scope="col">Simulasi</th>
                        <th scope="col">Selesai</th>
                        {SUBTES_ANALISIS.map((k) => (
                          <th key={k} scope="col">
                            {k}
                          </th>
                        ))}
                        <th scope="col">Total</th>
                        <th scope="col">Ambang umum</th>
                      </tr>
                    </thead>
                    <tbody>
                      {riwayat.map((r, i) => (
                        <tr key={r.id}>
                          <th scope="row">
                            <Link href={`/simulasi/${r.id}/hasil`}>{labelX[i]}</Link>
                          </th>
                          <td>{formatWaktu(r.selesaiPada)}</td>
                          {SUBTES_ANALISIS.map((k) => (
                            <td key={k}>
                              {r.perSubtes[k].skor}
                              {r.ambangUmum[k] !== undefined && (
                                <span className="text-teks-lembut"> / {r.ambangUmum[k]}</span>
                              )}
                            </td>
                          ))}
                          <td>
                            {r.total} / {r.maksTotal}
                          </td>
                          <td>
                            {r.memenuhiUmum === null
                              ? "—"
                              : r.memenuhiUmum
                                ? "✓ Memenuhi"
                                : "✗ Belum"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TabelGulir>
                <p className="text-teks-lembut text-sm">
                  Angka setelah garis miring adalah ambang batas kebutuhan umum per subtes.
                </p>
              </div>
            </details>
          </>
        )}
      </section>

      <section aria-labelledby="judul-terlemah" className="flex flex-col gap-4">
        <div>
          <h2 id="judul-terlemah" className="text-lg font-bold">
            Topik terlemah
          </h2>
          <p className="text-teks-lembut text-sm">
            Dari jawaban latihan dan simulasi {JENDELA_HARI} hari terakhir; hanya topik dengan
            minimal {MINIMAL_JAWABAN} jawaban.
          </p>
        </div>
        {lemah.length === 0 ? (
          <p className={`${kartu} text-teks-lembut`}>
            Belum cukup data. Jawab minimal {MINIMAL_JAWABAN} soal pada satu topik (latihan atau
            simulasi) untuk melihat topik yang perlu diperkuat.
          </p>
        ) : (
          <ol className="flex flex-col gap-3">
            {lemah.map((t, i) => (
              <li
                key={t.topikId}
                className="border-garis bg-permukaan flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-semibold">
                    {i + 1}. {t.nama}{" "}
                    <span className="text-teks-lembut font-normal">· {t.subtes}</span>
                  </p>
                  <p className="text-teks-lembut text-sm">
                    Skor rata-rata {t.persen.toLocaleString("id-ID")}% dari {t.jumlah} jawaban
                  </p>
                  <progress
                    aria-hidden="true"
                    value={t.persen}
                    max={100}
                    className="bg-permukaan-2 [&::-moz-progress-bar]:bg-utama [&::-webkit-progress-bar]:bg-permukaan-2 [&::-webkit-progress-value]:bg-utama h-1.5 w-full max-w-xs appearance-none overflow-hidden rounded-full"
                  />
                </div>
                <Link
                  href={`/latihan/${t.subtes}/${t.slug}`}
                  aria-label={`Latihan ${t.nama}`}
                  className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-4 font-semibold"
                >
                  Latihan
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
