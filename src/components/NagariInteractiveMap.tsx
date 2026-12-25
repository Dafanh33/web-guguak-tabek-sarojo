"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapPin,
  Store,
  Mountain,
  Building2,
  ShieldAlert,
  PlusCircle,
  Navigation,
  ExternalLink,
  Crosshair,
  Search,
  Sparkles,
  Sprout,
  Radar,
} from "lucide-react";
import {
  DRONE_CATEGORY_META,
  NAGARI_COORDS,
  type AgroZoneItem,
  type DroneMapPointItem,
  type EvacuationPointItem,
  type HazardZoneItem,
  type TourismSpotItem,
  type UmkmProductItem,
} from "@/lib/seed-data";
import {
  buildGoogleMapsDirectionsUrl,
  formatRupiah,
} from "@/lib/utils";
import { SubmitLocationModal } from "./SubmitLocationModal";
import { GoogleMapsClaimModal } from "./GoogleMapsClaimModal";

export interface PublicFacilityPin {
  id: string;
  title: string;
  category: string;
  jorong: string;
  description: string;
  phone: string;
  openHours: string;
  lat: number;
  lng: number;
}

type LayerKey = "umkm" | "wisata" | "publik" | "evakuasi" | "agro" | "drone";

interface UnifiedPin {
  id: string;
  layer: LayerKey;
  title: string;
  subtitle: string;
  jorong: string;
  description: string;
  address?: string;
  imageUrl?: string;
  badge: string;
  detailHref?: string;
  phone?: string;
  lat: number;
  lng: number;
}

interface NagariInteractiveMapProps {
  initialUmkm: UmkmProductItem[];
  initialWisata: TourismSpotItem[];
  initialFacilities: PublicFacilityPin[];
  initialEvacuations: EvacuationPointItem[];
  initialDronePoints?: DroneMapPointItem[];
  initialAgroZones?: AgroZoneItem[];
  initialHazardZones?: HazardZoneItem[];
}

const LAYER_META: Record<
  LayerKey,
  { label: string; color: string; bgClass: string; borderClass: string }
> = {
  umkm: {
    label: "Sentra Emas & UMKM",
    color: "#B45309",
    bgClass: "bg-songket text-white",
    borderClass: "border-songket",
  },
  wisata: {
    label: "Wisata & Agrowisata",
    color: "#064E3B",
    bgClass: "bg-emeraldNagari text-white",
    borderClass: "border-emeraldNagari",
  },
  publik: {
    label: "Fasilitas Publik",
    color: "#1E3A5F",
    bgClass: "bg-[#1E3A5F] text-white",
    borderClass: "border-[#1E3A5F]",
  },
  evakuasi: {
    label: "Rawan & Evakuasi",
    color: "#7F1D1D",
    bgClass: "bg-marawa text-white",
    borderClass: "border-marawa",
  },
  agro: {
    label: "Potensi Agro",
    color: "#047857",
    bgClass: "bg-[#047857] text-white",
    borderClass: "border-[#047857]",
  },
  drone: {
    label: "Titik Drone 3D",
    color: "#78350F",
    bgClass: "bg-tanahLiek text-white",
    borderClass: "border-tanahLiek",
  },
};

function createLayerIcon(color: string, active: boolean) {
  const size = active ? 36 : 30;
  return L.divIcon({
    className: "nagari-map-pin",
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border-radius: 50% 50% 50% 0;
      background: ${color};
      border: 3px solid #FAF9F6;
      transform: rotate(-45deg);
      box-shadow: 0 6px 14px rgba(28,25,23,0.34);
      display: flex;
      align-items: center;
      justify-content: center;
    "><div style="width:9px;height:9px;border-radius:9999px;background:#FAF9F6;"></div></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 6],
  });
}

