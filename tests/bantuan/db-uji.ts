import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";
import type { Db } from "@/db/types";

/** DB Postgres dalam proses (PGlite) yang sudah dimigrasi, untuk tes integrasi. */
export async function buatDbUji(): Promise<{ db: Db; tutup: () => Promise<void> }> {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "src/db/migrations") });
  return { db: db as unknown as Db, tutup: () => client.close() };
}
