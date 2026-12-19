/**
 * Pengurai Markdown terbatas untuk materi belajar (fungsi murni).
 *
 * Hasilnya pohon data, bukan string HTML: komponen <Markdown> merender pohon ini sebagai elemen
 * React, sehingga teks apa pun (termasuk `<script>`) selalu tampil sebagai teks biasa. HTML mentah
 * juga ditolak lebih awal oleh `content:validate` (lihat `adaHtmlMentah`).
 *
 * Yang didukung: judul `##`/`###` (`#` diperlakukan sebagai `##`, `####`+ sebagai `###`),
 * paragraf, daftar `-`/`*`/`+` dan `1.`, kutipan `>`, tabel GFM sederhana, serta `**tebal**`,
 * `*miring*`, dan `` `kode` `` di dalam baris. Tautan dan gambar tidak didukung (tampil apa adanya).
 */

export type Inline =
  | { t: "teks"; v: string }
  | { t: "tebal"; isi: Inline[] }
  | { t: "miring"; isi: Inline[] }
  | { t: "kode"; v: string };

export type Blok =
  | { t: "judul"; level: 2 | 3; isi: Inline[] }
  | { t: "paragraf"; isi: Inline[] }
  | { t: "daftar"; urut: boolean; butir: Inline[][] }
  | { t: "kutipan"; isi: Inline[] }
  | { t: "tabel"; kepala: Inline[][]; baris: Inline[][][] };

const POLA_INLINE = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*/;

export function uraiInline(teks: string): Inline[] {
  const hasil: Inline[] = [];
  let sisa = teks;
  while (sisa) {
    const m = POLA_INLINE.exec(sisa);
    if (!m) {
      hasil.push({ t: "teks", v: sisa });
      break;
    }
    if (m.index > 0) hasil.push({ t: "teks", v: sisa.slice(0, m.index) });
    if (m[1] !== undefined) hasil.push({ t: "kode", v: m[1] });
    else if (m[2] !== undefined) hasil.push({ t: "tebal", isi: uraiInline(m[2]) });
    else hasil.push({ t: "miring", isi: uraiInline(m[3]) });
    sisa = sisa.slice(m.index + m[0].length);
  }
  // Gabungkan teks yang bersebelahan.
  return hasil.reduce<Inline[]>((acc, n) => {
    const akhir = acc.at(-1);
    if (n.t === "teks" && akhir?.t === "teks") akhir.v += n.v;
    else acc.push(n);
    return acc;
  }, []);
}

const RE_JUDUL = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const RE_BUTIR = /^\s*([-*+]|\d{1,3}[.)])\s+(.*)$/;
const RE_KUTIPAN = /^\s*>\s?(.*)$/;
const RE_PEMISAH_TABEL = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

function selTabel(baris: string): string[] {
  let s = baris.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((x) => x.trim().replace(/\\\|/g, "|"));
}

export function uraiMarkdown(md: string): Blok[] {
  const baris = md.replace(/\r\n?/g, "\n").split("\n");
  const blok: Blok[] = [];
  let paragraf: string[] = [];
  let daftar: { urut: boolean; butir: string[] } | null = null;
  let kutipan: string[] = [];

  const tutup = () => {
    if (paragraf.length) blok.push({ t: "paragraf", isi: uraiInline(paragraf.join(" ")) });
    if (daftar) blok.push({ t: "daftar", urut: daftar.urut, butir: daftar.butir.map(uraiInline) });
    if (kutipan.length) blok.push({ t: "kutipan", isi: uraiInline(kutipan.join(" ")) });
    paragraf = [];
    daftar = null;
    kutipan = [];
  };

  for (let i = 0; i < baris.length; i++) {
    const b = baris[i];
    if (!b.trim()) {
      tutup();
      continue;
    }

    const judul = RE_JUDUL.exec(b);
    if (judul) {
      tutup();
      blok.push({ t: "judul", level: judul[1].length <= 2 ? 2 : 3, isi: uraiInline(judul[2]) });
      continue;
    }

    if (b.trim().startsWith("|") && i + 1 < baris.length && RE_PEMISAH_TABEL.test(baris[i + 1])) {
      tutup();
      const kepala = selTabel(b);
      const isi: Inline[][][] = [];
      i += 2;
      while (i < baris.length && baris[i].trim().startsWith("|")) {
        const sel = selTabel(baris[i]);
        // Samakan jumlah kolom dengan kepala tabel.
        const rapi = kepala.map((_, k) => sel[k] ?? "");
        isi.push(rapi.map(uraiInline));
        i++;
      }
      i--;
      blok.push({ t: "tabel", kepala: kepala.map(uraiInline), baris: isi });
      continue;
    }

    const butir = RE_BUTIR.exec(b);
    if (butir) {
      const urut = /\d/.test(butir[1]);
      if (!daftar || daftar.urut !== urut) {
        tutup();
        daftar = { urut, butir: [] };
      }
      daftar.butir.push(butir[2].trim());
      continue;
    }

    const kutip = RE_KUTIPAN.exec(b);
    if (kutip) {
      if (!kutipan.length) tutup();
      kutipan.push(kutip[1].trim());
      continue;
    }

    // Baris lanjutan butir daftar (menjorok) atau kutipan.
    if (daftar && /^\s+/.test(b)) {
      daftar.butir[daftar.butir.length - 1] += ` ${b.trim()}`;
      continue;
    }
    if (kutipan.length) {
      kutipan.push(b.trim());
      continue;
    }
    if (daftar) tutup();
    paragraf.push(b.trim());
  }
  tutup();
  return blok;
}

/** Ada tag HTML (`<b>`, `</p>`, `<script …>`) atau komentar HTML di dalam teks. */
export function adaHtmlMentah(md: string): boolean {
  return /<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^<>]*)?\/?>|<!--/.test(md);
}