export default function NagariInteractiveMap({
  initialUmkm,
  initialWisata,
  initialFacilities,
  initialEvacuations,
  initialDronePoints = [],
  initialAgroZones = [],
  initialHazardZones = [],
}: NagariInteractiveMapProps) {
  const [umkmList, setUmkmList] = useState(initialUmkm);
  const [wisataList, setWisataList] = useState(initialWisata);
  const [facilities] = useState(initialFacilities);
  const [evacuations] = useState(initialEvacuations);
  const [dronePoints] = useState(initialDronePoints);
  const [agroZones] = useState(initialAgroZones);
  const [hazardZones] = useState(initialHazardZones);

  const [activeLayers, setActiveLayers] = useState<Record<LayerKey, boolean>>({
    umkm: true,
    wisata: true,
    publik: true,
    evakuasi: true,
    agro: true,
    drone: true,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPin, setSelectedPin] = useState<UnifiedPin | null>(null);

  // Quick click-to-pin mode directly on the main map!
  const [pinPickMode, setPinPickMode] = useState(false);
  const [draftCoord, setDraftCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [claimModalPin, setClaimModalPin] = useState<UnifiedPin | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const draftMarkerRef = useRef<L.Marker | null>(null);
  const pinPickModeRef = useRef(pinPickMode);
  pinPickModeRef.current = pinPickMode;

  const unifiedPins: UnifiedPin[] = [
    ...umkmList.map((u) => ({
      id: `umkm-${u.id}`,
      layer: "umkm" as const,
      title: u.name,
      subtitle: `${u.artisanName} · ${formatRupiah(u.price)}`,
      jorong: u.jorong,
      description: u.description,
      address: u.address,
      imageUrl: u.imageUrl,
      badge: u.category,
      detailHref: `/umkm/${u.slug}`,
      phone: u.whatsapp,
      lat: u.lat,
      lng: u.lng,
    })),
    ...wisataList.map((w) => ({
      id: `wisata-${w.id}`,
      layer: "wisata" as const,
      title: w.name,
      subtitle: `${w.openHours} · ${w.ticketInfo}`,
      jorong: w.jorong,
      description: w.description,
      address: w.address,
      imageUrl: w.imageUrl,
      badge: w.category,
      detailHref: `/wisata/${w.slug}`,
      phone: w.contactWhatsapp,
      lat: w.lat,
      lng: w.lng,
    })),
    ...facilities.map((f) => ({
      id: `pub-${f.id}`,
      layer: "publik" as const,
      title: f.title,
      subtitle: `${f.openHours} · Telp ${f.phone}`,
      jorong: f.jorong,
      description: f.description,
      address: f.jorong,
      badge: f.category,
      detailHref: "/layanan-publik",
      phone: f.phone,
      lat: f.lat,
      lng: f.lng,
    })),
    ...evacuations.map((e) => ({
      id: `evac-${e.id}`,
      layer: "evakuasi" as const,
      title: e.name,
      subtitle: `Kapasitas ±${e.capacity} orang · Elevasi ${e.elevation}`,
      jorong: e.jorong,
      description: `${e.accessRoute} (Ancaman: ${e.hazardTypes.join(", ")})`,
      address: e.jorong,
      badge: "Titik Kumpul Aman",
      detailHref: "/siaga-bencana",
      lat: e.lat,
      lng: e.lng,
    })),
    ...dronePoints.map((d) => ({
      id: `drone-${d.id}`,
      layer: "drone" as const,
      title: d.title,
      subtitle: `${DRONE_CATEGORY_META[d.category].shortLabel} · ${Math.round(d.elevation)} mdpl`,
      jorong: d.jorong,
      description: d.description,
      address: d.jorong,
      badge: "Pemetaan Drone 3D",
      detailHref: "/drone-3d",
      phone: d.whatsapp,
      lat: d.lat,
      lng: d.lng,
    })),
  ];

  const filteredPins = unifiedPins.filter((p) => {
    if (!activeLayers[p.layer]) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.jorong.toLowerCase().includes(q) ||
      p.badge.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  // Refresh map data from API when requested
  async function refreshMapData() {
    try {
      const res = await fetch("/api/map-data");
      if (!res.ok) return;
      const data = await res.json();
      if (data.umkm) setUmkmList(data.umkm);
      if (data.wisata) setWisataList(data.wisata);
    } catch {}
  }

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [NAGARI_COORDS.lat, NAGARI_COORDS.lng],
      zoom: 15,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors · Portal Nagari Guguak Tabek Sarojo",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    markersLayerRef.current = group;

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (!pinPickModeRef.current) return;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      setDraftCoord({ lat, lng });

      if (draftMarkerRef.current) {
        draftMarkerRef.current.setLatLng([lat, lng]);
      } else {
        const m = L.marker([lat, lng], {
          draggable: true,
          icon: createLayerIcon("#D97706", true),
        }).addTo(map);
        m.on("dragend", () => {
          const pos = m.getLatLng();
          setDraftCoord({
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          });
        });
        draftMarkerRef.current = m;
      }
    });

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 200);

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      draftMarkerRef.current = null;
    };
  }, []);

  // Sync markers & multi-layer polygons whenever filter/search/selection changes
  useEffect(() => {
    const group = markersLayerRef.current;
    if (!group) return;
    group.clearLayers();

    // Agro Zone Polygons (Tani Lestari)
    if (activeLayers.agro) {
      agroZones.forEach((az) => {
        try {
          const coords = JSON.parse(az.polygonCoords) as Array<[number, number]>;
          if (coords.length >= 3) {
            L.polygon(coords, {
              color: "#047857",
              weight: 2.2,
              fillColor: "#10B981",
              fillOpacity: 0.22,
            })
              .bindPopup(
                `<div style="padding:12px;background:#FAF9F6;color:#1C1917;">
                  <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#064E3B;">Zona Potensi Agro · ${az.jorong}</div>
                  <div style="font-family:Georgia,serif;font-weight:700;font-size:14px;margin-top:2px;">${az.name}</div>
                  <div style="font-size:11px;color:#57534E;margin-top:3px;">${az.commodity} · ${az.elevationMin}–${az.elevationMax} mdpl · pH ${az.soilPh}</div>
                  <a href="/tani-lestari?zona=${az.slug}" style="display:block;text-align:center;margin-top:9px;background:#064E3B;color:#fff;font-size:11px;font-weight:600;padding:6px 10px;border-radius:6px;text-decoration:none;">
                    Buka Lab Simulasi Tani Lestari
                  </a>
                </div>`
              )
              .addTo(group);
          }
        } catch {}
      });
    }

    // Hazard Zone circles & dashed evacuation polylines (Nagari Siaga)
    if (activeLayers.evakuasi) {
      hazardZones.forEach((hz) => {
        const hzColor =
          hz.riskLevel === "TINGGI"
            ? "#7F1D1D"
            : hz.riskLevel === "SEDANG"
            ? "#B45309"
            : "#D97706";
        L.circle([hz.lat, hz.lng], {
          radius: hz.radiusMeters || 150,
          color: hzColor,
          weight: 2,
          fillColor: hzColor,
          fillOpacity: 0.14,
        })
          .bindPopup(
            `<div style="padding:12px;background:#FAF9F6;color:#1C1917;">
              <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${hzColor};">Zona Rawan (${hz.riskLevel})</div>
              <div style="font-family:Georgia,serif;font-weight:700;font-size:13px;margin-top:2px;">${hz.name}</div>
              <div style="font-size:11px;color:#57534E;margin-top:4px;">${hz.mitigationGuide}</div>
              <a href="/siaga-bencana" style="display:block;text-align:center;margin-top:8px;background:#7F1D1D;color:#fff;font-size:11px;font-weight:600;padding:5px 8px;border-radius:6px;text-decoration:none;">Buka Siaga Bencana</a>
            </div>`
          )
          .addTo(group);

        try {
          const route = JSON.parse(hz.evacRouteCoords) as Array<[number, number]>;
          if (route.length >= 2) {
            L.polyline(route, {
              color: "#064E3B",
              weight: 3.5,
              dashArray: "7 5",
              opacity: 0.85,
            }).addTo(group);
          }
        } catch {}
      });
    }

    filteredPins.forEach((pin) => {
      const meta = LAYER_META[pin.layer];
      const marker = L.marker([pin.lat, pin.lng], {
        icon: createLayerIcon(meta.color, selectedPin?.id === pin.id),
      });

      const dirUrl = buildGoogleMapsDirectionsUrl(pin.lat, pin.lng);
      const imageHtml = pin.imageUrl
        ? `<img src="${pin.imageUrl}" alt="${pin.title}" style="width:100%;height:112px;object-fit:cover;display:block;" />`
        : "";

      marker.bindPopup(`
        <div style="background:#FAF9F6;color:#1C1917;">
          ${imageHtml}
          <div style="padding:12px;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:${meta.color};">${pin.badge} · ${pin.jorong}</div>
            <div style="font-family:Georgia,serif;font-weight:700;font-size:14px;margin-top:3px;line-height:1.3;">${pin.title}</div>
            <div style="font-size:11px;color:#57534E;margin-top:4px;line-height:1.4;">${pin.subtitle}</div>
            <div style="display:flex;gap:6px;margin-top:10px;">
              <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;background:#064E3B;color:#fff;font-size:11px;font-weight:600;padding:6px 8px;border-radius:6px;text-decoration:none;">
                Rute Google Maps
              </a>
              ${
                pin.detailHref
                  ? `<a href="${pin.detailHref}" style="padding:6px 10px;border:1px solid #D6D3D1;background:#fff;color:#1C1917;font-size:11px;font-weight:600;border-radius:6px;text-decoration:none;">Detail</a>`
                  : ""
              }
            </div>
          </div>
        </div>
      `);

      marker.on("click", () => {
        setSelectedPin(pin);
      });

      marker.addTo(group);
    });
  }, [filteredPins, selectedPin?.id, activeLayers.agro, activeLayers.evakuasi, agroZones, hazardZones]);

  // Clear draft marker when exiting pin pick mode
  useEffect(() => {
    if (!pinPickMode && draftMarkerRef.current && mapRef.current) {
      mapRef.current.removeLayer(draftMarkerRef.current);
      draftMarkerRef.current = null;
    }
  }, [pinPickMode]);

  function focusPin(pin: UnifiedPin) {
    setSelectedPin(pin);
    if (mapRef.current) {
      mapRef.current.flyTo([pin.lat, pin.lng], 17, { duration: 0.7 });
    }
  }

  function toggleLayer(layer: LayerKey) {
    setActiveLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  }

  function startDirectPinDrop() {
    setPinPickMode(true);
    setDraftCoord({ lat: NAGARI_COORDS.lat, lng: NAGARI_COORDS.lng });
  }

  return (
    <div className="space-y-6">
      {/* Action & Layer Controls Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Layer Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(LAYER_META) as LayerKey[]).map((key) => {
              const meta = LAYER_META[key];
              const isOn = activeLayers[key];
              const Icon =
                key === "umkm"
                  ? Store
                  : key === "wisata"
                  ? Mountain
                  : key === "publik"
                  ? Building2
                  : key === "evakuasi"
                  ? ShieldAlert
                  : key === "agro"
                  ? Sprout
                  : Radar;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleLayer(key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-all ${
                    isOn
                      ? `${meta.bgClass} ${meta.borderClass} shadow-sm`
                      : "bg-paper text-stone-600 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {meta.label}
                </button>
              );
            })}
          </div>

          {/* Primary Citizen Contribution CTAs */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (pinPickMode) {
                  setPinPickMode(false);
                } else {
                  startDirectPinDrop();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
                pinPickMode
                  ? "bg-songket-light border-songket text-songket"
                  : "bg-paper border-stone-300 text-paper-ink hover:border-songket"
              }`}
            >
              <Crosshair className="w-4 h-4" />
              {pinPickMode ? "Mode Jatuhkan Pin Aktif" : "Klik Peta untuk Jatuhkan Pin"}
            </button>

            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
            >
              <PlusCircle className="w-4 h-4 text-amber-300" />
              Ajukan Titik Lokasi Baru
            </button>
          </div>
        </div>

        {/* Interactive Click-to-Pin Helper Banner */}
        {pinPickMode && (
          <div className="p-3.5 rounded-xl bg-songket-light/70 border border-songket/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-paper-ink flex items-start sm:items-center gap-2">
              <Sparkles className="w-4 h-4 text-songket shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong>Klik titik mana saja di atas peta</strong> untuk menjatuhkan pin lokasi
                baru (pin dapat digeser). Koordinat saat ini:{" "}
                <strong className="font-mono">
                  {draftCoord
                    ? `${draftCoord.lat.toFixed(6)}, ${draftCoord.lng.toFixed(6)}`
                    : "-0.313800, 100.359500"}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSubmitModalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-songket hover:bg-songket-gold text-white text-xs font-semibold"
              >
                Lanjutkan Isi Formulir
              </button>
              <button
                type="button"
                onClick={() => setPinPickMode(false)}
                className="px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-xs font-medium"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full-Width Map + Editorial Inspector Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Map Canvas */}
        <div className="lg:col-span-8 space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-stone-300 shadow-sm bg-stone-200">
            <div
              ref={mapContainerRef}
              className={`w-full h-[500px] sm:h-[580px] ${
                pinPickMode ? "cursor-crosshair" : ""
              }`}
            />
            <div className="absolute bottom-3 left-3 z-[400] bg-paper/95 backdrop-blur-sm border border-stone-300 rounded-lg px-3 py-1.5 text-[11px] text-paper-ink shadow-sm">
              Menampilkan <strong>{filteredPins.length}</strong> titik terverifikasi · Pusat
              Nagari (-0.3138, 100.3595)
            </div>
          </div>

          {/* Selected Pin Editorial Detail Card + Google Maps Integration */}
          {selectedPin && (
            <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-sm grid grid-cols-1 sm:grid-cols-12 gap-5">
              {selectedPin.imageUrl && (
                <div className="sm:col-span-4 rounded-xl overflow-hidden bg-stone-100 h-44 sm:h-full min-h-[160px]">
                  <img
                    src={selectedPin.imageUrl}
                    alt={selectedPin.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div
                className={`${
                  selectedPin.imageUrl ? "sm:col-span-8" : "sm:col-span-12"
                } flex flex-col justify-between space-y-3`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-emeraldNagari-soft text-emeraldNagari font-semibold">
                      {selectedPin.badge}
                    </span>
                    <span className="text-paper-muted">{selectedPin.jorong}</span>
                    <span className="font-mono text-[11px] text-stone-500">
                      ({selectedPin.lat.toFixed(5)}, {selectedPin.lng.toFixed(5)})
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-paper-ink mt-1.5">
                    {selectedPin.title}
                  </h3>
                  <p className="text-xs font-medium text-songket mt-0.5">
                    {selectedPin.subtitle}
                  </p>
                  <p className="text-sm text-stone-700 mt-2 leading-relaxed">
                    {selectedPin.description}
                  </p>
                </div>

                {/* Required 2 Google Maps Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-stone-100">
                  <a
                    href={buildGoogleMapsDirectionsUrl(selectedPin.lat, selectedPin.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Navigation className="w-4 h-4" />
                    Buka Rute di Google Maps
                  </a>
                  <button
                    type="button"
                    onClick={() => setClaimModalPin(selectedPin)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-songket text-songket hover:bg-songket-light/60 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Daftarkan/Klaim Titik Ini ke Google Maps Resmi
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Directory Sidebar */}
        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col max-h-[680px]">
          <div className="space-y-3 pb-3 border-b border-stone-200">
            <h2 className="font-serif text-lg font-bold text-paper-ink">
              Daftar Titik Nagari ({filteredPins.length})
            </h2>
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari sentra emas, wisata, sekolah…"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-stone-300 bg-paper focus:outline-none focus:border-emeraldNagari"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-stone-100 mt-2 pr-1">
            {filteredPins.map((pin) => {
              const isSelected = selectedPin?.id === pin.id;
              const meta = LAYER_META[pin.layer];
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => focusPin(pin)}
                  className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors flex items-start gap-3 ${
                    isSelected ? "bg-emeraldNagari-soft/80" : "hover:bg-stone-50"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 mt-1.5"
                    style={{ backgroundColor: meta.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-paper-muted">
                      {pin.badge} · {pin.jorong}
                    </div>
                    <div className="font-serif font-bold text-sm text-paper-ink leading-snug">
                      {pin.title}
                    </div>
                    <div className="text-xs text-stone-500 truncate mt-0.5">
                      {pin.subtitle}
                    </div>
                  </div>
                  <MapPin className="w-4 h-4 text-stone-400 shrink-0 mt-1" />
                </button>
              );
            })}
            {filteredPins.length === 0 && (
              <div className="py-10 text-center text-sm text-paper-muted">
                Tidak ada titik lokasi yang sesuai filter pencarian.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <SubmitLocationModal
        open={submitModalOpen}
        onClose={() => {
          setSubmitModalOpen(false);
          setPinPickMode(false);
        }}
        initialLat={draftCoord?.lat}
        initialLng={draftCoord?.lng}
        onSubmitted={() => {
          refreshMapData();
        }}
      />

      <GoogleMapsClaimModal
        open={Boolean(claimModalPin)}
        onClose={() => setClaimModalPin(null)}
        title={claimModalPin?.title || ""}
        lat={claimModalPin?.lat || NAGARI_COORDS.lat}
        lng={claimModalPin?.lng || NAGARI_COORDS.lng}
        address={claimModalPin?.address}
      />
    </div>
  );
}
