import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  createTourismStakeholder,
  getTourismStakeholders,
} from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const stakeholders = await getTourismStakeholders();
  return NextResponse.json({ stakeholders });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const role = String(body.role || "").trim();
    if (!name || !role) {
      return NextResponse.json(
        { error: "Nama pengelola dan peran wajib diisi." },
        { status: 400 }
      );
    }
    const created = await createTourismStakeholder({
      name,
      role,
      organizationType: String(body.organizationType || "Pokdarwis").trim(),
      jorong: String(body.jorong || "Jorong Pakan Sinayan").trim(),
      focusArea: String(body.focusArea || "").trim(),
      description: String(body.description || role).trim(),
      collaborationWith: String(body.collaborationWith || "Pokdarwis Sarojo Maju").trim(),
      whatsapp: String(body.whatsapp || "6281267401101").trim(),
      lat: Number(body.lat ?? -0.3138),
      lng: Number(body.lng ?? 100.3595),
    });
    return NextResponse.json({ stakeholder: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menambah jejaring pengelola wisata." },
      { status: 500 }
    );
  }
}
