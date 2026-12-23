/**
 * Hak data pribadi pengguna (UU PDP): ubah profil, persetujuan ulang, ekspor, hapus akun.
 * Setiap fungsi hanya menyentuh baris milik `aktor.id`.
 */
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import {
  account,
  aktivitasHarian,
  jawabanLatihan,
  jawabanSimulasi,
  laporanSoal,
  lencanaPengguna,
  sesiSimulasi,
  session,
  ulasanKartu,
  user,
} from "@/db/schema";
import type { Db } from "@/db/types";
import { VERSI_PERSETUJUAN, ZONA_WAKTU } from "@/lib/auth/konstanta";
import type { Pengguna } from "./akses";
import type { Auth } from "./auth";

type Aktor = Pick<Pengguna, "id">;

export const profilInput = z.object({
  nama: z.string().trim().min(2, "Nama panggilan minimal 2 huruf").max(50, "Maksimal 50 huruf"),
  zona: z.enum(ZONA_WAKTU.map((z) => z.nilai) as [string, ...string[]], "Pilih zona waktu"),
});

export async function ubahProfil(db: Db, aktor: Aktor, input: z.input<typeof profilInput>) {
  const v = profilInput.parse(input);
  await db.update(user).set({ name: v.nama, timezone: v.zona }).where(eq(user.id, aktor.id));
}

export async function setujuiPersetujuan(db: Db, aktor: Aktor, sekarang = new Date()) {
  await db
    .update(user)
    .set({ consentVersion: VERSI_PERSETUJUAN, consentAt: sekarang })
    .where(eq(user.id, aktor.id));
}

export async function profil(db: Db, aktor: Aktor) {
  const [u] = await db
    .select({
      nama: user.name,
      email: user.email,
      zona: user.timezone,
      dibuat: user.createdAt,
      consentVersion: user.consentVersion,
      consentAt: user.consentAt,
    })
    .from(user)
    .where(eq(user.id, aktor.id));
  return u ?? null;
}

/**
 * Semua data milik pengguna dalam bentuk JSON. Rahasia (hash sandi, token sesi/OAuth) tidak
 * disertakan karena bukan data tentang pengguna melainkan kredensial.
 */
