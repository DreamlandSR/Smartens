import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TabelGulir } from "@/components/tabel-gulir";
import { TampilanPembahasan } from "@/components/soal/tampilan-pembahasan";
import { TampilanSoal } from "@/components/soal/tampilan-soal";
import { getDb } from "@/db/client";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { ambilHasil, GalatSimulasi } from "@/server/simulasi";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Hasil simulasi — Smartens" };

const NAMA = { TWK: "TWK", TIU: "TIU", TKP: "TKP", SKB: "SKB", total: "Total" } as Record<
  string,
  string
>;
const TAMPIL = [
  { nilai: "semua", label: "Semua" },
  { nilai: "salah", label: "Salah & kosong" },
  { nilai: "ragu", label: "Ragu-ragu" },
] as const;

export default async function HalamanHasil({
  params,
  searchParams,
}: PageProps<"/simulasi/[id]/hasil">) {
  const p = await requireUser();
  const { id } = await params;
  let h;
  try {
    h = await ambilHasil(getDb(), p, id);
  } catch (e) {
    if (e instanceof GalatSimulasi && e.status === 404) notFound();
    throw e;
  }
  if (!h) redirect(`/simulasi/${id}`);
  const diminta = (await searchParams).tampil;
  const tampil = TAMPIL.find((t) => t.nilai === diminta)?.nilai ?? "semua";
  const daftar = h.soal.filter((s) =>
    tampil === "salah" ? !s.pilihan || s.skor < 5 : tampil === "ragu" ? s.ragu : true,
  );
  const menitDipakai = Math.max(
    1,
    Math.round((h.selesaiPada.getTime() - h.mulaiPada.getTime()) / 60_000),
  );
  const subtesUrut = Object.keys(h.skor.perSubtes);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        {h.jabatan ? (
          <Link href={`/skb/${h.jabatan.slug}`} className="text-utama underline underline-offset-2">
            ← {h.jabatan.nama}
          </Link>
        ) : (
          <Link href="/simulasi" className="text-utama underline underline-offset-2">
            ← Simulasi
          </Link>
        )}
        <h1 className="mt-2 text-2xl font-bold tracking-tight">
          Hasil simulasi {h.jenis.toUpperCase()}
          {h.jabatan && <span className="text-teks-lembut font-normal"> · {h.jabatan.nama}</span>}
        </h1>
        <p className="text-teks-lembut">
          {formatWaktu(h.mulaiPada)} · {menitDipakai} dari {h.durasiMenit} menit
        </p>
      </div>

      <section aria-labelledby="judul-skor" className="flex flex-col gap-3">
        <h2 id="judul-skor" className="text-lg font-bold">
          Skor: {h.skor.total} dari {h.skor.maks}
        </h2>
        <div className="prosa">
          <TabelGulir label="Skor per subtes">
            <table>
              <thead>
                <tr>
                  <th scope="col">Subtes</th>
                  <th scope="col">Skor</th>
                  <th scope="col">Maksimum</th>
                  <th scope="col">Benar / terbaik</th>
                  <th scope="col">Kosong</th>
                </tr>
              </thead>
              <tbody>
                {subtesUrut.map((k) => {
                  const r = h.skor.perSubtes[k];
                  return (
                    <tr key={k}>
                      <th scope="row">{NAMA[k] ?? k}</th>
                      <td>{r.skor}</td>
                      <td>{r.maks}</td>
                      <td>
                        {r.benar} dari {r.jumlah}
                      </td>
                      <td>{r.kosong}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TabelGulir>
        </div>
        <p className="text-teks-lembut text-sm">
          {h.jenis === "skb"
            ? "SKB: benar 5, salah/kosong 0. Kepmen PANRB 674/2026 tidak menetapkan nilai ambang batas SKB; soal Smartens adalah latihan berbasis kompetensi jabatan, bukan prediksi soal resmi. Acuan: "
            : "TWK/TIU: benar 5, salah/kosong 0. TKP: bobot 1–5 sesuai pilihan, kosong 0. Acuan: "}
          {h.acuan}.
        </p>
      </section>

      {h.skor.skema.length > 0 && (
        <section aria-labelledby="judul-ambang" className="flex flex-col gap-3">
          <h2 id="judul-ambang" className="text-lg font-bold">
            Nilai ambang batas
          </h2>
          <ul className="flex flex-col gap-3">
            {h.skor.skema.map((s) => (
              <li
                key={s.kode}
                className={`rounded-2xl border p-4 ${s.memenuhi ? "border-utama bg-utama-lembut" : "border-garis bg-permukaan"}`}
              >
                <p className="font-semibold">{s.nama}</p>
                <p className="text-lg font-bold">
                  {s.memenuhi ? "✓ Memenuhi" : "✗ Belum memenuhi"}
                </p>
                <ul className="mt-1 text-sm">
                  {s.syarat.map((x) => (
                    <li key={x.kunci}>
                      <span aria-hidden="true">{x.terpenuhi ? "✓" : "✗"} </span>
                      {NAMA[x.kunci] ?? x.kunci} minimal {x.minimum}: nilai Anda {x.nilai}
                      <span className="sr-only">
                        {x.terpenuhi ? " (terpenuhi)" : " (belum terpenuhi)"}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-teks-lembut mt-1 text-xs">
                  Acuan: Kepmen PANRB 674/2026, {s.acuan}
                </p>
              </li>
            ))}
          </ul>
          <p className="text-teks-lembut text-sm">
            Ini simulasi latihan, bukan hasil resmi. Situs ini tidak berafiliasi dengan BKN atau
            KemenPANRB.
          </p>
        </section>
      )}

      <section aria-labelledby="judul-pembahasan" className="flex flex-col gap-3">
        <h2 id="judul-pembahasan" className="text-lg font-bold">
          Pembahasan
        </h2>
        <nav aria-label="Saring pembahasan" className="flex flex-wrap gap-2">
          {TAMPIL.map((t) => (
            <Link
              key={t.nilai}
              href={t.nilai === "semua" ? `/simulasi/${id}/hasil` : `?tampil=${t.nilai}`}
              aria-current={t.nilai === tampil ? "page" : undefined}
              className="border-garis hover:bg-permukaan-2 aria-[current=page]:border-utama aria-[current=page]:bg-utama-lembut inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium"
            >
              {t.label}
            </Link>
          ))}
        </nav>
        {daftar.length === 0 && (
          <p className="text-teks-lembut">Tidak ada soal untuk saringan ini.</p>
        )}
        <ol className="flex flex-col gap-2">
          {daftar.map((s) => {
            const tkp = s.tipe === "tkp_berbobot";
            const ket = !s.pilihan
              ? "— kosong"
              : tkp
                ? `bobot ${s.skor}`
                : s.skor > 0
                  ? "✓ benar"
                  : "✗ salah";
            return (
              <li key={s.posisi}>
                <details className="bg-permukaan border-garis rounded-xl border px-3">
                  <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-2 py-2">
                    <span className="font-semibold">Soal {s.posisi + 1}</span>
                    <span className="text-teks-lembut">{s.subtes}</span>
                    <span>{ket}</span>
                    {s.ragu && <span className="text-teks-lembut text-sm">(ragu-ragu)</span>}
                  </summary>
                  <div className="flex flex-col gap-3 pb-3">
                    <TampilanSoal
                      soal={{
                        id: `hasil-${s.posisi}`,
                        subtesNama: s.subtesNama,
                        topikNama: s.topikNama,
                        kesulitan: s.kesulitan,
                        status: "terverifikasi",
                        pertanyaan: s.pertanyaan,
                        opsi: s.opsi,
                        figur: s.figur,
                      }}
                      nama={`hasil-${s.posisi}`}
                      terpilih={s.pilihan}
                      nonaktif
                    />
                    <TampilanPembahasan
                      tipe={s.tipe}
                      opsi={s.opsi}
                      kunci={s.kunci}
                      pembahasan={s.pembahasan}
                      versiSederhana={s.versiSederhana}
                      jawaban={s.pilihan}
                    />
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
}
