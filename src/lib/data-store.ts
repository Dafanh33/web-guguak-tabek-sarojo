import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getPrisma } from "./prisma";
import {
  SEED_JORONGS,
  SEED_UMKM_PRODUCTS,
  SEED_TOURISM_SPOTS,
  SEED_MAP_SUBMISSIONS,
  SEED_PUBLIC_SERVICES,
  SEED_EVACUATION_POINTS,
  SEED_CITIZEN_REPORTS,
  type JorongItem,
  type UmkmProductItem,
  type TourismSpotItem,
  type MapPinSubmissionItem,
  type PublicServiceItem,
  type EvacuationPointItem,
  type CitizenReportItem,
  type ApprovalStatus,
  type PinType,
  type ReportStatus,
} from "./seed-data";
import { slugify, parsePriceNumber } from "./utils";
import {
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_NAME,
  DEFAULT_ADMIN_PASSWORD,
  hashPassword,
  verifyPassword,
} from "./auth";

interface LocalStoreData {
  jorongs: JorongItem[];
  umkmProducts: UmkmProductItem[];
  tourismSpots: TourismSpotItem[];
  mapSubmissions: MapPinSubmissionItem[];
  publicServices: PublicServiceItem[];
  evacuationPoints: EvacuationPointItem[];
  citizenReports: CitizenReportItem[];
}

const LOCAL_FILE_PATH = path.join(process.cwd(), "data", "local-store.json");

const globalStore = globalThis as unknown as {
  __sarojoLocalStore?: LocalStoreData;
};

function createInitialStore(): LocalStoreData {
  return {
    jorongs: structuredClone(SEED_JORONGS),
    umkmProducts: structuredClone(SEED_UMKM_PRODUCTS),
    tourismSpots: structuredClone(SEED_TOURISM_SPOTS),
    mapSubmissions: structuredClone(SEED_MAP_SUBMISSIONS),
    publicServices: structuredClone(SEED_PUBLIC_SERVICES),
    evacuationPoints: structuredClone(SEED_EVACUATION_POINTS),
    citizenReports: structuredClone(SEED_CITIZEN_REPORTS),
  };
}

