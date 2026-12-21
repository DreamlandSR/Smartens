/**
 * Penyusunan pengaturan seleksi dari form admin (fungsi murni). Nilai maksimum dihitung dari
 * komposisi × bobot tertinggi (tidak diisi manual), ambang batas tidak boleh melebihi nilai
 * maksimum, dan hasil akhirnya divalidasi ulang dengan skema konten yang sama dengan seed.
 */
import { z } from "zod";
import {
  pengaturanSkbSchema,
  pengaturanSimulasiSchema,
  pengaturanSkdSchema,
  type PengaturanSkb,
  type PengaturanSimulasi,
  type PengaturanSkd,
} from "@/lib/content/schema";

const kosongJadiUndefined = (v: unknown) =>
  v === "" || v === null || v === undefined ? undefined : v;
const bulat = (min: number, max: number) =>
  z.coerce
    .number({ error: "harus angka" })
    .int("harus bilangan bulat")
    .min(min, `minimal ${min}`)
    .max(max, `maksimal ${max}`);
const opsional = z.preprocess(kosongJadiUndefined, bulat(0, 10_000).optional());
const rujukan = z.string().trim().min(3, "rujukan wajib diisi").max(300);

export const inputPengaturan = z.object({
  peraturan: z.string().trim().min(5, "nama peraturan wajib diisi").max(200),
  catatan: z.preprocess(kosongJadiUndefined, z.string().trim().max(300).optional()),
  skd: z.object({
    acuan: rujukan,
    durasiMenit: bulat(1, 600),
    durasiMenitDisabilitasNetra: bulat(1, 600),
    komposisi: z.object({ TWK: bulat(1, 300), TIU: bulat(1, 300), TKP: bulat(1, 300) }),
    benar: z.object({ TWK: bulat(1, 20), TIU: bulat(1, 20) }),
    tkp: z.object({ min: bulat(0, 20), max: bulat(1, 20) }),
    skema: z.array(
      z.object({ acuan: rujukan, TWK: opsional, TIU: opsional, TKP: opsional, total: opsional }),
    ),
  }),
  skb: z.object({
    acuan: rujukan,
    durasiMenit: bulat(1, 600),
    durasiMenitDisabilitasNetra: bulat(1, 600),
    jumlahSoalDominanHitung: bulat(1, 500),
    jumlahSoalLainnya: bulat(1, 500),
    benar: bulat(1, 20),
  }),
  simulasi: z.object({
    mudah: bulat(0, 100),
    sedang: bulat(0, 100),
    sulit: bulat(0, 100),
    toleransiAutosaveDetik: bulat(0, 300),
  }),
});
export type InputPengaturan = z.input<typeof inputPengaturan>;

export type PengaturanLengkap = {
  skd: PengaturanSkd;
  skb: PengaturanSkb;
  simulasi: PengaturanSimulasi;
};
export type BarisPengaturan = { key: string; value: unknown; acuan: string | null };

export type HasilSusun =
  | { ok: true; baris: BarisPengaturan[]; catatan?: string }
  | { ok: false; galat: Record<string, string> };

/** Bagian nama peraturan dari kolom `acuan` ("<peraturan>, <lampiran>"). */
export function peraturanDari(acuanBaris: string | null, lampiran: string): string {
  if (!acuanBaris) return "";
  const akhir = `, ${lampiran}`;
  return acuanBaris.endsWith(akhir) ? acuanBaris.slice(0, -akhir.length) : acuanBaris;
}

/** Nilai awal form dari pengaturan yang berlaku. */
export function isianAwal(
  p: PengaturanLengkap,
  peraturan: string,
): z.input<typeof inputPengaturan> {
  return {
    peraturan,
    skd: {
      acuan: p.skd.acuan,
      durasiMenit: p.skd.durasiMenit,
      durasiMenitDisabilitasNetra: p.skd.durasiMenitDisabilitasNetra,
      komposisi: { ...p.skd.komposisi },
      benar: { TWK: p.skd.bobot.TWK.benar, TIU: p.skd.bobot.TIU.benar },
      tkp: { min: p.skd.bobot.TKP.min, max: p.skd.bobot.TKP.max },
      skema: p.skd.skemaAmbangBatas.map((s) => ({ acuan: s.acuan, ...s.minimum })),
    },
    skb: {
      acuan: p.skb.acuan,
      durasiMenit: p.skb.durasiMenit,
      durasiMenitDisabilitasNetra: p.skb.durasiMenitDisabilitasNetra,
      jumlahSoalDominanHitung: p.skb.jumlahSoalDominanHitung,
      jumlahSoalLainnya: p.skb.jumlahSoalLainnya,
      benar: p.skb.bobot.benar,
    },
    simulasi: {
      mudah: Math.round(p.simulasi.campuranKesulitan.mudah * 100),
      sedang: Math.round(p.simulasi.campuranKesulitan.sedang * 100),
      sulit: Math.round(p.simulasi.campuranKesulitan.sulit * 100),
      toleransiAutosaveDetik: p.simulasi.toleransiAutosaveDetik,
    },
  };
}

