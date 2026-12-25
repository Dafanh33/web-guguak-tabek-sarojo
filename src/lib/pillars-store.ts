import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getPrisma } from "./prisma";
import {
  SEED_DRONE_POINTS,
  SEED_STAKEHOLDERS,
  SEED_PARTNERSHIPS,
  SEED_HAZARD_ZONES,
  SEED_COMMUNITY_DIALOGS,
  SEED_AGRO_ZONES,
  type DroneMapPointItem,
  type DroneCategory,
  type TourismStakeholderItem,
  type UmkmPartnershipItem,
  type HazardZoneItem,
  type RiskLevel,
  type CommunityDialogItem,
  type DialogStatus,
  type AgroZoneItem,
} from "./pillars-seed-data";
import { slugify } from "./utils";

interface PillarsLocalData {
  dronePoints: DroneMapPointItem[];
  stakeholders: TourismStakeholderItem[];
  partnerships: UmkmPartnershipItem[];
  hazardZones: HazardZoneItem[];
  communityDialogs: CommunityDialogItem[];
  agroZones: AgroZoneItem[];
}

const LOCAL_FILE_PATH = path.join(process.cwd(), "data", "pillars-store.json");

const globalPillars = globalThis as unknown as {
  __sarojoPillarsStore?: PillarsLocalData;
};

function createInitial(): PillarsLocalData {
  return {
    dronePoints: structuredClone(SEED_DRONE_POINTS),
    stakeholders: structuredClone(SEED_STAKEHOLDERS),
    partnerships: structuredClone(SEED_PARTNERSHIPS),
    hazardZones: structuredClone(SEED_HAZARD_ZONES),
    communityDialogs: structuredClone(SEED_COMMUNITY_DIALOGS),
    agroZones: structuredClone(SEED_AGRO_ZONES),
  };
}

function readStore(): PillarsLocalData {
  if (globalPillars.__sarojoPillarsStore) {
    return globalPillars.__sarojoPillarsStore;
  }
  const initial = createInitial();
  try {
    if (fs.existsSync(LOCAL_FILE_PATH)) {
      const parsed = JSON.parse(
        fs.readFileSync(LOCAL_FILE_PATH, "utf8")
      ) as Partial<PillarsLocalData>;
      globalPillars.__sarojoPillarsStore = {
        dronePoints: parsed.dronePoints ?? initial.dronePoints,
        stakeholders: parsed.stakeholders?.length ? parsed.stakeholders : initial.stakeholders,
        partnerships: parsed.partnerships?.length ? parsed.partnerships : initial.partnerships,
        hazardZones: parsed.hazardZones?.length ? parsed.hazardZones : initial.hazardZones,
        communityDialogs: parsed.communityDialogs ?? initial.communityDialogs,
        agroZones: parsed.agroZones?.length ? parsed.agroZones : initial.agroZones,
      };
      return globalPillars.__sarojoPillarsStore;
    }
  } catch {
    // read-only environment fallback
  }
  globalPillars.__sarojoPillarsStore = initial;
  return initial;
}

