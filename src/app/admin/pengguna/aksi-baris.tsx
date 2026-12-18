"use client";

import { useActionState } from "react";
import { TombolSalin } from "@/components/tombol-salin";
import { aksiSandiSementara, aksiSetelAktif, type HasilAksi } from "../aksi";

const kelasTombol =
  "min-h-11 rounded-lg border border-garis px-3 text-sm font-medium hover:bg-permukaan-2";

export function AksiPengguna({
  userId,
  nama,
  nonaktif,
}: {
  userId: string;
  nama: string;
  nonaktif: boolean;
}) {
  const [s, aksi, sibuk] = useActionState<HasilAksi, FormData>(aksiSandiSementara, {});
  return (
    <div className="flex flex-col gap-2">
      <details>
        <summary className={`${kelasTombol} inline-flex cursor-pointer items-center`}>
          Sandi sementara…
        </summary>
        <form action={aksi} className="mt-2 flex flex-col gap-2">
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="nama" value={nama} />
          <p className="text-sm">
            Sandi lama {nama} tidak berlaku lagi dan semua sesinya dikeluarkan.
          </p>
          <button type="submit" disabled={sibuk} className={kelasTombol}>
            {sibuk ? "Memproses…" : `Ya, buat sandi sementara untuk ${nama}`}
          </button>
        </form>
      </details>
      <div aria-live="polite">
        {s.galat && <p className="text-bahaya text-sm">{s.galat}</p>}
        {s.sandi && (
          <div className="border-aksen bg-aksen-lembut flex flex-col gap-2 rounded-lg border p-3 text-sm">
            <p>
              Sandi sementara {s.untuk}: <strong className="font-mono text-base">{s.sandi}</strong>
            </p>
            <p>
              Hanya tampil sekali. Kirim lewat jalur pribadi; peserta wajib menggantinya saat masuk.
            </p>
            <TombolSalin teks={s.sandi} label="Salin sandi" />
          </div>
        )}
      </div>
      <form action={aksiSetelAktif}>
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="aktif" value={nonaktif ? "ya" : "tidak"} />
        <button
          type="submit"
          className={kelasTombol}
          aria-label={`${nonaktif ? "Aktifkan" : "Nonaktifkan"} ${nama}`}
        >
          {nonaktif ? "Aktifkan" : "Nonaktifkan"}
        </button>
      </form>
    </div>
  );
}
