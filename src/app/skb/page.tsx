import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { ambilSnapshotSeleksi } from "@/server/pengaturan";
import { daftarJabatanPeserta } from "@/server/skb";
import { requireUser } from "@/server/sesi";
import { TombolSasaran } from "./tombol-sasaran";

export const metadata: Metadata = { title: "SKB — Smartens" };

export default async function HalamanSkb() {
  const p = await requireUser();
  const db = getDb();
  const [{ daftar, sasaranId }, snap] = await Promise.all([
    daftarJabatanPeserta(db, p),
    ambilSnapshotSeleksi(db),
  ]);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Seleksi Kompetensi Bidang (SKB)</h1>
        <p className="text-teks-lembut">
          SKB menilai kesesuaian kompetensi bidang dengan jabatan yang dilamar:{" "}
          {snap.skb.durasiMenit} menit, jawaban benar bernilai {snap.skb.bobot.benar} (
          {snap.skb.acuan}). Pilih jabatan sasaran Anda, lalu berlatih per jabatan atau kerjakan
          simulasinya.
        </p>
        <p className="border-garis bg-permukaan rounded-xl border p-3 text-sm">
          Soal SKB resmi disusun instansi pembina jabatan. Soal di Smartens adalah latihan berbasis
          kompetensi jabatan, bukan prediksi soal ujian.
        </p>
      </div>

      {daftar.length === 0 ? (
        <p className="border-garis bg-permukaan text-teks-lembut rounded-xl border p-6">
          Belum ada jabatan yang tersedia. Admin sedang menyiapkan jabatan dan soalnya.
        </p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Daftar jabatan">
          {daftar.map((j) => {
            const sasaran = j.id === sasaranId;
            return (
              <li
                key={j.id}
                className={`flex flex-col gap-3 rounded-2xl border p-4 ${sasaran ? "border-utama bg-utama-lembut" : "border-garis bg-permukaan"}`}
              >
                <div className="flex flex-col gap-1">
                  {sasaran && (
                    <p className="text-utama text-sm font-semibold">Jabatan sasaran Anda</p>
                  )}
                  <h2 className="text-lg font-semibold">
                    <Link href={`/skb/${j.slug}`} className="underline-offset-2 hover:underline">
                      {j.nama}
                    </Link>
                  </h2>
                  <p className="text-teks-lembut text-sm">
                    {j.soalLatihan} soal latihan · {j.dijawab} sudah Anda jawab · simulasi{" "}
                    {j.jumlahSoal} soal
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/skb/${j.slug}`}
                    aria-label={`Buka ${j.nama}`}
                    className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-4 font-semibold"
                  >
                    Latihan &amp; simulasi
                  </Link>
                  <TombolSasaran jabatanId={j.id} nama={j.nama} sasaran={sasaran} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
