import { inArray } from "drizzle-orm";
import { pengaturan } from "@/db/schema";
import type { Db } from "@/db/types";
import { bacaSnapshot, type SnapshotSeleksi } from "@/lib/penilaian/snapshot";

/** Snapshot pengaturan seleksi saat ini (disalin ke sesi simulasi saat dimulai, T-12). */
export async function ambilSnapshotSeleksi(db: Db): Promise<SnapshotSeleksi> {
  const baris = await db
    .select({ key: pengaturan.key, value: pengaturan.value })
    .from(pengaturan)
    .where(inArray(pengaturan.key, ["seleksi.skd", "seleksi.skb", "simulasi"]));
  return bacaSnapshot(baris);
}
