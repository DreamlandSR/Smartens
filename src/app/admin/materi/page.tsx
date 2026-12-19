import type { Metadata } from "next";
import Link from "next/link";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { daftarMateriAdmin } from "@/server/belajar";
import { requireAdmin } from "@/server/sesi";
import { aksiSetujuiMateri } from "../aksi";

export const metadata: Metadata = { title: "Materi — Admin Smartens" };

export default async function HalamanMateriAdmin() {
  const admin = await requireAdmin();
  const daftar = await daftarMateriAdmin(getDb(), admin);
  const draf = daftar.filter((m) => m.status === "draf").length;
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Materi belajar</h1>
      <p className="text-teks-lembut">
        Materi dibuat dengan <code>/buat-materi</code> lalu diimpor dengan{" "}
        <code>pnpm content:import</code>. Materi yang isinya berubah saat impor kembali menjadi
        draf. Baca materinya dulu, lalu setujui (kartu hafalan topik itu ikut disetujui).
      </p>
      {daftar.length === 0 ? (
        <p className="text-teks-lembut">Belum ada materi yang diimpor.</p>
      ) : (
        <>
          <p>
            {daftar.length} materi · <strong>{draf}</strong> menunggu tinjauan
          </p>
          <div className="prosa">
            <TabelGulir label="Daftar materi">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Topik</th>
                    <th scope="col">Status</th>
                    <th scope="col">Kartu</th>
                    <th scope="col">Diperbarui</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {daftar.map((m) => (
                    <tr key={m.id}>
                      <th scope="row">
                        <Link href={`/belajar/${m.subtes}/${m.slug}`}>
                          {m.subtes} · {m.topik}
                        </Link>
                      </th>
                      <td>{m.status === "draf" ? "Draf" : "Disetujui"}</td>
                      <td>
                        {m.jumlahKartu}
                        {m.kartuDraf > 0 && ` (${m.kartuDraf} draf)`}
                      </td>
                      <td>{formatWaktu(m.diperbarui)}</td>
                      <td>
                        {m.status === "draf" || m.kartuDraf > 0 ? (
                          <form action={aksiSetujuiMateri}>
                            <input type="hidden" name="id" value={m.id} />
                            <button
                              type="submit"
                              aria-label={`Setujui materi ${m.subtes} ${m.topik}`}
                              className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-3 font-semibold"
                            >
                              Setujui
                            </button>
                          </form>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TabelGulir>
          </div>
        </>
      )}
    </main>
  );
}
