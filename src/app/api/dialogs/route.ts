import { NextRequest, NextResponse } from "next/server";
import {
  createCommunityDialog,
  getCommunityDialogs,
} from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const dialogs = await getCommunityDialogs();
  return NextResponse.json({ dialogs });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const topic = String(body.topic || "").trim();
    const authorName = String(body.authorName || "").trim();
    const message = String(body.message || "").trim();
    if (!topic || !authorName || !message) {
      return NextResponse.json(
        { error: "Mohon lengkapi topik, nama pengirim, dan isi musyawarah." },
        { status: 400 }
      );
    }
    const created = await createCommunityDialog({
      topic,
      authorName,
      authorRole: String(body.authorRole || "Warga Nagari").trim(),
      jorong: String(body.jorong || "Jorong Pakan Sinayan").trim(),
      message,
    });
    return NextResponse.json(
      {
        dialog: created,
        message: "Masukan musyawarah berhasil dicatat pada Forum Dialog Warga.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirim masukan dialog." },
      { status: 500 }
    );
  }
}
