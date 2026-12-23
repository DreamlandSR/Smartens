/**
 * Validasi seluruh konten (fungsi murni; IO ada di scripts/content-validate.ts).
 * Galat = konten ditolak (CI gagal). Bendera = boleh diimpor, tetapi diprioritaskan saat tinjauan.
 */
import type { z } from "zod";
import { periksaFigural } from "./figural";
import { periksaHitung } from "./hitung";
import { adaHtmlMentah } from "@/lib/tampilan/markdown";
import { AMBANG_TOLAK, cariMirip } from "./kemiripan";
import {
  batchSoalSchema,
  jabatanSchema,
  materiSchema,
  type BatchSoal,
  type JabatanKonten,
  type KisiKisi,
  type MateriKonten,
  type SoalKonten,
} from "./schema";

export type BerkasKonten = { path: string; data: unknown };

export type Temuan = {
  tingkat: "galat" | "bendera";
  berkas: string;
  id?: string;
  aturan: string;
  pesan: string;
};

export type SoalTervalidasi = { berkas: string; batch: BatchSoal; soal: SoalKonten };

export type LaporanValidasi = {
  temuan: Temuan[];
  /** Bendera per ID soal (untuk kolom `soal.bendera` saat impor). */
  bendera: Map<string, string[]>;
  soal: SoalTervalidasi[];
  materi: { berkas: string; materi: MateriKonten }[];
  jabatan: { berkas: string; jabatan: JabatanKonten }[];
};

function formatZod(e: z.ZodError): string[] {
  return e.issues.map((i) => `${i.path.length ? i.path.join(".") : "(akar)"}: ${i.message}`);
}

