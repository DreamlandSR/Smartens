import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pengaturanSeleksiSchema } from "@/lib/content/schema";
import {
  isianAwal,
  peraturanDari,
  susunPengaturan,
  type PengaturanLengkap,
} from "@/lib/penilaian/pengaturan-admin";

const berkas = pengaturanSeleksiSchema.parse(
  JSON.parse(readFileSync("content/pengaturan/seleksi-2026.json", "utf8")),
);
const lama: PengaturanLengkap = { skd: berkas.skd, skb: berkas.skb, simulasi: berkas.simulasi };
const PERATURAN = "Keputusan Menteri PANRB Nomor 674 Tahun 2026";
const awal = () => structuredClone(isianAwal(lama, PERATURAN));
/** Meniru FormData: semua nilai berupa teks. */
const sebagaiTeks = (o: unknown): unknown =>
  Array.isArray(o)
    ? o.map(sebagaiTeks)
    : o && typeof o === "object"
      ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, sebagaiTeks(v)]))
      : o === undefined
        ? ""
        : String(o);

describe("susunPengaturan", () => {
  it("isian awal tanpa perubahan menghasilkan pengaturan yang sama", () => {
    const h = susunPengaturan(lama, sebagaiTeks(awal()));
    if (!h.ok) throw new Error(JSON.stringify(h.galat));
    expect(h.baris.map((b) => b.key)).toEqual(["seleksi.skd", "seleksi.skb", "simulasi"]);
    expect(h.baris[0].value).toEqual(lama.skd);
    expect(h.baris[1].value).toEqual(lama.skb);
    expect(h.baris[2].value).toEqual(lama.simulasi);
    expect(h.baris[0].acuan).toBe(`${PERATURAN}, ${lama.skd.acuan}`);
    expect(h.baris[2].acuan).toBeNull();
  });

  it("nilai maksimum dihitung ulang dari komposisi × bobot", () => {
    const i = awal();
    i.skd.komposisi.TIU = 40;
    const h = susunPengaturan(lama, i);
    if (!h.ok) throw new Error(JSON.stringify(h.galat));
    const skd = h.baris[0].value as PengaturanLengkap["skd"];
    expect(skd.nilaiMaksimum).toEqual({ TWK: 150, TIU: 200, TKP: 225, total: 575 });
  });

  it("syarat kosong dihapus; skema tanpa syarat ditolak", () => {
    const i = awal();
    i.skd.skema[1] = { ...i.skd.skema[1], TIU: undefined };
    const h = susunPengaturan(lama, sebagaiTeks(i));
    if (!h.ok) throw new Error(JSON.stringify(h.galat));
    const skd = h.baris[0].value as PengaturanLengkap["skd"];
    expect(skd.skemaAmbangBatas[1].minimum).toEqual({ total: 311 });

    const j = awal();
    j.skd.skema[0] = { acuan: j.skd.skema[0].acuan };
    expect(susunPengaturan(lama, sebagaiTeks(j))).toEqual({
      ok: false,
      galat: { "skd.skema.0.total": "isi minimal satu syarat" },
    });
  });

  it("ambang batas melebihi nilai maksimum ditolak", () => {
    const i = awal();
    i.skd.skema[0].TWK = 151;
    expect(susunPengaturan(lama, i)).toEqual({
      ok: false,
      galat: { "skd.skema.0.TWK": "melebihi nilai maksimum 150" },
    });
  });

  it("campuran kesulitan harus 100%, bobot TKP min ≤ max, angka harus bulat", () => {
    const i = awal();
    i.simulasi.sulit = 25;
    i.skd.tkp.min = 6;
    const h = susunPengaturan(lama, i);
    expect(h.ok).toBe(false);
    if (h.ok) return;
    expect(h.galat["simulasi.mudah"]).toMatch(/100%/);
    expect(h.galat["skd.tkp.min"]).toMatch(/tidak boleh melebihi/);

    const t = sebagaiTeks(awal()) as { skd: { durasiMenit: string } };
    t.skd.durasiMenit = "seratus";
    const g = susunPengaturan(lama, t);
    expect(g.ok === false && g.galat["skd.durasiMenit"]).toBe("harus angka");
  });

  it("rujukan wajib diisi", () => {
    const i = awal();
    i.skb.acuan = " ";
    const h = susunPengaturan(lama, i);
    expect(h.ok === false && h.galat["skb.acuan"]).toBe("rujukan wajib diisi");
  });
});

describe("peraturanDari", () => {
  it("memisahkan nama peraturan dari lampiran", () => {
    expect(peraturanDari(`${PERATURAN}, Lampiran II`, "Lampiran II")).toBe(PERATURAN);
    expect(peraturanDari("Lain", "Lampiran II")).toBe("Lain");
    expect(peraturanDari(null, "x")).toBe("");
  });
});