function readLocalStore(): LocalStoreData {
  if (globalStore.__sarojoLocalStore) {
    return globalStore.__sarojoLocalStore;
  }
  try {
    if (fs.existsSync(LOCAL_FILE_PATH)) {
      const raw = fs.readFileSync(LOCAL_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
      const initial = createInitialStore();
      globalStore.__sarojoLocalStore = {
        jorongs: parsed.jorongs?.length ? parsed.jorongs : initial.jorongs,
        umkmProducts: parsed.umkmProducts?.length ? parsed.umkmProducts : initial.umkmProducts,
        tourismSpots: parsed.tourismSpots?.length ? parsed.tourismSpots : initial.tourismSpots,
        mapSubmissions: parsed.mapSubmissions ?? initial.mapSubmissions,
        publicServices: parsed.publicServices?.length ? parsed.publicServices : initial.publicServices,
        evacuationPoints: parsed.evacuationPoints?.length ? parsed.evacuationPoints : initial.evacuationPoints,
        citizenReports: parsed.citizenReports ?? initial.citizenReports,
      };
      return globalStore.__sarojoLocalStore;
    }
  } catch {
    // Fallback to in-memory seed if filesystem is read-only (e.g. Vercel serverless)
  }
  globalStore.__sarojoLocalStore = createInitialStore();
  return globalStore.__sarojoLocalStore;
}

function persistLocalStore(store: LocalStoreData): void {
  globalStore.__sarojoLocalStore = store;
  try {
    const dir = path.dirname(LOCAL_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // On read-only serverless environments, keep working in-memory gracefully
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString("hex")}`;
}

export async function verifyAdminCredentials(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const prisma = getPrisma();
  if (prisma) {
    try {
      const admin = await prisma.adminUser.findUnique({
        where: { email: normalizedEmail },
      });
      if (admin && verifyPassword(password, admin.passwordHash)) {
        return { email: admin.email, name: admin.name, role: admin.role };
      }
    } catch {
      // Fallback to default admin credential check if DB unavailable
    }
  }

  if (
    normalizedEmail === DEFAULT_ADMIN_EMAIL.toLowerCase() &&
    password === DEFAULT_ADMIN_PASSWORD
  ) {
    return {
      email: DEFAULT_ADMIN_EMAIL,
      name: DEFAULT_ADMIN_NAME,
      role: "ADMIN_NAGARI",
    };
  }
  return null;
}

export async function getJorongs(): Promise<JorongItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.jorong.findMany({ orderBy: { name: "asc" } });
      if (rows.length > 0) return rows;
    } catch {
      // fallback
    }
  }
  return readLocalStore().jorongs;
}

export async function getUmkmProducts(options?: {
  includeAll?: boolean;
  category?: string;
}): Promise<UmkmProductItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.umkmProduct.findMany({
        where: {
          ...(options?.includeAll ? {} : { status: "APPROVED" }),
          ...(options?.category && options.category !== "Semua"
            ? { category: options.category }
            : {}),
        },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      });
      if (rows.length > 0 || options?.includeAll) {
        return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
      }
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  return store.umkmProducts
    .filter((p) => (options?.includeAll ? true : p.status === "APPROVED"))
    .filter((p) =>
      options?.category && options.category !== "Semua"
        ? p.category === options.category
        : true
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured));
}

export async function getUmkmBySlug(slug: string): Promise<UmkmProductItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.umkmProduct.findUnique({ where: { slug } });
      if (row) return { ...row, createdAt: row.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }
  return readLocalStore().umkmProducts.find((p) => p.slug === slug) ?? null;
}

export async function createUmkmProduct(input: {
  name: string;
  category: string;
  price: number;
  unit?: string;
  description: string;
  artisanName: string;
  jorong: string;
  address: string;
  whatsapp: string;
  lat: number;
  lng: number;
  imageUrl: string;
  featured?: boolean;
  isAgroBased?: boolean;
  status?: ApprovalStatus;
}): Promise<UmkmProductItem> {
  const baseSlug = slugify(input.name) || makeId("umkm");
  const slug = `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;
  const status = input.status ?? "APPROVED";
  const prisma = getPrisma();

  if (prisma) {
    try {
      const created = await prisma.umkmProduct.create({
        data: {
          slug,
          name: input.name,
          category: input.category,
          price: input.price,
          unit: input.unit || "pcs",
          description: input.description,
          artisanName: input.artisanName,
          jorong: input.jorong,
          address: input.address,
          whatsapp: input.whatsapp,
          lat: input.lat,
          lng: input.lng,
          imageUrl: input.imageUrl || "/images/perajin-emas.jpg",
          featured: Boolean(input.featured),
          isAgroBased: Boolean(input.isAgroBased),
          status,
        },
      });
      return { ...created, createdAt: created.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  const item: UmkmProductItem = {
    id: makeId("umkm"),
    slug,
    name: input.name,
    category: input.category,
    price: input.price,
    unit: input.unit || "pcs",
    description: input.description,
    artisanName: input.artisanName,
    jorong: input.jorong,
    address: input.address,
    whatsapp: input.whatsapp,
    lat: input.lat,
    lng: input.lng,
    imageUrl: input.imageUrl || "/images/perajin-emas.jpg",
    featured: Boolean(input.featured),
    isAgroBased: Boolean(input.isAgroBased),
    status,
    createdAt: new Date().toISOString(),
  };
  store.umkmProducts.unshift(item);
  persistLocalStore(store);
  return item;
}

export async function deleteUmkmProduct(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.umkmProduct.delete({ where: { id } });
      return true;
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  const before = store.umkmProducts.length;
  store.umkmProducts = store.umkmProducts.filter((u) => u.id !== id);
  persistLocalStore(store);
  return store.umkmProducts.length < before;
}

export async function updateUmkmProduct(
  id: string,
  patch: Partial<Omit<UmkmProductItem, "id" | "slug" | "createdAt">>
): Promise<UmkmProductItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const updated = await prisma.umkmProduct.update({
        where: { id },
        data: patch,
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  const idx = store.umkmProducts.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  store.umkmProducts[idx] = { ...store.umkmProducts[idx], ...patch };
  persistLocalStore(store);
  return store.umkmProducts[idx];
}

export async function getTourismSpots(options?: {
  includeAll?: boolean;
  category?: string;
}): Promise<TourismSpotItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.tourismSpot.findMany({
        where: {
          ...(options?.includeAll ? {} : { status: "APPROVED" }),
          ...(options?.category && options.category !== "Semua"
            ? { category: options.category }
            : {}),
        },
        orderBy: { createdAt: "desc" },
      });
      if (rows.length > 0 || options?.includeAll) {
        return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
      }
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  return store.tourismSpots
    .filter((t) => (options?.includeAll ? true : t.status === "APPROVED"))
    .filter((t) =>
      options?.category && options.category !== "Semua"
        ? t.category === options.category
        : true
    );
}

export async function getTourismBySlug(slug: string): Promise<TourismSpotItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.tourismSpot.findUnique({ where: { slug } });
      if (row) return { ...row, createdAt: row.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }
  return readLocalStore().tourismSpots.find((t) => t.slug === slug) ?? null;
}

export async function createTourismSpot(input: {
  name: string;
  category: string;
  jorong: string;
  description: string;
  fullStory?: string;
  openHours: string;
  ticketInfo: string;
  address: string;
  contactWhatsapp: string;
  lat: number;
  lng: number;
  imageUrl: string;
  facilities?: string[];
  highlights?: string[];
  status?: ApprovalStatus;
}): Promise<TourismSpotItem> {
  const baseSlug = slugify(input.name) || makeId("wisata");
  const slug = `${baseSlug}-${crypto.randomBytes(2).toString("hex")}`;
  const status = input.status ?? "APPROVED";
  const prisma = getPrisma();

  if (prisma) {
    try {
      const created = await prisma.tourismSpot.create({
        data: {
          slug,
          name: input.name,
          category: input.category,
          jorong: input.jorong,
          description: input.description,
          fullStory: input.fullStory || input.description,
          openHours: input.openHours || "Setiap Hari, 08.00 – 17.00 WIB",
          ticketInfo: input.ticketInfo || "Gratis / Donasi Warga",
          address: input.address,
          contactWhatsapp: input.contactWhatsapp,
          lat: input.lat,
          lng: input.lng,
          imageUrl: input.imageUrl || "/images/wisata-sawah-singgalang.jpg",
          facilities: input.facilities?.length
            ? input.facilities
            : ["Parkir kendaraan", "Spot fotografi", "Akses pemandu lokal Pokdarwis"],
          highlights: input.highlights?.length
            ? input.highlights
            : ["Keaslian alam & budaya Nagari Guguak Tabek Sarojo"],
          status,
        },
      });
      return { ...created, createdAt: created.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  const item: TourismSpotItem = {
    id: makeId("wisata"),
    slug,
    name: input.name,
    category: input.category,
    jorong: input.jorong,
    description: input.description,
    fullStory: input.fullStory || input.description,
    openHours: input.openHours || "Setiap Hari, 08.00 – 17.00 WIB",
    ticketInfo: input.ticketInfo || "Gratis / Donasi Warga",
    address: input.address,
    contactWhatsapp: input.contactWhatsapp,
    lat: input.lat,
    lng: input.lng,
    imageUrl: input.imageUrl || "/images/wisata-sawah-singgalang.jpg",
    facilities: input.facilities?.length
      ? input.facilities
      : ["Parkir kendaraan", "Spot fotografi", "Akses pemandu lokal Pokdarwis"],
    highlights: input.highlights?.length
      ? input.highlights
      : ["Keaslian alam & budaya Nagari Guguak Tabek Sarojo"],
    status,
    createdAt: new Date().toISOString(),
  };
  store.tourismSpots.unshift(item);
  persistLocalStore(store);
  return item;
}

export async function deleteTourismSpot(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.tourismSpot.delete({ where: { id } });
      return true;
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  const before = store.tourismSpots.length;
  store.tourismSpots = store.tourismSpots.filter((t) => t.id !== id);
  persistLocalStore(store);
  return store.tourismSpots.length < before;
}

export async function updateTourismSpot(
  id: string,
  patch: Partial<Omit<TourismSpotItem, "id" | "slug" | "createdAt">>
): Promise<TourismSpotItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const updated = await prisma.tourismSpot.update({
        where: { id },
        data: patch,
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  const idx = store.tourismSpots.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  store.tourismSpots[idx] = { ...store.tourismSpots[idx], ...patch };
  persistLocalStore(store);
  return store.tourismSpots[idx];
}

export async function getMapSubmissions(status?: ApprovalStatus): Promise<MapPinSubmissionItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.mapPinSubmission.findMany({
        where: status ? { status } : undefined,
        orderBy: { createdAt: "desc" },
      });
      return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  return store.mapSubmissions
    .filter((s) => (status ? s.status === status : true))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createMapSubmission(input: {
  title: string;
  type: PinType;
  subCategory: string;
  jorong: string;
  description: string;
  address: string;
  whatsapp: string;
  priceOrTicket?: string;
  submitterName?: string;
  lat: number;
  lng: number;
  imageUrl: string;
}): Promise<MapPinSubmissionItem> {
  const fallbackImg =
    input.type === "UMKM" ? "/images/perajin-emas.jpg" : "/images/wisata-sawah-singgalang.jpg";
  const prisma = getPrisma();
  if (prisma) {
    try {
      const created = await prisma.mapPinSubmission.create({
        data: {
          title: input.title,
          type: input.type,
          subCategory: input.subCategory,
          jorong: input.jorong,
          description: input.description,
          address: input.address,
          whatsapp: input.whatsapp,
          priceOrTicket: input.priceOrTicket || "",
          submitterName: input.submitterName || "Warga Nagari",
          lat: input.lat,
          lng: input.lng,
          imageUrl: input.imageUrl || fallbackImg,
          status: "PENDING",
        },
      });
      return { ...created, createdAt: created.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  const item: MapPinSubmissionItem = {
    id: makeId("sub"),
    title: input.title,
    type: input.type,
    subCategory: input.subCategory,
    jorong: input.jorong,
    description: input.description,
    address: input.address,
    whatsapp: input.whatsapp,
    priceOrTicket: input.priceOrTicket || "",
    submitterName: input.submitterName || "Warga Nagari",
    lat: input.lat,
    lng: input.lng,
    imageUrl: input.imageUrl || fallbackImg,
    status: "PENDING",
    reviewNote: null,
    linkedSlug: null,
    createdAt: new Date().toISOString(),
  };
  store.mapSubmissions.unshift(item);
  persistLocalStore(store);
  return item;
}

export async function moderateMapSubmission(
  id: string,
  action: "APPROVE" | "REJECT" | "UPDATE_COORDS",
  options?: { lat?: number; lng?: number; reviewNote?: string }
): Promise<MapPinSubmissionItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const existing = await prisma.mapPinSubmission.findUnique({ where: { id } });
      if (!existing) return null;

      const lat = typeof options?.lat === "number" ? options.lat : existing.lat;
      const lng = typeof options?.lng === "number" ? options.lng : existing.lng;

      if (action === "UPDATE_COORDS") {
        const updated = await prisma.mapPinSubmission.update({
          where: { id },
          data: { lat, lng },
        });
        return { ...updated, createdAt: updated.createdAt.toISOString() };
      }

      if (action === "REJECT") {
        const updated = await prisma.mapPinSubmission.update({
          where: { id },
          data: {
            status: "REJECTED",
            reviewNote: options?.reviewNote ?? "Belum memenuhi kelengkapan verifikasi nagari.",
          },
        });
        return { ...updated, createdAt: updated.createdAt.toISOString() };
      }

      // APPROVE -> publish to UMKM or Tourism catalog as well so it shows everywhere
      let linkedSlug = existing.linkedSlug;
      if (!linkedSlug) {
        if (existing.type === "UMKM") {
          const createdUmkm = await createUmkmProduct({
            name: existing.title,
            category: existing.subCategory || "Perhiasan & Kerajinan Emas",
            price: parsePriceNumber(existing.priceOrTicket) || 50000,
            unit: "pcs / paket",
            description: existing.description,
            artisanName: existing.submitterName || existing.title,
            jorong: existing.jorong,
            address: existing.address,
            whatsapp: existing.whatsapp,
            lat,
            lng,
            imageUrl: existing.imageUrl,
            featured: false,
            status: "APPROVED",
          });
          linkedSlug = createdUmkm.slug;
        } else {
          const createdSpot = await createTourismSpot({
            name: existing.title,
            category: existing.subCategory || "Wisata Alam & Panorama",
            jorong: existing.jorong,
            description: existing.description,
            fullStory: existing.description,
            openHours: "Setiap Hari, 08.00 – 17.30 WIB",
            ticketInfo: existing.priceOrTicket || "Gratis / Donasi Warga",
            address: existing.address,
            contactWhatsapp: existing.whatsapp,
            lat,
            lng,
            imageUrl: existing.imageUrl,
            status: "APPROVED",
          });
          linkedSlug = createdSpot.slug;
        }
      }

      const updated = await prisma.mapPinSubmission.update({
        where: { id },
        data: {
          status: "APPROVED",
          lat,
          lng,
          linkedSlug,
          reviewNote: options?.reviewNote ?? "Disetujui & ditayangkan oleh Admin Nagari.",
        },
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  const idx = store.mapSubmissions.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  const current = store.mapSubmissions[idx];
  const lat = typeof options?.lat === "number" ? options.lat : current.lat;
  const lng = typeof options?.lng === "number" ? options.lng : current.lng;

  if (action === "UPDATE_COORDS") {
    store.mapSubmissions[idx] = { ...current, lat, lng };
    persistLocalStore(store);
    return store.mapSubmissions[idx];
  }

  if (action === "REJECT") {
    store.mapSubmissions[idx] = {
      ...current,
      status: "REJECTED",
      reviewNote: options?.reviewNote ?? "Belum memenuhi kelengkapan verifikasi nagari.",
    };
    persistLocalStore(store);
    return store.mapSubmissions[idx];
  }

  // APPROVE
  let linkedSlug = current.linkedSlug;
  if (!linkedSlug) {
    if (current.type === "UMKM") {
      const createdUmkm = await createUmkmProduct({
        name: current.title,
        category: current.subCategory || "Perhiasan & Kerajinan Emas",
        price: parsePriceNumber(current.priceOrTicket) || 50000,
        unit: "pcs / paket",
        description: current.description,
        artisanName: current.submitterName || current.title,
        jorong: current.jorong,
        address: current.address,
        whatsapp: current.whatsapp,
        lat,
        lng,
        imageUrl: current.imageUrl,
        featured: false,
        status: "APPROVED",
      });
      linkedSlug = createdUmkm.slug;
    } else {
      const createdSpot = await createTourismSpot({
        name: current.title,
        category: current.subCategory || "Wisata Alam & Panorama",
        jorong: current.jorong,
        description: current.description,
        fullStory: current.description,
        openHours: "Setiap Hari, 08.00 – 17.30 WIB",
        ticketInfo: current.priceOrTicket || "Gratis / Donasi Warga",
        address: current.address,
        contactWhatsapp: current.whatsapp,
        lat,
        lng,
        imageUrl: current.imageUrl,
        status: "APPROVED",
      });
      linkedSlug = createdSpot.slug;
    }
  }

  const latestStore = readLocalStore();
  const updatedIdx = latestStore.mapSubmissions.findIndex((s) => s.id === id);
  if (updatedIdx !== -1) {
    latestStore.mapSubmissions[updatedIdx] = {
      ...latestStore.mapSubmissions[updatedIdx],
      lat,
      lng,
      status: "APPROVED",
      linkedSlug,
      reviewNote: options?.reviewNote ?? "Disetujui & ditayangkan oleh Admin Nagari.",
    };
    persistLocalStore(latestStore);
    return latestStore.mapSubmissions[updatedIdx];
  }
  return null;
}

export async function getPublicServices(): Promise<PublicServiceItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.publicService.findMany({ orderBy: { category: "asc" } });
      if (rows.length > 0) return rows;
    } catch {
      // fallback
    }
  }
  return readLocalStore().publicServices;
}

export async function getEvacuationPoints(): Promise<EvacuationPointItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.evacuationPoint.findMany({ orderBy: { jorong: "asc" } });
      if (rows.length > 0) return rows;
    } catch {
      // fallback
    }
  }
  return readLocalStore().evacuationPoints;
}

export async function getCitizenReports(): Promise<CitizenReportItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.citizenReport.findMany({ orderBy: { createdAt: "desc" } });
      return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
    } catch {
      // fallback
    }
  }
  return readLocalStore().citizenReports;
}

export async function createCitizenReport(input: {
  reporterName: string;
  phone: string;
  jorong: string;
  category: string;
  locationDetail: string;
  description: string;
  imageUrl?: string | null;
  lat?: number | null;
  lng?: number | null;
}): Promise<CitizenReportItem> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const created = await prisma.citizenReport.create({
        data: {
          reporterName: input.reporterName,
          phone: input.phone,
          jorong: input.jorong,
          category: input.category,
          locationDetail: input.locationDetail,
          description: input.description,
          imageUrl: input.imageUrl ?? null,
          lat: input.lat ?? null,
          lng: input.lng ?? null,
          status: "BARU",
        },
      });
      return { ...created, createdAt: created.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }

  const store = readLocalStore();
  const item: CitizenReportItem = {
    id: makeId("rep"),
    reporterName: input.reporterName,
    phone: input.phone,
    jorong: input.jorong,
    category: input.category,
    locationDetail: input.locationDetail,
    description: input.description,
    imageUrl: input.imageUrl ?? null,
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    status: "BARU",
    createdAt: new Date().toISOString(),
  };
  store.citizenReports.unshift(item);
  persistLocalStore(store);
  return item;
}

export async function updateCitizenReportStatus(
  id: string,
  status: ReportStatus
): Promise<CitizenReportItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const updated = await prisma.citizenReport.update({
        where: { id },
        data: { status },
      });
      return { ...updated, createdAt: updated.createdAt.toISOString() };
    } catch {
      // fallback
    }
  }
  const store = readLocalStore();
  const idx = store.citizenReports.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  store.citizenReports[idx].status = status;
  persistLocalStore(store);
  return store.citizenReports[idx];
}

export function getDefaultAdminSeed() {
  return {
    email: DEFAULT_ADMIN_EMAIL,
    name: DEFAULT_ADMIN_NAME,
    role: "ADMIN_NAGARI",
    passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
  };
}

export * from "./pillars-store";
