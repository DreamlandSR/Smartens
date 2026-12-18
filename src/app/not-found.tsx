import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Halaman tidak ditemukan — Smartens" };

export default function TidakDitemukan() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start gap-4 px-4 py-16">
      <p className="text-teks-lembut font-semibold">404</p>
      <h1 className="text-2xl font-bold tracking-tight">Halaman tidak ditemukan</h1>
      <p>Alamat yang Anda buka tidak ada, sudah dipindahkan, atau bukan milik akun Anda.</p>
      <Link
        href="/"
        className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-5 font-semibold"
      >
        Kembali ke halaman depan
      </Link>
    </main>
  );
}
