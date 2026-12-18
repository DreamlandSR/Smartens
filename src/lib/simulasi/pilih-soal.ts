/**
 * Pemilihan soal simulasi (fungsi murni, ARSITEKTUR §5):
 * - kuota tiap subtes dibagi rata ke topik resmi; sisa dibagi bergiliran mulai dari topik acak;
 * - tiap topik memakai campuran kesulitan dari snapshot (pembulatan sisa terbesar);
 * - soal yang belum pernah dilihat pengguna di simulasi didahulukan secara ketat: kekurangan soal
 *   baru di satu kesulitan/topik diisi soal baru dari kesulitan lain, lalu topik lain di subtes
 *   yang sama; soal yang sudah dilihat baru dipakai bila soal baru di subtes itu habis;
 * - bila stok subtes tetap kurang, dilaporkan di `kekurangan` (pengguna diberi tahu sebelum mulai).
 */
import { acakUrutan } from "./acak";

export type Kesulitan = "mudah" | "sedang" | "sulit";
export const KESULITAN: readonly Kesulitan[] = ["mudah", "sedang", "sulit"];
export type Campuran = Record<Kesulitan, number>;

export type KandidatSimulasi = {
  id: string;
  subtes: string;
  topikId: string;
  kesulitan: Kesulitan;
  pernahDilihat: boolean;
};

/** Bagi `total` ke `n` bagian serata mungkin; sisa +1 bergiliran mulai indeks `mulai`. */
export function bagiRata(total: number, n: number, mulai = 0): number[] {
  if (n <= 0) return [];
  const dasar = Math.floor(total / n);
  const hasil = Array.from({ length: n }, () => dasar);
  for (let i = 0; i < total - dasar * n; i++) hasil[(mulai + i) % n]++;
  return hasil;
}

/** Bagi `n` soal menurut campuran kesulitan dengan metode sisa terbesar (jumlah tepat n). */
export function bagiKesulitan(n: number, campuran: Campuran): Record<Kesulitan, number> {
  const jumlahBobot = KESULITAN.reduce((s, k) => s + campuran[k], 0) || 1;
  const mentah = KESULITAN.map((k) => (n * campuran[k]) / jumlahBobot);
  const bulat = mentah.map(Math.floor);
  const urutSisa = KESULITAN.map((_, i) => i).sort(
    (a, b) => mentah[b] - bulat[b] - (mentah[a] - bulat[a]) || a - b,
  );
  const sisa = n - bulat.reduce((a, b) => a + b, 0);
  for (let i = 0; i < sisa; i++) bulat[urutSisa[i % 3]]++;
  return { mudah: bulat[0], sedang: bulat[1], sulit: bulat[2] };
}

export type HasilPemilihan = {
  /** ID soal terpilih, dikelompokkan per subtes sesuai urutan `kuota`, diacak di dalam subtes. */
  soal: string[];
  perSubtes: Record<string, string[]>;
  /** Subtes yang stoknya tidak cukup. */
  kekurangan: { subtes: string; butuh: number; tersedia: number }[];
  /** Topik yang stoknya di bawah kuota (diisi dari topik lain); informatif. */
  topikKurang: { subtes: string; topikId: string; kuota: number; tersedia: number }[];
  cukup: boolean;
};

export function pilihSoalSimulasi(input: {
  kuota: Record<string, number>;
  topik: { id: string; subtes: string }[];
  kandidat: KandidatSimulasi[];
  campuran: Campuran;
  acak: () => number;
}): HasilPemilihan {
  const { kuota, topik, kandidat, campuran, acak } = input;
  // Urutan prioritas dalam satu kelompok: belum dilihat (acak) lalu sudah dilihat (acak).
  const urutPrioritas = (d: KandidatSimulasi[]) => [
    ...acakUrutan(
      d.filter((k) => !k.pernahDilihat),
      acak,
    ),
    ...acakUrutan(
      d.filter((k) => k.pernahDilihat),
      acak,
    ),
  ];

  const hasil: HasilPemilihan = {
    soal: [],
    perSubtes: {},
    kekurangan: [],
    topikKurang: [],
    cukup: true,
  };
  for (const [subtes, butuh] of Object.entries(kuota)) {
    const daftarTopik = topik.filter((t) => t.subtes === subtes);
    const stok = kandidat.filter((k) => k.subtes === subtes);
    const terpakai = new Set<string>();
    const ambil = (dari: KandidatSimulasi[], n: number) => {
      const out: KandidatSimulasi[] = [];
      for (const k of dari) {
        if (out.length >= n) break;
        if (!terpakai.has(k.id)) {
          terpakai.add(k.id);
          out.push(k);
        }
      }
      return out;
    };

    const kuotaTopik = bagiRata(
      butuh,
      daftarTopik.length,
      Math.floor(acak() * Math.max(1, daftarTopik.length)),
    );
    const baru = stok.filter((k) => !k.pernahDilihat);
    const terpilih: KandidatSimulasi[] = [];
    // Tahap 1: soal BARU per topik sesuai kuota & campuran kesulitan (lalu kesulitan lain).
    daftarTopik.forEach((t, i) => {
      const q = kuotaTopik[i];
      const milikTopik = stok.filter((k) => k.topikId === t.id);
      if (milikTopik.length < q)
        hasil.topikKurang.push({ subtes, topikId: t.id, kuota: q, tersedia: milikTopik.length });
      const baruTopik = baru.filter((k) => k.topikId === t.id);
      const target = bagiKesulitan(q, campuran);
      const dariTopik: KandidatSimulasi[] = [];
      for (const k of KESULITAN)
        dariTopik.push(
          ...ambil(
            acakUrutan(
              baruTopik.filter((x) => x.kesulitan === k),
              acak,
            ),
            target[k],
          ),
        );
      dariTopik.push(...ambil(acakUrutan(baruTopik, acak), q - dariTopik.length));
      terpilih.push(...dariTopik);
    });
    // Tahap 2: sisa kuota dari soal baru topik lain, lalu (terakhir) soal yang sudah pernah dilihat.
    terpilih.push(...ambil(urutPrioritas(stok), butuh - terpilih.length));

    if (terpilih.length < butuh) {
      hasil.kekurangan.push({ subtes, butuh, tersedia: stok.length });
      hasil.cukup = false;
    }
    const ids = acakUrutan(terpilih, acak).map((k) => k.id);
    hasil.perSubtes[subtes] = ids;
    hasil.soal.push(...ids);
  }
  return hasil;
}
