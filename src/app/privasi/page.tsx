import type { Metadata } from "next";
import Link from "next/link";
import { TabelGulir } from "@/components/tabel-gulir";
import { VERSI_PERSETUJUAN } from "@/lib/auth/konstanta";

export const metadata: Metadata = { title: "Kebijakan Privasi — Smartens" };

const versi = new Date(`${VERSI_PERSETUJUAN}T00:00:00+07:00`).toLocaleDateString("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export default function HalamanPrivasi() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <article className="prosa">
        <h1 className="text-3xl font-bold tracking-tight">Kebijakan Privasi</h1>
        <p className="text-teks-lembut">
          Versi {VERSI_PERSETUJUAN} · berlaku sejak {versi}
        </p>
        <p>
          Kebijakan ini menjelaskan data pribadi yang diproses Smartens, untuk apa, di mana
          disimpan, dan apa hak Anda, sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan
          Data Pribadi (UU PDP). Smartens adalah situs latihan nonkomersial untuk kalangan terbatas
          yang dikelola perorangan (selanjutnya &ldquo;pengelola&rdquo;).
        </p>

        <h2>1. Data yang kami proses</h2>
        <TabelGulir label="Tabel data yang diproses">
          <table>
            <caption className="sr-only">Daftar data, tujuan, dan masa simpan</caption>
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Tujuan</th>
                <th scope="col">Masa simpan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Nama panggilan, email</td>
                <td>Akun dan masuk</td>
                <td>Sampai akun dihapus</td>
              </tr>
              <tr>
                <td>Kata sandi (hanya dalam bentuk hash, tidak bisa dibaca)</td>
                <td>Masuk dengan aman</td>
                <td>Sampai akun dihapus</td>
              </tr>
              <tr>
                <td>Riwayat latihan, simulasi, kartu hafalan, streak, dan lencana</td>
                <td>Menyimpan kemajuan dan menampilkan analisis hasil</td>
                <td>Sampai Anda menghapusnya atau menghapus akun</td>
              </tr>
              <tr>
                <td>Laporan soal yang Anda kirim (teks bebas)</td>
                <td>Memperbaiki soal yang keliru</td>
                <td>Sampai akun dihapus</td>
              </tr>
              <tr>
                <td>Pilihan jabatan sasaran SKB (opsional) dan zona waktu</td>
                <td>Menyesuaikan soal SKB dan perhitungan streak harian</td>
                <td>Sampai diubah atau akun dihapus</td>
              </tr>
              <tr>
                <td>Versi dan waktu persetujuan kebijakan ini</td>
                <td>Bukti persetujuan</td>
                <td>Sampai akun dihapus</td>
              </tr>
              <tr>
                <td>Alamat IP dan jenis peramban pada sesi masuk</td>
                <td>Keamanan sesi</td>
                <td>Selama sesi berlaku (paling lama 14 hari) atau sampai Anda keluar</td>
              </tr>
              <tr>
                <td>Hash alamat IP dan email untuk pembatasan percobaan masuk</td>
                <td>Mencegah penebakan kata sandi</td>
                <td>Diperbarui setiap 15 menit</td>
              </tr>
            </tbody>
          </table>
        </TabelGulir>
        <p>
          Kami <strong>tidak</strong> mengumpulkan nomor telepon, NIK, alamat, foto, asal daerah,
          atau jenis kebutuhan khusus (misalnya disabilitas). Hasil simulasi ditampilkan terhadap
          semua skema nilai ambang batas, sehingga Anda tidak perlu memberi tahu kategori Anda.
        </p>

        <h2>2. Dasar pemrosesan</h2>
        <p>
          Data diproses berdasarkan <strong>persetujuan</strong> yang Anda berikan saat mendaftar.
          Anda dapat menarik persetujuan kapan saja dengan menghapus akun.
        </p>

        <h2>3. Tempat penyimpanan dan transfer ke luar negeri</h2>
        <p>
          Data disimpan di layanan basis data Neon (Postgres) pada pusat data{" "}
          <strong>Singapura</strong>, dan server situs (Vercel) juga berjalan di wilayah Singapura;
          berkas statis seperti gambar dan skrip dapat disajikan dari jaringan Vercel global.
          Artinya data Anda ditransfer ke luar wilayah Indonesia. Sesuai Pasal 56 UU PDP, kami
          memilih penyedia dengan pelindungan setara atau lebih tinggi: koneksi terenkripsi
          (HTTPS/TLS), enkripsi data tersimpan oleh penyedia, dan akses yang dibatasi per peran.
        </p>

        <h2>4. Siapa yang dapat melihat data Anda</h2>
        <ul>
          <li>Anda sendiri, lewat akun Anda.</li>
          <li>
            Admin, hanya untuk mengelola akun (misalnya menyetel kata sandi sementara) dan melihat
            ringkasan agregat. Admin tidak melihat jawaban per orang di aplikasi.
          </li>
          <li>
            Penyedia infrastruktur (Neon, Vercel) sebagai pemroses data, sebatas untuk menjalankan
            layanan.
          </li>
        </ul>
        <p>
          Kami tidak menjual atau membagikan data kepada pihak lain, tidak memasang iklan, dan tidak
          memakai analitik pihak ketiga. Soal dan pembahasan dibuat di luar situs, sehingga data
          Anda <strong>tidak dikirim ke layanan AI</strong>.
        </p>

        <h2>5. Cookie</h2>
        <p>
          Smartens hanya memakai cookie yang diperlukan: cookie sesi untuk menjaga Anda tetap masuk,
          dan cookie pilihan tema (terang/gelap). Tidak ada cookie pelacak.
        </p>

        <h2>6. Hak Anda</h2>
        <ul>
          <li>Mengakses dan mendapatkan salinan data Anda (unduh dalam format JSON).</li>
          <li>Memperbaiki data yang tidak akurat, misalnya nama panggilan.</li>
          <li>Menghapus akun beserta seluruh data latihan Anda secara permanen.</li>
          <li>Menarik persetujuan, yang dilakukan dengan menghapus akun.</li>
          <li>Mengajukan pertanyaan atau keberatan kepada pengelola.</li>
        </ul>
        <p>
          Unduh dan hapus data tersedia di halaman Akun. Penghapusan bersifat permanen dan seketika
          di basis data utama.
        </p>
        <p>
          Catatan tindakan admin terhadap akun (misalnya penonaktifan atau pengaturan ulang sandi)
          hanya menyimpan ID akun acak tanpa nama atau email. Setelah akun dihapus, ID tersebut
          tidak lagi bisa dihubungkan dengan Anda.
        </p>

        <h2>7. Keamanan dan insiden</h2>
        <p>
          Kata sandi disimpan dalam bentuk hash, sesi memakai cookie aman, percobaan masuk dibatasi,
          dan setiap akses data dibatasi pada pemiliknya. Bila terjadi kegagalan pelindungan data,
          pengelola akan memberi tahu pengguna yang terdampak paling lambat 3 × 24 jam sesuai UU
          PDP.
        </p>

        <h2>8. Kontak</h2>
        <p>
          Untuk pertanyaan, permintaan, atau keberatan terkait data pribadi, hubungi pengelola
          Smartens, yaitu admin yang memberi Anda kode undangan.
        </p>

        <h2>9. Perubahan kebijakan</h2>
        <p>
          Bila kebijakan ini berubah, nomor versinya dinaikkan dan Anda akan diminta menyetujui
          versi baru saat masuk. Lihat juga <Link href="/tentang">Tentang Smartens</Link>.
        </p>
      </article>
    </main>
  );
}
