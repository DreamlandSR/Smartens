CREATE TYPE "public"."jenis_simulasi" AS ENUM('skd', 'skb');--> statement-breakpoint
CREATE TYPE "public"."kelompok_topik" AS ENUM('verbal', 'numerik', 'figural');--> statement-breakpoint
CREATE TYPE "public"."kesulitan" AS ENUM('mudah', 'sedang', 'sulit');--> statement-breakpoint
CREATE TYPE "public"."peran" AS ENUM('admin', 'peserta');--> statement-breakpoint
CREATE TYPE "public"."status_konten" AS ENUM('draf', 'disetujui');--> statement-breakpoint
CREATE TYPE "public"."status_sesi" AS ENUM('berjalan', 'selesai');--> statement-breakpoint
CREATE TYPE "public"."status_soal" AS ENUM('perlu_ditinjau', 'terverifikasi', 'ditolak');--> statement-breakpoint
CREATE TYPE "public"."tipe_soal" AS ENUM('pilihan_tunggal', 'tkp_berbobot', 'figural');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "aktivitas_harian" (
	"user_id" text NOT NULL,
	"tanggal" date NOT NULL,
	"jumlah_jawaban" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "aktivitas_harian_user_id_tanggal_pk" PRIMARY KEY("user_id","tanggal")
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" text,
	"aksi" text NOT NULL,
	"target" text,
	"meta" jsonb,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mulai" timestamp with time zone DEFAULT now() NOT NULL,
	"selesai" timestamp with time zone,
	"file" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"baru" integer DEFAULT 0 NOT NULL,
	"diperbarui" integer DEFAULT 0 NOT NULL,
	"kembali_ditinjau" integer DEFAULT 0 NOT NULL,
	"ditolak" integer DEFAULT 0 NOT NULL,
	"log" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invite_code" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"max_uses" integer DEFAULT 1 NOT NULL,
	"used_count" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone,
	"aktif" boolean DEFAULT true NOT NULL,
	"note" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invite_code_code_unique" UNIQUE("code"),
	CONSTRAINT "invite_kuota_valid" CHECK ("invite_code"."used_count" >= 0 AND "invite_code"."used_count" <= "invite_code"."max_uses")
);
--> statement-breakpoint
CREATE TABLE "jabatan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"uraian" text NOT NULL,
	"kompetensi" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"jumlah_soal" integer DEFAULT 100 NOT NULL,
	"durasi_menit" integer DEFAULT 90 NOT NULL,
	"status" "status_konten" DEFAULT 'draf' NOT NULL,
	"content_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jabatan_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "jawaban_latihan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"soal_id" text NOT NULL,
	"pilihan" text NOT NULL,
	"skor" integer NOT NULL,
	"dijawab_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "jawaban_simulasi" (
	"sesi_id" uuid NOT NULL,
	"posisi" integer NOT NULL,
	"soal_id" text NOT NULL,
	"pilihan" text,
	"ragu" boolean DEFAULT false NOT NULL,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jawaban_simulasi_sesi_id_posisi_pk" PRIMARY KEY("sesi_id","posisi")
);
--> statement-breakpoint
CREATE TABLE "kartu" (
	"id" text PRIMARY KEY NOT NULL,
	"topik_id" uuid NOT NULL,
	"depan" text NOT NULL,
	"belakang" text NOT NULL,
	"status" "status_konten" DEFAULT 'draf' NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "laporan_soal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"soal_id" text NOT NULL,
	"user_id" text,
	"alasan" text NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"selesai_pada" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "lencana_pengguna" (
	"user_id" text NOT NULL,
	"kode" text NOT NULL,
	"diraih_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lencana_pengguna_user_id_kode_pk" PRIMARY KEY("user_id","kode")
);
--> statement-breakpoint
CREATE TABLE "materi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"topik_id" uuid NOT NULL,
	"ringkasan" text NOT NULL,
	"versi_sederhana" text,
	"status" "status_konten" DEFAULT 'draf' NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "materi_topik_id_unique" UNIQUE("topik_id")
);
--> statement-breakpoint
CREATE TABLE "pengaturan" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"acuan" text,
	"diubah_oleh" text,
	"diubah_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "sesi_simulasi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"jenis" "jenis_simulasi" NOT NULL,
	"jabatan_id" uuid,
	"durasi_menit" integer NOT NULL,
	"mulai_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"batas_pada" timestamp with time zone NOT NULL,
	"selesai_pada" timestamp with time zone,
	"status" "status_sesi" DEFAULT 'berjalan' NOT NULL,
	"soal_ids" text[] NOT NULL,
	"skor" jsonb,
	"snapshot_pengaturan" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"impersonated_by" text,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "soal" (
	"id" text PRIMARY KEY NOT NULL,
	"subtes_kode" text NOT NULL,
	"topik_id" uuid,
	"subtopik_id" uuid,
	"jabatan_id" uuid,
	"kesulitan" "kesulitan" NOT NULL,
	"tipe" "tipe_soal" NOT NULL,
	"pertanyaan" text NOT NULL,
	"figur" jsonb,
	"opsi" jsonb NOT NULL,
	"kunci" text,
	"pembahasan" jsonb NOT NULL,
	"versi_sederhana" text,
	"status" "status_soal" DEFAULT 'perlu_ditinjau' NOT NULL,
	"bendera" text[] DEFAULT '{}'::text[] NOT NULL,
	"dibuat_ai" boolean DEFAULT true NOT NULL,
	"model_ai" text,
	"batch" text,
	"content_hash" text NOT NULL,
	"versi" integer DEFAULT 1 NOT NULL,
	"ditinjau_oleh" text,
	"ditinjau_pada" timestamp with time zone,
	"alasan_tolak" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "soal_kunci_sesuai_tipe" CHECK (("soal"."tipe" = 'tkp_berbobot' AND "soal"."kunci" IS NULL) OR ("soal"."tipe" <> 'tkp_berbobot' AND "soal"."kunci" IN ('A','B','C','D','E'))),
	CONSTRAINT "soal_sumber_topik" CHECK (("soal"."subtes_kode" = 'SKB' AND "soal"."jabatan_id" IS NOT NULL) OR ("soal"."subtes_kode" <> 'SKB' AND "soal"."topik_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "subtes" (
	"kode" text PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"urutan" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topik" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subtes_kode" text NOT NULL,
	"kelompok" "kelompok_topik",
	"parent_id" uuid,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"tujuan_pengukuran" text,
	"acuan" text,
	"resmi" boolean DEFAULT false NOT NULL,
	"status" "status_konten" DEFAULT 'draf' NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ulasan_kartu" (
	"user_id" text NOT NULL,
	"kartu_id" text NOT NULL,
	"kotak" integer DEFAULT 1 NOT NULL,
	"jatuh_tempo" timestamp with time zone NOT NULL,
	CONSTRAINT "ulasan_kartu_user_id_kartu_id_pk" PRIMARY KEY("user_id","kartu_id"),
	CONSTRAINT "ulasan_kotak_valid" CHECK ("ulasan_kartu"."kotak" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"role" "peran" DEFAULT 'peserta' NOT NULL,
	"banned" boolean DEFAULT false,
	"ban_reason" text,
	"ban_expires" timestamp with time zone,
	"must_change_password" boolean DEFAULT false NOT NULL,
	"timezone" text DEFAULT 'Asia/Jakarta' NOT NULL,
	"consent_version" text,
	"consent_at" timestamp with time zone,
	"target_jabatan_id" uuid,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aktivitas_harian" ADD CONSTRAINT "aktivitas_harian_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invite_code" ADD CONSTRAINT "invite_code_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jawaban_latihan" ADD CONSTRAINT "jawaban_latihan_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jawaban_latihan" ADD CONSTRAINT "jawaban_latihan_soal_id_soal_id_fk" FOREIGN KEY ("soal_id") REFERENCES "public"."soal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jawaban_simulasi" ADD CONSTRAINT "jawaban_simulasi_sesi_id_sesi_simulasi_id_fk" FOREIGN KEY ("sesi_id") REFERENCES "public"."sesi_simulasi"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jawaban_simulasi" ADD CONSTRAINT "jawaban_simulasi_soal_id_soal_id_fk" FOREIGN KEY ("soal_id") REFERENCES "public"."soal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kartu" ADD CONSTRAINT "kartu_topik_id_topik_id_fk" FOREIGN KEY ("topik_id") REFERENCES "public"."topik"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "laporan_soal" ADD CONSTRAINT "laporan_soal_soal_id_soal_id_fk" FOREIGN KEY ("soal_id") REFERENCES "public"."soal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "laporan_soal" ADD CONSTRAINT "laporan_soal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lencana_pengguna" ADD CONSTRAINT "lencana_pengguna_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materi" ADD CONSTRAINT "materi_topik_id_topik_id_fk" FOREIGN KEY ("topik_id") REFERENCES "public"."topik"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengaturan" ADD CONSTRAINT "pengaturan_diubah_oleh_user_id_fk" FOREIGN KEY ("diubah_oleh") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi_simulasi" ADD CONSTRAINT "sesi_simulasi_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesi_simulasi" ADD CONSTRAINT "sesi_simulasi_jabatan_id_jabatan_id_fk" FOREIGN KEY ("jabatan_id") REFERENCES "public"."jabatan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soal" ADD CONSTRAINT "soal_subtes_kode_subtes_kode_fk" FOREIGN KEY ("subtes_kode") REFERENCES "public"."subtes"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soal" ADD CONSTRAINT "soal_topik_id_topik_id_fk" FOREIGN KEY ("topik_id") REFERENCES "public"."topik"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soal" ADD CONSTRAINT "soal_subtopik_id_topik_id_fk" FOREIGN KEY ("subtopik_id") REFERENCES "public"."topik"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soal" ADD CONSTRAINT "soal_jabatan_id_jabatan_id_fk" FOREIGN KEY ("jabatan_id") REFERENCES "public"."jabatan"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soal" ADD CONSTRAINT "soal_ditinjau_oleh_user_id_fk" FOREIGN KEY ("ditinjau_oleh") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topik" ADD CONSTRAINT "topik_subtes_kode_subtes_kode_fk" FOREIGN KEY ("subtes_kode") REFERENCES "public"."subtes"("kode") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topik" ADD CONSTRAINT "topik_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."topik"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ulasan_kartu" ADD CONSTRAINT "ulasan_kartu_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ulasan_kartu" ADD CONSTRAINT "ulasan_kartu_kartu_id_kartu_id_fk" FOREIGN KEY ("kartu_id") REFERENCES "public"."kartu"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_target_jabatan_id_jabatan_id_fk" FOREIGN KEY ("target_jabatan_id") REFERENCES "public"."jabatan"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_waktu_idx" ON "audit_log" USING btree ("waktu");--> statement-breakpoint
CREATE INDEX "jl_user_waktu_idx" ON "jawaban_latihan" USING btree ("user_id","dijawab_pada");--> statement-breakpoint
CREATE INDEX "jl_user_soal_idx" ON "jawaban_latihan" USING btree ("user_id","soal_id");--> statement-breakpoint
CREATE INDEX "kartu_topik_idx" ON "kartu" USING btree ("topik_id");--> statement-breakpoint
CREATE INDEX "laporan_terbuka_idx" ON "laporan_soal" USING btree ("selesai_pada");--> statement-breakpoint
CREATE INDEX "sesi_user_mulai_idx" ON "sesi_simulasi" USING btree ("user_id","mulai_pada" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "sesi_satu_berjalan_uq" ON "sesi_simulasi" USING btree ("user_id") WHERE "sesi_simulasi"."status" = 'berjalan';--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "soal_pilih_idx" ON "soal" USING btree ("subtes_kode","topik_id","kesulitan","status");--> statement-breakpoint
CREATE INDEX "soal_jabatan_idx" ON "soal" USING btree ("jabatan_id","status");--> statement-breakpoint
CREATE INDEX "soal_status_idx" ON "soal" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "topik_subtes_slug_uq" ON "topik" USING btree ("subtes_kode","slug");--> statement-breakpoint
CREATE INDEX "topik_subtes_parent_idx" ON "topik" USING btree ("subtes_kode","parent_id");--> statement-breakpoint
CREATE INDEX "ulasan_jatuh_tempo_idx" ON "ulasan_kartu" USING btree ("user_id","jatuh_tempo");