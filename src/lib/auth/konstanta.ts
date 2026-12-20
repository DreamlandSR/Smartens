/** Versi teks persetujuan privasi. Naikkan bila kebijakan privasi berubah (UU PDP). */
export const VERSI_PERSETUJUAN = "2026-12-18";
export const SANDI_MIN = 10;

/** Versi persetujuan pengguna sudah kedaluwarsa (format versi YYYY-MM-DD, dibandingkan leksikal). */
export function perluPersetujuanUlang(versi: string | null | undefined): boolean {
  return !versi || versi < VERSI_PERSETUJUAN;
}

/** Zona waktu yang bisa dipilih di /akun. */
export const ZONA_WAKTU = [
  { nilai: "Asia/Jakarta", label: "WIB (Waktu Indonesia Barat)" },
  { nilai: "Asia/Makassar", label: "WITA (Waktu Indonesia Tengah)" },
  { nilai: "Asia/Jayapura", label: "WIT (Waktu Indonesia Timur)" },
] as const;
export const SANDI_MAKS = 128;

/** Rute yang butuh sesi (cek optimistis di proxy; cek sebenarnya di requireUser). */
export const RUTE_TERLINDUNG = [
  "/beranda",
  "/latihan",
  "/belajar",
  "/simulasi",
  "/analisis",
  "/hasil",
  "/skb",
  "/akun",
  "/admin",
  "/ganti-sandi",
  "/persetujuan",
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
