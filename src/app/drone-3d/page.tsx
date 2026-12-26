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
  title: "Jelajah Drone 3D · Simulator Penerbangan Agam & IV Koto",
  description:
    "Mode Simulator Penerbangan Drone Virtual 3D skala 1:1 dan peta survei bebas di atas Nagari Guguak Tabek Sarojo, Kecamatan IV Koto, Gunung Singgalang, Ngarai Sianok, hingga Kelok 44 dan Danau Maninjau.",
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
