/**
 * Skema basis data Smartens (docs/ARSITEKTUR.md §5).
 * Tabel akun mengikuti struktur inti Better Auth + plugin admin; dicocokkan ulang dengan
 * `better-auth generate` di T-06.
 */
import type { FigurTersimpan } from "@/lib/figural/model";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const waktu = (nama: string) => timestamp(nama, { withTimezone: true, mode: "date" });
const dibuatPada = () => waktu("created_at").notNull().defaultNow();
const diubahPada = () =>
  waktu("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ─── Enum ────────────────────────────────────────────────────────────────────
export const peranEnum = pgEnum("peran", ["admin", "peserta"]);
export const kesulitanEnum = pgEnum("kesulitan", ["mudah", "sedang", "sulit"]);
export const tipeSoalEnum = pgEnum("tipe_soal", ["pilihan_tunggal", "tkp_berbobot", "figural"]);
export const statusSoalEnum = pgEnum("status_soal", ["perlu_ditinjau", "terverifikasi", "ditolak"]);
export const statusKontenEnum = pgEnum("status_konten", ["draf", "disetujui"]);
export const kelompokTopikEnum = pgEnum("kelompok_topik", ["verbal", "numerik", "figural"]);
export const jenisSimulasiEnum = pgEnum("jenis_simulasi", ["skd", "skb"]);
export const statusSesiEnum = pgEnum("status_sesi", ["berjalan", "selesai"]);

// ─── 5.1 Akun (Better Auth) ──────────────────────────────────────────────────
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(), // nama panggilan
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: dibuatPada(),
  updatedAt: diubahPada(),
  // plugin admin
  role: peranEnum("role").notNull().default("peserta"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: waktu("ban_expires"),
  // tambahan Smartens
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  timezone: text("timezone").notNull().default("Asia/Jakarta"),
  consentVersion: text("consent_version"),
  consentAt: waktu("consent_at"),
  targetJabatanId: uuid("target_jabatan_id").references(() => jabatan.id, {
    onDelete: "set null",
  }),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: waktu("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: dibuatPada(),
    updatedAt: diubahPada(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: waktu("access_token_expires_at"),
    refreshTokenExpiresAt: waktu("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: dibuatPada(),
    updatedAt: diubahPada(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: waktu("expires_at").notNull(),
  createdAt: dibuatPada(),
  updatedAt: diubahPada(),
});

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const inviteCode = pgTable(
  "invite_code",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    maxUses: integer("max_uses").notNull().default(1),
    usedCount: integer("used_count").notNull().default(0),
    expiresAt: waktu("expires_at"),
    aktif: boolean("aktif").notNull().default(true),
    note: text("note"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: dibuatPada(),
  },
  (t) => [check("invite_kuota_valid", sql`${t.usedCount} >= 0 AND ${t.usedCount} <= ${t.maxUses}`)],
);

// ─── 5.2 Kisi-kisi, konten, pengaturan ───────────────────────────────────────
export const subtes = pgTable("subtes", {
  kode: text("kode").primaryKey(), // TWK | TIU | TKP | SKB
  nama: text("nama").notNull(),
  urutan: integer("urutan").notNull(),
});

export const topik = pgTable(
  "topik",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    subtesKode: text("subtes_kode")
      .notNull()
      .references(() => subtes.kode),
    kelompok: kelompokTopikEnum("kelompok"),
    parentId: uuid("parent_id"),
    slug: text("slug").notNull(),
    nama: text("nama").notNull(),
    tujuanPengukuran: text("tujuan_pengukuran"),
    acuan: text("acuan"),
    resmi: boolean("resmi").notNull().default(false),
    status: statusKontenEnum("status").notNull().default("draf"),
    urutan: integer("urutan").notNull().default(0),
    createdAt: dibuatPada(),
    updatedAt: diubahPada(),
  },
  (t) => [
    uniqueIndex("topik_subtes_slug_uq").on(t.subtesKode, t.slug),
    index("topik_subtes_parent_idx").on(t.subtesKode, t.parentId),
    foreignKey({ columns: [t.parentId], foreignColumns: [t.id], name: "topik_parent_fk" }),
  ],
);

export const jabatan = pgTable("jabatan", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nama: text("nama").notNull(),
  uraian: text("uraian").notNull(),
  kompetensi: jsonb("kompetensi").$type<string[]>().notNull().default([]),
  jumlahSoal: integer("jumlah_soal").notNull().default(100),
  durasiMenit: integer("durasi_menit").notNull().default(90),
  status: statusKontenEnum("status").notNull().default("draf"),
  contentHash: text("content_hash"),
  createdAt: dibuatPada(),
  updatedAt: diubahPada(),
});

export type OpsiSoal = { k: "A" | "B" | "C" | "D" | "E"; teks: string; bobot?: number };
export type Pembahasan = {
  langkah: string[];
  rumusCepat?: string | null;
  trik?: string | null;
  alasanBobot?: Partial<Record<OpsiSoal["k"], string>> | null;
};

export const soal = pgTable(
  "soal",
  {
    id: text("id").primaryKey(), // ID tetap dari berkas konten
    subtesKode: text("subtes_kode")
      .notNull()
      .references(() => subtes.kode),
    topikId: uuid("topik_id").references(() => topik.id),
    subtopikId: uuid("subtopik_id").references(() => topik.id),
    jabatanId: uuid("jabatan_id").references(() => jabatan.id),
    kesulitan: kesulitanEnum("kesulitan").notNull(),
    tipe: tipeSoalEnum("tipe").notNull(),
    pertanyaan: text("pertanyaan").notNull(),
    figur: jsonb("figur").$type<FigurTersimpan>(),
    opsi: jsonb("opsi").$type<OpsiSoal[]>().notNull(),
    kunci: text("kunci"),
    pembahasan: jsonb("pembahasan").$type<Pembahasan>().notNull(),
    versiSederhana: text("versi_sederhana"),
    status: statusSoalEnum("status").notNull().default("perlu_ditinjau"),
    bendera: text("bendera")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    dibuatAi: boolean("dibuat_ai").notNull().default(true),
    modelAi: text("model_ai"),
    batch: text("batch"),
    contentHash: text("content_hash").notNull(),
    versi: integer("versi").notNull().default(1),
    ditinjauOleh: text("ditinjau_oleh").references(() => user.id, { onDelete: "set null" }),
    ditinjauPada: waktu("ditinjau_pada"),
    alasanTolak: text("alasan_tolak"),
    createdAt: dibuatPada(),
    updatedAt: diubahPada(),
  },
  (t) => [
    index("soal_pilih_idx").on(t.subtesKode, t.topikId, t.kesulitan, t.status),
    index("soal_jabatan_idx").on(t.jabatanId, t.status),
    index("soal_status_idx").on(t.status),
    check(
      "soal_kunci_sesuai_tipe",
      sql`(${t.tipe} = 'tkp_berbobot' AND ${t.kunci} IS NULL) OR (${t.tipe} <> 'tkp_berbobot' AND ${t.kunci} IN ('A','B','C','D','E'))`,
    ),
    check(
      "soal_sumber_topik",
      sql`(${t.subtesKode} = 'SKB' AND ${t.jabatanId} IS NOT NULL) OR (${t.subtesKode} <> 'SKB' AND ${t.topikId} IS NOT NULL)`,
    ),
  ],
);

export const materi = pgTable("materi", {
  id: uuid("id").primaryKey().defaultRandom(),
  topikId: uuid("topik_id")
    .notNull()
    .unique()
    .references(() => topik.id),
  ringkasan: text("ringkasan").notNull(),
  versiSederhana: text("versi_sederhana"),
  status: statusKontenEnum("status").notNull().default("draf"),
  contentHash: text("content_hash").notNull(),
  createdAt: dibuatPada(),
  updatedAt: diubahPada(),
});

export const kartu = pgTable(
  "kartu",
  {
    id: text("id").primaryKey(),
    topikId: uuid("topik_id")
      .notNull()
      .references(() => topik.id),
    depan: text("depan").notNull(),
    belakang: text("belakang").notNull(),
    status: statusKontenEnum("status").notNull().default("draf"),
    contentHash: text("content_hash").notNull(),
    createdAt: dibuatPada(),
    updatedAt: diubahPada(),
  },
  (t) => [index("kartu_topik_idx").on(t.topikId)],
);

export const laporanSoal = pgTable(
  "laporan_soal",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    soalId: text("soal_id")
      .notNull()
      .references(() => soal.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    alasan: text("alasan").notNull(),
    dibuatPada: waktu("dibuat_pada").notNull().defaultNow(),
    selesaiPada: waktu("selesai_pada"),
  },
  (t) => [index("laporan_terbuka_idx").on(t.selesaiPada)],
);

export const pengaturan = pgTable("pengaturan", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  acuan: text("acuan"),
  diubahOleh: text("diubah_oleh").references(() => user.id, { onDelete: "set null" }),
  diubahPada: waktu("diubah_pada")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const importRun = pgTable("import_run", {
  id: uuid("id").primaryKey().defaultRandom(),
  mulai: waktu("mulai").notNull().defaultNow(),
  selesai: waktu("selesai"),
  file: jsonb("file").$type<string[]>().notNull().default([]),
  baru: integer("baru").notNull().default(0),
  diperbarui: integer("diperbarui").notNull().default(0),
  kembaliDitinjau: integer("kembali_ditinjau").notNull().default(0),
  ditolak: integer("ditolak").notNull().default(0),
  log: jsonb("log").$type<string[]>().notNull().default([]),
});

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    aksi: text("aksi").notNull(),
    target: text("target"),
    meta: jsonb("meta"),
    waktu: waktu("waktu").notNull().defaultNow(),
  },
  (t) => [index("audit_waktu_idx").on(t.waktu)],
);

// ─── 5.3 Aktivitas belajar (data pribadi; terhapus bersama akun) ─────────────
const milikUser = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const jawabanLatihan = pgTable(
  "jawaban_latihan",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: milikUser(),
    soalId: text("soal_id")
      .notNull()
      .references(() => soal.id, { onDelete: "cascade" }),
    pilihan: text("pilihan").notNull(),
    skor: integer("skor").notNull(),
    dijawabPada: waktu("dijawab_pada").notNull().defaultNow(),
  },
  (t) => [
    index("jl_user_waktu_idx").on(t.userId, t.dijawabPada),
    index("jl_user_soal_idx").on(t.userId, t.soalId),
  ],
);

