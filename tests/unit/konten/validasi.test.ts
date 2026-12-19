import { describe, expect, it } from "vitest";
import { validasiKonten } from "@/lib/content/validasi";
import { batch, kisiKisiUji, soalTiu, soalTkp } from "../../bantuan/pabrik-soal";

const jalankan = (
  soal: { path: string; data: unknown }[],
  extra: Partial<Parameters<typeof validasiKonten>[0]> = {},
) => validasiKonten({ kisiKisi: kisiKisiUji, soal, materi: [], jabatan: [], ...extra });

const aturan = (lap: ReturnType<typeof jalankan>, tingkat: "galat" | "bendera") =>
  lap.temuan.filter((t) => t.tingkat === tingkat).map((t) => `${t.id ?? "-"}:${t.aturan}`);

describe("validasiKonten", () => {
  it("konten valid lolos tanpa galat", () => {
    const lap = jalankan([{ path: "a.json", data: batch([soalTiu(), soalTkp()]) }]);
    expect(aturan(lap, "galat")).toEqual([]);
    expect(lap.soal.map((s) => s.soal.id)).toEqual(["tiu-deret-1", "tkp-pelayanan-1"]);
  });

  it("galat skema menyebut berkas dan path", () => {
    const lap = jalankan([{ path: "rusak.json", data: batch([soalTiu({ kunci: "Z" })]) }]);
    expect(lap.temuan[0]).toMatchObject({
      tingkat: "galat",
      berkas: "rusak.json",
      aturan: "skema",
    });
    expect(lap.temuan[0].pesan).toMatch(/^soal\.0\.kunci/);
  });

  it("ID ganda antar-berkas ditolak", () => {
    const lap = jalankan([
      { path: "a.json", data: batch([soalTiu()], { batch: "a" }) },
      {
        path: "b.json",
        data: batch([soalTiu({ pertanyaan: "Lain sama sekali 1, 3, 7, 15" })], { batch: "b" }),
      },
    ]);
    expect(aturan(lap, "galat")).toContain("tiu-deret-1:id-ganda");
  });

  it("topik dan subtopik harus terdaftar; subtopik draf diberi bendera", () => {
    const lap = jalankan([
      {
        path: "a.json",
        data: batch([
          soalTiu({ id: "s1", topik: "tidak-ada" }),
          soalTiu({ id: "s2", subtopik: "belum-ada", pertanyaan: "Deret 1, 4, 9, 16, ..." }),
          soalTiu({ id: "s3", subtopik: "deret-fibonacci", pertanyaan: "Deret 3, 6, 12, 24, ..." }),
        ]),
      },
    ]);
    expect(aturan(lap, "galat")).toEqual(["s1:topik-tidak-ada", "s2:subtopik-tidak-terdaftar"]);
    expect(aturan(lap, "bendera")).toContain("s3:subtopik-draf");
    expect(lap.bendera.get("s3")).toContain("subtopik-draf");
  });

  it("kunci yang bertentangan dengan hitungan kode ditolak", () => {
    const lap = jalankan([{ path: "a.json", data: batch([soalTiu({ kunci: "A" })]) }]);
    expect(aturan(lap, "galat")).toEqual(["tiu-deret-1:hitung"]);
    expect(lap.soal).toHaveLength(0);
  });

  it("hasil /periksa-soal yang berbeda dan soal belum diperiksa diberi bendera", () => {
    const lap = jalankan([
      {
        path: "a.json",
        data: batch([
          soalTkp({ id: "t1", periksa: undefined }),
          soalTiu({ id: "t2", periksa: { hasil: "beda", jawabanAi: "C", tanggal: "2026-12-18" } }),
        ]),
      },
    ]);
    expect(aturan(lap, "bendera")).toEqual(["t1:belum-diperiksa", "t2:periksa-beda"]);
  });

  it("soal nyaris identik di topik yang sama ditolak, yang mirip diberi bendera", () => {
    const dasar =
      "Seorang pegawai menerima keluhan warga tentang antrean panjang di loket pelayanan kelurahan";
    const lap = jalankan([
      {
        path: "a.json",
        data: batch([
          soalTkp({ id: "k1", pertanyaan: dasar }),
          soalTkp({ id: "k2", pertanyaan: dasar + "." }),
          soalTkp({
            id: "k3",
            pertanyaan: dasar.replace("kelurahan", "kecamatan pada hari Senin"),
          }),
        ]),
      },
    ]);
    expect(aturan(lap, "galat")).toContain("k2:mirip-tolak");
    expect(lap.soal.map((s) => s.soal.id)).not.toContain("k2");
    expect(lap.bendera.get("k3")).toContain("mirip");
  });

  it("soal SKB butuh jabatan.json yang valid", () => {
    const skb = soalTiu({
      id: "skb-1",
      subtes: "SKB",
      topik: undefined,
      jabatan: "pranata-komputer-ap",
      hitung: undefined,
    });
    const tanpa = jalankan([{ path: "s.json", data: batch([skb]) }]);
    expect(aturan(tanpa, "galat")).toEqual(["skb-1:jabatan-tidak-ada"]);

    const dengan = jalankan([{ path: "s.json", data: batch([skb]) }], {
      jabatan: [
        {
          path: "content/skb/pranata-komputer-ap/jabatan.json",
          data: {
            slug: "pranata-komputer-ap",
            nama: "Pranata Komputer Ahli Pertama",
            uraian: "Melaksanakan kegiatan teknologi informasi berbasis komputer.",
            kompetensi: ["Jaringan komputer"],
            dominanHitung: false,
            sumber: ["Peraturan jabatan fungsional terkait"],
          },
        },
      ],
    });
    expect(aturan(dengan, "galat")).toEqual([]);
  });
});

