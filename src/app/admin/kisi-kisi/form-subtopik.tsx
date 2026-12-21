"use client";

import { startTransition, useActionState } from "react";
import { aksiUbahSubtopik, type HasilAksi } from "../aksi";

/** Ubah nama satu subtopik turunan; galat tampil di bawah isian tanpa mengosongkannya. */
export function FormUbahSubtopik({ id, nama, slug }: { id: string; nama: string; slug: string }) {
  const [s, aksi, sibuk] = useActionState<HasilAksi, FormData>(aksiUbahSubtopik, {});
  const idInput = `nama-${id}`;
  const idPesan = `pesan-${id}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => aksi(fd));
      }}
      className="flex flex-col gap-1"
    >
      <input type="hidden" name="id" value={id} />
      <label htmlFor={idInput} className="sr-only">
        Nama subtopik {slug}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={idInput}
          name="nama"
          defaultValue={nama}
          aria-invalid={s.galat ? true : undefined}
          aria-describedby={s.galat || s.sukses ? idPesan : undefined}
          className="border-teks-lembut/60 bg-permukaan aria-[invalid=true]:border-bahaya min-h-11 min-w-0 flex-1 rounded-lg border px-3"
        />
        <button
          type="submit"
          disabled={sibuk}
          aria-label={`Simpan nama subtopik ${slug}`}
          className="border-garis hover:bg-permukaan-2 min-h-11 rounded-lg border px-3 font-medium disabled:opacity-70"
        >
          Simpan
        </button>
      </div>
      <p id={idPesan} aria-live="polite" className={s.galat ? "text-bahaya text-sm" : "text-sm"}>
        {s.galat ?? s.sukses ?? ""}
      </p>
    </form>
  );
}
