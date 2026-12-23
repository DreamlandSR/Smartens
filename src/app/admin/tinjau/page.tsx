import type { Metadata } from "next";
import Link from "next/link";
import { asc, isNull } from "drizzle-orm";
import { TampilanPembahasan } from "@/components/soal/tampilan-pembahasan";
import { TampilanSoal } from "@/components/soal/tampilan-soal";
import { tampilanDari } from "@/lib/figural/model";
import { getDb } from "@/db/client";
import { jabatan, topik } from "@/db/schema";
import { formatWaktu } from "@/lib/tampilan/format-waktu";
import { LABEL_BENDERA, LABEL_STATUS } from "@/lib/tampilan/label-soal";
import { requireAdmin } from "@/server/sesi";
import { ambilSoalAdmin, antreanTinjau, filterTinjau } from "@/server/tinjau";
import { aksiSetujui } from "../aksi";
import { FormTolak } from "./form-tolak";
import { PintasanTinjau } from "./pintasan";

export const metadata: Metadata = { title: "Tinjau soal — Admin Smartens" };

const pilihKelas = "min-h-11 rounded-lg border border-teks-lembut/60 bg-permukaan px-2";

export default async function HalamanTinjau({ searchParams }: PageProps<"/admin/tinjau">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const ambil = (k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string) : undefined);
  const parsed = filterTinjau.safeParse({
    status: ambil("status"),
    subtes: ambil("subtes"),
    topik: ambil("topik"),
    jabatan: ambil("jabatan"),
    kesulitan: ambil("kesulitan"),
    bendera: ambil("bendera"),
  });
  const f = parsed.success ? parsed.data : filterTinjau.parse({});
  const db = getDb();
  const [antrean, daftarTopik, daftarJabatan] = await Promise.all([
    antreanTinjau(db, admin, f),
    db
      .select({ id: topik.id, subtes: topik.subtesKode, nama: topik.nama })
      .from(topik)
      .where(isNull(topik.parentId))
      .orderBy(asc(topik.subtesKode), asc(topik.urutan)),
    db.select({ id: jabatan.id, nama: jabatan.nama }).from(jabatan).orderBy(asc(jabatan.nama)),
  ]);

  const qsDasar = new URLSearchParams(
    Object.entries(f).filter(([, v]) => v !== undefined) as [string, string][],
  ).toString();
  const href = (id?: string) =>
    id ? `/admin/tinjau?${qsDasar}&id=${encodeURIComponent(id)}` : undefined;

  const idAktif = ambil("id") ?? antrean[0]?.id;
  const posisi = antrean.findIndex((s) => s.id === idAktif);
  const berikutnya = posisi >= 0 ? antrean[posisi + 1]?.id : antrean[0]?.id;
  const sebelumnya = posisi > 0 ? antrean[posisi - 1]?.id : undefined;
  const aktif = idAktif ? await ambilSoalAdmin(db, admin, idAktif) : null;

  return (
    <main className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight">Tinjau soal</h1>

      <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Filter antrean">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Status
          <select name="status" defaultValue={f.status} className={pilihKelas}>
            {Object.entries(LABEL_STATUS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Subtes
          <select name="subtes" defaultValue={f.subtes ?? ""} className={pilihKelas}>
            <option value="">Semua</option>
            {["TWK", "TIU", "TKP", "SKB"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Topik
          <select name="topik" defaultValue={f.topik ?? ""} className={`${pilihKelas} max-w-56`}>
            <option value="">Semua</option>
            {daftarTopik.map((t) => (
              <option key={t.id} value={t.id}>
                {t.subtes} · {t.nama}
              </option>
            ))}
          </select>
        </label>
        {daftarJabatan.length > 0 && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            Jabatan (SKB)
            <select
              name="jabatan"
              defaultValue={f.jabatan ?? ""}
              className={`${pilihKelas} max-w-56`}
            >
              <option value="">Semua</option>
              {daftarJabatan.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm font-medium">
          Kesulitan
          <select name="kesulitan" defaultValue={f.kesulitan ?? ""} className={pilihKelas}>
            <option value="">Semua</option>
            <option value="mudah">Mudah</option>
            <option value="sedang">Sedang</option>
            <option value="sulit">Sulit</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Bendera
          <select name="bendera" defaultValue={f.bendera ?? ""} className={pilihKelas}>
            <option value="">Semua</option>
            <option value="ada">Berbendera</option>
            <option value="tidak">Tanpa bendera</option>
          </select>
        </label>
        <button
          type="submit"
          className="bg-utama text-utama-teks min-h-11 rounded-lg px-4 font-semibold"
        >
          Terapkan
        </button>
      </form>

      <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
        <nav aria-label="Antrean soal" className="flex flex-col gap-2">
          <p className="text-teks-lembut text-sm">
            {antrean.length} soal{antrean.length === 300 ? " (300 pertama)" : ""}
          </p>
          <ol className="border-garis bg-permukaan flex max-h-[28rem] flex-col gap-1 overflow-y-auto rounded-xl border p-1 lg:max-h-[70vh]">
            {antrean.map((s) => (
              <li key={s.id}>
                <Link
                  href={href(s.id)!}
                  aria-current={s.id === idAktif ? "true" : undefined}
                  className="hover:bg-permukaan-2 aria-[current=true]:bg-utama-lembut flex flex-col rounded-lg px-2 py-1.5 text-sm"
                >
                  <span className="line-clamp-2">{s.pertanyaan}</span>
                  <span className="text-teks-lembut text-xs">
                    {s.subtes} · {s.topik} · {s.kesulitan}
                    {s.bendera.length > 0 && ` · ⚑ ${s.bendera.length}`}
                    {s.laporan > 0 && ` · 💬 ${s.laporan}`}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        {aktif ? (
          <div className="flex flex-col gap-4">
            <PintasanTinjau
              berikutnya={href(berikutnya)}
              sebelumnya={href(sebelumnya)}
              edit={`/admin/soal/${encodeURIComponent(aktif.id)}`}
            />
            <p className="text-teks-lembut text-sm">
              <code>{aktif.id}</code> · versi {aktif.versi} · {LABEL_STATUS[aktif.status]}
              {aktif.modelAi && ` · dibuat ${aktif.modelAi}`}
              {aktif.ditinjauPada && ` · ditinjau ${formatWaktu(aktif.ditinjauPada)}`}
            </p>
            {aktif.alasanTolak && (
              <p className="border-bahaya bg-bahaya-lembut rounded-lg border px-3 py-2 text-sm">
                Alasan tolak: {aktif.alasanTolak}
              </p>
            )}
            {aktif.bendera.length > 0 && (
              <ul aria-label="Bendera" className="flex flex-wrap gap-2">
                {aktif.bendera.map((b) => (
                  <li
                    key={b}
                    className="border-aksen bg-aksen-lembut rounded-full border px-3 py-1 text-sm"
                  >
                    ⚑ {LABEL_BENDERA[b] ?? b}
                  </li>
                ))}
              </ul>
            )}
            {aktif.laporan.length > 0 && (
              <div className="border-aksen rounded-xl border p-3">
                <h2 className="font-bold">Laporan peserta ({aktif.laporan.length})</h2>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {aktif.laporan.map((l) => (
                    <li key={l.id}>
                      {l.alasan}{" "}
                      <span className="text-teks-lembut">({formatWaktu(l.dibuatPada)})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <h2 className="text-teks-lembut text-sm font-semibold tracking-wide uppercase">
              Pratinjau (tampilan peserta)
            </h2>
            <TampilanSoal
              soal={{
                id: aktif.id,
                subtesNama: aktif.subtesNama,
                topikNama: aktif.topikNama,
                kesulitan: aktif.kesulitan,
                status: aktif.status,
                pertanyaan: aktif.pertanyaan,
                opsi: aktif.opsi,
                figur: tampilanDari(aktif.figur),
              }}
              nonaktif
            />
            <TampilanPembahasan
              tipe={aktif.tipe}
              opsi={aktif.opsi}
              kunci={aktif.kunci}
              pembahasan={aktif.pembahasan}
              versiSederhana={aktif.versiSederhana}
            />

            <div className="border-garis bg-permukaan sticky bottom-0 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <form id="form-setujui" action={aksiSetujui}>
                  <input type="hidden" name="id" value={aktif.id} />
                  <input type="hidden" name="berikutnya" value={berikutnya ?? ""} />
                  <input type="hidden" name="qs" value={qsDasar} />
                  <button
                    type="submit"
                    className="bg-utama text-utama-teks hover:bg-utama-hover min-h-11 w-full rounded-lg px-4 font-semibold"
                  >
                    Setujui <kbd className="ml-1 text-xs opacity-80">S</kbd>
                  </button>
                </form>
                <Link
                  href={`/admin/soal/${encodeURIComponent(aktif.id)}`}
                  className="border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center justify-center rounded-lg border px-4 font-medium"
                >
                  Edit <kbd className="ml-1 text-xs opacity-80">E</kbd>
                </Link>
                <p className="text-teks-lembut text-xs">
                  Navigasi: <kbd>J</kbd> berikutnya · <kbd>K</kbd> sebelumnya
                </p>
              </div>
              <FormTolak id={aktif.id} berikutnya={berikutnya} qs={qsDasar} />
            </div>
          </div>
        ) : (
          <p className="border-garis bg-permukaan text-teks-lembut rounded-xl border p-6">
            Tidak ada soal dalam antrean ini.
          </p>
        )}
      </div>
    </main>
  );
}
