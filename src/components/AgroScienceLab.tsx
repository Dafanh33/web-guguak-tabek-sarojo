"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Droplets,
  FlaskConical,
  Bug,
  Calculator,
  Play,
  Pause,
  RotateCcw,
  ThermometerSun,
  CloudRain,
  Mountain,
  ArrowRight,
  Leaf,
  CheckCircle2,
  Sprout,
} from "lucide-react";
import type {
  AgroPestGuide,
  AgroPhaseGuide,
  AgroZoneItem,
} from "@/lib/seed-data";
import { formatRupiah } from "@/lib/utils";
import { BatikTanahLiekPattern, MinangCornerFrame } from "./MinangHeritageOrnaments";

interface LiveWeather {
  temperature: number;
  humidity: number;
  precipitation: number;
  windSpeed: number;
  elevation: number;
  condition: string;
}

type ScienceTab = "fisika" | "kimia" | "biologi" | "matematika";
type AnatomyPart = "kanopi" | "buah" | "akar" | "humus" | "lereng";

const ANATOMY_DETAILS: Record<
  AnatomyPart,
  { title: string; role: string; tip: string }
> = {
  kanopi: {
    title: "Tajuk Daun & Stomata",
    role: "Pusat fotosintesis yang menangkap radiasi matahari pegunungan dan mengatur transpirasi air melalui stomata sesuai suhu serta kelembapan udara.",
    tip: "Semprotkan Pupuk Organik Cair (POC) pada pagi hari pukul 06.30–08.30 WIB saat stomata terbuka optimal.",
  },
  buah: {
    title: "Batang, Bunga & Buah",
    role: "Jalur transportasi xilem/floem penyalur unsur hara Kalium (K) dan Fosfor (P) untuk pembentukan bunga, pengisian buah, serta cita rasa hasil panen.",
    tip: "Hindari kelebihan Nitrogen pada fase generatif agar bunga tidak rontok dan ketahanan terhadap jamur meningkat.",
  },
  akar: {
    title: "Sistem Akar & Simbiosis Mikoriza",
    role: "Menyerap air dan ion hara sekaligus bersimbiosis dengan mikoriza serta bakteri pengurai untuk memperluas jangkauan serapan Fosfor alami.",
    tip: "Gunakan dekomposer hayati Trichoderma & kompos matang di perakaran untuk mencegah layu dan busuk akar.",
  },
  humus: {
    title: "Lapisan Topsoil Humus Andosol",
    role: "Tanah vulkanik Gunung Singgalang yang kaya bahan organik, gembur, berpori tinggi, dan menyimpan cadangan air serta hara bagi tanaman.",
    tip: "Tutup permukaan dengan mulsa daun kering 5–8 cm untuk menjaga kelembapan dan menekan erosi percik hujan.",
  },
  lereng: {
    title: "Subsoil, Air Tanah & Tata Kemiringan",
    role: "Mengatur infiltrasi air hujan menuju akuifer bawah tanah agar tidak berubah menjadi limpasan permukaan (runoff) pemicu longsor atau galodo.",
    tip: "Buat rorak atau terasering searah kontur agar air meresap perlahan di lereng Guguak Tinggi.",
  },
};

