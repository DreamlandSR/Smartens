/**
 * Sesi simulasi CAT (US-09). Server adalah sumber kebenaran untuk soal, waktu, dan skor.
 * - Satu sesi `berjalan` per pengguna (unique partial index + pemeriksaan).
 * - Kunci/pembahasan tidak pernah dikirim selama sesi berjalan.
 * - Jawaban diterima sampai `batasPada` + toleransi (snapshot); setelahnya sesi difinalkan.
 * - Finalisasi idempoten; sesi lewat waktu difinalkan otomatis saat diakses.
 * Semua akses memfilter `user_id` pemilik: sesi orang lain diperlakukan seperti tidak ada (404).
 */
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import {
  jabatan,
  jawabanSimulasi,
  sesiSimulasi,
  soal,
  subtes as subtesTabel,
  topik,
  type SkorSimulasi,
} from "@/db/schema";
import type { Db } from "@/db/types";
import {
  evaluasiAmbangBatas,
  nilaiSkb,
  nilaiSkd,
  skorJawaban,
  type HurufOpsi,
  type SubtesSkd,
} from "@/lib/penilaian/skor";
import type { SnapshotSeleksi } from "@/lib/penilaian/snapshot";
import { buatAcak } from "@/lib/simulasi/acak";
import { pilihSoalSimulasi, type HasilPemilihan } from "@/lib/simulasi/pilih-soal";
import type { Pengguna } from "./akses";
import { catatAktivitas } from "./aktivitas";
import { tampilanDari } from "@/lib/figural/model";
import { ambilSnapshotSeleksi } from "./pengaturan";

type Aktor = Pick<Pengguna, "id">;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export class GalatSimulasi extends Error {
  constructor(
    readonly kode:
      | "tidak-ditemukan"
      | "sesi-berjalan"
      | "stok-kurang"
      | "sudah-selesai"
      | "waktu-habis"
      | "posisi-tidak-valid"
      | "jabatan-tidak-tersedia",
    readonly status: number,
    pesan: string,
    readonly detail?: unknown,
  ) {
    super(pesan);
    this.name = "GalatSimulasi";
  }
}
const tidakDitemukan = () => new GalatSimulasi("tidak-ditemukan", 404, "Sesi tidak ditemukan");

/** Opsi khusus uji lokal (durasi/kuota kecil). Tidak pernah dipakai di produksi (lihat route). */
export type OpsiUji = { menit?: number; kuota?: Record<string, number> };

export const inputMulai = z.discriminatedUnion("jenis", [
  z.object({
    jenis: z.literal("skd"),
    durasi: z.enum(["standar", "diperpanjang"]).default("standar"),
  }),
  z.object({
    jenis: z.literal("skb"),
    jabatanId: z.uuid(),
    durasi: z.enum(["standar", "diperpanjang"]).default("standar"),
  }),
]);
export type InputMulai = z.input<typeof inputMulai>;

type Rencana = {
  jenis: "skd" | "skb";
  jabatanId: string | null;
  /** Jumlah soal SKB jabatan (80/100); SKD memakai komposisi di snapshot. */
  jumlahSoal?: number;
  durasiMenit: number;
  pemilihan: HasilPemilihan;
  snapshot: SnapshotSeleksi;
};

