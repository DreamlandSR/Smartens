import { describe, expect, it } from "vitest";
import { nilaiPeriksa, tanpaKunci } from "@/lib/content/periksa";
import { soalSchema } from "@/lib/content/schema";
import { soalTiu, soalTkp } from "../../bantuan/pabrik-soal";

const tiu = soalSchema.parse(soalTiu());
const tkp = soalSchema.parse(soalTkp()); // bobot A5 B4 C3 D2 E1
const T = "2026-12-18";

describe("tanpaKunci", () => {
  it("tidak membocorkan kunci, bobot, pembahasan, hitung, atau versi sederhana", () => {
    const teks = JSON.stringify([tanpaKunci(tiu), tanpaKunci(tkp)]);
    for (const terlarang of [
      "kunci",
      "bobot",
      "pembahasan",
      "hitung",
      "versiSederhana",
      "periksa",
    ]) {
      expect(teks).not.toContain(`"${terlarang}"`); // sebagai nama properti
    }
    expect(tanpaKunci(tkp).opsi[0]).toEqual({ k: "A", teks: tkp.opsi[0].teks });
  });
});

describe("nilaiPeriksa", () => {
  it("pilihan tunggal: cocok / beda / ragu", () => {
    expect(nilaiPeriksa(tiu, { id: tiu.id, jawabanAi: "B" }, T)).toMatchObject({ hasil: "cocok" });
    expect(nilaiPeriksa(tiu, { id: tiu.id, jawabanAi: "C" }, T)).toMatchObject({
      hasil: "beda",
      jawabanAi: "C",
    });
    expect(nilaiPeriksa(tiu, { id: tiu.id }, T)).toMatchObject({ hasil: "ragu" });
  });

  it("TKP: terbaik bobot 5 & terburuk bobot 1 → cocok", () => {
    expect(nilaiPeriksa(tkp, { id: tkp.id, urutanAi: ["A", "C", "B", "D", "E"] }, T)).toMatchObject(
      {
        hasil: "cocok",
        jawabanAi: "A",
      },
    );
  });

  it("TKP: meleset satu tingkat → ragu; jauh → beda", () => {
    expect(nilaiPeriksa(tkp, { id: tkp.id, urutanAi: ["B", "A", "C", "E", "D"] }, T).hasil).toBe(
      "ragu",
    );
    expect(nilaiPeriksa(tkp, { id: tkp.id, urutanAi: ["E", "D", "C", "B", "A"] }, T).hasil).toBe(
      "beda",
    );
  });

  it("TKP: urutan tidak lengkap → ragu", () => {
    expect(nilaiPeriksa(tkp, { id: tkp.id, urutanAi: ["A", "B"] }, T).hasil).toBe("ragu");
  });

  it("hasil lolos skema periksa", () => {
    const h = nilaiPeriksa(tiu, { id: tiu.id, jawabanAi: "B" }, T);
    expect(soalSchema.safeParse({ ...soalTiu(), periksa: h }).success).toBe(true);
  });
});
