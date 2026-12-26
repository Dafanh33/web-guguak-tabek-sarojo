/**
 * 1:1 Scale Real Terrarium DEM + Geomorphological Analytical Horizon Engine
 * + Live Esri World Imagery Satellite Mosaic + GPU Shadow Heightmap
 *
 * Coordinate convention (Right-handed Y-up local tangent plane):
 *  +X = East (meters)
 *  +Y = Elevation above sea level (mdpl, meters)
 *  -Z = North (meters), +Z = South (meters)
 */

export const METERS_PER_DEG_LAT = 111320;
export const DEFAULT_ORIGIN_LAT = -0.3138;
export const DEFAULT_ORIGIN_LNG = 100.3595;

export function latLngToLocalXZ(
  lat: number,
  lng: number,
  originLat: number,
  originLng: number
): { x: number; z: number } {
  const cosLat = Math.cos((originLat * Math.PI) / 180);
  return {
    x: (lng - originLng) * METERS_PER_DEG_LAT * cosLat,
    z: -(lat - originLat) * METERS_PER_DEG_LAT,
  };
}

export function localXZToLatLng(
  x: number,
  z: number,
  originLat: number,
  originLng: number
): { lat: number; lng: number } {
  const cosLat = Math.max(0.2, Math.cos((originLat * Math.PI) / 180));
  return {
    lat: originLat - z / METERS_PER_DEG_LAT,
    lng: originLng + x / (METERS_PER_DEG_LAT * cosLat),
  };
}

function latLngToTileFloat(lat: number, lng: number, zoom: number): { fx: number; fy: number } {
  const n = Math.pow(2, zoom);
  const fx = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const fy =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { fx, fy };
}

function tileToLatLng(tx: number, ty: number, zoom: number): { lat: number; lng: number } {
  const n = Math.pow(2, zoom);
  const lng = (tx / n) * 360 - 180;
  const nRad = Math.PI - (2 * Math.PI * ty) / n;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(nRad) - Math.exp(-nRad)));
  return { lat, lng };
}

/** Deterministic smooth 2D value noise for organic volcanic ridges & rolling highland valleys */
function hash2(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number, octaves = 3): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * (smoothNoise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.04;
    amp *= 0.48;
  }
  return val;
}

/**
 * Geographically faithful Bukik Barisan / Kabupaten Agam geomorphological elevation baseline (mdpl).
 * Ensures instant frame-0 MSFS-smooth conical mountains & seamless 60 km horizon even before
 * AWS Terrarium DEM tiles finish downloading, and blends smoothly beyond loaded DEM tiles.
 */