/** Menyusun rencana sesi (durasi + soal) tanpa menulis apa pun. Dipakai juga untuk cek stok. */
async function susunRencana(
  db: Db,
  aktor: Aktor,
  raw: InputMulai,
  uji: OpsiUji = {},
  seed?: number,
): Promise<Rencana> {
  const input = inputMulai.parse(raw);
  const snapshot = await ambilSnapshotSeleksi(db);
  const panjang = input.durasi === "diperpanjang";
  const dilihatRows = await db
    .select({ id: sql<string>`unnest(${sesiSimulasi.soalIds})` })
    .from(sesiSimulasi)
    .where(eq(sesiSimulasi.userId, aktor.id));
  const dilihat = new Set(dilihatRows.map((r) => r.id));
  const acak = buatAcak(seed ?? Math.floor(Math.random() * 2 ** 32));

  if (input.jenis === "skd") {
    const [topikRows, stok] = await Promise.all([
      db
        .select({ id: topik.id, subtes: topik.subtesKode })
        .from(topik)
        .where(
          and(sql`${topik.parentId} is null`, inArray(topik.subtesKode, ["TWK", "TIU", "TKP"])),
        )
        .orderBy(topik.subtesKode, topik.urutan),
      db
        .select({
          id: soal.id,
          subtes: soal.subtesKode,
          topikId: soal.topikId,
          kesulitan: soal.kesulitan,
        })
        .from(soal)
        .where(
          and(eq(soal.status, "terverifikasi"), inArray(soal.subtesKode, ["TWK", "TIU", "TKP"])),
        ),
    ]);
    const pemilihan = pilihSoalSimulasi({
      kuota: uji.kuota ?? snapshot.skd.komposisi,
      topik: topikRows,
      kandidat: stok.map((s) => ({ ...s, topikId: s.topikId!, pernahDilihat: dilihat.has(s.id) })),
      campuran: snapshot.simulasi.campuranKesulitan,
      acak,
    });
    const menit = panjang ? snapshot.skd.durasiMenitDisabilitasNetra : snapshot.skd.durasiMenit;
    return { jenis: "skd", jabatanId: null, durasiMenit: uji.menit ?? menit, pemilihan, snapshot };
  }

  const [j] = await db
    .select()
    .from(jabatan)
    .where(and(eq(jabatan.id, input.jabatanId), eq(jabatan.status, "disetujui")));
  if (!j) throw new GalatSimulasi("jabatan-tidak-tersedia", 404, "Jabatan tidak tersedia");
  const stok = await db
    .select({ id: soal.id, kesulitan: soal.kesulitan })
    .from(soal)
    .where(and(eq(soal.status, "terverifikasi"), eq(soal.jabatanId, j.id)));
  const pemilihan = pilihSoalSimulasi({
    // Mode uji: kuota SKB eksplisit, atau jumlah seluruh kuota uji (mis. TWK+TIU+TKP).
    kuota: {
      SKB: uji.kuota
        ? (uji.kuota.SKB ?? Object.values(uji.kuota).reduce((a, b) => a + b, 0))
        : j.jumlahSoal,
    },
    topik: [{ id: j.id, subtes: "SKB" }],
    kandidat: stok.map((s) => ({
      ...s,
      subtes: "SKB",
      topikId: j.id,
      pernahDilihat: dilihat.has(s.id),
    })),
    campuran: snapshot.simulasi.campuranKesulitan,
    acak,
  });
  const menit = panjang ? snapshot.skb.durasiMenitDisabilitasNetra : snapshot.skb.durasiMenit;
  return {
    jenis: "skb",
    jabatanId: j.id,
    jumlahSoal: uji.kuota
      ? (uji.kuota.SKB ?? Object.values(uji.kuota).reduce((a, b) => a + b, 0))
      : j.jumlahSoal,
    durasiMenit: uji.menit ?? menit,
    pemilihan,
    snapshot,
  };
}

/** Cek stok sebelum mulai (ditampilkan ke pengguna). */
export async function cekStok(db: Db, aktor: Aktor, raw: InputMulai, uji?: OpsiUji) {
  const r = await susunRencana(db, aktor, raw, uji);
  return {
    cukup: r.pemilihan.cukup,
    kekurangan: r.pemilihan.kekurangan,
    jumlahSoal: Object.values(
      r.jenis === "skb" ? { SKB: r.jumlahSoal ?? 0 } : (uji?.kuota ?? r.snapshot.skd.komposisi),
    ).reduce((a, b) => a + b, 0),
    durasiMenit: r.durasiMenit,
  };
}

/** Sesi berjalan milik pengguna (setelah memfinalkan yang lewat waktu). */
export async function sesiBerjalan(db: Db, aktor: Aktor, sekarang = new Date()) {
  const daftar = await db
    .select({ id: sesiSimulasi.id })
    .from(sesiSimulasi)
    .where(and(eq(sesiSimulasi.userId, aktor.id), eq(sesiSimulasi.status, "berjalan")));
  for (const s of daftar) {
    const st = await finalkanBilaLewat(db, aktor, s.id, sekarang);
    if (st === "berjalan") return s.id;
  }
  return null;
}

