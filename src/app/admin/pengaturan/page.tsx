import type { Metadata } from "next";
import { TabelGulir } from "@/components/tabel-gulir";
import { getDb } from "@/db/client";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { ambilPengaturanAdmin } from "@/server/pengaturan";
import { requireAdmin } from "@/server/sesi";
import { FormPengaturan } from "./form-pengaturan";

export const metadata: Metadata = { title: "Pengaturan seleksi — Admin Smartens" };

const NAMA_KUNCI: Record<string, string> = {
  "seleksi.skd": "SKD",
  "seleksi.skb": "SKB",
  simulasi: "Simulasi",
};

export default async function HalamanPengaturan() {
  const admin = await requireAdmin();
  const d = await ambilPengaturanAdmin(getDb(), admin);
  return (
    <main className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan seleksi</h1>
        <p className="text-teks-lembut">
          Komposisi, durasi, bobot, dan ambang batas yang dipakai simulasi. Ubah hanya bila ada
          peraturan baru, dan cantumkan rujukannya. Setiap perubahan tercatat di log audit.
        </p>
        <p className="border-aksen bg-aksen-lembut rounded-lg border px-3 py-2 text-sm">
          Simulasi yang sedang berjalan atau sudah selesai tidak berubah: setiap sesi memakai
          salinan pengaturan saat dimulai. Perubahan di sini tidak ditimpa oleh{" "}
          <code>pnpm db:seed</code> kecuali dengan <code>--timpa-pengaturan</code>.
        </p>
      </div>

      <section aria-labelledby="judul-berlaku" className="flex flex-col gap-2">
        <h2 id="judul-berlaku" className="text-lg font-bold">
          Rujukan yang berlaku
        </h2>
        <ul className="flex flex-col gap-1 text-sm">
          {d.baris.map((b) => (
            <li key={b.key}>
              <strong>{NAMA_KUNCI[b.key] ?? b.key}</strong>: {b.acuan ?? "parameter aplikasi"} ·
              diubah {formatWaktu(b.diubahPada)}
              {b.diubahOleh ? ` oleh ${b.diubahOleh}` : " (seed)"}
            </li>
          ))}
        </ul>
      </section>

      <FormPengaturan
        isian={d.isian}
        namaSkema={d.pengaturan.skd.skemaAmbangBatas.map((s) => s.nama)}
        nilaiMaksimum={d.pengaturan.skd.nilaiMaksimum}
      />

      <section aria-labelledby="judul-riwayat" className="flex flex-col gap-2">
        <h2 id="judul-riwayat" className="text-lg font-bold">
          Riwayat perubahan
        </h2>
        {d.riwayat.length === 0 ? (
          <p className="text-teks-lembut">Belum ada perubahan lewat halaman ini.</p>
        ) : (
          <div className="prosa">
            <TabelGulir label="Riwayat perubahan pengaturan">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Waktu</th>
                    <th scope="col">Bagian</th>
                    <th scope="col">Oleh</th>
                    <th scope="col">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {d.riwayat.map((r, i) => (
                    <tr key={i}>
                      <th scope="row">{formatWaktu(r.waktu)}</th>
                      <td>{NAMA_KUNCI[r.key ?? ""] ?? r.key}</td>
                      <td>{r.oleh ?? "—"}</td>
                      <td>{r.catatan ?? "—"}</td>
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
