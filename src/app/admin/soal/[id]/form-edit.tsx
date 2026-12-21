"use client";

import { startTransition, useActionState } from "react";
import { PesanGalat } from "@/components/form/medan";
import type { OpsiSoal, Pembahasan } from "@/db/schema";
import { aksiEditSoal, type HasilEdit } from "../../aksi";

const HURUF = ["A", "B", "C", "D", "E"] as const;
const kelasIsian = "w-full rounded-lg border border-teks-lembut/60 bg-permukaan px-3 py-2";

function Galat({ pesan, id }: { pesan?: string; id: string }) {
  return pesan ? (
    <p id={id} className="text-bahaya text-sm">
      {pesan}
    </p>
  ) : null;
}

export function FormEditSoal({
  soal,
}: {
  soal: {
    id: string;
    tipe: "pilihan_tunggal" | "tkp_berbobot" | "figural";
    kesulitan: "mudah" | "sedang" | "sulit";
    pertanyaan: string;
    opsi: OpsiSoal[];
    kunci: string | null;
    pembahasan: Pembahasan;
    versiSederhana: string | null;
  };
}) {
  const [s, aksi, sibuk] = useActionState<HasilEdit, FormData>(aksiEditSoal, {});
  const g = s.galatField ?? {};
  const tkp = soal.tipe === "tkp_berbobot";
  const figural = soal.tipe === "figural";
  const galatOpsi = g["opsi"];
  return (
    <form
      // Kirim manual agar isian tidak dikosongkan otomatis bila validasi gagal.
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
        const fd = new FormData(e.currentTarget, submitter);
        startTransition(() => aksi(fd));
      }}
      className="flex flex-col gap-5"
      noValidate
    >
      <input type="hidden" name="id" value={soal.id} />
      <input type="hidden" name="tipe" value={soal.tipe} />
      <PesanGalat pesan={s.galat} />
      <div aria-live="polite">
        {s.sukses && (
          <p className="border-utama bg-utama-lembut rounded-lg border px-3 py-2 text-sm">
            {s.sukses}
          </p>
        )}
      </div>

      <label className="flex max-w-48 flex-col gap-1.5 font-medium">
        Kesulitan
        <select name="kesulitan" defaultValue={soal.kesulitan} className={`${kelasIsian} min-h-11`}>
          <option value="mudah">Mudah</option>
          <option value="sedang">Sedang</option>
          <option value="sulit">Sulit</option>
        </select>
      </label>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="e-pertanyaan" className="font-medium">
          Pertanyaan
        </label>
        <textarea
          id="e-pertanyaan"
          name="pertanyaan"
          rows={4}
          defaultValue={soal.pertanyaan}
          aria-invalid={g.pertanyaan ? true : undefined}
          aria-describedby={g.pertanyaan ? "g-pertanyaan" : undefined}
          className={kelasIsian}
        />
        <Galat id="g-pertanyaan" pesan={g.pertanyaan} />
      </div>

      {figural ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="font-medium">Opsi dan kunci</legend>
          <p className="text-teks-lembut text-sm">
            Gambar, teks alternatif opsi, dan kunci soal figural dibuat oleh generator kode, jadi
            tidak bisa diubah di sini. Bila gambarnya bermasalah, tolak soal ini.
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {soal.opsi.map((o) => (
              <li key={o.k}>
                <input type="hidden" name={`opsi-${o.k}`} value={o.teks} />
                <strong>{o.k}.</strong> {o.teks}
                {soal.kunci === o.k && <strong> (kunci)</strong>}
              </li>
            ))}
          </ul>
          {soal.kunci && <input type="hidden" name="kunci" value={soal.kunci} />}
        </fieldset>
      ) : (
        <fieldset
          className="flex flex-col gap-3"
          aria-describedby={galatOpsi ? "g-opsi" : undefined}
        >
          <legend className="font-medium">
            Opsi {tkp ? "dan bobot (1–5, masing-masing sekali)" : "dan kunci"}
          </legend>
          <Galat id="g-opsi" pesan={galatOpsi ?? g.kunci} />
          {HURUF.map((k, i) => {
            const o = soal.opsi[i];
            return (
              <div key={k} className="border-garis flex flex-col gap-1.5 rounded-xl border p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor={`e-opsi-${k}`} className="font-semibold">
                    Opsi {k}
                  </label>
                  {tkp ? (
                    <label className="flex items-center gap-2 text-sm">
                      Bobot
                      <select
                        name={`bobot-${k}`}
                        defaultValue={o?.bobot}
                        className="border-teks-lembut/60 bg-permukaan min-h-11 rounded-lg border px-2"
                      >
                        {[1, 2, 3, 4, 5].map((b) => (
                          <option key={b}>{b}</option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="kunci"
                        value={k}
                        defaultChecked={soal.kunci === k}
                        className="size-5 accent-[var(--utama)]"
                      />
                      Kunci
                    </label>
                  )}
                </div>
                <textarea
                  id={`e-opsi-${k}`}
                  name={`opsi-${k}`}
                  rows={2}
                  defaultValue={o?.teks}
                  className={kelasIsian}
                />
                <Galat id={`g-opsi-${k}`} pesan={g[`opsi.${i}.teks`]} />
                {tkp && (
                  <>
                    <label htmlFor={`e-alasan-${k}`} className="text-sm">
                      Alasan bobot {k}
                    </label>
                    <textarea
                      id={`e-alasan-${k}`}
                      name={`alasan-${k}`}
                      rows={2}
                      defaultValue={soal.pembahasan.alasanBobot?.[k] ?? ""}
                      aria-invalid={g[`pembahasan.alasanBobot.${k}`] ? true : undefined}
                      className={kelasIsian}
                    />
                    <Galat id={`g-alasan-${k}`} pesan={g[`pembahasan.alasanBobot.${k}`]} />
                  </>
                )}
              </div>
            );
          })}
        </fieldset>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="e-langkah" className="font-medium">
          Langkah pembahasan (satu langkah per baris)
        </label>
        <textarea
          id="e-langkah"
          name="langkah"
          rows={5}
          defaultValue={soal.pembahasan.langkah.join("\n")}
          aria-invalid={g["pembahasan.langkah"] ? true : undefined}
          className={kelasIsian}
        />
        <Galat id="g-langkah" pesan={g["pembahasan.langkah"]} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 font-medium">
          Rumus cepat (opsional)
          <textarea
            name="rumusCepat"
            rows={2}
            defaultValue={soal.pembahasan.rumusCepat ?? ""}
            className={kelasIsian}
          />
        </label>
        <label className="flex flex-col gap-1.5 font-medium">
          Trik (opsional)
          <textarea
            name="trik"
            rows={2}
            defaultValue={soal.pembahasan.trik ?? ""}
            className={kelasIsian}
          />
        </label>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="e-sederhana" className="font-medium">
          Versi sederhana
        </label>
        <textarea
          id="e-sederhana"
          name="versiSederhana"
          rows={2}
          defaultValue={soal.versiSederhana ?? ""}
          aria-invalid={g.versiSederhana ? true : undefined}
          className={kelasIsian}
        />
        <Galat id="g-sederhana" pesan={g.versiSederhana} />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          name="setujui"
          value="ya"
          disabled={sibuk}
          className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-4 font-semibold"
        >
          Simpan &amp; setujui
        </button>
        <button
          type="submit"
          name="setujui"
          value="tidak"
          disabled={sibuk}
          className="border-garis hover:bg-permukaan-2 min-h-11 rounded-lg border px-4 font-medium"
        >
          Simpan saja
        </button>
      </div>
    </form>
  );
}