function persistStore(store: PillarsLocalData): void {
  globalPillars.__sarojoPillarsStore = store;
  try {
    const dir = path.dirname(LOCAL_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_FILE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // read-only serverless fallback
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString("hex")}`;
}

/* ==================== DRONE MAP POINTS ==================== */
export async function getDronePoints(): Promise<DroneMapPointItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.droneMapPoint.findMany({
        orderBy: { createdAt: "desc" },
      });
      if (rows.length > 0) {
        return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
      }
    } catch {}
  }
  return [...readStore().dronePoints].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createDronePoint(input: {
  title: string;
  category: DroneCategory;
  jorong: string;
  description: string;
  elevation: number;
  lat: number;
  lng: number;
  reporterName?: string;
  whatsapp?: string;
}): Promise<DroneMapPointItem> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.droneMapPoint.create({
        data: {
          title: input.title,
          category: input.category,
          jorong: input.jorong,
          description: input.description,
          elevation: input.elevation,
          lat: input.lat,
          lng: input.lng,
          reporterName: input.reporterName || "Tim Pemetaan Nagari",
          whatsapp: input.whatsapp || "",
          status: "APPROVED",
        },
      });
      return { ...row, createdAt: row.createdAt.toISOString() };
    } catch {}
  }
  const store = readStore();
  const item: DroneMapPointItem = {
    id: makeId("drone"),
    title: input.title,
    category: input.category,
    jorong: input.jorong,
    description: input.description,
    elevation: input.elevation,
    lat: input.lat,
    lng: input.lng,
    reporterName: input.reporterName || "Tim Pemetaan Nagari",
    whatsapp: input.whatsapp || "",
    status: "APPROVED",
    createdAt: new Date().toISOString(),
  };
  store.dronePoints.unshift(item);
  persistStore(store);
  return item;
}

export async function updateDronePoint(
  id: string,
  patch: Partial<Omit<DroneMapPointItem, "id" | "createdAt">>
): Promise<DroneMapPointItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.droneMapPoint.update({ where: { id }, data: patch });
      return { ...row, createdAt: row.createdAt.toISOString() };
    } catch {}
  }
  const store = readStore();
  const idx = store.dronePoints.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  store.dronePoints[idx] = { ...store.dronePoints[idx], ...patch };
  persistStore(store);
  return store.dronePoints[idx];
}

export async function deleteDronePoint(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.droneMapPoint.delete({ where: { id } });
      return true;
    } catch {}
  }
  const store = readStore();
  const before = store.dronePoints.length;
  store.dronePoints = store.dronePoints.filter((p) => p.id !== id);
  persistStore(store);
  return store.dronePoints.length < before;
}

/* ==================== TOURISM STAKEHOLDERS ==================== */
export async function getTourismStakeholders(): Promise<TourismStakeholderItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.tourismStakeholder.findMany({
        orderBy: { name: "asc" },
      });
      if (rows.length > 0) return rows;
    } catch {}
  }
  return readStore().stakeholders;
}

export async function createTourismStakeholder(
  input: Omit<TourismStakeholderItem, "id">
): Promise<TourismStakeholderItem> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.tourismStakeholder.create({ data: input });
    } catch {}
  }
  const store = readStore();
  const item: TourismStakeholderItem = { id: makeId("stk"), ...input };
  store.stakeholders.unshift(item);
  persistStore(store);
  return item;
}

export async function updateTourismStakeholder(
  id: string,
  patch: Partial<Omit<TourismStakeholderItem, "id">>
): Promise<TourismStakeholderItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.tourismStakeholder.update({ where: { id }, data: patch });
    } catch {}
  }
  const store = readStore();
  const idx = store.stakeholders.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  store.stakeholders[idx] = { ...store.stakeholders[idx], ...patch };
  persistStore(store);
  return store.stakeholders[idx];
}

export async function deleteTourismStakeholder(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.tourismStakeholder.delete({ where: { id } });
      return true;
    } catch {}
  }
  const store = readStore();
  const before = store.stakeholders.length;
  store.stakeholders = store.stakeholders.filter((s) => s.id !== id);
  persistStore(store);
  return store.stakeholders.length < before;
}

/* ==================== UMKM PARTNERSHIPS ==================== */
export async function getUmkmPartnerships(): Promise<UmkmPartnershipItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.umkmPartnership.findMany({
        orderBy: { createdAt: "desc" },
      });
      if (rows.length > 0) return rows;
    } catch {}
  }
  return readStore().partnerships;
}

export async function createUmkmPartnership(
  input: Omit<UmkmPartnershipItem, "id">
): Promise<UmkmPartnershipItem> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.umkmPartnership.create({ data: input });
    } catch {}
  }
  const store = readStore();
  const item: UmkmPartnershipItem = { id: makeId("prt"), ...input };
  store.partnerships.unshift(item);
  persistStore(store);
  return item;
}

export async function updateUmkmPartnership(
  id: string,
  patch: Partial<Omit<UmkmPartnershipItem, "id">>
): Promise<UmkmPartnershipItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.umkmPartnership.update({ where: { id }, data: patch });
    } catch {}
  }
  const store = readStore();
  const idx = store.partnerships.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  store.partnerships[idx] = { ...store.partnerships[idx], ...patch };
  persistStore(store);
  return store.partnerships[idx];
}

export async function deleteUmkmPartnership(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.umkmPartnership.delete({ where: { id } });
      return true;
    } catch {}
  }
  const store = readStore();
  const before = store.partnerships.length;
  store.partnerships = store.partnerships.filter((p) => p.id !== id);
  persistStore(store);
  return store.partnerships.length < before;
}

/* ==================== HAZARD ZONES ==================== */
export async function getHazardZones(): Promise<HazardZoneItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.hazardZone.findMany({
        orderBy: { riskLevel: "asc" },
      });
      if (rows.length > 0) return rows;
    } catch {}
  }
  return readStore().hazardZones;
}

export async function createHazardZone(
  input: Omit<HazardZoneItem, "id">
): Promise<HazardZoneItem> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.hazardZone.create({
        data: { ...input, riskLevel: input.riskLevel as RiskLevel },
      });
    } catch {}
  }
  const store = readStore();
  const item: HazardZoneItem = { id: makeId("haz"), ...input };
  store.hazardZones.unshift(item);
  persistStore(store);
  return item;
}

export async function updateHazardZone(
  id: string,
  patch: Partial<Omit<HazardZoneItem, "id">>
): Promise<HazardZoneItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.hazardZone.update({ where: { id }, data: patch });
    } catch {}
  }
  const store = readStore();
  const idx = store.hazardZones.findIndex((h) => h.id === id);
  if (idx === -1) return null;
  store.hazardZones[idx] = { ...store.hazardZones[idx], ...patch };
  persistStore(store);
  return store.hazardZones[idx];
}

export async function deleteHazardZone(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.hazardZone.delete({ where: { id } });
      return true;
    } catch {}
  }
  const store = readStore();
  const before = store.hazardZones.length;
  store.hazardZones = store.hazardZones.filter((h) => h.id !== id);
  persistStore(store);
  return store.hazardZones.length < before;
}

/* ==================== COMMUNITY DIALOGS ==================== */
export async function getCommunityDialogs(): Promise<CommunityDialogItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.communityDialog.findMany({
        orderBy: { createdAt: "desc" },
      });
      if (rows.length > 0) {
        return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
      }
    } catch {}
  }
  return [...readStore().communityDialogs].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function createCommunityDialog(input: {
  topic: string;
  authorName: string;
  authorRole?: string;
  jorong: string;
  message: string;
}): Promise<CommunityDialogItem> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.communityDialog.create({
        data: {
          topic: input.topic,
          authorName: input.authorName,
          authorRole: input.authorRole || "Warga Nagari",
          jorong: input.jorong,
          message: input.message,
          status: "TERBUKA",
        },
      });
      return { ...row, createdAt: row.createdAt.toISOString() };
    } catch {}
  }
  const store = readStore();
  const item: CommunityDialogItem = {
    id: makeId("dlg"),
    topic: input.topic,
    authorName: input.authorName,
    authorRole: input.authorRole || "Warga Nagari",
    jorong: input.jorong,
    message: input.message,
    officialResponse: null,
    status: "TERBUKA",
    createdAt: new Date().toISOString(),
  };
  store.communityDialogs.unshift(item);
  persistStore(store);
  return item;
}

export async function updateCommunityDialog(
  id: string,
  patch: { officialResponse?: string | null; status?: DialogStatus; topic?: string; message?: string }
): Promise<CommunityDialogItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const row = await prisma.communityDialog.update({ where: { id }, data: patch });
      return { ...row, createdAt: row.createdAt.toISOString() };
    } catch {}
  }
  const store = readStore();
  const idx = store.communityDialogs.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  store.communityDialogs[idx] = { ...store.communityDialogs[idx], ...patch };
  persistStore(store);
  return store.communityDialogs[idx];
}

export async function deleteCommunityDialog(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.communityDialog.delete({ where: { id } });
      return true;
    } catch {}
  }
  const store = readStore();
  const before = store.communityDialogs.length;
  store.communityDialogs = store.communityDialogs.filter((d) => d.id !== id);
  persistStore(store);
  return store.communityDialogs.length < before;
}

/* ==================== AGRO ZONES ==================== */
export async function getAgroZones(): Promise<AgroZoneItem[]> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      const rows = await prisma.agroZone.findMany({ orderBy: { name: "asc" } });
      if (rows.length > 0) return rows;
    } catch {}
  }
  return readStore().agroZones;
}

export async function createAgroZone(
  input: Omit<AgroZoneItem, "id" | "slug"> & { slug?: string }
): Promise<AgroZoneItem> {
  const slug =
    input.slug?.trim() || `${slugify(input.name)}-${crypto.randomBytes(2).toString("hex")}`;
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.agroZone.create({
        data: { ...input, slug },
      });
    } catch {}
  }
  const store = readStore();
  const item: AgroZoneItem = {
    ...input,
    id: makeId("agro"),
    slug,
  };
  store.agroZones.unshift(item);
  persistStore(store);
  return item;
}

export async function updateAgroZone(
  id: string,
  patch: Partial<Omit<AgroZoneItem, "id" | "slug">>
): Promise<AgroZoneItem | null> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      return await prisma.agroZone.update({ where: { id }, data: patch });
    } catch {}
  }
  const store = readStore();
  const idx = store.agroZones.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  store.agroZones[idx] = { ...store.agroZones[idx], ...patch };
  persistStore(store);
  return store.agroZones[idx];
}

export async function deleteAgroZone(id: string): Promise<boolean> {
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.agroZone.delete({ where: { id } });
      return true;
    } catch {}
  }
  const store = readStore();
  const before = store.agroZones.length;
  store.agroZones = store.agroZones.filter((a) => a.id !== id);
  persistStore(store);
  return store.agroZones.length < before;
}
