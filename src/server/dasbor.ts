/**
 * Dasbor peserta (US-14): progres per subtes, streak, simulasi terakhir, dan lencana.
 * Hanya membaca data milik pengguna dari sesi. Lencana baru disimpan saat dasbor dibuka
 * (`diraih_pada` = saat itu) dan tidak pernah dicabut.
 */
import { and, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import {
  aktivitasHarian,
  jawabanLatihan,
  jawabanSimulasi,
  lencanaPengguna,
  sesiSimulasi,
  soal,
  ulasanKartu,
} from "@/db/schema";
import type { Db } from "@/db/types";
import { DAFTAR_LENCANA, lencanaTerpenuhi, type StatistikLencana } from "@/lib/belajar/lencana";
import { streakPengguna } from "@/lib/belajar/streak";
import type { Pengguna } from "./akses";
import { zonaPengguna } from "./aktivitas";
import { KODE_SKEMA_UMUM } from "./analisis";

type Aktor = Pick<Pengguna, "id">;
const SUBTES = ["TWK", "TIU", "TKP"] as const;
const soalTersedia = and(
  ne(soal.status, "ditolak"),
  ne(soal.tipe, "figural"),
  inArray(soal.subtesKode, [...SUBTES]),
);

export async function ringkasanDasbor(db: Db, aktor: Aktor, sekarang = new Date()) {
  const zona = await zonaPengguna(db, aktor.id);

  const [aktivitas, stok, latihan, simulasi, jawabanSim, kartu5, milik] = await Promise.all([
    db
      .select({ tanggal: aktivitasHarian.tanggal })
      .from(aktivitasHarian)
      .where(eq(aktivitasHarian.userId, aktor.id)),
    db
      .select({
        subtes: soal.subtesKode,
        total: sql<number>`count(*)::int`,
        topik: sql<string[]>`array_agg(distinct ${soal.topikId})`,
      })
      .from(soal)
      .where(soalTersedia)
      .groupBy(soal.subtesKode),
    db
      .select({
        subtes: soal.subtesKode,
        dicoba: sql<number>`count(distinct ${soal.id})::int`,
        jumlah: sql<number>`count(*)::int`,
        skor: sql<number>`coalesce(sum(${jawabanLatihan.skor}), 0)::int`,
        topik: sql<string[]>`array_agg(distinct ${soal.topikId})`,
      })
      .from(jawabanLatihan)
      .innerJoin(soal, eq(soal.id, jawabanLatihan.soalId))
      .where(eq(jawabanLatihan.userId, aktor.id))
      .groupBy(soal.subtesKode),
    db
      .select({
        id: sesiSimulasi.id,
        selesaiPada: sesiSimulasi.selesaiPada,
        skor: sesiSimulasi.skor,
      })
      .from(sesiSimulasi)
      .where(
        and(
          eq(sesiSimulasi.userId, aktor.id),
          eq(sesiSimulasi.jenis, "skd"),
          eq(sesiSimulasi.status, "selesai"),
          isNotNull(sesiSimulasi.skor),
        ),
      )
      .orderBy(desc(sesiSimulasi.selesaiPada)),
    db
      .select({
        jumlah: sql<number>`count(*)::int`,
        topik: sql<string[]>`array_agg(distinct ${soal.topikId})`,
      })
      .from(jawabanSimulasi)
      .innerJoin(sesiSimulasi, eq(sesiSimulasi.id, jawabanSimulasi.sesiId))
      .innerJoin(soal, eq(soal.id, jawabanSimulasi.soalId))
      .where(
        and(
          eq(sesiSimulasi.userId, aktor.id),
          eq(sesiSimulasi.status, "selesai"),
          isNotNull(jawabanSimulasi.pilihan),
        ),
      ),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(ulasanKartu)
      .where(and(eq(ulasanKartu.userId, aktor.id), eq(ulasanKartu.kotak, 5))),
    db
      .select({ kode: lencanaPengguna.kode, diraihPada: lencanaPengguna.diraihPada })
      .from(lencanaPengguna)
      .where(eq(lencanaPengguna.userId, aktor.id)),
  ]);

  const streak = streakPengguna(
    aktivitas.map((a) => a.tanggal),
    sekarang,
    zona,
  );

  const progres = SUBTES.map((kode) => {
    const st = stok.find((s) => s.subtes === kode);
    const l = latihan.find((s) => s.subtes === kode);
    return {
      subtes: kode,
      total: st?.total ?? 0,
      dicoba: l?.dicoba ?? 0,
      jumlahJawaban: l?.jumlah ?? 0,
      persenSkor: l && l.jumlah > 0 ? Math.round((l.skor / (l.jumlah * 5)) * 100) : null,
    };
  });

  const tersedia = new Set(stok.flatMap((s) => s.topik).filter(Boolean));
  const dicoba = new Set(
    [...latihan.flatMap((l) => l.topik), ...(jawabanSim[0]?.topik ?? [])].filter(
      (t) => t && tersedia.has(t),
    ),
  );
  const lolos = simulasi.some((s) =>
    s.skor!.skema.some((k) => k.kode === KODE_SKEMA_UMUM && k.memenuhi),
  );
  const statistik: StatistikLencana = {
    soalDijawab: latihan.reduce((n, l) => n + l.jumlah, 0) + (jawabanSim[0]?.jumlah ?? 0),
    simulasiSelesai: simulasi.length,
    lolosAmbangUmum: lolos,
    streakTerpanjang: streak.terpanjang,
    topikDicoba: dicoba.size,
    topikTersedia: tersedia.size,
    kartuKotak5: kartu5[0]?.n ?? 0,
  };

  // Simpan lencana yang baru terpenuhi.
  const sudah = new Map(milik.map((m) => [m.kode, m.diraihPada]));
  const baru = lencanaTerpenuhi(statistik).filter((k) => !sudah.has(k));
  if (baru.length) {
    await db
      .insert(lencanaPengguna)
      .values(baru.map((kode) => ({ userId: aktor.id, kode, diraihPada: sekarang })))
      .onConflictDoNothing();
    for (const k of baru) sudah.set(k, sekarang);
  }

  const lencana = DAFTAR_LENCANA.map((l) => ({
    kode: l.kode,
    nama: l.nama,
    syarat: l.syarat,
    diraihPada: sudah.get(l.kode) ?? null,
    baru: baru.includes(l.kode),
    progres: l.progres(statistik),
  }));

  const terakhir = simulasi[0];
  return {
    zona,
    streak,
    progres,
    statistik,
    lencana,
    simulasiTerakhir: terakhir
      ? {
          id: terakhir.id,
          selesaiPada: terakhir.selesaiPada!,
          total: terakhir.skor!.total,
          maks: terakhir.skor!.maks,
          memenuhiUmum:
            terakhir.skor!.skema.find((k) => k.kode === KODE_SKEMA_UMUM)?.memenuhi ?? null,
        }
      : null,
  };
}
export type RingkasanDasbor = Awaited<ReturnType<typeof ringkasanDasbor>>;
