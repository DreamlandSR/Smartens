import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "@/db/client";
import { VERSI_PERSETUJUAN } from "@/lib/auth/konstanta";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { profil } from "@/server/akun";
import { requireUser } from "@/server/sesi";
import { FormHapusAkun, FormProfil } from "./formulir";

export const metadata: Metadata = { title: "Akun — Smartens" };

const kartu = "bg-permukaan border-garis flex flex-col gap-4 rounded-2xl border p-5";

export default async function HalamanAkun() {
  // Hak akses, unduh, dan hapus data tetap tersedia walau persetujuan belum diperbarui.
  const p = await requireUser({ bolehBelumSetuju: true });
  const u = (await profil(getDb(), p))!;
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight">Akun</h1>

      {p.perluPersetujuan && (
        <p className="border-aksen bg-aksen-lembut rounded-lg border px-3 py-2">
          Kebijakan privasi telah diperbarui.{" "}
          <Link href="/persetujuan" className="text-utama underline underline-offset-2">
            Tinjau dan setujui
          </Link>{" "}
          untuk melanjutkan belajar, atau unduh/hapus data Anda di bawah.
        </p>
      )}

      <section aria-labelledby="judul-profil" className={kartu}>
        <h2 id="judul-profil" className="text-lg font-bold">
          Profil
        </h2>
        <p className="text-sm">
          Email: <strong>{u.email}</strong>
          <span className="text-teks-lembut"> (tidak bisa diubah)</span>
        </p>
        <FormProfil nama={u.nama} zona={u.zona} />
      </section>

      <section aria-labelledby="judul-keamanan" className={kartu}>
        <h2 id="judul-keamanan" className="text-lg font-bold">
          Keamanan
        </h2>
        <Link
          href="/ganti-sandi"
          className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center self-start rounded-lg border px-4 font-medium"
        >
          Ubah kata sandi
        </Link>
      </section>

      <section aria-labelledby="judul-data" className={kartu}>
        <h2 id="judul-data" className="text-lg font-bold">
          Data Anda
        </h2>
        <p>
          Unduh salinan semua data Anda (profil, jawaban latihan, aktivitas, simulasi, kartu,
          lencana, laporan soal) dalam format JSON.
        </p>
        <a
          href="/api/akun/ekspor"
          download
          className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center self-start rounded-lg border px-4 font-medium"
        >
          Unduh data (JSON)
        </a>
        <p className="text-teks-lembut text-sm">
          Persetujuan privasi:{" "}
          {u.consentVersion
            ? `versi ${u.consentVersion}${u.consentAt ? `, ${formatWaktu(u.consentAt)}` : ""}`
            : "belum ada"}
          {u.consentVersion !== VERSI_PERSETUJUAN && ` (versi terbaru: ${VERSI_PERSETUJUAN})`}.{" "}
          <Link href="/privasi" className="text-utama underline underline-offset-2">
            Kebijakan privasi
          </Link>
        </p>
      </section>

      <section aria-labelledby="judul-hapus" className={`${kartu} border-bahaya`}>
        <h2 id="judul-hapus" className="text-lg font-bold">
          Hapus akun
        </h2>
        <p>
          Menghapus akun beserta <strong>seluruh</strong> data Anda secara permanen: profil,
          jawaban, progres, riwayat simulasi, kartu, lencana, dan laporan soal. Tindakan ini tidak
          bisa dibatalkan. Unduh data Anda dulu bila perlu.
        </p>
        <FormHapusAkun />
      </section>
    </main>
  );
}
