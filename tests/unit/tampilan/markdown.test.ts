import { describe, expect, it } from "vitest";
import { adaHtmlMentah, uraiInline, uraiMarkdown } from "@/lib/tampilan/markdown";

describe("uraiInline", () => {
  it("teks biasa", () => {
    expect(uraiInline("halo")).toEqual([{ t: "teks", v: "halo" }]);
  });
  it("tebal, miring, kode, dan tebal bersarang miring", () => {
    expect(uraiInline("a **b** *c* `x*2` **d *e* f**")).toEqual([
      { t: "teks", v: "a " },
      { t: "tebal", isi: [{ t: "teks", v: "b" }] },
      { t: "teks", v: " " },
      { t: "miring", isi: [{ t: "teks", v: "c" }] },
      { t: "teks", v: " " },
      { t: "kode", v: "x*2" },
      { t: "teks", v: " " },
      {
        t: "tebal",
        isi: [
          { t: "teks", v: "d " },
          { t: "miring", isi: [{ t: "teks", v: "e" }] },
          { t: "teks", v: " f" },
        ],
      },
    ]);
  });
  it("bintang tunggal tanpa pasangan dan perkalian berspasi tetap teks", () => {
    expect(uraiInline("3 * 4 = 12")).toEqual([{ t: "teks", v: "3 * 4 = 12" }]);
    expect(uraiInline("a*b")).toEqual([{ t: "teks", v: "a*b" }]);
  });
  it("HTML tetap berupa teks", () => {
    expect(uraiInline("<script>alert(1)</script>")).toEqual([
      { t: "teks", v: "<script>alert(1)</script>" },
    ]);
  });
});

describe("uraiMarkdown", () => {
  it("judul: # dan ## → 2, ### ke atas → 3", () => {
    const b = uraiMarkdown("# A\n## B\n### C\n#### D");
    expect(b.map((x) => (x.t === "judul" ? x.level : 0))).toEqual([2, 2, 3, 3]);
  });

  it("paragraf menggabungkan baris; baris kosong memisahkan", () => {
    expect(uraiMarkdown("satu\ndua\n\ntiga")).toEqual([
      { t: "paragraf", isi: [{ t: "teks", v: "satu dua" }] },
      { t: "paragraf", isi: [{ t: "teks", v: "tiga" }] },
    ]);
  });

  it("daftar tak berurut, berurut, dan baris lanjutan", () => {
    const b = uraiMarkdown("- a\n* b\n  lanjut\n1. x\n2) y\n\nteks");
    expect(b).toEqual([
      {
        t: "daftar",
        urut: false,
        butir: [[{ t: "teks", v: "a" }], [{ t: "teks", v: "b lanjut" }]],
      },
      { t: "daftar", urut: true, butir: [[{ t: "teks", v: "x" }], [{ t: "teks", v: "y" }]] },
      { t: "paragraf", isi: [{ t: "teks", v: "teks" }] },
    ]);
  });

  it("baris tanpa indentasi setelah daftar menjadi paragraf baru", () => {
    const b = uraiMarkdown("- a\nparagraf");
    expect(b.map((x) => x.t)).toEqual(["daftar", "paragraf"]);
  });

  it("kutipan multi-baris", () => {
    expect(uraiMarkdown("> **Ingat:** a\n> b")).toEqual([
      {
        t: "kutipan",
        isi: [
          { t: "tebal", isi: [{ t: "teks", v: "Ingat:" }] },
          { t: "teks", v: " a b" },
        ],
      },
    ]);
  });

  it("tabel: kepala, baris, kolom dirapikan, pipa ter-escape", () => {
    const b = uraiMarkdown(
      "| Pola | Contoh |\n|---|:---:|\n| tambah | 2, 4 |\n| a \\| b |\n\nsetelah",
    );
    expect(b[0]).toEqual({
      t: "tabel",
      kepala: [[{ t: "teks", v: "Pola" }], [{ t: "teks", v: "Contoh" }]],
      baris: [
        [[{ t: "teks", v: "tambah" }], [{ t: "teks", v: "2, 4" }]],
        [[{ t: "teks", v: "a | b" }], []],
      ],
    });
    expect(b[1].t).toBe("paragraf");
  });

  it("baris berawalan | tanpa pemisah bukan tabel", () => {
    expect(uraiMarkdown("| bukan tabel |")[0].t).toBe("paragraf");
  });

  it("CRLF dan teks kosong", () => {
    expect(uraiMarkdown("a\r\nb")).toHaveLength(1);
    expect(uraiMarkdown("")).toEqual([]);
  });
});

describe("adaHtmlMentah", () => {
  it.each(["<b>x</b>", "a<br>b", "<br/>", '<img src="x" onerror="y">', "<script>", "<!-- c -->"])(
    "menolak %s",
    (s) => expect(adaHtmlMentah(s)).toBe(true),
  );
  it.each(["x < y dan y > z", "a <= b", "1 < 2", "panah ->", "**tebal**"])("menerima %s", (s) =>
    expect(adaHtmlMentah(s)).toBe(false),
  );
});
