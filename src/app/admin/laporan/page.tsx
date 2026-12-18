import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { LABEL_STATUS } from "@/lib/tampilan/label-soal";
import { requireAdmin } from "@/server/sesi";
import { daftarLaporan } from "@/server/tinjau";
import { aksiSelesaiLaporan } from "../aksi";

export const metadata: Metadata = { title: "Laporan soal — Admin Smartens" };

export default async function HalamanLaporan({ searchParams }: PageProps<"/admin/laporan">) {
  const admin = await requireAdmin();
  const selesai = (await searchParams).tampil === "selesai";
  const daftar = await daftarLaporan(getDb(), admin, !selesai);
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Laporan soal dari peserta</h1>
      <nav aria-label="Jenis laporan" className="flex gap-2">
        {[
          { href: "/admin/laporan", label: "Terbuka", aktif: !selesai },
          { href: "/admin/laporan?tampil=selesai", label: "Selesai", aktif: selesai },
        ].map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.aktif ? "page" : undefined}
            className="border-garis aria-[current=page]:bg-utama-lembut inline-flex min-h-11 items-center rounded-lg border px-4 font-medium"
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {daftar.length === 0 ? (
        <p className="text-teks-lembut">Tidak ada laporan {selesai ? "selesai" : "terbuka"}.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {daftar.map((l) => (
            <li
              key={l.id}
              className="border-garis bg-permukaan flex flex-col gap-2 rounded-2xl border p-4"
            >
              <p className="text-teks-lembut line-clamp-2">{l.pertanyaan}</p>
              <p>
                <strong>Laporan:</strong> {l.alasan}
              </p>
              <p className="text-teks-lembut text-sm">
                {formatWaktu(l.dibuatPada)} · status soal {LABEL_STATUS[l.status]}
                {l.selesaiPada && ` · selesai ${formatWaktu(l.selesaiPada)}`}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/admin/tinjau?status=${l.status}&id=${encodeURIComponent(l.soalId)}`}
                  className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-4 font-medium"
                >
                  Buka soal
                </Link>
                {!l.selesaiPada && (
                  <form action={aksiSelesaiLaporan}>
                    <input type="hidden" name="id" value={l.id} />
                    <button
                      type="submit"
                      className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-4 font-semibold"
                    >
                      Tandai selesai
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
