"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface LeafletMiniViewProps {
  lat: number;
  lng: number;
  title: string;
  color?: string;
  heightClass?: string;
}

export default function LeafletMiniView({
  lat,
  lng,
  title,
  color = "#064E3B",
  heightClass = "h-56",
}: LeafletMiniViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 16,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    const icon = L.divIcon({
      className: "custom-nagari-view-pin",
      html: `<div style="
        width: 30px;
        height: 30px;
        border-radius: 50% 50% 50% 0;
        background: ${color};
        border: 3px solid #FAF9F6;
        transform: rotate(-45deg);
        box-shadow: 0 5px 12px rgba(28,25,23,0.35);
      "></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 30],
    });

    L.marker([lat, lng], { icon })
      .addTo(map)
      .bindPopup(`<div style="padding:10px 12px;font-weight:600;font-size:13px;color:#1C1917;">${title}</div>`);

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng, title, color]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-stone-200`}
    />
  );
}
