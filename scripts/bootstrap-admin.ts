/**
 * Membuat akun admin pertama dari ADMIN_EMAIL; kata sandi diminta interaktif (tidak tampil/tersimpan).
 * Pakai: `pnpm bootstrap:admin [--undangan=N]`. Dengan --undangan, sekaligus membuat satu kode
 * undangan untuk N orang (berlaku 14 hari).
 */
import { config } from "dotenv";
import { createInterface } from "node:readline";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db/types";
import { buatAuth } from "../src/server/auth";
import { bootstrapAdmin } from "../src/server/bootstrap";
import { buatUndangan } from "../src/server/undangan";

config({ path: ".env.local" });

function tanya(pertanyaan: string, sembunyi = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (sembunyi) {
      // Jangan gemakan karakter kata sandi ke terminal.
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
        if (s.includes(pertanyaan)) process.stdout.write(s);
      };
    }
    rl.question(pertanyaan, (jawab) => {
      rl.close();
      if (sembunyi) process.stdout.write("\n");
      resolve(jawab);
    });
  });
}

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const url = process.env.DATABASE_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!email || !url || !secret || !baseURL) {
    throw new Error(
      "Isi ADMIN_EMAIL, DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL di .env.local",
    );
  }
  const argUndangan = process.argv.find((a) => a.startsWith("--undangan="));
  const jumlahUndangan = argUndangan ? Number(argUndangan.split("=")[1]) : 0;

  const pool = new Pool({ connectionString: url });
  const db = drizzle({ client: pool, schema }) as unknown as Db;
  const auth = buatAuth({ db, secret, baseURL, denganNextCookies: false });
  try {
    console.log(`Membuat admin untuk ${email}`);
    const nama = (await tanya("Nama panggilan admin: ")).trim() || "Admin";
    const sandi = await tanya("Kata sandi (min. 10 karakter): ", true);
    const ulangi = await tanya("Ulangi kata sandi: ", true);
    if (sandi !== ulangi) throw new Error("Kata sandi tidak sama.");

    const id = await bootstrapAdmin(db, auth, { email, nama, sandi });
    console.log("✓ Admin dibuat. Masuk lewat /masuk.");

    if (jumlahUndangan > 0) {
      const u = await buatUndangan(db, { id, role: "admin" }, { maxUses: jumlahUndangan });
      console.log(`✓ Kode undangan untuk ${jumlahUndangan} orang (berlaku 14 hari): ${u.code}`);
      console.log(`  Tautan: ${baseURL}/daftar?kode=${u.code}`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((e: unknown) => {
  console.error(`✗ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
