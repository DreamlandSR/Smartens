import type { Metadata } from "next";
import Link from "next/link";
import { TabelGulir } from "@/components/tabel-gulir";
import { kisiKisi, seleksi } from "@/lib/content/acuan-publik";

export const metadata: Metadata = { title: "Tentang — Smartens" };

const tanggal = (iso: string) =>
  new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });

export default function HalamanTentang() {
  const { acuan } = kisiKisi;
  const skd = seleksi.skd;
  const subtesSkd = kisiKisi.subtes.filter((s) => s.kode !== "SKB");
  const topikResmi = (kode: string) => kisiKisi.topik.filter((t) => t.subtes === kode);
  const ambang = (m: Record<string, number | undefined>) =>
    Object.entries(m)
      .map(([k, v]) => `${k === "total" ? "Total" : k} ≥ ${v}`)
      .join(", ");

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <article className="prosa">
        <h1 className="text-3xl font-bold tracking-tight">Tentang Smartens</h1>
        <p>
          Smartens adalah situs latihan Seleksi Kompetensi Dasar (SKD) dan Seleksi Kompetensi Bidang
          (SKB) CPNS untuk kalangan terbatas (pendaftaran dengan kode undangan). Tujuannya membantu
          peserta <strong>memahami</strong> materi: setiap soal disertai pembahasan langkah demi
          langkah, bukan sekadar kunci jawaban.
        </p>

        <h2 id="disclaimer">Tidak berafiliasi dengan instansi pemerintah</h2>
        <p>
          Smartens <strong>tidak berafiliasi, tidak didukung, dan tidak mewakili</strong> Badan
          Kepegawaian Negara (BKN), Kementerian Pendayagunaan Aparatur Negara dan Reformasi
          Birokrasi (KemenPANRB), maupun instansi pemerintah lain. Smartens tidak memakai logo resmi
          dan tidak meniru aplikasi CAT BKN. Jadwal, pengumuman, dan ketentuan seleksi yang berlaku
          hanya dari kanal resmi pemerintah.
        </p>

        <h2 id="sumber">Sumber acuan</h2>
        <p>
          Kisi-kisi, komposisi soal, cara penilaian, dan nilai ambang batas mengacu pada{" "}
          <strong>{acuan.peraturan}</strong> tentang {acuan.tentang}, ditetapkan{" "}
          {tanggal(acuan.ditetapkan)}, tersedia di {acuan.sumber}.
        </p>
        <TabelGulir label="Tabel komposisi SKD">
          <table>
            <caption className="sr-only">Komposisi dan nilai maksimum SKD</caption>
            <thead>
              <tr>
                <th scope="col">Subtes</th>
                <th scope="col">Jumlah soal</th>
                <th scope="col">Nilai maksimum</th>
                <th scope="col">Topik</th>
              </tr>
            </thead>
            <tbody>
              {subtesSkd.map((s) => (
                <tr key={s.kode}>
                  <th scope="row">
                    {s.nama} ({s.kode})
                  </th>
                  <td>{skd.komposisi[s.kode as keyof typeof skd.komposisi]}</td>
                  <td>{skd.nilaiMaksimum[s.kode as keyof typeof skd.nilaiMaksimum]}</td>
                  <td>
                    {topikResmi(s.kode)
                      .map((t) => t.nama)
                      .join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TabelGulir>
        <p>
          Waktu SKD {skd.durasiMenit} menit ({skd.durasiMenitDisabilitasNetra} menit bagi penyandang
          disabilitas sensorik netra). TWK dan TIU: benar {skd.bobot.TWK.benar}, salah atau kosong
          0. TKP: setiap opsi bernilai {skd.bobot.TKP.min}–{skd.bobot.TKP.max}, kosong 0.
        </p>
        <h3>Nilai ambang batas yang disimulasikan</h3>
        <ul>
          {skd.skemaAmbangBatas.map((a) => (
            <li key={a.kode}>
              <strong>{a.nama}:</strong> {ambang(a.minimum)} ({a.acuan})
            </li>
          ))}
        </ul>
        {skd.catatan && <p>{skd.catatan}</p>}
        <p>
          SKB: {seleksi.skb.durasiMenit} menit ({seleksi.skb.durasiMenitDisabilitasNetra} menit bagi
          disabilitas netra), {seleksi.skb.jumlahSoalDominanHitung} soal bila didominasi hitungan
          atau {seleksi.skb.jumlahSoalLainnya} soal untuk lainnya.
        </p>

        <h2 id="soal-ai">Tentang soal buatan AI</h2>
        <ul>
          <li>
            Soal, pembahasan, dan materi disusun dengan bantuan AI (Claude) oleh admin di
            komputernya sendiri, berdasarkan tujuan pengukuran dalam kisi-kisi resmi. Situs ini
            tidak memanggil layanan AI dan tidak menyimpan kunci API.
          </li>
          <li>
            Soal bersifat <strong>orisinal</strong>: tidak disalin dari soal ujian asli, buku, atau
            lembaga bimbingan belajar.
          </li>
          <li>
            Setiap soal diperiksa ulang secara otomatis (hitungan TIU dihitung ulang oleh program,
            dan pemeriksa independen mengerjakan soal tanpa melihat kunci), lalu{" "}
            <strong>ditinjau admin</strong>. Soal yang belum ditinjau diberi label{" "}
            <em>perlu ditinjau</em> dan tidak dipakai di simulasi.
          </li>
          <li>
            AI bisa keliru. Bila menemukan soal yang salah atau ambigu, laporkan lewat tombol
            &ldquo;Laporkan soal&rdquo; agar admin memperbaikinya.
          </li>
        </ul>

        <h2>Privasi</h2>
        <p>
          Smartens hanya menyimpan data yang diperlukan untuk latihan. Baca{" "}
          <Link href="/privasi">Kebijakan Privasi</Link>.
        </p>
      </article>
    </main>
  );
}
