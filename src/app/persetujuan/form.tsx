"use client";

import { useActionState } from "react";
import { aksiSetuju, type HasilAkun } from "../akun/aksi";

export function FormSetuju({ ke }: { ke?: string }) {
  const [s, aksi, sibuk] = useActionState<HasilAkun, FormData>(aksiSetuju, {});
  return (
    <form action={aksi} className="flex flex-col gap-4">
      <input type="hidden" name="ke" value={ke ?? ""} />
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          name="setuju"
          value="ya"
          required
          aria-describedby={s.galat ? "galat-setuju" : undefined}
          className="mt-1 size-5 shrink-0 accent-[var(--utama)]"
        />
        <span>
          Saya telah membaca dan menyetujui Kebijakan Privasi versi terbaru, termasuk penyimpanan
          data di server Singapura.
        </span>
      </label>
      {s.galat && (
        <p id="galat-setuju" role="alert" className="text-bahaya">
          {s.galat}
        </p>
      )}
      <button
        type="submit"
        disabled={sibuk}
        className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 self-start rounded-lg px-5 font-semibold"
      >
        Setuju dan lanjutkan
      </button>
    </form>
  );
}