export async function mulaiSimulasi(
  db: Db,
  aktor: Aktor,
  raw: InputMulai,
  opsi: { uji?: OpsiUji; seed?: number; sekarang?: Date } = {},
) {
  const sekarang = opsi.sekarang ?? new Date();
  const berjalan = await sesiBerjalan(db, aktor, sekarang);
  if (berjalan)
    throw new GalatSimulasi("sesi-berjalan", 409, "Masih ada simulasi yang berjalan", {
      id: berjalan,
    });
  const r = await susunRencana(db, aktor, raw, opsi.uji, opsi.seed);
  if (!r.pemilihan.cukup)
    throw new GalatSimulasi("stok-kurang", 422, "Stok soal terverifikasi belum cukup", {
      kekurangan: r.pemilihan.kekurangan,
    });
  try {
    const [s] = await db
      .insert(sesiSimulasi)
      .values({
        userId: aktor.id,
        jenis: r.jenis,
        jabatanId: r.jabatanId,
        durasiMenit: r.durasiMenit,
        mulaiPada: sekarang,
        batasPada: new Date(sekarang.getTime() + r.durasiMenit * 60_000),
        soalIds: r.pemilihan.soal,
        snapshotPengaturan: r.snapshot,
      })
      .returning({ id: sesiSimulasi.id });
    return { id: s.id };
  } catch (e) {
    // Balapan dua permintaan mulai: unique partial index menolak sesi kedua.
    const id = await sesiBerjalan(db, aktor, sekarang);
    if (id)
      throw new GalatSimulasi("sesi-berjalan", 409, "Masih ada simulasi yang berjalan", { id });
    throw e;
  }
}

async function ambilMilik(db: Db | Tx, aktor: Aktor, id: string, kunci = false) {
  if (!z.uuid().safeParse(id).success) return null;
  const q = db
    .select()
    .from(sesiSimulasi)
    .where(and(eq(sesiSimulasi.id, id), eq(sesiSimulasi.userId, aktor.id)));
  const [s] = await (kunci ? q.for("update") : q);
  return s ?? null;
}

const toleransiMs = (s: { snapshotPengaturan: unknown }) =>
  ((s.snapshotPengaturan as SnapshotSeleksi).simulasi.toleransiAutosaveDetik ?? 30) * 1000;
const lewatBatas = (s: { batasPada: Date; snapshotPengaturan: unknown }, sekarang: Date) =>
  sekarang.getTime() > s.batasPada.getTime() + toleransiMs(s);

async function finalkanBilaLewat(db: Db, aktor: Aktor, id: string, sekarang: Date) {
  const s = await ambilMilik(db, aktor, id);
  if (!s) return null;
  if (s.status === "berjalan" && lewatBatas(s, sekarang)) {
    await selesaikanSimulasi(db, aktor, id, sekarang);
    return "selesai" as const;
  }
  return s.status;
}

/** Keadaan sesi untuk klien CAT: soal TANPA kunci/bobot/pembahasan. */
export async function ambilSesi(db: Db, aktor: Aktor, id: string, sekarang = new Date()) {
  const status = await finalkanBilaLewat(db, aktor, id, sekarang);
  if (!status) throw tidakDitemukan();
  const s = (await ambilMilik(db, aktor, id))!;
  if (s.status === "selesai")
    return {
      id: s.id,
      status: "selesai" as const,
      jenis: s.jenis,
      skor: s.skor,
      selesaiPada: s.selesaiPada,
    };

  const [rows, jaw] = await Promise.all([
    db
      .select({
        id: soal.id,
        subtes: soal.subtesKode,
        tipe: soal.tipe,
        pertanyaan: soal.pertanyaan,
        opsi: soal.opsi,
        figur: soal.figur,
      })
      .from(soal)
      .where(inArray(soal.id, s.soalIds)),
    db.select().from(jawabanSimulasi).where(eq(jawabanSimulasi.sesiId, s.id)),
  ]);
  const peta = new Map(rows.map((r) => [r.id, r]));
  const jawPeta = new Map(jaw.map((j) => [j.posisi, j]));
  return {
    id: s.id,
    status: "berjalan" as const,
    jenis: s.jenis,
    durasiMenit: s.durasiMenit,
    mulaiPada: s.mulaiPada,
    batasPada: s.batasPada,
    sekarangServer: sekarang,
    soal: s.soalIds.map((sid, posisi) => {
      const r = peta.get(sid)!;
      const j = jawPeta.get(posisi);
      return {
        posisi,
        subtes: r.subtes,
        pertanyaan: r.pertanyaan,
        opsi: r.opsi.map(({ k, teks }) => ({ k, teks })),
        figur: tampilanDari(r.figur),
        pilihan: (j?.pilihan ?? null) as HurufOpsi | null,
        ragu: j?.ragu ?? false,
      };
    }),
  };
}
export type SesiKlien = Extract<Awaited<ReturnType<typeof ambilSesi>>, { status: "berjalan" }>;