/** Skor sesi (dihitung server saat finalisasi; bentuk rinci ada di lib/penilaian/skor). */
export type SkorSimulasi = {
  perSubtes: Record<
    string,
    { skor: number; maks: number; jumlah: number; dijawab: number; kosong: number; benar: number }
  >;
  total: number;
  maks: number;
  skema: {
    kode: string;
    nama: string;
    acuan: string;
    memenuhi: boolean;
    syarat: { kunci: string; minimum: number; nilai: number; terpenuhi: boolean }[];
  }[];
};

export const sesiSimulasi = pgTable(
  "sesi_simulasi",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: milikUser(),
    jenis: jenisSimulasiEnum("jenis").notNull(),
    jabatanId: uuid("jabatan_id").references(() => jabatan.id),
    durasiMenit: integer("durasi_menit").notNull(),
    mulaiPada: waktu("mulai_pada").notNull().defaultNow(),
    batasPada: waktu("batas_pada").notNull(),
    selesaiPada: waktu("selesai_pada"),
    status: statusSesiEnum("status").notNull().default("berjalan"),
    soalIds: text("soal_ids").array().notNull(),
    skor: jsonb("skor").$type<SkorSimulasi>(),
    snapshotPengaturan: jsonb("snapshot_pengaturan").notNull(),
  },
  (t) => [
    index("sesi_user_mulai_idx").on(t.userId, t.mulaiPada.desc()),
    uniqueIndex("sesi_satu_berjalan_uq")
      .on(t.userId)
      .where(sql`${t.status} = 'berjalan'`),
  ],
);

