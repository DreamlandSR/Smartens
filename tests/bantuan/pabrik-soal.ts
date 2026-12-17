import type { BatchSoal, KisiKisi, SoalKonten } from "@/lib/content/schema";

type Masukan = Record<string, unknown>;

/** Soal TIU pilihan tunggal yang valid; ubah sebagian lewat `ubah`. */
export function soalTiu(ubah: Masukan = {}): Masukan {
  return {
    id: "tiu-deret-1",
    subtes: "TIU",
    topik: "deret-angka",
    kesulitan: "sedang",
    tipe: "pilihan_tunggal",
    pertanyaan: "Suku berikutnya dari deret 2, 5, 11, 23, 47, ... adalah",
    opsi: [
      { k: "A", teks: "93" },
      { k: "B", teks: "95" },
      { k: "C", teks: "94" },
      { k: "D", teks: "96" },
      { k: "E", teks: "97" },
    ],
    kunci: "B",
    hitung: { jenis: "deret", suku: [2, 5, 11, 23, 47], aturan: "2*x+1" },
    pembahasan: {
      langkah: ["Setiap suku = 2 × suku sebelumnya + 1", "2 × 47 + 1 = 95"],
      rumusCepat: "uₙ = 2uₙ₋₁ + 1",
    },
    versiSederhana: "Kalikan dua lalu tambah satu.",
    periksa: { hasil: "cocok", jawabanAi: "B", tanggal: "2026-12-18" },
    ...ubah,
  };
}

/** Soal TKP berbobot yang valid. */
export function soalTkp(ubah: Masukan = {}): Masukan {
  return {
    id: "tkp-pelayanan-1",
    subtes: "TKP",
    topik: "pelayanan-publik",
    kesulitan: "mudah",
    tipe: "tkp_berbobot",
    pertanyaan: "Seorang warga datang lima menit sebelum loket tutup. Sikap Anda...",
    opsi: [
      { k: "A", teks: "Melayani sampai selesai dengan ramah", bobot: 5 },
      { k: "B", teks: "Melayani tetapi meminta ia bergegas", bobot: 4 },
      { k: "C", teks: "Memberi nomor antrean untuk besok pagi", bobot: 3 },
      { k: "D", teks: "Menyarankan datang lagi besok", bobot: 2 },
      { k: "E", teks: "Menutup loket sesuai jadwal", bobot: 1 },
    ],
    pembahasan: {
      langkah: ["Pelayanan publik menuntut respons cekatan dan tanpa pamrih."],
      alasanBobot: { A: "a", B: "b", C: "c", D: "d", E: "e" },
    },
    versiSederhana: "Pilih yang paling membantu warga.",
    periksa: { hasil: "cocok", tanggal: "2026-12-18" },
    ...ubah,
  };
}

export function batch(soal: Masukan[], ubah: Masukan = {}): Masukan {
  return {
    batch: "batch-uji",
    dibuat: { alat: "claude-code", model: "uji", tanggal: "2026-12-18" },
    acuan: "Kepmen PANRB 674/2026",
    soal,
    ...ubah,
  };
}

export const kisiKisiUji: KisiKisi = {
  acuan: {
    peraturan: "Kepmen PANRB 674/2026",
    tentang: "uji",
    ditetapkan: "2026-11-20",
    sumber: "uji",
    berkas: "uji.pdf",
  },
  subtes: [
    { kode: "TWK", nama: "TWK", urutan: 1 },
    { kode: "TIU", nama: "TIU", urutan: 2 },
    { kode: "TKP", nama: "TKP", urutan: 3 },
    { kode: "SKB", nama: "SKB", urutan: 4 },
  ],
  topik: [
    {
      subtes: "TIU",
      kelompok: "numerik",
      slug: "deret-angka",
      nama: "Deret",
      acuan: "x",
      tujuan: "x",
    },
    { subtes: "TKP", slug: "pelayanan-publik", nama: "Pelayanan", acuan: "x", tujuan: "x" },
  ],
  subtopik: [
    {
      subtes: "TIU",
      topik: "deret-angka",
      slug: "deret-bertingkat",
      nama: "Bertingkat",
      status: "disetujui",
    },
    {
      subtes: "TIU",
      topik: "deret-angka",
      slug: "deret-fibonacci",
      nama: "Fibonacci",
      status: "draf",
    },
  ],
};

export type { BatchSoal, SoalKonten };