export const inputJawaban = z.object({
  posisi: z.number().int().min(0).max(199),
  pilihan: z.enum(["A", "B", "C", "D", "E"]).nullable(),
  ragu: z.boolean().default(false),
});

/** Simpan jawaban (upsert per posisi). Dikunci terhadap finalisasi bersamaan. */
export async function simpanJawaban(
  db: Db,
  aktor: Aktor,
  id: string,
  raw: z.input<typeof inputJawaban>,
  sekarang = new Date(),
) {
  const j = inputJawaban.parse(raw);
  const hasil = await db.transaction(async (tx) => {
    const s = await ambilMilik(tx, aktor, id, true);
    if (!s) throw tidakDitemukan();
    if (s.status === "selesai")
      throw new GalatSimulasi("sudah-selesai", 409, "Simulasi sudah selesai");
    if (lewatBatas(s, sekarang)) return "lewat" as const;
    if (j.posisi >= s.soalIds.length)
      throw new GalatSimulasi("posisi-tidak-valid", 422, "Nomor soal tidak valid");
    await tx
      .insert(jawabanSimulasi)
      .values({
        sesiId: s.id,
        posisi: j.posisi,
        soalId: s.soalIds[j.posisi],
        pilihan: j.pilihan,
        ragu: j.ragu,
        diubahPada: sekarang,
      })
      .onConflictDoUpdate({
        target: [jawabanSimulasi.sesiId, jawabanSimulasi.posisi],
        set: { pilihan: j.pilihan, ragu: j.ragu, diubahPada: sekarang },
      });
    return "ok" as const;
  });
  if (hasil === "lewat") {
    await selesaikanSimulasi(db, aktor, id, sekarang);
    throw new GalatSimulasi(
      "waktu-habis",
      409,
      "Waktu simulasi sudah habis; jawaban tidak disimpan",
    );
  }
  return { tersimpanPada: sekarang };
}

/** Finalisasi idempoten: menghitung skor dari snapshot, sekali saja. */
export async function selesaikanSimulasi(db: Db, aktor: Aktor, id: string, sekarang = new Date()) {
  return db.transaction(async (tx) => {
    const s = await ambilMilik(tx, aktor, id, true);
    if (!s) throw tidakDitemukan();
    if (s.status === "selesai") return { skor: s.skor!, sudahSelesai: true };
    const snap = s.snapshotPengaturan as SnapshotSeleksi;
    const [rows, jaw] = await Promise.all([
      tx
        .select({
          id: soal.id,
          subtes: soal.subtesKode,
          tipe: soal.tipe,
          kunci: soal.kunci,
          opsi: soal.opsi,
        })
        .from(soal)
        .where(inArray(soal.id, s.soalIds)),
      tx.select().from(jawabanSimulasi).where(eq(jawabanSimulasi.sesiId, s.id)),
    ]);
    const peta = new Map(rows.map((r) => [r.id, r]));
    const jawPeta = new Map(jaw.map((j) => [j.posisi, j]));
    const dinilai = s.soalIds.map((sid, posisi) => ({
      ...peta.get(sid)!,
      pilihan: (jawPeta.get(posisi)?.pilihan ?? null) as HurufOpsi | null,
    }));

    let skor: SkorSimulasi;
    if (s.jenis === "skd") {
      const h = nilaiSkd(dinilai as ((typeof dinilai)[number] & { subtes: SubtesSkd })[], snap.skd);
      skor = {
        perSubtes: h.perSubtes,
        total: h.total,
        maks: h.maks,
        skema: evaluasiAmbangBatas(
          {
            TWK: h.perSubtes.TWK.skor,
            TIU: h.perSubtes.TIU.skor,
            TKP: h.perSubtes.TKP.skor,
            total: h.total,
          },
          snap.skd.skemaAmbangBatas,
        ),
      };
    } else {
      const h = nilaiSkb(dinilai, snap.skb);
      skor = { perSubtes: { SKB: h }, total: h.skor, maks: h.maks, skema: [] };
    }
    const selesaiPada = new Date(Math.min(sekarang.getTime(), s.batasPada.getTime()));
    await tx
      .update(sesiSimulasi)
      .set({ status: "selesai", selesaiPada, skor })
      .where(eq(sesiSimulasi.id, s.id));
    // Streak: jumlah soal yang dijawab, pada tanggal sesi selesai (bukan saat hasil dibuka).
    await catatAktivitas(tx, aktor.id, selesaiPada, dinilai.filter((d) => d.pilihan).length);
    return { skor, sudahSelesai: false };
  });
}

