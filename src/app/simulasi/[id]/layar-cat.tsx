"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TampilanSoal } from "@/components/soal/tampilan-soal";
import type { SesiKlien } from "@/server/simulasi";

type Huruf = "A" | "B" | "C" | "D" | "E";
type Jawaban = { pilihan: Huruf | null; ragu: boolean };
type Antrean = Record<number, Jawaban>;
type StatusSimpan = "tersimpan" | "menyimpan" | "belum";

const NAMA_SUBTES: Record<string, string> = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
  SKB: "Seleksi Kompetensi Bidang",
};

/** Format sisa waktu hh:mm:ss (atau mm:ss di bawah satu jam). */
export function formatSisa(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const j = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const d = t % 60;
  const dua = (n: number) => String(n).padStart(2, "0");
  return j > 0 ? `${j}:${dua(m)}:${dua(d)}` : `${dua(m)}:${dua(d)}`;
}

function bacaAntrean(kunci: string, n: number): Antrean {
  try {
    const lokal = JSON.parse(localStorage.getItem(kunci) ?? "{}") as Record<
      string,
      Partial<Jawaban>
    >;
    const hasil: Antrean = {};
    for (const [k, v] of Object.entries(lokal)) {
      const i = Number(k);
      const pilihan = ["A", "B", "C", "D", "E"].includes(v.pilihan as string)
        ? (v.pilihan as Huruf)
        : null;
      if (Number.isInteger(i) && i >= 0 && i < n) hasil[i] = { pilihan, ragu: v.ragu === true };
    }
    return hasil;
  } catch {
    return {};
  }
}

