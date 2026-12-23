"use client";

import { useActionState } from "react";
import { aksiMulai, type HasilMulai } from "./aksi";

export function FormMulai({
  menit,
  menitPanjang,
  jabatanId,
}: {
  menit: number;
  menitPanjang: number;
  /** Diisi untuk simulasi SKB jabatan tersebut; kosong = simulasi SKD. */
  jabatanId?: string;
}) {
  const [s, aksi, sibuk] = useActionState<HasilMulai, FormData>(aksiMulai, {});
  return (
    <form action={aksi} className="flex flex-col gap-4">
      <input type="hidden" name="jenis" value={jabatanId ? "skb" : "skd"} />
      {jabatanId && <input type="hidden" name="jabatanId" value={jabatanId} />}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">Durasi</legend>
        <label className="border-garis has-checked:border-utama has-checked:bg-utama-lembut flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2">
          <input
            type="radio"
            name="durasi"
            value="standar"
            defaultChecked
            className="size-5 accent-[var(--utama)]"
          />
          {menit} menit (standar)
        </label>
        <label className="border-garis has-checked:border-utama has-checked:bg-utama-lembut flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2">
          <input
            type="radio"
            name="durasi"
            value="diperpanjang"
            className="size-5 accent-[var(--utama)]"
          />
          {menitPanjang} menit (diperpanjang, tanpa perlu alasan)
        </label>
      </fieldset>
      {s.galat && (
        <p role="alert" className="text-bahaya">
          {s.galat}
        </p>
      )}
      <button
        type="submit"
        disabled={sibuk}
        className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 self-start rounded-lg px-6 font-semibold disabled:opacity-60"
      >
        {sibuk ? "Menyiapkan soal…" : "Mulai simulasi"}
      </button>
    </form>
  );
}
