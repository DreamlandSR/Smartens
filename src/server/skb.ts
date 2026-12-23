/**
 * SKB untuk peserta (US-17): daftar jabatan yang sudah disetujui admin, jabatan sasaran pengguna,
 * dan detail satu jabatan. Jabatan draf tidak pernah terlihat oleh peserta.
 * Soal SKB Smartens adalah latihan berbasis kompetensi jabatan, bukan prediksi soal resmi.
 */
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { jabatan, user } from "@/db/schema";
import type { Db } from "@/db/types";
import type { Pengguna } from "./akses";

type Aktor = Pick<Pengguna, "id">;

const disetujui = eq(jabatan.status, "disetujui");

// Kolom ditulis lengkap: di subkueri, nama kolom polos akan merujuk ke tabel soal.
const soalLatihan = sql<number>`(select count(*)::int from "soal" where "soal"."jabatan_id" = "jabatan"."id" and "soal"."status" <> 'ditolak')`;
const soalTerverifikasi = sql<number>`(select count(*)::int from "soal" where "soal"."jabatan_id" = "jabatan"."id" and "soal"."status" = 'terverifikasi')`;
const dijawab = (userId: string) =>
  sql<number>`(select count(distinct j.soal_id)::int from jawaban_latihan j join "soal" s on s.id = j.soal_id where s.jabatan_id = "jabatan"."id" and j.user_id = ${userId})`;

/** Jabatan yang disetujui, beserta stok soal dan progres latihan pengguna. Sasaran di urutan pertama. */
export async function daftarJabatanPeserta(db: Db, aktor: Aktor) {
  const [daftar, sasaran] = await Promise.all([
    db
      .select({
        id: jabatan.id,
        slug: jabatan.slug,
        nama: jabatan.nama,
        jumlahSoal: jabatan.jumlahSoal,
        durasiMenit: jabatan.durasiMenit,
        soalLatihan,
        soalTerverifikasi,
        dijawab: dijawab(aktor.id),
      })
      .from(jabatan)
      .where(disetujui)
      .orderBy(asc(jabatan.nama)),
    jabatanSasaran(db, aktor),
  ]);
  const urut = [...daftar].sort(
    (a, b) => Number(b.id === sasaran?.id) - Number(a.id === sasaran?.id),
  );
  return { daftar: urut, sasaranId: sasaran?.id ?? null };
}

/** Jabatan sasaran pengguna; null bila belum dipilih atau jabatannya tidak lagi disetujui. */
export async function jabatanSasaran(db: Db, aktor: Aktor) {
  const [r] = await db
    .select({ id: jabatan.id, slug: jabatan.slug, nama: jabatan.nama })
    .from(user)
    .innerJoin(jabatan, eq(jabatan.id, user.targetJabatanId))
    .where(and(eq(user.id, aktor.id), disetujui));
  return r ?? null;
}

export async function ambilJabatanPeserta(db: Db, aktor: Aktor, slug: string) {
  const [j] = await db
    .select({
      id: jabatan.id,
      slug: jabatan.slug,
      nama: jabatan.nama,
      uraian: jabatan.uraian,
      kompetensi: jabatan.kompetensi,
      jumlahSoal: jabatan.jumlahSoal,
      durasiMenit: jabatan.durasiMenit,
      soalLatihan,
      soalTerverifikasi,
      dijawab: dijawab(aktor.id),
    })
    .from(jabatan)
    .where(and(eq(jabatan.slug, slug), disetujui));
  return j ?? null;
}

export const inputSasaran = z.object({ jabatanId: z.uuid().nullable() });

/** Menyetel (atau mengosongkan) jabatan sasaran. Hanya jabatan yang disetujui yang boleh dipilih. */
export async function setelJabatanSasaran(db: Db, aktor: Aktor, raw: z.input<typeof inputSasaran>) {
  const { jabatanId } = inputSasaran.parse(raw);
  if (jabatanId) {
    const [j] = await db
      .select({ id: jabatan.id })
      .from(jabatan)
      .where(and(eq(jabatan.id, jabatanId), disetujui));
    if (!j) throw new Error("Jabatan tidak tersedia");
  }
  await db.update(user).set({ targetJabatanId: jabatanId }).where(eq(user.id, aktor.id));
}
