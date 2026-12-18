import { describe, expect, it } from "vitest";
import { acakUrutan, buatAcak } from "@/lib/simulasi/acak";
import {
  bagiKesulitan,
  bagiRata,
  pilihSoalSimulasi,
  type KandidatSimulasi,
  type Kesulitan,
} from "@/lib/simulasi/pilih-soal";

const CAMPURAN = { mudah: 0.3, sedang: 0.5, sulit: 0.2 };

/** Stok buatan: per topik `n` soal per kesulitan. */
function stok(
  subtes: string,
  topik: string[],
  n: number,
  dilihat = new Set<string>(),
): KandidatSimulasi[] {
  return topik.flatMap((t) =>
    (["mudah", "sedang", "sulit"] as Kesulitan[]).flatMap((k) =>
      Array.from({ length: n }, (_, i) => {
        const id = `${t}-${k}-${i}`;
        return { id, subtes, topikId: t, kesulitan: k, pernahDilihat: dilihat.has(id) };
      }),
    ),
  );
}
const TWK = ["t1", "t2", "t3", "t4", "t5"];
const TIU = ["u1", "u2", "u3", "u4"];
const TKP = ["k1", "k2", "k3", "k4", "k5", "k6"];
const topikSkd = [
  ...TWK.map((id) => ({ id, subtes: "TWK" })),
  ...TIU.map((id) => ({ id, subtes: "TIU" })),
  ...TKP.map((id) => ({ id, subtes: "TKP" })),
];
const KUOTA = { TWK: 30, TIU: 35, TKP: 45 };

describe("bagiRata & bagiKesulitan", () => {
  it("bagi rata dengan sisa bergiliran", () => {
    expect(bagiRata(35, 4)).toEqual([9, 9, 9, 8]);
    expect(bagiRata(35, 4, 2)).toEqual([9, 8, 9, 9]);
    expect(bagiRata(30, 5)).toEqual([6, 6, 6, 6, 6]);
    expect(bagiRata(5, 0)).toEqual([]);
    expect(bagiRata(0, 3)).toEqual([0, 0, 0]);
  });
  it("campuran 30/50/20 berjumlah tepat n", () => {
    expect(bagiKesulitan(10, CAMPURAN)).toEqual({ mudah: 3, sedang: 5, sulit: 2 });
    expect(bagiKesulitan(9, CAMPURAN)).toEqual({ mudah: 3, sedang: 4, sulit: 2 });
    expect(bagiKesulitan(1, CAMPURAN)).toEqual({ mudah: 0, sedang: 1, sulit: 0 });
    expect(bagiKesulitan(0, CAMPURAN)).toEqual({ mudah: 0, sedang: 0, sulit: 0 });
    for (let n = 0; n < 60; n++) {
      const b = bagiKesulitan(n, CAMPURAN);
      expect(b.mudah + b.sedang + b.sulit).toBe(n);
    }
  });
});

describe("acak", () => {
  it("deterministik per seed dan tidak mengubah masukan", () => {
    const a = [1, 2, 3, 4, 5, 6];
    expect(acakUrutan(a, buatAcak(7))).toEqual(acakUrutan(a, buatAcak(7)));
    expect(a).toEqual([1, 2, 3, 4, 5, 6]);
    const r = buatAcak(1);
    for (let i = 0; i < 1000; i++) {
      const x = r();
      expect(x >= 0 && x < 1).toBe(true);
    }
  });
});

