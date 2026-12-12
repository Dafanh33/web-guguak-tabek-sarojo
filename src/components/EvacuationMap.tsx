"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { NAGARI_COORDS, type EvacuationPointItem } from "@/lib/seed-data";
import { buildGoogleMapsDirectionsUrl } from "@/lib/utils";

export default function EvacuationMap({
  points,
}: {
  points: EvacuationPointItem[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [NAGARI_COORDS.lat, NAGARI_COORDS.lng],
      zoom: 15,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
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
    if (!group) return;
    group.clearLayers();

    points.forEach((pt) => {
      const icon = L.divIcon({
        className: "evac-pin",
        html: `<div style="
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #064E3B;
          border: 3px solid #FEF3C7;
          box-shadow: 0 4px 12px rgba(28,25,23,0.35);
          color: #FAF9F6;
          font-weight: 800;
          font-size: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
        ">E</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      const dir = buildGoogleMapsDirectionsUrl(pt.lat, pt.lng);
      L.marker([pt.lat, pt.lng], { icon })
        .bindPopup(
          `<div style="padding:12px;background:#FAF9F6;color:#1C1917;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#064E3B;">Titik Kumpul Aman · ${pt.jorong}</div>
            <div style="font-family:Georgia,serif;font-weight:700;font-size:14px;margin-top:3px;">${pt.name}</div>
            <div style="font-size:11px;color:#57534E;margin-top:4px;">Kapasitas ±${pt.capacity} jiwa · Elevasi ${pt.elevation}</div>
            <a href="${dir}" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;margin-top:9px;background:#7F1D1D;color:#fff;font-size:11px;font-weight:700;padding:6px 8px;border-radius:6px;text-decoration:none;">
              Rute Evakuasi via Google Maps
            </a>
          </div>`
        )
        .addTo(group);
    });
  }, [points]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden border border-stone-300 shadow-sm"
    />
  );
}
