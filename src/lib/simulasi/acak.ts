/** Pembangkit acak deterministik (mulberry32) agar pemilihan soal bisa diuji dan diulang per seed. */
export function buatAcak(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates tanpa mengubah masukan. */
export function acakUrutan<T>(daftar: readonly T[], acak: () => number): T[] {
  const h = [...daftar];
  for (let i = h.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [h[i], h[j]] = [h[j], h[i]];
  }
  return h;
}
