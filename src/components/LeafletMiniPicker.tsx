"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface LeafletMiniPickerProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
  heightClass?: string;
}

function createPinIcon() {
  return L.divIcon({
    className: "custom-nagari-picker-pin",
    html: `<div style="
      width: 34px;
      height: 34px;
      border-radius: 50% 50% 50% 0;
      background: #B45309;
      border: 3px solid #FAF9F6;
      transform: rotate(-45deg);
      box-shadow: 0 6px 14px rgba(28,25,23,0.35);
      display: flex;
      align-items: center;
      justify-content: center;
    "><div style="width:10px;height:10px;border-radius:9999px;background:#FAF9F6;"></div></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
  });
}

export default function LeafletMiniPicker({
  lat,
  lng,
  onChange,
  heightClass = "h-64",
}: LeafletMiniPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangeRef.current(
        Number(pos.lat.toFixed(6)),
        Number(pos.lng.toFixed(6))
      );
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      marker.setLatLng([nextLat, nextLng]);
      onChangeRef.current(nextLat, nextLng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const current = markerRef.current.getLatLng();
    if (
      Math.abs(current.lat - lat) > 0.00001 ||
      Math.abs(current.lng - lng) > 0.00001
    ) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 16));
    }
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-stone-300`}
    />
  );
}
