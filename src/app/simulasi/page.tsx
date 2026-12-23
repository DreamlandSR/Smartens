import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { opsiUji } from "@/server/api-simulasi";
import { ambilSnapshotSeleksi } from "@/server/pengaturan";
import { cekStok, riwayatSimulasi, sesiBerjalan } from "@/server/simulasi";
import { requireUser } from "@/server/sesi";
import { FormMulai } from "./form-mulai";

export const metadata: Metadata = { title: "Simulasi SKD — Smartens" };

export default async function HalamanSimulasi() {
  const p = await requireUser();
  const db = getDb();
  const uji = opsiUji();
  const [berjalan, riwayat, stok, snap] = await Promise.all([
    sesiBerjalan(db, p),
    riwayatSimulasi(db, p),
    cekStok(db, p, { jenis: "skd" }, uji),
    ambilSnapshotSeleksi(db),
  ]);
  const k = snap.skd.komposisi;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Simulasi SKD</h1>
        <p className="text-teks-lembut">
          {k.TWK + k.TIU + k.TKP} soal (TWK {k.TWK}, TIU {k.TIU}, TKP {k.TKP}) dengan waktu{" "}
          {snap.skd.durasiMenit} menit, dinilai sesuai Kepmen PANRB 674/2026 ({snap.skd.acuan}).
          Hanya memakai soal yang sudah diverifikasi. Hasil simulasi bukan hasil resmi.
        </p>
        <p className="text-teks-lembut mt-2">
          Simulasi SKB per jabatan ada di halaman{" "}
          <Link href="/skb" className="text-utama underline underline-offset-2">
            SKB
          </Link>
          .
        </p>
      </div>

      <section
        aria-labelledby="judul-mulai"
        className="bg-permukaan border-garis flex flex-col gap-4 rounded-2xl border p-5"
      >
        <h2 id="judul-mulai" className="text-lg font-bold">
          {berjalan ? "Simulasi sedang berjalan" : "Mulai simulasi baru"}
        </h2>
        {berjalan ? (
          <Link
            href={`/simulasi/${berjalan}`}
            className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center self-start rounded-lg px-6 font-semibold"
          >
            Lanjutkan simulasi
          </Link>
        ) : stok.cukup ? (
          <>
            {uji && (
              <p className="text-sm">
                Mode uji lokal: {stok.jumlahSoal} soal, {uji.menit ?? snap.skd.durasiMenit} menit.
              </p>
            )}
            <ul className="text-teks-lembut list-disc pl-5 text-sm">
              <li>Waktu berjalan di server sejak Anda menekan &ldquo;Mulai&rdquo;.</li>
              <li>Jawaban tersimpan otomatis; bila halaman tertutup, Anda bisa melanjutkan.</li>
              <li>Saat waktu habis, jawaban dikirim otomatis.</li>
            </ul>
            <FormMulai
              menit={uji?.menit ?? snap.skd.durasiMenit}
              menitPanjang={uji?.menit ?? snap.skd.durasiMenitDisabilitasNetra}
            />
          </>
        ) : (
          <div className="border-aksen bg-aksen-lembut rounded-xl border p-4">
            <p className="font-semibold">Stok soal terverifikasi belum cukup untuk simulasi.</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {stok.kekurangan.map((x) => (
                <li key={x.subtes}>
                  {x.subtes}: butuh {x.butuh}, tersedia {x.tersedia}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm">
              Sambil menunggu admin memverifikasi soal, gunakan{" "}
              <Link href="/latihan" className="text-utama underline underline-offset-2">
                latihan per topik
              </Link>
              .
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="judul-riwayat" className="flex flex-col gap-3">
        <h2 id="judul-riwayat" className="text-lg font-bold">
          Riwayat
        </h2>
        {riwayat.length === 0 ? (
          <p className="text-teks-lembut">Belum ada simulasi.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {riwayat.map((r) => (
              <li key={r.id}>
                <Link
                  href={r.status === "selesai" ? `/simulasi/${r.id}/hasil` : `/simulasi/${r.id}`}
                  className="bg-permukaan border-garis hover:bg-permukaan-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3"
                >
                  <span>
                    {r.jenis.toUpperCase()}
                    {r.jabatanNama && ` · ${r.jabatanNama}`} · {formatWaktu(r.mulaiPada)}
                  </span>
                  <span className="font-semibold">
                    {r.status === "selesai" && r.skor
                      ? `${r.skor.total} / ${r.skor.maks}${r.skor.skema[0]?.memenuhi ? " · ✓ memenuhi ambang umum" : ""}`
                      : "Berjalan"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
