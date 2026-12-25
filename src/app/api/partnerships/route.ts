import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  createUmkmPartnership,
  getUmkmPartnerships,
} from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const partnerships = await getUmkmPartnerships();
  return NextResponse.json({ partnerships });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const umkmName = String(body.umkmName || "").trim();
    const supplierName = String(body.supplierName || "").trim();
    const marketPartner = String(body.marketPartner || "").trim();
    if (!umkmName || !supplierName || !marketPartner) {
      return NextResponse.json(
        { error: "Nama UMKM, pemasok bahan baku, dan mitra pasar wajib diisi." },
        { status: 400 }
      );
    }
    const created = await createUmkmPartnership({
      umkmName,
      sector: String(body.sector || "Hilirisasi Pertanian").trim(),
      jorong: String(body.jorong || "Jorong Pakan Sinayan").trim(),
      supplierName,
      supplierRole: String(body.supplierRole || "Pemasok bahan baku lokal").trim(),
      marketPartner,
      marketRole: String(body.marketRole || "Mitra distribusi & pemasaran").trim(),
      valueChainSummary: String(body.valueChainSummary || "").trim(),
      whatsapp: String(body.whatsapp || "6281267401101").trim(),
      lat: Number(body.lat ?? -0.3138),
      lng: Number(body.lng ?? 100.3595),
    });
    return NextResponse.json({ partnership: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menambah data kemitraan UMKM." },
      { status: 500 }
    );
  }
}
