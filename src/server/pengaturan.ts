import { desc, eq, inArray } from "drizzle-orm";
import { isDeepStrictEqual } from "node:util";
import { auditLog, pengaturan, user } from "@/db/schema";
import type { Db } from "@/db/types";
import {
  isianAwal,
  peraturanDari,
  susunPengaturan,
  type HasilSusun,
} from "@/lib/penilaian/pengaturan-admin";
import { bacaSnapshot, type SnapshotSeleksi } from "@/lib/penilaian/snapshot";
import { pastikanAdmin, type Pengguna } from "./akses";

type Aktor = Pick<Pengguna, "id" | "role">;
const KUNCI = ["seleksi.skd", "seleksi.skb", "simulasi"];

async function bacaBaris(db: Db) {
  return db
    .select({
      key: pengaturan.key,
      value: pengaturan.value,
      acuan: pengaturan.acuan,
      diubahPada: pengaturan.diubahPada,
      diubahOleh: user.name,
    })
    .from(pengaturan)
    .leftJoin(user, eq(user.id, pengaturan.diubahOleh))
    .where(inArray(pengaturan.key, KUNCI));
}

/** Snapshot pengaturan seleksi saat ini (disalin ke sesi simulasi saat dimulai, T-12). */
export async function ambilSnapshotSeleksi(db: Db): Promise<SnapshotSeleksi> {
  return bacaSnapshot(await bacaBaris(db));
}

/** Pengaturan untuk form admin, beserta rujukan dan riwayat perubahan. */
export async function ambilPengaturanAdmin(db: Db, aktor: Aktor) {
  pastikanAdmin(aktor);
  const baris = await bacaBaris(db);
  const p = bacaSnapshot(baris);
  const skd = baris.find((b) => b.key === "seleksi.skd")!;
  const riwayat = await db
    .select({
      waktu: auditLog.waktu,
      target: auditLog.target,
      meta: auditLog.meta,
      oleh: user.name,
    })
    .from(auditLog)
    .leftJoin(user, eq(user.id, auditLog.actorId))
    .where(eq(auditLog.aksi, "pengaturan.ubah"))
    .orderBy(desc(auditLog.waktu))
    .limit(20);
  return {
    pengaturan: p,
    isian: isianAwal(p, peraturanDari(skd.acuan, p.skd.acuan)),
    baris: baris.map(({ key, acuan, diubahPada, diubahOleh }) => ({
      key,
      acuan,
      diubahPada,
      diubahOleh,
    })),
    riwayat: riwayat.map((r) => ({
      waktu: r.waktu,
      key: r.target,
      oleh: r.oleh,
      catatan: (r.meta as { catatan?: string } | null)?.catatan ?? null,
    })),
  };
}

export type HasilSimpanPengaturan =
  { ok: true; berubah: string[] } | Extract<HasilSusun, { ok: false }>;

/**
 * Menyimpan pengaturan seleksi dari form admin. Hanya baris yang berubah yang ditulis; setiap
 * perubahan dicatat di audit (sebelum/sesudah). Sesi simulasi yang sudah berjalan tidak
 * terpengaruh karena memakai snapshot saat dimulai.
 */
export async function simpanPengaturan(
  db: Db,
  aktor: Aktor,
  raw: unknown,
): Promise<HasilSimpanPengaturan> {
  pastikanAdmin(aktor);
  return db.transaction(async (tx) => {
    const lama = await bacaBaris(tx as unknown as Db);
    const h = susunPengaturan(bacaSnapshot(lama), raw);
    if (!h.ok) return h;
    const berubah: string[] = [];
    for (const b of h.baris) {
      const l = lama.find((x) => x.key === b.key)!;
      if (isDeepStrictEqual(l.value, b.value) && l.acuan === b.acuan) continue;
      berubah.push(b.key);
      await tx
        .update(pengaturan)
        .set({ value: b.value, acuan: b.acuan, diubahOleh: aktor.id })
        .where(eq(pengaturan.key, b.key));
      await tx.insert(auditLog).values({
        actorId: aktor.id,
        aksi: "pengaturan.ubah",
        target: b.key,
        meta: {
          sebelum: { value: l.value, acuan: l.acuan },
          sesudah: { value: b.value, acuan: b.acuan },
          ...(h.catatan ? { catatan: h.catatan } : {}),
        },
      });
    }
    return { ok: true, berubah };
  });
}