export function validasiKonten(input: {
  kisiKisi: KisiKisi;
  soal: BerkasKonten[];
  materi: BerkasKonten[];
  jabatan: BerkasKonten[];
}): LaporanValidasi {
  const temuan: Temuan[] = [];
  const bendera = new Map<string, string[]>();
  const tambahBendera = (id: string, b: string) => {
    const d = bendera.get(id) ?? [];
    if (!d.includes(b)) d.push(b);
    bendera.set(id, d);
  };
  const galat = (berkas: string, aturan: string, pesan: string, id?: string) =>
    temuan.push({ tingkat: "galat", berkas, aturan, pesan, id });
  const tandai = (berkas: string, aturan: string, pesan: string, id: string) => {
    temuan.push({ tingkat: "bendera", berkas, aturan, pesan, id });
    tambahBendera(id, aturan);
  };

  const topikAda = new Set(input.kisiKisi.topik.map((t) => `${t.subtes}/${t.slug}`));
  const subtopik = new Map(
    input.kisiKisi.subtopik.map((s) => [`${s.subtes}/${s.topik}/${s.slug}`, s.status]),
  );

  // Jabatan
  const jabatan: LaporanValidasi["jabatan"] = [];
  for (const b of input.jabatan) {
    const r = jabatanSchema.safeParse(b.data);
    if (!r.success) {
      formatZod(r.error).forEach((m) => galat(b.path, "skema", m));
      continue;
    }
    if (jabatan.some((j) => j.jabatan.slug === r.data.slug)) {
      galat(b.path, "jabatan-ganda", `jabatan ${r.data.slug} sudah ada`);
      continue;
    }
    const lokasiJabatan = `content/skb/${r.data.slug}/jabatan.json`;
    if (b.path.replaceAll("\\", "/") !== lokasiJabatan) {
      galat(b.path, "lokasi", `berkas jabatan ${r.data.slug} harus berada di ${lokasiJabatan}`);
      continue;
    }
    jabatan.push({ berkas: b.path, jabatan: r.data });
  }
  const jabatanAda = new Set(jabatan.map((j) => j.jabatan.slug));

  // Soal
  const soal: SoalTervalidasi[] = [];
  const idTerpakai = new Map<string, string>();
  const batchTerpakai = new Map<string, string>();
  for (const b of input.soal) {
    const r = batchSoalSchema.safeParse(b.data);
    if (!r.success) {
      formatZod(r.error).forEach((m) => galat(b.path, "skema", m));
      continue;
    }
    const batch = r.data;
    const batchLain = batchTerpakai.get(batch.batch);
    if (batchLain)
      galat(b.path, "batch-ganda", `nama batch ${batch.batch} sudah dipakai di ${batchLain}`);
    batchTerpakai.set(batch.batch, b.path);

    for (const s of batch.soal) {
      const lain = idTerpakai.get(s.id);
      if (lain) {
        galat(b.path, "id-ganda", `ID sudah dipakai di ${lain}`, s.id);
        continue;
      }
      idTerpakai.set(s.id, b.path);
      let ok = true;

      const diFolderSkb = b.path.replaceAll("\\", "/").startsWith("content/skb/");
      if (s.subtes === "SKB") {
        const folder = `content/skb/${s.jabatan}/soal/`;
        if (!jabatanAda.has(s.jabatan!)) {
          galat(b.path, "jabatan-tidak-ada", `jabatan ${s.jabatan} belum punya jabatan.json`, s.id);
          ok = false;
        } else if (!b.path.replaceAll("\\", "/").startsWith(folder)) {
          galat(b.path, "lokasi", `soal SKB ${s.jabatan} harus berada di ${folder}`, s.id);
          ok = false;
        }
      } else if (diFolderSkb) {
        galat(b.path, "lokasi", "folder content/skb/ hanya untuk soal SKB", s.id);
        ok = false;
      } else if (!topikAda.has(`${s.subtes}/${s.topik}`)) {
        galat(
          b.path,
          "topik-tidak-ada",
          `topik ${s.subtes}/${s.topik} tidak ada di kisi-kisi`,
          s.id,
        );
        ok = false;
      } else if (s.subtopik) {
        const st = subtopik.get(`${s.subtes}/${s.topik}/${s.subtopik}`);
        if (!st) {
          galat(
            b.path,
            "subtopik-tidak-terdaftar",
            `subtopik ${s.subtopik} belum terdaftar di kisi-kisi (tambahkan sebagai draf)`,
            s.id,
          );
          ok = false;
        } else if (st === "draf") {
          tandai(b.path, "subtopik-draf", `subtopik ${s.subtopik} masih draf`, s.id);
        }
      }

      const h = periksaHitung(s);
      if (h && !h.ok) {
        galat(b.path, "hitung", h.pesan, s.id);
        ok = false;
      }

      if (s.figur) {
        const f = periksaFigural(s);
        if (f) {
          galat(b.path, "figural", f, s.id);
          ok = false;
        }
      } else if (!s.periksa) tandai(b.path, "belum-diperiksa", "belum melalui /periksa-soal", s.id);
      else if (s.periksa.hasil === "beda")
        tandai(
          b.path,
          "periksa-beda",
          `AI pemeriksa menjawab ${s.periksa.jawabanAi ?? "?"}, kunci ${s.kunci ?? "-"}`,
          s.id,
        );
      else if (s.periksa.hasil === "ragu")
        tandai(b.path, "periksa-ragu", s.periksa.catatan ?? "pemeriksa ragu", s.id);

      if (ok) soal.push({ berkas: b.path, batch, soal: s });
    }
  }

  // Kemiripan di dalam topik/jabatan yang sama
  const berkasId = new Map(soal.map((s) => [s.soal.id, s.berkas]));
  // Figural: teks pertanyaannya seragam, jadi kemiripan dicek dari gambarnya (harus unik).
  const ditolak = new Set<string>();
  const gambarTerpakai = new Map<string, string>();
  for (const { soal: s, berkas } of soal) {
    if (!s.figur) continue;
    const kunciGambar = JSON.stringify(s.figur.tampilan.panel);
    const lain = gambarTerpakai.get(kunciGambar);
    if (lain) {
      galat(berkas, "figural-ganda", `gambar soal sama dengan ${lain}`, s.id);
      ditolak.add(s.id);
    } else gambarTerpakai.set(kunciGambar, s.id);
  }
  const mirip = cariMirip(
    soal
      .filter(({ soal: s }) => !s.figur)
      .map(({ soal: s }) => ({
        id: s.id,
        kelompok: s.subtes === "SKB" ? `SKB/${s.jabatan}` : `${s.subtes}/${s.topik}`,
        teks: `${s.pertanyaan} ${s.opsi.map((o) => o.teks).join(" ")}`,
      })),
  );
  for (const p of mirip) {
    const persen = Math.round(p.skor * 100);
    if (p.skor > AMBANG_TOLAK) {
      galat(berkasId.get(p.b)!, "mirip-tolak", `${persen}% mirip dengan ${p.a}`, p.b);
      ditolak.add(p.b);
    } else {
      tandai(berkasId.get(p.b)!, "mirip", `${persen}% mirip dengan ${p.a}`, p.b);
      tambahBendera(p.a, "mirip");
    }
  }

  // Materi
  const materi: LaporanValidasi["materi"] = [];
  const topikMateri = new Set<string>();
  for (const b of input.materi) {
    const r = materiSchema.safeParse(b.data);
    if (!r.success) {
      formatZod(r.error).forEach((m) => galat(b.path, "skema", m));
      continue;
    }
    const k = `${r.data.subtes}/${r.data.topik}`;
    if (!topikAda.has(k)) {
      galat(b.path, "topik-tidak-ada", `topik ${k} tidak ada di kisi-kisi`);
      continue;
    }
    if (topikMateri.has(k)) {
      galat(b.path, "materi-ganda", `materi untuk ${k} sudah ada`);
      continue;
    }
    topikMateri.add(k);
    const lokasi = `content/materi/${r.data.subtes}/${r.data.topik}.json`;
    if (b.path.replaceAll("\\", "/") !== lokasi)
      galat(b.path, "lokasi", `berkas materi harus berada di ${lokasi}`);
    const teksMd: [string, string][] = [
      ["ringkasan", r.data.ringkasan],
      ["versiSederhana", r.data.versiSederhana],
      ...r.data.kartu.flatMap((c): [string, string][] => [
        [`kartu ${c.id} (depan)`, c.depan],
        [`kartu ${c.id} (belakang)`, c.belakang],
      ]),
    ];
    let html = false;
    for (const [medan, teks] of teksMd) {
      if (adaHtmlMentah(teks)) {
        galat(b.path, "html-mentah", `${medan} memuat tag HTML; pakai Markdown saja`);
        html = true;
      }
    }
    if (html) continue;
    for (const kartu of r.data.kartu) {
      if (idTerpakai.has(kartu.id))
        galat(b.path, "id-ganda", "ID kartu bentrok dengan ID lain", kartu.id);
      idTerpakai.set(kartu.id, b.path);
    }
    materi.push({ berkas: b.path, materi: r.data });
  }

  return {
    temuan,
    bendera,
    soal: soal.filter((s) => !ditolak.has(s.soal.id)),
    materi,
    jabatan,
  };
}
