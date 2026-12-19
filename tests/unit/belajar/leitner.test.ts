import { describe, expect, it } from "vitest";
import {
  awalHariLokal,
  jadwalUlas,
  JEDA_HARI,
  kotakBerikutnya,
  tambahHari,
} from "@/lib/belajar/leitner";

describe("kotakBerikutnya", () => {
  it("hafal naik satu kotak; kartu baru ke kotak 1; kotak 5 tetap 5", () => {
    expect(kotakBerikutnya(null, "hafal")).toBe(1);
    expect([1, 2, 3, 4, 5].map((k) => kotakBerikutnya(k, "hafal"))).toEqual([2, 3, 4, 5, 5]);
  });
  it("ulangi selalu kembali ke kotak 1", () => {
    expect([null, 1, 3, 5].map((k) => kotakBerikutnya(k, "ulangi"))).toEqual([1, 1, 1, 1]);
  });
});

describe("tambahHari", () => {
  it("melewati akhir bulan, tahun, dan 29 Februari", () => {
    expect(tambahHari("2026-12-30", 2)).toBe("2027-01-01");
    expect(tambahHari("2028-02-28", 1)).toBe("2028-02-29");
    expect(tambahHari("2027-02-28", 1)).toBe("2027-03-01");
  });
});

describe("awalHariLokal", () => {
  it("00.00 WIB/WITA/WIT dalam UTC", () => {
    expect(awalHariLokal("2026-12-20", "Asia/Jakarta").toISOString()).toBe(
      "2026-12-19T17:00:00.000Z",
    );
    expect(awalHariLokal("2026-12-20", "Asia/Makassar").toISOString()).toBe(
      "2026-12-19T16:00:00.000Z",
    );
    expect(awalHariLokal("2026-12-20", "Asia/Jayapura").toISOString()).toBe(
      "2026-12-19T15:00:00.000Z",
    );
  });
  it("zona tidak dikenal → Asia/Jakarta", () => {
    expect(awalHariLokal("2026-12-20", "Planet/Mars").toISOString()).toBe(
      "2026-12-19T17:00:00.000Z",
    );
  });
});

describe("jadwalUlas", () => {
  // 19 Des 2026 22.30 WIB = 15.30 UTC
  const sekarang = new Date("2026-12-19T15:30:00Z");

  it("jeda 1/2/4/8/16 hari, jatuh tempo pada 00.00 waktu lokal", () => {
    const hasil = [null, 1, 2, 3, 4].map((k) => jadwalUlas(k, "hafal", sekarang, "Asia/Jakarta"));
    expect(hasil.map((h) => h.kotak)).toEqual([1, 2, 3, 4, 5]);
    expect(hasil.map((h) => h.jatuhTempo.toISOString())).toEqual(
      JEDA_HARI.map((j) =>
        awalHariLokal(tambahHari("2026-12-19", j), "Asia/Jakarta").toISOString(),
      ),
    );
    expect(hasil[0].jatuhTempo.toISOString()).toBe("2026-12-19T17:00:00.000Z"); // 20 Des 00.00 WIB
    expect(hasil[4].jatuhTempo.toISOString()).toBe("2027-01-03T17:00:00.000Z"); // 4 Jan 00.00 WIB
  });

  it("kotak 5 yang hafal tetap berjeda 16 hari", () => {
    const h = jadwalUlas(5, "hafal", sekarang, "Asia/Jakarta");
    expect(h.kotak).toBe(5);
    expect(h.jatuhTempo.toISOString()).toBe("2027-01-03T17:00:00.000Z");
  });

  it("tanggal lokal mengikuti zona: 15.30 UTC sudah 20 Des di WIT", () => {
    // 19 Des 15.30 UTC = 20 Des 00.30 WIT → besok = 21 Des 00.00 WIT
    const h = jadwalUlas(null, "hafal", sekarang, "Asia/Jayapura");
    expect(h.jatuhTempo.toISOString()).toBe("2026-12-20T15:00:00.000Z");
  });

  it("ulangi: kotak 1, langsung jatuh tempo", () => {
    expect(jadwalUlas(4, "ulangi", sekarang, "Asia/Jakarta")).toEqual({
      kotak: 1,
      jatuhTempo: sekarang,
    });
  });
});
