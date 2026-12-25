import { NextRequest, NextResponse } from "next/server";
import { createUmkmProduct, getUmkmProducts } from "@/lib/data-store";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") || undefined;
  const wantAll = req.nextUrl.searchParams.get("all") === "1";
  const session = wantAll ? await getAdminSession() : null;

  const products = await getUmkmProducts({
    includeAll: Boolean(wantAll && session),
    category,
  });
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const category = String(body.category || "Perhiasan & Kerajinan Emas").trim();
    const price = Number(body.price) || 0;
    const unit = String(body.unit || "pcs").trim();
    const description = String(body.description || "").trim();
    const artisanName = String(body.artisanName || "").trim();
    const jorong = String(body.jorong || "Jorong Pakan Sinayan").trim();
    const address = String(body.address || jorong).trim();
    const whatsapp = String(body.whatsapp || "6282283125239").trim();
    const lat = Number(body.lat ?? -0.3138);
    const lng = Number(body.lng ?? 100.3595);
    const imageUrl = String(body.imageUrl || "/images/perajin-emas.jpg").trim();
    const featured = Boolean(body.featured);
    const isAgroBased = Boolean(body.isAgroBased);

    if (!name || !description || !artisanName) {
      return NextResponse.json(
        { error: "Nama produk, nama perajin/UMKM, dan deskripsi wajib diisi." },
        { status: 400 }
      );
    }

    const created = await createUmkmProduct({
      name,
      category,
      price,
      unit,
      description,
      artisanName,
      jorong,
      address,
      whatsapp,
      lat,
      lng,
      imageUrl,
      featured,
      isAgroBased,
      status: "APPROVED",
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("Create UMKM error:", err);
    return NextResponse.json({ error: "Gagal menambah produk UMKM." }, { status: 500 });
  }
}