export function sampleAnalyticalElevation(lat: number, lng: number): number {
  const p = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
  const x = p.x;
  const z = p.z;

  // Base Agam highland plateau (~935 mdpl) gently sloping toward Bukik Barisan
  let h = 935 + fbm2D(x * 0.00018, z * 0.00018, 3) * 85;

  // 1. Gunung Singgalang conical stratovolcano (2,877 mdpl at -0.3900, 100.3310)
  const sing = latLngToLocalXZ(-0.39, 100.331, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
  const dsx = x - sing.x;
  const dsz = z - sing.z;
  const dSing = Math.hypot(dsx, dsz);
  if (dSing < 14000) {
    const t = Math.max(0, 1 - dSing / 13500);
    // Volcanic fluted ridges radiating from summit cone
    const angle = Math.atan2(dsz, dsx);
    const flute = Math.sin(angle * 7 + dSing * 0.0004) * 55 * t * (1 - t);
    const cone = 1945 * Math.pow(t, 1.55) + flute;
    // Small summit crater Telaga Dewi dip right at peak
    const crater = dSing < 420 ? -55 * Math.pow(1 - dSing / 420, 2) : 0;
    h += cone + crater;
  }

  // 2. Gunung Tandikat twin volcano cone (2,438 mdpl at -0.4330, 100.3170)
  const tand = latLngToLocalXZ(-0.433, 100.317, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
  const dTand = Math.hypot(x - tand.x, z - tand.z);
  if (dTand < 12000) {
    const t = Math.max(0, 1 - dTand / 11500);
    h += 1510 * Math.pow(t, 1.6);
  }

  // 3. Gunung Marapi majestic eastern volcanic cone (2,891 mdpl at -0.3810, 100.4730)
  const marapi = latLngToLocalXZ(-0.381, 100.473, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
  const dmx = x - marapi.x;
  const dmz = z - marapi.z;
  const dMarapi = Math.hypot(dmx, dmz);
  if (dMarapi < 16000) {
    const t = Math.max(0, 1 - dMarapi / 15500);
    const angle = Math.atan2(dmz, dmx);
    const flute = Math.sin(angle * 9 - dMarapi * 0.0003) * 65 * t * (1 - t);
    h += 1960 * Math.pow(t, 1.52) + flute;
  }

  // 4. Danau Maninjau Volcanic Caldera (water level 461 mdpl centered at -0.3300, 100.1950)
  // Rim rises around Kelok 44 (-0.3147, 100.2285) then plunges steeply to caldera lake!
  const maninjau = latLngToLocalXZ(-0.33, 100.195, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
  const rx = (x - maninjau.x) / 4200; // East-West caldera half-width ~4.2km
  const rz = (z - maninjau.z) / 7600; // North-South caldera half-length ~7.6km
  const rCaldera = Math.hypot(rx, rz);
  if (rCaldera < 1.95) {
    if (rCaldera < 0.88) {
      h = 461; // Mirror surface of Danau Maninjau
    } else if (rCaldera < 1.38) {
      // Steep sculpted Kelok 44 caldera cliff wall rising from 461 mdpl to ~1,040 mdpl rim
      const u = (rCaldera - 0.88) / 0.5;
      const smoothU = u * u * (3 - 2 * u);
      const rimHeight = 1040 + fbm2D(x * 0.0007, z * 0.0007, 2) * 75;
      h = 461 + (rimHeight - 461) * smoothU;
    } else {
      const u = 1 - (rCaldera - 1.38) / 0.57;
      h += 120 * u * u;
    }
  }

  // 5. Ngarai Sianok Dramatic Carved Canyon passing beneath Jembatan Gantung (-0.3097, 100.3638)
  // River valley axis runs from (-0.285, 100.352) through (-0.3097, 100.3638) to (-0.332, 100.382)
  const pBridge = latLngToLocalXZ(-0.3097, 100.3638, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
  // Rotate into canyon-aligned frame (axis ~ SE 148 deg)
  const cx = x - pBridge.x;
  const cz = z - pBridge.z;
  const along = cx * 0.58 + cz * 0.81;
  const meander = Math.sin(along * 0.0014) * 165 + Math.cos(along * 0.0006) * 120;
  const across = cx * 0.81 - cz * 0.58 - meander;

  if (Math.abs(along) < 7500 && Math.abs(across) < 520) {
    const alongMask = Math.max(0, 1 - Math.pow(along / 7500, 4));
    const absAcross = Math.abs(across);
    // Steep iconic vertical tuff walls (~140m canyon drop!)
    const wallT = Math.max(0, Math.min(1, (absAcross - 95) / 145));
    const wallSmooth = wallT * wallT * (3 - 2 * wallT);
    const canyonDrop = (1 - wallSmooth) * 145 * alongMask;
    h -= canyonDrop;
  }

  // Gentle local micro-relief so hills feel lush and natural
  h += fbm2D(x * 0.0012, z * 0.0012, 2) * 14;

  return Math.max(461, h);
}

interface DemTile {
  key: string;
  z: number;
  x: number;
  y: number;
  data: Float32Array; // 256 x 256 smoothed meters
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleTileBicubic(data: Float32Array, px: number, py: number): number {
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const fx = px - ix;
  const fy = py - iy;

  const get = (cx: number, cy: number) => {
    const x = Math.max(0, Math.min(255, cx));
    const y = Math.max(0, Math.min(255, cy));
    return data[y * 256 + x];
  };

  const rows: [number, number, number, number] = [0, 0, 0, 0];
  for (let j = -1; j <= 2; j++) {
    rows[j + 1] = catmullRom(
      get(ix - 1, iy + j),
      get(ix, iy + j),
      get(ix + 1, iy + j),
      get(ix + 2, iy + j),
      fx
    );
  }
  return catmullRom(rows[0], rows[1], rows[2], rows[3], fy);
}

/**
 * Streams real AWS Open Data Terrarium DEM tiles (z11 regional + z12 local),
 * pre-smooths SRTM quantization noise, and interpolates bicubically so every slope
 * is Microsoft Flight Simulator-smooth while preserving true 1:1 West Sumatra topography.
 */
export class TerrariumDemEngine {
  private tiles = new Map<string, DemTile>();
  private loading = new Set<string>();
  private failed = new Set<string>();
  private decodeCanvas: HTMLCanvasElement | null = null;
  private decodeCtx: CanvasRenderingContext2D | null = null;
  public revision = 0;

  constructor() {
    if (typeof document !== "undefined") {
      this.decodeCanvas = document.createElement("canvas");
      this.decodeCanvas.width = 256;
      this.decodeCanvas.height = 256;
      this.decodeCtx = this.decodeCanvas.getContext("2d", { willReadFrequently: true });
    }
  }

  /** Prefetches z11 (wide Agam coverage) and z12 (high-detail local) DEM tiles around (lat, lng) */
  public prefetchAround(lat: number, lng: number): void {
    if (typeof window === "undefined") return;

    // z11 (~19km per tile): 3x3 covers ~57km x 57km (all of Agam, Singgalang, Marapi, Maninjau!)
    const t11 = latLngToTileFloat(lat, lng, 11);
    const tx11 = Math.floor(t11.fx);
    const ty11 = Math.floor(t11.fy);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        this.requestTile(11, tx11 + dx, ty11 + dy);
      }
    }

    // z12 (~9.7km per tile): 3x3 around drone for crisp local canyon & Nagari topography
    const t12 = latLngToTileFloat(lat, lng, 12);
    const tx12 = Math.floor(t12.fx);
    const ty12 = Math.floor(t12.fy);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        this.requestTile(12, tx12 + dx, ty12 + dy);
      }
    }
  }

  private requestTile(z: number, x: number, y: number): void {
    const key = `${z}/${x}/${y}`;
    if (this.tiles.has(key) || this.loading.has(key) || this.failed.has(key)) return;
    this.loading.add(key);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      this.loading.delete(key);
      if (!this.decodeCtx) return;
      try {
        this.decodeCtx.clearRect(0, 0, 256, 256);
        this.decodeCtx.drawImage(img, 0, 0, 256, 256);
        const rgba = this.decodeCtx.getImageData(0, 0, 256, 256).data;
        const raw = new Float32Array(256 * 256);
        for (let i = 0; i < 256 * 256; i++) {
          const r = rgba[i * 4];
          const g = rgba[i * 4 + 1];
          const b = rgba[i * 4 + 2];
          raw[i] = r * 256 + g + b / 256 - 32768;
        }

        // Gentle 3x3 Gaussian pre-filter removes SRTM integer stair-stepping for MSFS-smooth hills
        const smooth = new Float32Array(256 * 256);
        for (let py = 0; py < 256; py++) {
          const y0 = Math.max(0, py - 1);
          const y2 = Math.min(255, py + 1);
          for (let px = 0; px < 256; px++) {
            const x0 = Math.max(0, px - 1);
            const x2 = Math.min(255, px + 1);
            const val =
              (raw[y0 * 256 + x0] +
                2 * raw[y0 * 256 + px] +
                raw[y0 * 256 + x2] +
                2 * raw[py * 256 + x0] +
                4 * raw[py * 256 + px] +
                2 * raw[py * 256 + x2] +
                raw[y2 * 256 + x0] +
                2 * raw[y2 * 256 + px] +
                raw[y2 * 256 + x2]) /
              16;
            smooth[py * 256 + px] = val;
          }
        }

        this.tiles.set(key, { key, z, x, y, data: smooth });
        this.revision++;
      } catch {
        this.failed.add(key);
      }
    };
    img.onerror = () => {
      this.loading.delete(key);
      this.failed.add(key);
    };
    img.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  }

  /**
   * Samples smooth 1:1 terrain elevation (mdpl).
   * Prefers bicubic z12 Terrarium DEM -> z11 Terrarium DEM -> smooth geomorphological fallback.
   */
  public sampleElevation(lat: number, lng: number): number {
    for (const z of [12, 11]) {
      const { fx, fy } = latLngToTileFloat(lat, lng, z);
      const tx = Math.floor(fx);
      const ty = Math.floor(fy);
      const tile = this.tiles.get(`${z}/${tx}/${ty}`);
      if (tile) {
        const px = (fx - tx) * 255;
        const py = (fy - ty) * 255;
        const h = sampleTileBicubic(tile.data, px, py);
        if (Number.isFinite(h) && h > -100 && h < 5000) {
          return h;
        }
      }
    }
    return sampleAnalyticalElevation(lat, lng);
  }

  /**
   * Raymarches from drone 3D position toward sun direction against live DEM elevation.
   * Returns 0 = fully sunlit, 1 = completely occluded behind mountain/cliff (triggers God Rays!).
   */
  public computeSunOcclusion(
    lat: number,
    lng: number,
    altMsl: number,
    sunDir: { x: number; y: number; z: number }
  ): number {
    if (sunDir.y <= 0.01) return 1;
    const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    let maxBlock = 0;
    const steps = [60, 140, 280, 520, 900, 1500, 2400, 3800, 5600, 8200];
    for (let i = 0; i < steps.length; i++) {
      const dist = steps[i];
      const rayEast = sunDir.x * dist;
      const rayNorth = -sunDir.z * dist;
      const rayAlt = altMsl + sunDir.y * dist;
      const sLat = lat + rayNorth / METERS_PER_DEG_LAT;
      const sLng = lng + rayEast / (METERS_PER_DEG_LAT * cosLat);
      const terrainH = this.sampleElevation(sLat, sLng);
      const diff = terrainH - rayAlt;
      if (diff > -15) {
        const occ = Math.max(0, Math.min(1, (diff + 15) / 55));
        if (occ > maxBlock) maxBlock = occ;
        if (maxBlock >= 0.99) return 1;
      }
    }
    return maxBlock;
  }

  /**
   * Builds a 128x128 normalized elevation DataTexture buffer covering `spanMeters` around (centerLat, centerLng)
   * for real-time GPU terrain shadow raymarching in the fragment shader.
   */
  public fillShadowHeightmap(
    outRGBA: Uint8Array,
    size: number,
    centerLat: number,
    centerLng: number,
    spanMeters: number
  ): { minH: number; maxH: number } {
    const minH = 400;
    const maxH = 3100;
    const range = maxH - minH;
    const half = spanMeters * 0.5;
    for (let j = 0; j < size; j++) {
      const v = j / (size - 1);
      const z = (v - 0.5) * spanMeters; // -half (North) .. +half (South)
      for (let i = 0; i < size; i++) {
        const u = i / (size - 1);
        const x = (u - 0.5) * spanMeters; // -half (West) .. +half (East)
        const { lat, lng } = localXZToLatLng(x, z, centerLat, centerLng);
        const h = this.sampleElevation(lat, lng);
        const norm = Math.max(0, Math.min(1, (h - minH) / range));
        // Encode 16-bit precision across R and G channels for silky smooth GPU shadows!
        const val16 = Math.round(norm * 65535);
        const idx = (j * size + i) * 4;
        outRGBA[idx] = (val16 >> 8) & 255;
        outRGBA[idx + 1] = val16 & 255;
        outRGBA[idx + 2] = 0;
        outRGBA[idx + 3] = 255;
      }
    }
    return { minH, maxH };
  }
}

/**
 * Streams real Esri World Imagery satellite tiles (CORS-enabled) into a crisp 1024x1024
 * dynamic mosaic texture aligned 1:1 with the Three.js MSFS terrain shader.
 */
export class SatelliteMosaicEngine {
  public readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private zoom = 14;
  private gridRadius = 2; // 4x4 tiles at z14 = 1024x1024 px crisp ~9.7 km x 9.7 km aerial imagery!
  private centerTx = -1;
  private centerTy = -1;
  public bounds = { minLat: -0.4, maxLat: -0.2, minLng: 100.2, maxLng: 100.5 };
  public ready = false;
  public onUpdate?: () => void;

  constructor() {
    this.canvas =
      typeof document !== "undefined"
        ? document.createElement("canvas")
        : ({} as HTMLCanvasElement);
    if (typeof document !== "undefined") {
      this.canvas.width = 1024;
      this.canvas.height = 1024;
      this.ctx = this.canvas.getContext("2d");
      if (this.ctx) {
        this.ctx.fillStyle = "#2d5234";
        this.ctx.fillRect(0, 0, 1024, 1024);
      }
    } else {
      this.ctx = null;
    }
  }

  public updateAround(lat: number, lng: number): void {
    if (typeof window === "undefined" || !this.ctx) return;
    const { fx, fy } = latLngToTileFloat(lat, lng, this.zoom);
    const tx = Math.floor(fx);
    const ty = Math.floor(fy);

    if (tx === this.centerTx && ty === this.centerTy) return;
    this.centerTx = tx;
    this.centerTy = ty;

    const startTx = tx - this.gridRadius;
    const startTy = ty - this.gridRadius;
    const count = this.gridRadius * 2; // 4x4

    const nw = tileToLatLng(startTx, startTy, this.zoom);
    const se = tileToLatLng(startTx + count, startTy + count, this.zoom);
    this.bounds = {
      minLat: se.lat,
      maxLat: nw.lat,
      minLng: nw.lng,
      maxLng: se.lng,
    };

    for (let dy = 0; dy < count; dy++) {
      for (let dx = 0; dx < count; dx++) {
        const tileX = startTx + dx;
        const tileY = startTy + dy;
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          if (!this.ctx) return;
          // Guard against stale tiles if drone teleported
          if (tx !== this.centerTx || ty !== this.centerTy) return;
          this.ctx.drawImage(img, dx * 256, dy * 256, 256, 256);
          this.ready = true;
          this.onUpdate?.();
        };
        img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${this.zoom}/${tileY}/${tileX}`;
      }
    }
  }
}
