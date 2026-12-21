"use client";

import { startTransition, useActionState } from "react";
import { Medan, PesanGalat } from "@/components/form/medan";
import type { InputPengaturan } from "@/lib/penilaian/pengaturan-admin";
import { aksiSimpanPengaturan, type HasilPengaturan } from "../aksi";

const kelasKelompok = "border-garis flex flex-col gap-4 rounded-2xl border p-4 sm:p-5";
const kisi = "grid gap-3 sm:grid-cols-2 lg:grid-cols-4";

export function FormPengaturan({
  isian,
  namaSkema,
  nilaiMaksimum,
}: {
  isian: InputPengaturan;
  namaSkema: string[];
  nilaiMaksimum: { TWK: number; TIU: number; TKP: number; total: number };
}) {
  const [s, aksi, sibuk] = useActionState<HasilPengaturan, FormData>(aksiSimpanPengaturan, {});
  const g = s.galatField ?? {};
  const angka = (name: string, label: string, nilai: unknown, bantuan?: string) => (
    <Medan
      key={name}
      name={name}
      id={`p-${name}`}
      label={label}
      type="number"
      inputMode="numeric"
      defaultValue={nilai === undefined ? "" : String(nilai)}
      galat={g[name]}
      bantuan={bantuan}
    />
  );
  const teks = (name: string, label: string, nilai: unknown, bantuan?: string) => (
    <Medan
      key={name}
      name={name}
      id={`p-${name}`}
      label={label}
      defaultValue={nilai === undefined ? "" : String(nilai)}
      galat={g[name]}
      bantuan={bantuan}
    />
  );

  return (
    <form
      // Kirim manual agar isian tidak dikosongkan otomatis bila validasi gagal.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => aksi(fd));
      }}
      className="flex flex-col gap-5"
      noValidate
    >
      <div className="flex flex-col gap-2">
        <PesanGalat pesan={s.galat} />
        <div aria-live="polite">
          {s.sukses && (
            <p className="border-utama bg-utama-lembut rounded-lg border px-3 py-2 text-sm">
              {s.sukses}
            </p>
          )}
        </div>
      </div>

      <fieldset className={kelasKelompok}>
        <legend className="px-1 font-bold">Dasar hukum perubahan</legend>
        {teks(
          "peraturan",
          "Peraturan yang menjadi rujukan",
          isian.peraturan,
          "Mis. Keputusan Menteri PANRB Nomor 674 Tahun 2026. Disimpan bersama setiap pengaturan.",
        )}
        {teks("catatan", "Catatan perubahan (opsional, masuk log audit)", isian.catatan)}
      </fieldset>

      <fieldset className={kelasKelompok}>
        <legend className="px-1 font-bold">SKD</legend>
        {teks("skd.acuan", "Rujukan lampiran SKD", isian.skd.acuan)}
        <div className={kisi}>
          {angka("skd.durasiMenit", "Durasi (menit)", isian.skd.durasiMenit)}
          {angka(
            "skd.durasiMenitDisabilitasNetra",
            "Durasi peserta tunanetra (menit)",
            isian.skd.durasiMenitDisabilitasNetra,
          )}
        </div>
        <div className={kisi}>
          {angka("skd.komposisi.TWK", "Jumlah soal TWK", isian.skd.komposisi.TWK)}
          {angka("skd.komposisi.TIU", "Jumlah soal TIU", isian.skd.komposisi.TIU)}
          {angka("skd.komposisi.TKP", "Jumlah soal TKP", isian.skd.komposisi.TKP)}
        </div>
        <div className={kisi}>
          {angka("skd.benar.TWK", "Nilai jawaban benar TWK", isian.skd.benar.TWK)}
          {angka("skd.benar.TIU", "Nilai jawaban benar TIU", isian.skd.benar.TIU)}
          {angka("skd.tkp.min", "Bobot TKP terendah", isian.skd.tkp.min)}
          {angka("skd.tkp.max", "Bobot TKP tertinggi", isian.skd.tkp.max)}
        </div>
        <p className="text-teks-lembut text-sm">
          Nilai maksimum dihitung otomatis dari jumlah soal × nilai tertinggi. Saat ini: TWK{" "}
          {nilaiMaksimum.TWK}, TIU {nilaiMaksimum.TIU}, TKP {nilaiMaksimum.TKP}, total{" "}
          {nilaiMaksimum.total}.
        </p>
      </fieldset>

      <fieldset className={kelasKelompok}>
        <legend className="px-1 font-bold">Ambang batas SKD</legend>
        <p className="text-teks-lembut text-sm">
          Kosongkan nilai yang tidak disyaratkan oleh skema tersebut. Minimal satu syarat per skema.
        </p>
        {namaSkema.map((nama, i) => (
          <fieldset key={nama} className="border-garis flex flex-col gap-3 border-t pt-3">
            <legend className="font-semibold">{nama}</legend>
            {teks(`skd.skema.${i}.acuan`, `Rujukan ${nama}`, isian.skd.skema[i].acuan)}
            <div className={kisi}>
              {(["TWK", "TIU", "TKP", "total"] as const).map((k) =>
                angka(
                  `skd.skema.${i}.${k}`,
                  `Minimal ${k === "total" ? "total" : k}`,
                  isian.skd.skema[i][k],
                ),
              )}
            </div>
            {g[`skd.skema.${i}.total`] === undefined && g[`skd.skema.${i}`] && (
              <p className="text-bahaya text-sm">{g[`skd.skema.${i}`]}</p>
            )}
          </fieldset>
        ))}
      </fieldset>

      <fieldset className={kelasKelompok}>
        <legend className="px-1 font-bold">SKB</legend>
        {teks("skb.acuan", "Rujukan lampiran SKB", isian.skb.acuan)}
        <div className={kisi}>
          {angka("skb.durasiMenit", "Durasi (menit)", isian.skb.durasiMenit)}
          {angka(
            "skb.durasiMenitDisabilitasNetra",
            "Durasi peserta tunanetra (menit)",
            isian.skb.durasiMenitDisabilitasNetra,
          )}
          {angka(
            "skb.jumlahSoalDominanHitung",
            "Jumlah soal (jabatan dominan hitung)",
            isian.skb.jumlahSoalDominanHitung,
          )}
          {angka(
            "skb.jumlahSoalLainnya",
            "Jumlah soal (jabatan lain)",
            isian.skb.jumlahSoalLainnya,
          )}
          {angka("skb.benar", "Nilai jawaban benar", isian.skb.benar)}
        </div>
      </fieldset>

      <fieldset className={kelasKelompok}>
        <legend className="px-1 font-bold">Simulasi (parameter aplikasi)</legend>
        <div className={kisi}>
          {angka("simulasi.mudah", "Soal mudah (%)", isian.simulasi.mudah)}
          {angka("simulasi.sedang", "Soal sedang (%)", isian.simulasi.sedang)}
          {angka("simulasi.sulit", "Soal sulit (%)", isian.simulasi.sulit)}
          {angka(
            "simulasi.toleransiAutosaveDetik",
            "Toleransi simpan otomatis (detik)",
            isian.simulasi.toleransiAutosaveDetik,
          )}
        </div>
      </fieldset>

      <div>
        <button
          type="submit"
          disabled={sibuk}
          className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-4 font-semibold disabled:opacity-70"
        >
          {sibuk ? "Menyimpan…" : "Simpan pengaturan"}
        </button>
      </div>
    </form>
  );
}
