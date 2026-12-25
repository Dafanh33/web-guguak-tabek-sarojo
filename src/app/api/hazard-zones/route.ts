import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createHazardZone, getHazardZones } from "@/lib/data-store";
import type { RiskLevel } from "@/lib/pillars-seed-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const zones = await getHazardZones();
  return NextResponse.json({ zones });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Nama zona rawan wajib diisi." }, { status: 400 });
    }
    const lat = Number(body.lat ?? -0.315);
    const lng = Number(body.lng ?? 100.358);
    const created = await createHazardZone({
      name,
      hazardType: String(body.hazardType || "Tanah Longsor").trim(),
      riskLevel: (["TINGGI", "SEDANG", "WASPADA"].includes(body.riskLevel)
        ? body.riskLevel
        : "SEDANG") as RiskLevel,
      jorong: String(body.jorong || "Jorong Guguak Tinggi").trim(),
      description: String(body.description || "").trim(),
      mitigationGuide: String(body.mitigationGuide || "").trim(),
      lat,
      lng,
      radiusMeters: Number(body.radiusMeters ?? 160),
      evacRouteCoords:
        typeof body.evacRouteCoords === "string"
          ? body.evacRouteCoords
          : JSON.stringify([
              [lat, lng],
              [-0.3137, 100.3592],
            ]),
      targetEvacName: String(
        body.targetEvacName || "Halaman Kantor Wali Nagari & Puskesmas IV Koto"
      ).trim(),
    });
    return NextResponse.json({ zone: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menambah zona rawan." }, { status: 500 });
  }
}
