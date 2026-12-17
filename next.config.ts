import type { NextConfig } from "next";
import { HEADER_KEAMANAN } from "./src/lib/keamanan/csp";

const nextConfig: NextConfig = {
  // cacheComponents/partial prerendering tidak dipakai: CSP bernonce butuh render dinamis
  // per permintaan (lihat docs/ARSITEKTUR.md §9).
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: HEADER_KEAMANAN }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
