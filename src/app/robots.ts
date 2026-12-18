import type { MetadataRoute } from "next";

// URL dasar dibaca saat runtime (BETTER_AUTH_URL per lingkungan), bukan saat build.
export const dynamic = "force-dynamic";

/** Situs terbatas: hanya halaman publik yang boleh diindeks; halaman akun/latihan/admin tidak. */
export default function robots(): MetadataRoute.Robots {
  const dasar = process.env.BETTER_AUTH_URL;
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/$", "/tentang", "/privasi"],
        disallow: ["/"],
      },
    ],
    ...(dasar ? { sitemap: `${dasar}/sitemap.xml` } : {}),
  };
}
