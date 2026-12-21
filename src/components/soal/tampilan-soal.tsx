/**
 * Tampilan soal yang SAMA untuk peserta (latihan/simulasi) dan pratinjau admin.
 * Teks soal ditampilkan sebagai teks biasa (tanpa HTML), baris baru dipertahankan.
 */
import type { OpsiSoal } from "@/db/schema";
import type { TampilanFigural } from "@/lib/figural/model";
import { PanelFigural, SoalFigural } from "./gambar-figural";

export type DataTampilanSoal = {
  id: string;
  subtesNama: string;
  topikNama: string | null;
  kesulitan: "mudah" | "sedang" | "sulit";
  status: "perlu_ditinjau" | "terverifikasi" | "ditolak";
  pertanyaan: string;
  opsi: Pick<OpsiSoal, "k" | "teks">[];
  /** Gambar soal figural (tanpa seed/kunci). */
  figur?: TampilanFigural | null;
};

const LABEL_KESULITAN = { mudah: "Mudah", sedang: "Sedang", sulit: "Sulit" } as const;

export function LencanaStatus({ status }: { status: DataTampilanSoal["status"] }) {
  if (status === "terverifikasi") return null;
  return (
    <span className="border-aksen bg-aksen-lembut text-teks inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold">
      <span aria-hidden="true">⚠</span>
      {status === "ditolak" ? "Ditolak" : "Perlu ditinjau"}
    </span>
  );
}

export function TampilanSoal({
  soal,
  nomor,
  nama = `jawaban-${soal.id}`,
  terpilih,
  nonaktif = false,
  onPilih,
  meta = true,
}: {
  soal: DataTampilanSoal;
  nomor?: number;
  nama?: string;
  terpilih?: string | null;
  nonaktif?: boolean;
  onPilih?: (k: OpsiSoal["k"]) => void;
  /** false: sembunyikan subtes/topik/kesulitan (layar CAT punya kepala sendiri). */
  meta?: boolean;
}) {
  const idJudul = `soal-${soal.id}-judul`;
  return (
    <section
      aria-labelledby={idJudul}
      className="border-garis bg-permukaan flex flex-col gap-4 rounded-2xl border p-4 sm:p-6"
    >
      {meta && (
        <div className="text-teks-lembut flex flex-wrap items-center gap-2 text-sm">
          <span className="text-teks font-semibold">{soal.subtesNama}</span>
          {soal.topikNama && <span>· {soal.topikNama}</span>}
          <span>· {LABEL_KESULITAN[soal.kesulitan]}</span>
          <LencanaStatus status={soal.status} />
        </div>
      )}
      <h2
        id={idJudul}
        tabIndex={-1}
        className="text-base leading-relaxed font-normal whitespace-pre-line outline-none sm:text-lg"
      >
        {nomor !== undefined && <span className="sr-only">Soal {nomor}. </span>}
        {soal.pertanyaan}
      </h2>
      {soal.figur && <SoalFigural figur={soal.figur} />}
      <fieldset disabled={nonaktif} className="flex flex-col gap-2">
        <legend className="sr-only">Pilihan jawaban</legend>
        {soal.opsi.map((o) => (
          <label
            key={o.k}
            className="border-garis hover:bg-permukaan-2 has-checked:border-utama has-checked:bg-utama-lembut flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 has-disabled:cursor-default"
          >
            <input
              type="radio"
              name={nama}
              value={o.k}
              checked={terpilih === undefined ? undefined : terpilih === o.k}
              onChange={onPilih ? () => onPilih(o.k) : undefined}
              readOnly={!onPilih}
              className="mt-1 size-5 shrink-0 accent-[var(--utama)]"
            />
            <span className="font-semibold">{o.k}.</span>
            {soal.figur ? (
              <PanelFigural
                keadaan={soal.figur.opsi["ABCDE".indexOf(o.k)]}
                label={o.teks}
                className="w-16 sm:w-20"
              />
            ) : (
              <span className="whitespace-pre-line">{o.teks}</span>
            )}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
