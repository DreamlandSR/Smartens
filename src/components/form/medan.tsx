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
        className="border-teks-lembut/60 bg-permukaan aria-[invalid=true]:border-bahaya min-h-11 rounded-lg border px-3 text-base"
        {...rest}
      />
      {bantuan && (
        <p id={idBantuan} className="text-teks-lembut text-sm">
          {bantuan}
        </p>
      )}
      {galat && (
        <p id={idGalat} className="text-bahaya text-sm">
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
        <p className="border-bahaya bg-bahaya-lembut text-teks rounded-lg border px-3 py-2 text-sm">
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
      className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-4 font-semibold disabled:opacity-70"
    >
      {sibuk ? "Memproses…" : children}
    </button>
  );
}

export function KartuAuth({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div className="border-garis bg-permukaan flex flex-col gap-6 rounded-2xl border p-5 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight">{judul}</h1>
        {children}
      </div>
    </main>
  );
}
