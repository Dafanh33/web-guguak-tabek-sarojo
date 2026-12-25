import { PrismaClient } from "@prisma/client";
import {
  SEED_JORONGS,
  SEED_UMKM_PRODUCTS,
  SEED_TOURISM_SPOTS,
  SEED_MAP_SUBMISSIONS,
  SEED_PUBLIC_SERVICES,
  SEED_EVACUATION_POINTS,
  SEED_CITIZEN_REPORTS,
  SEED_DRONE_POINTS,
  SEED_STAKEHOLDERS,
  SEED_PARTNERSHIPS,
  SEED_HAZARD_ZONES,
  SEED_COMMUNITY_DIALOGS,
  SEED_AGRO_ZONES,
} from "../src/lib/seed-data";
import { getDefaultAdminSeed } from "../src/lib/data-store";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database Nagari Guguak Tabek Sarojo...");

  for (const jorong of SEED_JORONGS) {
    await prisma.jorong.upsert({
      where: { slug: jorong.slug },
      update: {
        name: jorong.name,
        subtitle: jorong.subtitle,
        headName: jorong.headName,
        population: jorong.population,
        elevation: jorong.elevation,
        focusArea: jorong.focusArea,
        description: jorong.description,
        highlights: jorong.highlights,
        keyLandmarks: jorong.keyLandmarks,
        lat: jorong.lat,
        lng: jorong.lng,
        imageUrl: jorong.imageUrl,
      },
      create: {
        slug: jorong.slug,
        name: jorong.name,
        subtitle: jorong.subtitle,
        headName: jorong.headName,
        population: jorong.population,
        elevation: jorong.elevation,
        focusArea: jorong.focusArea,
        description: jorong.description,
        highlights: jorong.highlights,
        keyLandmarks: jorong.keyLandmarks,
        lat: jorong.lat,
        lng: jorong.lng,
        imageUrl: jorong.imageUrl,
      },
    });
  }

  for (const product of SEED_UMKM_PRODUCTS) {
    await prisma.umkmProduct.upsert({
      where: { slug: product.slug },
      update: { isAgroBased: Boolean(product.isAgroBased) },
      create: {
        slug: product.slug,
        name: product.name,
        category: product.category,
        price: product.price,
        unit: product.unit,
        description: product.description,
        artisanName: product.artisanName,
        jorong: product.jorong,
        address: product.address,
        whatsapp: product.whatsapp,
        lat: product.lat,
        lng: product.lng,
        imageUrl: product.imageUrl,
        featured: product.featured,
        isAgroBased: Boolean(product.isAgroBased),
        status: product.status,
      },
    });
  }

  for (const spot of SEED_TOURISM_SPOTS) {
    await prisma.tourismSpot.upsert({
      where: { slug: spot.slug },
      update: {},
      create: {
        slug: spot.slug,
        name: spot.name,
        category: spot.category,
        jorong: spot.jorong,
        description: spot.description,
        fullStory: spot.fullStory,
        openHours: spot.openHours,
        ticketInfo: spot.ticketInfo,
        address: spot.address,
        contactWhatsapp: spot.contactWhatsapp,
        lat: spot.lat,
        lng: spot.lng,
        imageUrl: spot.imageUrl,
        facilities: spot.facilities,
        highlights: spot.highlights,
        status: spot.status,
      },
    });
  }

  for (const srv of SEED_PUBLIC_SERVICES) {
    await prisma.publicService.upsert({
      where: { code: srv.code },
      update: {},
      create: {
        code: srv.code,
        name: srv.name,
        category: srv.category,
        description: srv.description,
        requirements: srv.requirements,
        processTime: srv.processTime,
        fee: srv.fee,
        locationName: srv.locationName,
        jorong: srv.jorong,
        phone: srv.phone,
        openHours: srv.openHours,
        lat: srv.lat,
        lng: srv.lng,
      },
    });
  }

  const evacCount = await prisma.evacuationPoint.count();
  if (evacCount === 0) {
    await prisma.evacuationPoint.createMany({
      data: SEED_EVACUATION_POINTS.map((e) => ({
        name: e.name,
        jorong: e.jorong,
        hazardTypes: e.hazardTypes,
        capacity: e.capacity,
        elevation: e.elevation,
        facilities: e.facilities,
        accessRoute: e.accessRoute,
        contactPerson: e.contactPerson,
        lat: e.lat,
        lng: e.lng,
        status: e.status,
      })),
    });
  }

  const subCount = await prisma.mapPinSubmission.count();
  if (subCount === 0) {
    await prisma.mapPinSubmission.createMany({
      data: SEED_MAP_SUBMISSIONS.map((s) => ({
        title: s.title,
        type: s.type,
        subCategory: s.subCategory,
        jorong: s.jorong,
        description: s.description,
        address: s.address,
        whatsapp: s.whatsapp,
        priceOrTicket: s.priceOrTicket,
        submitterName: s.submitterName,
        lat: s.lat,
        lng: s.lng,
        imageUrl: s.imageUrl,
        status: s.status,
      })),
    });
  }

  const reportCount = await prisma.citizenReport.count();
  if (reportCount === 0) {
    await prisma.citizenReport.createMany({
      data: SEED_CITIZEN_REPORTS.map((r) => ({
        reporterName: r.reporterName,
        phone: r.phone,
        jorong: r.jorong,
        category: r.category,
        locationDetail: r.locationDetail,
        description: r.description,
        imageUrl: r.imageUrl ?? null,
        lat: r.lat ?? null,
        lng: r.lng ?? null,
        status: r.status,
      })),
    });
  }

  const adminSeed = getDefaultAdminSeed();
  await prisma.adminUser.upsert({
    where: { email: adminSeed.email },
    update: {},
    create: adminSeed,
  });

  if ((await prisma.droneMapPoint.count()) === 0) {
    await prisma.droneMapPoint.createMany({
      data: SEED_DRONE_POINTS.map((d) => ({
        title: d.title,
        category: d.category,
        jorong: d.jorong,
        description: d.description,
        elevation: d.elevation,
        lat: d.lat,
        lng: d.lng,
        reporterName: d.reporterName,
        whatsapp: d.whatsapp,
        status: d.status,
      })),
    });
  }

  if ((await prisma.tourismStakeholder.count()) === 0) {
    await prisma.tourismStakeholder.createMany({
      data: SEED_STAKEHOLDERS.map((s) => ({
        name: s.name,
        role: s.role,
        organizationType: s.organizationType,
        jorong: s.jorong,
        focusArea: s.focusArea,
        description: s.description,
        collaborationWith: s.collaborationWith,
        whatsapp: s.whatsapp,
        lat: s.lat,
        lng: s.lng,
      })),
    });
  }

  if ((await prisma.umkmPartnership.count()) === 0) {
    await prisma.umkmPartnership.createMany({
      data: SEED_PARTNERSHIPS.map((p) => ({
        umkmName: p.umkmName,
        sector: p.sector,
        jorong: p.jorong,
        supplierName: p.supplierName,
        supplierRole: p.supplierRole,
        marketPartner: p.marketPartner,
        marketRole: p.marketRole,
        valueChainSummary: p.valueChainSummary,
        whatsapp: p.whatsapp,
        lat: p.lat,
        lng: p.lng,
      })),
    });
  }

  if ((await prisma.hazardZone.count()) === 0) {
    await prisma.hazardZone.createMany({
      data: SEED_HAZARD_ZONES.map((h) => ({
        name: h.name,
        hazardType: h.hazardType,
        riskLevel: h.riskLevel,
        jorong: h.jorong,
        description: h.description,
        mitigationGuide: h.mitigationGuide,
        lat: h.lat,
        lng: h.lng,
        radiusMeters: h.radiusMeters,
        evacRouteCoords: h.evacRouteCoords,
        targetEvacName: h.targetEvacName,
      })),
    });
  }

  if ((await prisma.communityDialog.count()) === 0) {
    await prisma.communityDialog.createMany({
      data: SEED_COMMUNITY_DIALOGS.map((d) => ({
        topic: d.topic,
        authorName: d.authorName,
        authorRole: d.authorRole,
        jorong: d.jorong,
        message: d.message,
        officialResponse: d.officialResponse ?? null,
        status: d.status,
      })),
    });
  }

  for (const agro of SEED_AGRO_ZONES) {
    await prisma.agroZone.upsert({
      where: { slug: agro.slug },
      update: {},
      create: {
        slug: agro.slug,
        name: agro.name,
        commodity: agro.commodity,
        jorong: agro.jorong,
        elevationMin: agro.elevationMin,
        elevationMax: agro.elevationMax,
        centerLat: agro.centerLat,
        centerLng: agro.centerLng,
        areaHectares: agro.areaHectares,
        soilType: agro.soilType,
        soilPh: agro.soilPh,
        organicMatter: agro.organicMatter,
        rainfallOptimal: agro.rainfallOptimal,
        slopeDeg: agro.slopeDeg,
        polygonCoords: agro.polygonCoords,
        spacingRowCm: agro.spacingRowCm,
        spacingColCm: agro.spacingColCm,
        yieldPerPlantKg: agro.yieldPerPlantKg,
        pricePerKg: agro.pricePerKg,
        costPerHa: agro.costPerHa,
        cycleDays: agro.cycleDays,
        description: agro.description,
        pestsJson: agro.pestsJson,
        phasesJson: agro.phasesJson,
        linkedUmkmSlug: agro.linkedUmkmSlug ?? null,
      },
    });
  }

  console.log("Seeding selesai!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
