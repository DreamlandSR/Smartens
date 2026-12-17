import { describe, expect, it } from "vitest";
import { soalSchema } from "@/lib/content/schema";
import { soalTiu, soalTkp } from "../../bantuan/pabrik-soal";

const pesan = (data: unknown) => {
  const r = soalSchema.safeParse(data);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("soalSchema", () => {
  it("menerima soal TIU dan TKP yang valid", () => {
    expect(pesan(soalTiu())).toEqual([]);
    expect(pesan(soalTkp())).toEqual([]);
  });

  it("opsi harus tepat 5 dan berurutan A–E", () => {
    const s = soalTiu();
    expect(pesan({ ...s, opsi: (s.opsi as unknown[]).slice(0, 4) }).join()).toMatch(/tepat 5/);
    const terbalik = [...(s.opsi as { k: string }[])].reverse();
    expect(pesan({ ...s, opsi: terbalik }).join()).toMatch(/opsi ke-1 harus A/);
  });

  it("teks opsi tidak boleh sama", () => {
    const s = soalTiu();
    const opsi = (s.opsi as { k: string; teks: string }[]).map((o) => ({
      ...o,
      teks: o.k === "E" ? "93" : o.teks,
    }));
    expect(pesan({ ...s, opsi }).join()).toMatch(/teks opsi yang sama/);
  });

  it("soal non-TKP wajib punya kunci dan tanpa bobot", () => {
    expect(pesan(soalTiu({ kunci: undefined })).join()).toMatch(/kunci wajib/);
    const s = soalTiu();
    const opsi = (s.opsi as object[]).map((o) => ({ ...o, bobot: 3 }));
    expect(pesan({ ...s, opsi }).join()).toMatch(/bobot hanya untuk soal TKP/);
  });

  it("TKP: bobot 1–5 unik, tanpa kunci, alasan lengkap", () => {
    const s = soalTkp();
    const opsiGanda = (s.opsi as { bobot: number }[]).map((o) => ({
      ...o,
      bobot: o.bobot === 1 ? 2 : o.bobot,
    }));
    expect(pesan({ ...s, opsi: opsiGanda }).join()).toMatch(/masing-masing tepat sekali/);
    expect(pesan(soalTkp({ kunci: "A" })).join()).toMatch(/tidak memakai kunci/);
    expect(
      pesan(soalTkp({ pembahasan: { langkah: ["x"], alasanBobot: { A: "a" } } })).join(),
    ).toMatch(/alasan bobot opsi B/);
  });

  it("subtes TKP harus bertipe tkp_berbobot", () => {
    expect(pesan(soalTkp({ tipe: "pilihan_tunggal", kunci: "A" })).join()).toMatch(/tkp_berbobot/);
  });

  it("SKB wajib jabatan; SKD wajib topik", () => {
    expect(pesan(soalTiu({ subtes: "SKB", topik: undefined })).join()).toMatch(
      /wajib punya jabatan/,
    );
    expect(pesan(soalTiu({ topik: undefined })).join()).toMatch(/wajib punya topik/);
  });

  it("pembahasan dan versi sederhana wajib", () => {
    expect(pesan(soalTiu({ pembahasan: { langkah: [] } })).join()).toMatch(/minimal 1 butir/);
    expect(pesan(soalTiu({ versiSederhana: " " })).join()).toMatch(/versiSederhana wajib/);
  });

  it("ID harus slug", () => {
    expect(pesan(soalTiu({ id: "Soal 1" })).join()).toMatch(/huruf kecil/);
  });
});
