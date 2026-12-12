import { NextRequest, NextResponse } from "next/server";
import { createCitizenReport, getCitizenReports } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const reports = await getCitizenReports();
  return NextResponse.json({ reports });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const reporterName = String(body.reporterName || "").trim();
    const phone = String(body.phone || "").trim();
    const jorong = String(body.jorong || "Jorong Pakan Sinayan").trim();
    const category = String(body.category || "Infrastruktur Jalan & Jembatan").trim();
    const locationDetail = String(body.locationDetail || "").trim();
    const description = String(body.description || "").trim();
    const imageUrl = body.imageUrl ? String(body.imageUrl) : null;
    const lat = typeof body.lat === "number" ? body.lat : null;
    const lng = typeof body.lng === "number" ? body.lng : null;

    if (!reporterName || !locationDetail || !description) {
      return NextResponse.json(
        { error: "Mohon lengkapi nama pelapor, lokasi, dan uraian kondisi." },
        { status: 400 }
      );
    }

    const report = await createCitizenReport({
      reporterName,
      phone: phone || "-",
      jorong,
      category,
      locationDetail,
      description,
      imageUrl,
      lat,
      lng,
    });

    return NextResponse.json(
      {
        report,
        message: "Laporan kondisi lapangan berhasil dicatat dan diteruskan ke Kantor Wali Nagari & KSB.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create report error:", err);
    return NextResponse.json({ error: "Gagal mengirim laporan warga." }, { status: 500 });
  }
}
