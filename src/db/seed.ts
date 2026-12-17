/**
 * Seed idempoten: subtes, topik resmi (Kepmen 674/2026), dan pengaturan seleksi.
 * Bisa dijalankan berulang; data yang sudah ada diperbarui, tidak digandakan.
 */
import { sql } from "drizzle-orm";
import { pengaturan, subtes, topik } from "./schema";
import type { Db } from "./types";
import type { KisiKisi, PengaturanSeleksi } from "@/lib/content/schema";

export type HasilSeed = { subtes: number; topik: number; pengaturan: number };

export type OpsiSeed = {
  /**
   * Pengaturan seleksi bisa diubah admin lewat UI (T-21), jadi bawaannya hanya diisi bila belum ada.
   * `true` menimpa dengan isi berkas (mis. saat ada Kepmen baru).
   */
  timpaPengaturan?: boolean;
};

export async function seedDasar(
  db: Db,
  kisiKisi: KisiKisi,
  seleksi: PengaturanSeleksi,
  { timpaPengaturan = false }: OpsiSeed = {},
): Promise<HasilSeed> {
  return db.transaction(async (tx) => {
    for (const s of kisiKisi.subtes) {
      await tx
        .insert(subtes)
        .values({ kode: s.kode, nama: s.nama, urutan: s.urutan })
        .onConflictDoUpdate({
          target: subtes.kode,
          set: { nama: sql`excluded.nama`, urutan: sql`excluded.urutan` },
        });
    }

    const urutanPerSubtes = new Map<string, number>();
    for (const t of kisiKisi.topik) {
      const urutan = (urutanPerSubtes.get(t.subtes) ?? 0) + 1;
      urutanPerSubtes.set(t.subtes, urutan);
      await tx
        .insert(topik)
        .values({
          subtesKode: t.subtes,
          kelompok: t.kelompok ?? null,
          slug: t.slug,
          nama: t.nama,
          tujuanPengukuran: t.tujuan,
          acuan: `${kisiKisi.acuan.peraturan}, ${t.acuan}`,
          resmi: true,
          status: "disetujui",
          urutan,
        })
        .onConflictDoUpdate({
          target: [topik.subtesKode, topik.slug],
          set: {
            kelompok: sql`excluded.kelompok`,
            nama: sql`excluded.nama`,
            tujuanPengukuran: sql`excluded.tujuan_pengukuran`,
            acuan: sql`excluded.acuan`,
            resmi: true,
            status: "disetujui",
            urutan: sql`excluded.urutan`,
          },
        });
    }

    const entri = [
      { key: "seleksi.skd", value: seleksi.skd, acuan: `${seleksi.acuan}, ${seleksi.skd.acuan}` },
      { key: "seleksi.skb", value: seleksi.skb, acuan: `${seleksi.acuan}, ${seleksi.skb.acuan}` },
      { key: "simulasi", value: seleksi.simulasi, acuan: null },
    ];
    for (const e of entri) {
      const insert = tx.insert(pengaturan).values(e);
      await (timpaPengaturan
        ? insert.onConflictDoUpdate({
            target: pengaturan.key,
            set: { value: sql`excluded.value`, acuan: sql`excluded.acuan` },
          })
        : insert.onConflictDoNothing({ target: pengaturan.key }));
    }

    return {
      subtes: kisiKisi.subtes.length,
      topik: kisiKisi.topik.length,
      pengaturan: entri.length,
    };
  });
}
