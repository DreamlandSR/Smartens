/**
 * Generator soal TIU figural (fungsi murni, deterministik per seed). Kunci dihitung oleh kode
 * dari aturan yang dibangkitkan, bukan ditebak AI. Mengubah perilaku generator berarti versi
 * baru: berkas konten versi 1 harus tetap menghasilkan soal yang sama persis.
 */
import { acakUrutan, buatAcak } from "@/lib/simulasi/acak";
import {
  BENTUK,
  BENTUK_BERARAH,
  BENTUK_DIAM,
  type GeneratorFigural,
  JUMLAH_MAKS,
  JUMLAH_TITIK,
  type Bentuk,
  type Keadaan,
  type TampilanFigural,
  kunciVisual,
  namaBentuk,
  normalRotasi,
  samaVisual,
  teksAlternatif,
} from "./model";

export { GENERATOR_FIGURAL, type GeneratorFigural } from "./model";
export const VERSI_GENERATOR = 1;
export type KesulitanFigural = "mudah" | "sedang" | "sulit";

const HURUF = ["A", "B", "C", "D", "E"] as const;
export type HurufOpsi = (typeof HURUF)[number];

export type SoalFigural = {
  pertanyaan: string;
  tampilan: TampilanFigural;
  kunci: HurufOpsi;
  /** Teks alternatif tiap opsi (dipakai sebagai `opsi[].teks`). */
  opsiTeks: string[];
  aturan: string[];
  pembahasan: { langkah: string[]; trik: string };
  versiSederhana: string;
};

// ─── Pembantu ────────────────────────────────────────────────────────────────
type Acak = {
  r: () => number;
  pilih: <T>(a: readonly T[]) => T;
  bulat: (min: number, maks: number) => number;
};
function acakDari(seed: number): Acak {
  const r = buatAcak(seed);
  return {
    r,
    pilih: (a) => a[Math.floor(r() * a.length)],
    bulat: (min, maks) => min + Math.floor(r() * (maks - min + 1)),
  };
}

const keadaan = (b: Bentuk, isi: Keadaan["isi"] = "kosong"): Keadaan => ({
  bentuk: b,
  isi,
  rotasi: 0,
  jumlah: 1,
  titik: null,
});
const balikIsi = (k: Keadaan): Keadaan => ({ ...k, isi: k.isi === "kosong" ? "terisi" : "kosong" });
const putar = (k: Keadaan, d: number): Keadaan => ({ ...k, rotasi: normalRotasi(k.rotasi + d) });
const geserTitik = (k: Keadaan, d: number): Keadaan =>
  k.titik === null
    ? k
    : { ...k, titik: (((k.titik + d) % JUMLAH_TITIK) + JUMLAH_TITIK) % JUMLAH_TITIK };
const sah = (k: Keadaan) => k.jumlah >= 1 && k.jumlah <= JUMLAH_MAKS;
const arahPutar = (d: number) =>
  Math.abs(d) === 180
    ? "180°"
    : `${Math.abs(d)}° ${d > 0 ? "searah jarum jam" : "berlawanan arah jarum jam"}`;
const arahGeser = (d: number) =>
  `${Math.abs(d)} posisi ${d > 0 ? "searah jarum jam" : "berlawanan arah jarum jam"}`;
const isiAcak = (a: Acak) => a.pilih(["kosong", "terisi"] as const);
/** Kelipatan sudut yang aman untuk bentuk berarah (segitiga dan siku hanya 90°). */
const langkahSudut = (b: Bentuk) => (b === "panah" ? 45 : 90);

/** Gangguan umum untuk mengisi opsi pengecoh: satu ciri diubah dulu, lalu dua ciri. */
function gangguan(k: Keadaan, a: Acak): Keadaan[] {
  const satu: Keadaan[] = [
    balikIsi(k),
    { ...k, jumlah: k.jumlah + 1 },
    { ...k, jumlah: k.jumlah - 1 },
  ];
  if (BENTUK_BERARAH.includes(k.bentuk)) {
    const s = langkahSudut(k.bentuk);
    satu.push(putar(k, s), putar(k, -s), putar(k, 180));
  }
  if (k.titik !== null) satu.push(geserTitik(k, 1), geserTitik(k, -1), geserTitik(k, 4));
  const lain = BENTUK.filter(
    (b) => b !== k.bentuk && BENTUK_BERARAH.includes(b) === BENTUK_BERARAH.includes(k.bentuk),
  );
  satu.push({ ...k, bentuk: a.pilih(lain) });
  const dua = [
    balikIsi({ ...k, jumlah: k.jumlah + 1 }),
    balikIsi({ ...k, jumlah: k.jumlah - 1 }),
    { ...k, jumlah: k.jumlah + 2 },
    ...lain.map((b) => ({ ...k, bentuk: b })),
  ];
  return [...acakUrutan(satu, a.r), ...acakUrutan(dua, a.r)];
}

