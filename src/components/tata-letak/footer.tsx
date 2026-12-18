import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-garis bg-permukaan mt-auto border-t">
      <div className="text-teks-lembut mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm">
        <p>
          <strong className="text-teks">Smartens tidak berafiliasi</strong> dengan Badan Kepegawaian
          Negara (BKN) maupun Kementerian PANRB. Materi disusun berdasarkan{" "}
          <Link href="/tentang#sumber" className="text-utama underline underline-offset-2">
            Keputusan Menteri PANRB Nomor 674 Tahun 2026
          </Link>
          . Soal dibuat dengan bantuan AI dan ditinjau sebelum diberi tanda terverifikasi.
        </p>
        <nav aria-label="Tautan kaki" className="flex flex-wrap gap-x-4">
          <Link
            href="/tentang"
            className="inline-flex min-h-11 items-center underline-offset-2 hover:underline"
          >
            Tentang
          </Link>
          <Link
            href="/tentang#sumber"
            className="inline-flex min-h-11 items-center underline-offset-2 hover:underline"
          >
            Sumber acuan
          </Link>
          <Link
            href="/privasi"
            className="inline-flex min-h-11 items-center underline-offset-2 hover:underline"
          >
            Kebijakan privasi
          </Link>
        </nav>
      </div>
    </footer>
  );
}
