/**
 * Skema Zod untuk berkas di `content/`. Satu-satunya sumber skema konten
 * (dipakai validator, impor, dan seed). Skema soal/materi/jabatan ditambahkan di T-03.
 */
import { z } from "zod";
import { BENTUK, GENERATOR_FIGURAL } from "@/lib/figural/model";

export const kodeSubtes = z.enum(["TWK", "TIU", "TKP", "SKB"]);
export type KodeSubtes = z.infer<typeof kodeSubtes>;

const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug harus huruf kecil-dengan-tanda-hubung");

export const kisiKisiSchema = z
  .object({
    acuan: z.object({
      peraturan: z.string().min(1),
      tentang: z.string().min(1),
      ditetapkan: z.iso.date(),
      sumber: z.string().min(1),
      berkas: z.string().min(1),
    }),
    subtes: z
      .array(
        z.object({
          kode: kodeSubtes,
          nama: z.string().min(1),
          urutan: z.number().int().positive(),
        }),
      )
      .min(1),
    topik: z
      .array(
        z.object({
          subtes: kodeSubtes,
          kelompok: z.enum(["verbal", "numerik", "figural"]).optional(),
          slug,
          nama: z.string().min(1),
          acuan: z.string().min(1),
          tujuan: z.string().min(1),
        }),
      )
      .min(1),
    /** Subtopik turunan (bukan teks resmi); `draf` sampai disetujui admin. */
    subtopik: z
      .array(
        z.object({
          subtes: kodeSubtes,
          topik: slug,
          slug,
          nama: z.string().min(1),
          status: z.enum(["draf", "disetujui"]),
        }),
      )
      .default([]),
  })
  .superRefine((data, ctx) => {
    const kodeAda = new Set(data.subtes.map((s) => s.kode));
    const kunci = new Set<string>();
    data.topik.forEach((t, i) => {
      if (!kodeAda.has(t.subtes)) {
        ctx.addIssue({
          code: "custom",
          path: ["topik", i, "subtes"],
          message: `subtes ${t.subtes} tidak terdaftar`,
        });
      }
      const k = `${t.subtes}/${t.slug}`;
      if (kunci.has(k)) {
        ctx.addIssue({ code: "custom", path: ["topik", i, "slug"], message: `topik ganda: ${k}` });
      }
      kunci.add(k);
      if (t.subtes === "TIU" && !t.kelompok) {
        ctx.addIssue({
          code: "custom",
          path: ["topik", i, "kelompok"],
          message: "topik TIU wajib punya kelompok",
        });
      }
    });
    // Slug subtopik unik per subtes dan tidak boleh sama dengan slug topik (indeks DB topik_subtes_slug_uq).
    const slugSubtes = new Set(data.topik.map((t) => `${t.subtes}/${t.slug}`));
    data.subtopik.forEach((st, i) => {
      if (!kunci.has(`${st.subtes}/${st.topik}`)) {
        ctx.addIssue({
          code: "custom",
          path: ["subtopik", i, "topik"],
          message: `topik induk ${st.subtes}/${st.topik} tidak ada`,
        });
      }
      const k = `${st.subtes}/${st.slug}`;
      if (slugSubtes.has(k)) {
        ctx.addIssue({
          code: "custom",
          path: ["subtopik", i, "slug"],
          message: `slug ${k} sudah dipakai topik/subtopik lain di subtes yang sama`,
        });
      }
      slugSubtes.add(k);
    });
  });
export type KisiKisi = z.infer<typeof kisiKisiSchema>;

const nilai = z.number().int().min(0);
const bobotBenarSalah = z.object({ benar: nilai, salah: nilai, kosong: nilai });

export const skemaAmbangBatasSchema = z.object({
  kode: slug,
  nama: z.string().min(1),
  acuan: z.string().min(1),
  minimum: z
    .object({ TWK: nilai, TIU: nilai, TKP: nilai, total: nilai })
    .partial()
    .refine((m) => Object.keys(m).length > 0, "minimal satu syarat"),
});
export type SkemaAmbangBatas = z.infer<typeof skemaAmbangBatasSchema>;