export function LayarCat({ sesi }: { sesi: SesiKlien }) {
  const router = useRouter();
  const kunciLokal = `smartens-sim-${sesi.id}`;
  const n = sesi.soal.length;
  // Komponen ini hanya dirender di klien (lihat cat-klien.tsx), jadi localStorage aman dibaca di sini.
  const [awalLokal] = useState<Antrean>(() => bacaAntrean(kunciLokal, n));
  const [jawaban, setJawaban] = useState<Jawaban[]>(() =>
    sesi.soal.map((s, i) => awalLokal[i] ?? { pilihan: s.pilihan, ragu: s.ragu }),
  );
  const [aktif, setAktif] = useState(() =>
    Math.max(
      0,
      sesi.soal.findIndex((s) => !s.pilihan),
    ),
  );
  const [sisaMs, setSisaMs] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusSimpan>("tersimpan");
  const [pengumuman, setPengumuman] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);
  const antrean = useRef<Antrean>(awalLokal);
  const sedangKirim = useRef<Promise<void> | null>(null);
  const tundaan = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selesaiRef = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);

  const simpanLokal = useCallback(() => {
    try {
      if (Object.keys(antrean.current).length)
        localStorage.setItem(kunciLokal, JSON.stringify(antrean.current));
      else localStorage.removeItem(kunciLokal);
    } catch {
      /* penyimpanan lokal penuh/diblokir: tetap kirim ke server */
    }
  }, [kunciLokal]);

  const keHasil = useCallback(() => {
    selesaiRef.current = true;
    try {
      localStorage.removeItem(kunciLokal);
    } catch {}
    router.replace(`/simulasi/${sesi.id}/hasil`);
  }, [kunciLokal, router, sesi.id]);

  /** Kirim semua antrean ke server satu per satu. Gagal jaringan → status "belum" + coba lagi. */
  const kirimAntrean = useCallback((): Promise<void> => {
    if (sedangKirim.current) return sedangKirim.current;
    const kerja = (async () => {
      while (Object.keys(antrean.current).length) {
        const [posisiTeks, j] = Object.entries(antrean.current)[0];
        const posisi = Number(posisiTeks);
        setStatus("menyimpan");
        let r: Response;
        try {
          r = await fetch(`/api/simulasi/${sesi.id}/jawaban`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ posisi, ...j }),
          });
        } catch {
          setStatus("belum");
          return;
        }
        if (r.status === 409) {
          // Waktu habis / sudah selesai di server
          antrean.current = {};
          simpanLokal();
          keHasil();
          return;
        }
        if (!r.ok && r.status !== 422) {
          setStatus("belum");
          return;
        }
        // Hapus dari antrean hanya bila tidak diubah lagi selama dikirim
        const kini = antrean.current[posisi];
        if (kini && kini.pilihan === j.pilihan && kini.ragu === j.ragu)
          delete antrean.current[posisi];
        simpanLokal();
      }
      setStatus("tersimpan");
    })();
    sedangKirim.current = kerja.finally(() => {
      sedangKirim.current = null;
    });
    return sedangKirim.current;
  }, [keHasil, sesi.id, simpanLokal]);

  const ubah = useCallback(
    (posisi: number, baru: Partial<Jawaban>) => {
      setJawaban((lama) => {
        const salin = [...lama];
        salin[posisi] = { ...salin[posisi], ...baru };
        antrean.current[posisi] = salin[posisi];
        simpanLokal();
        return salin;
      });
      setStatus("menyimpan");
      if (tundaan.current) clearTimeout(tundaan.current);
      tundaan.current = setTimeout(() => void kirimAntrean(), 300);
    },
    [kirimAntrean, simpanLokal],
  );

  // Lanjut setelah refresh: antrean lokal yang belum terkirim langsung dikirim.
  useEffect(() => {
    if (Object.keys(antrean.current).length) void kirimAntrean();
  }, [kirimAntrean]);

  // Coba kirim ulang berkala dan saat koneksi kembali.
  useEffect(() => {
    const ulang = () => {
      if (Object.keys(antrean.current).length) void kirimAntrean();
    };
    const t = setInterval(ulang, 5000);
    window.addEventListener("online", ulang);
    const cegahTutup = (e: BeforeUnloadEvent) => {
      if (Object.keys(antrean.current).length && !selesaiRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", cegahTutup);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", ulang);
      window.removeEventListener("beforeunload", cegahTutup);
    };
  }, [kirimAntrean]);

  const selesaikan = useCallback(
    async (otomatis: boolean) => {
      if (selesaiRef.current) return;
      setMengirim(true);
      setGalat(null);
      if (tundaan.current) clearTimeout(tundaan.current);
      await kirimAntrean();
      if (Object.keys(antrean.current).length && !otomatis) {
        setMengirim(false);
        setGalat("Masih ada jawaban yang belum tersimpan. Periksa koneksi lalu coba lagi.");
        return;
      }
      try {
        const r = await fetch(`/api/simulasi/${sesi.id}/selesai`, { method: "POST" });
        if (!r.ok && r.status !== 404) throw new Error();
        keHasil();
      } catch {
        setMengirim(false);
        setGalat("Gagal mengirim. Periksa koneksi lalu coba lagi; jawaban Anda tetap aman.");
      }
    },
    [keHasil, kirimAntrean, sesi.id],
  );

  // Timer: dihitung dari batas server dengan koreksi selisih jam klien.
  useEffect(() => {
    const selisih = new Date(sesi.sekarangServer).getTime() - Date.now();
    const batas = new Date(sesi.batasPada).getTime();
    const diumumkan = new Set<number>();
    const detak = () => {
      const sisa = batas - (Date.now() + selisih);
      setSisaMs(sisa);
      for (const m of [10, 5, 1])
        if (sisa <= m * 60_000 && sisa > (m - 1) * 60_000 && !diumumkan.has(m)) {
          diumumkan.add(m);
          setPengumuman(`Sisa waktu ${m} menit.`);
        }
      if (sisa <= 0) {
        setPengumuman("Waktu habis. Jawaban dikirim otomatis.");
        void selesaikan(true);
      }
    };
    detak();
    const t = setInterval(detak, 1000);
    return () => clearInterval(t);
  }, [sesi.batasPada, sesi.sekarangServer, selesaikan]);

  const ringkas = useMemo(
    () => ({
      kosong: jawaban.filter((j) => !j.pilihan).length,
      ragu: jawaban.filter((j) => j.ragu).length,
    }),
    [jawaban],
  );

  const pindah = (i: number) => {
    setAktif(i);
    requestAnimationFrame(() =>
      document.getElementById(`soal-${sesi.soal[i].posisi}-judul`)?.focus(),
    );
  };

  const s = sesi.soal[aktif];
  const j = jawaban[aktif];
  const genting = sisaMs !== null && sisaMs <= 5 * 60_000;
  const kelompok = Object.entries(
    sesi.soal.reduce<Record<string, number[]>>((m, x, i) => ((m[x.subtes] ??= []).push(i), m), {}),
  );

  return (
    <div data-layar-cat className="flex flex-col gap-4">
      <div className="bg-permukaan border-garis sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2">
        <p
          role="timer"
          aria-label="Sisa waktu"
          className={`font-mono text-lg font-bold tabular-nums ${genting ? "text-bahaya" : ""}`}
        >
          <span aria-hidden="true">{genting ? "⚠ " : "⏱ "}</span>
          {sisaMs === null ? "--:--" : formatSisa(sisaMs)}
          {genting && <span className="ml-1 text-sm font-semibold">(kurang dari 5 menit)</span>}
        </p>
        <p className="text-sm" aria-live="polite">
          {status === "tersimpan" ? "✓ Tersimpan" : status === "menyimpan" ? "Menyimpan…" : ""}
        </p>
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-4 font-semibold"
        >
          Selesai
        </button>
      </div>
      <p className="sr-only" aria-live="assertive">
        {pengumuman}
      </p>
      {status === "belum" && (
        <p
          role="alert"
          className="border-bahaya bg-bahaya-lembut rounded-lg border px-3 py-2 text-sm"
        >
          <strong>Belum tersimpan.</strong> Koneksi terputus; jawaban disimpan di perangkat ini dan
          akan dikirim otomatis saat koneksi kembali. Jangan tutup halaman.
        </p>
      )}
      {galat && (
        <p role="alert" className="text-bahaya">
          {galat}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_18rem]">
        <div className="flex flex-col gap-4">
          <p className="text-teks-lembut text-sm">
            <span className="text-teks font-semibold">{s.subtes}</span> · Soal {aktif + 1} dari {n}
          </p>
          <TampilanSoal
            key={s.posisi}
            soal={{
              id: String(s.posisi),
              subtesNama: NAMA_SUBTES[s.subtes] ?? s.subtes,
              topikNama: null,
              kesulitan: "sedang",
              status: "terverifikasi",
              pertanyaan: s.pertanyaan,
              opsi: s.opsi,
              figur: s.figur,
            }}
            nomor={aktif + 1}
            nama={`jawaban-${s.posisi}`}
            terpilih={j.pilihan}
            nonaktif={mengirim}
            meta={false}
            onPilih={(k) => ubah(aktif, { pilihan: k })}
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="border-aksen flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3">
              <input
                type="checkbox"
                checked={j.ragu}
                onChange={(e) => ubah(aktif, { ragu: e.target.checked })}
                className="size-5 accent-[var(--aksen)]"
              />
              Ragu-ragu
            </label>
            {j.pilihan && (
              <button
                type="button"
                onClick={() => ubah(aktif, { pilihan: null })}
                className="text-teks-lembut min-h-11 px-2 underline underline-offset-2"
              >
                Kosongkan jawaban
              </button>
            )}
          </div>
          <div className="flex justify-between gap-3">
            <button
              type="button"
              disabled={aktif === 0}
              onClick={() => pindah(aktif - 1)}
              className="border-garis hover:bg-permukaan-2 min-h-11 rounded-lg border px-4 font-medium disabled:opacity-50"
            >
              ← Sebelumnya
            </button>
            <button
              type="button"
              disabled={aktif === n - 1}
              onClick={() => pindah(aktif + 1)}
              className="border-garis hover:bg-permukaan-2 min-h-11 rounded-lg border px-4 font-medium disabled:opacity-50"
            >
              Berikutnya →
            </button>
          </div>
        </div>

        <nav aria-label="Nomor soal" className="flex flex-col gap-3">
          {kelompok.map(([sub, idx]) => (
            <div key={sub}>
              <h2 className="mb-1 text-sm font-semibold">{sub}</h2>
              <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
                {idx.map((i) => {
                  const x = jawaban[i];
                  const keadaan = x.ragu ? "ragu" : x.pilihan ? "dijawab" : "kosong";
                  const label = `Soal ${i + 1}: ${x.pilihan ? `dijawab ${x.pilihan}` : "kosong"}${x.ragu ? ", ragu-ragu" : ""}`;
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        aria-label={label}
                        aria-current={i === aktif ? "step" : undefined}
                        onClick={() => pindah(i)}
                        className={`relative flex h-11 w-full flex-col items-center justify-center rounded-md border text-sm leading-none font-semibold aria-[current=step]:ring-2 aria-[current=step]:ring-[var(--fokus)] aria-[current=step]:ring-offset-1 ${
                          keadaan === "dijawab"
                            ? "bg-utama text-utama-teks border-utama"
                            : keadaan === "ragu"
                              ? "border-aksen bg-aksen-lembut text-teks border-2"
                              : "border-garis bg-permukaan text-teks"
                        }`}
                      >
                        {i + 1}
                        <span aria-hidden="true" className="text-[0.7rem]">
                          {keadaan === "dijawab" ? "✓" : keadaan === "ragu" ? "?" : " "}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
          <ul
            className="text-teks-lembut flex flex-wrap gap-x-3 gap-y-1 text-xs"
            aria-label="Keterangan"
          >
            <li>✓ dijawab</li>
            <li>? ragu-ragu</li>
            <li>kosong: tanpa tanda</li>
          </ul>
          <p className="text-sm">
            {n - ringkas.kosong} dijawab · {ringkas.kosong} kosong · {ringkas.ragu} ragu-ragu
          </p>
        </nav>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="judul-selesai"
        className="bg-permukaan text-teks border-garis m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border p-5 backdrop:bg-black/50"
      >
        <h2 id="judul-selesai" className="text-lg font-bold">
          Selesaikan simulasi?
        </h2>
        <p className="mt-2">
          Masih ada <strong>{ringkas.kosong} soal kosong</strong> dan{" "}
          <strong>{ringkas.ragu} soal ragu-ragu</strong>. Setelah selesai, jawaban tidak bisa
          diubah.
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => dialog.current?.close()}
            className="border-garis hover:bg-permukaan-2 min-h-11 rounded-lg border px-4 font-medium"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={mengirim}
            onClick={async () => {
              await selesaikan(false);
              if (!selesaiRef.current) dialog.current?.close();
            }}
            className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 rounded-lg px-4 font-semibold"
          >
            {mengirim ? "Mengirim…" : "Ya, selesai"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
