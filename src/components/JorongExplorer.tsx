"use client";

import { useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Users,
  Mountain,
  Compass,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import type { JorongItem } from "@/lib/seed-data";
import { buildGoogleMapsDirectionsUrl } from "@/lib/utils";
import { MinangCornerFrame, BatikTanahLiekPattern } from "./MinangHeritageOrnaments";

interface JorongExplorerProps {
  jorongs: JorongItem[];
}

export function JorongExplorer({ jorongs }: JorongExplorerProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    jorongs[0]?.slug || "guguak-randah"
  );

  const active =
    jorongs.find((j) => j.slug === selectedSlug) || jorongs[0];

  if (!active) return null;

  return (
    <section className="py-16 sm:py-20 bg-paper-warm border-y border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-songket font-bold mb-2">
              Penjelajah Wilayah Adat
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-paper-ink">
              Mengenal 3 Jorong di Guguak Tabek Sarojo
            </h2>
          </div>
          <p className="text-sm text-paper-muted max-w-md">
            Setiap jorong memiliki karakter geografis, kekuatan ekonomi lokal, dan fasilitas
            masyarakat yang saling melengkapi sebagai satu kesatuan nagari.
          </p>
        </div>

        {/* Selector Tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
          {jorongs.map((jorong, index) => {
            const isSelected = jorong.slug === active.slug;
            return (
              <button
                key={jorong.slug}
                type="button"
                onClick={() => setSelectedSlug(jorong.slug)}
                className={`text-left p-4 sm:p-5 rounded-xl border transition-all ${
                  isSelected
                    ? "bg-emeraldNagari text-white border-emeraldNagari shadow-md"
                    : "bg-paper border-stone-200 text-paper-ink hover:border-emeraldNagari/50 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-widest ${
                      isSelected ? "text-amber-300" : "text-songket"
                    }`}
                  >
                    Jorong 0{index + 1}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      isSelected ? "text-emerald-200" : "text-paper-muted"
                    }`}
                  >
                    {jorong.elevation}
                  </span>
                </div>
                <div className="font-serif text-lg font-bold leading-snug">
                  {jorong.name}
                </div>
                <div
                  className={`text-xs mt-1 line-clamp-2 ${
                    isSelected ? "text-stone-200" : "text-paper-muted"
                  }`}
                >
                  {jorong.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Detailed Editorial Card with Ukiran Tiang Corner Frame */}
        <div className="relative bg-paper border border-songket/35 rounded-2xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
          <MinangCornerFrame color="#B45309" size={30} />
          <div className="lg:col-span-5 relative min-h-[280px] sm:min-h-[340px]">
            <img
              src={active.imageUrl}
              alt={active.name}
              className="w-full h-full object-cover absolute inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-paper-ink/80 via-paper-ink/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <span className="inline-block px-2.5 py-1 rounded-md bg-songket/90 text-[11px] font-semibold uppercase tracking-wider mb-2">
                {active.focusArea}
              </span>
              <h3 className="font-serif text-2xl font-bold">{active.name}</h3>
              <p className="text-xs text-stone-200 mt-0.5">{active.headName}</p>
            </div>
          </div>

          <div className="relative lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6 overflow-hidden">
            <BatikTanahLiekPattern
              id="jorong-batik-bg"
              tone="tanah"
              opacity={0.055}
              className="absolute inset-0"
            />
            <div className="relative z-10 space-y-4">
              {/* Quick metrics */}
              <div className="grid grid-cols-3 gap-3 pb-4 border-b border-stone-200">
                <div>
                  <div className="text-[11px] text-paper-muted flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emeraldNagari" />
                    Penduduk
                  </div>
                  <div className="font-serif text-lg font-bold text-paper-ink mt-0.5">
                    ±{active.population.toLocaleString("id-ID")} jiwa
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-paper-muted flex items-center gap-1">
                    <Mountain className="w-3.5 h-3.5 text-songket" />
                    Ketinggian
                  </div>
                  <div className="font-serif text-lg font-bold text-paper-ink mt-0.5">
                    {active.elevation}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-paper-muted flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5 text-marawa" />
                    Koordinat
                  </div>
                  <div className="font-mono text-xs font-semibold text-paper-ink mt-1.5">
                    {active.lat.toFixed(4)}, {active.lng.toFixed(4)}
                  </div>
                </div>
              </div>

              <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
                {active.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emeraldNagari mb-2.5">
                    Potensi & Keunggulan Utama
                  </h4>
                  <ul className="space-y-2">
                    {active.highlights.map((hl) => (
                      <li
                        key={hl}
                        className="flex items-start gap-2 text-xs sm:text-sm text-stone-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emeraldNagari shrink-0 mt-0.5" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-songket mb-2.5">
                    Titik Penting & Penanda Jorong
                  </h4>
                  <ul className="space-y-2">
                    {active.keyLandmarks.map((lm) => (
                      <li
                        key={lm}
                        className="flex items-start gap-2 text-xs sm:text-sm text-stone-700"
                      >
                        <MapPin className="w-4 h-4 text-songket shrink-0 mt-0.5" />
                        <span>{lm}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3 pt-4 border-t border-stone-200">
              <Link
                href="/peta"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emeraldNagari hover:bg-emeraldNagari-light text-white text-sm font-semibold transition-colors"
              >
                Lihat di Peta Interaktif
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={buildGoogleMapsDirectionsUrl(active.lat, active.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-paper-ink text-sm font-medium transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-songket" />
                Arahkan via Google Maps
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
