"use client";

import dynamic from "next/dynamic";
import type {
  AgroZoneItem,
  DroneMapPointItem,
  EvacuationPointItem,
  TourismSpotItem,
  UmkmProductItem,
} from "@/lib/seed-data";

const DroneExplorer3D = dynamic(() => import("./DroneExplorer3D"), {
  ssr: false,
  loading: () => (
    <div className="h-[600px] w-full rounded-2xl bg-[#171513] border-2 border-songket/40 flex flex-col items-center justify-center text-amber-200 gap-2">
      <div className="font-serif text-xl font-bold">
        Menyiapkan Simulasi Jelajah Drone 3D…
      </div>
      <div className="text-xs text-stone-300">
        Memuat citra satelit HD dan kontur pegunungan Bukik Barisan
      </div>
    </div>
  ),
});

interface DronePageClientProps {
  initialDronePoints: DroneMapPointItem[];
  umkmList: UmkmProductItem[];
  wisataList: TourismSpotItem[];
  evacuations: EvacuationPointItem[];
  agroZones: AgroZoneItem[];
}

export function DronePageClient(props: DronePageClientProps) {
  return <DroneExplorer3D {...props} />;
}
