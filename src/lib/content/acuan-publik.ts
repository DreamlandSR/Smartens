/**
 * Kisi-kisi dan pengaturan seleksi dari berkas konten (dibundel saat build) untuk halaman publik
 * yang tidak bergantung pada DB. Angka resmi tetap bersumber dari `content/`, bukan komponen.
 */
import kisiKisiMentah from "../../../content/kisi-kisi/kepmen-674-2026.json";
import seleksiMentah from "../../../content/pengaturan/seleksi-2026.json";
import { kisiKisiSchema, pengaturanSeleksiSchema } from "./schema";

export const kisiKisi = kisiKisiSchema.parse(kisiKisiMentah);
export const seleksi = pengaturanSeleksiSchema.parse(seleksiMentah);
