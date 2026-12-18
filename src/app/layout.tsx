import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Footer } from "@/components/tata-letak/footer";
import { Header } from "@/components/tata-letak/header";
import { COOKIE_TEMA, bacaTema } from "@/lib/tampilan/tema";
import { ambilPengguna } from "@/server/sesi";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Smartens — Latihan CPNS",
  description:
    "Latihan SKD dan SKB CPNS untuk memahami materi. Tidak berafiliasi dengan BKN atau KemenPANRB.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f8f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1311" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Render per permintaan agar setiap halaman mendapat nonce CSP dari proxy.
  await connection();
  const tema = bacaTema((await cookies()).get(COOKIE_TEMA)?.value);
  const pengguna = await ambilPengguna();
  return (
    <html lang="id" data-tema={tema} className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Header pengguna={pengguna} tema={tema} />
        <div id="konten" className="flex flex-1 flex-col">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}
