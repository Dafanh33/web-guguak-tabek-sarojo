import { NextRequest, NextResponse } from "next/server";

const WMO_LABELS: Record<number, string> = {
  0: "Cerah",
  1: "Cerah Berawan",
  2: "Berawan Sebagian",
  3: "Mendung",
  45: "Berkabut",
  48: "Kabut Pegunungan",
  51: "Gerimis Ringan",
  53: "Gerimis Sedang",
  55: "Gerimis Lebat",
  61: "Hujan Ringan",
  63: "Hujan Sedang",
  65: "Hujan Lebat",
  80: "Hujan Lokal Ringan",
  81: "Hujan Lokal Sedang",
  82: "Hujan Deras",
  95: "Hujan Petir",
  96: "Hujan Petir Ringan",
  99: "Hujan Petir Lebat",
};

function getAqiLabel(aqi: number): { label: string; tone: "good" | "moderate" | "poor" } {
  if (aqi <= 40) return { label: "Sangat Baik", tone: "good" };
  if (aqi <= 80) return { label: "Baik", tone: "good" };
  if (aqi <= 120) return { label: "Sedang", tone: "moderate" };
  return { label: "Waspada", tone: "poor" };
}

export async function GET(req: NextRequest) {
  const latParam = parseFloat(req.nextUrl.searchParams.get("lat") || "");
  const lngParam = parseFloat(req.nextUrl.searchParams.get("lng") || "");
  const lat = Number.isFinite(latParam) && Math.abs(latParam) <= 90 ? latParam : -0.3138;
  const lng = Number.isFinite(lngParam) && Math.abs(lngParam) <= 180 ? lngParam : 100.3595;

  try {
    const [weatherRes, airRes] = await Promise.all([
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&timezone=Asia%2FJakarta`,
        { next: { revalidate: 600 } }
      ),
      fetch(
        `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=european_aqi,pm2_5&timezone=Asia%2FJakarta`,
        { next: { revalidate: 600 } }
      ),
    ]);

    if (!weatherRes.ok) throw new Error("Weather upstream failed");
    const weatherJson = await weatherRes.json();
    const airJson = airRes.ok ? await airRes.json() : null;

    const temp = Math.round(weatherJson?.current?.temperature_2m ?? 23);
    const humidity = Math.round(weatherJson?.current?.relative_humidity_2m ?? 78);
    const precipitation = Number((weatherJson?.current?.precipitation ?? 0.4).toFixed(1));
    const elevation = Math.round(weatherJson?.elevation ?? 930);
    const windSpeed = Math.round(weatherJson?.current?.wind_speed_10m ?? 7);
    const weatherCode = Number(weatherJson?.current?.weather_code ?? 2);
    const aqiValue = Math.round(airJson?.current?.european_aqi ?? 22);
    const pm25 = Number((airJson?.current?.pm2_5 ?? 6.4).toFixed(1));
    const aqiMeta = getAqiLabel(aqiValue);

    return NextResponse.json({
      source: "open-meteo",
      lat,
      lng,
      elevation,
      temperature: temp,
      humidity,
      precipitation,
      windSpeed,
      weatherCode,
      condition: WMO_LABELS[weatherCode] ?? "Sejuk Berawan",
      aqi: aqiValue,
      pm25,
      aqiLabel: aqiMeta.label,
      aqiTone: aqiMeta.tone,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({
      source: "fallback",
      lat,
      lng,
      elevation: 930,
      temperature: 23,
      humidity: 79,
      precipitation: 1.2,
      windSpeed: 6,
      weatherCode: 2,
      condition: "Sejuk Berawan",
      aqi: 20,
      pm25: 5.8,
      aqiLabel: "Sangat Baik",
      aqiTone: "good",
      updatedAt: new Date().toISOString(),
    });
  }
}
