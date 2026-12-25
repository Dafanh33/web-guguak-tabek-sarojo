import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createAgroZone, getAgroZones } from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const zones = await getAgroZones();
  return NextResponse.json({ zones });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Akses admin diperlukan." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const commodity = String(body.commodity || "").trim();
    if (!name || !commodity) {
      return NextResponse.json(
        { error: "Nama zona lahan dan komoditas wajib diisi." },
        { status: 400 }
      );
    }
    const centerLat = Number(body.centerLat ?? -0.316);
    const centerLng = Number(body.centerLng ?? 100.356);
    const defaultPoly = JSON.stringify([
      [centerLat + 0.0009, centerLng - 0.001],
      [centerLat + 0.0009, centerLng + 0.001],
      [centerLat - 0.0009, centerLng + 0.001],
      [centerLat - 0.0009, centerLng - 0.001],
    ]);

    const created = await createAgroZone({
      name,
      commodity,
      jorong: String(body.jorong || "Jorong Guguak Tinggi").trim(),
      elevationMin: Number(body.elevationMin ?? 920),
      elevationMax: Number(body.elevationMax ?? 960),
      centerLat,
      centerLng,
      areaHectares: Number(body.areaHectares ?? 5),
      soilType: String(body.soilType || "Andosol Vulkanik").trim(),
      soilPh: Number(body.soilPh ?? 5.8),
      organicMatter: Number(body.organicMatter ?? 4.0),
      rainfallOptimal: String(body.rainfallOptimal || "1.800 – 2.400 mm/tahun").trim(),
      slopeDeg: Number(body.slopeDeg ?? 10),
      polygonCoords:
        typeof body.polygonCoords === "string" && body.polygonCoords.trim()
          ? body.polygonCoords
          : defaultPoly,
      spacingRowCm: Number(body.spacingRowCm ?? 100),
      spacingColCm: Number(body.spacingColCm ?? 100),
      yieldPerPlantKg: Number(body.yieldPerPlantKg ?? 1.5),
      pricePerKg: Number(body.pricePerKg ?? 18000),
      costPerHa: Number(body.costPerHa ?? 20000000),
      cycleDays: Number(body.cycleDays ?? 120),
      description: String(body.description || "").trim(),
      pestsJson:
        typeof body.pestsJson === "string" && body.pestsJson.trim()
          ? body.pestsJson
          : JSON.stringify([
              {
                name: "Pemantauan Hama Umum",
                type: "Hama",
                symptom: "Amati bercak daun atau serangan serangga muda.",
                ecoControl: "Gunakan perangkap nabati dan semprot POC + Trichoderma secara rutin.",
              },
            ]),
      phasesJson:
        typeof body.phasesJson === "string" && body.phasesJson.trim()
          ? body.phasesJson
          : JSON.stringify([
              {
                phase: 1,
                title: "Pengolahan Lahan & Pembibitan",
                dayRange: "Hari 0 – 25",
                summary: "Persiapan guludan, kompos matang, dan seleksi bibit unggul.",
                actions: ["Olah tanah gembur", "Tambahkan pupuk kandang matang"],
                pocTip: "Siram POC dekomposer sebelum tanam.",
              },
              {
                phase: 2,
                title: "Penanaman & Vegetatif",
                dayRange: "Hari 26 – 60",
                summary: "Penguatan akar dan daun sehat.",
                actions: ["Jaga jarak tanam", "Pemberian mulsa alami"],
                pocTip: "Semprot POC vegetatif tiap 10 hari.",
              },
              {
                phase: 3,
                title: "Pembungaan & Pembuahan",
                dayRange: "Hari 61 – 95",
                summary: "Nutrisi generatif dan pengendalian hama ramah lingkungan.",
                actions: ["Pasang perangkap hayati", "Tambah unsur kalium alami"],
                pocTip: "Gunakan POC kulit pisang/abu sekam.",
              },
              {
                phase: 4,
                title: "Panen & Hilirisasi UMKM",
                dayRange: "Hari 96 – Selesai",
                summary: "Sortasi mutu panen dan pengemasan bernilai tambah.",
                actions: ["Panen pagi hari", "Sortasi dan kemas higienis"],
                pocTip: "Olah sisa panen menjadi kompos siklus berikutnya.",
              },
            ]),
      linkedUmkmSlug: body.linkedUmkmSlug || null,
    });
    return NextResponse.json({ zone: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal menambah zona potensi agro." }, { status: 500 });
  }
}
