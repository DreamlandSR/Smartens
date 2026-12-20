import { pathGaris, skala, tickNilai } from "@/lib/tampilan/grafik";

const BIDANG = { lebar: 300, tinggi: 190, kiri: 36, kanan: 14, atas: 16, bawah: 26 };

/**
 * Grafik garis satu seri (SVG statis dari server, tanpa inline style sehingga lolos CSP).
 * Warna lewat kelas token tema (terang/gelap). Nilai tiap titik tersedia lewat <title> (tooltip
 * bawaan) dan tabel alternatif di halaman pemanggil; SVG sendiri berlabel ringkasan.
 */
export function GrafikGaris({
  judul,
  ringkasan,
  nilai,
  labelX,
  maks,
  ambang,
}: {
  judul: string;
  /** Teks alternatif grafik (dibacakan pembaca layar). */
  ringkasan: string;
  nilai: number[];
  /** Label pendek sumbu-x per titik, mis. "S1". */
  labelX: string[];
  maks: number;
  ambang?: { nilai: number; label: string };
}) {
  const s = skala(BIDANG, nilai.length, maks);
  const titik = nilai.map((v, i) => ({ x: s.x(i), y: s.y(v) }));
  // Label sumbu-x: semua bila sedikit, kalau banyak cukup ujung-ujungnya agar tidak bertabrakan.
  const tampilX = (i: number) => nilai.length <= 6 || i === 0 || i === nilai.length - 1;
  const terakhir = titik.at(-1);
  return (
    <svg
      viewBox={`0 0 ${BIDANG.lebar} ${BIDANG.tinggi}`}
      role="img"
      aria-label={`${judul}. ${ringkasan}`}
      className="h-auto w-full"
    >
      {/* Grid & sumbu-y (resesif) */}
      {tickNilai(maks).map((t) => (
        <g key={t}>
          <line
            x1={s.x0}
            x2={s.x1}
            y1={s.y(t)}
            y2={s.y(t)}
            className="stroke-garis"
            strokeWidth={1}
          />
          <text
            x={s.x0 - 6}
            y={s.y(t)}
            textAnchor="end"
            dominantBaseline="middle"
            className="fill-teks-lembut text-[11px]"
          >
            {t}
          </text>
        </g>
      ))}
      {labelX.map((l, i) =>
        tampilX(i) ? (
          <text
            key={i}
            x={s.x(i)}
            y={BIDANG.tinggi - 8}
            textAnchor="middle"
            className="fill-teks-lembut text-[11px]"
          >
            {l}
          </text>
        ) : null,
      )}

      {/* Ambang batas: garis putus-putus + label langsung (bukan warna saja) */}
      {ambang && (
        <g>
          <line
            x1={s.x0}
            x2={s.x1}
            y1={s.y(ambang.nilai)}
            y2={s.y(ambang.nilai)}
            className="stroke-aksen"
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          <text
            x={s.x1}
            y={s.y(ambang.nilai) - 5}
            textAnchor="end"
            className="fill-teks stroke-permukaan text-[11px] font-semibold"
            strokeWidth={4}
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            {ambang.label}
          </text>
        </g>
      )}

      {/* Seri skor */}
      {titik.length > 1 && (
        <path
          d={pathGaris(titik)}
          fill="none"
          className="stroke-utama"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      {titik.map((t, i) => (
        <g key={i}>
          <circle cx={t.x} cy={t.y} r={4} className="fill-utama stroke-permukaan" strokeWidth={2} />
          {/* Target sentuh/hover lebih besar dari penandanya */}
          <circle cx={t.x} cy={t.y} r={12} fill="transparent">
            <title>{`${labelX[i]}: ${nilai[i]} dari ${maks}`}</title>
          </circle>
        </g>
      ))}
      {terakhir && (
        <text
          x={terakhir.x}
          y={terakhir.y - 9}
          textAnchor={nilai.length > 1 ? "end" : "middle"}
          className="fill-teks text-[12px] font-bold"
        >
          {nilai.at(-1)}
        </text>
      )}
    </svg>
  );
}
