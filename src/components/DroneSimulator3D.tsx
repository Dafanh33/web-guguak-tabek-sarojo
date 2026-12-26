"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Atom,
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  Crosshair,
  Edit3,
  Eye,
  FastForward,
  FlaskConical,
  Gamepad2,
  Keyboard,
  Leaf,
  LogOut,
  Map as MapIcon,
  MapPin,
  Minus,
  Moon,
  Navigation,
  PlaneTakeoff,
  Plus,
  Radio,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
} from "lucide-react";
import type { DroneMapPointItem } from "@/lib/seed-data";
import type { DroneCategory } from "@/lib/pillars-seed-data";
import {
  CAMERA_MODES,
  DEFAULT_WEATHER_CONTEXT,
  DRONE_PRESETS,
  SENSITIVITY_MULTIPLIERS,
  SIM_QUICK_SPAWNS,
  computeScienceTelemetry,
  computeSolarState,
  createInitialDroneState,
  cycleCameraMode,
  getCurrentWibHours,
  getHeadingCardinal,
  loadOrCreatePilotIdentity,
  savePilotIdentity,
  stepDronePhysics,
  type CameraMode,
  type DronePresetId,
  type DroneState,
  type InputMode,
  type PilotIdentity,
  type QuickSpawnPoint,
  type SensitivityLevel,
  type StickInputs,
  type TimeSpeedMultiplier,
  type WeatherContext,
} from "@/lib/drone-sim-config";
import { DroneAudioEngine } from "@/lib/drone-audio";
import {
  MsfsDroneWorld,
  type ProjectedPilotLabel,
  type RemotePilotInput,
} from "@/lib/drone-world-scene";
import { DualTouchJoysticks } from "./DualTouchJoysticks";

interface DroneSimulator3DProps {
  initialDronePoints: DroneMapPointItem[];
  onPointSaved: (point: DroneMapPointItem) => void;
  onExit: () => void;
}

const CATEGORY_OPTIONS: Array<{ value: DroneCategory; label: string; color: string }> = [
  { value: "RAWAN_BENCANA", label: "Titik Rawan Bencana / Evakuasi", color: "#DC2626" },
  { value: "AGROWISATA", label: "Objek Agrowisata & Wisata", color: "#059669" },
  { value: "MITRA_UMKM", label: "Mitra UMKM & Perajin", color: "#D97706" },
  { value: "ZONA_AGRO", label: "Zona Potensi Agro & Lahan", color: "#15803D" },
];

type ScienceTab = "fisika" | "kimia" | "biologi" | "matematika";

const TIME_JUMPS: Array<{
  label: string;
  hour: number;
  icon: "morning" | "noon" | "sunset" | "night";
}> = [
  { label: "Pagi", hour: 6.75, icon: "morning" },
  { label: "Siang", hour: 12.25, icon: "noon" },
  { label: "Sore", hour: 17.65, icon: "sunset" },
  { label: "Malam", hour: 20.5, icon: "night" },
];

