import { NextRequest, NextResponse } from "next/server";
import { createTourismSpot, getTourismSpots } from "@/lib/data-store";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") || undefined;
  const wantAll = req.nextUrl.searchParams.get("all") === "1";
  const session = wantAll ? await getAdminSession() : null;

  const spots = await getTourismSpots({
    includeAll: Boolean(wantAll && session),
    category,
  });
  return NextResponse.json({ spots });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const category = String(body.category || "Wisata Alam & Panorama").trim();
    const jorong = String(body.jorong || "Jorong Guguak Randah").trim();
    const description = String(body.description || "").trim();
    const fullStory = String(body.fullStory || description).trim();
    const openHours = String(body.openHours || "Setiap Hari, 08.00 – 17.30 WIB").trim();
    const ticketInfo = String(body.ticketInfo || "Gratis / Donasi Warga").trim();
    const address = String(body.address || jorong).trim();
    const contactWhatsapp = String(body.contactWhatsapp || "6282283125239").trim();
    const lat = Number(body.lat ?? -0.3138);
    const lng = Number(body.lng ?? 100.3595);
    const imageUrl = String(body.imageUrl || "/images/wisata-sawah-singgalang.jpg").trim();

    if (!name || !description) {
      return NextResponse.json(
        { error: "Nama destinasi dan deskripsi wajib diisi." },
        { status: 400 }
      );
    }

    const created = await createTourismSpot({
      name,
      category,
      jorong,
      description,
      fullStory,
      openHours,
      ticketInfo,
      address,
      contactWhatsapp,
      lat,
      lng,
      imageUrl,
      status: "APPROVED",
    });

    return NextResponse.json({ spot: created }, { status: 201 });
  } catch (err) {
    console.error("Create wisata error:", err);
    return NextResponse.json({ error: "Gagal menambah destinasi wisata." }, { status: 500 });
  }
}