/** Menyusun 5 opsi berbeda secara visual: jawaban + pengecoh (calon dulu, lalu gangguan umum). */
function susunOpsi(a: Acak, benar: Keadaan, calon: Keadaan[]) {
  const daftar = [benar];
  const ada = new Set([kunciVisual(benar), teksAlternatif(benar)]);
  for (const k of [...acakUrutan(calon, a.r), ...gangguan(benar, a)]) {
    if (daftar.length === 5) break;
    if (!sah(k) || ada.has(kunciVisual(k)) || ada.has(teksAlternatif(k))) continue;
    ada.add(kunciVisual(k)).add(teksAlternatif(k));
    daftar.push(k);
  }
  if (daftar.length < 5) throw new Error("generator figural: opsi pengecoh kurang");
  const opsi = acakUrutan(daftar, a.r);
  return { opsi, kunci: HURUF[opsi.indexOf(benar)] };
}

type Rancangan = {
  tata: TampilanFigural["tata"];
  panel: (Keadaan | null)[];
  benar: Keadaan;
  calon: Keadaan[];
  aturan: string[];
  pembuka: string;
  penutup: (jawab: string) => string;
  sederhana: string;
};

// ─── Serial (deret) ──────────────────────────────────────────────────────────
type Varian = { awal: Keadaan; langkah: (k: Keadaan, i: number) => Keadaan; aturan: string[] };

function varianSerial(a: Acak, kesulitan: KesulitanFigural): Varian {
  const jenis = a.pilih(
    {
      mudah: ["rotasi", "jumlah"],
      sedang: ["rotasi-45", "titik", "jumlah-isi"],
      sulit: ["rotasi-isi", "titik-jumlah", "rotasi-45-jumlah"],
    }[kesulitan],
  );
  const naik = a.pilih([1, -1]);
  switch (jenis) {
    case "rotasi":
    case "rotasi-isi": {
      const b = a.pilih(BENTUK_BERARAH);
      const d = 90 * a.pilih([1, -1]);
      const awal = { ...keadaan(b, isiAcak(a)), rotasi: 90 * a.bulat(0, 3) };
      const isi = jenis === "rotasi-isi";
      return {
        awal,
        langkah: (k) => (isi ? balikIsi(putar(k, d)) : putar(k, d)),
        aturan: [
          `${namaBentuk(b)} berputar ${arahPutar(d)} pada setiap langkah.`,
          ...(isi ? ["Isinya bergantian: kosong dan terisi."] : []),
        ],
      };
    }
    case "rotasi-45":
    case "rotasi-45-jumlah": {
      const d = 45 * a.pilih([1, -1]);
      const jumlah = jenis === "rotasi-45-jumlah";
      const awal = { ...keadaan("panah", isiAcak(a)), rotasi: 45 * a.bulat(0, 7) };
      return {
        awal,
        langkah: (k) => {
          const p = putar(k, d);
          return jumlah ? { ...p, jumlah: p.jumlah + 1 } : p;
        },
        aturan: [
          `Panah berputar ${arahPutar(d)} pada setiap langkah.`,
          ...(jumlah ? ["Jumlah panah bertambah satu pada setiap langkah."] : []),
        ],
      };
    }
    case "jumlah":
    case "jumlah-isi": {
      const b = a.pilih(BENTUK_DIAM);
      const awal = { ...keadaan(b, isiAcak(a)), jumlah: naik > 0 ? a.bulat(1, 2) : a.bulat(5, 6) };
      const isi = jenis === "jumlah-isi";
      return {
        awal,
        langkah: (k) => {
          const j = { ...k, jumlah: k.jumlah + naik };
          return isi ? balikIsi(j) : j;
        },
        aturan: [
          `Jumlah ${namaBentuk(b)} ${naik > 0 ? "bertambah" : "berkurang"} satu pada setiap langkah.`,
          ...(isi ? ["Isinya bergantian: kosong dan terisi."] : []),
        ],
      };
    }
    default: {
      // titik, titik-jumlah
      const b = a.pilih(BENTUK_DIAM);
      const d = jenis === "titik" ? a.pilih([1, -1, 2, -2]) : a.pilih([1, -1]);
      const jumlah = jenis === "titik-jumlah";
      const awal = { ...keadaan(b, isiAcak(a)), titik: a.bulat(0, JUMLAH_TITIK - 1) };
      return {
        awal,
        langkah: (k) => {
          const g = geserTitik(k, d);
          return jumlah ? { ...g, jumlah: g.jumlah + 1 } : g;
        },
        aturan: [
          `Titik pada bingkai bergeser ${arahGeser(d)} pada setiap langkah.`,
          ...(jumlah
            ? [`Jumlah ${namaBentuk(b)} di tengah bertambah satu pada setiap langkah.`]
            : []),
        ],
      };
    }
  }
}

