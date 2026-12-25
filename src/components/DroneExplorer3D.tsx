"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Compass,
  Navigation,
  Crosshair,
  Layers,
  MapPin,
  X,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Loader2,
  Mountain,
  CheckCircle2,
  Globe2,
  PlaneTakeoff,
} from "lucide-react";
import {
  DRONE_CATEGORY_META,
  JORONG_LIST,
  type AgroZoneItem,
  type DroneCategory,
  type DroneMapPointItem,
  type EvacuationPointItem,
  type TourismSpotItem,
  type UmkmProductItem,
} from "@/lib/seed-data";
import { MinangCornerFrame } from "./MinangHeritageOrnaments";

interface Waypoint {
  id: string;
  label: string;
  region: string;
  lat: number;
  lng: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

const AUTOPILOT_WAYPOINTS: Waypoint[] = [
  {
    id: "gts",
    label: "Guguak Tabek Sarojo",
    region: "Nagari",
    lat: -0.3138,
    lng: 100.3595,
    zoom: 15.2,
    pitch: 66,
    bearing: -25,
  },
  {
    id: "jembatan",
    label: "Jembatan Gantung",
    region: "Guguak Randah",
    lat: -0.3097,
    lng: 100.3638,
    zoom: 16.2,
    pitch: 68,
    bearing: 35,
  },
  {
    id: "koto-gadang",
    label: "Koto Gadang",
    region: "IV Koto",
    lat: -0.3189,
    lng: 100.3502,
    zoom: 14.8,
    pitch: 62,
    bearing: -45,
  },
  {
    id: "sianok",
    label: "Ngarai Sianok",
    region: "Agam / Bukittinggi",
    lat: -0.3098,
    lng: 100.3665,
    zoom: 14.2,
    pitch: 72,
    bearing: -115,
  },
  {
    id: "sianok-anam",
    label: "Sianok Anam Suku",
    region: "IV Koto",
    lat: -0.3265,
    lng: 100.3358,
    zoom: 14.2,
    pitch: 64,
    bearing: -15,
  },
  {
    id: "sungai-landia",
    label: "Sungai Landia",
    region: "IV Koto",
    lat: -0.3315,
    lng: 100.2895,
    zoom: 13.8,
    pitch: 68,
    bearing: 60,
  },
  {
    id: "balingka",
    label: "Balingka",
    region: "IV Koto",
    lat: -0.3498,
    lng: 100.3396,
    zoom: 13.8,
    pitch: 65,
    bearing: 20,
  },
  {
    id: "singgalang",
    label: "Gunung Singgalang",
    region: "Kab. Agam",
    lat: -0.39,
    lng: 100.331,
    zoom: 12.6,
    pitch: 74,
    bearing: -15,
  },
  {
    id: "maninjau",
    label: "Kelok 44 & Maninjau",
    region: "Kab. Agam",
    lat: -0.308,
    lng: 100.201,
    zoom: 11.7,
    pitch: 68,
    bearing: -60,
  },
];

// Local 3D extruded landmark footprints inside Nagari Guguak Tabek Sarojo
function buildNagariLandmarkBuildingsGeoJson(): GeoJSON.FeatureCollection {
  const landmarks: Array<{
    name: string;
    lat: number;
    lng: number;
    halfW: number;
    halfH: number;
    height: number;
    color: string;
  }> = [
    { name: "Kantor Wali Nagari", lat: -0.3137, lng: 100.3594, halfW: 0.00018, halfH: 0.00014, height: 14, color: "#064E3B" },
    { name: "UPTD Puskesmas IV Koto", lat: -0.3143, lng: 100.3586, halfW: 0.00022, halfH: 0.00015, height: 16, color: "#7F1D1D" },
    { name: "Pasar Rakyat Pakan Sinayan", lat: -0.3139, lng: 100.3599, halfW: 0.00026, halfH: 0.00018, height: 11, color: "#B45309" },
    { name: "Masjid Jami' Guguak Tinggi", lat: -0.3166, lng: 100.3558, halfW: 0.00016, halfH: 0.00016, height: 22, color: "#04382A" },
    { name: "SDN 13 Guguk Randah", lat: -0.3114, lng: 100.3621, halfW: 0.00022, halfH: 0.00012, height: 10, color: "#78350F" },
    { name: "SDN 08 Pakan Sinayan", lat: -0.3134, lng: 100.3602, halfW: 0.0002, halfH: 0.00012, height: 10, color: "#78350F" },
    { name: "MA Swasta Terpadu Guguak Randah", lat: -0.3106, lng: 100.3618, halfW: 0.00024, halfH: 0.00014, height: 13, color: "#065F46" },
  ];

  return {
    type: "FeatureCollection",
    features: landmarks.map((l) => ({
      type: "Feature",
      properties: { name: l.name, height: l.height, color: l.color },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [l.lng - l.halfW, l.lat - l.halfH],
            [l.lng + l.halfW, l.lat - l.halfH],
            [l.lng + l.halfW, l.lat + l.halfH],
            [l.lng - l.halfW, l.lat + l.halfH],
            [l.lng - l.halfW, l.lat - l.halfH],
          ],
        ],
      },
    })),
  };
}

