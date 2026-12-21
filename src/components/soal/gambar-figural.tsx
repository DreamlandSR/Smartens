/**
 * Penampil soal TIU figural: SVG dari keadaan panel (tanpa gaya inline; warna dari token tema
 * sehingga terang/gelap mengikuti). Setiap panel punya teks alternatif.
 */
import { panelSvg } from "@/lib/figural/geometri";
import { teksAlternatif, type Keadaan, type TampilanFigural } from "@/lib/figural/model";

export function PanelFigural({
  keadaan,
  label,
  className = "w-full",
}: {
  keadaan: Keadaan | null;
  label: string;
  className?: string;
}) {
  const p = keadaan ? panelSvg(keadaan) : null;
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={label}
      className={`${className} aspect-square`}
      focusable="false"
    >
      <rect
        x="1.5"
        y="1.5"
        width="97"
        height="97"
        rx="8"
        className={p ? "fill-permukaan stroke-garis" : "fill-permukaan-2 stroke-teks-lembut"}
        strokeWidth="1.5"
        strokeDasharray={p ? undefined : "5 4"}
        vectorEffect="non-scaling-stroke"
      />
      {!p ? (
        <text
          x="50"
          y="52"
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="44"
          fontWeight="700"
          className="fill-teks-lembut"
        >
          ?
        </text>
      ) : (
        <>
          {p.bingkai && (
            <rect
              x="9"
              y="9"
              width="82"
              height="82"
              rx="3"
              className="stroke-teks-lembut fill-none"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {p.elemen.map((e, i) => (
            <path
              key={i}
              d={e.d}
              transform={e.transform}
              className={e.terisi ? "fill-teks stroke-teks" : "stroke-teks fill-none"}
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {p.titik && (
            <circle cx={p.titik.cx} cy={p.titik.cy} r={p.titik.r} className="fill-teks" />
          )}
        </>
      )}
    </svg>
  );
}

const DICARI = "tanda tanya, gambar yang dicari";

/** Gambar soal: deret, analogi (1 : 2 = 3 : ?), atau matriks 3 × 3. */
export function SoalFigural({ figur }: { figur: TampilanFigural }) {
  const alt = (k: Keadaan | null) => (k ? teksAlternatif(k) : DICARI);

  if (figur.tata === "matriks")
    return (
      <div
        role="group"
        aria-label="Susunan gambar 3 × 3"
        className="grid w-full max-w-72 grid-cols-3 gap-1.5"
      >
        {figur.panel.map((k, i) => (
          <PanelFigural
            key={i}
            keadaan={k}
            label={`Baris ${Math.floor(i / 3) + 1}, kolom ${(i % 3) + 1}: ${alt(k)}`}
          />
        ))}
      </div>
    );

  if (figur.tata === "analogi") {
    const [a, b, c, d] = figur.panel;
    const pemisah = (t: string) => (
      <span aria-hidden="true" className="text-teks-lembut text-xl font-bold sm:text-2xl">
        {t}
      </span>
    );
    const sel = (k: Keadaan | null, n: number) => (
      <figure className="flex flex-col items-center gap-1">
        <PanelFigural keadaan={k} label={`Gambar ${n}: ${alt(k)}`} />
        <figcaption aria-hidden="true" className="text-teks-lembut text-xs">
          {n}
        </figcaption>
      </figure>
    );
    return (
      <div
        role="group"
        aria-label="Analogi gambar: gambar 1 berbanding gambar 2 sama dengan gambar 3 berbanding gambar yang dicari"
        className="grid w-full max-w-md grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2"
      >
        {sel(a, 1)}
        {pemisah(":")}
        {sel(b, 2)}
        {pemisah("=")}
        {sel(c, 3)}
        {pemisah(":")}
        {sel(d, 4)}
      </div>
    );
  }

  return (
    <ol aria-label="Deret gambar" className="grid w-full max-w-md grid-cols-5 gap-1.5 sm:gap-2">
      {figur.panel.map((k, i) => (
        <li key={i} className="flex flex-col items-center gap-1">
          <PanelFigural keadaan={k} label={`Gambar ${i + 1}: ${alt(k)}`} />
          <span aria-hidden="true" className="text-teks-lembut text-xs">
            {i + 1}
          </span>
        </li>
      ))}
    </ol>
  );
}