function serial(a: Acak, kesulitan: KesulitanFigural): Rancangan {
  const v = varianSerial(a, kesulitan);
  const deret = [v.awal];
  for (let i = 1; i <= 5; i++) deret.push(v.langkah(deret[i - 1], i));
  const benar = deret[4];
  return {
    tata: "deret",
    panel: [...deret.slice(0, 4), null],
    benar,
    calon: [deret[3], deret[5], v.langkah(benar, 5)],
    aturan: v.aturan,
    pembuka: "Bandingkan gambar yang berurutan: 1 → 2, 2 → 3, lalu 3 → 4.",
    penutup: (j) => `Lakukan perubahan yang sama sekali lagi dari gambar 4: ${j}.`,
    sederhana: "dari gambar ke-4, lakukan perubahan itu satu kali lagi",
  };
}

// ─── Analogi ────────────────────────────────────────────────────────────────
type Ubah = {
  jenis: "putar" | "isi" | "jumlah" | "titik" | "cermin";
  nama: string;
  f: (k: Keadaan) => Keadaan | null;
};

const UBAH_TUNGGAL: Ubah[] = [
  ...[45, 90, 135, 180, -45, -90, -135].map((d): Ubah => ({
    jenis: "putar",
    nama: `diputar ${arahPutar(d)}`,
    f: (k) =>
      BENTUK_BERARAH.includes(k.bentuk) && d % langkahSudut(k.bentuk) === 0 ? putar(k, d) : null,
  })),
  { jenis: "isi", nama: "isinya dibalik (kosong ↔ terisi)", f: balikIsi },
  ...[1, 2, -1].map((n): Ubah => ({
    jenis: "jumlah",
    nama: `jumlahnya ${n > 0 ? "bertambah" : "berkurang"} ${Math.abs(n)}`,
    f: (k) => ({ ...k, jumlah: k.jumlah + n }),
  })),
  {
    jenis: "jumlah",
    nama: "jumlahnya menjadi dua kali lipat",
    f: (k) => ({ ...k, jumlah: k.jumlah * 2 }),
  },
  ...[1, 2, -1, -2, 4].map((n): Ubah => ({
    jenis: "titik",
    nama: `titiknya bergeser ${n === 4 ? "ke posisi seberang" : arahGeser(n)}`,
    f: (k) => (k.titik === null ? null : geserTitik(k, n)),
  })),
];
// Pencerminan tidak dipakai sebagai aturan soal, tetapi ikut diperiksa sebagai tafsiran lain
// agar soal yang bisa dibaca "diputar" sekaligus "dicerminkan" tidak lolos.
const CERMIN_TITIK = { h: [2, 1, 0, 7, 6, 5, 4, 3], v: [6, 5, 4, 3, 2, 1, 0, 7] };
const cermin = (arah: "h" | "v"): Ubah => ({
  jenis: "cermin",
  nama: arah === "h" ? "dicerminkan kiri–kanan" : "dicerminkan atas–bawah",
  f: (k) => {
    // Siku tercermin menjadi bentuk lain; bintang/segilima terbalik bila dicerminkan atas–bawah;
    // tata letak 3 tidak simetris atas–bawah. Hasil seperti itu tidak bisa digambar model ini.
    if (k.bentuk === "siku") return null;
    if (arah === "v" && (k.jumlah === 3 || k.bentuk === "bintang" || k.bentuk === "segilima"))
      return null;
    const diam = BENTUK_DIAM.includes(k.bentuk);
    return {
      ...k,
      rotasi: diam ? 0 : normalRotasi(arah === "h" ? -k.rotasi : 180 - k.rotasi),
      titik: k.titik === null ? null : CERMIN_TITIK[arah][k.titik],
    };
  },
});
UBAH_TUNGGAL.push(cermin("h"), cermin("v"));

const gabung = (p: Ubah, q: Ubah): Ubah => ({
  jenis: p.jenis,
  nama: `${p.nama}, lalu ${q.nama}`,
  f: (k) => {
    const x = p.f(k);
    return x && q.f(x);
  },
});
const UBAH_GANDA = UBAH_TUNGGAL.flatMap((p) =>
  UBAH_TUNGGAL.filter((q) => q.jenis > p.jenis).map((q) => gabung(p, q)),
);
const SEMUA_UBAH = [...UBAH_TUNGGAL, ...UBAH_GANDA];
const cari = (nama: string) => UBAH_TUNGGAL.find((u) => u.nama.startsWith(nama))!;