interface DroneExplorer3DProps {
  initialDronePoints: DroneMapPointItem[];
  umkmList: UmkmProductItem[];
  wisataList: TourismSpotItem[];
  evacuations: EvacuationPointItem[];
  agroZones: AgroZoneItem[];
}

export default function DroneExplorer3D({
  initialDronePoints,
  umkmList,
  wisataList,
  evacuations,
  agroZones,
}: DroneExplorer3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const [dronePoints, setDronePoints] = useState<DroneMapPointItem[]>(initialDronePoints);
  const [baseStyle, setBaseStyle] = useState<"satellite" | "topo">("satellite");
  const [activeWaypoint, setActiveWaypoint] = useState<string>("gts");
  const [layers, setLayers] = useState({
    drone: true,
    wisata: true,
    umkm: true,
    evakuasi: true,
    agro: true,
  });

  // Live Telemetry
  const [telemetry, setTelemetry] = useState({
    lat: -0.3138,
    lng: 100.3595,
    groundElev: 930,
    altitude: 380,
    bearing: -25,
    pitch: 66,
    zoom: 15.2,
  });

  // In-flight pin marking modal
  const [markOpen, setMarkOpen] = useState(false);
  const [markTitle, setMarkTitle] = useState("");
  const [markCategory, setMarkCategory] = useState<DroneCategory>("AGROWISATA");
  const [markJorong, setMarkJorong] = useState<string>(JORONG_LIST[1]);
  const [markDesc, setMarkDesc] = useState("");
  const [markReporter, setMarkReporter] = useState("");
  const [markWhatsapp, setMarkWhatsapp] = useState("");
  const [markSaving, setMarkSaving] = useState(false);
  const [markNotice, setMarkNotice] = useState<string | null>(null);

  // Flight controller state (refs so RAF stays butter-smooth without re-renders)
  const keysRef = useRef<Set<string>>(new Set());
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyActionRef = useRef<{ climb: number; yaw: number }>({ climb: 0, yaw: 0 });
  const velocityRef = useRef({ vx: 0, vy: 0, vz: 0, vyaw: 0 });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const updateTelemetry = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    const z = map.getZoom();
    let ground = 930;
    try {
      const q = map.queryTerrainElevation(c);
      if (typeof q === "number" && Number.isFinite(q) && q > 10) {
        // Divide by terrain exaggeration (1.35) to display real topographic elevation (mdpl)
        ground = Math.round(q / 1.35);
      }
    } catch {}
    // Approximate camera height above ground from zoom level
    const approxAlt = Math.max(25, Math.round(Math.pow(2, 19.5 - z) * 18));
    setTelemetry({
      lat: Number(c.lat.toFixed(6)),
      lng: Number(c.lng.toFixed(6)),
      groundElev: ground,
      altitude: approxAlt,
      bearing: Math.round(((map.getBearing() % 360) + 360) % 360),
      pitch: Math.round(map.getPitch()),
      zoom: Number(z.toFixed(1)),
    });
  }, []);

  // Initialize MapLibre GL JS 3D Scene
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Load self-hosted worker so Next.js 15 webpack chunking never breaks MapLibre 3D DEM
    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          satellite: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            attribution: "Citra Satelit Esri World Imagery · Terrarium DEM · MapLibre GL",
            maxzoom: 19,
          },
          satelliteLabels: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            maxzoom: 19,
          },
          osmTopo: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "&copy; OpenStreetMap contributors",
            maxzoom: 19,
          },
          terrainSource: {
            type: "raster-dem",
            tiles: [
              "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
            ],
            encoding: "terrarium",
            tileSize: 256,
            maxzoom: 15,
          },
          nagariLandmarks: {
            type: "geojson",
            data: buildNagariLandmarkBuildingsGeoJson(),
          },
        },
        layers: [
          {
            id: "osm-topo-layer",
            type: "raster",
            source: "osmTopo",
            layout: { visibility: "none" },
          },
          {
            id: "satellite-layer",
            type: "raster",
            source: "satellite",
            layout: { visibility: "visible" },
          },
          {
            id: "satellite-labels-layer",
            type: "raster",
            source: "satelliteLabels",
            layout: { visibility: "visible" },
            paint: { "raster-opacity": 0.9 },
          },
          {
            id: "nagari-landmarks-3d",
            type: "fill-extrusion",
            source: "nagariLandmarks",
            paint: {
              "fill-extrusion-color": ["get", "color"],
              "fill-extrusion-height": ["get", "height"],
              "fill-extrusion-base": 0,
              "fill-extrusion-opacity": 0.85,
            },
          },
        ],
        terrain: { source: "terrainSource", exaggeration: 1.35 },
      },
      center: [100.3595, -0.3138],
      zoom: 15.2,
      pitch: 66,
      bearing: -25,
      minZoom: 7,
      maxZoom: 19,
      maxPitch: 82,
      // Unrestricted open-world: intentionally NO maxBounds!
    });

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true }),
      "top-right"
    );

    map.on("load", () => {
      // Optionally layer OpenFreeMap 3D extruded buildings (graceful fallback if unreachable)
      try {
        map.addSource("openfreemap-buildings", {
          type: "vector",
          url: "https://tiles.openfreemap.org/planet",
        });
        map.addLayer({
          id: "3d-buildings-global",
          source: "openfreemap-buildings",
          "source-layer": "building",
          type: "fill-extrusion",
          minzoom: 13.5,
          paint: {
            "fill-extrusion-color": "#E7DFD1",
            "fill-extrusion-height": [
              "coalesce",
              ["get", "render_height"],
              ["get", "height"],
              6,
            ],
            "fill-extrusion-base": [
              "coalesce",
              ["get", "render_min_height"],
              0,
            ],
            "fill-extrusion-opacity": 0.68,
          },
        });
      } catch {
        // Local landmark 3D extrusions remain guaranteed even offline
      }

      // Render Agro Zone polygons on 3D terrain
      const agroFeatures: GeoJSON.Feature[] = agroZones
        .map((az) => {
          try {
            const coords = JSON.parse(az.polygonCoords) as Array<[number, number]>;
            if (!Array.isArray(coords) || coords.length < 3) return null;
            const ring = coords.map(([lat, lng]) => [lng, lat]);
            ring.push(ring[0]);
            return {
              type: "Feature" as const,
              properties: { name: az.name, commodity: az.commodity, slug: az.slug },
              geometry: { type: "Polygon" as const, coordinates: [ring] },
            };
          } catch {
            return null;
          }
        })
        .filter((f): f is NonNullable<typeof f> => f !== null);

      map.addSource("agro-zones-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: agroFeatures },
      });
      map.addLayer({
        id: "agro-zones-fill",
        type: "fill",
        source: "agro-zones-src",
        paint: {
          "fill-color": "#10B981",
          "fill-opacity": 0.28,
        },
      });
      map.addLayer({
        id: "agro-zones-outline",
        type: "line",
        source: "agro-zones-src",
        paint: {
          "line-color": "#FEF3C7",
          "line-width": 2.2,
          "line-dasharray": [2, 2],
        },
      });

      map.on("click", "agro-zones-fill", (e: maplibregl.MapLayerMouseEvent) => {
        const props = e.features?.[0]?.properties;
        if (!props) return;
        new maplibregl.Popup({ offset: 16 })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div style="padding:12px;">
              <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#064E3B;">Zona Potensi Agro</div>
              <div style="font-family:Georgia,serif;font-weight:700;font-size:14px;margin-top:2px;">${props.name}</div>
              <div style="font-size:11px;color:#57534E;margin-top:3px;">${props.commodity}</div>
              <a href="/tani-lestari?zona=${props.slug}" style="display:block;text-align:center;margin-top:9px;background:#064E3B;color:#fff;font-size:11px;font-weight:600;padding:6px 10px;border-radius:6px;text-decoration:none;">
                Buka Lab Simulasi Agro
              </a>
            </div>
          `)
          .addTo(map);
      });

      updateTelemetry();
    });

    map.on("move", updateTelemetry);
    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [agroZones, updateTelemetry]);

  // Toggle base map style
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer("satellite-layer")) {
      map.setLayoutProperty(
        "satellite-layer",
        "visibility",
        baseStyle === "satellite" ? "visible" : "none"
      );
      map.setLayoutProperty(
        "satellite-labels-layer",
        "visibility",
        baseStyle === "satellite" ? "visible" : "none"
      );
      map.setLayoutProperty(
        "osm-topo-layer",
        "visibility",
        baseStyle === "topo" ? "visible" : "none"
      );
    }
  }, [baseStyle]);

  // Toggle Agro polygon layer visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer("agro-zones-fill")) {
      map.setLayoutProperty(
        "agro-zones-fill",
        "visibility",
        layers.agro ? "visible" : "none"
      );
      map.setLayoutProperty(
        "agro-zones-outline",
        "visibility",
        layers.agro ? "visible" : "none"
      );
    }
  }, [layers.agro]);

  // Sync Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const addMarker = (
      lng: number,
      lat: number,
      color: string,
      badge: string,
      title: string,
      desc: string,
      href?: string,
      size = 18
    ) => {
      const el = document.createElement("div");
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderRadius = "9999px";
      el.style.background = color;
      el.style.border = "2.5px solid #FAF9F6";
      el.style.boxShadow = "0 4px 10px rgba(0,0,0,0.45)";
      el.style.cursor = "pointer";

      const popup = new maplibregl.Popup({ offset: 14 }).setHTML(`
        <div style="padding:12px;max-width:240px;">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${color};">${badge}</div>
          <div style="font-family:Georgia,serif;font-weight:700;font-size:13px;margin-top:2px;line-height:1.3;">${title}</div>
          <div style="font-size:11px;color:#57534E;margin-top:4px;line-height:1.4;">${desc.slice(0, 140)}</div>
          ${
            href
              ? `<a href="${href}" style="display:inline-block;margin-top:8px;background:${color};color:#fff;font-size:11px;font-weight:600;padding:5px 10px;border-radius:6px;text-decoration:none;">Buka Detail</a>`
              : ""
          }
        </div>
      `);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([lng, lat])
        .setPopup(popup)
        .addTo(map);
      markersRef.current.push(marker);
    };

    if (layers.drone) {
      dronePoints.forEach((pt) => {
        const meta = DRONE_CATEGORY_META[pt.category];
        addMarker(
          pt.lng,
          pt.lat,
          meta.color,
          `Titik Drone · ${meta.shortLabel} (${Math.round(pt.elevation)} mdpl)`,
          pt.title,
          pt.description,
          pt.category === "ZONA_AGRO" ? "/tani-lestari" : "/peta",
          20
        );
      });
    }

    if (layers.wisata) {
      wisataList.forEach((w) =>
        addMarker(
          w.lng,
          w.lat,
          "#064E3B",
          `Wisata · ${w.jorong}`,
          w.name,
          w.description,
          `/wisata/${w.slug}`,
          16
        )
      );
    }

    if (layers.umkm) {
      umkmList.forEach((u) =>
        addMarker(
          u.lng,
          u.lat,
          "#B45309",
          `UMKM · ${u.jorong}`,
          u.name,
          u.artisanName,
          `/umkm/${u.slug}`,
          15
        )
      );
    }

    if (layers.evakuasi) {
      evacuations.forEach((e) =>
        addMarker(
          e.lng,
          e.lat,
          "#7F1D1D",
          `Titik Evakuasi · ${e.elevation}`,
          e.name,
          `Kapasitas ±${e.capacity} jiwa · ${e.accessRoute}`,
          "/siaga-bencana",
          17
        )
      );
    }
  }, [dronePoints, wisataList, umkmList, evacuations, layers]);

  // Smooth Inertia Flight Engine (Keyboard + Virtual Joystick)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      if (
        ["w", "a", "s", "d", "q", "e", "shift", " ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(
          k
        )
      ) {
        if (k === " " || k.startsWith("arrow")) e.preventDefault();
        keysRef.current.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    let rafId = 0;
    const loop = () => {
      const map = mapRef.current;
      const keys = keysRef.current;
      const joy = joyVecRef.current;
      const act = joyActionRef.current;
      const vel = velocityRef.current;

      if (map) {
        let targetFwd = -joy.y;
        let targetRight = joy.x;
        let targetZoom = act.climb * 0.035;
        let targetYaw = act.yaw * 1.6;
        let targetPitch = 0;

        if (keys.has("w")) targetFwd += 1;
        if (keys.has("s")) targetFwd -= 1;
        if (keys.has("d")) targetRight += 1;
        if (keys.has("a")) targetRight -= 1;
        if (keys.has("e") || keys.has(" ")) targetZoom -= 0.03; // Naik ketinggian (zoom out)
        if (keys.has("q") || keys.has("shift")) targetZoom += 0.03; // Turun mendekat (zoom in)
        if (keys.has("arrowleft")) targetYaw -= 1.4;
        if (keys.has("arrowright")) targetYaw += 1.4;
        if (keys.has("arrowup")) targetPitch += 0.9;
        if (keys.has("arrowdown")) targetPitch -= 0.9;

        // Smooth damping inertia
        vel.vx = vel.vx * 0.84 + targetRight * 1.9;
        vel.vy = vel.vy * 0.84 + targetFwd * 1.9;
        vel.vz = vel.vz * 0.84 + targetZoom * 0.25;
        vel.vyaw = vel.vyaw * 0.84 + targetYaw * 0.28;

        const moving =
          Math.abs(vel.vx) > 0.04 ||
          Math.abs(vel.vy) > 0.04 ||
          Math.abs(vel.vz) > 0.001 ||
          Math.abs(vel.vyaw) > 0.04 ||
          targetPitch !== 0;

        if (moving) {
          map.panBy([vel.vx, -vel.vy], { animate: false });
          if (Math.abs(vel.vz) > 0.001) {
            map.setZoom(Math.min(19, Math.max(7, map.getZoom() + vel.vz)));
          }
          if (Math.abs(vel.vyaw) > 0.04) {
            map.setBearing(map.getBearing() + vel.vyaw);
          }
          if (targetPitch !== 0) {
            map.setPitch(Math.min(82, Math.max(0, map.getPitch() + targetPitch)));
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  function flyToWaypoint(wp: Waypoint) {
    setActiveWaypoint(wp.id);
    mapRef.current?.flyTo({
      center: [wp.lng, wp.lat],
      zoom: wp.zoom,
      pitch: wp.pitch,
      bearing: wp.bearing,
      speed: 1.05,
      curve: 1.45,
      essential: true,
    });
  }

  // Virtual Joystick Handlers
  function handleJoyPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      active: true,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    handleJoyPointerMove(e);
  }

  function handleJoyPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!joyOriginRef.current.active) return;
    const maxR = 38;
    const dx = e.clientX - joyOriginRef.current.x;
    const dy = e.clientY - joyOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * clampedDist;
    const ny = Math.sin(angle) * clampedDist;
    setJoyKnob({ x: nx, y: ny });
    joyVecRef.current = { x: nx / maxR, y: ny / maxR };
  }

  function handleJoyPointerUp() {
    joyOriginRef.current.active = false;
    setJoyKnob({ x: 0, y: 0 });
    joyVecRef.current = { x: 0, y: 0 };
  }

  async function handleSaveAerialPoint(e: React.FormEvent) {
    e.preventDefault();
    if (!markTitle.trim() || !markDesc.trim()) return;
    setMarkSaving(true);
    setMarkNotice(null);
    try {
      const res = await fetch("/api/drone-points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: markTitle,
          category: markCategory,
          jorong: markJorong,
          description: markDesc,
          elevation: telemetry.groundElev,
          lat: telemetry.lat,
          lng: telemetry.lng,
          reporterName: markReporter || "Penjelajah Drone 3D",
          whatsapp: markWhatsapp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan titik.");
      setDronePoints((prev) => [data.point, ...prev]);
      setMarkNotice("Titik berhasil ditandai dari udara dan tersimpan ke peta nagari!");
      setMarkTitle("");
      setMarkDesc("");
      setTimeout(() => {
        setMarkOpen(false);
        setMarkNotice(null);
      }, 1500);
    } catch (err) {
      setMarkNotice(err instanceof Error ? err.message : "Gagal menyimpan titik.");
    } finally {
      setMarkSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Autopilot Waypoint Bar */}
      <div className="bg-white border border-stone-200 rounded-2xl p-3 sm:p-4 shadow-sm flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tanahLiek">
            <PlaneTakeoff className="w-4 h-4 text-songket" />
            Destinasi Terbang Otomatis (Kecamatan IV Koto &amp; Kabupaten Agam)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBaseStyle(baseStyle === "satellite" ? "topo" : "satellite")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-paper hover:bg-stone-100 text-xs font-semibold text-paper-ink"
            >
              <Globe2 className="w-3.5 h-3.5 text-emeraldNagari" />
              {baseStyle === "satellite" ? "Ganti ke Peta Topografi" : "Ganti ke Satelit HD"}
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {AUTOPILOT_WAYPOINTS.map((wp) => {
            const active = activeWaypoint === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => flyToWaypoint(wp)}
                className={`shrink-0 px-3 py-2 rounded-xl border text-left transition-all ${
                  active
                    ? "bg-emeraldNagari text-white border-emeraldNagari shadow-sm"
                    : "bg-paper border-stone-200 text-paper-ink hover:border-songket"
                }`}
              >
                <div className={`text-[10px] uppercase tracking-wider font-semibold ${active ? "text-amber-300" : "text-songket"}`}>
                  {wp.region}
                </div>
                <div className="text-xs font-bold whitespace-nowrap">{wp.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3D Viewport Framed with Minangkabau Corner Ornaments */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-songket/50 shadow-xl bg-[#171513]">
        <MinangCornerFrame color="#D97706" size={34} />

        <div
          ref={containerRef}
          className="w-full h-[540px] sm:h-[640px]"
        />

        {/* Center Crosshair Reticle for In-Flight Mapping */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-amber-300/60" />
            <div className="w-3 h-0.5 bg-amber-300/90 absolute" />
            <div className="h-3 w-0.5 bg-amber-300/90 absolute" />
            <div className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow" />
          </div>
        </div>

        {/* Top-Left Telemetry HUD */}
        <div className="absolute top-4 left-4 z-20 bg-[#171513]/82 backdrop-blur-md text-stone-100 border border-amber-300/35 rounded-xl px-3.5 py-2.5 text-[11px] space-y-1 shadow-lg max-w-[260px]">
          <div className="flex items-center gap-1.5 text-amber-300 font-bold uppercase tracking-wider text-[10px]">
            <Mountain className="w-3.5 h-3.5" />
            Telemetri Penerbangan Bebas
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono text-[11px]">
            <span className="text-stone-400">Elevasi Tanah</span>
            <span className="text-right font-bold text-emerald-300">{telemetry.groundElev} mdpl</span>
            <span className="text-stone-400">Tinggi Kamera</span>
            <span className="text-right font-bold text-amber-200">±{telemetry.altitude} m</span>
            <span className="text-stone-400">Kompas / Pitch</span>
            <span className="text-right">{telemetry.bearing}° / {telemetry.pitch}°</span>
          </div>
          <div className="pt-1 border-t border-white/15 font-mono text-[10px] text-stone-300">
            GPS: {telemetry.lat.toFixed(5)}, {telemetry.lng.toFixed(5)}
          </div>
        </div>

        {/* Top-Center Prominent Mark From Air CTA */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 hidden sm:block">
          <button
            type="button"
            onClick={() => setMarkOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-songket-gold hover:bg-tanahLiek text-white text-xs font-bold shadow-xl border border-amber-200/60 transition-colors"
          >
            <Crosshair className="w-4 h-4" />
            Tandai Titik dari Udara
          </button>
        </div>

        {/* Layer Switcher Pill (bottom-center on desktop) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 hidden md:flex items-center gap-1.5 bg-[#171513]/82 backdrop-blur-md border border-amber-300/30 rounded-full px-3 py-1.5 text-[11px] text-white shadow-lg">
          <Layers className="w-3.5 h-3.5 text-amber-300 mr-1" />
          {(
            [
              ["drone", "Titik Drone"],
              ["wisata", "Wisata"],
              ["umkm", "UMKM"],
              ["agro", "Zona Agro"],
              ["evakuasi", "Evakuasi"],
            ] as Array<[keyof typeof layers, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
              className={`px-2.5 py-1 rounded-full font-semibold transition-colors ${
                layers[key]
                  ? "bg-emeraldNagari text-amber-200"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Virtual Transparent Joystick (Left Bottom) */}
        <div className="absolute bottom-5 left-5 z-20 flex flex-col items-center gap-1.5 select-none">
          <div
            onPointerDown={handleJoyPointerDown}
            onPointerMove={handleJoyPointerMove}
            onPointerUp={handleJoyPointerUp}
            onPointerCancel={handleJoyPointerUp}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#171513]/45 backdrop-blur-sm border-2 border-amber-300/50 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing shadow-lg"
            aria-label="Kendali arah terbang drone"
          >
            <div
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-amber-400/80 border-2 border-white shadow-md transition-transform duration-75"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>
          <span className="text-[10px] font-semibold text-amber-100 bg-[#171513]/70 px-2 py-0.5 rounded-full">
            Geser / WASD
          </span>
        </div>

        {/* Right Bottom Altitude & Rotation Controls */}
        <div className="absolute bottom-5 right-5 z-20 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setMarkOpen(true)}
            className="sm:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-songket-gold text-white text-xs font-bold shadow-lg border border-amber-200/50"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Tandai Titik
          </button>

          <div className="grid grid-cols-2 gap-1.5 bg-[#171513]/70 backdrop-blur-md p-2 rounded-xl border border-amber-300/30 text-white shadow-lg">
            <button
              type="button"
              onPointerDown={() => (joyActionRef.current.climb = -1)}
              onPointerUp={() => (joyActionRef.current.climb = 0)}
              onPointerLeave={() => (joyActionRef.current.climb = 0)}
              className="p-2 rounded-lg bg-white/10 hover:bg-emeraldNagari flex items-center justify-center"
              title="Naik Ketinggian (E / Spasi)"
              aria-label="Naik ketinggian"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => (joyActionRef.current.climb = 1)}
              onPointerUp={() => (joyActionRef.current.climb = 0)}
              onPointerLeave={() => (joyActionRef.current.climb = 0)}
              className="p-2 rounded-lg bg-white/10 hover:bg-emeraldNagari flex items-center justify-center"
              title="Turun Mendekat (Q / Shift)"
              aria-label="Turun mendekat"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => (joyActionRef.current.yaw = -1)}
              onPointerUp={() => (joyActionRef.current.yaw = 0)}
              onPointerLeave={() => (joyActionRef.current.yaw = 0)}
              className="p-2 rounded-lg bg-white/10 hover:bg-songket flex items-center justify-center"
              title="Putar Kiri (Panah Kiri)"
              aria-label="Putar kiri"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => (joyActionRef.current.yaw = 1)}
              onPointerUp={() => (joyActionRef.current.yaw = 0)}
              onPointerLeave={() => (joyActionRef.current.yaw = 0)}
              className="p-2 rounded-lg bg-white/10 hover:bg-songket flex items-center justify-center"
              title="Putar Kanan (Panah Kanan)"
              aria-label="Putar kanan"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
          <span className="text-[10px] font-semibold text-amber-100 bg-[#171513]/70 px-2 py-0.5 rounded-full">
            Q/E Tinggi · Panah Putar
          </span>
        </div>
      </div>

      {/* Controls Legend & Recent Aerial Points */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-serif text-lg font-bold text-paper-ink flex items-center gap-2">
            <Compass className="w-5 h-5 text-emeraldNagari" />
            Panduan Kemudi Drone 3D
          </h2>
          <ul className="space-y-2 text-xs text-stone-700 leading-relaxed">
            <li>
              <strong>W, A, S, D:</strong> Terbang maju, mundur, geser kiri/kanan bebas ke seluruh
              Kecamatan IV Koto &amp; Kabupaten Agam.
            </li>
            <li>
              <strong>Q / Shift &amp; E / Spasi:</strong> Menurunkan atau menaikkan ketinggian
              kamera drone dari permukaan tanah.
            </li>
            <li>
              <strong>Seret Mouse / Panah:</strong> Memutar sudut pandang 360° dan kemiringan
              cakrawala untuk melihat lereng Gunung Singgalang hingga Kelok 44.
            </li>
            <li>
              <strong>Tandai Titik dari Udara:</strong> Bidik titik dengan tanda bidik tengah,
              lalu simpan koordinat GPS &amp; elevasi (`mdpl`) langsung ke peta nagari.
            </li>
          </ul>
        </div>

        <div className="lg:col-span-8 bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-paper-ink">
              Titik Pemetaan Udara Tercatat ({dronePoints.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
            {dronePoints.map((pt) => {
              const meta = DRONE_CATEGORY_META[pt.category];
              return (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => {
                    mapRef.current?.flyTo({
                      center: [pt.lng, pt.lat],
                      zoom: 16,
                      pitch: 66,
                      speed: 1.1,
                    });
                  }}
                  className="text-left p-3 rounded-xl bg-paper-warm border border-stone-200 hover:border-songket transition-colors flex items-start gap-2.5"
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 mt-1"
                    style={{ backgroundColor: meta.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: meta.color }}>
                      {meta.shortLabel} · {Math.round(pt.elevation)} mdpl
                    </div>
                    <div className="font-serif font-bold text-sm text-paper-ink line-clamp-1">
                      {pt.title}
                    </div>
                    <div className="text-[11px] text-paper-muted truncate">
                      {pt.jorong} · {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
                    </div>
                  </div>
                  <Navigation className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-1" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal: Tandai Titik dari Udara */}
      {markOpen && (
        <div className="fixed inset-0 z-50 bg-paper-ink/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-paper border border-stone-300 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="bg-emeraldNagari text-white px-5 py-4 flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-amber-300 font-semibold">
                  Pemetaan Langsung dari Udara
                </div>
                <h3 className="font-serif text-lg font-bold">
                  Tandai Titik Baru di Koordinat Ini
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMarkOpen(false)}
                className="p-1.5 rounded-lg hover:bg-emeraldNagari-dark"
                aria-label="Tutup jendela"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAerialPoint} className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-paper-warm border border-stone-200 flex items-center justify-between text-xs font-mono text-emeraldNagari">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-songket" />
                  {telemetry.lat.toFixed(6)}, {telemetry.lng.toFixed(6)}
                </span>
                <span className="font-bold">{telemetry.groundElev} mdpl</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    Kategori Titik *
                  </label>
                  <select
                    value={markCategory}
                    onChange={(e) => setMarkCategory(e.target.value as DroneCategory)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                  >
                    {(Object.keys(DRONE_CATEGORY_META) as DroneCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {DRONE_CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    Nama Titik / Lokasi *
                  </label>
                  <input
                    required
                    value={markTitle}
                    onChange={(e) => setMarkTitle(e.target.value)}
                    placeholder="Contoh: Titik Longsor Jalan Sawah / Kebun Kopi Baru"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-paper-ink mb-1">
                      Wilayah Jorong / Nagari
                    </label>
                    <select
                      value={markJorong}
                      onChange={(e) => setMarkJorong(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                    >
                      {JORONG_LIST.map((j) => (
                        <option key={j}>{j}</option>
                      ))}
                      <option>Nagari Lain (IV Koto / Agam)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-paper-ink mb-1">
                      Nama Pelapor
                    </label>
                    <input
                      value={markReporter}
                      onChange={(e) => setMarkReporter(e.target.value)}
                      placeholder="Nama warga / petugas"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    No. WhatsApp (Opsional)
                  </label>
                  <input
                    value={markWhatsapp}
                    onChange={(e) => setMarkWhatsapp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    Keterangan Kondisi / Potensi *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={markDesc}
                    onChange={(e) => setMarkDesc(e.target.value)}
                    placeholder="Jelaskan potensi agrowisata, UMKM, agro, atau tingkat kerawanan bencana di titik ini…"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-300 bg-white"
                  />
                </div>
              </div>

              {markNotice && (
                <div className="p-3 rounded-lg bg-emeraldNagari-soft border border-emerald-200 text-xs text-emeraldNagari font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {markNotice}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMarkOpen(false)}
                  className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-sm font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={markSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold disabled:opacity-60"
                >
                  {markSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Simpan Titik Peta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
