"use client";

import { useActionState } from "react";
import { aksiLaporkan, type HasilLapor } from "../../aksi";

export function FormLapor({ soalId }: { soalId: string }) {
  const [s, aksi, sibuk] = useActionState<HasilLapor, FormData>(aksiLaporkan, {});
  return (
    <details className="border-garis rounded-xl border px-3 py-1">
      <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">
        Laporkan soal
      </summary>
      {s.sukses ? (
        <p role="status" className="pb-3 text-sm">
          {s.sukses}
        </p>
      ) : (
        <form action={aksi} className="flex flex-col gap-2 pb-3">
          <input type="hidden" name="soalId" value={soalId} />
          <label htmlFor={`lapor-${soalId}`} className="text-sm">
            Apa yang salah? (mis. kunci keliru, opsi ganda, kalimat membingungkan)
          </label>
          <textarea
            id={`lapor-${soalId}`}
            name="alasan"
            rows={3}
            required
            minLength={5}
            maxLength={500}
            aria-invalid={s.galat ? true : undefined}
            aria-describedby={s.galat ? `lapor-${soalId}-galat` : undefined}
            className="border-teks-lembut/60 bg-permukaan rounded-lg border px-3 py-2"
          />
          {s.galat && (
            <p id={`lapor-${soalId}-galat`} role="alert" className="text-bahaya text-sm">
              {s.galat}
            </p>
          )}
          <button
            type="submit"
            disabled={sibuk}
            className="border-garis hover:bg-permukaan-2 min-h-11 self-start rounded-lg border px-4 font-medium"
          >
            Kirim laporan
          </button>
          <p className="text-teks-lembut text-xs">
            Laporan hanya berisi soal dan teks di atas. Jangan menulis data pribadi.
          </p>
        </form>
      )}
    </details>
  );
}
