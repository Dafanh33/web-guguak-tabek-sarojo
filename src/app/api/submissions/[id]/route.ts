import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { moderateMapSubmission } from "@/lib/data-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await req.json();
    const action = body.action as "APPROVE" | "REJECT" | "UPDATE_COORDS";
    if (!["APPROVE", "REJECT", "UPDATE_COORDS"].includes(action)) {
      return NextResponse.json({ error: "Aksi moderasi tidak valid." }, { status: 400 });
    }

    const updated = await moderateMapSubmission(id, action, {
      lat: typeof body.lat === "number" ? body.lat : undefined,
      lng: typeof body.lng === "number" ? body.lng : undefined,
      reviewNote: typeof body.reviewNote === "string" ? body.reviewNote : undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: "Pengajuan tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ submission: updated });
  } catch (err) {
    console.error("Moderation error:", err);
    return NextResponse.json({ error: "Gagal memproses moderasi." }, { status: 500 });
  }
}
