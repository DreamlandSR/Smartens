import { describe, expect, it } from "vitest";
import type { OpsiSoal } from "@/db/schema";
import { pilihSoalLatihan } from "@/lib/latihan/pilih";
import { skorJawaban } from "@/lib/penilaian/skor";
import { tanggalLokal } from "@/lib/latihan/tanggal";

const opsi = (bobot?: number[]): OpsiSoal[] =>
  (["A", "B", "C", "D", "E"] as const).map((k, i) => ({
    k,
    teks: k,
    ...(bobot ? { bobot: bobot[i] } : {}),
  }));

describe("skorJawaban", () => {
  const tiu = { tipe: "pilihan_tunggal" as const, kunci: "C", opsi: opsi() };
  const tkp = { tipe: "tkp_berbobot" as const, kunci: null, opsi: opsi([3, 5, 1, 4, 2]) };
  it("pilihan tunggal: benar 5, salah 0, kosong 0", () => {
    expect(skorJawaban(tiu, "C")).toBe(5);
    expect(skorJawaban(tiu, "A")).toBe(0);
    expect(skorJawaban(tiu, null)).toBe(0);
  });
  it("TKP: bobot opsi, kosong 0", () => {
    expect(skorJawaban(tkp, "B")).toBe(5);
    expect(skorJawaban(tkp, "C")).toBe(1);
    expect(skorJawaban(tkp, null)).toBe(0);
  });
});

describe("pilihSoalLatihan", () => {
  const k = [
    { id: "a", kaliDijawab: 2 },
    { id: "b", kaliDijawab: 0 },
    { id: "c", kaliDijawab: 0 },
    { id: "d", kaliDijawab: 1 },
  ];
  it("kosong → null", () => expect(pilihSoalLatihan([])).toBeNull());
  it("mendahulukan yang belum dijawab, acak di antaranya", () => {
    expect(pilihSoalLatihan(k, [], () => 0)).toBe("b");
    expect(pilihSoalLatihan(k, [], () => 0.99)).toBe("c");
  });
  it("menghindari soal yang baru tampil selama ada pilihan lain", () => {
    expect(pilihSoalLatihan(k, ["b", "c"], () => 0)).toBe("d");
    expect(pilihSoalLatihan([{ id: "x", kaliDijawab: 0 }], ["x"])).toBe("x");
  });
  it("acak() = 1 tidak keluar batas", () => expect(pilihSoalLatihan(k, [], () => 1)).toBe("c"));
});

describe("tanggalLokal", () => {
  const t = new Date("2026-12-17T18:30:00Z"); // 01.30 WIB tanggal 18
  it("mengikuti zona waktu", () => {
    expect(tanggalLokal(t, "Asia/Jakarta")).toBe("2026-12-18");
    expect(tanggalLokal(t, "UTC")).toBe("2026-12-17");
  });
  it("zona tidak dikenal → Asia/Jakarta", () =>
    expect(tanggalLokal(t, "Bukan/Zona")).toBe("2026-12-18"));
});
