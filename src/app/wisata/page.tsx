import type { Metadata } from "next";
import { getTourismSpots, getTourismStakeholders } from "@/lib/data-store";
import { WisataCatalogClient } from "@/components/WisataCatalogClient";

export const metadata: Metadata = {
  title: "Destinasi Wisata, Agrowisata, Jejaring & Buku Panduan Digital",
  description:
    "Pilar 1 Nagari Terintegrasi: Jelajahi Jembatan Gantung, Sentra Perajin Emas & Sulaman, Agrowisata Lereng Singgalang, jejaring pengelola wisata, dan Buku Panduan Wisata Digital.",
};

export const dynamic = "force-dynamic";

export default async function WisataPage() {
  const [spots, stakeholders] = await Promise.all([
    getTourismSpots({ includeAll: false }),
    getTourismStakeholders(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="max-w-3xl mb-8 space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-emeraldNagari font-bold">
          Pilar 1 · Nagari Terintegrasi (Pariwisata &amp; Promosi Digital)
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Destinasi Wisata, Agrowisata &amp; Buku Panduan Digital
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Nikmati lanskap perbukitan Bukik Barisan, kenali jejaring pengelola wisata lokal
          (Pokdarwis, sanggar, pemandu sawah), serta baca dan unduh Buku Panduan Wisata Digital
          Nagari Guguak Tabek Sarojo.
        </p>
      </div>

      <WisataCatalogClient initialSpots={spots} stakeholders={stakeholders} />
    </div>
  );
}
