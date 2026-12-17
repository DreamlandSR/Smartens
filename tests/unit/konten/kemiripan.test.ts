import { describe, expect, it } from "vitest";
import { cariMirip, jaccard, trigram } from "@/lib/content/kemiripan";

describe("kemiripan", () => {
  it("teks identik (beda huruf besar/tanda baca) bernilai 1", () => {
    expect(
      jaccard(trigram("Ibu kota Indonesia adalah?"), trigram("ibu  kota indonesia adalah")),
    ).toBe(1);
  });

  it("teks berbeda bernilai rendah", () => {
    expect(
      jaccard(trigram("Deret 2, 4, 8, 16"), trigram("Pancasila sebagai dasar negara")),
    ).toBeLessThan(0.2);
  });

  it("hanya membandingkan di dalam kelompok yang sama", () => {
    const teks = "Seorang pegawai menerima keluhan warga tentang antrean panjang di loket";
    const hasil = cariMirip([
      { id: "a", kelompok: "TKP/pelayanan-publik", teks },
      { id: "b", kelompok: "TKP/pelayanan-publik", teks: teks + "." },
      { id: "c", kelompok: "TKP/jejaring-kerja", teks },
    ]);
    expect(hasil).toHaveLength(1);
    expect(hasil[0]).toMatchObject({ a: "a", b: "b" });
    expect(hasil[0].skor).toBeGreaterThan(0.95);
  });
});
