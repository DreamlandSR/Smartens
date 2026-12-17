import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  galat?: string;
  bantuan?: string;
};

/** Input berlabel yang aksesibel: label terhubung, galat diumumkan, bantuan terhubung. */
export function Medan({ label, name, galat, bantuan, id, ...rest }: Props) {
  const idInput = id ?? `f-${name}`;
  const idBantuan = bantuan ? `${idInput}-bantuan` : undefined;
  const idGalat = galat ? `${idInput}-galat` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idInput} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={idInput}
        name={name}
        aria-invalid={galat ? true : undefined}
        aria-describedby={[idBantuan, idGalat].filter(Boolean).join(" ") || undefined}
        className="min-h-11 rounded-lg border border-neutral-400 bg-transparent px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-blue-600 aria-[invalid=true]:border-red-600 dark:border-neutral-600 dark:aria-[invalid=true]:border-red-400"
        {...rest}
      />
      {bantuan && (
        <p id={idBantuan} className="text-sm text-neutral-600 dark:text-neutral-400">
          {bantuan}
        </p>
      )}
      {galat && (
        <p id={idGalat} className="text-sm text-red-700 dark:text-red-400">
          {galat}
        </p>
      )}
    </div>
  );
}

export function PesanGalat({ pesan }: { pesan?: string }) {
  return (
    <div role="alert" aria-live="assertive">
      {pesan && (
        <p className="rounded-lg border border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-200">
          {pesan}
        </p>
      )}
    </div>
  );
}

export function TombolUtama({ children, sibuk }: { children: React.ReactNode; sibuk?: boolean }) {
  return (
    <button
      type="submit"
      disabled={sibuk}
      aria-disabled={sibuk}
      className="min-h-11 rounded-lg bg-blue-700 px-4 font-medium text-white hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-70"
    >
      {sibuk ? "Memproses…" : children}
    </button>
  );
}

export function KartuAuth({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{judul}</h1>
      {children}
      <p className="text-xs text-neutral-600 dark:text-neutral-400">
        Smartens tidak berafiliasi dengan BKN maupun KemenPANRB.
      </p>
    </main>
  );
}
