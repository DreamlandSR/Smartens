/**
 * Admin jabatan SKB (US-16): daftar jabatan beserta stok soalnya, dan persetujuan jabatan.
 * Isi jabatan (uraian, kompetensi, sumber) berasal dari `content/skb/<slug>/jabatan.json` lewat
 * impor; di sini hanya status yang diubah. Impor tidak pernah menurunkan status.
 */
import { asc, eq, and, sql } from "drizzle-orm";
import { z } from "zod";
import { auditLog, jabatan } from "@/db/schema";
import type { Db } from "@/db/types";
import { pastikanAdmin, type Pengguna } from "./akses";

type Aktor = Pick<Pengguna, "id" | "role">;

// Kolom ditulis lengkap ("soal"."…", "jabatan"."id"): di subkueri, nama kolom polos seperti
// "id" akan merujuk ke tabel soal, bukan jabatan.
const hitungSoal = (status: "perlu_ditinjau" | "terverifikasi") =>
  sql<number>`(select count(*)::int from "soal" where "soal"."jabatan_id" = "jabatan"."id" and "soal"."status" = ${status})`;

export async function daftarJabatanAdmin(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  return db
    .select({
      id: jabatan.id,
      slug: jabatan.slug,
      nama: jabatan.nama,
      uraian: jabatan.uraian,
      kompetensi: jabatan.kompetensi,
      jumlahSoal: jabatan.jumlahSoal,
      durasiMenit: jabatan.durasiMenit,
      status: jabatan.status,
      perluDitinjau: hitungSoal("perlu_ditinjau"),
      terverifikasi: hitungSoal("terverifikasi"),
    })
    .from(jabatan)
    .orderBy(asc(jabatan.nama));
}

export type JabatanAdmin = Awaited<ReturnType<typeof daftarJabatanAdmin>>[number];

export async function setujuiJabatan(db: Db, aktor: Aktor, id: string) {
  pastikanAdmin(aktor);
  const [r] = await db
    .update(jabatan)
    .set({ status: "disetujui" })
    .where(and(eq(jabatan.id, z.uuid().parse(id)), eq(jabatan.status, "draf")))
    .returning({ slug: jabatan.slug });
  if (!r) throw new Error("Jabatan tidak ditemukan atau sudah disetujui");
  await db
    .insert(auditLog)
    .values({ actorId: aktor.id, aksi: "jabatan.setujui", target: `SKB/${r.slug}` });
}
