import { describe, expect, it } from "vitest";
import seleksiJson from "../../../content/pengaturan/seleksi-2026.json";
import type { OpsiSoal } from "@/db/schema";
import { pengaturanSeleksiSchema } from "@/lib/content/schema";
import {
  evaluasiAmbangBatas,
  nilaiSkb,
  nilaiSkd,
  skorJawaban,
  type JawabanDinilai,
  type SubtesSkd,
} from "@/lib/penilaian/skor";
import { bacaSnapshot } from "@/lib/penilaian/snapshot";

const seleksi = pengaturanSeleksiSchema.parse(seleksiJson);
const { skd, skb } = seleksi;
const HURUF = ["A", "B", "C", "D", "E"] as const;
const opsi = (bobot?: number[]): OpsiSoal[] =>
  HURUF.map((k, i) => ({ k, teks: k, ...(bobot ? { bobot: bobot[i] } : {}) }));

const pg = (pilihan: JawabanDinilai["pilihan"], subtes: SubtesSkd = "TWK") => ({
  subtes,
  tipe: "pilihan_tunggal" as const,
  kunci: "A",
  opsi: opsi(),
  pilihan,
});
const tkp = (pilihan: JawabanDinilai["pilihan"]) => ({
  subtes: "TKP" as const,
  tipe: "tkp_berbobot" as const,
  kunci: null,
  opsi: opsi([5, 4, 3, 2, 1]),
  pilihan,
});
const ulang = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

describe("skorJawaban dengan bobot snapshot", () => {
  it("bobot benar/salah/kosong dari pengaturan dipakai", () => {
    const s = { tipe: "pilihan_tunggal" as const, kunci: "B", opsi: opsi() };
    const b = { benarSalah: { benar: 4, salah: -1, kosong: 0 } };
    expect([skorJawaban(s, "B", b), skorJawaban(s, "A", b), skorJawaban(s, null, b)]).toEqual([
      4, -1, 0,
    ]);
  });
  it("figural dinilai seperti pilihan tunggal", () => {
    expect(skorJawaban({ tipe: "figural", kunci: "E", opsi: opsi() }, "E")).toBe(5);
  });
});

describe("nilaiSkd", () => {
  it("kosong: semua 0, maksimum dari snapshot (550)", () => {
    const h = nilaiSkd([], skd);
    expect(h.total).toBe(0);
    expect(h.maks).toBe(550);
    expect(h.perSubtes.TIU).toMatchObject({ skor: 0, maks: 175, jumlah: 0 });
  });

  it("semua benar / TKP bobot terbaik = 150/175/225 = 550", () => {
    const j = [
      ...ulang(30, () => pg("A", "TWK")),
      ...ulang(35, () => pg("A", "TIU")),
      ...ulang(45, () => tkp("A")),
    ];
    const h = nilaiSkd(j, skd);
    expect([h.perSubtes.TWK.skor, h.perSubtes.TIU.skor, h.perSubtes.TKP.skor, h.total]).toEqual([
      150, 175, 225, 550,
    ]);
    expect(h.perSubtes.TKP.benar).toBe(45);
  });

  it("campuran benar/salah/kosong; TKP kosong 0, bobot terendah 1", () => {
    const j = [pg("A"), pg("B"), pg(null), tkp("E"), tkp(null), tkp("C")];
    const h = nilaiSkd(j, skd);
    expect(h.perSubtes.TWK).toMatchObject({ skor: 5, jumlah: 3, dijawab: 2, kosong: 1, benar: 1 });
    expect(h.perSubtes.TKP).toMatchObject({ skor: 4, jumlah: 3, dijawab: 2, kosong: 1, benar: 0 });
    expect(h.total).toBe(9);
  });
});

