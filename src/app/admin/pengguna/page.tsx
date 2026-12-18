import type { Metadata } from "next";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { formatTanggal } from "@/lib/tampilan/format-waktu";
import { daftarPengguna } from "@/server/admin-pengguna";
import { requireAdmin } from "@/server/sesi";
import { AksiPengguna } from "./aksi-baris";

export const metadata: Metadata = { title: "Pengguna — Admin Smartens" };

export default async function HalamanPengguna() {
  const admin = await requireAdmin();
  const daftar = await daftarPengguna(getDb(), admin);
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Pengguna ({daftar.length})</h1>
      <p className="text-teks-lembut">
        Admin hanya melihat data akun, bukan jawaban atau riwayat latihan per orang.
      </p>
      <div className="prosa">
        <TabelGulir label="Daftar pengguna">
          <table>
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Email</th>
                <th scope="col">Peran</th>
                <th scope="col">Status</th>
                <th scope="col">Terdaftar</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((p) => (
                <tr key={p.id}>
                  <th scope="row">{p.name}</th>
                  <td className="break-all">{p.email}</td>
                  <td>{p.role === "admin" ? "Admin" : "Peserta"}</td>
                  <td>
                    {p.banned ? "Nonaktif" : "Aktif"}
                    {p.mustChangePassword && (
                      <span className="text-teks-lembut block text-sm">wajib ganti sandi</span>
                    )}
                  </td>
                  <td>{formatTanggal(p.createdAt)}</td>
                  <td>
                    {p.role === "admin" ? (
                      "—"
                    ) : (
                      <AksiPengguna userId={p.id} nama={p.name} nonaktif={p.banned === true} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabelGulir>
      </div>
    </main>
  );
}
