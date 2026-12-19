"use client";

/** Galat di tata letak akar: halaman mandiri minimal (tanpa CSS aplikasi). */
export default function GalatGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="id">
      <body>
        <main>
          <h1>Terjadi kesalahan</h1>
          <p>Maaf, Smartens gagal dimuat. Coba lagi beberapa saat lagi.</p>
          <button type="button" onClick={() => retry()}>
            Coba lagi
          </button>
        </main>
      </body>
    </html>
  );
}
