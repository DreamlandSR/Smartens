"use client";

import { useActionState } from "react";
import { ZONA_WAKTU } from "@/lib/auth/konstanta";
import { aksiHapusAkun, aksiProfil, type HasilAkun } from "./aksi";

const kelasIsian = "border-teks-lembut/60 bg-permukaan min-h-11 w-full rounded-lg border px-3 py-2";

function Galat({ id, pesan }: { id: string; pesan?: string }) {
  return pesan ? (
    <p id={id} className="text-bahaya text-sm">
      {pesan}
    </p>
  ) : null;
}

export function FormProfil({ nama, zona }: { nama: string; zona: string }) {
  const [s, aksi, sibuk] = useActionState<HasilAkun, FormData>(aksiProfil, {});
  const g = s.galatField ?? {};
  return (
    <form action={aksi} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="p-nama" className="font-medium">
          Nama panggilan
        </label>
        <input
          id="p-nama"
          name="nama"
          defaultValue={nama}
          required
          minLength={2}
          maxLength={50}
          autoComplete="nickname"
          aria-invalid={g.nama ? true : undefined}
          aria-describedby={g.nama ? "g-nama" : undefined}
          className={kelasIsian}
        />
        <Galat id="g-nama" pesan={g.nama} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="p-zona" className="font-medium">
          Zona waktu
        </label>
        <select id="p-zona" name="zona" defaultValue={zona} className={kelasIsian}>
          {ZONA_WAKTU.map((z) => (
            <option key={z.nilai} value={z.nilai}>
              {z.label}
            </option>
          ))}
        </select>
        <p className="text-teks-lembut text-sm">Dipakai untuk menghitung hari aktif dan streak.</p>
      </div>
      <div aria-live="polite">{s.sukses && <p className="text-sm">✓ {s.sukses}</p>}</div>
      <button
        type="submit"
        disabled={sibuk}
        className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 self-start rounded-lg px-5 font-semibold"
      >
        Simpan profil
      </button>
    </form>
  );
}

export function FormHapusAkun() {
  const [s, aksi, sibuk] = useActionState<HasilAkun, FormData>(aksiHapusAkun, {});
  const g = s.galatField ?? {};
  return (
    <form action={aksi} className="flex flex-col gap-4">
      {s.galat && (
        <p role="alert" className="text-bahaya">
          {s.galat}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="h-konfirmasi" className="font-medium">
          Ketik <strong>HAPUS</strong> untuk mengonfirmasi
        </label>
        <input
          id="h-konfirmasi"
          name="konfirmasi"
          required
          autoComplete="off"
          spellCheck={false}
          aria-invalid={g.konfirmasi ? true : undefined}
          aria-describedby={g.konfirmasi ? "g-konfirmasi" : undefined}
          className={kelasIsian}
        />
        <Galat id="g-konfirmasi" pesan={g.konfirmasi} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="h-sandi" className="font-medium">
          Kata sandi
        </label>
        <input
          id="h-sandi"
          name="sandi"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={g.sandi ? true : undefined}
          aria-describedby={g.sandi ? "g-sandi" : undefined}
          className={kelasIsian}
        />
        <Galat id="g-sandi" pesan={g.sandi} />
      </div>
      <button
        type="submit"
        disabled={sibuk}
        className="border-bahaya text-bahaya hover:bg-bahaya-lembut min-h-11 self-start rounded-lg border-2 px-5 font-semibold"
      >
        Hapus akun saya secara permanen
      </button>
    </form>
  );
}
