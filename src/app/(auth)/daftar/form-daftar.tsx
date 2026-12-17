"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KartuAuth, Medan, PesanGalat, TombolUtama } from "@/components/form/medan";
import { SANDI_MIN } from "@/lib/auth/konstanta";
import { daftar, type StatusForm } from "../aksi";

export function FormDaftar({ kode }: { kode?: string }) {
  const [status, aksi, sibuk] = useActionState<StatusForm, FormData>(daftar, {});
  const g = status.galatField ?? {};
  return (
    <KartuAuth judul="Daftar akun">
      <form action={aksi} className="flex flex-col gap-4" noValidate>
        <PesanGalat pesan={status.galat} />
        <Medan
          label="Kode undangan"
          name="kode"
          autoComplete="off"
          autoCapitalize="characters"
          required
          defaultValue={status.nilai?.kode ?? kode}
          bantuan="Didapat dari admin, mis. SMT-AB12-CD34."
          galat={g.kode}
        />
        <Medan
          label="Nama panggilan"
          name="nama"
          autoComplete="nickname"
          required
          maxLength={50}
          defaultValue={status.nilai?.nama}
          galat={g.nama}
        />
        <Medan
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={status.nilai?.email}
          galat={g.email}
        />
        <Medan
          label="Kata sandi"
          name="sandi"
          type="password"
          autoComplete="new-password"
          required
          minLength={SANDI_MIN}
          bantuan={`Minimal ${SANDI_MIN} karakter. Frasa panjang lebih aman dan mudah diingat.`}
          galat={g.sandi}
        />
        <Medan
          label="Ulangi kata sandi"
          name="ulangi"
          type="password"
          autoComplete="new-password"
          required
          galat={g.ulangi}
        />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start gap-3">
            <input
              id="f-setuju"
              name="setuju"
              type="checkbox"
              required
              aria-invalid={g.setuju ? true : undefined}
              aria-describedby={g.setuju ? "f-setuju-galat" : undefined}
              className="mt-1 size-5 shrink-0 accent-blue-700"
            />
            <label htmlFor="f-setuju" className="text-sm">
              Saya menyetujui{" "}
              <Link
                href="/privasi"
                className="font-medium text-blue-700 underline dark:text-blue-400"
              >
                Kebijakan Privasi
              </Link>
              : Smartens hanya menyimpan nama panggilan, email, dan riwayat latihan saya, dan saya
              dapat mengunduh atau menghapus data saya kapan saja.
            </label>
          </div>
          {g.setuju && (
            <p id="f-setuju-galat" className="text-sm text-red-700 dark:text-red-400">
              {g.setuju}
            </p>
          )}
        </div>
        <TombolUtama sibuk={sibuk}>Daftar</TombolUtama>
      </form>
      <p className="text-sm">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-medium text-blue-700 underline dark:text-blue-400">
          Masuk
        </Link>
      </p>
    </KartuAuth>
  );
}
