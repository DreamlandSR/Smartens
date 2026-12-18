/** Data uji fiktif untuk e2e (bukan data pribadi nyata). */
export const E2E = {
  admin: { nama: "Admin Uji", email: "admin@contoh.test", sandi: "sandi-admin-e2e-123" },
  undangan: "SMT-UJIE-2E00",
  sandiPeserta: "sandi-peserta-e2e-1",
  /** Peserta dengan persetujuan privasi versi lama. */
  lama: { email: "lama@contoh.test", sandi: "sandi-lama-e2e-123" },
  /** Topik yang soalnya diverifikasi saat persiapan e2e (stok simulasi uji). */
  topikSimulasi: { TWK: "integritas", TIU: "soal-cerita", TKP: "sosial-budaya" },
  /** Harus sama dengan SMARTENS_SIMULASI_UJI di playwright.config.ts. */
  simulasiUji: { menit: 2, kuota: { TWK: 2, TIU: 2, TKP: 2 } },
};
