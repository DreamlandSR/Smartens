/**
 * Menyiapkan DB untuk e2e (PGlite socket lokal, data uji fiktif):
 * migrasi → seed kisi-kisi → admin uji → kode undangan uji.
 * HANYA untuk host lokal; menolak berjalan terhadap DB lain.
 */
import path from "node:path";
import { and, eq, inArray, or } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { inviteCode, jabatan, soal, topik, user } from "../src/db/schema";
import { hostLokal, sambungDb } from "../src/db/sambung";
import { imporKonten } from "../src/db/impor-konten";
import { seedDasar } from "../src/db/seed";
import { validasiKonten } from "../src/lib/content/validasi";
import { muatKontenDasar } from "../src/lib/content/muat";
import { VERSI_PERSETUJUAN } from "../src/lib/auth/konstanta";
import { buatAuth } from "../src/server/auth";
import { E2E } from "../tests/e2e/data-uji";
import { bacaKontenUji } from "../tests/bantuan/konten-uji";

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!hostLokal(url)) throw new Error("e2e-siapkan hanya untuk DB lokal");
  const { db, tutup } = sambungDb(url);
  try {
    await migrate(db as never, { migrationsFolder: path.join(process.cwd(), "src/db/migrations") });
    const { kisiKisi, seleksi } = await muatKontenDasar();
    await seedDasar(db, kisiKisi, seleksi);
    // Batch percobaan dari content/ sebagai data tinjauan (+ batch figural, lihat di bawah,
    // + 3 jabatan SKB dengan 10 soal contoh masing-masing untuk /admin/jabatan).
    const berkas = await bacaKontenUji({ figural: true, skb: true });
    const laporan = validasiKonten({ kisiKisi, ...berkas });
    await imporKonten(db, {
      kisiKisi,
      seleksi,
      laporan,
      berkas: [...berkas.soal, ...berkas.materi, ...berkas.jabatan].map((b) => b.path),
    });
    // Soal terverifikasi untuk simulasi uji: topik yang tidak disentuh spec tinjauan/latihan.
    const topikSim = await db
      .select({ id: topik.id })
      .from(topik)
      .where(
        or(
          and(eq(topik.subtesKode, "TWK"), eq(topik.slug, E2E.topikSimulasi.TWK)),
          and(eq(topik.subtesKode, "TIU"), eq(topik.slug, E2E.topikSimulasi.TIU)),
          and(eq(topik.subtesKode, "TKP"), eq(topik.slug, E2E.topikSimulasi.TKP)),
        ),
      );
    await db
      .update(soal)
      .set({ status: "terverifikasi", ditinjauPada: new Date() })
      .where(
        inArray(
          soal.topikId,
          topikSim.map((t) => t.id),
        ),
      );

    // Soal figural langsung terverifikasi: tidak menambah antrean tinjauan yang diuji, dan ikut
    // terpilih di simulasi sesuai kuota topik.
    await db
      .update(soal)
      .set({ status: "terverifikasi", ditinjauPada: new Date() })
      .where(eq(soal.tipe, "figural"));

    // SKB: Pranata Komputer disetujui dan 10 soalnya terverifikasi untuk e2e peserta (/skb).
    // Guru dibiarkan draf untuk e2e admin (/admin/jabatan); Analis SDM draf (tak terlihat peserta).
    const [pk] = await db
      .update(jabatan)
      .set({ status: "disetujui" })
      .where(eq(jabatan.slug, "pranata-komputer-ahli-pertama"))
      .returning({ id: jabatan.id });
    await db
      .update(soal)
      .set({ status: "terverifikasi", ditinjauPada: new Date() })
      .where(eq(soal.jabatanId, pk.id));

    // Satu subtopik turunan berstatus draf untuk diuji di /admin/kisi-kisi.
    const [induk] = await db
      .select({ id: topik.id })
      .from(topik)
      .where(and(eq(topik.subtesKode, "TIU"), eq(topik.slug, "deret-angka")));
    await db
      .insert(topik)
      .values({
        subtesKode: "TIU",
        parentId: induk.id,
        slug: "deret-bertingkat-uji",
        nama: "Deret bertingkat uji",
        resmi: false,
        status: "draf",
      })
      .onConflictDoNothing();

    const ada = await db.select().from(user).where(eq(user.email, E2E.admin.email));
    if (!ada.length) {
      const auth = buatAuth({
        db,
        secret: process.env.BETTER_AUTH_SECRET!,
        baseURL: process.env.BETTER_AUTH_URL!,
        denganNextCookies: false,
      });
      const r = await auth.api.signUpEmail({
        body: { name: E2E.admin.nama, email: E2E.admin.email, password: E2E.admin.sandi },
      });
      await db
        .update(user)
        .set({ role: "admin", consentVersion: VERSI_PERSETUJUAN, consentAt: new Date() })
        .where(eq(user.id, r.user.id));
      await db
        .insert(inviteCode)
        .values({ code: E2E.undangan, maxUses: 100, createdBy: r.user.id });
      const adminKonten = await auth.api.signUpEmail({
        body: {
          name: E2E.adminKonten.nama,
          email: E2E.adminKonten.email,
          password: E2E.adminKonten.sandi,
        },
      });
      await db
        .update(user)
        .set({ role: "admin", consentVersion: VERSI_PERSETUJUAN, consentAt: new Date() })
        .where(eq(user.id, adminKonten.user.id));
      // Peserta dengan persetujuan versi lama (uji persetujuan ulang).
      const lama = await auth.api.signUpEmail({
        body: { name: "Peserta Lama", email: E2E.lama.email, password: E2E.lama.sandi },
      });
      await db
        .update(user)
        .set({ consentVersion: "2026-01-01", consentAt: new Date("2026-01-01T00:00:00Z") })
        .where(eq(user.id, lama.user.id));
    }
    console.log("✓ DB e2e siap");
  } finally {
    await tutup();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
