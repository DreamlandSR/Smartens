import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  // Migrasi hanya dijalankan dengan peran `migrator` (docs/ARSITEKTUR.md §5.4).
  dbCredentials: { url: process.env.DATABASE_URL_MIGRATOR ?? "" },
  strict: true,
  verbose: true,
});
