import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { ZONA_WAKTU } from "@/lib/auth/konstanta";
import { formatTanggal, formatWaktu } from "@/lib/tampilan/format-waktu";
import { topikTerlemah } from "@/server/analisis";
import { ringkasanDasbor } from "@/server/dasbor";
import { ringkasanKartu } from "@/server/kartu";
import { jabatanSasaran } from "@/server/skb";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Dasbor — Smartens" };

const kartu = "border-garis bg-permukaan flex flex-col gap-2 rounded-2xl border p-4 sm:p-5";
const tombolUtama =
  "bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-4 font-semibold";
const tombolGaris =
  "border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-4 font-medium";
const NAMA_SUBTES = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
} as const;

function IkonLencana({ diraih }: { diraih: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`size-8 shrink-0 ${diraih ? "fill-aksen-lembut stroke-aksen" : "fill-permukaan-2 stroke-teks-lembut"}`}
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <path d="M12 2.5l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3 1 3-2.6 1.9-1 3-3.2-.1L12 21.5l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3-1-3 2.6-1.9 1-3 3.2.1z" />
      {diraih ? (
        <path d="M8.5 12.2l2.4 2.4 4.6-4.8" fill="none" />
      ) : (
        <path d="M9.5 11.5v-1a2.5 2.5 0 015 0v1M9 11.5h6v4H9z" fill="none" />
      )}
    </svg>
  );
}