export const pengaturanSkdSchema = z
  .object({
    acuan: z.string().min(1),
    durasiMenit: z.number().int().positive(),
    durasiMenitDisabilitasNetra: z.number().int().positive(),
    komposisi: z.object({ TWK: nilai, TIU: nilai, TKP: nilai }),
    bobot: z.object({
      TWK: bobotBenarSalah,
      TIU: bobotBenarSalah,
      TKP: z.object({ min: nilai, max: nilai, kosong: nilai }),
    }),
    nilaiMaksimum: z.object({ TWK: nilai, TIU: nilai, TKP: nilai, total: nilai }),
    skemaAmbangBatas: z.array(skemaAmbangBatasSchema).min(1),
    catatan: z.string().optional(),
  })
  .superRefine((s, ctx) => {
    // Nilai maksimum harus konsisten dengan komposisi × bobot tertinggi.
    const harapan = {
      TWK: s.komposisi.TWK * s.bobot.TWK.benar,
      TIU: s.komposisi.TIU * s.bobot.TIU.benar,
      TKP: s.komposisi.TKP * s.bobot.TKP.max,
    };
    for (const k of ["TWK", "TIU", "TKP"] as const) {
      if (s.nilaiMaksimum[k] !== harapan[k]) {
        ctx.addIssue({
          code: "custom",
          path: ["nilaiMaksimum", k],
          message: `harus ${harapan[k]}`,
        });
      }
    }
    const total = harapan.TWK + harapan.TIU + harapan.TKP;
    if (s.nilaiMaksimum.total !== total) {
      ctx.addIssue({ code: "custom", path: ["nilaiMaksimum", "total"], message: `harus ${total}` });
    }
  });
export type PengaturanSkd = z.infer<typeof pengaturanSkdSchema>;

export const pengaturanSkbSchema = z.object({
  acuan: z.string().min(1),
  durasiMenit: z.number().int().positive(),
  durasiMenitDisabilitasNetra: z.number().int().positive(),
  jumlahSoalDominanHitung: z.number().int().positive(),
  jumlahSoalLainnya: z.number().int().positive(),
  bobot: bobotBenarSalah,
});
export type PengaturanSkb = z.infer<typeof pengaturanSkbSchema>;

export const pengaturanSimulasiSchema = z.object({
  campuranKesulitan: z
    .object({ mudah: z.number().min(0), sedang: z.number().min(0), sulit: z.number().min(0) })
    .refine((c) => Math.abs(c.mudah + c.sedang + c.sulit - 1) < 1e-9, "jumlah campuran harus 1"),
  toleransiAutosaveDetik: z.number().int().min(0),
});
export type PengaturanSimulasi = z.infer<typeof pengaturanSimulasiSchema>;

export const pengaturanSeleksiSchema = z.object({
  acuan: z.string().min(1),
  skd: pengaturanSkdSchema,
  skb: pengaturanSkbSchema,
  simulasi: pengaturanSimulasiSchema,
});
export type PengaturanSeleksi = z.infer<typeof pengaturanSeleksiSchema>;

// ─── Soal ────────────────────────────────────────────────────────────────────
export const KUNCI_OPSI = ["A", "B", "C", "D", "E"] as const;
export const kunciOpsi = z.enum(KUNCI_OPSI);
export type KunciOpsi = z.infer<typeof kunciOpsi>;

const idKonten = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "id harus huruf kecil, angka, dan tanda hubung")
  .max(80);

/**
 * Data untuk verifikasi jawaban oleh kode (opsional, TIU numerik).
 * - deret: `aturan` dihitung dengan x = suku sebelumnya, y = dua suku sebelumnya, n = urutan suku (1..).
 *   Bila `aturan` berupa daftar, aturan ke-i dipakai bergiliran (untuk deret selang-seling).
 *   Suku yang diminta = suku berikutnya setelah `suku`.
 * - ekspresi: nilai `ekspresi` harus sama dengan angka pada opsi kunci.
 * - perbandingan: hubungan nilai `x` dan `y` harus sama dengan opsi kunci ("X > Y", "X < Y", "X = Y").
 */
export const hitungSchema = z.discriminatedUnion("jenis", [
  z.object({
    jenis: z.literal("deret"),
    suku: z.array(z.number()).min(3),
    aturan: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
    mulaiDari: z.number().int().min(2).default(2),
  }),
  z.object({ jenis: z.literal("ekspresi"), ekspresi: z.string().min(1) }),
  z.object({ jenis: z.literal("perbandingan"), x: z.string().min(1), y: z.string().min(1) }),
]);
export type Hitung = z.infer<typeof hitungSchema>;

export const opsiSchema = z.object({
  k: kunciOpsi,
  teks: z.string().trim().min(1),
  bobot: z.number().int().min(1).max(5).optional(),
});

