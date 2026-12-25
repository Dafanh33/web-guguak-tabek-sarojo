"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { NAGARI_COORDS, type AgroZoneItem } from "@/lib/seed-data";

const ZONE_COLORS = ["#064E3B", "#B45309", "#047857", "#78350F"];

interface AgroPotentialMapProps {
  zones: AgroZoneItem[];
  selectedId: string;
  onSelect: (zone: AgroZoneItem) => void;
}

export default function AgroPotentialMap({
  zones,
  selectedId,
  onSelect,
}: AgroPotentialMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [NAGARI_COORDS.lat - 0.001, NAGARI_COORDS.lng - 0.001],
      zoom: 15,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap · Peta Potensi Agro Nagari",
      maxZoom: 19,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    zones.forEach((zone, index) => {
      const isActive = zone.id === selectedId;
      const color = ZONE_COLORS[index % ZONE_COLORS.length];

      let coords: Array<[number, number]> = [];
      try {
        coords = JSON.parse(zone.polygonCoords);
      } catch {}

      if (coords.length >= 3) {
        const poly = L.polygon(coords, {
          color: isActive ? "#D97706" : color,
          weight: isActive ? 3.5 : 2,
          fillColor: color,
          fillOpacity: isActive ? 0.45 : 0.25,
        });
        poly.bindTooltip(
          `<div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;"><strong>${zone.name}</strong><br/>${zone.elevationMin}–${zone.elevationMax} mdpl · pH ${zone.soilPh}</div>`,
          { sticky: true }
        );
        poly.on("click", () => {
          onSelectRef.current(zone);
        });
        poly.addTo(group);
      }

      const marker = L.circleMarker([zone.centerLat, zone.centerLng], {
        radius: isActive ? 9 : 6,
        fillColor: isActive ? "#D97706" : "#FAF9F6",
        color: color,
        weight: 2.5,
        fillOpacity: 1,
      });
      marker.on("click", () => onSelectRef.current(zone));
      marker.addTo(group);

      if (isActive) {
        map.flyTo([zone.centerLat, zone.centerLng], 15.5, { duration: 0.6 });
      }
    });
  }, [zones, selectedId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[380px] sm:h-[440px] rounded-2xl overflow-hidden border border-stone-300 shadow-sm"
    />
  );
}
