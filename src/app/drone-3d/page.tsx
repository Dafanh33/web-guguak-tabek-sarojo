import type { Metadata } from "next";
import {
  getAgroZones,
  getDronePoints,
  getEvacuationPoints,
  getTourismSpots,
  getUmkmProducts,
} from "@/lib/data-store";
import { DronePageClient } from "@/components/DronePageClient";

export const metadata: Metadata = {
  title: "Jelajah Drone 3D · Kecamatan IV Koto & Kabupaten Agam",
  description:
    "Simulasi terbang drone 3D bebas tanpa batas wilayah di atas Nagari Guguak Tabek Sarojo, Kecamatan IV Koto, Gunung Singgalang, Ngarai Sianok, hingga Kelok 44 dan Danau Maninjau.",
};

export const dynamic = "force-dynamic";

export default async function Drone3DPage() {
  const [dronePoints, umkmList, wisataList, evacuations, agroZones] =
    await Promise.all([
      getDronePoints(),
      getUmkmProducts({ includeAll: false }),
      getTourismSpots({ includeAll: false }),
      getEvacuationPoints(),
      getAgroZones(),
    ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="max-w-3xl space-y-2">
        <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
          Eksplorasi Udara 3D Tanpa Batas Wilayah
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
          Jelajah Drone 3D Kabupaten Agam &amp; IV Koto
        </h1>
        <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
          Terbangkan drone melintasi Nagari Guguak Tabek Sarojo, Koto Gadang, Balingka, Sianok
          Anam Suku, Sungai Landia, lereng Gunung Singgalang, Ngarai Sianok, hingga Kelok 44 &amp;
          Danau Maninjau. Tandai titik rawan bencana, agrowisata, UMKM, atau potensi agro langsung
          dari udara.
        </p>
      </div>

      <DronePageClient
        initialDronePoints={dronePoints}
        umkmList={umkmList}
        wisataList={wisataList}
        evacuations={evacuations}
        agroZones={agroZones}
      />
    </div>
  );
}