describe("pilihSoalSimulasi", () => {
  const kandidat = [...stok("TWK", TWK, 10), ...stok("TIU", TIU, 10), ...stok("TKP", TKP, 10)];
  const pilih = (k = kandidat, seed = 1, kuota: Record<string, number> = KUOTA) =>
    pilihSoalSimulasi({
      kuota,
      topik: topikSkd,
      kandidat: k,
      campuran: CAMPURAN,
      acak: buatAcak(seed),
    });

  it("110 soal unik, urut blok TWK→TIU→TKP, stok cukup", () => {
    const h = pilih();
    expect(h.cukup).toBe(true);
    expect(h.soal).toHaveLength(110);
    expect(new Set(h.soal).size).toBe(110);
    expect(h.perSubtes.TWK).toHaveLength(30);
    expect(h.soal.slice(0, 30).every((id) => id.startsWith("t"))).toBe(true);
    expect(h.soal.slice(30, 65).every((id) => id.startsWith("u"))).toBe(true);
    expect(h.soal.slice(65).every((id) => id.startsWith("k"))).toBe(true);
  });

  it("kuota per topik rata (selisih ≤ 1) dan campuran kesulitan per topik", () => {
    const h = pilih();
    const perTopik = (ids: string[]) =>
      ids.reduce<Record<string, number>>(
        (m, id) => ((m[id.split("-")[0]] = (m[id.split("-")[0]] ?? 0) + 1), m),
        {},
      );
    const tiu = Object.values(perTopik(h.perSubtes.TIU));
    expect(Math.max(...tiu) - Math.min(...tiu)).toBeLessThanOrEqual(1);
    expect(Object.values(perTopik(h.perSubtes.TWK))).toEqual([6, 6, 6, 6, 6]);
    const t1 = h.perSubtes.TWK.filter((id) => id.startsWith("t1-"));
    expect(t1.filter((id) => id.includes("-mudah-"))).toHaveLength(2);
    expect(t1.filter((id) => id.includes("-sedang-"))).toHaveLength(3);
    expect(t1.filter((id) => id.includes("-sulit-"))).toHaveLength(1);
  });

  it("soal yang belum dilihat didahulukan", () => {
    // Semua soal "-0" sampai "-4" sudah dilihat: pilihan harus dari indeks 5–9 selama cukup.
    const dilihat = new Set(
      kandidat.filter((k) => Number(k.id.split("-")[2]) < 5).map((k) => k.id),
    );
    const k = kandidat.map((x) => ({ ...x, pernahDilihat: dilihat.has(x.id) }));
    const h = pilih(k);
    expect(h.soal.filter((id) => dilihat.has(id))).toEqual([]);
  });

  it("soal baru dari topik lain didahulukan atas soal lama di topik sendiri", () => {
    // t1 hanya punya soal yang sudah dilihat; topik TWK lain masih punya banyak soal baru.
    const k = kandidat.map((x) => ({ ...x, pernahDilihat: x.topikId === "t1" }));
    const h = pilih(k);
    expect(h.perSubtes.TWK).toHaveLength(30);
    expect(h.perSubtes.TWK.some((id) => id.startsWith("t1-"))).toBe(false);
  });

  it("sudah dilihat tetap dipakai bila yang baru tidak cukup", () => {
    const k = kandidat.map((x) => ({ ...x, pernahDilihat: true }));
    expect(pilih(k).cukup).toBe(true);
  });

  it("kesulitan kosong diisi kesulitan lain dari topik yang sama", () => {
    const tanpaSulit = kandidat.filter((x) => x.kesulitan !== "sulit");
    const h = pilih(tanpaSulit);
    expect(h.cukup).toBe(true);
    expect(h.soal.some((id) => id.includes("-sulit-"))).toBe(false);
    const t1 = h.perSubtes.TWK.filter((id) => id.startsWith("t1-"));
    expect(t1).toHaveLength(6);
  });

  it("topik kosong: kuotanya diisi topik lain, dicatat di topikKurang", () => {
    const k = kandidat.filter((x) => x.topikId !== "u4");
    const h = pilih(k);
    expect(h.cukup).toBe(true);
    expect(h.perSubtes.TIU).toHaveLength(35);
    expect(h.topikKurang).toEqual([
      expect.objectContaining({ subtes: "TIU", topikId: "u4", tersedia: 0 }),
    ]);
  });

  it("stok subtes kurang → kekurangan dilaporkan, cukup=false", () => {
    const k = [...stok("TWK", TWK, 1), ...stok("TIU", TIU, 10), ...stok("TKP", TKP, 10)]; // TWK 15
    const h = pilih(k);
    expect(h.cukup).toBe(false);
    expect(h.kekurangan).toEqual([{ subtes: "TWK", butuh: 30, tersedia: 15 }]);
    expect(h.perSubtes.TWK).toHaveLength(15);
  });

  it("kasus kosong: tanpa kandidat / tanpa kuota", () => {
    const h = pilih([]);
    expect(h.soal).toEqual([]);
    expect(h.kekurangan.map((x) => x.subtes)).toEqual(["TWK", "TIU", "TKP"]);
    expect(pilih(kandidat, 1, {})).toMatchObject({ soal: [], cukup: true });
  });

  it("SKB: satu kelompok (jabatan) tanpa topik resmi tetap terisi", () => {
    const k = stok("SKB", ["jabatan-1"], 30);
    const h = pilihSoalSimulasi({
      kuota: { SKB: 80 },
      topik: [],
      kandidat: k,
      campuran: CAMPURAN,
      acak: buatAcak(3),
    });
    expect(h).toMatchObject({ cukup: true });
    expect(h.soal).toHaveLength(80);
  });

  it("seed sama → hasil sama; seed beda → urutan beda", () => {
    expect(pilih(kandidat, 5).soal).toEqual(pilih(kandidat, 5).soal);
    expect(pilih(kandidat, 5).soal).not.toEqual(pilih(kandidat, 6).soal);
  });
});
