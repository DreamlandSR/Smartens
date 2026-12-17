import { describe, expect, it } from "vitest";
import { periksaHitung } from "@/lib/content/hitung";
import { soalSchema } from "@/lib/content/schema";
import { soalTiu } from "../../bantuan/pabrik-soal";

const periksa = (ubah: Record<string, unknown>) => periksaHitung(soalSchema.parse(soalTiu(ubah)));

const opsi = (...teks: string[]) => teks.map((t, i) => ({ k: "ABCDE"[i], teks: t }));

describe("periksaHitung", () => {
  it("deret: kunci sesuai hasil aturan", () => {
    expect(periksa({})).toEqual({ ok: true, nilai: "95" });
  });

  it("deret: kunci salah terdeteksi", () => {
    const h = periksa({ kunci: "A" });
    expect(h).toMatchObject({ ok: false });
    expect(h && !h.ok && h.pesan).toMatch(/opsi B, bukan kunci A/);
  });

  it("deret: aturan yang tidak cocok dengan suku tertulis ditolak", () => {
    const h = periksa({ hitung: { jenis: "deret", suku: [2, 5, 11, 24, 47], aturan: "2*x+1" } });
    expect(h && !h.ok && h.pesan).toMatch(/suku ke-4/);
  });

  it("deret selang-seling dengan aturan bergiliran", () => {
    // 3, 10, 6, 20, 12, 40, ... → suku ganjil ×2, suku genap ×2 (dibanding dua suku sebelumnya)
    const h = periksa({
      opsi: opsi("24", "80", "36", "48", "18"),
      kunci: "A",
      hitung: { jenis: "deret", suku: [3, 10, 6, 20, 12, 40], aturan: "2*y", mulaiDari: 3 },
    });
    expect(h).toEqual({ ok: true, nilai: "24" });
  });

  it("deret fibonacci memakai x dan y", () => {
    const h = periksa({
      opsi: opsi("13", "21", "11", "12", "15"),
      kunci: "A",
      hitung: { jenis: "deret", suku: [1, 2, 3, 5, 8], aturan: "x+y", mulaiDari: 3 },
    });
    expect(h).toEqual({ ok: true, nilai: "13" });
  });

  it("ekspresi dengan format rupiah", () => {
    const h = periksa({
      opsi: opsi("Rp 105.000", "Rp 95.000", "Rp 100.000", "Rp 110.000", "Rp 90.000"),
      kunci: "A",
      hitung: { jenis: "ekspresi", ekspresi: "(3/4) * 120000 + 15000" },
    });
    expect(h).toEqual({ ok: true, nilai: "105000" });
  });

  it("ekspresi: hasil tidak ada di opsi", () => {
    const h = periksa({ hitung: { jenis: "ekspresi", ekspresi: "1000" } });
    expect(h && !h.ok && h.pesan).toMatch(/tidak ada di opsi/);
  });

  it("perbandingan kuantitatif", () => {
    const base = {
      opsi: opsi("X > Y", "X < Y", "X = Y", "2X = Y", "Tidak dapat ditentukan"),
      hitung: { jenis: "perbandingan", x: "40% * 250", y: "3/8 * 240" },
    };
    expect(periksa({ ...base, kunci: "A" })).toEqual({ ok: true, nilai: "X>Y" });
    expect(periksa({ ...base, kunci: "B" })).toMatchObject({ ok: false });
  });

  it("tanpa blok hitung → tidak diperiksa", () => {
    expect(periksa({ hitung: undefined })).toBeNull();
  });
});
