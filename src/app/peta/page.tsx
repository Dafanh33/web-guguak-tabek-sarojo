import type { Metadata } from "next";
import Link from "next/link";
import { Radar, Sprout } from "lucide-react";
import {
  getAgroZones,
  getDronePoints,
  getEvacuationPoints,
  getHazardZones,
  getPublicServices,
  getTourismSpots,
  getTourismStakeholders,
  getUmkmProducts,
} from "@/lib/data-store";
import { PetaPageClient } from "@/components/PetaPageClient";

export const metadata: Metadata = {
  title: "Peta Multi-Layer 4 Pilar & Penitikan Lokasi Mandiri",
  description:
    "Peta interaktif multi-layer Nagari Guguak Tabek Sarojo mengintegrasikan UMKM, Wisata & Jejaring, Fasilitas Publik, Zona Rawan & Jalur Evakuasi, Zona Potensi Agro, dan Titik Drone 3D.",
};

export const dynamic = "force-dynamic";

export default async function PetaPage() {
  const [umkm, wisata, services, evacuations, dronePoints, agroZones, hazardZones, stakeholders] =
    await Promise.all([
      getUmkmProducts({ includeAll: false }),
      getTourismSpots({ includeAll: false }),
      getPublicServices(),
      getEvacuationPoints(),
      getDronePoints(),
      getAgroZones(),
      getHazardZones(),
      getTourismStakeholders(),
    ]);

  const seen = new Set<string>();
  const facilities = services
    .filter((s) => {
      if (seen.has(s.locationName)) return false;
      seen.add(s.locationName);
      return true;
    })
    .map((s) => ({
      id: s.id,
      title: s.locationName,
      category: s.category,
      jorong: s.jorong,
      description: s.description,
      phone: s.phone,
      openHours: s.openHours,
      lat: s.lat,
      lng: s.lng,
    }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-3xl space-y-2.5">
          <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
            Peta Multi-Layer Terpadu · 4 Pilar Program Kerja
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
            Peta Interaktif &amp; Penitikan Lokasi Guguak Tabek Sarojo
          </h1>
          <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
            Satukan lapisan UMKM, wisata &amp; jejaring pengelola, fasilitas publik, zona rawan
            bencana &amp; jalur evakuasi, zona potensi agro, serta titik hasil pemetaan udara drone
            3D.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/drone-3d"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-songket-gold hover:bg-tanahLiek text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
          >
            <Radar className="w-4 h-4" />
            Buka Mode Terbang Drone 3D
          </Link>
          <Link
            href="/tani-lestari"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            <Sprout className="w-4 h-4 text-emerald-300" />
            Lab Tani Lestari
          </Link>
        </div>
      </div>

      {/* Ringkasan Layer 4 Pilar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl bg-white border border-stone-200">
          <span className="font-bold text-emeraldNagari">{wisata.length + stakeholders.length} Titik</span>
          <div className="text-paper-muted">Wisata, Agrowisata &amp; Jejaring</div>
        </div>
        <div className="p-3 rounded-xl bg-white border border-stone-200">
          <span className="font-bold text-songket">{umkm.length} Titik</span>
          <div className="text-paper-muted">Sentra Emas &amp; UMKM</div>
        </div>
        <div className="p-3 rounded-xl bg-white border border-stone-200">
          <span className="font-bold text-marawa">{evacuations.length + hazardZones.length} Area</span>
          <div className="text-paper-muted">Zona Rawan &amp; Evakuasi</div>
        </div>
        <div className="p-3 rounded-xl bg-white border border-stone-200">
          <span className="font-bold text-tanahLiek">{agroZones.length} Zona · {dronePoints.length} Pin</span>
          <div className="text-paper-muted">Potensi Agro &amp; Drone 3D</div>
        </div>
      </div>

      <PetaPageClient
        initialUmkm={umkm}
        initialWisata={wisata}
        initialFacilities={facilities}
        initialEvacuations={evacuations}
        initialDronePoints={dronePoints}
        initialAgroZones={agroZones}
        initialHazardZones={hazardZones}
      />
    </div>
  );
}
