import type { MetadataRoute } from "next";

// URL dasar dibaca saat runtime (BETTER_AUTH_URL per lingkungan), bukan saat build.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const dasar = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  return ["", "/tentang", "/privasi"].map((p) => ({
    url: `${dasar}${p}`,
    changeFrequency: "monthly",
  }));
}