export function AgroScienceLab({ zone }: { zone: AgroZoneItem }) {
  const [activeTab, setActiveTab] = useState<ScienceTab>("fisika");
  const [selectedPart, setSelectedPart] = useState<AnatomyPart>("akar");

  // Live weather linked to clicked AgroZone GPS
  const [weather, setWeather] = useState<LiveWeather>({
    temperature: 23,
    humidity: 78,
    precipitation: 1.2,
    windSpeed: 6,
    elevation: Math.round((zone.elevationMin + zone.elevationMax) / 2),
    condition: "Sejuk Berawan",
  });

  // Physics sliders
  const [slopeDeg, setSlopeDeg] = useState<number>(zone.slopeDeg);
  const [rainIntensity, setRainIntensity] = useState<number>(18); // mm/jam

  // Chemistry slider
  const [soilPh, setSoilPh] = useState<number>(zone.soilPh);

  // Math Agronomy sliders
  const [areaM2, setAreaM2] = useState<number>(2500); // 0.25 ha default
  const [rowCm, setRowCm] = useState<number>(zone.spacingRowCm);
  const [colCm, setColCm] = useState<number>(zone.spacingColCm);

  // Lifecycle Animation Player (Day 0 -> cycleDays)
  const [day, setDay] = useState<number>(Math.round(zone.cycleDays * 0.45));
  const [playing, setPlaying] = useState<boolean>(false);

  // Sync defaults when selected zone changes
  useEffect(() => {
    setSlopeDeg(zone.slopeDeg);
    setSoilPh(zone.soilPh);
    setRowCm(zone.spacingRowCm);
    setColCm(zone.spacingColCm);
    setDay(Math.round(zone.cycleDays * 0.45));
    setPlaying(false);

    let active = true;
    fetch(`/api/weather?lat=${zone.centerLat}&lng=${zone.centerLng}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active || !d) return;
        setWeather({
          temperature: Number(d.temperature ?? 23),
          humidity: Number(d.humidity ?? 78),
          precipitation: Number(d.precipitation ?? 0.8),
          windSpeed: Number(d.windSpeed ?? 6),
          elevation: Number(
            d.elevation ?? Math.round((zone.elevationMin + zone.elevationMax) / 2)
          ),
          condition: String(d.condition ?? "Sejuk Berawan"),
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [zone]);

  // Animation loop
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setDay((prev) => {
        if (prev >= zone.cycleDays) {
          setPlaying(false);
          return zone.cycleDays;
        }
        return prev + Math.max(1, Math.round(zone.cycleDays / 90));
      });
    }, 110);
    return () => clearInterval(timer);
  }, [playing, zone.cycleDays]);

  const pests: AgroPestGuide[] = useMemo(() => {
    try {
      return JSON.parse(zone.pestsJson);
    } catch {
      return [];
    }
  }, [zone.pestsJson]);

  const phases: AgroPhaseGuide[] = useMemo(() => {
    try {
      return JSON.parse(zone.phasesJson);
    } catch {
      return [];
    }
  }, [zone.phasesJson]);

  const progress = Math.min(1, Math.max(0, day / Math.max(1, zone.cycleDays)));
  const currentPhaseIdx =
    progress < 0.23 ? 0 : progress < 0.56 ? 1 : progress < 0.84 ? 2 : 3;
  const activePhase = phases[currentPhaseIdx];

  // Physics calculations (Andosol volcanic slope model)
  const porosityPct = Math.min(68, Math.round(52 + zone.organicMatter * 2.4));
  const infiltrationMmH = Math.max(
    8,
    Math.round((porosityPct * 0.65) - slopeDeg * 0.45 + 14)
  );
  const runoffMmH = Math.max(0, Number((rainIntensity - infiltrationMmH * 0.55).toFixed(1)));
  const et0 = Number(
    (
      0.0023 *
      (weather.temperature + 17.8) *
      Math.max(1.2, (100 - weather.humidity) * 0.08) *
      2.6
    ).toFixed(1)
  );
  const erosionRisk =
    runoffMmH > 12 || slopeDeg > 22
      ? { label: "Tinggi — Wajib Terasering & Rorak", color: "text-marawa bg-marawa-light border-red-200" }
      : runoffMmH > 4 || slopeDeg > 12
      ? { label: "Sedang — Gunakan Mulsa & Sabuk Vegetasi", color: "text-songket bg-songket-light border-amber-200" }
      : { label: "Rendah — Infiltrasi Tanah Stabil", color: "text-emeraldNagari bg-emeraldNagari-soft border-emerald-200" };

  // Chemistry calculations (pH -> N, P, K availability curve)
  const phDist = Math.abs(soilPh - 6.3);
  const availN = Math.round(Math.max(35, 100 - phDist * 24));
  const availP = Math.round(Math.max(25, 100 - Math.abs(soilPh - 6.5) * 32));
  const availK = Math.round(Math.max(40, 100 - phDist * 20));
  const ktk = Number((18 + zone.organicMatter * 3.8).toFixed(1));
  const limeDoseTonHa = soilPh < 5.8 ? Number(((5.8 - soilPh) * 2.2).toFixed(1)) : 0;
  const pocDoseLHa = Math.round(45 + (5 - Math.min(5, zone.organicMatter)) * 12);

  // Math Agronomy Calculator
  const plantPop = Math.max(
    1,
    Math.floor(areaM2 / ((rowCm / 100) * (colCm / 100)))
  );
  const pocTotalL = Math.round((areaM2 / 10000) * pocDoseLHa);
  const compostKg = Math.round((areaM2 / 10000) * 12000);
  const harvestKg = Math.round(plantPop * zone.yieldPerPlantKg);
  const harvestTon = (harvestKg / 1000).toFixed(2);
  const totalCost = Math.round((areaM2 / 10000) * zone.costPerHa);
  const grossRevenue = harvestKg * zone.pricePerKg;
  const netProfit = grossRevenue - totalCost;
  const bepKg = Math.ceil(totalCost / Math.max(1, zone.pricePerKg));
  const bepPrice = Math.ceil(totalCost / Math.max(1, harvestKg));

  // Animated Plant SVG dimensions synced to lifecycle progress
  const stemHeight = 22 + progress * 92;
  const rootDepth = 16 + progress * 68;
  const canopyScale = 0.25 + progress * 0.9;
  const showFlowers = progress >= 0.56 && progress < 0.85;
  const showFruits = progress >= 0.72;

  return (
    <div className="relative bg-white border-2 border-songket/35 rounded-2xl shadow-sm overflow-hidden">
      <MinangCornerFrame color="#064E3B" size={26} />
      <BatikTanahLiekPattern
        id="agro-lab-batik"
        tone="emerald"
        opacity={0.04}
        className="absolute inset-0"
      />

      <div className="relative z-10 p-5 sm:p-7 space-y-6">
        {/* Zone Header & Live Weather Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-200">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-songket">
              Lab Simulasi Ekosistem Pertanian · {zone.jorong}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-paper-ink mt-0.5">
              {zone.name}
            </h2>
            <p className="text-xs sm:text-sm text-paper-muted mt-1">
              Komoditas: <strong className="text-emeraldNagari">{zone.commodity}</strong> ·{" "}
              {zone.soilType} · Luas Zona ±{zone.areaHectares} ha
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-paper-warm border border-stone-200 inline-flex items-center gap-1.5">
              <ThermometerSun className="w-4 h-4 text-songket" />
              <span>
                <strong>{weather.temperature}°C</strong> ({weather.condition})
              </span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-paper-warm border border-stone-200 inline-flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-emeraldNagari" />
              <span>RH <strong>{weather.humidity}%</strong></span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-paper-warm border border-stone-200 inline-flex items-center gap-1.5">
              <CloudRain className="w-4 h-4 text-sky-700" />
              <span>Hujan <strong>{weather.precipitation} mm</strong></span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-emeraldNagari text-amber-200 inline-flex items-center gap-1.5 font-semibold">
              <Mountain className="w-4 h-4" />
              <span>{weather.elevation} mdpl</span>
            </div>
          </div>
        </div>

        {/* Main Split: Interactive Anatomy Cross-Section + 4 Science Tabs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Interactive Soil & Crop Anatomy Explorer SVG */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl overflow-hidden border border-stone-300 bg-[#E9F1EC]">
              <svg
                viewBox="0 0 420 340"
                className="w-full h-auto block"
                role="img"
                aria-label="Penampang interaktif anatomi lahan dan tanaman"
              >
                {/* Sky & Singgalang mountain backdrop */}
                <defs>
                  <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D7EAE0" />
                    <stop offset="100%" stopColor="#FAF9F6" />
                  </linearGradient>
                  <linearGradient id="topsoilGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#451A03" />
                    <stop offset="100%" stopColor="#78350F" />
                  </linearGradient>
                  <linearGradient id="subsoilGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#92400E" />
                    <stop offset="100%" stopColor="#5C2D12" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="420" height="190" fill="url(#skyGrad)" />
                {/* Mount Singgalang silhouette */}
                <path
                  d="M0 190 L85 110 L145 142 L225 78 L310 148 L365 118 L420 190 Z"
                  fill="#064E3B"
                  fillOpacity="0.12"
                />
                {/* Rain droplets visual synced with physics rainfall slider */}
                {rainIntensity > 10 &&
                  [55, 115, 175, 255, 325, 375].map((rx, i) => (
                    <line
                      key={rx}
                      x1={rx}
                      y1={18 + (i % 2) * 18}
                      x2={rx - 6}
                      y2={42 + (i % 2) * 18}
                      stroke="#0369A1"
                      strokeWidth="1.6"
                      strokeOpacity={Math.min(0.65, rainIntensity / 50)}
                      strokeLinecap="round"
                    />
                  ))}
                {/* Sun */}
                <circle cx="362" cy="48" r="20" fill="#D97706" fillOpacity="0.85" />

                {/* Soil layers */}
                <rect x="0" y="185" width="420" height="58" fill="url(#topsoilGrad)" />
                <rect x="0" y="243" width="420" height="55" fill="url(#subsoilGrad)" />
                <rect x="0" y="298" width="420" height="42" fill="#292524" />
                {/* Bedrock/groundwater band */}
                <path
                  d="M0 315 Q105 305, 210 316 T420 312 L420 340 L0 340 Z"
                  fill="#0EA5E9"
                  fillOpacity="0.28"
                />
                {/* Soil texture dots & mycorrhiza glow */}
                {[42, 96, 152, 268, 325, 372].map((dx, i) => (
                  <circle
                    key={dx}
                    cx={dx}
                    cy={205 + (i % 3) * 10}
                    r={2.5}
                    fill="#FDE68A"
                    fillOpacity="0.35"
                  />
                ))}

                {/* Interactive Animated Root System */}
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedPart("akar")}
                >
                  <path
                    d={`M210 185 Q204 ${185 + rootDepth * 0.4}, ${196 - rootDepth * 0.45} ${185 + rootDepth * 0.72}`}
                    fill="none"
                    stroke="#FDE68A"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M210 185 Q218 ${185 + rootDepth * 0.35}, ${228 + rootDepth * 0.5} ${185 + rootDepth * 0.7}`}
                    fill="none"
                    stroke="#FDE68A"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M210 185 L210 ${185 + rootDepth * 0.92}`}
                    fill="none"
                    stroke="#FEF3C7"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M205 ${185 + rootDepth * 0.4} L${175 - rootDepth * 0.25} ${185 + rootDepth * 0.55}`}
                    fill="none"
                    stroke="#FCD34D"
                    strokeWidth="1.6"
                    strokeOpacity="0.8"
                  />
                  <path
                    d={`M215 ${185 + rootDepth * 0.4} L${245 + rootDepth * 0.25} ${185 + rootDepth * 0.55}`}
                    fill="none"
                    stroke="#FCD34D"
                    strokeWidth="1.6"
                    strokeOpacity="0.8"
                  />
                </g>

                {/* Animated Plant Stem, Canopy, Flowers & Fruits */}
                <g className="cursor-pointer" onClick={() => setSelectedPart("buah")}>
                  <rect
                    x={206}
                    y={185 - stemHeight}
                    width={8}
                    height={stemHeight}
                    rx={4}
                    fill="#3F6212"
                  />
                </g>

                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedPart("kanopi")}
                  transform={`translate(210, ${185 - stemHeight}) scale(${canopyScale})`}
                >
                  <ellipse cx="-26" cy="8" rx="30" ry="16" transform="rotate(-24 -26 8)" fill="#065F46" />
                  <ellipse cx="26" cy="8" rx="30" ry="16" transform="rotate(24 26 8)" fill="#064E3B" />
                  <ellipse cx="0" cy="-14" rx="28" ry="20" fill="#047857" />
                  <ellipse cx="-16" cy="-6" rx="18" ry="12" fill="#10B981" fillOpacity="0.7" />
                  <ellipse cx="16" cy="-6" rx="18" ry="12" fill="#059669" fillOpacity="0.7" />
                </g>

                {showFlowers && (
                  <g className="cursor-pointer" onClick={() => setSelectedPart("buah")}>
                    {[-22, 0, 22].map((ox) => (
                      <circle
                        key={ox}
                        cx={210 + ox}
                        cy={182 - stemHeight + Math.abs(ox) * 0.3}
                        r={4.2}
                        fill="#FEF3C7"
                        stroke="#D97706"
                        strokeWidth="1"
                      />
                    ))}
                  </g>
                )}

                {showFruits && (
                  <g className="cursor-pointer" onClick={() => setSelectedPart("buah")}>
                    {[
                      [-24, 6],
                      [20, 8],
                      [-10, -4],
                      [12, -2],
                      [0, 14],
                    ].map(([ox, oy], idx) => (
                      <circle
                        key={idx}
                        cx={210 + ox}
                        cy={185 - stemHeight + oy}
                        r={5.2}
                        fill={progress > 0.88 ? "#991B1B" : "#D97706"}
                        stroke="#FAF9F6"
                        strokeWidth="1.2"
                      />
                    ))}
                  </g>
                )}

                {/* Clickable Layer Labels */}
                <text x="12" y="205" fill="#FEF3C7" fontSize="10" fontWeight="700" className="cursor-pointer" onClick={() => setSelectedPart("humus")}>
                  Humus Andosol ({zone.organicMatter}% C-Organik)
                </text>
                <text x="12" y="264" fill="#FED7AA" fontSize="10" fontWeight="700" className="cursor-pointer" onClick={() => setSelectedPart("lereng")}>
                  Subsoil &amp; Infiltrasi (Lereng {slopeDeg}°)
                </text>
                <text x="12" y="328" fill="#E0F2FE" fontSize="10" fontWeight="700" className="cursor-pointer" onClick={() => setSelectedPart("lereng")}>
                  Akuifer Air Tanah · Porositas {porosityPct}%
                </text>

                {/* Clickable Hotspot Pins */}
                {(
                  [
                    { id: "kanopi", x: 248, y: 185 - stemHeight - 6, label: "1" },
                    { id: "buah", x: 186, y: 185 - stemHeight + 16, label: "2" },
                    { id: "akar", x: 248, y: 215, label: "3" },
                    { id: "humus", x: 120, y: 222, label: "4" },
                    { id: "lereng", x: 310, y: 276, label: "5" },
                  ] as Array<{ id: AnatomyPart; x: number; y: number; label: string }>
                ).map((pin) => {
                  const active = selectedPart === pin.id;
                  return (
                    <g
                      key={pin.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedPart(pin.id)}
                    >
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={active ? 11 : 9}
                        fill={active ? "#D97706" : "#064E3B"}
                        stroke="#FAF9F6"
                        strokeWidth="2"
                      />
                      <text
                        x={pin.x}
                        y={pin.y + 3.5}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="10"
                        fontWeight="800"
                      >
                        {pin.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected Anatomy Part Explanation Card */}
            <div className="p-4 rounded-xl bg-paper-warm border border-songket/30 space-y-1.5">
              <div className="flex flex-wrap gap-1.5 mb-2">
                {(Object.keys(ANATOMY_DETAILS) as AnatomyPart[]).map((key, i) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedPart(key)}
                    className={`text-[11px] px-2.5 py-1 rounded-full font-semibold border transition-colors ${
                      selectedPart === key
                        ? "bg-emeraldNagari text-white border-emeraldNagari"
                        : "bg-white text-stone-700 border-stone-200 hover:border-songket"
                    }`}
                  >
                    {i + 1}. {key === "kanopi" ? "Daun" : key === "buah" ? "Buah" : key === "akar" ? "Akar" : key === "humus" ? "Humus" : "Lereng"}
                  </button>
                ))}
              </div>
              <h3 className="font-serif font-bold text-base text-paper-ink">
                {ANATOMY_DETAILS[selectedPart].title}
              </h3>
              <p className="text-xs text-stone-700 leading-relaxed">
                {ANATOMY_DETAILS[selectedPart].role}
              </p>
              <p className="text-xs text-emeraldNagari font-medium pt-1">
                Praktik Baik: {ANATOMY_DETAILS[selectedPart].tip}
              </p>
            </div>
          </div>

          {/* RIGHT: 4 Integrated Science Tabs */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: "fisika", label: "Fisika Tanah", Icon: Droplets },
                  { id: "kimia", label: "Kimia & pH", Icon: FlaskConical },
                  { id: "biologi", label: "Biologi & Hama", Icon: Bug },
                  { id: "matematika", label: "Kalkulator Panen", Icon: Calculator },
                ] as Array<{ id: ScienceTab; label: string; Icon: typeof Droplets }>
              ).map(({ id, label, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                      active
                        ? "bg-emeraldNagari text-white border-emeraldNagari shadow-sm"
                        : "bg-paper text-stone-700 border-stone-200 hover:border-songket"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: FISIKA TANAH & IKLIM MIKRO */}
            {activeTab === "fisika" && (
              <div className="p-5 rounded-2xl bg-paper border border-stone-200 space-y-4">
                <h3 className="font-serif text-xl font-bold text-paper-ink">
                  Fisika Tanah Vulkanik &amp; Iklim Mikro
                </h3>
                <p className="text-xs sm:text-sm text-paper-muted">
                  Geser kemiringan lereng dan intensitas hujan untuk mengamati daya serap tanah
                  andosol Singgalang serta risiko aliran permukaan pemicu erosi.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block text-xs space-y-1.5">
                    <div className="flex justify-between font-semibold">
                      <span>Kemiringan Lereng</span>
                      <span className="text-songket font-mono">{slopeDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={35}
                      value={slopeDeg}
                      onChange={(e) => setSlopeDeg(Number(e.target.value))}
                      className="w-full accent-emeraldNagari"
                    />
                  </label>

                  <label className="block text-xs space-y-1.5">
                    <div className="flex justify-between font-semibold">
                      <span>Intensitas Hujan</span>
                      <span className="text-sky-700 font-mono">{rainIntensity} mm/jam</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={50}
                      value={rainIntensity}
                      onChange={(e) => setRainIntensity(Number(e.target.value))}
                      className="w-full accent-sky-700"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-[10px] uppercase text-paper-muted">Porositas</div>
                    <div className="font-serif text-xl font-bold text-emeraldNagari">{porosityPct}%</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-[10px] uppercase text-paper-muted">Infiltrasi</div>
                    <div className="font-serif text-xl font-bold text-sky-700">{infiltrationMmH} mm/j</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-[10px] uppercase text-paper-muted">Limpasan</div>
                    <div className="font-serif text-xl font-bold text-tanahLiek">{runoffMmH} mm/j</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-[10px] uppercase text-paper-muted">Evapotranspirasi</div>
                    <div className="font-serif text-xl font-bold text-songket">{et0} mm/hr</div>
                  </div>
                </div>

                <div className={`p-3.5 rounded-xl border text-xs font-semibold ${erosionRisk.color}`}>
                  Status Risiko Erosi Lereng: {erosionRisk.label} · Curah hujan optimal komoditas:{" "}
                  {zone.rainfallOptimal}.
                </div>
              </div>
            )}

            {/* TAB 2: KIMIA TANAH & NUTRISI */}
            {activeTab === "kimia" && (
              <div className="p-5 rounded-2xl bg-paper border border-stone-200 space-y-4">
                <h3 className="font-serif text-xl font-bold text-paper-ink">
                  Kimia Tanah, pH &amp; Ketersediaan Hara (N, P, K)
                </h3>

                <label className="block text-xs space-y-1.5">
                  <div className="flex justify-between font-semibold">
                    <span>Derajat Keasaman Tanah (pH)</span>
                    <span className="font-mono text-emeraldNagari text-sm">pH {soilPh.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={4.2}
                    max={8.0}
                    step={0.1}
                    value={soilPh}
                    onChange={(e) => setSoilPh(Number(e.target.value))}
                    className="w-full accent-songket"
                  />
                  <div className="flex justify-between text-[10px] text-paper-muted">
                    <span>4.2 (Sangat Masam)</span>
                    <span>6.0–6.8 (Ideal)</span>
                    <span>8.0 (Basa)</span>
                  </div>
                </label>

                <div className="space-y-2.5">
                  {[
                    { name: "Nitrogen (N) — Daun & Batang", val: availN, color: "bg-emeraldNagari" },
                    { name: "Fosfor (P) — Akar & Bunga", val: availP, color: "bg-songket" },
                    { name: "Kalium (K) — Buah & Daya Tahan", val: availK, color: "bg-tanahLiek" },
                  ].map((item) => (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span>{item.name}</span>
                        <span>{item.val}% tersedia</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${item.color}`}
                          style={{ width: `${item.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">KTK Tanah</div>
                    <div className="font-serif text-lg font-bold text-paper-ink">{ktk} cmol/kg</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">Rekomendasi Dolomit</div>
                    <div className="font-serif text-lg font-bold text-tanahLiek">
                      {limeDoseTonHa > 0 ? `${limeDoseTonHa} ton/ha` : "Tidak Perlu"}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">Kebutuhan POC</div>
                    <div className="font-serif text-lg font-bold text-emeraldNagari">
                      {pocDoseLHa} L / ha
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: BIOLOGI & PENGENDALIAN HAYATI */}
            {activeTab === "biologi" && (
              <div className="p-5 rounded-2xl bg-paper border border-stone-200 space-y-4">
                <h3 className="font-serif text-xl font-bold text-paper-ink">
                  Biologi Tanaman, Mikoriza &amp; Pengendalian Hayati
                </h3>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  Klik titik bernomor <strong>1–5</strong> pada penampang tanaman di sebelah kiri
                  untuk mempelajari fungsi fisiologis setiap organ dan peran mikroorganisme tanah
                  andosol.
                </p>

                <div className="space-y-3">
                  {pests.map((pest) => (
                    <div
                      key={pest.name}
                      className="p-4 rounded-xl bg-white border border-stone-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif font-bold text-sm text-paper-ink">
                          {pest.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-marawa-light text-marawa text-[10px] font-bold">
                          {pest.type}
                        </span>
                      </div>
                      <p className="text-xs text-stone-600">
                        <strong>Gejala:</strong> {pest.symptom}
                      </p>
                      <p className="text-xs text-emeraldNagari font-medium">
                        <strong>Pengendalian Ramah Lingkungan:</strong> {pest.ecoControl}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: MATEMATIKA AGRONOMI & KALKULATOR PANEN */}
            {activeTab === "matematika" && (
              <div className="p-5 rounded-2xl bg-paper border border-stone-200 space-y-4">
                <h3 className="font-serif text-xl font-bold text-paper-ink">
                  Kalkulator Agronomi &amp; Proyeksi Usaha Tani
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block text-xs space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>Luas Lahan</span>
                      <span className="font-mono text-emeraldNagari">
                        {areaM2.toLocaleString("id-ID")} m² ({(areaM2 / 10000).toFixed(2)} ha)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={500}
                      max={20000}
                      step={250}
                      value={areaM2}
                      onChange={(e) => setAreaM2(Number(e.target.value))}
                      className="w-full accent-emeraldNagari"
                    />
                  </label>

                  <label className="block text-xs space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>Jarak Baris</span>
                      <span className="font-mono text-songket">{rowCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={300}
                      step={5}
                      value={rowCm}
                      onChange={(e) => setRowCm(Number(e.target.value))}
                      className="w-full accent-songket"
                    />
                  </label>

                  <label className="block text-xs space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>Jarak Kolom</span>
                      <span className="font-mono text-tanahLiek">{colCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={250}
                      step={5}
                      value={colCm}
                      onChange={(e) => setColCm(Number(e.target.value))}
                      className="w-full accent-tanahLiek"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">Populasi Bibit</div>
                    <div className="font-serif text-lg font-bold text-paper-ink">
                      {plantPop.toLocaleString("id-ID")} btg
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">Kebutuhan POC / Kompos</div>
                    <div className="font-serif text-lg font-bold text-emeraldNagari">
                      {pocTotalL} L / {(compostKg / 1000).toFixed(1)} t
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">Estimasi Panen</div>
                    <div className="font-serif text-lg font-bold text-songket">
                      {harvestTon} ton
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">Titik Impas (BEP)</div>
                    <div className="font-serif text-base font-bold text-tanahLiek">
                      {bepKg.toLocaleString("id-ID")} kg ({formatRupiah(bepPrice)}/kg)
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-stone-200">
                    <div className="text-paper-muted">Biaya Produksi</div>
                    <div className="font-serif text-base font-bold text-paper-ink">
                      {formatRupiah(totalCost)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emeraldNagari text-white">
                    <div className="text-emerald-200">Proyeksi Laba Bersih</div>
                    <div className="font-serif text-lg font-bold text-amber-300">
                      {formatRupiah(Math.max(0, netProfit))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM: Timeline Lifecycle Animation Player */}
        <div className="pt-6 border-t border-stone-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-emeraldNagari flex items-center gap-1.5">
                <Sprout className="w-4 h-4" />
                Simulasi Animasi Siklus Hidup Tanaman (Hari 0 → Pascapanen)
              </div>
              <h3 className="font-serif text-xl font-bold text-paper-ink">
                Hari ke-{day} dari {zone.cycleDays} Hari{" "}
                {activePhase ? `· Fase ${activePhase.phase}: ${activePhase.title}` : ""}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (day >= zone.cycleDays) setDay(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-xs font-semibold"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {playing ? "Jeda Animasi" : "Putar Siklus"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setDay(0);
                }}
                className="p-2 rounded-lg border border-stone-300 bg-paper hover:bg-stone-100 text-paper-ink"
                title="Ulangi dari Hari ke-0"
                aria-label="Ulangi siklus"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={zone.cycleDays}
            value={day}
            onChange={(e) => {
              setPlaying(false);
              setDay(Number(e.target.value));
            }}
            className="w-full accent-songket"
          />

          {/* 4 Phase Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {phases.map((ph, idx) => {
              const active = idx === currentPhaseIdx;
              return (
                <button
                  key={ph.phase}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    const targetFrac = [0.1, 0.4, 0.7, 0.94][idx] ?? 0.5;
                    setDay(Math.round(zone.cycleDays * targetFrac));
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    active
                      ? "bg-emeraldNagari text-white border-emeraldNagari shadow-sm"
                      : "bg-paper border-stone-200 text-paper-ink hover:border-songket"
                  }`}
                >
                  <div className={`text-[10px] font-bold uppercase tracking-wider ${active ? "text-amber-300" : "text-songket"}`}>
                    Fase {ph.phase} · {ph.dayRange}
                  </div>
                  <div className="font-serif font-bold text-sm mt-0.5 leading-snug">
                    {ph.title}
                  </div>
                </button>
              );
            })}
          </div>

          {activePhase && (
            <div className="p-5 rounded-2xl bg-paper-warm border border-songket/30 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-8 space-y-2.5">
                <p className="text-sm text-stone-700 leading-relaxed">
                  {activePhase.summary}
                </p>
                <ul className="space-y-1.5 text-xs text-stone-700">
                  {activePhase.actions.map((act) => (
                    <li key={act} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emeraldNagari shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-4 space-y-3">
                <div className="p-3.5 rounded-xl bg-white border border-stone-200 text-xs space-y-1">
                  <div className="font-bold text-emeraldNagari inline-flex items-center gap-1">
                    <Leaf className="w-3.5 h-3.5" />
                    Panduan POC &amp; Perawatan
                  </div>
                  <p className="text-stone-700 leading-relaxed">{activePhase.pocTip}</p>
                </div>

                {activePhase.phase === 4 && zone.linkedUmkmSlug && (
                  <Link
                    href={`/umkm/${zone.linkedUmkmSlug}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-songket hover:bg-tanahLiek text-white text-xs font-semibold transition-colors"
                  >
                    {activePhase.hilirisasiLinkLabel || "Lihat Hilirisasi di Etalase UMKM"}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
