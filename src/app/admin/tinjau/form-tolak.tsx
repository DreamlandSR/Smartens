"use client";

import { useActionState } from "react";
import { aksiTolak, type HasilAksi } from "../aksi";

export function FormTolak({ id, berikutnya, qs }: { id: string; berikutnya?: string; qs: string }) {
  const [s, aksi, sibuk] = useActionState<HasilAksi, FormData>(aksiTolak, {});
  return (
    <form action={aksi} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="berikutnya" value={berikutnya ?? ""} />
      <input type="hidden" name="qs" value={qs} />
      <label htmlFor="alasan-tolak" className="text-sm font-medium">
        Alasan tolak <kbd className="border-garis rounded border px-1 text-xs">T</kbd>
      </label>
      <textarea
        id="alasan-tolak"
        name="alasan"
        rows={2}
        required
        minLength={5}
        maxLength={500}
        aria-invalid={s.galat ? true : undefined}
        aria-describedby={s.galat ? "alasan-tolak-galat" : undefined}
        className="border-teks-lembut/60 bg-permukaan rounded-lg border px-3 py-2"
      />
      {s.galat && (
        <p id="alasan-tolak-galat" className="text-bahaya text-sm">
          {s.galat}
        </p>
      )}
      <button
        type="submit"
        disabled={sibuk}
        className="border-bahaya text-bahaya hover:bg-bahaya-lembut min-h-11 rounded-lg border px-4 font-semibold"
      >
        Tolak
      </button>
    </form>
  );
}
