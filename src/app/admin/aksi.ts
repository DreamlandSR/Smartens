"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db/client";
import { GalatAkses } from "@/server/akses";
import {
  nonaktifkanUndangan,
  setelAktifPengguna,
  setelSandiSementara,
} from "@/server/admin-pengguna";
import { getAuth } from "@/server/auth";
import { bentukBersarang } from "@/lib/form-bersarang";
import { setujuiMateri } from "@/server/belajar";
import { setujuiJabatan } from "@/server/jabatan";
import { setujuiSubtopik, ubahSubtopik } from "@/server/kisi-kisi";
import { simpanPengaturan } from "@/server/pengaturan";
import { requireAdmin } from "@/server/sesi";
import { alasanTolak, editSoal, selesaikanLaporan, setujuiSoal, tolakSoal } from "@/server/tinjau";
import { buatUndangan, undanganInput } from "@/server/undangan";

export type HasilAksi = {
  galat?: string;
  sukses?: string;
  kode?: string;
  sandi?: string;
  untuk?: string;
};

const id = z.string().min(1).max(100);

function pesanGalat(e: unknown): string {
  if (e instanceof GalatAkses) return e.message;
  if (e instanceof z.ZodError) return "Isian tidak valid.";
  return "Terjadi kesalahan. Coba lagi.";
}

export async function aksiBuatUndangan(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const admin = await requireAdmin();
  const v = undanganInput.safeParse({
    maxUses: Number(fd.get("maxUses")),
    berlakuHari: Number(fd.get("berlakuHari")),
    note: String(fd.get("note") ?? "") || undefined,
  });
  if (!v.success)
    return { galat: "Kuota 1–50 orang, masa berlaku 1–90 hari, catatan maks. 200 karakter." };
  try {
    const u = await buatUndangan(getDb(), admin, v.data);
    revalidatePath("/admin/undangan");
    return { kode: u.code };
  } catch (e) {
    return { galat: pesanGalat(e) };
  }
}

export async function aksiNonaktifkanUndangan(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await nonaktifkanUndangan(getDb(), admin, id.parse(fd.get("id")));
  revalidatePath("/admin/undangan");
}

export async function aksiSandiSementara(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const admin = await requireAdmin();
  const v = id.safeParse(fd.get("userId"));
  if (!v.success) return { galat: "Pengguna tidak valid." };
  try {
    const sandi = await setelSandiSementara(getDb(), await getAuth(), admin, v.data);
    revalidatePath("/admin/pengguna");
    return { sandi, untuk: String(fd.get("nama") ?? "") };
  } catch (e) {
    return { galat: pesanGalat(e) };
  }
}

export async function aksiSetelAktif(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = id.parse(fd.get("userId"));
  const aktif = z.enum(["ya", "tidak"]).parse(fd.get("aktif")) === "ya";
  await setelAktifPengguna(getDb(), admin, userId, aktif);
  revalidatePath("/admin/pengguna");
}

// ─── Tinjauan soal ───────────────────────────────────────────────────────────
const kembaliKe = (fd: FormData) => {
  const qs = String(fd.get("qs") ?? "");
  const berikut = String(fd.get("berikutnya") ?? "");
  const p = new URLSearchParams(qs);
  if (berikut) p.set("id", berikut);
  else p.delete("id");
  return `/admin/tinjau?${p.toString()}`;
};

export async function aksiSetujui(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setujuiSoal(getDb(), admin, id.parse(fd.get("id")));
  revalidatePath("/admin", "layout");
  redirect(kembaliKe(fd));
}

export async function aksiTolak(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const admin = await requireAdmin();
  const v = alasanTolak.safeParse(fd.get("alasan"));
  if (!v.success) return { galat: v.error.issues[0].message };
  await tolakSoal(getDb(), admin, id.parse(fd.get("id")), v.data);
  revalidatePath("/admin", "layout");
  redirect(kembaliKe(fd));
}

export type HasilEdit = { galat?: string; galatField?: Record<string, string>; sukses?: string };

const teksBaris = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean);
const opsional = (v: FormDataEntryValue | null) => String(v ?? "").trim() || null;

