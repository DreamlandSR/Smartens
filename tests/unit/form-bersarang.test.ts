import { describe, expect, it } from "vitest";
import { bentukBersarang } from "@/lib/form-bersarang";

describe("bentukBersarang", () => {
  it("menyusun objek dan larik dari nama bertitik", () => {
    expect(
      bentukBersarang([
        ["peraturan", "Kepmen"],
        ["skd.komposisi.TWK", "30"],
        ["skd.skema.0.acuan", "Lampiran II"],
        ["skd.skema.1.TIU", ""],
        ["$ACTION_ID_x", "abc"],
      ]),
    ).toEqual({
      peraturan: "Kepmen",
      skd: { komposisi: { TWK: "30" }, skema: [{ acuan: "Lampiran II" }, { TIU: "" }] },
    });
  });
  it("mengabaikan nama berbahaya dan nilai bukan teks", () => {
    const o = bentukBersarang([
      ["__proto__.x", "1"],
      ["a.constructor.prototype", "1"],
      ["b", new Blob(["x"]) as unknown as string],
      ["c..d", "1"],
    ]);
    expect(o).toEqual({});
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });
});
