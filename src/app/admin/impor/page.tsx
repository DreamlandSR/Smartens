import type { Metadata } from "next";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { requireAdmin } from "@/server/sesi";
import { riwayatImpor } from "@/server/tinjau";

export const metadata: Metadata = { title: "Riwayat impor — Admin Smartens" };

export default async function HalamanImpor() {
  const admin = await requireAdmin();
  const daftar = await riwayatImpor(getDb(), admin);
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Riwayat impor konten</h1>
      <p className="text-teks-lembut">
        Impor dijalankan dari komputer admin dengan <code>pnpm content:import</code>.
      </p>
      {daftar.length === 0 ? (
        <p className="text-teks-lembut">Belum pernah ada impor.</p>
      ) : (
        <div className="prosa">
          <TabelGulir label="Riwayat impor">
            <table>
              <thead>
                <tr>
                  <th scope="col">Waktu</th>
                  <th scope="col">Baru</th>
                  <th scope="col">Diperbarui</th>
                  <th scope="col">Kembali ditinjau</th>
                  <th scope="col">Gagal validasi</th>
                  <th scope="col">Catatan</th>
                </tr>
              </thead>
              <tbody>
                {daftar.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{formatWaktu(r.mulai)}</th>
                    <td>{r.baru}</td>
                    <td>{r.diperbarui}</td>
                    <td>{r.kembaliDitinjau}</td>
                    <td>{r.ditolak}</td>
                    <td>
                      {r.log.length ? (
                        <details>
                          <summary className="cursor-pointer">{r.log.length} catatan</summary>
                          <ul>
                            {r.log.map((l, i) => (
                              <li key={i}>{l}</li>
                            ))}
                          </ul>
                        </details>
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
      )}
    </main>
  );
}