export async function aksiEditSoal(_: HasilEdit, fd: FormData): Promise<HasilEdit> {
  const admin = await requireAdmin();
  const soalId = id.parse(fd.get("id"));
  const tkp = fd.get("tipe") === "tkp_berbobot";
  const huruf = ["A", "B", "C", "D", "E"] as const;
  const isi = {
    kesulitan: fd.get("kesulitan") as "mudah" | "sedang" | "sulit",
    pertanyaan: String(fd.get("pertanyaan") ?? ""),
    opsi: huruf.map((k) => ({
      k,
      teks: String(fd.get(`opsi-${k}`) ?? ""),
      ...(tkp ? { bobot: Number(fd.get(`bobot-${k}`)) } : {}),
    })),
    kunci: tkp ? null : ((fd.get("kunci") as (typeof huruf)[number] | null) ?? null),
    pembahasan: {
      langkah: teksBaris(fd.get("langkah")),
      rumusCepat: opsional(fd.get("rumusCepat")),
      trik: opsional(fd.get("trik")),
      alasanBobot: tkp
        ? Object.fromEntries(huruf.map((k) => [k, String(fd.get(`alasan-${k}`) ?? "").trim()]))
        : null,
    },
    versiSederhana: String(fd.get("versiSederhana") ?? ""),
  };
  const setujui = fd.get("setujui") === "ya";
  try {
    await editSoal(getDb(), admin, soalId, isi, setujui);
  } catch (e) {
    if (e instanceof z.ZodError) {
      const galatField: Record<string, string> = {};
      for (const i of e.issues) galatField[i.path.join(".")] ??= i.message;
      return { galat: "Periksa kembali isian yang ditandai.", galatField };
    }
    return { galat: pesanGalat(e) };
  }
  revalidatePath("/admin", "layout");
  if (setujui) redirect(`/admin/tinjau`);
  return { sukses: "Perubahan disimpan." };
}

export async function aksiSelesaiLaporan(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await selesaikanLaporan(getDb(), admin, z.uuid().parse(fd.get("id")));
  revalidatePath("/admin", "layout");
}

// ─── Materi ─────────────────────────────────────────────────────────────────
export async function aksiSetujuiMateri(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setujuiMateri(getDb(), admin, z.uuid().parse(fd.get("id")));
  revalidatePath("/admin/materi");
  revalidatePath("/belajar", "layout");
}

// ─── Pengaturan seleksi & kisi-kisi turunan (T-21) ──────────────────────────
export type HasilPengaturan = {
  galat?: string;
  sukses?: string;
  galatField?: Record<string, string>;
};

export async function aksiSimpanPengaturan(
  _: HasilPengaturan,
  fd: FormData,
): Promise<HasilPengaturan> {
  const admin = await requireAdmin();
  try {
    const h = await simpanPengaturan(getDb(), admin, bentukBersarang(fd.entries()));
    if (!h.ok) return { galat: "Periksa kembali isian yang ditandai.", galatField: h.galat };
    revalidatePath("/admin/pengaturan");
    return {
      sukses: h.berubah.length
        ? `Pengaturan disimpan (${h.berubah.join(", ")}). Simulasi berikutnya memakai nilai baru.`
        : "Tidak ada perubahan.",
    };
  } catch (e) {
    return { galat: pesanGalat(e) };
  }
}

export async function aksiSetujuiSubtopik(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setujuiSubtopik(getDb(), admin, z.uuid().parse(fd.get("id")));
  revalidatePath("/admin/kisi-kisi");
}

export async function aksiUbahSubtopik(_: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const admin = await requireAdmin();
  try {
    await ubahSubtopik(getDb(), admin, {
      id: String(fd.get("id") ?? ""),
      nama: String(fd.get("nama") ?? ""),
    });
  } catch (e) {
    if (e instanceof z.ZodError) return { galat: e.issues[0]?.message ?? "Isian tidak valid." };
    return { galat: pesanGalat(e) };
  }
  revalidatePath("/admin/kisi-kisi");
  return { sukses: "Nama disimpan." };
}

// ─── Jabatan SKB (T-23) ─────────────────────────────────────────────────────
export async function aksiSetujuiJabatan(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setujuiJabatan(getDb(), admin, z.uuid().parse(fd.get("id")));
  revalidatePath("/admin/jabatan");
}
