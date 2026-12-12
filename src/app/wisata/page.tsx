import type { Metadata } from "next";
import { getTourismSpots } from "@/lib/data-store";
import { WisataCatalogClient } from "@/components/WisataCatalogClient";

export const metadata: Metadata = {
  title: "Destinasi Wisata, Eduwisata & Budaya",
  description:
    "Jelajahi Jembatan Gantung Guguak Tabek Sarojo–Bukittinggi, Wisata Edukasi Sentra Perajin Emas & Sulaman, Jalur Trekking Sawah Singgalang, dan Wisata Kuliner Pakan Sinayan.",
};

export const dynamic = "force-dynamic";

export default async function WisataPage() {
  const spots = await getTourismSpots({ includeAll: false });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="max-w-3xl mb-8 space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-emeraldNagari font-bold">
          Integrasi Pariwisata Berbasis Digital
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Destinasi Wisata, Eduwisata &amp; Budaya Nagari
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Nikmati lanskap perbukitan Bukik Barisan, belajar langsung menempa emas dan menyulam
          benang emas bersama warga, serta reservasi pemandu lokal Pokdarwis Guguak Tabek Sarojo.
        </p>
      </div>

      <WisataCatalogClient initialSpots={spots} />
    </div>
  );
}