export const pembahasanSchema = z.object({
  langkah: z.array(z.string().trim().min(1)).min(1, "pembahasan.langkah minimal 1 butir"),
  rumusCepat: z.string().trim().min(1).nullish(),
  trik: z.string().trim().min(1).nullish(),
  alasanBobot: z.partialRecord(kunciOpsi, z.string().trim().min(1)).nullish(),
});

type IsiSoalDasar = {
  subtes: z.infer<typeof kodeSubtes>;
  tipe: "pilihan_tunggal" | "tkp_berbobot" | "figural";
  opsi: z.infer<typeof opsiSchema>[];
  kunci?: KunciOpsi | null;
  pembahasan: z.infer<typeof pembahasanSchema>;
};

/** Aturan isi soal yang dipakai bersama oleh berkas konten dan form edit admin. */
function periksaIsiSoal(
  s: IsiSoalDasar,
  masalah: (path: (string | number)[], message: string) => void,
) {
  s.opsi.forEach((o, i) => {
    if (o.k !== KUNCI_OPSI[i]) masalah(["opsi", i, "k"], `opsi ke-${i + 1} harus ${KUNCI_OPSI[i]}`);
  });
  const teks = s.opsi.map((o) => o.teks.toLowerCase().replace(/\s+/g, " "));
  if (new Set(teks).size !== teks.length) masalah(["opsi"], "ada teks opsi yang sama");

  const tkp = s.tipe === "tkp_berbobot";
  if ((s.subtes === "TKP") !== tkp) {
    masalah(["tipe"], "soal TKP harus bertipe tkp_berbobot, dan sebaliknya");
  }
  if (s.tipe === "figural" && s.subtes !== "TIU") masalah(["tipe"], "soal figural hanya untuk TIU");

  if (tkp) {
    if (s.kunci) masalah(["kunci"], "soal TKP tidak memakai kunci; pakai bobot 1–5 per opsi");
    const bobot = s.opsi.map((o) => o.bobot);
    if (bobot.some((b) => b === undefined)) {
      masalah(["opsi"], "setiap opsi TKP wajib punya bobot");
    } else if ([...bobot].sort().join() !== "1,2,3,4,5") {
      masalah(["opsi"], "bobot TKP harus 1, 2, 3, 4, 5 masing-masing tepat sekali");
    }
    for (const k of KUNCI_OPSI) {
      if (!s.pembahasan.alasanBobot?.[k]) {
        masalah(["pembahasan", "alasanBobot", k], `alasan bobot opsi ${k} wajib diisi`);
      }
    }
  } else {
    if (!s.kunci) masalah(["kunci"], "kunci wajib diisi (A–E)");
    if (s.opsi.some((o) => o.bobot !== undefined)) masalah(["opsi"], "bobot hanya untuk soal TKP");
    if (s.pembahasan.alasanBobot)
      masalah(["pembahasan", "alasanBobot"], "alasanBobot hanya untuk TKP");
  }
}

/** Isi soal yang boleh diubah admin di halaman tinjauan (subtes/tipe tetap dari DB). */
export const isiSoalSchema = z
  .object({
    subtes: kodeSubtes,
    tipe: z.enum(["pilihan_tunggal", "tkp_berbobot", "figural"]),
    kesulitan: z.enum(["mudah", "sedang", "sulit"]),
    pertanyaan: z.string().trim().min(1, "pertanyaan wajib diisi"),
    opsi: z.array(opsiSchema).length(5, "opsi harus tepat 5 (A–E)"),
    kunci: kunciOpsi.nullish(),
    pembahasan: pembahasanSchema,
    versiSederhana: z.string().trim().min(1, "versi sederhana wajib diisi"),
  })
  .superRefine((s, ctx) =>
    periksaIsiSoal(s, (path, message) => ctx.addIssue({ code: "custom", path, message })),
  );
export type IsiSoal = z.infer<typeof isiSoalSchema>;

// ─── Figural ────────────────────────────────────────────────────────────────
const keadaanFigural = z.object({
  bentuk: z.enum(BENTUK),
  isi: z.enum(["kosong", "terisi"]),
  rotasi: z.number().int().min(0).max(359),
  jumlah: z.number().int().min(1).max(6),
  titik: z.number().int().min(0).max(7).nullable(),
});
export const tampilanFiguralSchema = z.object({
  tata: z.enum(["deret", "analogi", "matriks"]),
  panel: z.array(keadaanFigural.nullable()).min(4).max(9),
  opsi: z.array(keadaanFigural).length(5),
});
/**
 * Soal figural: parameter generator (`generator`, `versi`, `seed`) + hasilnya (`tampilan`).
 * Validator membangkitkan ulang dari seed; tampilan, kunci, dan teks opsi harus sama persis.
 */