function analogi(a: Acak, kesulitan: KesulitanFigural): Rancangan {
  const pilihanUbah: Ubah[] = {
    mudah: [
      cari("diputar 90° searah"),
      cari("diputar 180°"),
      cari("isinya"),
      cari("jumlahnya bertambah 1"),
    ],
    sedang: [
      cari("diputar 45° searah"),
      cari("diputar 135° searah"),
      cari("diputar 90° berlawanan"),
      cari("jumlahnya bertambah 2"),
      cari("jumlahnya menjadi dua"),
      cari("titiknya bergeser 2 posisi searah"),
      cari("titiknya bergeser 1 posisi berlawanan"),
    ],
    sulit: [
      gabung(cari("isinya"), cari("diputar 90° searah")),
      gabung(cari("isinya"), cari("diputar 180°")),
      gabung(cari("isinya"), cari("jumlahnya bertambah 1")),
      gabung(cari("jumlahnya bertambah 1"), cari("diputar 90° berlawanan")),
      gabung(cari("jumlahnya bertambah 1"), cari("titiknya bergeser 2 posisi searah")),
    ],
  }[kesulitan];

  for (let coba = 0; coba < 500; coba++) {
    const u = a.pilih(pilihanUbah);
    const pakaiPutar = u.nama.includes("diputar");
    const pakai45 = /diputar (45|135)°/.test(u.nama);
    const pakaiTitik = u.nama.includes("titik");
    const acakBentuk = (): Keadaan => {
      const b = pakai45 ? "panah" : a.pilih(pakaiPutar ? BENTUK_BERARAH : BENTUK);
      const rot = BENTUK_BERARAH.includes(b)
        ? langkahSudut(b) * a.bulat(0, 360 / langkahSudut(b) - 1)
        : 0;
      return {
        bentuk: b,
        isi: isiAcak(a),
        rotasi: rot,
        jumlah: a.bulat(1, 3),
        titik: pakaiTitik ? a.bulat(0, JUMLAH_TITIK - 1) : null,
      };
    };
    const A = acakBentuk();
    const C = acakBentuk();
    if (C.bentuk === A.bentuk) continue;
    const B = u.f(A);
    const D = u.f(C);
    if (!B || !D || !sah(B) || !sah(D) || samaVisual(A, B) || samaVisual(C, D)) continue;
    // Kunci tunggal: semua perubahan lain yang memetakan A → B harus memberi hasil sama untuk C.
    const ambigu = SEMUA_UBAH.some((t) => {
      const tb = t.f(A);
      if (!tb || !samaVisual(tb, B)) return false;
      const td = t.f(C);
      return !td || !sah(td) || !samaVisual(td, D);
    });
    if (ambigu) continue;
    const calon = [
      C,
      B,
      ...SEMUA_UBAH.map((t) => t.f(C)).filter((k): k is Keadaan => !!k && !samaVisual(k, D)),
    ];
    return {
      tata: "analogi",
      panel: [A, B, C, null],
      benar: D,
      calon: calon.slice(0, 2).concat(acakUrutan(calon.slice(2), a.r).slice(0, 4)),
      aturan: [`Dari gambar 1 ke gambar 2, gambar ${u.nama}.`],
      pembuka: "Cari perubahan yang mengubah gambar 1 menjadi gambar 2.",
      penutup: (j) => `Terapkan perubahan yang sama pada gambar 3: ${j}.`,
      sederhana: "lakukan perubahan yang sama pada gambar 3",
    };
  }
  throw new Error("generator figural: analogi tidak menemukan pasangan yang tidak ambigu");
}