export async function eksporData(db: Db, aktor: Aktor, sekarang = new Date()) {
  const id = aktor.id;
  const [u] = await db
    .select({
      id: user.id,
      namaPanggilan: user.name,
      email: user.email,
      peran: user.role,
      zonaWaktu: user.timezone,
      jabatanSasaranId: user.targetJabatanId,
      versiPersetujuan: user.consentVersion,
      waktuPersetujuan: user.consentAt,
      dibuatPada: user.createdAt,
      diubahPada: user.updatedAt,
    })
    .from(user)
    .where(eq(user.id, id));
  const sesiSim = await db
    .select({
      id: sesiSimulasi.id,
      jenis: sesiSimulasi.jenis,
      jabatanId: sesiSimulasi.jabatanId,
      durasiMenit: sesiSimulasi.durasiMenit,
      mulaiPada: sesiSimulasi.mulaiPada,
      batasPada: sesiSimulasi.batasPada,
      selesaiPada: sesiSimulasi.selesaiPada,
      status: sesiSimulasi.status,
      soalIds: sesiSimulasi.soalIds,
      skor: sesiSimulasi.skor,
    })
    .from(sesiSimulasi)
    .where(eq(sesiSimulasi.userId, id));
  const idSesi = sesiSim.map((s) => s.id);
  const [sesiLogin, akun, latihan, aktivitas, jawabanSim, kartu, lencana, laporan] =
    await Promise.all([
      db
        .select({
          dibuatPada: session.createdAt,
          kedaluwarsa: session.expiresAt,
          alamatIp: session.ipAddress,
          perambanPerangkat: session.userAgent,
        })
        .from(session)
        .where(eq(session.userId, id)),
      db
        .select({ penyedia: account.providerId, dibuatPada: account.createdAt })
        .from(account)
        .where(eq(account.userId, id)),
      db
        .select({
          soalId: jawabanLatihan.soalId,
          pilihan: jawabanLatihan.pilihan,
          skor: jawabanLatihan.skor,
          dijawabPada: jawabanLatihan.dijawabPada,
        })
        .from(jawabanLatihan)
        .where(eq(jawabanLatihan.userId, id))
        .orderBy(jawabanLatihan.dijawabPada),
      db
        .select({ tanggal: aktivitasHarian.tanggal, jumlahJawaban: aktivitasHarian.jumlahJawaban })
        .from(aktivitasHarian)
        .where(eq(aktivitasHarian.userId, id))
        .orderBy(aktivitasHarian.tanggal),
      idSesi.length
        ? db
            .select({
              sesiId: jawabanSimulasi.sesiId,
              nomor: sql<number>`${jawabanSimulasi.posisi} + 1`,
              soalId: jawabanSimulasi.soalId,
              pilihan: jawabanSimulasi.pilihan,
              ragu: jawabanSimulasi.ragu,
              diubahPada: jawabanSimulasi.diubahPada,
            })
            .from(jawabanSimulasi)
            .where(inArray(jawabanSimulasi.sesiId, idSesi))
        : Promise.resolve([]),
      db.select().from(ulasanKartu).where(eq(ulasanKartu.userId, id)),
      db.select().from(lencanaPengguna).where(eq(lencanaPengguna.userId, id)),
      db
        .select({
          soalId: laporanSoal.soalId,
          alasan: laporanSoal.alasan,
          dibuatPada: laporanSoal.dibuatPada,
          selesaiPada: laporanSoal.selesaiPada,
        })
        .from(laporanSoal)
        .where(eq(laporanSoal.userId, id)),
    ]);
  return {
    keterangan:
      "Ekspor data pribadi Smartens (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi). Kata sandi dan token sesi tidak disertakan.",
    dibuatPada: sekarang,
    profil: u ?? null,
    sesiMasuk: sesiLogin,
    metodeMasuk: akun,
    jawabanLatihan: latihan,
    aktivitasHarian: aktivitas,
    simulasi: sesiSim.map((s) => ({ ...s, jawaban: jawabanSim.filter((j) => j.sesiId === s.id) })),
    kartuBelajar: kartu.map(({ userId: _u, ...k }) => k),
    lencana: lencana.map(({ userId: _u, ...l }) => l),
    laporanSoal: laporan,
  };
}

export const hapusInput = z.object({
  konfirmasi: z.literal("HAPUS", "Ketik HAPUS (huruf kapital) untuk mengonfirmasi"),
  sandi: z.string().min(1, "Isi kata sandi").max(128),
});

export type HasilHapus =
  { ok: true } | { ok: false; alasan: "sandi-salah" | "admin-terakhir" | "tidak-ditemukan" };

/**
 * Hapus akun permanen: verifikasi sandi, lalu hapus laporan soal milik pengguna (teks bebas)
 * dan baris `user` (semua data aktivitas, sesi, akun ikut terhapus lewat ON DELETE CASCADE).
 * Admin terakhir tidak boleh menghapus dirinya agar situs tidak kehilangan pengelola.
 */
export async function hapusAkun(
  db: Db,
  auth: Auth,
  aktor: Aktor,
  input: z.input<typeof hapusInput>,
): Promise<HasilHapus> {
  const v = hapusInput.parse(input);
  const [u] = await db.select({ role: user.role }).from(user).where(eq(user.id, aktor.id));
  if (!u) return { ok: false, alasan: "tidak-ditemukan" };
  const [kred] = await db
    .select({ hash: account.password })
    .from(account)
    .where(and(eq(account.userId, aktor.id), eq(account.providerId, "credential")));
  const ctx = await auth.$context;
  const cocok = kred?.hash
    ? await ctx.password.verify({ hash: kred.hash, password: v.sandi })
    : false;
  if (!cocok) return { ok: false, alasan: "sandi-salah" };
  if (u.role === "admin") {
    const [lain] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(user)
      .where(and(eq(user.role, "admin"), ne(user.id, aktor.id)));
    if (!lain.n) return { ok: false, alasan: "admin-terakhir" };
  }
  await db.transaction(async (tx) => {
    await tx.delete(laporanSoal).where(eq(laporanSoal.userId, aktor.id));
    await tx.delete(user).where(eq(user.id, aktor.id));
  });
  return { ok: true };
}
