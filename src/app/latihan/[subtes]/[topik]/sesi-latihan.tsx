"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { TampilanPembahasan } from "@/components/soal/tampilan-pembahasan";
import { TampilanSoal } from "@/components/soal/tampilan-soal";
import type { HasilJawab, SoalLatihan } from "@/server/latihan";
import { aksiJawab, aksiSoalBerikutnya } from "../../aksi";
import { FormLapor } from "./form-lapor";

type Huruf = "A" | "B" | "C" | "D" | "E";

/** Sumber soal: satu topik SKD atau satu jabatan SKB. */
export type SumberLatihan = { topikId: string } | { jabatanId: string };

export function SesiLatihan({
  sumber,
  kesulitan,
  awal,
  kembali = { href: "/latihan", label: "Ganti topik" },
}: {
  sumber: SumberLatihan;
  kesulitan?: "mudah" | "sedang" | "sulit";
  awal: SoalLatihan;
  kembali?: { href: string; label: string };
}) {
  const [soal, setSoal] = useState(awal);
  const [pilihan, setPilihan] = useState<Huruf | null>(null);
  const [hasil, setHasil] = useState<HasilJawab | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [skorSesi, setSkorSesi] = useState({ dijawab: 0, skor: 0 });
  const riwayat = useRef<string[]>([awal.id]);
  const [sibuk, mulai] = useTransition();
  const pernahGanti = useRef(false);

  // Kelola fokus setelah DOM diperbarui: ke hasil setelah menjawab, ke soal baru setelah "berikutnya".
  useEffect(() => {
    if (hasil) document.getElementById("hasil-jawaban")?.focus();
  }, [hasil]);
  useEffect(() => {
    if (pernahGanti.current) document.getElementById(`soal-${soal.id}-judul`)?.focus();
    pernahGanti.current = true;
  }, [soal.id]);

  function jawab(e: React.FormEvent) {
    e.preventDefault();
    if (!pilihan) {
      setGalat("Pilih salah satu jawaban dulu.");
      return;
    }
    setGalat(null);
    mulai(async () => {
      const r = await aksiJawab({ soalId: soal.id, pilihan });
      if (!r.ok) return setGalat(r.galat);
      setHasil(r.hasil);
      setSkorSesi((s) => ({ dijawab: s.dijawab + 1, skor: s.skor + r.hasil.skor }));
    });
  }

  function berikutnya() {
    mulai(async () => {
      const s = await aksiSoalBerikutnya({ ...sumber, kesulitan, kecuali: riwayat.current });
      if (!s) return setGalat("Belum ada soal lain untuk pilihan ini.");
      riwayat.current = [...riwayat.current, s.id].slice(-20);
      setSoal(s);
      setPilihan(null);
      setHasil(null);
      setGalat(null);
    });
  }

  const tkp = hasil?.tipe === "tkp_berbobot";
  return (
    <div className="flex flex-col gap-4">
      <p className="text-teks-lembut text-sm" aria-live="polite">
        Sesi ini: {skorSesi.dijawab} soal dijawab · skor {skorSesi.skor}
        {soal.sudahPernah && " · semua soal di sini sudah pernah Anda coba, soal diulang acak"}
      </p>
      {soal.status === "perlu_ditinjau" && (
        <p className="border-aksen bg-aksen-lembut rounded-lg border px-3 py-2 text-sm">
          Soal ini dibuat dengan bantuan AI dan <strong>belum diverifikasi</strong> admin. Bila
          menemukan kesalahan, gunakan tombol &ldquo;Laporkan soal&rdquo;.
        </p>
      )}
      <form onSubmit={jawab} className="flex flex-col gap-4" aria-label="Jawab soal">
        <TampilanSoal
          key={soal.id}
          soal={soal}
          terpilih={hasil ? hasil.pilihan : pilihan}
          nonaktif={!!hasil || sibuk}
          onPilih={(k) => {
            setPilihan(k);
            setGalat(null);
          }}
        />
        {galat && (
          <p role="alert" className="text-bahaya">
            {galat}
          </p>
        )}
        {!hasil && (
          <button
            type="submit"
            disabled={sibuk}
            className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 self-start rounded-lg px-6 font-semibold disabled:opacity-60"
          >
            {sibuk ? "Memeriksa…" : "Jawab"}
          </button>
        )}
      </form>

      {hasil && (
        <>
          <h2
            id="hasil-jawaban"
            tabIndex={-1}
            className={`rounded-xl px-4 py-3 text-lg font-bold outline-none ${
              hasil.benar ? "bg-utama-lembut" : "bg-bahaya-lembut"
            }`}
          >
            {tkp
              ? `Skor Anda ${hasil.skor} dari 5${hasil.benar ? " — pilihan terbaik" : ""}`
              : hasil.benar
                ? "✓ Benar (+5)"
                : `✗ Belum tepat. Jawaban benar: ${hasil.kunci}`}
          </h2>
          <TampilanPembahasan
            tipe={hasil.tipe}
            opsi={hasil.opsi}
            kunci={hasil.kunci}
            pembahasan={hasil.pembahasan}
            versiSederhana={hasil.versiSederhana}
            jawaban={hasil.pilihan}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={berikutnya}
              disabled={sibuk}
              className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-6 font-semibold disabled:opacity-60"
            >
              {sibuk ? "Memuat…" : "Soal berikutnya →"}
            </button>
            <Link
              href={kembali.href}
              className="text-utama inline-flex min-h-11 items-center px-2 underline underline-offset-2"
            >
              {kembali.label}
            </Link>
          </div>
        </>
      )}
      <FormLapor key={`lapor-${soal.id}`} soalId={soal.id} />
    </div>
  );
}
