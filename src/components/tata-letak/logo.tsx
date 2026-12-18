import Link from "next/link";

/** Logo Smartens: tanda centang dalam tunas daun (karya sendiri, bukan lambang resmi). */
export function TandaSmartens({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="9" fill="var(--utama)" />
      <path
        d="M9 16.5l4.5 4.5L23 11.5"
        fill="none"
        stroke="var(--utama-teks)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.5" cy="23.5" r="2.6" fill="var(--aksen)" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg text-lg font-bold tracking-tight"
    >
      <TandaSmartens />
      <span>
        Smart<span className="text-utama">ens</span>
      </span>
    </Link>
  );
}
