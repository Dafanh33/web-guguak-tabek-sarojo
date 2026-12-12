import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { updateCitizenReportStatus } from "@/lib/data-store";
import type { ReportStatus } from "@/lib/seed-data";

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
  const status = body.status as ReportStatus;
  if (!["BARU", "DITINJAU", "SELESAI"].includes(status)) {
    return NextResponse.json({ error: "Status laporan tidak valid." }, { status: 400 });
  }
  const updated = await updateCitizenReportStatus(id, status);
  if (!updated) {
    return NextResponse.json({ error: "Laporan tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ report: updated });
}
