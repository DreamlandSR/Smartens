"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { JEDA_HARI } from "@/lib/belajar/leitner";
import type { KartuAntrean } from "@/server/kartu";
import { aksiUlasKartu } from "./aksi";

const tombol =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-semibold disabled:opacity-60";

export function SesiKartu({
  awal,
  adaLagi,
  kembali,
}: {
  awal: KartuAntrean[];
  /** Antrean awal terpotong batas; mungkin masih ada kartu lain yang jatuh tempo. */
  adaLagi: boolean;
  kembali: { href: string; label: string };
}) {
  const router = useRouter();
  const [antrean, setAntrean] = useState(awal);
  const [terbuka, setTerbuka] = useState(false);
  const [hitung, setHitung] = useState({ hafal: 0, ulangi: 0 });
  const [kabar, setKabar] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, mulai] = useTransition();
  const pernahGanti = useRef(false);
  const k = antrean[0];

  useEffect(() => {
    if (terbuka) document.getElementById("jawaban-kartu")?.focus();
  }, [terbuka]);
  useEffect(() => {
    if (pernahGanti.current) document.getElementById("judul-kartu")?.focus();
    pernahGanti.current = true;
  }, [k?.id, hitung]);

  function ulas(hasil: "hafal" | "ulangi") {
    if (!k) return;
    setGalat(null);
    mulai(async () => {
      const r = await aksiUlasKartu({ kartuId: k.id, hasil });
      if (!r.ok) {
        setGalat(r.galat);
        setAntrean((a) => a.slice(1));
        setTerbuka(false);
        return;
      }
      setHitung((h) => ({ ...h, [hasil]: h[hasil] + 1 }));
      setKabar(
        hasil === "hafal"
          ? `Masuk kotak ${r.kotak}. Muncul lagi ${JEDA_HARI[r.kotak - 1]} hari lagi.`
          : "Kartu diulang lagi di akhir sesi ini.",
      );
      setAntrean((a) => (hasil === "hafal" ? a.slice(1) : [...a.slice(1), { ...a[0], kotak: 1 }]));
      setTerbuka(false);
    });
  }

  if (!k) {
    return (
      <section
        aria-labelledby="judul-kartu"
        className="border-garis bg-permukaan flex flex-col gap-3 rounded-2xl border p-6"
      >
        <h2 id="judul-kartu" tabIndex={-1} className="text-lg font-bold">
          {hitung.hafal + hitung.ulangi === 0 ? "Tidak ada kartu untuk diulas" : "Sesi selesai"}
        </h2>
        <p className="text-teks-lembut">
          {hitung.hafal + hitung.ulangi === 0
            ? "Semua kartu sudah diulas. Kartu akan muncul lagi saat jatuh tempo."
            : `${hitung.hafal} kartu hafal${hitung.ulangi ? `, ${hitung.ulangi} kali diulang` : ""}.`}
        </p>
        {galat && <p className="text-bahaya">{galat}</p>}
        <div className="flex flex-wrap gap-3">
          {adaLagi && (
            <button
              type="button"
              onClick={() => router.refresh()}
              className={`${tombol} bg-utama text-utama-teks hover:bg-utama-hover`}
            >
              Muat kartu berikutnya
            </button>
          )}
          <Link
            href={kembali.href}
            className={`${tombol} border-garis hover:bg-permukaan-2 border`}
          >
            {kembali.label}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-teks-lembut text-sm" aria-live="polite">
        {antrean.length} kartu tersisa · {hitung.hafal} hafal
        {kabar && <span className="block">{kabar}</span>}
      </p>
      <section
        aria-labelledby="judul-kartu"
        className="border-garis bg-permukaan flex flex-col gap-4 rounded-2xl border p-4 sm:p-6"
      >
        <p className="text-teks-lembut text-sm">
          {k.subtes} · {k.topik} · {k.kotak ? `Kotak ${k.kotak}` : "Kartu baru"}
          {k.status === "draf" && " · belum ditinjau admin"}
        </p>
        <h2 id="judul-kartu" tabIndex={-1} className="text-xl font-bold whitespace-pre-line">
          {k.depan}
        </h2>
        {terbuka ? (
          <div
            id="jawaban-kartu"
            tabIndex={-1}
            className="border-utama bg-utama-lembut rounded-lg border-l-4 px-3 py-2"
          >
            <h3 className="sr-only">Jawaban</h3>
            <p className="whitespace-pre-line">{k.belakang}</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setTerbuka(true)}
            className={`${tombol} bg-utama text-utama-teks hover:bg-utama-hover self-start`}
          >
            Lihat jawaban
          </button>
        )}
        {terbuka && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={sibuk}
              onClick={() => ulas("ulangi")}
              className={`${tombol} border-garis hover:bg-permukaan-2 border`}
            >
              Ulangi
            </button>
            <button
              type="button"
              disabled={sibuk}
              onClick={() => ulas("hafal")}
              className={`${tombol} bg-utama text-utama-teks hover:bg-utama-hover`}
            >
              Sudah hafal
            </button>
          </div>
        )}
        {galat && (
          <p role="alert" className="text-bahaya">
            {galat}
          </p>
        )}
      </section>
    </div>
  );
}
