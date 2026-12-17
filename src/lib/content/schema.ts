/**
 * Skema Zod untuk berkas di `content/`. Satu-satunya sumber skema konten
 * (dipakai validator, impor, dan seed). Skema soal/materi/jabatan ditambahkan di T-03.
 */
import { z } from "zod";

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
