import { NextRequest, NextResponse } from "next/server";
import { createDronePoint, getDronePoints } from "@/lib/data-store";
import type { DroneCategory } from "@/lib/pillars-seed-data";

export const dynamic = "force-dynamic";

const VALID_CATEGORIES = new Set<DroneCategory>([
  "RAWAN_BENCANA",
  "AGROWISATA",
  "MITRA_UMKM",
  "ZONA_AGRO",
]);

export async function GET() {
  const points = await getDronePoints();
  return NextResponse.json({ points });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const category = (
      VALID_CATEGORIES.has(body.category) ? body.category : "AGROWISATA"
    ) as DroneCategory;
    const jorong = String(body.jorong || "Jorong Guguak Tinggi").trim();
    const description = String(body.description || "").trim();
    const elevation = Number(body.elevation ?? 930);
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const reporterName = String(body.reporterName || "Penjelajah Drone 3D").trim();
    const whatsapp = String(body.whatsapp || "").trim();

    if (!title || !description || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: "Mohon lengkapi nama titik, keterangan, dan koordinat." },
        { status: 400 }
      );
    }

    const point = await createDronePoint({
      title,
      category,
      jorong,
      description,
      elevation: Number.isFinite(elevation) ? elevation : 930,
      lat,
      lng,
      reporterName,
      whatsapp,
    });

    return NextResponse.json(
      { point, message: "Titik pemetaan udara berhasil disimpan ke peta nagari." },
      { status: 201 }
    );
  } catch (err) {
    console.error("Drone point POST error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan titik pemetaan udara." },
      { status: 500 }
    );
  }
}
