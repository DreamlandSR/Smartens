/**
 * Mengubah entri form bernama bertitik ("skd.komposisi.TWK", "skd.skema.0.acuan") menjadi objek
 * bersarang; segmen angka menjadi indeks larik. Nilai tetap berupa teks (divalidasi Zod setelahnya).
 */
export function bentukBersarang(entri: Iterable<[string, unknown]>): Record<string, unknown> {
  const akar: Record<string, unknown> = {};
  for (const [nama, nilai] of entri) {
    if (typeof nilai !== "string" || nama.startsWith("$")) continue; // abaikan berkas & medan internal Next
    const bagian = nama.split(".");
    if (
      bagian.some((b) => b === "" || b === "__proto__" || b === "constructor" || b === "prototype")
    )
      continue;
    let wadah: Record<string, unknown> | unknown[] = akar;
    bagian.forEach((b, i) => {
      const akhir = i === bagian.length - 1;
      const kunci = /^\d+$/.test(b) && Array.isArray(wadah) ? Number(b) : b;
      const w = wadah as Record<string | number, unknown>;
      if (akhir) {
        w[kunci] = nilai;
        return;
      }
      if (w[kunci] === undefined) w[kunci] = /^\d+$/.test(bagian[i + 1]) ? [] : {};
      wadah = w[kunci] as Record<string, unknown> | unknown[];
    });
  }
  return akar;
}
