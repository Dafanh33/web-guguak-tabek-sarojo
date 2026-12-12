import { NextRequest, NextResponse } from "next/server";
import { createMapSubmission, getMapSubmissions } from "@/lib/data-store";
import { getAdminSession } from "@/lib/auth";
import type { ApprovalStatus, PinType } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const statusParam = req.nextUrl.searchParams.get("status") as ApprovalStatus | null;
  const session = await getAdminSession();

  // Public can view counts or APPROVED pins; Admin sees everything
  const list = await getMapSubmissions(
    session ? statusParam || undefined : "APPROVED"
  );
  return NextResponse.json({ submissions: list });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const type: PinType = body.type === "WISATA" ? "WISATA" : "UMKM";
    const subCategory = String(body.subCategory || "").trim();
    const jorong = String(body.jorong || "Jorong Pakan Sinayan").trim();
    const description = String(body.description || "").trim();
    const address = String(body.address || jorong).trim();
    const whatsapp = String(body.whatsapp || "").trim();
    const priceOrTicket = String(body.priceOrTicket || "").trim();
    const submitterName = String(body.submitterName || "Warga Nagari").trim();
    const imageUrl = String(body.imageUrl || "").trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);

    if (!title || !description || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: "Mohon lengkapi nama tempat, deskripsi, dan titik koordinat di peta." },
        { status: 400 }
      );
    }

    const created = await createMapSubmission({
      title,
      type,
      subCategory:
        subCategory ||
        (type === "UMKM" ? "Perhiasan & Kerajinan Emas" : "Wisata Alam & Panorama"),
      jorong,
      description,
      address,
      whatsapp: whatsapp || "6282283125239",
      priceOrTicket,
      submitterName,
      lat,
      lng,
      imageUrl,
    });

    return NextResponse.json(
      {
        submission: created,
        message:
          "Pengajuan titik lokasi berhasil dikirim dan masuk antrean verifikasi Wali Nagari / Tim KKN.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Submission error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan pengajuan lokasi." },
      { status: 500 }
    );
  }
}
