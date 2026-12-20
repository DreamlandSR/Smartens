import { describe, expect, it } from "vitest";
import { DAFTAR_LENCANA, lencanaTerpenuhi, type StatistikLencana } from "@/lib/belajar/lencana";

const nol: StatistikLencana = {
  soalDijawab: 0,
  simulasiSelesai: 0,
  lolosAmbangUmum: false,
  streakTerpanjang: 0,
  topikDicoba: 0,
  topikTersedia: 21,
  kartuKotak5: 0,
};

describe("lencana", () => {
  it("minimal 8 lencana dengan kode unik", () => {
    expect(DAFTAR_LENCANA.length).toBeGreaterThanOrEqual(8);
    expect(new Set(DAFTAR_LENCANA.map((l) => l.kode)).size).toBe(DAFTAR_LENCANA.length);
  });
  it("tanpa aktivitas → tidak ada lencana", () => {
    expect(lencanaTerpenuhi(nol)).toEqual([]);
  });
  it("ambang tiap lencana", () => {
    expect(lencanaTerpenuhi({ ...nol, soalDijawab: 99 })).toEqual(["langkah-pertama"]);
    expect(lencanaTerpenuhi({ ...nol, soalDijawab: 100 })).toEqual(["langkah-pertama", "soal-100"]);
    expect(lencanaTerpenuhi({ ...nol, soalDijawab: 500 })).toContain("soal-500");
    expect(lencanaTerpenuhi({ ...nol, simulasiSelesai: 5 })).toEqual([
      "simulasi-pertama",
      "simulasi-5",
    ]);
    expect(lencanaTerpenuhi({ ...nol, lolosAmbangUmum: true })).toEqual(["lolos-ambang-umum"]);
    expect(lencanaTerpenuhi({ ...nol, streakTerpanjang: 6 })).toEqual([]);
    expect(lencanaTerpenuhi({ ...nol, streakTerpanjang: 30 })).toEqual(["streak-7", "streak-30"]);
    expect(lencanaTerpenuhi({ ...nol, topikDicoba: 20 })).toEqual([]);
    expect(lencanaTerpenuhi({ ...nol, topikDicoba: 21 })).toEqual(["semua-topik"]);
    expect(lencanaTerpenuhi({ ...nol, kartuKotak5: 10 })).toEqual(["kartu-mantap"]);
  });
  it("semua topik tidak bisa diraih bila belum ada topik bersoal", () => {
    expect(lencanaTerpenuhi({ ...nol, topikTersedia: 0 })).toEqual([]);
  });
  it("progres dibatasi target", () => {
    const l = DAFTAR_LENCANA.find((x) => x.kode === "soal-100")!;
    expect(l.progres({ ...nol, soalDijawab: 42 })).toEqual({ nilai: 42, target: 100 });
    expect(l.progres({ ...nol, soalDijawab: 420 })).toEqual({ nilai: 100, target: 100 });
  });
});
