/** Versi teks persetujuan privasi. Naikkan bila kebijakan privasi berubah (UU PDP). */
export const VERSI_PERSETUJUAN = "2026-12-17";
export const SANDI_MIN = 10;
export const SANDI_MAKS = 128;

/** Rute yang butuh sesi (cek optimistis di proxy; cek sebenarnya di requireUser). */
export const RUTE_TERLINDUNG = [
  "/beranda",
  "/latihan",
  "/belajar",
  "/simulasi",
  "/hasil",
  "/skb",
  "/profil",
  "/admin",
  "/ganti-sandi",
];

export function ruteTerlindung(path: string): boolean {
  return RUTE_TERLINDUNG.some((r) => path === r || path.startsWith(`${r}/`));
}

/** Tujuan setelah masuk: hanya path internal (cegah open redirect). */
export function tujuanAman(ke: unknown, bawaan = "/beranda"): string {
  if (typeof ke !== "string") return bawaan;
  if (!ke.startsWith("/") || ke.startsWith("//") || ke.startsWith("/\\")) return bawaan;
  if (ke.startsWith("/api/")) return bawaan;
  return ke;
}