export const jawabanSimulasi = pgTable(
  "jawaban_simulasi",
  {
    sesiId: uuid("sesi_id")
      .notNull()
      .references(() => sesiSimulasi.id, { onDelete: "cascade" }),
    posisi: integer("posisi").notNull(),
    soalId: text("soal_id")
      .notNull()
      .references(() => soal.id),
    pilihan: text("pilihan"),
    ragu: boolean("ragu").notNull().default(false),
    diubahPada: waktu("diubah_pada").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.sesiId, t.posisi] })],
);

export const ulasanKartu = pgTable(
  "ulasan_kartu",
  {
    userId: milikUser(),
    kartuId: text("kartu_id")
      .notNull()
      .references(() => kartu.id, { onDelete: "cascade" }),
    kotak: integer("kotak").notNull().default(1),
    jatuhTempo: waktu("jatuh_tempo").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.kartuId] }),
    index("ulasan_jatuh_tempo_idx").on(t.userId, t.jatuhTempo),
    check("ulasan_kotak_valid", sql`${t.kotak} BETWEEN 1 AND 5`),
  ],
);

export const aktivitasHarian = pgTable(
  "aktivitas_harian",
  {
    userId: milikUser(),
    tanggal: date("tanggal", { mode: "string" }).notNull(),
    jumlahJawaban: integer("jumlah_jawaban").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.tanggal] })],
);

export const lencanaPengguna = pgTable(
  "lencana_pengguna",
  {
    userId: milikUser(),
    kode: text("kode").notNull(),
    diraihPada: waktu("diraih_pada").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kode] })],
);
