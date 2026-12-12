import type { Metadata } from "next";
import {
  getEvacuationPoints,
  getPublicServices,
  getTourismSpots,
  getUmkmProducts,
} from "@/lib/data-store";
import { PetaPageClient } from "@/components/PetaPageClient";

export const metadata: Metadata = {
  title: "Peta Interaktif & Penitikan Lokasi Mandiri",
  description:
    "Peta interaktif Nagari Guguak Tabek Sarojo (Leaflet/OpenStreetMap) dengan fitur pengajuan titik lokasi mandiri UMKM & wisata serta integrasi Google Maps.",
};

export const dynamic = "force-dynamic";

export default async function PetaPage() {
  const [umkm, wisata, services, evacuations] = await Promise.all([
    getUmkmProducts({ includeAll: false }),
    getTourismSpots({ includeAll: false }),
    getPublicServices(),
    getEvacuationPoints(),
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="max-w-3xl mb-8 space-y-2.5">
        <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
          Pemetaan Digital Partisipatif Nagari
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Peta Interaktif &amp; Penitikan Lokasi Guguak Tabek Sarojo
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Telusuri sebaran sentra perajin emas, UMKM, destinasi wisata, sekolah, UPTD Puskesmas IV
          Koto, hingga titik kumpul evakuasi. Warga dan pelaku usaha dapat mengajukan titik lokasi
          baru secara mandiri untuk diverifikasi Wali Nagari dan dihubungkan ke Google Maps.
        </p>
      </div>

      <PetaPageClient
        initialUmkm={umkm}
        initialWisata={wisata}
        initialFacilities={facilities}
        initialEvacuations={evacuations}
      />
    </div>
  );
}
