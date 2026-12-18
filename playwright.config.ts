import { E2E } from "./tests/e2e/data-uji";
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const PORT_DB = 54329;
const baseURL = `http://localhost:${PORT}`;

// Lingkungan uji: Postgres dalam proses (PGlite socket) + rahasia uji. Tidak menyentuh Neon.
const envUji = {
  DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${PORT_DB}/postgres`,
  BETTER_AUTH_SECRET: "rahasia-e2e-hanya-untuk-tes-lokal-0123456789",
  BETTER_AUTH_URL: baseURL,
  // Simulasi singkat (hanya berlaku untuk DB lokal; lihat src/server/api-simulasi.ts).
  SMARTENS_SIMULASI_UJI: JSON.stringify(E2E.simulasiUji),
};

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Satu DB bersama: hindari balapan antartes yang mengubah data.
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    // Ponsel kecil 360 px (PRD §6)
    {
      name: "mobile-360",
      use: { ...devices["Galaxy S9+"], viewport: { width: 360, height: 740 } },
    },
  ],
  webServer: [
    {
      command: `pnpm exec pglite-server --port=${PORT_DB} --max-connections=10`,
      port: PORT_DB,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `pnpm exec tsx scripts/e2e-siapkan.ts && ${
        process.env.CI ? `pnpm start --port ${PORT}` : `pnpm dev --port ${PORT}`
      }`,
      url: baseURL,
      env: envUji,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
