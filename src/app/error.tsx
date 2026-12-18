"use client";

import Link from "next/link";

/** Galat tak terduga di halaman. Detail galat tidak ditampilkan (hanya kode rujukan log). */
export default function Galat({ error, retry }: { error: unknown; retry: () => void }) {
  const kode =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Terjadi kesalahan</h1>
      <p>
        Maaf, halaman ini gagal dimuat. Jawaban simulasi Anda tetap aman. Coba lagi, atau kembali ke
        beranda.
      </p>
      {kode && <p className="text-teks-lembut text-sm">Kode rujukan: {kode}</p>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-5 font-semibold"
        >
          Coba lagi
        </button>
        <Link
          href="/beranda"
          className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-5 font-medium"
        >
          Ke beranda
        </Link>
      </div>
    </main>
  );
}
