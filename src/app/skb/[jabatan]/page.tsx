import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db/client";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { opsiUji } from "@/server/api-simulasi";
import { ambilSnapshotSeleksi } from "@/server/pengaturan";
import { cekStok, riwayatSimulasi, sesiBerjalan } from "@/server/simulasi";
import { ambilJabatanPeserta, jabatanSasaran } from "@/server/skb";
import { requireUser } from "@/server/sesi";
import { FormMulai } from "../../simulasi/form-mulai";
import { TombolSasaran } from "../tombol-sasaran";

export const metadata: Metadata = { title: "SKB per jabatan — Smartens" };

const kartu = "bg-permukaan border-garis flex flex-col gap-4 rounded-2xl border p-5";
const tombolUtama =
  "bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center self-start rounded-lg px-6 font-semibold";

export default async function HalamanJabatanSkb({ params }: PageProps<"/skb/[jabatan]">) {
  const p = await requireUser();
  const db = getDb();
  const j = await ambilJabatanPeserta(db, p, (await params).jabatan);
  if (!j) notFound();
  const uji = opsiUji();
  const [berjalan, riwayat, stok, snap, sasaran] = await Promise.all([
    sesiBerjalan(db, p),
    riwayatSimulasi(db, p),
    cekStok(db, p, { jenis: "skb", jabatanId: j.id }, uji),
    ambilSnapshotSeleksi(db),
    jabatanSasaran(db, p),
  ]);
  const riwayatJabatan = riwayat.filter((r) => r.jabatanId === j.id);
  const menit = uji?.menit ?? snap.skb.durasiMenit;
  const menitPanjang = uji?.menit ?? snap.skb.durasiMenitDisabilitasNetra;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <Link href="/skb" className="text-utama self-start underline underline-offset-2">
          ← Semua jabatan
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{j.nama}</h1>
        <div className="flex flex-wrap items-center gap-3">
          {sasaran?.id === j.id && <p className="text-utama font-semibold">Jabatan sasaran Anda</p>}
          <TombolSasaran jabatanId={j.id} nama={j.nama} sasaran={sasaran?.id === j.id} />
        </div>
        <details className="border-garis bg-permukaan rounded-xl border p-3">
          <summary className="cursor-pointer font-medium">
            Uraian tugas dan {j.kompetensi.length} kompetensi yang dilatih
          </summary>
          <div className="mt-2 flex flex-col gap-2 text-sm">
            <p>{j.uraian}</p>
            <ul className="list-disc pl-5">
              {j.kompetensi.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </div>
        </details>
      </div>

      <section aria-labelledby="judul-latihan" className={kartu}>
        <h2 id="judul-latihan" className="text-lg font-bold">
          Latihan
        </h2>
        <p className="text-teks-lembut">
          {j.soalLatihan} soal · {j.dijawab} sudah Anda jawab. Pembahasan tampil setelah menjawab;
          soal yang belum diverifikasi admin diberi label.
        </p>
        {j.soalLatihan > 0 ? (
          <Link href={`/skb/${j.slug}/latihan`} className={tombolUtama}>
            Mulai latihan
          </Link>
        ) : (
          <p className="text-teks-lembut">Belum ada soal latihan untuk jabatan ini.</p>
        )}
      </section>

      <section aria-labelledby="judul-simulasi" className={kartu}>
        <h2 id="judul-simulasi" className="text-lg font-bold">
          {berjalan ? "Simulasi sedang berjalan" : "Simulasi SKB"}
        </h2>
        {berjalan ? (
          <>
            <p className="text-teks-lembut">
              Selesaikan simulasi yang sedang berjalan sebelum memulai yang baru.
            </p>
            <Link href={`/simulasi/${berjalan}`} className={tombolUtama}>
              Lanjutkan simulasi
            </Link>
          </>
        ) : stok.cukup ? (
          <>
            <p className="text-teks-lembut">
              {stok.jumlahSoal} soal, {menit} menit, hanya soal yang sudah diverifikasi. Hasil
              simulasi bukan hasil resmi.
              {uji && " (mode uji lokal)"}
            </p>
            <ul className="text-teks-lembut list-disc pl-5 text-sm">
              <li>Waktu berjalan di server sejak Anda menekan &ldquo;Mulai&rdquo;.</li>
              <li>Jawaban tersimpan otomatis; saat waktu habis, jawaban dikirim otomatis.</li>
            </ul>
            <FormMulai menit={menit} menitPanjang={menitPanjang} jabatanId={j.id} />
          </>
        ) : (
          <div className="border-aksen bg-aksen-lembut rounded-xl border p-4">
            <p className="font-semibold">Stok soal terverifikasi belum cukup untuk simulasi.</p>
            <p className="mt-1 text-sm">
              Butuh {j.jumlahSoal} soal terverifikasi, tersedia {j.soalTerverifikasi}. Sambil
              menunggu, gunakan latihan di atas.
            </p>
          </div>
        )}
      </section>

      {riwayatJabatan.length > 0 && (
        <section aria-labelledby="judul-riwayat" className="flex flex-col gap-3">
          <h2 id="judul-riwayat" className="text-lg font-bold">
            Riwayat simulasi jabatan ini
          </h2>
          <ul className="flex flex-col gap-2">
            {riwayatJabatan.map((r) => (
              <li key={r.id}>
                <Link
                  href={r.status === "selesai" ? `/simulasi/${r.id}/hasil` : `/simulasi/${r.id}`}
                  className="bg-permukaan border-garis hover:bg-permukaan-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3"
                >
                  <span>{formatWaktu(r.mulaiPada)}</span>
                  <span className="font-semibold">
                    {r.status === "selesai" && r.skor
                      ? `${r.skor.total} / ${r.skor.maks}`
                      : "Berjalan"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
