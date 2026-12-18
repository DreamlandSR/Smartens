/**
 * Wadah tabel yang bisa digulir mendatar di layar sempit (fokus keyboard + label, WCAG 1.4.10).
 * `relative` menahan elemen sr-only (absolute) di dalam tabel agar tidak melebarkan halaman.
 */
export function TabelGulir({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="relative mt-3 overflow-x-auto rounded-lg [&>table]:mt-0 [&>table]:min-w-[32rem]"
    >
      {children}
    </div>
  );
}
