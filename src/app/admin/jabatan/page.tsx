import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { daftarJabatanAdmin } from "@/server/jabatan";
import { requireAdmin } from "@/server/sesi";
import { aksiSetujuiJabatan } from "../aksi";

export const metadata: Metadata = { title: "Jabatan SKB — Admin Smartens" };

export default async function HalamanJabatanAdmin() {
  const admin = await requireAdmin();
  const daftar = await daftarJabatanAdmin(getDb(), admin);
  const draf = daftar.filter((j) => j.status === "draf").length;

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Jabatan SKB</h1>
      <p className="text-teks-lembut">
        Jabatan ditambahkan lewat <code>content/skb/&lt;jabatan&gt;/jabatan.json</code> (uraian
        tugas, kompetensi, dan sumber publik), lalu soalnya dibuat dengan{" "}
        <code>/buat-soal-skb</code> dan diimpor dengan <code>pnpm content:import</code>. Soal SKB di
        Smartens adalah latihan berbasis kompetensi jabatan, bukan prediksi soal resmi.
      </p>
      {daftar.length === 0 ? (
        <p className="text-teks-lembut">Belum ada jabatan yang diimpor.</p>
      ) : (
        <>
          <p>
            {daftar.length} jabatan · <strong>{draf}</strong> menunggu persetujuan
          </p>
          <ul className="flex flex-col gap-3">
            {daftar.map((j) => {
              const tinjau = `/admin/tinjau?status=perlu_ditinjau&subtes=SKB&jabatan=${j.id}`;
              return (
                <li
                  key={j.id}
                  className="border-garis bg-permukaan flex flex-col gap-3 rounded-xl border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <h2 className="text-lg font-semibold">{j.nama}</h2>
                      <p className="text-teks-lembut text-sm">
                        <code>{j.slug}</code> · {j.jumlahSoal} soal · {j.durasiMenit} menit ·{" "}
                        <strong>{j.status === "draf" ? "Draf" : "Disetujui"}</strong>
                      </p>
                    </div>
                    {j.status === "draf" && (
                      <form action={aksiSetujuiJabatan}>
                        <input type="hidden" name="id" value={j.id} />
                        <button
                          type="submit"
                          aria-label={`Setujui jabatan ${j.nama}`}
                          className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-3 font-semibold"
                        >
                          Setujui
                        </button>
                      </form>
                    )}
                  </div>
                  <p className="text-sm">
                    Soal: <strong>{j.terverifikasi}</strong> terverifikasi dari {j.jumlahSoal} yang
                    dibutuhkan satu simulasi ·{" "}
                    {j.perluDitinjau > 0 ? (
                      <Link href={tinjau} className="underline">
                        {j.perluDitinjau} perlu ditinjau
                      </Link>
                    ) : (
                      "0 perlu ditinjau"
                    )}
                  </p>
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium">
                      Uraian tugas dan {j.kompetensi.length} kompetensi
                    </summary>
                    <div className="mt-2 flex flex-col gap-2">
                      <p>{j.uraian}</p>
                      <ul className="list-disc pl-5">
                        {j.kompetensi.map((k) => (
                          <li key={k}>{k}</li>
                        ))}
                      </ul>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}
