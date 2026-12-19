import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/sesi";

export const metadata: Metadata = { title: "Beranda — Smartens" };

// Sementara: dasbor (streak, lencana, progres) dikerjakan di tugas berikutnya.
export default async function HalamanBeranda() {
  const p = await requireUser();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Halo, {p.name}</h1>
        <p className="text-teks-lembut">
          Anda masuk sebagai {p.role === "admin" ? "admin" : "peserta"}. Dasbor latihan segera
          hadir.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/latihan"
          className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-4 font-semibold"
        >
          Mulai latihan
        </Link>
        <Link
          href="/belajar"
          className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-4 font-medium"
        >
          Baca materi
        </Link>
        <Link
          href="/ganti-sandi"
          className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-4 font-medium"
        >
          Ganti kata sandi
        </Link>
      </div>
    </main>
  );
}
