import { NextRequest, NextResponse } from "next/server";

const MAX_BYTES = 2.5 * 1024 * 1024; // 2.5 MB limit for serverless-safe data URLs
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const body = (await req.json()) as { dataUrl?: string };
      if (!body.dataUrl || !body.dataUrl.startsWith("data:image/")) {
        return NextResponse.json(
          { error: "Format gambar tidak valid." },
          { status: 400 }
        );
      }
      if (body.dataUrl.length > MAX_BYTES * 1.4) {
        return NextResponse.json(
          { error: "Ukuran foto terlalu besar. Maksimal 2,5 MB." },
          { status: 400 }
        );
      }
      return NextResponse.json({ url: body.dataUrl });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Berkas gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Format foto harus JPG, PNG, atau WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran foto melebihi batas 2,5 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    return NextResponse.json({
      url: dataUrl,
      name: file.name,
      size: file.size,
      mimeType: file.type,
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "Gagal memproses foto yang diunggah." },
      { status: 500 }
    );
  }
}
