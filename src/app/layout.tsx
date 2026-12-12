import type { Metadata } from "next";
import "./globals.css";
import { TopUtilityBar } from "@/components/TopUtilityBar";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { UniAiWidget } from "@/components/UniAiWidget";

export const metadata: Metadata = {
  title: {
    default: "Portal Resmi Nagari Guguak Tabek Sarojo · Kecamatan IV Koto, Agam",
    template: "%s · Nagari Guguak Tabek Sarojo",
  },
  description:
    "Portal Digital Resmi Nagari Guguak Tabek Sarojo, Kecamatan IV Koto, Kabupaten Agam, Sumatera Barat — Optimalisasi Potensi Nagari, Sentra Perajin Emas & UMKM, Pariwisata Berbasis Digital, Layanan Publik, dan Ketangguhan Pascabencana. KKN-PPM UGM Periode II 2027 Tapak Koto.",
  keywords: [
    "Nagari Guguak Tabek Sarojo",
    "Kecamatan IV Koto",
    "Kabupaten Agam",
    "Sumatera Barat",
    "Sentra Perajin Emas",
    "KKN PPM UGM Tapak Koto",
    "UMKM Minangkabau",
    "Jembatan Gantung Bukittinggi",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="font-sans bg-paper text-paper-ink min-h-screen flex flex-col selection:bg-emeraldNagari selection:text-white">
        <div className="marawa-rule w-full" aria-hidden="true" />
        <TopUtilityBar />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <UniAiWidget />
      </body>
    </html>
  );
}