export default function DroneSimulator3D({
  initialDronePoints,
  onPointSaved,
  onExit,
}: DroneSimulator3DProps) {
  const worldContainerRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<MsfsDroneWorld | null>(null);

  // Live MapLibre GL Reference Mini-Map (Bottom-Left Corner)
  const [portalMounted, setPortalMounted] = useState(false);
  const radarContainerRef = useRef<HTMLDivElement>(null);
  const radarMapRef = useRef<maplibregl.Map | null>(null);
  const radarSelfMarkerRef = useRef<maplibregl.Marker | null>(null);
  const radarSelfArrowRef = useRef<HTMLDivElement | null>(null);
  const radarPointMarkersRef = useRef<maplibregl.Marker[]>([]);
  const radarRemoteMarkersRef = useRef<maplibregl.Marker[]>([]);
  const [radarZoom, setRadarZoom] = useState<number>(13.8);

  const audioRef = useRef<DroneAudioEngine | null>(null);

  // Core simulation UI states
  const [phase, setPhase] = useState<"pre-flight" | "flying" | "paused">("pre-flight");
  const [presetId, setPresetId] = useState<DronePresetId>("aerial");
  const [sensitivityLevel, setSensitivityLevel] = useState<SensitivityLevel>("normal");
  const [fineSensitivity, setFineSensitivity] = useState<number>(1.0);
  const [cameraMode, setCameraMode] = useState<CameraMode>("third-person");
  const [inputMode, setInputMode] = useState<InputMode>("keyboard");
  const [gamepadName, setGamepadName] = useState<string | null>(null);

  // Audio controls
  const [muted, setMuted] = useState(false);
  const [envAudioEnabled, setEnvAudioEnabled] = useState(true);

  // Time-of-day WIB & Time-Lapse (1x / 10x / 60x)
  const [timeSpeed, setTimeSpeed] = useState<TimeSpeedMultiplier>(1);
  const simHourRef = useRef<number>(getCurrentWibHours());
  const timeSpeedRef = useRef<TimeSpeedMultiplier>(1);
  const [solarHud, setSolarHud] = useState(() => computeSolarState(getCurrentWibHours()));

  // Pilot Identity & Multiplayer Fleet
  const [pilotIdentity, setPilotIdentity] = useState<PilotIdentity>(() =>
    loadOrCreatePilotIdentity()
  );
  const pilotIdentityRef = useRef<PilotIdentity>(pilotIdentity);
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [editPilotName, setEditPilotName] = useState(pilotIdentity.pilotName);
  const [editRegNo, setEditRegNo] = useState(pilotIdentity.registrationNo);
  const [remotePilots, setRemotePilots] = useState<RemotePilotInput[]>([]);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedPilotLabel[]>([]);
  const [fleetDrawerOpen, setFleetDrawerOpen] = useState(false);

  // HUD Drawers & Panels
  const [spawnMenuOpen, setSpawnMenuOpen] = useState(false);
  const [scienceOpen, setScienceOpen] = useState(true);
  const [scienceTab, setScienceTab] = useState<ScienceTab>("fisika");
  const [radarOpen, setRadarOpen] = useState(true);
  const [selectedSpawnId, setSelectedSpawnId] = useState<string>(SIM_QUICK_SPAWNS[0].id);
  const [dronePoints, setDronePoints] = useState<DroneMapPointItem[]>(initialDronePoints);
  const [weather, setWeather] = useState<WeatherContext>(DEFAULT_WEATHER_CONTEXT);

  // Mark-from-Air Modal (Prisma DroneMapPoint)
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [savingPoint, setSavingPoint] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pinForm, setPinForm] = useState({
    title: "",
    category: "AGROWISATA" as DroneCategory,
    jorong: "Jorong Guguak Randah",
    description: "",
    reporterName: pilotIdentity.pilotName,
    whatsapp: "",
  });

  // Refs synced inside 60 FPS loop
  const initialSpawn = SIM_QUICK_SPAWNS[0];
  const homeSpawnRef = useRef<QuickSpawnPoint>(initialSpawn);
  const droneStateRef = useRef<DroneState>(createInitialDroneState(initialSpawn));
  const [hud, setHud] = useState<DroneState>(() => createInitialDroneState(initialSpawn));

  const keysRef = useRef<Set<string>>(new Set());
  const leftStickRef = useRef({ x: 0, y: 0 });
  const rightStickRef = useRef({ x: 0, y: 0 });
  const gimbalTouchRef = useRef(0);
  const prevGamepadCamBtnRef = useRef(false);

  const phaseRef = useRef(phase);
  const presetIdRef = useRef(presetId);
  const fineSensitivityRef = useRef(fineSensitivity);
  const cameraModeRef = useRef(cameraMode);
  const markModalOpenRef = useRef(markModalOpen);
  const editingIdentityRef = useRef(editingIdentity);
  const lastRadarSyncRef = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    presetIdRef.current = presetId;
    worldRef.current?.setPreset(presetId);
  }, [presetId]);
  useEffect(() => {
    fineSensitivityRef.current = fineSensitivity;
  }, [fineSensitivity]);
  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);
  useEffect(() => {
    markModalOpenRef.current = markModalOpen;
  }, [markModalOpen]);
  useEffect(() => {
    editingIdentityRef.current = editingIdentity;
  }, [editingIdentity]);
  useEffect(() => {
    timeSpeedRef.current = timeSpeed;
  }, [timeSpeed]);
  useEffect(() => {
    pilotIdentityRef.current = pilotIdentity;
  }, [pilotIdentity]);

  // Fetch live Open-Meteo weather & AQI for Guguak Tabek Sarojo (Chemistry & Physics cockpit)
  useEffect(() => {
    let active = true;
    fetch("/api/weather?lat=-0.3138&lng=100.3595")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setWeather({
          temperature: Number(data.temperature ?? 23),
          humidity: Number(data.humidity ?? 78),
          windSpeed: Number(data.windSpeed ?? 7),
          aqi: Number(data.aqi ?? 22),
          pm25: Number(data.pm25 ?? 6.2),
          aqiLabel: String(data.aqiLabel ?? "Sangat Baik"),
          condition: String(data.condition ?? "Sejuk Berawan"),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Mount fullscreen portal + auto-detect Touch / Mobile viewport + Audio Engine
  useEffect(() => {
    setPortalMounted(true);
    const isTouch =
      typeof window !== "undefined" &&
      ("ontouchstart" in window || navigator.maxTouchPoints > 0) &&
      window.innerWidth < 1080;
    if (isTouch) {
      setInputMode("touch");
      setScienceOpen(false);
    }

    audioRef.current = new DroneAudioEngine();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  // Initialize Fullscreen 1:1 MSFS Three.js Open-World Engine
  useEffect(() => {
    if (!portalMounted) return;
    const mount = worldContainerRef.current;
    if (!mount || worldRef.current) return;

    const world = new MsfsDroneWorld(mount, presetIdRef.current, droneStateRef.current);
    world.setMappedBeacons(dronePoints);
    worldRef.current = world;

    const onResize = () => world.resize();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      world.dispose();
      worldRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portalMounted]);

  // Update 3D Sky Beacons whenever dronePoints changes
  useEffect(() => {
    worldRef.current?.setMappedBeacons(dronePoints);
  }, [dronePoints]);

  // Initialize Live Reference Mini-Map (MapLibre GL Satellite + Roads + Place Labels in Bottom-Left Corner!)
  useEffect(() => {
    if (!portalMounted || phase !== "flying" || !radarOpen) return;
    const container = radarContainerRef.current;
    if (!container || radarMapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.js");

    const cur = droneStateRef.current;
    const map = new maplibregl.Map({
      container,
      interactive: false,
      attributionControl: false,
      style: {
        version: 8,
        sources: {
          satellite: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            maxzoom: 18,
          },
          roads: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            maxzoom: 18,
          },
          places: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            maxzoom: 18,
          },
        },
        layers: [
          { id: "radar-sat", type: "raster", source: "satellite" },
          { id: "radar-roads", type: "raster", source: "roads", paint: { "raster-opacity": 0.78 } },
          { id: "radar-places", type: "raster", source: "places", paint: { "raster-opacity": 0.95 } },
        ],
      },
      center: [cur.lng, cur.lat],
      zoom: radarZoom,
      pitch: 0,
      bearing: 0,
    });

    // Crisp Golden Directional Drone Arrow (rotates live with yawDeg!)
    const selfWrap = document.createElement("div");
    selfWrap.style.width = "26px";
    selfWrap.style.height = "26px";
    selfWrap.style.display = "flex";
    selfWrap.style.alignItems = "center";
    selfWrap.style.justifyContent = "center";

    const arrow = document.createElement("div");
    arrow.style.width = "24px";
    arrow.style.height = "24px";
    arrow.style.transform = `rotate(${cur.yawDeg}deg)`;
    arrow.style.filter = "drop-shadow(0 0 6px rgba(245,158,11,0.95))";
    arrow.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L20 20L12 15.5L4 20L12 2Z" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
    selfWrap.appendChild(arrow);
    radarSelfArrowRef.current = arrow;

    radarSelfMarkerRef.current = new maplibregl.Marker({ element: selfWrap })
      .setLngLat([cur.lng, cur.lat])
      .addTo(map);

    map.on("load", () => {
      map.resize();
      // Add mapped nagari pins once map is ready
      dronePoints.forEach((pt) => {
        const cat = CATEGORY_OPTIONS.find((c) => c.value === pt.category);
        const el = document.createElement("div");
        el.style.width = "9px";
        el.style.height = "9px";
        el.style.borderRadius = "9999px";
        el.style.background = cat?.color || "#D97706";
        el.style.border = "1.5px solid #FFFFFF";
        el.title = pt.title;
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([pt.lng, pt.lat])
          .addTo(map);
        radarPointMarkersRef.current.push(marker);
      });
    });

    radarMapRef.current = map;

    return () => {
      radarPointMarkersRef.current.forEach((m) => m.remove());
      radarPointMarkersRef.current = [];
      radarRemoteMarkersRef.current.forEach((m) => m.remove());
      radarRemoteMarkersRef.current = [];
      radarSelfMarkerRef.current?.remove();
      radarSelfMarkerRef.current = null;
      radarSelfArrowRef.current = null;
      map.remove();
      radarMapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portalMounted, phase, radarOpen]);

  // Apply zoom changes smoothly to bottom-left reference mini-map
  useEffect(() => {
    if (radarMapRef.current) {
      radarMapRef.current.setZoom(radarZoom);
    }
  }, [radarZoom]);

  // Render mapped points on Reference Mini-Map
  useEffect(() => {
    const map = radarMapRef.current;
    if (!map) return;
    radarPointMarkersRef.current.forEach((m) => m.remove());
    radarPointMarkersRef.current = [];

    dronePoints.forEach((pt) => {
      const cat = CATEGORY_OPTIONS.find((c) => c.value === pt.category);
      const el = document.createElement("div");
      el.style.width = "9px";
      el.style.height = "9px";
      el.style.borderRadius = "9999px";
      el.style.background = cat?.color || "#D97706";
      el.style.border = "1.5px solid #FFFFFF";
      el.title = pt.title;
      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([pt.lng, pt.lat])
        .addTo(map);
      radarPointMarkersRef.current.push(marker);
    });
  }, [dronePoints, radarOpen, phase]);

  // Render remote multiplayer pilots on Tactical Radar Mini-Map
  useEffect(() => {
    const map = radarMapRef.current;
    if (!map) return;
    radarRemoteMarkersRef.current.forEach((m) => m.remove());
    radarRemoteMarkersRef.current = [];

    remotePilots.forEach((p) => {
      const el = document.createElement("div");
      el.style.width = "10px";
      el.style.height = "10px";
      el.style.borderRadius = "9999px";
      el.style.background = "#10B981";
      el.style.border = "2px solid #FFFFFF";
      el.style.boxShadow = "0 0 8px rgba(16,185,129,0.9)";
      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([p.lng, p.lat])
        .addTo(map);
      radarRemoteMarkersRef.current.push(marker);
    });
  }, [remotePilots, radarOpen, phase]);

  // Multiplayer Sky Sync (800ms lightweight heartbeat to /api/drone-sessions -> Neon PostgreSQL!)
  useEffect(() => {
    if (phase === "pre-flight") return;
    let alive = true;
    let inFlight = false;

    const syncSession = async () => {
      if (!alive || inFlight) return;
      inFlight = true;
      try {
        const st = droneStateRef.current;
        const idObj = pilotIdentityRef.current;
        const solar = computeSolarState(simHourRef.current);
        const res = await fetch("/api/drone-sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: idObj.sessionId,
            pilotName: idObj.pilotName,
            registrationNo: idObj.registrationNo,
            presetId: presetIdRef.current,
            lat: st.lat,
            lng: st.lng,
            altMsl: st.altMsl,
            yawDeg: st.yawDeg,
            pitchDeg: st.pitchDeg,
            rollDeg: st.rollDeg,
            speedKmh: st.speedKmh,
            throttlePower: st.throttlePower,
            lightsOn: solar.nightFactor > 0.25,
          }),
        });
        if (res.ok && alive) {
          const data = await res.json();
          const sessions: RemotePilotInput[] = Array.isArray(data.sessions)
            ? data.sessions
            : [];
          setRemotePilots(sessions);
          worldRef.current?.syncRemotePilots(sessions);
        }
      } catch {
        // Silent retry on next 800ms tick
      } finally {
        inFlight = false;
      }
    };

    syncSession();
    const timer = window.setInterval(syncSession, 800);

    const cleanupSession = () => {
      const sid = pilotIdentityRef.current.sessionId;
      fetch(`/api/drone-sessions?id=${encodeURIComponent(sid)}`, {
        method: "DELETE",
        keepalive: true,
      }).catch(() => {});
    };
    window.addEventListener("beforeunload", cleanupSession);

    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("beforeunload", cleanupSession);
      cleanupSession();
    };
  }, [phase]);

  function selectSensitivity(level: SensitivityLevel) {
    setSensitivityLevel(level);
    setFineSensitivity(SENSITIVITY_MULTIPLIERS[level].factor);
    audioRef.current?.playBeep("confirm");
  }

  const handleCycleCamera = useCallback(() => {
    setCameraMode((prev) => cycleCameraMode(prev));
    audioRef.current?.playBeep("camera");
  }, []);

  const teleportToSpawn = useCallback((spawn: QuickSpawnPoint, silent = false) => {
    setSelectedSpawnId(spawn.id);
    homeSpawnRef.current = spawn;
    const groundY = worldRef.current?.sampleGroundElevation(spawn.lat, spawn.lng) ?? spawn.groundHintMsl;
    const next = createInitialDroneState({ ...spawn, groundHintMsl: groundY });
    droneStateRef.current = next;
    setHud(next);
    setSpawnMenuOpen(false);
    if (!silent) {
      audioRef.current?.playBeep("confirm");
    }
  }, []);

  const flyNearPilot = useCallback((remote: RemotePilotInput) => {
    const offsetLat = remote.lat + 0.00018;
    const offsetLng = remote.lng + 0.00018;
    const groundY = worldRef.current?.sampleGroundElevation(offsetLat, offsetLng) ?? remote.altMsl - 30;
    const safeAlt = Math.max(groundY + 12, remote.altMsl + 6);
    const dx = (remote.lng - offsetLng) * 111320;
    const dy = (remote.lat - offsetLat) * 111320;
    const facingYaw = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;

    const next: DroneState = {
      ...droneStateRef.current,
      lat: offsetLat,
      lng: offsetLng,
      altMsl: safeAlt,
      groundElevMsl: groundY,
      agl: Math.max(12, safeAlt - groundY),
      vx: 0,
      vy: 0,
      vz: 0,
      yawDeg: facingYaw,
      pitchDeg: 0,
      rollDeg: 0,
      speedKmh: 0,
      grounded: false,
    };
    droneStateRef.current = next;
    setHud(next);
    setFleetDrawerOpen(false);
    setToastMsg(`Bergabung di dekat ${remote.pilotName} (${remote.registrationNo})`);
    setTimeout(() => setToastMsg(null), 3500);
    audioRef.current?.playBeep("confirm");
  }, []);

  const resetHover = useCallback(() => {
    const cur = droneStateRef.current;
    const safeAlt = Math.max(cur.groundElevMsl + 42, cur.altMsl + 8);
    const reset: DroneState = {
      ...cur,
      altMsl: safeAlt,
      agl: Math.max(42, safeAlt - cur.groundElevMsl),
      vx: 0,
      vy: 0,
      vz: 0,
      pitchDeg: 0,
      rollDeg: 0,
      gimbalDeg: -14,
      speedKmh: 0,
      angularRateDegS: 0,
      grounded: false,
    };
    droneStateRef.current = reset;
    setHud(reset);
    audioRef.current?.playBeep("confirm");
  }, []);

  function startFlight() {
    savePilotIdentity(pilotIdentity);
    audioRef.current?.init();
    audioRef.current?.setMuted(muted);
    audioRef.current?.setEnvironmentEnabled(envAudioEnabled);
    audioRef.current?.playStartup();
    setPhase("flying");
  }

  function handleSaveIdentity(e: React.FormEvent) {
    e.preventDefault();
    const cleanedName = editPilotName.trim().slice(0, 32) || "Pilot Nagari";
    const cleanedReg =
      editRegNo
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, "")
        .slice(0, 16) || "IVK-DRN-001";
    const next: PilotIdentity = {
      sessionId: pilotIdentity.sessionId,
      pilotName: cleanedName,
      registrationNo: cleanedReg,
    };
    setPilotIdentity(next);
    savePilotIdentity(next);
    setPinForm((f) => ({ ...f, reporterName: cleanedName }));
    setEditingIdentity(false);
    audioRef.current?.playBeep("confirm");
  }

  function handleToggleMute() {
    const next = !muted;
    setMuted(next);
    audioRef.current?.init();
    audioRef.current?.setMuted(next);
  }

  function handleToggleEnvAudio() {
    const next = !envAudioEnabled;
    setEnvAudioEnabled(next);
    audioRef.current?.init();
    audioRef.current?.setEnvironmentEnabled(next);
    audioRef.current?.playBeep("confirm");
  }

  function jumpToTime(hour: number) {
    simHourRef.current = hour;
    setSolarHud(computeSolarState(hour));
    audioRef.current?.playBeep("confirm");
  }

  function cycleTimeSpeed() {
    setTimeSpeed((prev) => (prev === 1 ? 10 : prev === 10 ? 60 : 1));
    audioRef.current?.playBeep("confirm");
  }

  // Keyboard Mode 2 + Hotkeys + Gamepad connect/disconnect listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (markModalOpenRef.current || editingIdentityRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const code = e.code;
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Space",
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "KeyQ",
          "KeyE",
        ].includes(code)
      ) {
        e.preventDefault();
        keysRef.current.add(code);
      }

      if (code === "KeyC" && !e.repeat && phaseRef.current === "flying") {
        handleCycleCamera();
      }
      if (code === "KeyR" && !e.repeat && phaseRef.current === "flying") {
        resetHover();
      }
      if (code === "Escape" && !e.repeat) {
        if (phaseRef.current === "flying") setPhase("paused");
        else if (phaseRef.current === "paused") setPhase("flying");
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const onBlur = () => {
      keysRef.current.clear();
    };
    const onGamepadConnected = (e: GamepadEvent) => {
      setGamepadName(e.gamepad.id.slice(0, 36));
      setInputMode("gamepad");
    };
    const onGamepadDisconnected = () => {
      setGamepadName(null);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("gamepadconnected", onGamepadConnected);
    window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("gamepadconnected", onGamepadConnected);
      window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
    };
  }, [handleCycleCamera, resetHover]);

  // Main 60 FPS Flight Physics + MSFS 3D World Render + Spatial Audio + Radar Sync Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastHudSync = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const activeFlying =
        phaseRef.current === "flying" &&
        !markModalOpenRef.current &&
        !editingIdentityRef.current;

      // Advance time-of-day WIB clock (Real-Time 1x = 1s/s, 10x = 10 min/min, 60x = 1 hour/min!)
      const hoursPerSecond =
        timeSpeedRef.current === 1
          ? 1 / 3600
          : timeSpeedRef.current === 10
          ? 1 / 360
          : 1 / 60;
      simHourRef.current = (simHourRef.current + hoursPerSecond * dt) % 24;
      const solar = computeSolarState(simHourRef.current);

      const preset = DRONE_PRESETS[presetIdRef.current];
      const world = worldRef.current;

      if (activeFlying) {
        // 1. Collect Adaptive Inputs (Keyboard Mode 2 + HTML5 Gamepad + Dual Virtual Touch)
        const keys = keysRef.current;
        let throttle = (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0);
        let yaw = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
        let pitch = (keys.has("ArrowUp") ? 1 : 0) - (keys.has("ArrowDown") ? 1 : 0);
        let roll = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
        let gimbal = (keys.has("KeyQ") ? 1 : 0) - (keys.has("KeyE") ? 1 : 0);

        if (
          Math.abs(leftStickRef.current.x) > 0.02 ||
          Math.abs(leftStickRef.current.y) > 0.02
        ) {
          yaw = leftStickRef.current.x;
          throttle = leftStickRef.current.y;
        }
        if (
          Math.abs(rightStickRef.current.x) > 0.02 ||
          Math.abs(rightStickRef.current.y) > 0.02
        ) {
          roll = rightStickRef.current.x;
          pitch = rightStickRef.current.y;
        }
        if (gimbalTouchRef.current !== 0) {
          gimbal = gimbalTouchRef.current;
        }

        // Poll HTML5 Gamepad / RC Controller
        if (typeof navigator !== "undefined" && navigator.getGamepads) {
          const pads = navigator.getGamepads();
          const pad = Array.from(pads).find((p) => p && p.connected);
          if (pad) {
            const ax0 = pad.axes[0] ?? 0;
            const ax1 = -(pad.axes[1] ?? 0);
            const ax2 = pad.axes[2] ?? 0;
            const ax3 = -(pad.axes[3] ?? 0);
            if (Math.max(Math.abs(ax0), Math.abs(ax1), Math.abs(ax2), Math.abs(ax3)) > 0.09) {
              yaw = ax0;
              throttle = ax1;
              roll = ax2;
              pitch = ax3;
              setInputMode((m) => (m === "gamepad" ? m : "gamepad"));
              setGamepadName((n) => n || pad.id.slice(0, 36));
            }
            const camPressed = Boolean(pad.buttons[3]?.pressed);
            if (camPressed && !prevGamepadCamBtnRef.current) {
              handleCycleCamera();
            }
            prevGamepadCamBtnRef.current = camPressed;
          }
        }

        const inputs: StickInputs = { throttle, yaw, pitch, roll, gimbal };
        const cur = droneStateRef.current;

        // Real-time 1:1 Ground Elevation Query directly underneath drone GPS
        const liveGround =
          world?.sampleGroundElevation(cur.lat, cur.lng) ?? cur.groundElevMsl;

        const { next, impactStrength } = stepDronePhysics(
          cur,
          inputs,
          preset,
          fineSensitivityRef.current,
          liveGround,
          dt
        );
        droneStateRef.current = next;

        if (impactStrength > 0.14) {
          audioRef.current?.playThud(impactStrength);
        }

        audioRef.current?.updateFlight(
          preset,
          next.throttlePower,
          {
            lat: next.lat,
            lng: next.lng,
            aglMeters: next.agl,
            altMsl: next.altMsl,
            speedKmh: next.speedKmh,
            nightFactor: solar.nightFactor,
          },
          true
        );
      } else {
        audioRef.current?.updateFlight(
          preset,
          0.1,
          {
            lat: droneStateRef.current.lat,
            lng: droneStateRef.current.lng,
            aglMeters: droneStateRef.current.agl,
            altMsl: droneStateRef.current.altMsl,
            speedKmh: 0,
            nightFactor: solar.nightFactor,
          },
          false
        );
      }

      // Render Fullscreen 1:1 MSFS Three.js Scene + get projected floating Pilot Name badges
      const labels =
        world?.renderFrame(
          droneStateRef.current,
          cameraModeRef.current,
          solar,
          pilotIdentityRef.current,
          dt
        ) ?? [];

      // Sync Bottom-Left Reference Mini-Map smoothly (~12 Hz, North-Up with rotating drone heading arrow!)
      if (radarMapRef.current && now - lastRadarSyncRef.current > 85) {
        lastRadarSyncRef.current = now;
        const st = droneStateRef.current;
        try {
          radarMapRef.current.jumpTo({
            center: [st.lng, st.lat],
          });
          radarSelfMarkerRef.current?.setLngLat([st.lng, st.lat]);
          if (radarSelfArrowRef.current) {
            radarSelfArrowRef.current.style.transform = `rotate(${st.yawDeg}deg)`;
          }
        } catch {
          // Guard during radar mount
        }
      }

      // Update React HUD & floating labels (~16 Hz so UI stays razor-smooth)
      if (now - lastHudSync > 62) {
        lastHudSync = now;
        setHud({ ...droneStateRef.current });
        setSolarHud(solar);
        setProjectedLabels(labels);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [handleCycleCamera]);

  // Save current aerial GPS & elevation to Neon PostgreSQL (DroneMapPoint)
  async function handleSaveAerialPoint(e: React.FormEvent) {
    e.preventDefault();
    if (!pinForm.title.trim() || !pinForm.description.trim()) return;
    setSavingPoint(true);
    try {
      const cur = droneStateRef.current;
      const res = await fetch("/api/drone-points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pinForm.title.trim(),
          category: pinForm.category,
          jorong: pinForm.jorong,
          description: pinForm.description.trim(),
          elevation: Math.round(cur.groundElevMsl),
          lat: Number(cur.lat.toFixed(6)),
          lng: Number(cur.lng.toFixed(6)),
          reporterName: pinForm.reporterName.trim() || pilotIdentity.pilotName,
          whatsapp: pinForm.whatsapp.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.point) {
        setDronePoints((prev) => [data.point, ...prev]);
        onPointSaved(data.point);
        setMarkModalOpen(false);
        setPinForm({
          title: "",
          category: "AGROWISATA",
          jorong: "Jorong Guguak Randah",
          description: "",
          reporterName: pilotIdentity.pilotName,
          whatsapp: "",
        });
        audioRef.current?.playBeep("mark");
        setToastMsg(`Titik "${data.point.title}" berhasil disimpan ke peta nagari!`);
        setTimeout(() => setToastMsg(null), 4000);
      }
    } finally {
      setSavingPoint(false);
    }
  }

  const activePreset = DRONE_PRESETS[presetId];
  const activeCamMeta =
    CAMERA_MODES.find((c) => c.id === cameraMode) ?? CAMERA_MODES[0];

  const science = useMemo(
    () =>
      computeScienceTelemetry(
        hud,
        activePreset,
        weather,
        homeSpawnRef.current
      ),
    [hud, activePreset, weather]
  );

  const headingDeg = Math.round(hud.yawDeg) % 360;
  const headingCardinal = getHeadingCardinal(headingDeg);
  const horizonPitchPx = Math.max(-52, Math.min(52, hud.pitchDeg * 1.1));
  const horizonRollDeg = -hud.rollDeg;

  if (!portalMounted) return null;

  const simulatorContent = (
    <div className="fixed inset-0 m-0 z-[9999] bg-[#0B0F0E] overflow-hidden select-none font-sans">
      {/* Fullscreen 1:1 Microsoft Flight Simulator-Grade Three.js Open-World Canvas */}
      <div
        ref={worldContainerRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Dunia 3D Simulator Penerbangan Drone Kabupaten Agam & IV Koto"
      />

      {/* Floating 3D Projected Pilot Name & Registration ID Labels (Multiplayer & Self!) */}
      {phase === "flying" && (
        <div className="pointer-events-none fixed inset-0 z-15 overflow-hidden">
          {projectedLabels.map((lbl) => (
            <div
              key={lbl.id}
              className="absolute -translate-x-1/2 -translate-y-full transition-transform duration-75"
              style={{ left: `${lbl.screenX}px`, top: `${lbl.screenY - 12}px` }}
            >
              <div
                className={`px-2 py-0.5 rounded-full backdrop-blur-md border text-[10px] font-semibold whitespace-nowrap shadow-lg flex items-center gap-1.5 ${
                  lbl.isSelf
                    ? "bg-[#141210]/70 border-amber-300/60 text-amber-100"
                    : "bg-emerald-950/80 border-emerald-300/70 text-emerald-100"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    lbl.isSelf ? "bg-amber-400" : "bg-emerald-400 animate-pulse"
                  }`}
                />
                <span>{lbl.pilotName}</span>
                <span className="font-mono text-[9px] text-amber-300">
                  {lbl.registrationNo}
                </span>
                {!lbl.isSelf && (
                  <span className="font-mono text-[9px] text-stone-300">
                    {lbl.distanceM >= 1000
                      ? `${(lbl.distanceM / 1000).toFixed(1)} km`
                      : `${lbl.distanceM} m`}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Subtle Minangkabau Songket Gold Corner Brackets */}
      <div className="pointer-events-none fixed inset-3 z-15">
        <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-amber-400/45 rounded-tl-md" />
        <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-amber-400/45 rounded-tr-md" />
        <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-amber-400/45 rounded-bl-md" />
        <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-amber-400/45 rounded-br-md" />
      </div>

      {/* IN-FLIGHT COCKPIT HUD */}
      {phase === "flying" && (
        <>
          {/* Top-Left: Unit Badge, Editable Pilot Identity, Quick Sensitivity & Input Mode */}
          <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-30 flex flex-col gap-1.5 max-w-[46vw] sm:max-w-none">
            <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#141210]/78 backdrop-blur-md border border-amber-300/30 text-white shadow-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs font-bold leading-tight truncate text-amber-100">
                  {activePreset.name}
                </div>
                <div className="text-[10px] text-stone-300 leading-tight hidden sm:block">
                  {activePreset.flightModeLabel} · {activeCamMeta.label}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditPilotName(pilotIdentity.pilotName);
                  setEditRegNo(pilotIdentity.registrationNo);
                  setEditingIdentity(true);
                }}
                className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-300/40 text-[10px] font-semibold text-amber-200 transition"
                title="Ubah Nama Pilot & Nomor Lambung"
              >
                <span className="truncate max-w-[90px]">{pilotIdentity.pilotName}</span>
                <span className="font-mono text-amber-300 hidden sm:inline">
                  {pilotIdentity.registrationNo}
                </span>
                <Edit3 className="w-2.5 h-2.5 shrink-0" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Quick Sensitivity Selector (Halus / Normal / Agresif) */}
              <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-[#141210]/75 backdrop-blur-md border border-white/15">
                {(["low", "normal", "pro"] as SensitivityLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => selectSensitivity(lvl)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold transition ${
                      sensitivityLevel === lvl
                        ? "bg-songket-gold text-white"
                        : "text-stone-300 hover:text-white"
                    }`}
                  >
                    {SENSITIVITY_MULTIPLIERS[lvl].label}
                  </button>
                ))}
              </div>

              {/* Adaptive Input Mode Pill */}
              <button
                type="button"
                onClick={() =>
                  setInputMode((m) =>
                    m === "keyboard" ? "touch" : m === "touch" ? "gamepad" : "keyboard"
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#141210]/75 hover:bg-emeraldNagari backdrop-blur-md border border-white/15 text-[10px] font-semibold text-amber-100 transition"
                title="Ganti tampilan kontrol perangkat"
              >
                {inputMode === "touch" ? (
                  <>
                    <Smartphone className="w-3 h-3 text-emerald-300" />
                    Sentuh
                  </>
                ) : inputMode === "gamepad" ? (
                  <>
                    <Gamepad2 className="w-3 h-3 text-amber-300" />
                    Stik RC
                  </>
                ) : (
                  <>
                    <Keyboard className="w-3 h-3 text-amber-300" />
                    Keyboard
                  </>
                )}
              </button>

              {/* Toggle 4-Science Cockpit Telemetry */}
              <button
                type="button"
                onClick={() => setScienceOpen((o) => !o)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg backdrop-blur-md border text-[10px] font-semibold transition ${
                  scienceOpen
                    ? "bg-emeraldNagari/85 border-emerald-300/50 text-white"
                    : "bg-[#141210]/75 border-white/15 text-stone-200 hover:text-white"
                }`}
                title="Tampilkan atau sembunyikan panel sains 4 bidang"
              >
                <Atom className="w-3 h-3 text-amber-300" />
                <span className="hidden sm:inline">Sains Kokpit</span>
              </button>
            </div>
          </div>

          {/* Top-Center: Aviation Compass + Dynamic WIB Time-Lapse Control */}
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-30 hidden md:flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-[#141210]/78 backdrop-blur-md border border-amber-300/35 text-white shadow-lg">
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span className="font-mono text-xs font-bold tracking-wider">
                {String(headingDeg).padStart(3, "0")}° {headingCardinal}
              </span>
              <span className="text-[10px] text-stone-500">|</span>
              <span className="text-[10px] text-emerald-300 font-semibold">
                GMB {Math.round(hud.gimbalDeg)}°
              </span>
              <span className="text-[10px] text-stone-500">|</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-200">
                <Clock className="w-3 h-3 text-amber-400" />
                {solarHud.timeLabel}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-bold text-amber-100">
                {solarHud.phaseLabel}
              </span>
            </div>

            {/* Time-Lapse Speed (1x / 10x / 60x) & Instant Sun Phase Jumps */}
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#141210]/72 backdrop-blur-md border border-white/12 text-[10px]">
              <button
                type="button"
                onClick={cycleTimeSpeed}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-songket-gold/80 hover:bg-songket text-white font-bold transition"
                title="Ubah kecepatan siklus waktu (1x / 10x / 60x)"
              >
                <FastForward className="w-2.5 h-2.5" />
                {timeSpeed}x
              </button>
              {TIME_JUMPS.map((tj) => (
                <button
                  key={tj.label}
                  type="button"
                  onClick={() => jumpToTime(tj.hour)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full transition ${
                    solarHud.phaseLabel === tj.label
                      ? "bg-amber-400/25 text-amber-200 border border-amber-300/40 font-semibold"
                      : "text-stone-300 hover:text-white"
                  }`}
                >
                  {tj.icon === "morning" && <Sunrise className="w-2.5 h-2.5 text-amber-300" />}
                  {tj.icon === "noon" && <Sun className="w-2.5 h-2.5 text-yellow-300" />}
                  {tj.icon === "sunset" && <Sunset className="w-2.5 h-2.5 text-orange-300" />}
                  {tj.icon === "night" && <Moon className="w-2.5 h-2.5 text-indigo-300" />}
                  {tj.label}
                </button>
              ))}
            </div>
          </div>

          {/* Top-Right: 4 Cameras, Spatial Env Audio, Multiplayer Fleet, Quick Spawn, Settings & Exit */}
          <div className="fixed top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-1.5 flex-wrap justify-end max-w-[52vw] sm:max-w-none">
            {/* 4-Camera Cycler */}
            <button
              type="button"
              onClick={handleCycleCamera}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#141210]/78 hover:bg-emeraldNagari backdrop-blur-md border border-white/15 text-xs font-semibold text-white shadow-lg transition"
              title="Ganti 4 sudut kamera (Tombol C)"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-300" />
              <span>{activeCamMeta.shortLabel}</span>
            </button>

            {/* Environmental Spatial Audio On/Off */}
            <button
              type="button"
              onClick={handleToggleEnvAudio}
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-2 rounded-xl backdrop-blur-md border text-xs font-semibold shadow-lg transition ${
                envAudioEnabled && !muted
                  ? "bg-emeraldNagari/80 border-emerald-300/45 text-emerald-100"
                  : "bg-[#141210]/78 border-white/15 text-stone-300"
              }`}
              title="Audio Lingkungan Spasial (Sungai, Burung, Jangkrik, Pasar)"
            >
              <Trees className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">
                Audio Lingkungan: {envAudioEnabled ? "On" : "Off"}
              </span>
            </button>

            {/* Master Mute/Unmute */}
            <button
              type="button"
              onClick={handleToggleMute}
              className="p-2 rounded-xl bg-[#141210]/78 hover:bg-emeraldNagari backdrop-blur-md border border-white/15 text-white shadow-lg transition"
              title={muted ? "Aktifkan Suara Simulator" : "Bisukan Semua Suara"}
              aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-300" />
              )}
            </button>

            {/* Multiplayer Sky Roster Button */}
            <button
              type="button"
              onClick={() => {
                setFleetDrawerOpen((o) => !o);
                setSpawnMenuOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#141210]/78 hover:bg-emeraldNagari backdrop-blur-md border border-emerald-300/35 text-xs font-semibold text-emerald-100 shadow-lg transition"
              title="Terbang Bareng Lintas Perangkat"
            >
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              <span>{remotePilots.length + 1}</span>
              <span className="hidden lg:inline">Pilot</span>
            </button>

            {/* Quick Spawn Destinations */}
            <button
              type="button"
              onClick={() => {
                setSpawnMenuOpen((o) => !o);
                setFleetDrawerOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#141210]/78 hover:bg-emeraldNagari backdrop-blur-md border border-amber-300/35 text-xs font-semibold text-amber-100 shadow-lg transition"
              title="Pindah cepat destinasi Agam & IV Koto"
            >
              <MapPin className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Destinasi</span>
            </button>

            {/* Pause / Settings */}
            <button
              type="button"
              onClick={() => setPhase("paused")}
              className="p-2 rounded-xl bg-[#141210]/78 hover:bg-emeraldNagari backdrop-blur-md border border-white/15 text-white shadow-lg transition"
              title="Pengaturan Unit, Waktu & Kendali (Esc)"
              aria-label="Pengaturan simulator"
            >
              <SlidersHorizontal className="w-4 h-4 text-amber-200" />
            </button>

            {/* Exit Simulator */}
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-marawa/90 hover:bg-marawa border border-rose-300/40 text-xs font-bold text-white shadow-lg transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar Simulator</span>
            </button>
          </div>

          {/* Center Artificial Horizon SVG (Pitch / Roll Attitude + Top-Down Survey Reticle) */}
          <div className="pointer-events-none fixed inset-0 z-15 flex items-center justify-center">
            {cameraMode === "top-down" ? (
              <svg
                width="200"
                height="200"
                viewBox="0 0 200 200"
                className="opacity-75"
                aria-hidden="true"
              >
                <circle
                  cx="100"
                  cy="100"
                  r="64"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="1.2"
                  strokeDasharray="6 6"
                />
                <line x1="100" y1="22" x2="100" y2="72" stroke="#10B981" strokeWidth="1.5" />
                <line x1="100" y1="128" x2="100" y2="178" stroke="#10B981" strokeWidth="1.5" />
                <line x1="22" y1="100" x2="72" y2="100" stroke="#10B981" strokeWidth="1.5" />
                <line x1="128" y1="100" x2="178" y2="100" stroke="#10B981" strokeWidth="1.5" />
                <circle cx="100" cy="100" r="3" fill="#F59E0B" />
              </svg>
            ) : (
              <svg
                width="220"
                height="160"
                viewBox="0 0 220 160"
                className="opacity-65"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id="horizon-clip-v2">
                    <rect x="20" y="16" width="180" height="128" rx="14" />
                  </clipPath>
                </defs>
                <g clipPath="url(#horizon-clip-v2)">
                  <g
                    transform={`translate(110 80) rotate(${horizonRollDeg}) translate(0 ${horizonPitchPx})`}
                  >
                    <line
                      x1="-82"
                      y1="0"
                      x2="-20"
                      y2="0"
                      stroke="#FBBF24"
                      strokeWidth="1.6"
                    />
                    <line
                      x1="20"
                      y1="0"
                      x2="82"
                      y2="0"
                      stroke="#FBBF24"
                      strokeWidth="1.6"
                    />
                    {[-32, -16, 16, 32].map((py) => (
                      <g key={py}>
                        <line
                          x1="-22"
                          y1={py}
                          x2="-8"
                          y2={py}
                          stroke="#E7E5E4"
                          strokeWidth="1"
                          strokeOpacity="0.65"
                        />
                        <line
                          x1="8"
                          y1={py}
                          x2="22"
                          y2={py}
                          stroke="#E7E5E4"
                          strokeWidth="1"
                          strokeOpacity="0.65"
                        />
                      </g>
                    ))}
                  </g>
                </g>
                <path
                  d="M90 80 L102 80 L106 85 M130 80 L118 80 L114 85"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="110" cy="80" r="2.2" fill="#F59E0B" />
              </svg>
            )}
          </div>

          {/* Left Panel: Real-Time Integrated 4-Field Science Telemetry (Physics, Chemistry, Biology, Math) */}
          {scienceOpen && (
            <div className="fixed left-3 sm:left-4 top-24 sm:top-24 z-25 w-64 sm:w-72 rounded-2xl bg-[#141210]/78 backdrop-blur-md border border-amber-300/25 text-white shadow-2xl overflow-hidden">
              <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-200">
                  <Atom className="w-3.5 h-3.5 text-emerald-300" />
                  Sains Kokpit Real-Time
                </div>
                <button
                  type="button"
                  onClick={() => setScienceOpen(false)}
                  className="text-stone-400 hover:text-white"
                  aria-label="Tutup panel sains"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 4 Science Tabs */}
              <div className="grid grid-cols-4 border-b border-white/10 text-[10px] font-semibold">
                {(
                  [
                    { id: "fisika", label: "Fisika" },
                    { id: "kimia", label: "Kimia" },
                    { id: "biologi", label: "Biologi" },
                    { id: "matematika", label: "Geodesi" },
                  ] as Array<{ id: ScienceTab; label: string }>
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setScienceTab(t.id)}
                    className={`py-1.5 transition ${
                      scienceTab === t.id
                        ? "bg-emeraldNagari text-amber-200 border-b-2 border-amber-400"
                        : "text-stone-400 hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="p-3 text-[11px] space-y-2">
                {scienceTab === "fisika" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-stone-400">Gaya Angkat (Lift)</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {science.liftNewtons} N
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Hambatan Udara (Drag)</span>
                      <span className="font-mono font-bold text-amber-200">
                        {science.dragNewtons} N
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Angin Lokal</span>
                      <span className="font-mono font-semibold text-sky-200">
                        {science.localWindKmh} km/j · {science.windDirLabel}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Kecepatan / Elevasi</span>
                      <span className="font-mono font-bold text-white">
                        {hud.speedKmh} km/j · {Math.round(hud.altMsl)} mdpl
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-400 pt-1 border-t border-white/10">
                      Jejak uap baling-baling aktif saat melaju &gt; 70 km/j atau bermanuver tajam.
                    </div>
                  </div>
                )}

                {scienceTab === "kimia" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-stone-400">Kepadatan Udara (ρ)</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {science.airDensityKgM3} kg/m³
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Efisiensi Baling-Baling</span>
                      <span className="font-mono font-bold text-amber-200">
                        {science.liftEfficiencyPct}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Tekanan / Suhu Udara</span>
                      <span className="font-mono text-white">
                        {science.pressureHpa} hPa · {science.tempAtAltC}°C
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Kelembapan / AQI</span>
                      <span className="font-mono text-emerald-200">
                        {science.humidityPct}% · AQI {science.aqi} ({science.aqiLabel})
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-400 pt-1 border-t border-white/10 flex items-center gap-1">
                      <FlaskConical className="w-3 h-3 text-amber-300 shrink-0" />
                      Udara tipis di lereng Singgalang menurunkan ρ dan menuntut RPM lebih tinggi.
                    </div>
                  </div>
                )}

                {scienceTab === "biologi" && (
                  <div className="space-y-1.5">
                    <div className="px-2 py-1 rounded-lg bg-emerald-950/70 border border-emerald-400/35">
                      <div className="text-[10px] text-emerald-300 font-mono">
                        Zonasi {science.zoneRange}
                      </div>
                      <div className="text-xs font-bold text-white leading-tight">
                        {science.zoneName}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-stone-400">Vegetasi Dominan</div>
                      <div className="text-[11px] text-amber-100 leading-snug">
                        {science.flora}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-stone-400">Fauna Indikator</div>
                      <div className="text-[11px] text-emerald-100 leading-snug flex items-start gap-1">
                        <Leaf className="w-3 h-3 text-emerald-400 mt-0.5 shrink-0" />
                        <span>{science.fauna}</span>
                      </div>
                    </div>
                  </div>
                )}

                {scienceTab === "matematika" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-stone-400">Jarak Line-of-Sight</span>
                      <span className="font-mono font-bold text-amber-200">
                        {science.losDistanceM >= 1000
                          ? `${(science.losDistanceM / 1000).toFixed(2)} km`
                          : `${science.losDistanceM} m`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Vektor 3D (T / U / ΔZ)</span>
                      <span className="font-mono text-[10px] text-white">
                        {science.dxEastM}m, {science.dzNorthM}m, {science.dyUpM}m
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Sikap (P / R / Y)</span>
                      <span className="font-mono text-[10px] text-emerald-300">
                        {Math.round(hud.pitchDeg)}° / {Math.round(hud.rollDeg)}° / {headingDeg}°
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-400">Koordinat Geodetik</span>
                      <span className="font-mono text-[10px] text-stone-200">
                        {hud.lat.toFixed(4)}, {hud.lng.toFixed(4)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Multiplayer Sky Fleet Drawer ("Terbang Bareng Lintas Perangkat") */}
          {fleetDrawerOpen && (
            <div className="fixed top-16 right-3 sm:right-4 z-40 w-80 max-h-[70vh] overflow-y-auto rounded-2xl bg-[#141210]/94 backdrop-blur-xl border border-emerald-300/40 text-white shadow-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div>
                  <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                    Langit Bersama Agam &amp; IV Koto
                  </div>
                  <div className="text-[10px] text-stone-400">
                    Sinkronisasi otomatis lintas HP &amp; Laptop (800 ms)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFleetDrawerOpen(false)}
                  className="text-stone-400 hover:text-white"
                  aria-label="Tutup daftar pilot"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Own Pilot Card */}
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-300/40 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-100 truncate">
                    {pilotIdentity.pilotName} (Anda)
                  </div>
                  <div className="text-[10px] font-mono text-amber-300">
                    {pilotIdentity.registrationNo} · {activePreset.tag}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditPilotName(pilotIdentity.pilotName);
                    setEditRegNo(pilotIdentity.registrationNo);
                    setEditingIdentity(true);
                  }}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white shrink-0"
                >
                  Ubah Identitas
                </button>
              </div>

              {/* Other Connected Pilots */}
              {remotePilots.length === 0 ? (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center space-y-1">
                  <div className="text-xs font-semibold text-stone-200">
                    Belum ada pilot lain di udara saat ini
                  </div>
                  <div className="text-[10px] text-stone-400 leading-relaxed">
                    Buka halaman <span className="text-amber-200">/drone-3d</span> di HP atau
                    perangkat teman lalu klik <strong>Mulai Jelajah</strong> untuk terbang bareng
                    secara langsung!
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {remotePilots.map((rp) => {
                    const distM = Math.round(
                      Math.hypot(
                        (rp.lat - hud.lat) * 111320,
                        (rp.lng - hud.lng) * 111320,
                        rp.altMsl - hud.altMsl
                      )
                    );
                    return (
                      <div
                        key={rp.id}
                        className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-emerald-100 truncate">
                            {rp.pilotName}
                          </div>
                          <div className="text-[10px] font-mono text-stone-300">
                            {rp.registrationNo} · {Math.round(rp.altMsl)} mdpl ·{" "}
                            {distM >= 1000 ? `${(distM / 1000).toFixed(1)} km` : `${distM} m`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => flyNearPilot(rp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emeraldNagari hover:bg-emerald-700 border border-emerald-300/40 text-[10px] font-bold text-white shrink-0 transition"
                        >
                          <Navigation className="w-3 h-3" />
                          Dekati
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Quick Spawn Destinations Drawer */}
          {spawnMenuOpen && (
            <div className="fixed top-16 right-3 sm:right-4 z-40 w-72 max-h-[68vh] overflow-y-auto rounded-2xl bg-[#141210]/94 backdrop-blur-xl border border-amber-300/35 text-white shadow-2xl p-2.5 space-y-1">
              <div className="flex items-center justify-between px-2 py-1 border-b border-white/10">
                <span className="text-[11px] font-bold text-amber-200 uppercase tracking-wider">
                  Destinasi Cepat Agam &amp; IV Koto
                </span>
                <button
                  type="button"
                  onClick={() => setSpawnMenuOpen(false)}
                  className="text-stone-400 hover:text-white"
                  aria-label="Tutup daftar destinasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {SIM_QUICK_SPAWNS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => teleportToSpawn(sp)}
                  className={`w-full text-left px-2.5 py-2 rounded-xl transition flex items-center justify-between gap-2 ${
                    selectedSpawnId === sp.id
                      ? "bg-emeraldNagari text-white border border-amber-300/50"
                      : "hover:bg-white/10 text-stone-200"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{sp.label}</div>
                    <div className="text-[10px] text-stone-400">{sp.region}</div>
                  </div>
                  <Navigation className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                </button>
              ))}
            </div>
          )}

          {/* Bottom-Left Live Reference Navigation Mini-Map (Peta Acuan Satelit + Jalan + Nama Wilayah!) */}
          <div
            className={`fixed left-3 sm:left-4 z-30 flex flex-col items-start gap-1.5 ${
              inputMode === "touch" ? "bottom-40 sm:bottom-44" : "bottom-3 sm:bottom-4"
            }`}
          >
            {radarOpen ? (
              <div className="w-56 h-40 sm:w-64 sm:h-48 rounded-2xl overflow-hidden bg-[#141210] border-2 border-amber-300/55 shadow-2xl relative">
                <div
                  ref={radarContainerRef}
                  className="w-full h-full"
                  aria-label="Peta Acuan Navigasi Drone"
                />
                {/* Top Header Bar inside Mini-Map */}
                <div className="absolute top-1.5 left-2 right-2 flex items-center justify-between pointer-events-none z-10">
                  <span className="px-2 py-0.5 rounded-md bg-[#141210]/85 text-[10px] font-bold text-amber-200 border border-amber-300/35 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    Peta Acuan · Utara ↑
                  </span>
                  <div className="pointer-events-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRadarZoom((z) => Math.min(17.5, Number((z + 1).toFixed(1))))}
                      className="w-5 h-5 rounded bg-[#141210]/85 hover:bg-emeraldNagari border border-white/20 text-white flex items-center justify-center"
                      title="Perbesar peta acuan"
                      aria-label="Perbesar peta acuan"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRadarZoom((z) => Math.max(10.5, Number((z - 1).toFixed(1))))}
                      className="w-5 h-5 rounded bg-[#141210]/85 hover:bg-emeraldNagari border border-white/20 text-white flex items-center justify-center"
                      title="Perkecil peta acuan"
                      aria-label="Perkecil peta acuan"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRadarOpen(false)}
                      className="w-5 h-5 rounded bg-[#141210]/85 hover:bg-marawa border border-white/20 text-stone-200 hover:text-white flex items-center justify-center"
                      title="Sembunyikan peta acuan"
                      aria-label="Sembunyikan peta acuan"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {/* Bottom Legend inside Mini-Map */}
                <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between pointer-events-none z-10 text-[9px] font-mono">
                  <span className="px-1.5 py-0.5 rounded bg-[#141210]/80 text-amber-100 border border-white/10">
                    {hud.lat.toFixed(4)}, {hud.lng.toFixed(4)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#141210]/80 text-emerald-300 border border-white/10">
                    Z{radarZoom.toFixed(0)}
                  </span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setRadarOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141210]/82 hover:bg-emeraldNagari backdrop-blur-md border border-amber-300/45 text-[11px] font-semibold text-amber-100 shadow-lg"
              >
                <MapIcon className="w-3.5 h-3.5 text-amber-300" />
                Buka Peta Acuan
              </button>
            )}
          </div>

          {/* Bottom-Center Telemetry Strip + "Tandai Titik dari Udara" CTA */}
          <div
            className={`fixed left-1/2 -translate-x-1/2 z-25 flex flex-col items-center gap-1.5 ${
              inputMode === "touch" ? "bottom-36 sm:bottom-6" : "bottom-3 sm:bottom-4"
            }`}
          >
            <div className="flex items-center gap-2.5 sm:gap-4 px-3.5 sm:px-5 py-2 rounded-2xl bg-[#141210]/82 backdrop-blur-md border border-amber-300/30 text-white shadow-2xl">
              <div className="text-center">
                <div className="text-[9px] uppercase tracking-wider text-stone-400">
                  Kecepatan
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-amber-300">
                  {hud.speedKmh}{" "}
                  <span className="text-[10px] font-normal text-stone-300">km/j</span>
                </div>
              </div>
              <div className="w-px h-7 bg-white/15" />
              <div className="text-center">
                <div className="text-[9px] uppercase tracking-wider text-stone-400">
                  Elevasi
                </div>
                <div className="font-mono text-xs sm:text-sm font-bold text-white">
                  {Math.round(hud.altMsl)}{" "}
                  <span className="text-[10px] font-normal text-stone-300">mdpl</span>
                </div>
              </div>
              <div className="w-px h-7 bg-white/15" />
              <div className="text-center">
                <div className="text-[9px] uppercase tracking-wider text-stone-400">
                  Tinggi AGL
                </div>
                <div
                  className={`font-mono text-xs sm:text-sm font-bold ${
                    hud.agl < 8 ? "text-amber-400" : "text-emerald-300"
                  }`}
                >
                  {Math.round(hud.agl)}{" "}
                  <span className="text-[10px] font-normal text-stone-300">m</span>
                </div>
              </div>
              <div className="hidden md:block w-px h-7 bg-white/15" />
              <div className="hidden md:block text-center">
                <div className="text-[9px] uppercase tracking-wider text-stone-400">
                  Koordinat GPS
                </div>
                <div className="font-mono text-[11px] font-semibold text-stone-200">
                  {hud.lat.toFixed(4)}, {hud.lng.toFixed(4)}
                </div>
              </div>
              <div className="w-px h-7 bg-white/15" />
              <button
                type="button"
                onClick={() => setMarkModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-songket-gold hover:bg-tanahLiek text-white text-[11px] sm:text-xs font-bold shadow transition whitespace-nowrap"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tandai Titik dari Udara</span>
                <span className="sm:hidden">Tandai</span>
              </button>
            </div>

            {/* Compact Desktop Control Hint */}
            {inputMode === "keyboard" && (
              <div className="hidden md:flex items-center gap-3 px-3 py-1 rounded-full bg-[#141210]/68 border border-white/10 text-[10px] text-stone-300">
                <span>
                  <strong className="text-amber-300">W/S</strong> Naik/Turun
                </span>
                <span>
                  <strong className="text-amber-300">A/D</strong> Putar
                </span>
                <span>
                  <strong className="text-amber-300">Panah</strong> Maju/Geser
                </span>
                <span>
                  <strong className="text-amber-300">Q/E</strong> Gimbal
                </span>
                <span>
                  <strong className="text-amber-300">C</strong> 4 Kamera
                </span>
                <span>
                  <strong className="text-amber-300">R</strong> Reset
                </span>
              </div>
            )}
          </div>

          {/* Dual Virtual Joysticks on Touch Mode */}
          {inputMode === "touch" && (
            <DualTouchJoysticks
              leftStickRef={leftStickRef}
              rightStickRef={rightStickRef}
              gimbalTouchRef={gimbalTouchRef}
              onToggleCamera={handleCycleCamera}
              onMarkPoint={() => setMarkModalOpen(true)}
              onResetPosition={resetHover}
              cameraLabel={activeCamMeta.shortLabel}
            />
          )}
        </>
      )}

      {/* PRE-FLIGHT SETUP & PAUSE MENU OVERLAY */}
      {(phase === "pre-flight" || phase === "paused") && (
        <div className="fixed inset-0 z-40 bg-[#0D100F]/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-3xl bg-[#FAF9F6] text-paper-ink border-2 border-songket/50 shadow-2xl overflow-hidden my-auto">
            {/* Editorial Minangkabau Header */}
            <div className="bg-emeraldNagari px-5 sm:px-7 py-4 sm:py-5 text-white flex items-start justify-between gap-4 border-b-2 border-songket-gold">
              <div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-amber-300 font-bold">
                  {phase === "pre-flight"
                    ? "Persiapan Terbang · Dunia Terbuka 1:1"
                    : "Simulator Dijeda · Pengaturan Penerbangan"}
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold mt-0.5">
                  Simulator Penerbangan Drone 3D Agam &amp; IV Koto
                </h2>
                <p className="text-xs text-emerald-100/90 mt-1">
                  Jelajah bebas pegunungan kerucut Singgalang–Marapi, Ngarai Sianok, Jembatan
                  Gantung, hingga Danau Maninjau secara bersama lintas perangkat.
                </p>
              </div>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-marawa text-xs font-semibold text-white transition shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 max-h-[76vh] overflow-y-auto">
              {/* 1. Pilot Identity & Registration ID + Starting Destination */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-white border border-stone-200 rounded-2xl p-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-tanahLiek flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emeraldNagari" />
                    Identitas Pilot (Terbang Bareng)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-paper-muted mb-1">
                        Nama Pilot
                      </label>
                      <input
                        type="text"
                        value={pilotIdentity.pilotName}
                        onChange={(e) => {
                          const next = { ...pilotIdentity, pilotName: e.target.value };
                          setPilotIdentity(next);
                          savePilotIdentity(next);
                        }}
                        maxLength={32}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-paper-ink"
                        placeholder="Nama Anda"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-paper-muted mb-1">
                        Nomor Lambung Drone
                      </label>
                      <input
                        type="text"
                        value={pilotIdentity.registrationNo}
                        onChange={(e) => {
                          const next = {
                            ...pilotIdentity,
                            registrationNo: e.target.value.toUpperCase(),
                          };
                          setPilotIdentity(next);
                          savePilotIdentity(next);
                        }}
                        maxLength={16}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-mono font-bold text-emeraldNagari"
                        placeholder="IVK-DRN-001"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-tanahLiek flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-songket" />
                    Titik Lepas Landas &amp; Waktu Langit
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={selectedSpawnId}
                      onChange={(e) => {
                        const found = SIM_QUICK_SPAWNS.find((s) => s.id === e.target.value);
                        if (found) teleportToSpawn(found, true);
                      }}
                      className="px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-paper-ink"
                    >
                      {SIM_QUICK_SPAWNS.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.label}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-4 gap-1">
                      {TIME_JUMPS.map((tj) => (
                        <button
                          key={tj.label}
                          type="button"
                          onClick={() => jumpToTime(tj.hour)}
                          className={`py-1.5 rounded-lg text-[10px] font-bold border transition ${
                            solarHud.phaseLabel === tj.label
                              ? "bg-emeraldNagari text-white border-emeraldNagari"
                              : "bg-stone-50 text-paper-ink border-stone-200 hover:border-songket"
                          }`}
                        >
                          {tj.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Choose 1 of 3 Drone Fleet Units */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-tanahLiek mb-2.5">
                  Pilih Armada Drone (3 Karakter Fisika 6-DOF)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(Object.keys(DRONE_PRESETS) as DronePresetId[]).map((id) => {
                    const p = DRONE_PRESETS[id];
                    const selected = presetId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPresetId(id);
                          audioRef.current?.playBeep("confirm");
                        }}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all ${
                          selected
                            ? "border-emeraldNagari bg-emerald-50/75 shadow-md"
                            : "border-stone-200 bg-white hover:border-songket/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif font-bold text-sm text-paper-ink">
                            {p.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              selected
                                ? "bg-emeraldNagari text-white"
                                : "bg-amber-100 text-tanahLiek"
                            }`}
                          >
                            {p.tag}
                          </span>
                        </div>
                        <div className="mt-1.5 text-[11px] font-semibold text-songket">
                          {p.flightModeLabel} · Maks ±{p.maxSpeedKmh} km/j
                        </div>
                        <p className="mt-1 text-[11px] text-paper-muted leading-snug">
                          {p.useCase}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Calibrated Sensitivity Curve & Adaptive Control Guide */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-tanahLiek">
                      Sensitivitas Kendali (Kurva Expo)
                    </span>
                    <span className="font-mono text-xs font-bold text-emeraldNagari">
                      {Math.round(fineSensitivity * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(["low", "normal", "pro"] as SensitivityLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => selectSensitivity(lvl)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                          sensitivityLevel === lvl
                            ? "bg-emeraldNagari text-white border-emeraldNagari shadow-sm"
                            : "bg-stone-50 text-paper-ink border-stone-200 hover:border-songket"
                        }`}
                      >
                        {SENSITIVITY_MULTIPLIERS[lvl].label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="range"
                    min={0.45}
                    max={1.6}
                    step={0.05}
                    value={fineSensitivity}
                    onChange={(e) => setFineSensitivity(Number(e.target.value))}
                    className="w-full accent-[#064E3B]"
                    aria-label="Penyetelan halus sensitivitas kontrol"
                  />
                  <p className="text-[11px] text-paper-muted">
                    {SENSITIVITY_MULTIPLIERS[sensitivityLevel].desc}. Gerakan awal lembut untuk
                    presisi, dorongan penuh tetap bertenaga.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white border border-stone-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-tanahLiek">
                      Kontrol Adaptif &amp; 4 Kamera
                    </span>
                    <div className="flex items-center gap-1">
                      {(["keyboard", "touch", "gamepad"] as InputMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setInputMode(m)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                            inputMode === m
                              ? "bg-songket text-white"
                              : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                          }`}
                        >
                          {m === "keyboard" ? "Keyboard" : m === "touch" ? "Sentuh" : "Gamepad"}
                        </button>
                      ))}
                    </div>
                  </div>

                  {inputMode === "keyboard" && (
                    <div className="grid grid-cols-2 gap-1.5 text-[11px] text-paper-muted">
                      <div>
                        <strong className="text-paper-ink">W / S:</strong> Throttle (Naik/Turun)
                      </div>
                      <div>
                        <strong className="text-paper-ink">A / D:</strong> Yaw (Putar Kiri/Kanan)
                      </div>
                      <div>
                        <strong className="text-paper-ink">Panah ↑/↓:</strong> Pitch (Maju/Mundur)
                      </div>
                      <div>
                        <strong className="text-paper-ink">Panah ←/→:</strong> Roll (Geser Kiri/Kanan)
                      </div>
                      <div>
                        <strong className="text-paper-ink">Q / E:</strong> Sudut Gimbal Kamera
                      </div>
                      <div>
                        <strong className="text-paper-ink">C / R:</strong> 4 Kamera · Reset Posisi
                      </div>
                    </div>
                  )}

                  {inputMode === "touch" && (
                    <p className="text-[11px] text-paper-muted leading-relaxed">
                      <strong>Dual Virtual Joystick</strong> tampil otomatis di layar sentuh: tuas
                      kiri untuk <strong>Throttle &amp; Yaw</strong>, tuas kanan untuk{" "}
                      <strong>Pitch &amp; Roll</strong>, serta tombol cepat untuk 4 Kamera, Gimbal,
                      dan Tandai Titik GPS.
                    </p>
                  )}

                  {inputMode === "gamepad" && (
                    <p className="text-[11px] text-paper-muted leading-relaxed">
                      {gamepadName ? (
                        <>
                          Terhubung: <strong className="text-emeraldNagari">{gamepadName}</strong>.
                          Gerakkan stik kiri (Throttle/Yaw) &amp; kanan (Pitch/Roll) untuk terbang.
                        </>
                      ) : (
                        <>
                          Hubungkan stik PS/Xbox atau remote drone USB (Radiomaster/TBS/DJI) lalu
                          gerakkan tuas — kendali otomatis aktif dengan kalibrasi expo.
                        </>
                      )}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] text-emeraldNagari font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Wind className="w-3 h-3" /> Audio Spasial Real-Time
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" /> FPV / Chase / Survei 90° / Orbit
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {phase === "paused" ? (
                  <button
                    type="button"
                    onClick={() => {
                      resetHover();
                      setPhase("flying");
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 text-xs font-bold text-paper-ink hover:bg-stone-100 transition"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset Posisi Hover
                  </button>
                ) : (
                  <div className="text-[11px] text-paper-muted">
                    Permukaan topografi halus skala 1:1 · Siklus waktu WIB aktual · Terbang bareng
                  </div>
                )}

                <button
                  type="button"
                  onClick={startFlight}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-songket-gold to-songket hover:from-tanahLiek hover:to-songket text-white font-bold text-sm shadow-lg transition-all hover:scale-[1.02]"
                >
                  <PlaneTakeoff className="w-4 h-4" />
                  {phase === "pre-flight" ? "Lepas Landas Sekarang" : "Lanjutkan Penerbangan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INLINE EDIT PILOT IDENTITY MODAL */}
      {editingIdentity && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#FAF9F6] text-paper-ink border border-songket/40 shadow-2xl overflow-hidden">
            <div className="bg-emeraldNagari px-5 py-3.5 text-white flex items-center justify-between">
              <div className="font-serif text-base font-bold">
                Ubah Identitas Pilot &amp; Drone
              </div>
              <button
                type="button"
                onClick={() => setEditingIdentity(false)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveIdentity} className="p-5 space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  Nama Pilot (tampil di langit bersama)
                </label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={editPilotName}
                  onChange={(e) => setEditPilotName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  Nomor Lambung Drone
                </label>
                <input
                  type="text"
                  required
                  maxLength={16}
                  value={editRegNo}
                  onChange={(e) => setEditRegNo(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm font-mono font-bold text-emeraldNagari"
                  placeholder="IVK-DRN-001"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingIdentity(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emeraldNagari text-white text-xs font-bold"
                >
                  <Save className="w-3.5 h-3.5" />
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MARK POINT FROM AIR MODAL (SAVES TO PRISMA NEON POSTGRESQL) */}
      {markModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FAF9F6] text-paper-ink border border-songket/40 shadow-2xl overflow-hidden">
            <div className="bg-emeraldNagari px-5 py-3.5 text-white flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
                  Pemetaan Udara Skala 1:1
                </div>
                <div className="font-serif text-lg font-bold">
                  Tandai Titik Lokasi dari Udara
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMarkModalOpen(false)}
                className="text-white/80 hover:text-white"
                aria-label="Tutup formulir tandai titik"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAerialPoint} className="p-5 space-y-3.5 text-sm">
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-tanahLiek flex items-center justify-between font-mono">
                <span>
                  GPS: {hud.lat.toFixed(5)}, {hud.lng.toFixed(5)}
                </span>
                <span className="font-bold">{Math.round(hud.groundElevMsl)} mdpl</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  Nama Titik / Lokasi *
                </label>
                <input
                  type="text"
                  required
                  value={pinForm.title}
                  onChange={(e) => setPinForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Panorama Sawah Jorong Guguak Tinggi"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    Kategori Pemetaan
                  </label>
                  <select
                    value={pinForm.category}
                    onChange={(e) =>
                      setPinForm((f) => ({ ...f, category: e.target.value as DroneCategory }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    Wilayah / Jorong
                  </label>
                  <input
                    type="text"
                    value={pinForm.jorong}
                    onChange={(e) => setPinForm((f) => ({ ...f, jorong: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-paper-ink mb-1">
                  Keterangan Lapangan *
                </label>
                <textarea
                  required
                  rows={3}
                  value={pinForm.description}
                  onChange={(e) => setPinForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Deskripsikan potensi wisata, usaha warga, lahan pertanian, atau kondisi rawan bencana di titik ini…"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    Nama Pelapor / Pilot
                  </label>
                  <input
                    type="text"
                    value={pinForm.reporterName}
                    onChange={(e) => setPinForm((f) => ({ ...f, reporterName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-paper-ink mb-1">
                    Nomor WhatsApp (Opsional)
                  </label>
                  <input
                    type="text"
                    value={pinForm.whatsapp}
                    onChange={(e) => setPinForm((f) => ({ ...f, whatsapp: e.target.value }))}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMarkModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-paper-ink"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPoint}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs font-bold disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingPoint ? "Menyimpan…" : "Simpan Titik Peta"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Toast */}
      {toastMsg && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-emeraldNagari text-white text-xs font-semibold shadow-2xl border border-amber-300/60 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
          {toastMsg}
        </div>
      )}
    </div>
  );

  return createPortal(simulatorContent, document.body);
}
