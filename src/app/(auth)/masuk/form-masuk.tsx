"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KartuAuth, Medan, PesanGalat, TombolUtama } from "@/components/form/medan";
import { masuk, type StatusForm } from "../aksi";

export function FormMasuk({ ke }: { ke?: string }) {
  const [status, aksi, sibuk] = useActionState<StatusForm, FormData>(masuk, {});
  return (
    <KartuAuth judul="Masuk ke Smartens">
      <form action={aksi} className="flex flex-col gap-4" noValidate>
        <PesanGalat pesan={status.galat} />
        {ke && <input type="hidden" name="ke" value={ke} />}
        <Medan
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={status.nilai?.email}
          galat={status.galatField?.email}
        />
        <Medan
          label="Kata sandi"
          name="sandi"
          type="password"
          autoComplete="current-password"
          required
          galat={status.galatField?.sandi}
        />
        <TombolUtama sibuk={sibuk}>Masuk</TombolUtama>
      </form>
      <p className="text-sm">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-medium text-blue-700 underline dark:text-blue-400">
          Daftar dengan kode undangan
        </Link>
        . Lupa kata sandi? Hubungi admin untuk sandi sementara.
      </p>
    </KartuAuth>
  );
}
