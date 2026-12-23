import Link from "next/link";
import { keluar } from "@/app/(auth)/aksi";
import type { Tema } from "@/lib/tampilan/tema";
import type { Pengguna } from "@/server/akses";
import { Logo } from "./logo";
import { PilihTema } from "./pilih-tema";

type Tautan = { href: string; label: string };

/**
 * Menu bertambah seiring fitur selesai. "Tentang" untuk pengguna yang masuk cukup di footer agar
 * menu desktop muat satu baris (lg ke atas; di bawahnya memakai menu lipat).
 */
function daftarTautan(p: Pengguna | null): Tautan[] {
  if (!p) return [{ href: "/tentang", label: "Tentang" }];
  const t: Tautan[] = [
    { href: "/beranda", label: "Beranda" },
    { href: "/belajar", label: "Belajar" },
    { href: "/latihan", label: "Latihan" },
    { href: "/simulasi", label: "Simulasi" },
    { href: "/skb", label: "SKB" },
    { href: "/analisis", label: "Analisis" },
    { href: "/akun", label: "Akun" },
  ];
  if (p.role === "admin") t.push({ href: "/admin", label: "Admin" });
  return t;
}

const kelasTautan =
  "inline-flex min-h-11 items-center rounded-lg px-3 font-medium text-teks-lembut hover:bg-permukaan-2 hover:text-teks";

function TombolAkun({ pengguna, seluler }: { pengguna: Pengguna | null; seluler?: boolean }) {
  const lebar = seluler ? "w-full justify-center" : "";
  if (!pengguna) {
    return (
      <>
        <Link href="/masuk" className={`${kelasTautan} ${lebar}`}>
          Masuk
        </Link>
        <Link
          href="/daftar"
          className={`bg-utama text-utama-teks hover:bg-utama-hover inline-flex min-h-11 items-center rounded-lg px-4 font-semibold ${lebar}`}
        >
          Daftar
        </Link>
      </>
    );
  }
  return (
    <form action={keluar} className={seluler ? "w-full" : ""}>
      <button
        type="submit"
        className={`border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-4 font-medium ${lebar}`}
      >
        Keluar
      </button>
    </form>
  );
}

export function Header({ pengguna, tema }: { pengguna: Pengguna | null; tema: Tema }) {
  const tautan = daftarTautan(pengguna);
  return (
    <header className="border-garis bg-permukaan/95 sticky top-0 z-20 border-b backdrop-blur">
      <a
        href="#konten"
        className="focus:bg-permukaan sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 focus:rounded-lg focus:px-4 focus:py-2"
      >
        Lewati ke konten
      </a>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2">
        <Logo />

        {/* Desktop */}
        <nav aria-label="Utama" className="hidden items-center gap-1 lg:flex">
          {tautan.map((t) => (
            <Link key={t.href} href={t.href} className={kelasTautan}>
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <PilihTema tema={tema} />
          <TombolAkun pengguna={pengguna} />
        </div>

        {/* Seluler (360 px): menu lipat tanpa JavaScript */}
        <details className="group lg:hidden">
          <summary className="border-garis inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border px-3 font-medium [&::-webkit-details-marker]:hidden">
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M4 7h16M4 12h16M4 17h16" className="group-open:hidden" />
              <path d="M6 6l12 12M18 6L6 18" className="hidden group-open:block" />
            </svg>
            Menu
          </summary>
          <div className="border-garis bg-permukaan absolute inset-x-0 top-full border-b px-4 pt-2 pb-4 shadow-lg">
            <nav aria-label="Utama (seluler)" className="flex flex-col">
              {tautan.map((t) => (
                <Link key={t.href} href={t.href} className={kelasTautan}>
                  {t.label}
                </Link>
              ))}
            </nav>
            <div className="border-garis mt-3 flex items-center justify-between gap-3 border-t pt-3">
              <span className="text-teks-lembut text-sm">Tema</span>
              <PilihTema tema={tema} />
            </div>
            <div className="mt-3 flex flex-col gap-2">
              <TombolAkun pengguna={pengguna} seluler />
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
