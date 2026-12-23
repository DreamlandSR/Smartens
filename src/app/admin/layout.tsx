import Link from "next/link";
import { requireAdmin } from "@/server/sesi";

const MENU = [
  { href: "/admin", label: "Ringkasan" },
  { href: "/admin/tinjau", label: "Tinjau soal" },
  { href: "/admin/materi", label: "Materi" },
  { href: "/admin/kisi-kisi", label: "Kisi-kisi" },
  { href: "/admin/jabatan", label: "Jabatan" },
  { href: "/admin/laporan", label: "Laporan" },
  { href: "/admin/impor", label: "Impor" },
  { href: "/admin/undangan", label: "Undangan" },
  { href: "/admin/pengguna", label: "Pengguna" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
];

export default async function TataLetakAdmin({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8">
      <nav aria-label="Admin" className="border-garis flex gap-1 overflow-x-auto border-b">
        {MENU.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="text-teks-lembut hover:bg-permukaan-2 hover:text-teks inline-flex min-h-11 shrink-0 items-center rounded-t-lg px-3 font-medium"
          >
            {m.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
