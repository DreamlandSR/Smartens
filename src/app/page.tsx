import Link from "next/link";
import { ambilPengguna } from "@/server/sesi";

const FITUR = [
  {
    judul: "Bank soal TWK, TIU, TKP",
    isi: "Disusun per topik kisi-kisi Kepmen PANRB 674/2026, dengan tingkat mudah, sedang, dan sulit.",
  },
  {
    judul: "Pembahasan yang bikin paham",
    isi: "Langkah demi langkah, rumus cepat dan trik TIU, serta alasan setiap bobot jawaban TKP.",
  },
  {
    judul: "Mode belajar",
    isi: "Ringkasan materi, kartu hafalan, dan penjelasan versi sederhana untuk konsep yang sulit.",
  },
  {
    judul: "Simulasi ala CAT",
    isi: "110 soal, 100 menit, navigasi nomor soal, dan penilaian dengan nilai ambang batas resmi.",
  },
  {
    judul: "Analisis hasil",
    isi: "Skor per subtes, grafik kemajuan, dan subtopik terlemah untuk fokus belajar berikutnya.",
  },
  {
    judul: "SKB per jabatan",
    isi: "Soal teknis sesuai uraian tugas dan kompetensi jabatan yang Anda lamar.",
  },
];

export default async function HalamanDepan({ searchParams }: PageProps<"/">) {
  const pengguna = await ambilPengguna();
  const dihapus = (await searchParams).akun === "dihapus";
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-4 py-10 sm:py-16">
      {dihapus && !pengguna && (
        <p role="status" className="border-utama bg-utama-lembut rounded-lg border px-4 py-3">
          Akun dan seluruh data Anda telah dihapus secara permanen. Terima kasih sudah belajar
          bersama Smartens.
        </p>
      )}
      <section aria-labelledby="judul-utama" className="flex flex-col gap-5">
        <p className="bg-aksen-lembut text-aksen w-fit rounded-full px-3 py-1 text-sm font-semibold">
          Seleksi CPNS 2026 · Kepmen PANRB 674/2026
        </p>
        <h1 id="judul-utama" className="max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
          Latihan SKD dan SKB yang fokus pada <span className="text-utama">pemahaman</span>, bukan
          hafalan.
        </h1>
        <p className="text-teks-lembut max-w-2xl text-lg">
          Smartens membantu Anda dan teman-teman berlatih soal orisinal sesuai kisi-kisi resmi,
          lengkap dengan pembahasan yang menjelaskan cara berpikirnya.
        </p>
        <div className="flex flex-wrap gap-3">
          {pengguna ? (
            <Link
              href="/beranda"
              className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-12 items-center rounded-lg px-5 font-semibold"
            >
              Lanjut belajar
            </Link>
          ) : (
            <>
              <Link
                href="/daftar"
                className="bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-12 items-center rounded-lg px-5 font-semibold"
              >
                Daftar dengan kode undangan
              </Link>
              <Link
                href="/masuk"
                className="border-garis bg-permukaan hover:bg-permukaan-2 inline-flex min-h-12 items-center rounded-lg border px-5 font-semibold"
              >
                Masuk
              </Link>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="judul-fitur">
        <h2 id="judul-fitur" className="text-xl font-bold">
          Yang bisa Anda lakukan
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FITUR.map((f) => (
            <li key={f.judul} className="border-garis bg-permukaan rounded-2xl border p-5">
              <h3 className="font-semibold">{f.judul}</h3>
              <p className="text-teks-lembut mt-1.5">{f.isi}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="judul-catatan"
        className="border-garis bg-utama-lembut rounded-2xl border p-5"
      >
        <h2 id="judul-catatan" className="font-bold">
          Catatan penting
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Smartens adalah situs latihan pribadi dan <strong>tidak berafiliasi</strong> dengan BKN
            maupun KemenPANRB. Informasi resmi seleksi hanya dari kanal resmi pemerintah.
          </li>
          <li>
            Soal dibuat dengan bantuan AI berdasarkan kisi-kisi resmi, tidak menyalin soal ujian,
            buku, atau bimbel. Soal yang belum ditinjau admin diberi label <em>perlu ditinjau</em>.{" "}
            <Link href="/tentang" className="text-utama font-medium underline underline-offset-2">
              Selengkapnya
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}
