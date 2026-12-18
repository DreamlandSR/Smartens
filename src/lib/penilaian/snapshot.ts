import {
  pengaturanSkbSchema,
  pengaturanSimulasiSchema,
  pengaturanSkdSchema,
  type PengaturanSkb,
  type PengaturanSimulasi,
  type PengaturanSkd,
} from "@/lib/content/schema";

export type SnapshotSeleksi = {
  skd: PengaturanSkd;
  skb: PengaturanSkb;
  simulasi: PengaturanSimulasi;
};

/**
 * Snapshot pengaturan dari baris tabel `pengaturan` (key → value). Divalidasi ulang agar sesi
 * simulasi tidak pernah dinilai dengan konfigurasi rusak. Melempar galat bila ada yang hilang.
 */
export function bacaSnapshot(baris: { key: string; value: unknown }[]): SnapshotSeleksi {
  const peta = new Map(baris.map((b) => [b.key, b.value]));
  const ambil = (k: string) => {
    if (!peta.has(k)) throw new Error(`Pengaturan "${k}" belum ada; jalankan pnpm db:seed`);
    return peta.get(k);
  };
  return {
    skd: pengaturanSkdSchema.parse(ambil("seleksi.skd")),
    skb: pengaturanSkbSchema.parse(ambil("seleksi.skb")),
    simulasi: pengaturanSimulasiSchema.parse(ambil("simulasi")),
  };
}