export default async function HalamanDasbor() {
  const p = await requireUser();
  const db = getDb();
  const [d, kartuHafalan, lemah, sasaran] = await Promise.all([
    ringkasanDasbor(db, p),
    ringkasanKartu(db, p),
    topikTerlemah(db, p),
    jabatanSasaran(db, p),
  ]);
  const zona = ZONA_WAKTU.find((z) => z.nilai === d.zona)?.label.split(" ")[0] ?? d.zona;
  const diraih = d.lencana.filter((l) => l.diraihPada);
  const rekomendasi = lemah[0];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Halo, {p.name}</h1>
        <p className="text-teks-lembut">Ringkasan belajar Anda hari ini.</p>
      </div>

      {/* Ringkasan atas: streak, simulasi terakhir, saran */}
      <div className="grid gap-4 md:grid-cols-3">
        <section aria-labelledby="judul-streak" className={kartu}>
          <h2 id="judul-streak" className="text-teks-lembut text-sm font-semibold">
            Streak harian
          </h2>
          <p className="text-3xl font-bold">
            {d.streak.saatIni} <span className="text-lg font-semibold">hari</span>
          </p>
          <p className="text-sm">
            {d.streak.aktifHariIni
              ? "✓ Hari ini sudah belajar."
              : d.streak.saatIni > 0
                ? "Belajar hari ini agar streak tidak putus."
                : "Mulai streak dengan belajar hari ini."}
          </p>
          <p className="text-teks-lembut text-sm">
            Terpanjang {d.streak.terpanjang} hari · zona waktu {zona} (
            <Link href="/akun" className="text-utama underline underline-offset-2">
              ubah
            </Link>
            )
          </p>
        </section>

        <section aria-labelledby="judul-sim-terakhir" className={kartu}>
          <h2 id="judul-sim-terakhir" className="text-teks-lembut text-sm font-semibold">
            Simulasi terakhir
          </h2>
          {d.simulasiTerakhir ? (
            <>
              <p className="text-3xl font-bold">
                {d.simulasiTerakhir.total}{" "}
                <span className="text-teks-lembut text-lg font-semibold">
                  / {d.simulasiTerakhir.maks}
                </span>
              </p>
              <p className="text-sm">
                {d.simulasiTerakhir.memenuhiUmum === null
                  ? ""
                  : d.simulasiTerakhir.memenuhiUmum
                    ? "✓ Memenuhi ambang batas umum."
                    : "✗ Belum memenuhi ambang batas umum."}{" "}
                <span className="text-teks-lembut">
                  {formatWaktu(d.simulasiTerakhir.selesaiPada, d.zona)}
                </span>
              </p>
              <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <Link
                  href={`/simulasi/${d.simulasiTerakhir.id}/hasil`}
                  className="text-utama underline underline-offset-2"
                >
                  Lihat hasil
                </Link>
                <Link href="/analisis" className="text-utama underline underline-offset-2">
                  Perkembangan
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm">Belum ada simulasi yang selesai.</p>
              <Link href="/simulasi" className={`${tombolGaris} mt-auto self-start`}>
                Coba simulasi SKD
              </Link>
            </>
          )}
        </section>

        <section aria-labelledby="judul-saran" className={kartu}>
          <h2 id="judul-saran" className="text-teks-lembut text-sm font-semibold">
            Saran berikutnya
          </h2>
          {kartuHafalan.total > 0 && (
            <p className="text-sm">
              <strong>{kartuHafalan.jatuhTempo} kartu hafalan</strong> jatuh tempo hari ini
              {kartuHafalan.baru > 0 && ` dan ${kartuHafalan.baru} kartu baru`}.{" "}
              <Link href="/belajar/kartu" className="text-utama underline underline-offset-2">
                Ulas kartu
              </Link>
            </p>
          )}
          {rekomendasi ? (
            <p className="text-sm">
              Topik terlemah: <strong>{rekomendasi.nama}</strong> ({rekomendasi.subtes},{" "}
              {rekomendasi.persen.toLocaleString("id-ID")}%).{" "}
              <Link
                href={`/latihan/${rekomendasi.subtes}/${rekomendasi.slug}`}
                className="text-utama underline underline-offset-2"
              >
                Latih topik ini
              </Link>
            </p>
          ) : (
            <p className="text-teks-lembut text-sm">
              Kerjakan latihan per topik; saran topik muncul setelah ada cukup jawaban.
            </p>
          )}
          {sasaran && (
            <p className="text-sm">
              SKB: <strong>{sasaran.nama}</strong>.{" "}
              <Link
                href={`/skb/${sasaran.slug}/latihan`}
                className="text-utama underline underline-offset-2"
              >
                Latihan SKB
              </Link>
            </p>
          )}
          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <Link href="/latihan" className={tombolUtama}>
              Mulai latihan
            </Link>
            <Link href="/belajar" className={tombolGaris}>
              Baca materi
            </Link>
          </div>
        </section>
      </div>

      {/* Progres per subtes */}
      <section aria-labelledby="judul-progres" className="flex flex-col gap-3">
        <h2 id="judul-progres" className="text-lg font-bold">
          Progres latihan per subtes
        </h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {d.progres.map((s) => {
            const dicoba = Math.min(s.dicoba, s.total);
            return (
              <li key={s.subtes} className={kartu}>
                <h3 className="font-bold">
                  {s.subtes}{" "}
                  <span className="text-teks-lembut font-normal">· {NAMA_SUBTES[s.subtes]}</span>
                </h3>
                <p className="text-sm">
                  {s.total === 0
                    ? "Belum ada soal."
                    : `${dicoba} dari ${s.total} soal sudah dicoba`}
                </p>
                {s.total > 0 && (
                  <progress
                    aria-label={`Progres ${s.subtes}`}
                    value={dicoba}
                    max={s.total}
                    className="bg-permukaan-2 [&::-moz-progress-bar]:bg-utama [&::-webkit-progress-bar]:bg-permukaan-2 [&::-webkit-progress-value]:bg-utama h-2 w-full appearance-none overflow-hidden rounded-full"
                  />
                )}
                <p className="text-teks-lembut text-sm">
                  {s.persenSkor === null
                    ? "Belum ada jawaban latihan."
                    : `Skor rata-rata latihan ${s.persenSkor}% dari ${s.jumlahJawaban} jawaban`}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Lencana */}
      <section aria-labelledby="judul-lencana" className="flex flex-col gap-3">
        <div>
          <h2 id="judul-lencana" className="text-lg font-bold">
            Lencana
          </h2>
          <p className="text-teks-lembut text-sm">
            {diraih.length} dari {d.lencana.length} lencana diraih.
          </p>
        </div>
        {d.lencana.some((l) => l.baru) && (
          <p role="status" className="border-aksen bg-aksen-lembut rounded-lg border px-3 py-2">
            Lencana baru:{" "}
            <strong>
              {d.lencana
                .filter((l) => l.baru)
                .map((l) => l.nama)
                .join(", ")}
            </strong>
            . Selamat!
          </p>
        )}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {d.lencana.map((l) => (
            <li
              key={l.kode}
              className={`flex items-start gap-3 rounded-2xl border p-4 ${l.diraihPada ? "border-aksen bg-permukaan" : "border-garis border-dashed"}`}
            >
              <IkonLencana diraih={!!l.diraihPada} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="font-semibold">{l.nama}</p>
                <p className="text-teks-lembut text-sm">{l.syarat}</p>
                <p className="text-sm">
                  {l.diraihPada ? (
                    <>
                      <span className="sr-only">Status: </span>Diraih{" "}
                      {formatTanggal(l.diraihPada, d.zona)}
                    </>
                  ) : (
                    <>
                      <span className="sr-only">Status: </span>Belum diraih ·{" "}
                      {l.progres.target > 1
                        ? `${l.progres.nilai}/${l.progres.target}`
                        : "belum terpenuhi"}
                    </>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
