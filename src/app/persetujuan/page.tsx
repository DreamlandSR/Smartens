import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VERSI_PERSETUJUAN } from "@/lib/auth/konstanta";
import { requireUser } from "@/server/sesi";
import { FormSetuju } from "./form";

export const metadata: Metadata = { title: "Persetujuan privasi — Smartens" };

export default async function HalamanPersetujuan({ searchParams }: PageProps<"/persetujuan">) {
  const p = await requireUser({ bolehBelumSetuju: true });
  if (!p.perluPersetujuan) redirect("/beranda");
  const ke = (await searchParams).ke;
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-5 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Kebijakan privasi diperbarui</h1>
      <p>
        Kami memperbarui{" "}
        <Link href="/privasi" className="text-utama underline underline-offset-2">
          Kebijakan Privasi
        </Link>{" "}
        (versi {VERSI_PERSETUJUAN}). Sesuai UU Pelindungan Data Pribadi, Anda perlu menyetujui versi
        terbaru sebelum melanjutkan. Bacalah dulu perubahannya.
      </p>
      <FormSetuju ke={typeof ke === "string" ? ke : undefined} />
      <div className="border-garis border-t pt-4 text-sm">
        <p>
          Tidak setuju? Anda tetap bisa{" "}
          <Link href="/akun" className="text-utama underline underline-offset-2">
            mengunduh atau menghapus data Anda
          </Link>{" "}
          di halaman Akun.
        </p>
      </div>
    </main>
  );
}
