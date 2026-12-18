import type { Metadata } from "next";
import Link from "next/link";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { ringkasanAdmin } from "@/server/admin-pengguna";
import { requireAdmin } from "@/server/sesi";
import {
  antreanTinjau,
  daftarLaporan,
  filterTinjau,
  petaCakupan,
  type SelCakupan,
} from "@/server/tinjau";

export const metadata: Metadata = { title: "Admin — Smartens" };

const KESULITAN = ["mudah", "sedang", "sulit"] as const;

function Sel({ s }: { s: SelCakupan }) {
  const total = s.perlu_ditinjau + s.terverifikasi + s.ditolak;
  if (total === 0) return <span className="text-teks-lembut">—</span>;
  return (
    <span>
      <strong>{s.terverifikasi}</strong>
      <span className="sr-only"> terverifikasi</span>
      {s.perlu_ditinjau > 0 && (
        <span className="text-aksen">
          {" "}
          +{s.perlu_ditinjau}
          <span className="sr-only"> perlu ditinjau</span>
        </span>
      )}
      {s.ditolak > 0 && (
        <span className="text-teks-lembut">
          {" "}
          ({s.ditolak}
          <span className="sr-only"> ditolak</span>)
        </span>
      )}
    </span>
  );
}

export default async function HalamanAdmin() {
  const admin = await requireAdmin();
  const db = getDb();
  const [r, antrean, laporan, peta] = await Promise.all([
    ringkasanAdmin(db, admin),
    antreanTinjau(db, admin, filterTinjau.parse({})),
    daftarLaporan(db, admin),
    petaCakupan(db, admin),
  ]);
  const kartu = [
    {
      label: "Perlu ditinjau",
      nilai: antrean.length,
      catatan: `${antrean.filter((a) => a.bendera.length).length} berbendera`,
      href: "/admin/tinjau",
    },
    {
      label: "Laporan terbuka",
      nilai: laporan.length,
      catatan: "dari peserta",
      href: "/admin/laporan",
    },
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
  const totalTerverifikasi = peta.reduce(
    (n, t) => n + KESULITAN.reduce((m, k) => m + t.sel[k].terverifikasi, 0),
    0,
  );
  return (
    <main className="flex flex-col gap-8">
      <h1 className="text-2xl font-bold tracking-tight">Ringkasan admin</h1>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      <section aria-labelledby="judul-cakupan" className="flex flex-col gap-2">
        <h2 id="judul-cakupan" className="text-lg font-bold">
          Peta cakupan soal ({totalTerverifikasi} terverifikasi)
        </h2>
        <p className="text-teks-lembut text-sm">
          Angka tebal = terverifikasi, <span className="text-aksen">+n</span> = perlu ditinjau, (n)
          = ditolak. Sel kosong berarti belum ada soal.
        </p>
        <div className="prosa">
          <TabelGulir label="Peta cakupan soal per topik dan kesulitan">
            <table>
              <thead>
                <tr>
                  <th scope="col">Subtes</th>
                  <th scope="col">Topik</th>
                  <th scope="col">Mudah</th>
                  <th scope="col">Sedang</th>
                  <th scope="col">Sulit</th>
                </tr>
              </thead>
              <tbody>
                {peta.map((t) => (
                  <tr key={t.id}>
                    <td>{t.subtes}</td>
                    <th scope="row">
                      <Link href={`/admin/tinjau?topik=${t.id}`}>{t.nama}</Link>
                    </th>
                    {KESULITAN.map((k) => (
                      <td key={k}>
                        <Sel s={t.sel[k]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </TabelGulir>
        </div>
      </section>
    </main>
  );
}
