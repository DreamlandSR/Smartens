import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TampilanPembahasan } from "@/components/soal/tampilan-pembahasan";
import { TampilanSoal } from "@/components/soal/tampilan-soal";
import { tampilanDari } from "@/lib/figural/model";
import { getDb } from "@/db/client";
import { LABEL_STATUS } from "@/lib/tampilan/label-soal";
import { requireAdmin } from "@/server/sesi";
import { ambilSoalAdmin } from "@/server/tinjau";
import { FormEditSoal } from "./form-edit";

export const metadata: Metadata = { title: "Edit soal — Admin Smartens" };

export default async function HalamanEditSoal({ params }: PageProps<"/admin/soal/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const s = await ambilSoalAdmin(getDb(), admin, decodeURIComponent(id));
  if (!s) notFound();
  return (
    <main className="flex flex-col gap-6">
      <div>
        <Link
          href={`/admin/tinjau?id=${encodeURIComponent(s.id)}`}
          className="text-utama underline underline-offset-2"
        >
          ← Kembali ke tinjauan
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Edit soal</h1>
        <p className="text-teks-lembut text-sm">
          <code>{s.id}</code> · versi {s.versi} · {LABEL_STATUS[s.status]}
        </p>
      </div>
      <p className="border-aksen bg-aksen-lembut rounded-lg border px-3 py-2 text-sm">
        Edit di sini hanya mengubah basis data dan tercatat di log audit. Impor ulang berkas yang
        sama tidak menimpanya, tetapi bila berkas JSON soal ini diubah lalu diimpor, isi berkas yang
        dipakai. Untuk perubahan permanen, perbarui juga berkas di <code>content/</code>.
      </p>
      <div className="grid gap-6 xl:grid-cols-2">
        <FormEditSoal soal={s} />
        <div className="flex flex-col gap-4">
          <h2 className="text-teks-lembut text-sm font-semibold tracking-wide uppercase">
            Pratinjau tersimpan (tampilan peserta)
          </h2>
          <TampilanSoal
            soal={{
              id: s.id,
              subtesNama: s.subtesNama,
              topikNama: s.topikNama,
              kesulitan: s.kesulitan,
              status: s.status,
              pertanyaan: s.pertanyaan,
              opsi: s.opsi,
              figur: tampilanDari(s.figur),
            }}
            nonaktif
          />
          <TampilanPembahasan
            tipe={s.tipe}
            opsi={s.opsi}
            kunci={s.kunci}
            pembahasan={s.pembahasan}
            versiSederhana={s.versiSederhana}
          />
        </div>
      </div>
    </main>
  );
}
