import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Smartens — Latihan CPNS",
  description:
    "Latihan SKD dan SKB CPNS untuk memahami materi. Tidak berafiliasi dengan BKN atau KemenPANRB.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Render per permintaan agar setiap halaman mendapat nonce CSP dari proxy.
  await connection();
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