describe("nilaiSkb", () => {
  it("80 soal: maks 400; kosong → 0", () => {
    const j = ulang(80, (i) => ({ ...pg(i < 60 ? "A" : i < 70 ? "C" : null) }));
    expect(nilaiSkb(j, skb)).toMatchObject({
      skor: 300,
      maks: 400,
      benar: 60,
      kosong: 10,
      dijawab: 70,
    });
    expect(nilaiSkb([], skb)).toMatchObject({ skor: 0, maks: 0 });
  });
});

describe("evaluasiAmbangBatas (Lampiran II)", () => {
  const ev = (TWK: number, TIU: number, TKP: number, total = TWK + TIU + TKP) =>
    Object.fromEntries(
      evaluasiAmbangBatas({ TWK, TIU, TKP, total }, skd.skemaAmbangBatas).map((s) => [
        s.kode,
        s.memenuhi,
      ]),
    );

  it("umum: tepat 65/80/166 memenuhi; kurang satu langkah di salah satu tidak", () => {
    expect(ev(65, 80, 166).umum).toBe(true);
    expect(ev(60, 80, 166).umum).toBe(false);
    expect(ev(65, 75, 166).umum).toBe(false);
    expect(ev(65, 80, 165).umum).toBe(false);
  });

  it("cum laude/diaspora: total ≥ 311 dan TIU ≥ 85", () => {
    expect(ev(60, 85, 166)["cumlaude-diaspora"]).toBe(true); // 311
    expect(ev(60, 85, 165)["cumlaude-diaspora"]).toBe(false); // 310
    expect(ev(70, 80, 170)["cumlaude-diaspora"]).toBe(false); // TIU 80
  });

  it("disabilitas/Papua: total ≥ 286 dan TIU ≥ 60", () => {
    expect(ev(60, 60, 166)["disabilitas-papua"]).toBe(true); // 286
    expect(ev(60, 60, 165)["disabilitas-papua"]).toBe(false); // 285
    expect(ev(100, 55, 200)["disabilitas-papua"]).toBe(false); // TIU 55
  });

  it("rincian syarat untuk ditampilkan; skor 0 semua tidak memenuhi", () => {
    const [umum, cl] = evaluasiAmbangBatas(
      { TWK: 0, TIU: 0, TKP: 0, total: 0 },
      skd.skemaAmbangBatas,
    );
    expect(umum.syarat.map((s) => s.kunci)).toEqual(["TWK", "TIU", "TKP"]);
    expect(cl.syarat).toEqual([
      { kunci: "TIU", minimum: 85, nilai: 0, terpenuhi: false },
      { kunci: "total", minimum: 311, nilai: 0, terpenuhi: false },
    ]);
    expect(umum.acuan).toMatch(/Lampiran II/);
  });

  it("ambang dari snapshot, bukan angka tetap", () => {
    const longgar = [{ kode: "x", nama: "X", acuan: "uji", minimum: { total: 10 } }];
    expect(evaluasiAmbangBatas({ TWK: 0, TIU: 0, TKP: 10, total: 10 }, longgar)[0].memenuhi).toBe(
      true,
    );
    expect(evaluasiAmbangBatas({ TWK: 0, TIU: 0, TKP: 0, total: 0 }, [])).toEqual([]);
  });
});

describe("bacaSnapshot", () => {
  const baris = [
    { key: "seleksi.skd", value: seleksi.skd },
    { key: "seleksi.skb", value: seleksi.skb },
    { key: "simulasi", value: seleksi.simulasi },
  ];
  it("membaca dan memvalidasi", () => {
    expect(bacaSnapshot(baris).skd.komposisi).toEqual({ TWK: 30, TIU: 35, TKP: 45 });
  });
  it("kunci hilang atau nilai rusak → galat", () => {
    expect(() => bacaSnapshot(baris.slice(1))).toThrow(/seleksi\.skd/);
    const rusak = structuredClone(baris);
    (rusak[0].value as { nilaiMaksimum: { total: number } }).nilaiMaksimum.total = 600;
    expect(() => bacaSnapshot(rusak)).toThrow();
  });
});