describe("validasi materi", () => {
  const materi = (
    o: Record<string, unknown> = {},
    path = "content/materi/TIU/deret-angka.json",
  ) => ({
    path,
    data: {
      subtes: "TIU",
      topik: "deret-angka",
      dibuat: { alat: "claude-code", model: "uji", tanggal: "2026-12-19" },
      ringkasan: "## Konsep\n\nCari **selisih**.",
      versiSederhana: "Lihat jaraknya.",
      kartu: [{ id: "kartu-tiu-deret-angka-01", depan: "Aritmetika?", belakang: "Selisih tetap." }],
      ...o,
    },
  });
  const galatMateri = (m: ReturnType<typeof materi>) =>
    jalankan([], { materi: [m] }).temuan.map((t) => t.aturan);

  it("materi valid lolos", () => {
    const lap = jalankan([], { materi: [materi()] });
    expect(lap.temuan).toEqual([]);
    expect(lap.materi).toHaveLength(1);
  });
  it("HTML mentah di ringkasan, versi sederhana, atau kartu ditolak", () => {
    expect(galatMateri(materi({ ringkasan: "a<br>b" }))).toEqual(["html-mentah"]);
    expect(galatMateri(materi({ versiSederhana: "<script>x</script>" }))).toEqual(["html-mentah"]);
    expect(
      galatMateri(materi({ kartu: [{ id: "kartu-x-01", depan: "<b>a</b>", belakang: "b" }] })),
    ).toEqual(["html-mentah"]);
    expect(jalankan([], { materi: [materi({ ringkasan: "<i>x</i>" })] }).materi).toEqual([]);
  });
  it("berkas harus di content/materi/<subtes>/<topik>.json", () => {
    expect(galatMateri(materi({}, "content/materi/TIU/lain.json"))).toEqual(["lokasi"]);
  });
  it("topik tidak ada di kisi-kisi ditolak", () => {
    expect(
      galatMateri(materi({ topik: "tidak-ada" }, "content/materi/TIU/tidak-ada.json")),
    ).toEqual(["topik-tidak-ada"]);
  });
});
