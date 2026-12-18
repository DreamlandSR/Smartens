/** Wadah tabel yang bisa digulir mendatar di layar sempit (fokus keyboard + label, WCAG 1.4.10). */
export function TabelGulir({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="mt-3 overflow-x-auto rounded-lg [&>table]:mt-0 [&>table]:min-w-[32rem]"
    >
      {children}
    </div>
  );
}
