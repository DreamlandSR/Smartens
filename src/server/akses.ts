import { perluPersetujuanUlang } from "@/lib/auth/konstanta";

/** Pemeriksaan peran murni (tanpa Next), dipakai ulang oleh requireAdmin dan fungsi inti admin. */
export type Pengguna = {
  id: string;
  name: string;
  email: string;
  role: "peserta" | "admin";
  mustChangePassword: boolean;
  /** Versi persetujuan privasi pengguna lebih lama dari VERSI_PERSETUJUAN. */
  perluPersetujuan: boolean;
};

export class GalatAkses extends Error {
  constructor(pesan = "Akses ditolak") {
    super(pesan);
    this.name = "GalatAkses";
  }
}

export function pastikanAdmin(p: Pick<Pengguna, "role"> | null | undefined): void {
  if (!p || p.role !== "admin") throw new GalatAkses("Hanya admin yang boleh melakukan aksi ini");
}

export function kePengguna(u: {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  mustChangePassword?: boolean | null;
  consentVersion?: string | null;
}): Pengguna {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role === "admin" ? "admin" : "peserta",
    mustChangePassword: u.mustChangePassword === true,
    perluPersetujuan: perluPersetujuanUlang(u.consentVersion),
  };
}
