import type { OpsiSoal, Pembahasan } from "@/db/schema";

/** Pembahasan soal (kunci/bobot, langkah, rumus cepat, trik, alasan bobot, versi sederhana). */
export function TampilanPembahasan({
  tipe,
  opsi,
  kunci,
  pembahasan,
  versiSederhana,
  jawaban,
}: {
  tipe: "pilihan_tunggal" | "tkp_berbobot" | "figural";
  opsi: OpsiSoal[];
  kunci: string | null;
  pembahasan: Pembahasan;
  versiSederhana: string | null;
  jawaban?: string | null;
}) {
  const tkp = tipe === "tkp_berbobot";
  const urutBobot = [...opsi].sort((a, b) => (b.bobot ?? 0) - (a.bobot ?? 0));
  return (
    <section
      aria-label="Pembahasan"
      className="border-garis bg-permukaan flex flex-col gap-4 rounded-2xl border p-4 sm:p-6"
    >
      {tkp ? (
        <div>
          <h3 className="font-bold">Bobot jawaban</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {urutBobot.map((o) => (
              <li key={o.k} className="bg-permukaan-2 rounded-lg px-3 py-2">
                <p>
                  <strong>
                    {o.k} · bobot {o.bobot}
                  </strong>
                  {jawaban === o.k && <span className="ml-2 text-sm">(jawaban Anda)</span>}
                </p>
                {pembahasan.alasanBobot?.[o.k] && (
                  <p className="text-teks-lembut mt-1">{pembahasan.alasanBobot[o.k]}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-lg">
          Jawaban benar: <strong>{kunci}</strong>
          {jawaban && (
            <span className={jawaban === kunci ? "text-utama ml-2" : "text-bahaya ml-2"}>
              {jawaban === kunci ? "✓ Jawaban Anda benar" : `✗ Anda menjawab ${jawaban}`}
            </span>
          )}
        </p>
      )}
      <div>
        <h3 className="font-bold">Langkah</h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">
          {pembahasan.langkah.map((l, i) => (
            <li key={i} className="whitespace-pre-line">
              {l}
            </li>
          ))}
        </ol>
      </div>
      {pembahasan.rumusCepat && (
        <div className="border-utama bg-utama-lembut rounded-lg border-l-4 px-3 py-2">
          <h3 className="font-bold">Rumus cepat</h3>
          <p className="whitespace-pre-line">{pembahasan.rumusCepat}</p>
        </div>
      )}
      {pembahasan.trik && (
        <div className="border-aksen bg-aksen-lembut rounded-lg border-l-4 px-3 py-2">
          <h3 className="font-bold">Trik</h3>
          <p className="whitespace-pre-line">{pembahasan.trik}</p>
        </div>
      )}
      {versiSederhana && (
        <details className="border-garis rounded-lg border px-3 py-2">
          <summary className="min-h-11 cursor-pointer content-center font-semibold">
            Jelaskan lebih sederhana
          </summary>
          <p className="mt-1 pb-1 whitespace-pre-line">{versiSederhana}</p>
        </details>
      )}
    </section>
  );
}
