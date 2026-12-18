"use client";

import { useActionState } from "react";
import { Medan, PesanGalat, TombolUtama } from "@/components/form/medan";
import { TombolSalin } from "@/components/tombol-salin";
import { aksiBuatUndangan, type HasilAksi } from "../aksi";

export function FormUndangan({ baseUrl }: { baseUrl: string }) {
  const [s, aksi, sibuk] = useActionState<HasilAksi, FormData>(aksiBuatUndangan, {});
  const tautan = s.kode ? `${baseUrl}/daftar?kode=${s.kode}` : "";
  return (
    <section
      aria-labelledby="judul-buat"
      className="border-garis bg-permukaan rounded-2xl border p-5"
    >
      <h2 id="judul-buat" className="text-lg font-bold">
        Buat kode undangan
      </h2>
      <form action={aksi} className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <PesanGalat pesan={s.galat} />
        </div>
        <Medan
          label="Kuota (orang)"
          name="maxUses"
          type="number"
          min={1}
          max={50}
          defaultValue={1}
          required
        />
        <Medan
          label="Berlaku (hari)"
          name="berlakuHari"
          type="number"
          min={1}
          max={90}
          defaultValue={14}
          required
        />
        <Medan label="Catatan (opsional)" name="note" maxLength={200} bantuan="Mis. teman kantor" />
        <div className="sm:col-span-3">
          <TombolUtama sibuk={sibuk}>Buat kode</TombolUtama>
        </div>
      </form>
      <div aria-live="polite">
        {s.kode && (
          <div className="border-utama bg-utama-lembut mt-4 flex flex-col gap-3 rounded-xl border p-4">
            <p>
              Kode baru: <strong className="font-mono text-lg">{s.kode}</strong>
            </p>
            <p className="text-sm break-all">{tautan}</p>
            <div className="flex flex-wrap gap-2">
              <TombolSalin teks={s.kode} label="Salin kode" />
              <TombolSalin teks={tautan} label="Salin tautan daftar" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