// ─── Penalaran matriks ──────────────────────────────────────────────────────
function matriks(a: Acak, kesulitan: KesulitanFigural): Rancangan {
  const S = acakUrutan(BENTUK_DIAM, a.r).slice(0, 3) as Bentuk[];
  const isi = isiAcak(a);
  const lawan = isi === "kosong" ? "terisi" : "kosong";
  const J = acakUrutan([1, 2, 3], a.r);
  const nama = (b: Bentuk) => namaBentuk(b);
  let sel: (r: number, c: number) => Keadaan;
  let aturan: string[];

  if (kesulitan === "mudah") {
    const perBaris = a.r() < 0.5;
    sel = (r, c) => ({ ...keadaan(S[perBaris ? r : c], isi), jumlah: J[perBaris ? c : r] });
    aturan = perBaris
      ? [
          `Setiap baris memakai satu bentuk: baris 1 ${nama(S[0])}, baris 2 ${nama(S[1])}, baris 3 ${nama(S[2])}.`,
          `Jumlah bentuk pada kolom 1, 2, 3 berturut-turut ${J.join(", ")}.`,
        ]
      : [
          `Setiap kolom memakai satu bentuk: kolom 1 ${nama(S[0])}, kolom 2 ${nama(S[1])}, kolom 3 ${nama(S[2])}.`,
          `Jumlah bentuk pada baris 1, 2, 3 berturut-turut ${J.join(", ")}.`,
        ];
  } else if (kesulitan === "sedang") {
    const geser = a.pilih([1, 2]);
    sel = (r, c) => ({ ...keadaan(S[(c + geser * r) % 3], isi), jumlah: J[c] });
    aturan = [
      `Setiap baris dan setiap kolom memuat ${nama(S[0])}, ${nama(S[1])}, dan ${nama(S[2])} masing-masing satu kali.`,
      `Jumlah bentuk pada kolom 1, 2, 3 berturut-turut ${J.join(", ")}.`,
    ];
  } else {
    const g1 = a.pilih([1, 2]);
    const g2 = 3 - g1;
    sel = (r, c) => ({
      ...keadaan(S[(c + g1 * r) % 3], (r + c) % 2 === 0 ? isi : lawan),
      jumlah: J[(c + g2 * r) % 3],
    });
    aturan = [
      `Setiap baris dan setiap kolom memuat ${nama(S[0])}, ${nama(S[1])}, dan ${nama(S[2])} masing-masing satu kali.`,
      "Setiap baris dan setiap kolom memuat jumlah 1, 2, dan 3 masing-masing satu kali.",
      `Isi berselang-seling seperti papan catur; pojok kiri atas ${isi}.`,
    ];
  }
  const panel: (Keadaan | null)[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) panel.push(sel(r, c));
  const benar = panel[8]!;
  panel[8] = null;
  return {
    tata: "matriks",
    panel,
    benar,
    calon: [
      sel(2, 1),
      sel(1, 2),
      ...S.filter((b) => b !== benar.bentuk).map((b) => ({ ...benar, bentuk: b })),
      { ...benar, jumlah: benar.jumlah === 3 ? 2 : benar.jumlah + 1 },
      balikIsi(benar),
    ],
    aturan,
    pembuka: "Periksa pola tiap baris dan tiap kolom.",
    penutup: (j) => `Kotak baris 3 kolom 3 harus berisi: ${j}.`,
    sederhana: "isi kotak terakhir agar pola baris dan kolomnya tetap sama",
  };
}

// ─── Antarmuka ──────────────────────────────────────────────────────────────
const PERTANYAAN: Record<GeneratorFigural, string> = {
  serial:
    "Perhatikan deret gambar berikut. Gambar manakah yang tepat untuk mengisi tanda tanya pada urutan ke-5?",
  analogi:
    "Gambar 1 berhubungan dengan gambar 2. Dengan hubungan yang sama, gambar 3 berhubungan dengan gambar manakah?",
  "penalaran-matriks":
    "Perhatikan susunan gambar 3 × 3 berikut. Gambar manakah yang tepat untuk mengisi kotak bertanda tanya?",
};

export function buatSoalFigural(
  generator: GeneratorFigural,
  seed: number,
  kesulitan: KesulitanFigural,
): SoalFigural {
  const a = acakDari(seed);
  const r =
    generator === "serial"
      ? serial(a, kesulitan)
      : generator === "analogi"
        ? analogi(a, kesulitan)
        : matriks(a, kesulitan);
  const { opsi, kunci } = susunOpsi(a, r.benar, r.calon);
  const jawab = teksAlternatif(r.benar);
  const kecil = (s: string) => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "");
  return {
    pertanyaan: PERTANYAAN[generator],
    tampilan: { tata: r.tata, panel: r.panel, opsi },
    kunci,
    opsiTeks: opsi.map(teksAlternatif),
    aturan: r.aturan,
    pembahasan: {
      langkah: [r.pembuka, ...r.aturan, `${r.penutup(jawab)} Jawaban: ${kunci}.`],
      trik: "Periksa satu ciri dulu (bentuk, arah, jumlah, isi, atau posisi titik), lalu coret opsi yang tidak sesuai dengan ciri itu.",
    },
    versiSederhana: `Polanya: ${r.aturan.map(kecil).join("; ")}. Jadi, ${r.sederhana}.`,
  };
}
