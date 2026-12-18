import type { Metadata } from "next";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { formatTanggal } from "@/lib/tampilan/format-waktu";
import { daftarUndangan, type StatusUndangan } from "@/server/admin-pengguna";
import { requireAdmin } from "@/server/sesi";
import { aksiNonaktifkanUndangan } from "../aksi";
import { FormUndangan } from "./form-undangan";

export const metadata: Metadata = { title: "Undangan — Admin Smartens" };

const LABEL: Record<StatusUndangan, string> = {
  aktif: "Aktif",
  nonaktif: "Nonaktif",
  kedaluwarsa: "Kedaluwarsa",
  habis: "Kuota habis",
};

export default async function HalamanUndangan() {
  const admin = await requireAdmin();
  const daftar = await daftarUndangan(getDb(), admin);
  const baseUrl = process.env.BETTER_AUTH_URL ?? "";
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Undangan</h1>
      <FormUndangan baseUrl={baseUrl} />
      <section aria-labelledby="judul-daftar">
        <h2 id="judul-daftar" className="text-lg font-bold">
          Daftar kode ({daftar.length})
        </h2>
        {daftar.length === 0 ? (
          <p className="text-teks-lembut mt-2">Belum ada kode undangan.</p>
        ) : (
          <div className="prosa">
            <TabelGulir label="Daftar kode undangan">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Kode</th>
                    <th scope="col">Status</th>
                    <th scope="col">Pemakaian</th>
                    <th scope="col">Berlaku sampai</th>
                    <th scope="col">Catatan</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {daftar.map((u) => (
                    <tr key={u.id}>
                      <th scope="row" className="font-mono">
                        {u.code}
                      </th>
                      <td>{LABEL[u.status]}</td>
                      <td>
                        {u.usedCount} / {u.maxUses}
                      </td>
                      <td>{formatTanggal(u.expiresAt)}</td>
                      <td>{u.note ?? "—"}</td>
                      <td>
                        {u.status === "aktif" ? (
                          <form action={aksiNonaktifkanUndangan}>
                            <input type="hidden" name="id" value={u.id} />
                            <button
                              type="submit"
                              aria-label={`Nonaktifkan kode ${u.code}`}
                              className="border-garis hover:bg-permukaan-2 min-h-11 rounded-lg border px-3 text-sm font-medium"
                            >
                              Nonaktifkan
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
        )}
      </section>
    </main>
  );
}
