import { setelTema } from "@/app/aksi-tema";
import { LABEL_TEMA, PILIHAN_TEMA, type Tema } from "@/lib/tampilan/tema";

const IKON: Record<Tema, React.ReactNode> = {
  sistem: <path d="M3 5h18v11H3zM8 20h8M12 16v4" />,
  terang: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  gelap: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
};

/** Tiga tombol tema dalam satu form (berfungsi tanpa JavaScript). */
export function PilihTema({ tema }: { tema: Tema }) {
  return (
    <form action={setelTema} className="flex">
      <fieldset className="border-garis flex rounded-lg border p-0.5">
        <legend className="sr-only">Tema tampilan</legend>
        {PILIHAN_TEMA.map((t) => (
          <button
            key={t}
            type="submit"
            name="tema"
            value={t}
            aria-pressed={tema === t}
            title={LABEL_TEMA[t]}
            className="text-teks-lembut hover:text-teks aria-pressed:bg-utama-lembut aria-pressed:text-teks inline-flex size-10 items-center justify-center rounded-md"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              {IKON[t]}
            </svg>
            <span className="sr-only">{LABEL_TEMA[t]}</span>
          </button>
        ))}
      </fieldset>
    </form>
  );
}
