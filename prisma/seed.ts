import { PrismaClient } from "@prisma/client";
import {
  SEED_JORONGS,
  SEED_UMKM_PRODUCTS,
  SEED_TOURISM_SPOTS,
  SEED_MAP_SUBMISSIONS,
  SEED_PUBLIC_SERVICES,
  SEED_EVACUATION_POINTS,
  SEED_CITIZEN_REPORTS,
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
      update: {},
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
