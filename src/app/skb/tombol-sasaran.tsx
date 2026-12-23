import { aksiSetelSasaran } from "./aksi";

/** Tombol jadikan/hapus jabatan sasaran (form server, tanpa JavaScript klien). */
export function TombolSasaran({
  jabatanId,
  nama,
  sasaran,
}: {
  jabatanId: string;
  nama: string;
  sasaran: boolean;
}) {
  return (
    <form action={aksiSetelSasaran}>
      <input type="hidden" name="jabatanId" value={sasaran ? "" : jabatanId} />
      <button
        type="submit"
        aria-label={
          sasaran ? `Hapus ${nama} dari jabatan sasaran` : `Jadikan ${nama} jabatan sasaran`
        }
        className={
          sasaran
            ? "border-garis hover:bg-permukaan-2 inline-flex min-h-11 items-center rounded-lg border px-4 font-medium"
            : "border-utama text-utama hover:bg-utama-lembut inline-flex min-h-11 items-center rounded-lg border px-4 font-semibold"
        }
      >
        {sasaran ? "Hapus sasaran" : "Jadikan sasaran"}
      </button>
    </form>
  );
}
