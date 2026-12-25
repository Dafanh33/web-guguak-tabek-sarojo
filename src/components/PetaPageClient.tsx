"use client";

import dynamic from "next/dynamic";
import type {
  AgroZoneItem,
  DroneMapPointItem,
  EvacuationPointItem,
  HazardZoneItem,
  TourismSpotItem,
  UmkmProductItem,
} from "@/lib/seed-data";
import type { PublicFacilityPin } from "./NagariInteractiveMap";

const NagariInteractiveMap = dynamic(() => import("./NagariInteractiveMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[560px] w-full rounded-2xl border border-stone-200 bg-paper-warm flex items-center justify-center text-sm text-paper-muted">
      Memuat Peta Interaktif Nagari Guguak Tabek Sarojo…
    </div>
  ),
});

interface PetaPageClientProps {
  initialUmkm: UmkmProductItem[];
  initialWisata: TourismSpotItem[];
  initialFacilities: PublicFacilityPin[];
  initialEvacuations: EvacuationPointItem[];
  initialDronePoints?: DroneMapPointItem[];
  initialAgroZones?: AgroZoneItem[];
  initialHazardZones?: HazardZoneItem[];
}

export function PetaPageClient(props: PetaPageClientProps) {
  return <NagariInteractiveMap {...props} />;
}
