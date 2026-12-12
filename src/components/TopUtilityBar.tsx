"use client";

import { useEffect, useState } from "react";
import { CloudSun, Wind, Clock, ArrowUpRight, Sparkles } from "lucide-react";

interface WeatherData {
  temperature: number;
  humidity: number;
  windSpeed: number;
  condition: string;
  aqi: number;
  pm25: number;
  aqiLabel: string;
  aqiTone: "good" | "moderate" | "poor";
}

export function TopUtilityBar() {
  const [wibTime, setWibTime] = useState<string>("");
  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZone: "Asia/Jakarta",
      }).format(now);
      setWibTime(`${formatted} WIB`);
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/weather")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.temperature === "number") {
          setWeather(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-emeraldNagari text-stone-100 text-xs border-b border-emeraldNagari-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-stone-100/95 font-medium">
            <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span suppressHydrationWarning>
              {wibTime || "Waktu Indonesia Barat (WIB)"}
            </span>
          </span>

          <span className="hidden sm:inline text-emerald-700">|</span>

          <span className="inline-flex items-center gap-2 text-stone-100/90">
            <CloudSun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            {weather ? (
              <span>
                Guguak Tabek Sarojo: <strong className="text-white">{weather.temperature}°C</strong>{" "}
                · {weather.condition}
              </span>
            ) : (
              <span>Memuat cuaca aktual Guguak Tabek Sarojo…</span>
            )}
          </span>

          {weather && (
            <span className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emeraldNagari-dark/80 border border-emerald-700/60 text-[11px]">
              <Wind className="w-3 h-3 text-emerald-300" />
              <span>
                Udara: <strong className="text-emerald-200">{weather.aqiLabel}</strong> (AQI{" "}
                {weather.aqi})
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-amber-200/90">
            <Sparkles className="w-3 h-3" />
            KKN-PPM UGM 2027 · Tapak Koto
          </span>
          <a
            href="https://tapakkoto.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-amber-200 hover:text-white transition-colors underline underline-offset-4 decoration-amber-300/60"
          >
            Portal Kecamatan Tapak Koto
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
