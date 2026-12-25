import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteTourismStakeholder,
  updateTourismStakeholder,
} from "@/lib/data-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await req.json();
  const updated = await updateTourismStakeholder(id, body);
  if (!updated) {
    return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ stakeholder: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteTourismStakeholder(id);
  if (!ok) {
    return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
