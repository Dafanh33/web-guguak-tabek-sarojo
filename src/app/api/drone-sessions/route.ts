import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface DroneSessionDTO {
  id: string;
  pilotName: string;
  registrationNo: string;
  presetId: "aerial" | "fpv" | "cinewhoop";
  lat: number;
  lng: number;
  altMsl: number;
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  speedKmh: number;
  throttlePower: number;
  lightsOn: boolean;
  lastSeenAt: string;
}

const ACTIVE_WINDOW_MS = 16_000;
const STALE_PURGE_MS = 45_000;
const VALID_PRESETS = new Set(["aerial", "fpv", "cinewhoop"]);

// In-memory fallback store when PostgreSQL is temporarily unreachable
const globalForSessions = globalThis as unknown as {
  __droneSessionsFallback?: Map<string, DroneSessionDTO & { ts: number }>;
};

function getMemoryMap() {
  if (!globalForSessions.__droneSessionsFallback) {
    globalForSessions.__droneSessionsFallback = new Map();
  }
  return globalForSessions.__droneSessionsFallback;
}

function sanitizeText(val: unknown, fallback: string, maxLen: number): string {
  const s = String(val ?? "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
  return s || fallback;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function pruneMemory(nowMs: number) {
  const map = getMemoryMap();
  for (const [key, item] of map.entries()) {
    if (nowMs - item.ts > ACTIVE_WINDOW_MS) {
      map.delete(key);
    }
  }
}

export async function GET(req: NextRequest) {
  const excludeId = req.nextUrl.searchParams.get("excludeId") || "";
  const now = new Date();
  const cutoff = new Date(now.getTime() - ACTIVE_WINDOW_MS);
  const prisma = getPrisma();

  if (prisma) {
    try {
      const rows = await prisma.activeDroneSession.findMany({
        where: {
          lastSeenAt: { gte: cutoff },
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        orderBy: { lastSeenAt: "desc" },
        take: 32,
      });

      const sessions: DroneSessionDTO[] = rows.map((r) => ({
        id: r.id,
        pilotName: r.pilotName,
        registrationNo: r.registrationNo,
        presetId: (VALID_PRESETS.has(r.presetId) ? r.presetId : "aerial") as
          | "aerial"
          | "fpv"
          | "cinewhoop",
        lat: r.lat,
        lng: r.lng,
        altMsl: r.altMsl,
        yawDeg: r.yawDeg,
        pitchDeg: r.pitchDeg,
        rollDeg: r.rollDeg,
        speedKmh: r.speedKmh,
        throttlePower: r.throttlePower,
        lightsOn: r.lightsOn,
        lastSeenAt: r.lastSeenAt.toISOString(),
      }));

      return NextResponse.json({
        sessions,
        serverTime: now.toISOString(),
      });
    } catch (err) {
      console.error("ActiveDroneSession GET error:", err);
    }
  }

  const nowMs = Date.now();
  pruneMemory(nowMs);
  const sessions = Array.from(getMemoryMap().values())
    .filter((s) => s.id !== excludeId)
    .map(({ ts: _ts, ...dto }) => dto);

  return NextResponse.json({
    sessions,
    serverTime: now.toISOString(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const id = sanitizeText(body.id, "", 64);
    if (!id) {
      return NextResponse.json(
        { error: "Identitas sesi pilot diperlukan." },
        { status: 400 }
      );
    }

    const pilotName = sanitizeText(body.pilotName, "Pilot Nagari", 36);
    const registrationNo = sanitizeText(body.registrationNo, "IVK-DRN-001", 20).toUpperCase();
    const presetId = (
      VALID_PRESETS.has(body.presetId) ? body.presetId : "aerial"
    ) as "aerial" | "fpv" | "cinewhoop";
    const lat = clampNum(body.lat, -6, 6, -0.3138);
    const lng = clampNum(body.lng, 94, 110, 100.3595);
    const altMsl = clampNum(body.altMsl, 0, 5000, 1000);
    const yawDeg = clampNum(body.yawDeg, -360, 360, 0);
    const pitchDeg = clampNum(body.pitchDeg, -180, 180, 0);
    const rollDeg = clampNum(body.rollDeg, -180, 180, 0);
    const speedKmh = clampNum(body.speedKmh, 0, 220, 0);
    const throttlePower = clampNum(body.throttlePower, 0, 1, 0.4);
    const lightsOn = Boolean(body.lightsOn);

    const now = new Date();
    const cutoff = new Date(now.getTime() - ACTIVE_WINDOW_MS);
    const purgeBefore = new Date(now.getTime() - STALE_PURGE_MS);
    const prisma = getPrisma();

    if (prisma) {
      try {
        await prisma.activeDroneSession.upsert({
          where: { id },
          create: {
            id,
            pilotName,
            registrationNo,
            presetId,
            lat,
            lng,
            altMsl,
            yawDeg,
            pitchDeg,
            rollDeg,
            speedKmh,
            throttlePower,
            lightsOn,
            lastSeenAt: now,
          },
          update: {
            pilotName,
            registrationNo,
            presetId,
            lat,
            lng,
            altMsl,
            yawDeg,
            pitchDeg,
            rollDeg,
            speedKmh,
            throttlePower,
            lightsOn,
            lastSeenAt: now,
          },
        });

        // Opportunistic cleanup of expired sessions (~10% of syncs to keep writes minimal)
        if (Math.random() < 0.12) {
          prisma.activeDroneSession
            .deleteMany({ where: { lastSeenAt: { lt: purgeBefore } } })
            .catch(() => {});
        }

        const others = await prisma.activeDroneSession.findMany({
          where: {
            id: { not: id },
            lastSeenAt: { gte: cutoff },
          },
          orderBy: { lastSeenAt: "desc" },
          take: 32,
        });

        const sessions: DroneSessionDTO[] = others.map((r) => ({
          id: r.id,
          pilotName: r.pilotName,
          registrationNo: r.registrationNo,
          presetId: (VALID_PRESETS.has(r.presetId) ? r.presetId : "aerial") as
            | "aerial"
            | "fpv"
            | "cinewhoop",
          lat: r.lat,
          lng: r.lng,
          altMsl: r.altMsl,
          yawDeg: r.yawDeg,
          pitchDeg: r.pitchDeg,
          rollDeg: r.rollDeg,
          speedKmh: r.speedKmh,
          throttlePower: r.throttlePower,
          lightsOn: r.lightsOn,
          lastSeenAt: r.lastSeenAt.toISOString(),
        }));

        return NextResponse.json({
          ok: true,
          sessions,
          serverTime: now.toISOString(),
        });
      } catch (err) {
        console.error("ActiveDroneSession POST DB error, falling back:", err);
      }
    }

    // Fallback in-memory sync
    const nowMs = Date.now();
    const map = getMemoryMap();
    map.set(id, {
      id,
      pilotName,
      registrationNo,
      presetId,
      lat,
      lng,
      altMsl,
      yawDeg,
      pitchDeg,
      rollDeg,
      speedKmh,
      throttlePower,
      lightsOn,
      lastSeenAt: now.toISOString(),
      ts: nowMs,
    });
    pruneMemory(nowMs);
    const sessions = Array.from(map.values())
      .filter((s) => s.id !== id)
      .map(({ ts: _ts, ...dto }) => dto);

    return NextResponse.json({
      ok: true,
      sessions,
      serverTime: now.toISOString(),
    });
  } catch (err) {
    console.error("Drone session POST error:", err);
    return NextResponse.json(
      { error: "Gagal menyinkronkan sesi terbang." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    return NextResponse.json({ ok: true });
  }

  getMemoryMap().delete(id);
  const prisma = getPrisma();
  if (prisma) {
    try {
      await prisma.activeDroneSession.deleteMany({ where: { id } });
    } catch {
      // Ignore if already removed
    }
  }
  return NextResponse.json({ ok: true });
}