export const figurSchema = z.object({
  generator: z.enum(GENERATOR_FIGURAL),
  versi: z.literal(1),
  seed: z
    .number()
    .int()
    .min(0)
    .max(2 ** 32 - 1),
  tampilan: tampilanFiguralSchema,
});
export type FigurKonten = z.infer<typeof figurSchema>;

export const soalSchema = z
  .object({
    id: idKonten,
    subtes: kodeSubtes,
    topik: slug.optional(),
    subtopik: slug.optional(),
    jabatan: slug.optional(),
    kesulitan: z.enum(["mudah", "sedang", "sulit"]),
    tipe: z.enum(["pilihan_tunggal", "tkp_berbobot", "figural"]),
    pertanyaan: z.string().trim().min(1),
    figur: figurSchema.optional(),
    opsi: z.array(opsiSchema).length(5, "opsi harus tepat 5 (A–E)"),
    kunci: kunciOpsi.optional(),
    hitung: hitungSchema.optional(),
    pembahasan: pembahasanSchema,
    versiSederhana: z.string().trim().min(1, "versiSederhana wajib diisi"),
    /** Hasil `/periksa-soal`: AI mengerjakan ulang soal tanpa melihat kunci. */
    periksa: z
      .object({
        hasil: z.enum(["cocok", "beda", "ragu"]),
        jawabanAi: kunciOpsi.optional(),
        catatan: z.string().trim().optional(),
        tanggal: z.iso.date(),
      })
      .optional(),
  })
  .superRefine((s, ctx) => {
    const masalah = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    // Sumber soal: SKB → jabatan; lainnya → topik.
    if (s.subtes === "SKB") {
      if (!s.jabatan) masalah(["jabatan"], "soal SKB wajib punya jabatan");
    } else {
      if (!s.topik) masalah(["topik"], "soal SKD wajib punya topik");
      if (s.jabatan) masalah(["jabatan"], "hanya soal SKB yang punya jabatan");
    }
    if (s.tipe === "figural" && !s.figur) masalah(["figur"], "soal figural wajib punya figur");
    if (s.tipe !== "figural" && s.figur) masalah(["figur"], "hanya soal figural yang punya figur");
    if (s.figur && s.topik !== s.figur.generator)
      masalah(
        ["figur", "generator"],
        `generator ${s.figur.generator} tidak cocok dengan topik ${s.topik}`,
      );
    if (s.tipe === "tkp_berbobot" && s.hitung) masalah(["hitung"], "soal TKP tidak memakai hitung");

    periksaIsiSoal(s, masalah);
  });
export type SoalKonten = z.infer<typeof soalSchema>;

export const batchSoalSchema = z.object({
  batch: idKonten,
  dibuat: z.object({
    alat: z.string().min(1),
    model: z.string().min(1),
    tanggal: z.iso.date(),
  }),
  acuan: z.string().min(1),
  soal: z.array(soalSchema).min(1),
});
export type BatchSoal = z.infer<typeof batchSoalSchema>;

// ─── Materi & kartu ─────────────────────────────────────────────────────────
export const materiSchema = z.object({
  subtes: kodeSubtes.exclude(["SKB"]),
  topik: slug,
  dibuat: z.object({ alat: z.string().min(1), model: z.string().min(1), tanggal: z.iso.date() }),
  ringkasan: z.string().trim().min(1),
  versiSederhana: z.string().trim().min(1),
  kartu: z
    .array(
      z.object({
        id: idKonten,
        depan: z.string().trim().min(1),
        belakang: z.string().trim().min(1),
      }),
    )
    .default([]),
});
export type MateriKonten = z.infer<typeof materiSchema>;

// ─── Jabatan (SKB) ──────────────────────────────────────────────────────────
export const jabatanSchema = z.object({
  slug,
  nama: z.string().trim().min(1),
  uraian: z.string().trim().min(1),
  kompetensi: z.array(z.string().trim().min(1)).min(1),
  dominanHitung: z.boolean(),
  sumber: z.array(z.string().trim().min(1)).min(1, "cantumkan minimal satu sumber publik"),
});
export type JabatanKonten = z.infer<typeof jabatanSchema>;
