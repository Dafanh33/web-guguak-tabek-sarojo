"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { PlaneTakeoff, Sparkles } from "lucide-react";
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
        Menyiapkan Peta Survei 3D…
      </div>
      <div className="text-xs text-stone-300">
        Memuat citra satelit HD dan kontur pegunungan Bukik Barisan
      </div>
    </div>
  ),
});

const DroneSimulator3D = dynamic(() => import("./DroneSimulator3D"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 !m-0 z-[9999] bg-[#0B0F0E] flex flex-col items-center justify-center text-amber-200 gap-2">
      <div className="font-serif text-2xl font-bold">
        Memuat Simulator Penerbangan Drone 3D…
      </div>
      <div className="text-xs text-stone-300">
        Menyinkronkan kontur topografi skala 1:1 &amp; mesin fisika udara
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

export function DronePageClient({
  initialDronePoints,
  umkmList,
  wisataList,
  evacuations,
  agroZones,
}: DronePageClientProps) {
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [dronePoints, setDronePoints] =
    useState<DroneMapPointItem[]>(initialDronePoints);

  return (
    <>
      {/* Header Judul + Tombol Aksi Menonjol "Mulai Jelajah" sejajar kanan (desktop) / responsif (HP) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="max-w-3xl space-y-2">
          <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold">
            Eksplorasi Udara 3D Tanpa Batas Wilayah
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink leading-tight">
            Jelajah Drone 3D Kabupaten Agam &amp; IV Koto
          </h1>
          <p className="text-sm sm:text-base text-paper-muted leading-relaxed">
            Terbangkan drone melintasi Nagari Guguak Tabek Sarojo, Koto Gadang, Balingka, Sianok
            Anam Suku, Sungai Landia, lereng Gunung Singgalang, Ngarai Sianok, hingga Kelok 44
            &amp; Danau Maninjau. Tandai titik rawan bencana, agrowisata, UMKM, atau potensi agro
            langsung dari udara.
          </p>
        </div>

        <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-1.5">
          <button
            type="button"
            onClick={() => setSimulatorOpen(true)}
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-songket-gold to-songket hover:from-tanahLiek hover:to-songket text-white font-bold text-sm sm:text-base shadow-lg border border-amber-300/60 transition-all hover:scale-[1.02] active:scale-[0.99]"
          >
            <PlaneTakeoff className="w-5 h-5" />
            Mulai Jelajah
          </button>
          <span className="inline-flex items-center justify-center sm:justify-end gap-1 text-[11px] font-medium text-tanahLiek">
            <Sparkles className="w-3 h-3 text-songket" />
            Mode Simulator Penerbangan 3D (1:1)
          </span>
        </div>
      </div>

      {/* Peta Survei 3D Standar */}
      {!simulatorOpen && (
        <DroneExplorer3D
          initialDronePoints={dronePoints}
          umkmList={umkmList}
          wisataList={wisataList}
          evacuations={evacuations}
          agroZones={agroZones}
        />
      )}

      {/* Mode Layar Penuh Simulator Penerbangan Drone 3D */}
      {simulatorOpen && (
        <DroneSimulator3D
          initialDronePoints={dronePoints}
          onPointSaved={(pt) => setDronePoints((prev) => [pt, ...prev])}
          onExit={() => setSimulatorOpen(false)}
        />
      )}
    </>
  );
}
