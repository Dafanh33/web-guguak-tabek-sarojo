"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MapPin, Sprout, Mountain, Compass, Radar } from "lucide-react";
import type { AgroZoneItem } from "@/lib/seed-data";
import { AgroScienceLab } from "./AgroScienceLab";
import { SongketSectionDivider } from "./MinangHeritageOrnaments";

const AgroPotentialMap = dynamic(() => import("./AgroPotentialMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] rounded-2xl bg-paper-warm border border-stone-200 flex items-center justify-center text-sm text-paper-muted">
      Memuat Peta Potensi Agro Nagari…
    </div>
  ),
});

export function TaniLestariClient({
  zones,
  initialSlug,
}: {
  zones: AgroZoneItem[];
  initialSlug?: string;
}) {
  const initialZone =
    zones.find((z) => z.slug === initialSlug) || zones[0];
  const [selected, setSelected] = useState<AgroZoneItem>(initialZone);

  if (!selected) return null;

  return (
    <div className="space-y-10">
      {/* Peta Potensi Agro + Selector Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <AgroPotentialMap
            zones={zones}
            selectedId={selected.id}
            onSelect={(z) => setSelected(z)}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-paper-muted">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-emeraldNagari" />
              Klik salah satu poligon lahan pada peta untuk memuat data cuaca &amp; simulasi sains.
            </span>
            <Link
              href="/drone-3d"
              className="inline-flex items-center gap-1 text-songket font-semibold hover:underline"
            >
              <Radar className="w-3.5 h-3.5" />
              Tinjau dari Drone 3D
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-songket">
            Pilih Zona Kecocokan Lahan ({zones.length})
          </div>
          {zones.map((zone) => {
            const active = zone.id === selected.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => setSelected(zone)}
                className={`w-full text-left p-4 rounded-xl border transition-all space-y-1.5 ${
                  active
                    ? "bg-emeraldNagari text-white border-emeraldNagari shadow-md"
                    : "bg-white border-stone-200 text-paper-ink hover:border-songket"
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className={`font-semibold inline-flex items-center gap-1 ${active ? "text-amber-300" : "text-songket"}`}>
                    <MapPin className="w-3 h-3" />
                    {zone.jorong}
                  </span>
                  <span className={`inline-flex items-center gap-1 ${active ? "text-emerald-200" : "text-paper-muted"}`}>
                    <Mountain className="w-3 h-3" />
                    {zone.elevationMin}–{zone.elevationMax} mdpl
                  </span>
                </div>
                <div className="font-serif font-bold text-base leading-snug">
                  {zone.name}
                </div>
                <div className={`text-xs flex items-center gap-2 ${active ? "text-stone-200" : "text-paper-muted"}`}>
                  <Sprout className="w-3.5 h-3.5 shrink-0" />
                  <span>{zone.commodity} · pH {zone.soilPh} · ±{zone.areaHectares} ha</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <SongketSectionDivider label="Lab Simulasi Interaktif" />

      {/* Interactive Soil/Crop Anatomy + 4 Sciences + Lifecycle Animation */}
      <AgroScienceLab zone={selected} />
    </div>
  );
}