/** Riwayat sesi pengguna (terbaru dulu); sesi lewat waktu ikut difinalkan. */
export async function riwayatSimulasi(db: Db, aktor: Aktor, sekarang = new Date()) {
  await sesiBerjalan(db, aktor, sekarang);
  return db
    .select({
      id: sesiSimulasi.id,
      jenis: sesiSimulasi.jenis,
      status: sesiSimulasi.status,
      mulaiPada: sesiSimulasi.mulaiPada,
      selesaiPada: sesiSimulasi.selesaiPada,
      durasiMenit: sesiSimulasi.durasiMenit,
      skor: sesiSimulasi.skor,
      jabatanId: sesiSimulasi.jabatanId,
      jabatanNama: jabatan.nama,
    })
    .from(sesiSimulasi)
    .leftJoin(jabatan, eq(jabatan.id, sesiSimulasi.jabatanId))
    .where(eq(sesiSimulasi.userId, aktor.id))
    .orderBy(sql`${sesiSimulasi.mulaiPada} desc`)
    .limit(50);
}

/**
 * Hasil sesi + pembahasan semua soal. Hanya untuk sesi yang SUDAH selesai (sesi berjalan yang
 * lewat waktu difinalkan dulu); sesi yang masih berjalan → null agar pemanggil mengarahkan ke CAT.
 */
export async function ambilHasil(db: Db, aktor: Aktor, id: string, sekarang = new Date()) {
  const status = await finalkanBilaLewat(db, aktor, id, sekarang);
  if (!status) throw tidakDitemukan();
  if (status === "berjalan") return null;
  const s = (await ambilMilik(db, aktor, id))!;
  const [rows, jaw] = await Promise.all([
    db
      .select({
        id: soal.id,
        subtes: soal.subtesKode,
        subtesNama: subtesTabel.nama,
        // Soal SKB tidak punya topik: tampilkan nama jabatannya.
        topikNama: sql<string | null>`coalesce(${topik.nama}, ${jabatan.nama})`,
        kesulitan: soal.kesulitan,
        tipe: soal.tipe,
        pertanyaan: soal.pertanyaan,
        opsi: soal.opsi,
        kunci: soal.kunci,
        pembahasan: soal.pembahasan,
        versiSederhana: soal.versiSederhana,
        figur: soal.figur,
      })
      .from(soal)
      .innerJoin(subtesTabel, eq(subtesTabel.kode, soal.subtesKode))
      .leftJoin(topik, eq(topik.id, soal.topikId))
      .leftJoin(jabatan, eq(jabatan.id, soal.jabatanId))
      .where(inArray(soal.id, s.soalIds)),
    db.select().from(jawabanSimulasi).where(eq(jawabanSimulasi.sesiId, s.id)),
  ]);
  const [jab] = s.jabatanId
    ? await db
        .select({ nama: jabatan.nama, slug: jabatan.slug })
        .from(jabatan)
        .where(eq(jabatan.id, s.jabatanId))
    : [];
  const peta = new Map(rows.map((r) => [r.id, r]));
  const jawPeta = new Map(jaw.map((j) => [j.posisi, j]));
  const snap = s.snapshotPengaturan as SnapshotSeleksi;
  return {
    id: s.id,
    jenis: s.jenis,
    jabatan: jab ?? null,
    mulaiPada: s.mulaiPada,
    selesaiPada: s.selesaiPada!,
    durasiMenit: s.durasiMenit,
    skor: s.skor!,
    acuan: s.jenis === "skd" ? snap.skd.acuan : snap.skb.acuan,
    soal: s.soalIds.map((sid, posisi) => {
      const r = peta.get(sid)!;
      const pilihan = (jawPeta.get(posisi)?.pilihan ?? null) as HurufOpsi | null;
      const bobot =
        r.tipe === "tkp_berbobot"
          ? { tkp: snap.skd.bobot.TKP }
          : {
              benarSalah:
                s.jenis === "skb" ? snap.skb.bobot : snap.skd.bobot[r.subtes as "TWK" | "TIU"],
            };
      const skor = skorJawaban(r, pilihan, bobot);
      return {
        posisi,
        ...r,
        figur: tampilanDari(r.figur),
        pilihan,
        ragu: jawPeta.get(posisi)?.ragu ?? false,
        skor,
      };
    }),
  };
}
export type HasilSimulasi = NonNullable<Awaited<ReturnType<typeof ambilHasil>>>;
