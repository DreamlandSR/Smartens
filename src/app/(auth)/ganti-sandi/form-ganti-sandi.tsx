"use client";

import { useActionState } from "react";
import { KartuAuth, Medan, PesanGalat, TombolUtama } from "@/components/form/medan";
import { SANDI_MIN } from "@/lib/auth/konstanta";
import { gantiSandi, type StatusForm } from "../aksi";

export function FormGantiSandi({ wajib }: { wajib: boolean }) {
  const [status, aksi, sibuk] = useActionState<StatusForm, FormData>(gantiSandi, {});
  const g = status.galatField ?? {};
  return (
    <KartuAuth judul="Ganti kata sandi">
      {wajib && (
        <p className="rounded-lg border border-amber-600 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100">
          Anda masuk dengan kata sandi sementara dari admin. Buat kata sandi baru untuk melanjutkan.
        </p>
      )}
      <form action={aksi} className="flex flex-col gap-4" noValidate>
        <PesanGalat pesan={status.galat} />
        <Medan
          label={wajib ? "Kata sandi sementara" : "Kata sandi saat ini"}
          name="sandiLama"
          type="password"
          autoComplete="current-password"
          required
          galat={g.sandiLama}
        />
        <Medan
          label="Kata sandi baru"
          name="sandiBaru"
          type="password"
          autoComplete="new-password"
          required
          minLength={SANDI_MIN}
          bantuan={`Minimal ${SANDI_MIN} karakter. Sesi di perangkat lain akan dikeluarkan.`}
          galat={g.sandiBaru}
        />
        <Medan
          label="Ulangi kata sandi baru"
          name="ulangi"
          type="password"
          autoComplete="new-password"
          required
          galat={g.ulangi}
        />
        <TombolUtama sibuk={sibuk}>Simpan kata sandi</TombolUtama>
      </form>
    </KartuAuth>
  );
}
