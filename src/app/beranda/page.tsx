import type { Metadata } from "next";
import Link from "next/link";
import { keluar } from "@/app/(auth)/aksi";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Beranda — Smartens" };

// Sementara: dasbor (streak, lencana, progres) dikerjakan di tugas berikutnya.
export default async function HalamanBeranda() {
  const p = await requireUser();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Halo, {p.name}</h1>
      <p>Anda masuk sebagai {p.role === "admin" ? "admin" : "peserta"}.</p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/ganti-sandi"
          className="inline-flex min-h-11 items-center rounded-lg border border-neutral-400 px-4 dark:border-neutral-600"
        >
          Ganti kata sandi
        </Link>
        <form action={keluar}>
          <button
            type="submit"
            className="min-h-11 rounded-lg border border-neutral-400 px-4 dark:border-neutral-600"
          >
            Keluar
          </button>
        </form>
      </div>
    </main>
  );
}