const galatZod = (e: z.ZodError, awalan: (string | number)[] = []) => {
  const g: Record<string, string> = {};
  for (const i of e.issues) g[[...awalan, ...i.path].join(".")] ??= i.message;
  return g;
};

export function susunPengaturan(lama: PengaturanLengkap, raw: unknown): HasilSusun {
  const r = inputPengaturan.safeParse(raw);
  if (!r.success) return { ok: false, galat: galatZod(r.error) };
  const v = r.data;
  const galat: Record<string, string> = {};

  if (v.skd.skema.length !== lama.skd.skemaAmbangBatas.length)
    return { ok: false, galat: { "skd.skema": "jumlah skema ambang batas tidak sesuai" } };
  if (v.skd.tkp.min > v.skd.tkp.max) galat["skd.tkp.min"] = "tidak boleh melebihi bobot tertinggi";
  if (v.simulasi.mudah + v.simulasi.sedang + v.simulasi.sulit !== 100)
    galat["simulasi.mudah"] = "jumlah mudah + sedang + sulit harus 100%";

  const maks = {
    TWK: v.skd.komposisi.TWK * v.skd.benar.TWK,
    TIU: v.skd.komposisi.TIU * v.skd.benar.TIU,
    TKP: v.skd.komposisi.TKP * v.skd.tkp.max,
  };
  const nilaiMaksimum = { ...maks, total: maks.TWK + maks.TIU + maks.TKP };
  const skema = lama.skd.skemaAmbangBatas.map((s, i) => {
    const m = v.skd.skema[i];
    const minimum = Object.fromEntries(
      (["TWK", "TIU", "TKP", "total"] as const)
        .filter((k) => m[k] !== undefined)
        .map((k) => [k, m[k]!]),
    );
    if (Object.keys(minimum).length === 0)
      galat[`skd.skema.${i}.total`] = "isi minimal satu syarat";
    for (const [k, n] of Object.entries(minimum))
      if (n > nilaiMaksimum[k as keyof typeof nilaiMaksimum])
        galat[`skd.skema.${i}.${k}`] =
          `melebihi nilai maksimum ${nilaiMaksimum[k as keyof typeof nilaiMaksimum]}`;
    return { ...s, acuan: m.acuan, minimum };
  });
  if (Object.keys(galat).length) return { ok: false, galat };

  const skd = pengaturanSkdSchema.safeParse({
    ...lama.skd,
    acuan: v.skd.acuan,
    durasiMenit: v.skd.durasiMenit,
    durasiMenitDisabilitasNetra: v.skd.durasiMenitDisabilitasNetra,
    komposisi: v.skd.komposisi,
    bobot: {
      TWK: { ...lama.skd.bobot.TWK, benar: v.skd.benar.TWK },
      TIU: { ...lama.skd.bobot.TIU, benar: v.skd.benar.TIU },
      TKP: { ...lama.skd.bobot.TKP, min: v.skd.tkp.min, max: v.skd.tkp.max },
    },
    nilaiMaksimum,
    skemaAmbangBatas: skema,
  });
  const skb = pengaturanSkbSchema.safeParse({
    ...lama.skb,
    acuan: v.skb.acuan,
    durasiMenit: v.skb.durasiMenit,
    durasiMenitDisabilitasNetra: v.skb.durasiMenitDisabilitasNetra,
    jumlahSoalDominanHitung: v.skb.jumlahSoalDominanHitung,
    jumlahSoalLainnya: v.skb.jumlahSoalLainnya,
    bobot: { ...lama.skb.bobot, benar: v.skb.benar },
  });
  const simulasi = pengaturanSimulasiSchema.safeParse({
    ...lama.simulasi,
    campuranKesulitan: {
      mudah: v.simulasi.mudah / 100,
      sedang: v.simulasi.sedang / 100,
      sulit: v.simulasi.sulit / 100,
    },
    toleransiAutosaveDetik: v.simulasi.toleransiAutosaveDetik,
  });
  if (!skd.success || !skb.success || !simulasi.success)
    return {
      ok: false,
      galat: {
        ...(skd.success ? {} : galatZod(skd.error, ["skd"])),
        ...(skb.success ? {} : galatZod(skb.error, ["skb"])),
        ...(simulasi.success ? {} : galatZod(simulasi.error, ["simulasi"])),
      },
    };

  return {
    ok: true,
    catatan: v.catatan,
    baris: [
      { key: "seleksi.skd", value: skd.data, acuan: `${v.peraturan}, ${skd.data.acuan}` },
      { key: "seleksi.skb", value: skb.data, acuan: `${v.peraturan}, ${skb.data.acuan}` },
      { key: "simulasi", value: simulasi.data, acuan: null },
    ],
  };
}
