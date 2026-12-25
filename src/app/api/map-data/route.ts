import { NextResponse } from "next/server";
import {
  getUmkmProducts,
  getTourismSpots,
  getPublicServices,
  getEvacuationPoints,
  getJorongs,
  getDronePoints,
  getTourismStakeholders,
  getUmkmPartnerships,
  getHazardZones,
  getAgroZones,
} from "@/lib/data-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [
    umkm,
    wisata,
    services,
    evacuations,
    jorongs,
    dronePoints,
    stakeholders,
    partnerships,
    hazardZones,
    agroZones,
  ] = await Promise.all([
    getUmkmProducts({ includeAll: false }),
    getTourismSpots({ includeAll: false }),
    getPublicServices(),
    getEvacuationPoints(),
    getJorongs(),
    getDronePoints(),
    getTourismStakeholders(),
    getUmkmPartnerships(),
    getHazardZones(),
    getAgroZones(),
  ]);

  const seenFacilities = new Set<string>();
  const publicFacilities = services
    .filter((s) => {
      if (seenFacilities.has(s.locationName)) return false;
      seenFacilities.add(s.locationName);
      return true;
    })
    .map((s) => ({
      id: s.id,
      title: s.locationName,
      category: s.category,
      jorong: s.jorong,
      description: s.description,
      phone: s.phone,
      openHours: s.openHours,
      lat: s.lat,
      lng: s.lng,
    }));

  return NextResponse.json({
    umkm,
    wisata,
    publicFacilities,
    evacuations,
    jorongs,
    dronePoints,
    stakeholders,
    partnerships,
    hazardZones,
    agroZones,
  });
}
