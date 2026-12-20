/**
 * Analisis hasil (US-13): perkembangan skor simulasi SKD dan topik terlemah.
 * Semua fungsi hanya membaca data milik pengguna dari sesi (requireUser).
 */
import { and, desc, eq, gte, inArray, isNotNull } from "drizzle-orm";
import { jawabanLatihan, jawabanSimulasi, sesiSimulasi, soal, topik } from "@/db/schema";
import type { Db } from "@/db/types";
import {
  JENDELA_HARI,
  topikTerlemah as hitungTerlemah,
  type JawabanTopik,
} from "@/lib/belajar/kelemahan";
import { skorJawaban, type HurufOpsi, type SubtesSkd } from "@/lib/penilaian/skor";
import type { Pengguna } from "./akses";

type Aktor = Pick<Pengguna, "id">;
export const SUBTES_ANALISIS: SubtesSkd[] = ["TWK", "TIU", "TKP"];
export const BATAS_RIWAYAT = 10;
/** Skema ambang batas yang digambar sebagai garis di grafik (kode dari pengaturan seleksi). */
export const KODE_SKEMA_UMUM = "umum";

export type TitikSkor = {
  id: string;
  selesaiPada: Date;
  total: number;
  maksTotal: number;
  perSubtes: Record<SubtesSkd, { skor: number; maks: number }>;
  /** Minimum skema umum per subtes saat sesi itu (dari snapshot); null bila tidak ada. */
  ambangUmum: Partial<Record<SubtesSkd, number>>;
  memenuhiUmum: boolean | null;
};

/** Skor simulasi SKD yang sudah selesai, urut lama → baru (maksimal BATAS_RIWAYAT terakhir). */
export async function riwayatSkor(db: Db, aktor: Aktor, batas = BATAS_RIWAYAT) {
  const baris = await db
    .select({ id: sesiSimulasi.id, selesaiPada: sesiSimulasi.selesaiPada, skor: sesiSimulasi.skor })
    .from(sesiSimulasi)
    .where(
      and(
        eq(sesiSimulasi.userId, aktor.id),
        eq(sesiSimulasi.jenis, "skd"),
        eq(sesiSimulasi.status, "selesai"),
        isNotNull(sesiSimulasi.skor),
        isNotNull(sesiSimulasi.selesaiPada),
      ),
    )
    .orderBy(desc(sesiSimulasi.selesaiPada))
    .limit(batas);

  return baris.reverse().map((b): TitikSkor => {
    const s = b.skor!;
    const umum = s.skema.find((k) => k.kode === KODE_SKEMA_UMUM);
    const ambangUmum: TitikSkor["ambangUmum"] = {};
    for (const syarat of umum?.syarat ?? []) {
      if ((SUBTES_ANALISIS as string[]).includes(syarat.kunci))
        ambangUmum[syarat.kunci as SubtesSkd] = syarat.minimum;
    }
    const perSubtes = Object.fromEntries(
      SUBTES_ANALISIS.map((k) => [
        k,
        { skor: s.perSubtes[k]?.skor ?? 0, maks: s.perSubtes[k]?.maks ?? 0 },
      ]),
    ) as TitikSkor["perSubtes"];
    return {
      id: b.id,
      selesaiPada: b.selesaiPada!,
      total: s.total,
      maksTotal: s.maks,
      perSubtes,
      ambangUmum,
      memenuhiUmum: umum ? umum.memenuhi : null,
    };
  });
}

/**
 * Topik terlemah dari jawaban latihan dan jawaban simulasi selesai dalam JENDELA_HARI terakhir.
 * Hanya jawaban yang diisi (simulasi yang dikosongkan tidak dihitung sebagai jawaban).
 */
export async function topikTerlemah(db: Db, aktor: Aktor, sekarang = new Date()) {
  const sejak = new Date(sekarang.getTime() - JENDELA_HARI * 86_400_000);

  const latihan = await db
    .select({ topikId: soal.topikId, skor: jawabanLatihan.skor })
    .from(jawabanLatihan)
    .innerJoin(soal, eq(soal.id, jawabanLatihan.soalId))
    .where(
      and(
        eq(jawabanLatihan.userId, aktor.id),
        gte(jawabanLatihan.dijawabPada, sejak),
        isNotNull(soal.topikId),
      ),
    );

  const simulasi = await db
    .select({
      topikId: soal.topikId,
      pilihan: jawabanSimulasi.pilihan,
      tipe: soal.tipe,
      kunci: soal.kunci,
      opsi: soal.opsi,
    })
    .from(jawabanSimulasi)
    .innerJoin(sesiSimulasi, eq(sesiSimulasi.id, jawabanSimulasi.sesiId))
    .innerJoin(soal, eq(soal.id, jawabanSimulasi.soalId))
    .where(
      and(
        eq(sesiSimulasi.userId, aktor.id),
        eq(sesiSimulasi.status, "selesai"),
        gte(sesiSimulasi.selesaiPada, sejak),
        isNotNull(jawabanSimulasi.pilihan),
        isNotNull(soal.topikId),
      ),
    );

  const jawaban: JawabanTopik[] = [
    ...latihan.map((j) => ({ topikId: j.topikId!, skor: j.skor, maks: 5 })),
    ...simulasi.map((j) => ({
      topikId: j.topikId!,
      skor: skorJawaban(j, j.pilihan as HurufOpsi),
      maks: 5,
    })),
  ];
  const terlemah = hitungTerlemah(jawaban);
  if (!terlemah.length) return [];

  const info = await db
    .select({ topikId: topik.id, nama: topik.nama, slug: topik.slug, subtes: topik.subtesKode })
    .from(topik)
    .where(
      inArray(
        topik.id,
        terlemah.map((t) => t.topikId),
      ),
    );
  const peta = new Map(info.map((t) => [t.topikId, t]));
  return terlemah.flatMap((t) => {
    const i = peta.get(t.topikId);
    return i ? [{ ...t, ...i }] : [];
  });
}
