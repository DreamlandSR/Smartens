import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { ringkasanAdmin } from "@/server/admin-pengguna";
import { requireAdmin } from "@/server/sesi";

export const metadata: Metadata = { title: "Admin — Smartens" };

export default async function HalamanAdmin() {
  const admin = await requireAdmin();
  const r = await ringkasanAdmin(getDb(), admin);
  const kartu = [
    {
      label: "Pengguna",
      nilai: r.pengguna,
      catatan: `${r.penggunaAktif} aktif`,
      href: "/admin/pengguna",
    },
    {
      label: "Undangan aktif",
      nilai: r.undanganAktif,
      catatan: "bisa dipakai mendaftar",
      href: "/admin/undangan",
    },
  ];
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Ringkasan admin</h1>
      <ul className="grid gap-4 sm:grid-cols-2">
        {kartu.map((k) => (
          <li key={k.label}>
            <Link
              href={k.href}
              className="border-garis bg-permukaan hover:bg-permukaan-2 flex flex-col rounded-2xl border p-5"
            >
              <span className="text-teks-lembut">{k.label}</span>
              <span className="text-3xl font-bold">{k.nilai}</span>
              <span className="text-teks-lembut text-sm">{k.catatan}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-teks-lembut text-sm">
        Antrean tinjauan soal, laporan, dan riwayat impor ditambahkan pada tugas berikutnya.
      </p>
    </main>
  );
}
