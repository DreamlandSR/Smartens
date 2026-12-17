/**
 * Evaluator ekspresi aritmetika yang aman (tanpa eval). Mendukung angka, variabel,
 * + - * / ^ %, tanda kurung, minus unary. `%` berarti persen (a% = a/100).
 * Contoh: "2*x+1", "(3/4)*120 + 15", "y + x", "25% * 80".
 */
type Token =
  | { t: "angka"; v: number }
  | { t: "nama"; v: string }
  | { t: "op"; v: "+" | "-" | "*" | "/" | "^" | "%" }
  | { t: "(" }
  | { t: ")" };

export class GalatEkspresi extends Error {}

function tokenisasi(teks: string): Token[] {
  const hasil: Token[] = [];
  let i = 0;
  while (i < teks.length) {
    const c = teks[i];
    if (/\s/.test(c)) {
      i++;
    } else if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < teks.length && /[0-9.]/.test(teks[j])) j++;
      const s = teks.slice(i, j);
      if (!/^(\d+(\.\d+)?|\.\d+)$/.test(s)) throw new GalatEkspresi(`angka tidak valid: ${s}`);
      hasil.push({ t: "angka", v: Number(s) });
      i = j;
    } else if (/[a-z]/i.test(c)) {
      let j = i;
      while (j < teks.length && /[a-z0-9_]/i.test(teks[j])) j++;
      hasil.push({ t: "nama", v: teks.slice(i, j) });
      i = j;
    } else if ("+-*/^%".includes(c)) {
      hasil.push({ t: "op", v: c as "+" });
      i++;
    } else if (c === "×") {
      hasil.push({ t: "op", v: "*" });
      i++;
    } else if (c === ":" || c === "÷") {
      hasil.push({ t: "op", v: "/" });
      i++;
    } else if (c === "(" || c === ")") {
      hasil.push({ t: c });
      i++;
    } else {
      throw new GalatEkspresi(`karakter tidak dikenal: "${c}"`);
    }
  }
  return hasil;
}

/** Menghitung ekspresi dengan variabel yang diberikan. Melempar GalatEkspresi bila tidak valid. */
export function hitungEkspresi(teks: string, variabel: Record<string, number> = {}): number {
  const tok = tokenisasi(teks);
  let p = 0;
  const lihat = () => tok[p];
  const ambil = () => tok[p++];

  // jumlah := kali (("+"|"-") kali)*
  function jumlah(): number {
    let v = kali();
    for (let k = lihat(); k?.t === "op" && (k.v === "+" || k.v === "-"); k = lihat()) {
      ambil();
      const r = kali();
      v = k.v === "+" ? v + r : v - r;
    }
    return v;
  }
  // kali := unary (("*"|"/") unary)*
  function kali(): number {
    let v = unary();
    for (let k = lihat(); k?.t === "op" && (k.v === "*" || k.v === "/"); k = lihat()) {
      ambil();
      const r = unary();
      if (k.v === "/" && r === 0) throw new GalatEkspresi("pembagian dengan nol");
      v = k.v === "*" ? v * r : v / r;
    }
    return v;
  }
  // unary := ("-"|"+") unary | pangkat    (jadi -2^2 = -(2^2) = -4)
  function unary(): number {
    const k = lihat();
    if (k?.t === "op" && (k.v === "-" || k.v === "+")) {
      ambil();
      return k.v === "-" ? -unary() : unary();
    }
    return pangkat();
  }
  // pangkat := postfix ("^" unary)?   (asosiatif kanan; 2^-1 diizinkan)
  function pangkat(): number {
    const v = postfix();
    const k = lihat();
    if (k?.t === "op" && k.v === "^") {
      ambil();
      return v ** unary();
    }
    return v;
  }
  // postfix := atom "%"*
  function postfix(): number {
    let v = atom();
    while (lihat()?.t === "op" && (lihat() as { v: string }).v === "%") {
      ambil();
      v = v / 100;
    }
    return v;
  }
  function atom(): number {
    const k = ambil();
    if (!k) throw new GalatEkspresi("ekspresi terpotong");
    if (k.t === "angka") return k.v;
    if (k.t === "nama") {
      if (!(k.v in variabel)) throw new GalatEkspresi(`variabel tidak dikenal: ${k.v}`);
      return variabel[k.v];
    }
    if (k.t === "(") {
      const v = jumlah();
      if (ambil()?.t !== ")") throw new GalatEkspresi("kurung tutup hilang");
      return v;
    }
    throw new GalatEkspresi("susunan ekspresi tidak valid");
  }

  if (tok.length === 0) throw new GalatEkspresi("ekspresi kosong");
  const hasil = jumlah();
  if (p !== tok.length) throw new GalatEkspresi("ada sisa token setelah ekspresi");
  if (!Number.isFinite(hasil)) throw new GalatEkspresi("hasil tidak terhingga");
  return hasil;
}
