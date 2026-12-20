import { describe, expect, it } from "vitest";
import { hitungStreak, streakPengguna } from "@/lib/belajar/streak";

describe("hitungStreak", () => {
  it("tanpa aktivitas", () => {
    expect(hitungStreak([], "2026-12-20")).toEqual({
      saatIni: 0,
      terpanjang: 0,
      aktifHariIni: false,
    });
  });
  it("berturut-turut sampai hari ini", () => {
    expect(hitungStreak(["2026-12-18", "2026-12-19", "2026-12-20"], "2026-12-20")).toEqual({
      saatIni: 3,
      terpanjang: 3,
      aktifHariIni: true,
    });
  });
  it("hari ini belum aktif tetapi kemarin aktif → streak belum putus", () => {
    expect(hitungStreak(["2026-12-18", "2026-12-19"], "2026-12-20")).toEqual({
      saatIni: 2,
      terpanjang: 2,
      aktifHariIni: false,
    });
  });
  it("kemarin kosong → streak saat ini 0, terpanjang tetap", () => {
    expect(
      hitungStreak(["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-18"], "2026-12-20"),
    ).toEqual({
      saatIni: 0,
      terpanjang: 3,
      aktifHariIni: false,
    });
  });
  it("melintasi akhir bulan/tahun; duplikat dan tanggal masa depan diabaikan", () => {
    const t = ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-01", "2027-01-05"];
    expect(hitungStreak(t, "2027-01-01")).toEqual({
      saatIni: 3,
      terpanjang: 3,
      aktifHariIni: true,
    });
  });
  it("29 Februari", () => {
    expect(hitungStreak(["2028-02-28", "2028-02-29", "2028-03-01"], "2028-03-01").saatIni).toBe(3);
  });
});

describe("streak lintas zona waktu", () => {
  const aktif = ["2026-12-18", "2026-12-19"];
  // 19 Des 2026 16.30 UTC = 23.30 WIB (19 Des) = 00.30 WITA dan 01.30 WIT (20 Des)
  const sekarang = new Date("2026-12-19T16:30:00Z");

  it("WIB: masih 19 Des → aktif hari ini, streak 2", () => {
    expect(streakPengguna(aktif, sekarang, "Asia/Jakarta")).toEqual({
      saatIni: 2,
      terpanjang: 2,
      aktifHariIni: true,
    });
  });
  it("WITA/WIT: sudah 20 Des → belum aktif hari ini, streak 2 belum putus", () => {
    for (const zona of ["Asia/Makassar", "Asia/Jayapura"])
      expect(streakPengguna(aktif, sekarang, zona)).toEqual({
        saatIni: 2,
        terpanjang: 2,
        aktifHariIni: false,
      });
  });
  it("WIT dua hari kemudian → streak putus, WIB masih menyambung", () => {
    // 20 Des 15.30 UTC = 22.30 WIB (20 Des) tetapi 00.30 WIT (21 Des)
    const t = new Date("2026-12-20T15:30:00Z");
    expect(streakPengguna(aktif, t, "Asia/Jakarta").saatIni).toBe(2);
    expect(streakPengguna(aktif, t, "Asia/Jayapura").saatIni).toBe(0);
  });
  it("zona tidak dikenal → Asia/Jakarta", () => {
    expect(streakPengguna(aktif, sekarang, "Bulan/Purnama").aktifHariIni).toBe(true);
  });
});
