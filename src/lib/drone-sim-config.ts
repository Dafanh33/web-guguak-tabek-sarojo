export type DronePresetId = "aerial" | "fpv" | "cinewhoop";
export type SensitivityLevel = "low" | "normal" | "pro";
export type InputMode = "keyboard" | "gamepad" | "touch";
export type CameraMode = "third-person" | "fpv" | "top-down" | "orbit";
export type TimeSpeedMultiplier = 1 | 10 | 60;

export interface CameraModeMeta {
  id: CameraMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const CAMERA_MODES: CameraModeMeta[] = [
  {
    id: "third-person",
    label: "Third-Person Chase",
    shortLabel: "Chase",
    description: "Mengikuti dari belakang atas drone dengan peredam halus",
  },
  {
    id: "fpv",
    label: "First-Person View (FPV)",
    shortLabel: "FPV",
    description: "Kamera moncong bebas hambatan dengan manuver 360°",
  },
  {
    id: "top-down",
    label: "Gimbal Survei 90°",
    shortLabel: "90°",
    description: "Tegak lurus ke bawah untuk pemetaan lahan & UMKM",
  },
  {
    id: "orbit",
    label: "Cinematic Orbit",
    shortLabel: "Orbit",
    description: "Kamera sinematik mengitari drone di udara",
  },
];

export function cycleCameraMode(current: CameraMode): CameraMode {
  const idx = CAMERA_MODES.findIndex((m) => m.id === current);
  return CAMERA_MODES[(idx + 1) % CAMERA_MODES.length].id;
}

export interface DronePreset {
  id: DronePresetId;
  name: string;
  tag: string;
  flightModeLabel: string;
  useCase: string;
  maxSpeedKmh: number;
  maxSpeedMs: number;
  maxClimbMs: number;
  maxTiltDeg: number;
  yawRateDegS: number;
  acroPitchRateDegS: number;
  acroRollRateDegS: number;
  autoLevel: boolean;
  positionHoldDamping: number;
  verticalDamping: number;
  thrustAccel: number;
  expo: number;
  windResistance: number;
  massKg: number;
  dragAreaM2: number;
  baseFreqHz: number;
  maxFreqHz: number;
  audioTone: "deep" | "scream" | "smooth";
  bodyColor: string;
  accentColor: string;
}

export const DRONE_PRESETS: Record<DronePresetId, DronePreset> = {
  aerial: {
    id: "aerial",
    name: "DJI-Style Aerial Explorer",
    tag: "Survei",
    flightModeLabel: "Stabilized / GPS Auto-Hover",
    useCase: "Pemetaan UMKM, survei sawah & agro, sinematografi stabil.",
    maxSpeedKmh: 60,
    maxSpeedMs: 16.7,
    maxClimbMs: 8.0,
    maxTiltDeg: 26,
    yawRateDegS: 82,
    acroPitchRateDegS: 85,
    acroRollRateDegS: 85,
    autoLevel: true,
    positionHoldDamping: 4.4,
    verticalDamping: 4.8,
    thrustAccel: 24,
    expo: 0.44,
    windResistance: 0.92,
    massKg: 0.9,
    dragAreaM2: 0.045,
    baseFreqHz: 94,
    maxFreqHz: 218,
    audioTone: "deep",
    bodyColor: "#ECE9E2",
    accentColor: "#B45309",
  },
  fpv: {
    id: "fpv",
    name: "FPV Racing 5-Inch",
    tag: "Akrobatik",
    flightModeLabel: "Acro / Manual 360°",
    useCase: "Manuver miring melewati celah tebing Ngarai Sianok & kolong jembatan.",
    maxSpeedKmh: 130,
    maxSpeedMs: 36.1,
    maxClimbMs: 19,
    maxTiltDeg: 180,
    yawRateDegS: 165,
    acroPitchRateDegS: 205,
    acroRollRateDegS: 235,
    autoLevel: false,
    positionHoldDamping: 0.58,
    verticalDamping: 0.72,
    thrustAccel: 48,
    expo: 0.56,
    windResistance: 0.74,
    massKg: 0.68,
    dragAreaM2: 0.032,
    baseFreqHz: 188,
    maxFreqHz: 560,
    audioTone: "scream",
    bodyColor: "#1F2421",
    accentColor: "#D97706",
  },
  cinewhoop: {
    id: "cinewhoop",
    name: "Cinewhoop Micro",
    tag: "Presisi",
    flightModeLabel: "Cine / Ducted Smooth",
    useCase: "Terbang rendah halus menyusuri Rumah Gadang & Jembatan Gantung.",
    maxSpeedKmh: 40,
    maxSpeedMs: 11.1,
    maxClimbMs: 5.8,
    maxTiltDeg: 17,
    yawRateDegS: 60,
    acroPitchRateDegS: 62,
    acroRollRateDegS: 62,
    autoLevel: true,
    positionHoldDamping: 5.6,
    verticalDamping: 5.5,
    thrustAccel: 17,
    expo: 0.65,
    windResistance: 0.86,
    massKg: 0.36,
    dragAreaM2: 0.038,
    baseFreqHz: 124,
    maxFreqHz: 258,
    audioTone: "smooth",
    bodyColor: "#064E3B",
    accentColor: "#F59E0B",
  },
};

export const SENSITIVITY_MULTIPLIERS: Record<
  SensitivityLevel,
  { label: string; factor: number; desc: string }
> = {
  low: {
    label: "Halus",
    factor: 0.62,
    desc: "Sangat lembut untuk video sinematik & celah sempit",
  },
  normal: {
    label: "Normal",
    factor: 1.0,
    desc: "Seimbang & presisi untuk jelajah harian",
  },
  pro: {
    label: "Agresif",
    factor: 1.38,
    desc: "Respons cepat untuk akrobatik & jelajah jarak jauh",
  },
};

export interface QuickSpawnPoint {
  id: string;
  label: string;
  region: string;
  lat: number;
  lng: number;
  groundHintMsl: number;
  spawnAgl: number;
  yawDeg: number;
}

export const SIM_QUICK_SPAWNS: QuickSpawnPoint[] = [
  {
    id: "guguak-tabek-sarojo",
    label: "Guguak Tabek Sarojo (952 mdpl)",
    region: "Pusat Nagari · 3 Jorong",
    lat: -0.3138,
    lng: 100.3595,
    groundHintMsl: 952,
    spawnAgl: 55,
    yawDeg: 195, // Looking toward Gunung Singgalang & Nagari panorama
  },
  {
    id: "jembatan-gantung",
    label: "Jembatan Gantung",
    region: "Guguak Randah – Bukittinggi",
    lat: -0.3097,
    lng: 100.3638,
    groundHintMsl: 882,
    spawnAgl: 42,
    yawDeg: 50,
  },
  {
    id: "koto-gadang",
    label: "Koto Gadang",
    region: "Kecamatan IV Koto",
    lat: -0.3189,
    lng: 100.3502,
    groundHintMsl: 928,
    spawnAgl: 55,
    yawDeg: 315,
  },
  {
    id: "ngarai-sianok",
    label: "Ngarai Sianok",
    region: "Celah Tebing & Sungai",
    lat: -0.3088,
    lng: 100.3662,
    groundHintMsl: 805,
    spawnAgl: 58,
    yawDeg: 220,
  },
  {
    id: "sungai-landia",
    label: "Sungai Landia",
    region: "Perbukitan IV Koto",
    lat: -0.3315,
    lng: 100.2895,
    groundHintMsl: 1025,
    spawnAgl: 68,
    yawDeg: 110,
  },
  {
    id: "balingka",
    label: "Balingka",
    region: "Lereng Utara Singgalang",
    lat: -0.3498,
    lng: 100.3396,
    groundHintMsl: 1060,
    spawnAgl: 75,
    yawDeg: 195,
  },
  {
    id: "gunung-singgalang",
    label: "Gunung Singgalang (2.877 mdpl)",
    region: "Puncak Kerucut Agam",
    lat: -0.379,
    lng: 100.334,
    groundHintMsl: 2380,
    spawnAgl: 180,
    yawDeg: 192,
  },
  {
    id: "kelok-44",
    label: "Kelok 44 & Danau Maninjau",
    region: "Kaldera Maninjau · Agam",
    lat: -0.3147,
    lng: 100.2285,
    groundHintMsl: 920,
    spawnAgl: 110,
    yawDeg: 260,
  },
  {
    id: "gunung-marapi",
    label: "Gunung Marapi (2.891 mdpl)",
    region: "Panorama Timur Agam",
    lat: -0.368,
    lng: 100.456,
    groundHintMsl: 2290,
    spawnAgl: 210,
    yawDeg: 132,
  },
];

export interface StickInputs {
  throttle: number; // -1 (down) to +1 (up)
  yaw: number;      // -1 (left) to +1 (right)
  pitch: number;    // -1 (backward) to +1 (forward)
  roll: number;     // -1 (left) to +1 (right)
  gimbal: number;   // -1 (tilt down) to +1 (tilt up)
}

export interface DroneState {
  lat: number;
  lng: number;
  altMsl: number;
  groundElevMsl: number;
  agl: number;
  vx: number; // East (m/s)
  vy: number; // North (m/s)
  vz: number; // Up (m/s)
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  gimbalDeg: number;
  throttlePower: number;
  speedKmh: number;
  angularRateDegS: number; // Drives blade-tip condensation trails during sharp maneuvers
  grounded: boolean;
}

export interface WeatherContext {
  temperature: number;
  humidity: number;
  windSpeed: number;
  aqi: number;
  pm25: number;
  aqiLabel: string;
  condition: string;
}

export const DEFAULT_WEATHER_CONTEXT: WeatherContext = {
  temperature: 23,
  humidity: 78,
  windSpeed: 7,
  aqi: 22,
  pm25: 6.2,
  aqiLabel: "Sangat Baik",
  condition: "Sejuk Berawan",
};

export interface ScienceTelemetry {
  // Physics
  airDensityKgM3: number;
  liftNewtons: number;
  dragNewtons: number;
  localWindKmh: number;
  windDirLabel: string;
  // Chemistry & Atmosphere
  liftEfficiencyPct: number;
  pressureHpa: number;
  tempAtAltC: number;
  humidityPct: number;
  aqi: number;
  aqiLabel: string;
  pm25: number;
  // Biology & Ecosystem Zonation
  zoneName: string;
  zoneRange: string;
  flora: string;
  fauna: string;
  // Mathematics & Geodesy
  dxEastM: number;
  dzNorthM: number;
  dyUpM: number;
  losDistanceM: number;
  groundDistanceM: number;
  headingCardinal: string;
}

export interface SolarState {
  hourWib: number;
  timeLabel: string;
  phaseLabel: "Pagi" | "Siang" | "Sore" | "Malam";
  sunDir: { x: number; y: number; z: number };
  moonDir: { x: number; y: number; z: number };
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  nightFactor: number;      // 0 = full day, 1 = full night
  goldenHourFactor: number; // peaks near sunrise (06:15) & sunset (17:55)
  sunIntensity: number;
  ambientIntensity: number;
  skyZenithHex: string;
  skyHorizonHex: string;
  sunColorHex: string;
  fogColorHex: string;
}

export interface PilotIdentity {
  sessionId: string;
  pilotName: string;
  registrationNo: string;
}

const PILOT_STORAGE_KEY = "gts_drone_pilot_identity_v2";

export function loadOrCreatePilotIdentity(): PilotIdentity {
  if (typeof window === "undefined") {
    return {
      sessionId: "pilot-ssr",
      pilotName: "Pilot Nagari",
      registrationNo: "IVK-DRN-001",
    };
  }
  try {
    const raw = window.localStorage.getItem(PILOT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PilotIdentity>;
      if (parsed.sessionId && parsed.pilotName && parsed.registrationNo) {
        return {
          sessionId: parsed.sessionId,
          pilotName: parsed.pilotName,
          registrationNo: parsed.registrationNo,
        };
      }
    }
  } catch {
    // Ignore storage issues
  }

  const num = String(Math.floor(10 + Math.random() * 890)).padStart(3, "0");
  const created: PilotIdentity = {
    sessionId: `gts-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    pilotName: `Penjelajah ${num}`,
    registrationNo: `IVK-DRN-${num}`,
  };
  savePilotIdentity(created);
  return created;
}

export function savePilotIdentity(identity: PilotIdentity): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PILOT_STORAGE_KEY, JSON.stringify(identity));
  } catch {
    // Ignore quota issues
  }
}

/**
 * Exponential RC Curve (Expo Curve) with inner deadzone:
 * Ultra-smooth micro-adjustments around stick center with full authority at deflection.
 */
export function applyExpo(raw: number, expo: number, deadzone = 0.045): number {
  const abs = Math.abs(raw);
  if (abs < deadzone) return 0;
  const sign = raw >= 0 ? 1 : -1;
  const norm = Math.min(1, (abs - deadzone) / (1 - deadzone));
  return sign * (norm * (1 - expo) + norm * norm * norm * expo);
}

/** Standard ISA atmospheric air density (kg/m³) as a function of altitude (mdpl) */
export function computeAirDensity(altMsl: number): number {
  const h = Math.max(0, Math.min(11000, altMsl));
  return 1.225 * Math.pow(1 - 2.25577e-5 * h, 4.25588);
}

export function createInitialDroneState(spawn: QuickSpawnPoint): DroneState {
  return {
    lat: spawn.lat,
    lng: spawn.lng,
    altMsl: spawn.groundHintMsl + spawn.spawnAgl,
    groundElevMsl: spawn.groundHintMsl,
    agl: spawn.spawnAgl,
    vx: 0,
    vy: 0,
    vz: 0,
    yawDeg: spawn.yawDeg,
    pitchDeg: 0,
    rollDeg: 0,
    gimbalDeg: -14,
    throttlePower: 0.42,
    speedKmh: 0,
    angularRateDegS: 0,
    grounded: false,
  };
}

const METERS_PER_DEG_LAT = 111320;
const GROUND_CLEARANCE_M = 1.65;

export function stepDronePhysics(
  state: DroneState,
  rawInputs: StickInputs,
  preset: DronePreset,
  sensitivityFactor: number,
  liveGroundElevMsl: number,
  dt: number
): { next: DroneState; impactStrength: number } {
  const clampedDt = Math.min(0.05, Math.max(0.004, dt));

  const throttle = applyExpo(rawInputs.throttle, preset.expo * 0.72, 0.04);
  const yawIn = applyExpo(rawInputs.yaw, preset.expo, 0.04);
  const pitchIn = applyExpo(rawInputs.pitch, preset.expo, 0.04);
  const rollIn = applyExpo(rawInputs.roll, preset.expo, 0.04);

  // Air density effect: thinner mountain air gently lowers lift authority & boosts motor workload
  const rho = computeAirDensity(state.altMsl);
  const densityRatio = Math.max(0.72, Math.min(1.05, rho / 1.12));

  // Update yaw heading (degrees 0..360)
  const yawDelta = yawIn * preset.yawRateDegS * sensitivityFactor * clampedDt;
  let yawDeg = (state.yawDeg + yawDelta) % 360;
  if (yawDeg < 0) yawDeg += 360;

  let pitchDeg = state.pitchDeg;
  let rollDeg = state.rollDeg;
  let vx = state.vx;
  let vy = state.vy;
  let vz = state.vz;

  const prevPitch = pitchDeg;
  const prevRoll = rollDeg;

  const yawRad = (yawDeg * Math.PI) / 180;
  const fwdX = Math.sin(yawRad); // East
  const fwdY = Math.cos(yawRad); // North
  const rightX = Math.cos(yawRad);
  const rightY = -Math.sin(yawRad);

  if (preset.autoLevel) {
    // Stabilized / GPS / Cine mode: calibrated soft auto-leveling & smooth aerodynamic damping
    const targetPitch = pitchIn * preset.maxTiltDeg * Math.min(1.25, sensitivityFactor);
    const targetRoll = rollIn * preset.maxTiltDeg * Math.min(1.25, sensitivityFactor);

    const attLerp = 1 - Math.exp(-8.5 * clampedDt);
    pitchDeg += (targetPitch - pitchDeg) * attLerp;
    rollDeg += (targetRoll - rollDeg) * attLerp;

    const speedAuthority = Math.min(1.18, sensitivityFactor) * (0.85 + 0.15 * densityRatio);
    const targetFwdSpeed = pitchIn * preset.maxSpeedMs * speedAuthority;
    const targetRightSpeed = rollIn * preset.maxSpeedMs * 0.84 * speedAuthority;

    const targetVx = fwdX * targetFwdSpeed + rightX * targetRightSpeed;
    const targetVy = fwdY * targetFwdSpeed + rightY * targetRightSpeed;

    const damp = 1 - Math.exp(-preset.positionHoldDamping * clampedDt);
    vx += (targetVx - vx) * damp;
    vy += (targetVy - vy) * damp;

    const targetVz = throttle * preset.maxClimbMs * Math.min(1.25, sensitivityFactor) * densityRatio;
    const vDamp = 1 - Math.exp(-preset.verticalDamping * clampedDt);
    vz += (targetVz - vz) * vDamp;
  } else {
    // FPV Racing Acro / Manual 6-DOF Mode: NO auto-leveling, full 360° flips, rolls & knife-edge banking
    pitchDeg += pitchIn * preset.acroPitchRateDegS * sensitivityFactor * clampedDt;
    rollDeg += rollIn * preset.acroRollRateDegS * sensitivityFactor * clampedDt;

    if (pitchDeg > 180) pitchDeg -= 360;
    if (pitchDeg < -180) pitchDeg += 360;
    if (rollDeg > 180) rollDeg -= 360;
    if (rollDeg < -180) rollDeg += 360;

    const pRad = (pitchDeg * Math.PI) / 180;
    const rRad = (rollDeg * Math.PI) / 180;
    const thrustMag = (9.81 + throttle * preset.thrustAccel * 0.68) * densityRatio;

    const bodyFwdAccel = Math.sin(pRad) * Math.max(13, thrustMag * 1.48);
    const bodyRightAccel = Math.sin(rRad) * Math.cos(pRad) * Math.max(13, thrustMag * 1.38);
    const bodyUpAccel = Math.cos(pRad) * Math.cos(rRad) * thrustMag - 9.81;

    vx += (fwdX * bodyFwdAccel + rightX * bodyRightAccel) * clampedDt;
    vy += (fwdY * bodyFwdAccel + rightY * bodyRightAccel) * clampedDt;
    vz += (bodyUpAccel + throttle * preset.maxClimbMs * 1.35 * densityRatio) * clampedDt;

    // Aerodynamic drag proportional to air density
    const drag = Math.exp(-preset.positionHoldDamping * densityRatio * clampedDt);
    vx *= drag;
    vy *= drag;
    vz *= Math.exp(-preset.verticalDamping * densityRatio * clampedDt);
  }

  // Clamp maximum airspeed to preset limit
  const horizSpeed = Math.hypot(vx, vy);
  if (horizSpeed > preset.maxSpeedMs) {
    const scale = preset.maxSpeedMs / horizSpeed;
    vx *= scale;
    vy *= scale;
  }
  vz = Math.max(-preset.maxClimbMs * 1.6, Math.min(preset.maxClimbMs * 1.45, vz));

  // Integrate true 1:1 WGS84 GPS coordinates
  const cosLat = Math.max(0.2, Math.cos((state.lat * Math.PI) / 180));
  const nextLat = state.lat + (vy * clampedDt) / METERS_PER_DEG_LAT;
  const nextLng = state.lng + (vx * clampedDt) / (METERS_PER_DEG_LAT * cosLat);
  let nextAlt = state.altMsl + vz * clampedDt;

  // Real-time ground collision detection against DEM elevation
  const groundMsl = Number.isFinite(liveGroundElevMsl)
    ? liveGroundElevMsl
    : state.groundElevMsl;
  const minAlt = groundMsl + GROUND_CLEARANCE_M;
  let impactStrength = 0;
  let grounded = false;

  if (nextAlt <= minAlt) {
    if (vz < -1.6) {
      impactStrength = Math.min(1, Math.abs(vz) / 13);
      vz = Math.abs(vz) * 0.24; // Soft elastic cushion on ground touch
    } else if (vz < 0) {
      vz = 0;
    }
    nextAlt = minAlt;
    vx *= 0.72;
    vy *= 0.72;
    pitchDeg *= 0.62;
    rollDeg *= 0.62;
    grounded = true;
  }

  // Upper sky ceiling at 4,500 mdpl (comfortably above Gunung Singgalang & Marapi)
  if (nextAlt > 4500) {
    nextAlt = 4500;
    if (vz > 0) vz = 0;
  }

  const gimbalDeg = Math.max(
    -85,
    Math.min(20, state.gimbalDeg + rawInputs.gimbal * 48 * clampedDt)
  );

  const speedMs = Math.hypot(vx, vy, vz);
  const speedKmh = Math.round(speedMs * 3.6);
  const agl = Math.max(0, nextAlt - groundMsl);

  const dPitch = Math.abs(pitchDeg - prevPitch) / clampedDt;
  const dRoll = Math.abs(rollDeg - prevRoll) / clampedDt;
  const dYaw = Math.abs(yawDelta) / clampedDt;
  const angularRateDegS = Math.min(360, Math.hypot(dPitch, dRoll, dYaw));

  // Thinner high-altitude air demands higher rotor RPM to sustain lift
  const densityLoadBoost = Math.max(0, (1.12 - rho) * 0.45);
  const maneuverLoad = (Math.abs(pitchIn) + Math.abs(rollIn) + Math.abs(yawIn)) * 0.16;
  const speedLoad = Math.min(0.45, (speedMs / preset.maxSpeedMs) * 0.45);
  const throttleLoad = Math.max(0, (throttle + 1) * 0.5) * 0.52;
  const throttlePower = Math.min(
    1,
    Math.max(grounded ? 0.14 : 0.28, throttleLoad + maneuverLoad + speedLoad + densityLoadBoost)
  );

  return {
    next: {
      lat: nextLat,
      lng: nextLng,
      altMsl: nextAlt,
      groundElevMsl: groundMsl,
      agl,
      vx,
      vy,
      vz,
      yawDeg,
      pitchDeg,
      rollDeg,
      gimbalDeg,
      throttlePower,
      speedKmh,
      angularRateDegS,
      grounded,
    },
    impactStrength,
  };
}

export function getHeadingCardinal(deg: number): string {
  const dirs = ["U", "TL", "T", "TG", "S", "BD", "B", "BL"];
  const norm = ((deg % 360) + 360) % 360;
  return dirs[Math.round(norm / 45) % 8];
}

export function computeScienceTelemetry(
  state: DroneState,
  preset: DronePreset,
  weather: WeatherContext,
  homeSpawn: QuickSpawnPoint
): ScienceTelemetry {
  const h = Math.max(0, state.altMsl);
  const airDensityKgM3 = computeAirDensity(h);
  const pressureHpa = 1013.25 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
  const liftEfficiencyPct = Math.round((airDensityKgM3 / 1.225) * 100);

  // Lift ~ rho * omega^2 scaled around drone hover weight (mg)
  const hoverForce = preset.massKg * 9.81;
  const rpmRatio = Math.max(0.35, state.throttlePower / 0.44);
  const liftNewtons = Number(
    (hoverForce * (airDensityKgM3 / 1.11) * Math.min(2.4, rpmRatio * rpmRatio * 0.72 + 0.28)).toFixed(2)
  );

  const speedMs = Math.hypot(state.vx, state.vy, state.vz);
  const dragNewtons = Number(
    (0.5 * airDensityKgM3 * speedMs * speedMs * 0.85 * preset.dragAreaM2).toFixed(2)
  );

  // Local mountain wind increases gently with elevation above valley
  const altWindBoost = Math.max(0, (h - 900) / 380) * 3.2;
  const localWindKmh = Math.round(weather.windSpeed + altWindBoost);
  const windDirLabel = h > 1600 ? "Tenggara · Lereng" : "Timur Laut · Lembah";

  // Environmental lapse rate (-6.5°C per 1000m from 930 mdpl Nagari base)
  const tempAtAltC = Number(
    (weather.temperature - ((h - 930) / 1000) * 6.5).toFixed(1)
  );
  const humidityPct = Math.min(
    99,
    Math.max(45, Math.round(weather.humidity + Math.max(0, (h - 1400) / 220)))
  );

  // Biology & Vegetation Zonation by elevation (mdpl)
  let zoneName = "Zona Sawah & Pemukiman Adat";
  let zoneRange = "< 1.000 mdpl";
  let flora = "Padi sawah irigasi, kelapa, bambu tepi ngarai";
  let fauna = "Burung layang-layang, bangau sawah, ternak kerbau";

  if (state.groundElevMsl >= 2100) {
    zoneName = "Hutan Lumut & Sub-Alpin Vulkanik";
    zoneRange = "> 2.100 mdpl";
    flora = "Cantigi gunung, lumut kabut, edelweis & pakis alpine";
    fauna = "Elang hitam Sumatera, burung kacamata gunung";
  } else if (state.groundElevMsl >= 1500) {
    zoneName = "Hutan Hujan Pegunungan Bawah";
    zoneRange = "1.500 – 2.100 mdpl";
    flora = "Pakis pohon, anggrek epifit, meranti dataran tinggi";
    fauna = "Siamang, rangkong papan, burung murai pegunungan";
  } else if (state.groundElevMsl >= 1000) {
    zoneName = "Zona Kebun Kopi & Hortikultura";
    zoneRange = "1.000 – 1.500 mdpl";
    flora = "Kopi Arabika Singgalang, kubis, cabai, kulit manis";
    fauna = "Burung kutilang, lebah penyerbuk, tupai pohon";
  }

  // Mathematics: Geodetic -> Local 3D Cartesian & Line-of-Sight distance to Home Point
  const cosLat = Math.cos((homeSpawn.lat * Math.PI) / 180);
  const dxEastM = (state.lng - homeSpawn.lng) * METERS_PER_DEG_LAT * cosLat;
  const dzNorthM = (state.lat - homeSpawn.lat) * METERS_PER_DEG_LAT;
  const dyUpM = state.altMsl - (homeSpawn.groundHintMsl + homeSpawn.spawnAgl);
  const groundDistanceM = Math.hypot(dxEastM, dzNorthM);
  const losDistanceM = Math.hypot(dxEastM, dzNorthM, dyUpM);

  return {
    airDensityKgM3: Number(airDensityKgM3.toFixed(3)),
    liftNewtons,
    dragNewtons,
    localWindKmh,
    windDirLabel,
    liftEfficiencyPct,
    pressureHpa: Math.round(pressureHpa),
    tempAtAltC,
    humidityPct,
    aqi: weather.aqi,
    aqiLabel: weather.aqiLabel,
    pm25: weather.pm25,
    zoneName,
    zoneRange,
    flora,
    fauna,
    dxEastM: Math.round(dxEastM),
    dzNorthM: Math.round(dzNorthM),
    dyUpM: Math.round(dyUpM),
    losDistanceM: Math.round(losDistanceM),
    groundDistanceM: Math.round(groundDistanceM),
    headingCardinal: getHeadingCardinal(state.yawDeg),
  };
}

/** Returns current real fractional hour in WIB (Asia/Jakarta, UTC+7) */
export function getCurrentWibHours(): number {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
    const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const ss = Number(parts.find((p) => p.type === "second")?.value ?? 0);
    return (hh % 24) + mm / 60 + ss / 3600;
  } catch {
    const utcH = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
    return (utcH + 7) % 24;
  }
}

function lerpHexColor(a: string, b: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const ai = parseInt(a.slice(1), 16);
  const bi = parseInt(b.slice(1), 16);
  const ar = (ai >> 16) & 255;
  const ag = (ai >> 8) & 255;
  const ab = ai & 255;
  const br = (bi >> 16) & 255;
  const bg = (bi >> 8) & 255;
  const bb = bi & 255;
  const rr = Math.round(ar + (br - ar) * k);
  const rg = Math.round(ag + (bg - ag) * k);
  const rb = Math.round(ab + (bb - ab) * k);
  return `#${((1 << 24) + (rr << 16) + (rg << 8) + rb).toString(16).slice(1)}`;
}

/**
 * Computes solar & atmospheric state for equatorial West Sumatra (lat -0.31°, sunrise ~06:05, sunset ~18:15 WIB)
 */
export function computeSolarState(rawHourWib: number): SolarState {
  const hourWib = ((rawHourWib % 24) + 24) % 24;
  const hh = Math.floor(hourWib);
  const mm = Math.floor((hourWib - hh) * 60);
  const timeLabel = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} WIB`;

  // Equatorial solar arc: sunrise ~06:00 (East, +X), zenith ~12:10, sunset ~18:20 (West, -X)
  const solarAngle = ((hourWib - 6.1) / 12.2) * Math.PI; // 0 at sunrise, PI/2 noon, PI sunset
  const sunY = Math.sin(solarAngle);
  const sunX = Math.cos(solarAngle); // +East in morning, -West in afternoon
  const sunZ = -0.22 * Math.sin(solarAngle); // slight equatorial seasonal tilt
  const sunLen = Math.hypot(sunX, sunY, sunZ) || 1;
  const sunDir = { x: sunX / sunLen, y: sunY / sunLen, z: sunZ / sunLen };

  const moonDir = { x: -sunDir.x, y: Math.max(0.18, -sunDir.y), z: -sunDir.z };
  const sunElevationDeg = (Math.asin(Math.max(-1, Math.min(1, sunDir.y))) * 180) / Math.PI;
  const sunAzimuthDeg = ((Math.atan2(sunDir.x, -sunDir.z) * 180) / Math.PI + 360) % 360;

  let phaseLabel: SolarState["phaseLabel"] = "Siang";
  if (hourWib >= 5.2 && hourWib < 10.5) phaseLabel = "Pagi";
  else if (hourWib >= 10.5 && hourWib < 15.5) phaseLabel = "Siang";
  else if (hourWib >= 15.5 && hourWib < 18.8) phaseLabel = "Sore";
  else phaseLabel = "Malam";

  // Night factor: smooth transition across twilight (sun elevation +4° to -8°)
  const nightFactor = Math.max(0, Math.min(1, (4 - sunElevationDeg) / 12));
  // Golden hour factor peaks strongly when sun elevation is between -2° and +22°
  const goldenHourFactor = Math.max(
    0,
    Math.min(1, 1 - Math.abs(sunElevationDeg - 9) / 17)
  ) * (1 - nightFactor * 0.75);

  // Physically inspired MSFS sky palettes
  let skyZenithHex = "#1E5AA8";
  let skyHorizonHex = "#A7CBE8";
  let sunColorHex = "#FFF6DF";
  let fogColorHex = "#9EC4E4";

  if (nightFactor > 0.75) {
    skyZenithHex = "#050A18";
    skyHorizonHex = "#101E38";
    sunColorHex = "#8BB2E8";
    fogColorHex = "#0D172B";
  } else if (goldenHourFactor > 0.2) {
    const g = goldenHourFactor;
    skyZenithHex = lerpHexColor("#1E5AA8", "#1B2E59", g);
    skyHorizonHex = lerpHexColor("#A7CBE8", "#F49A4E", g);
    sunColorHex = lerpHexColor("#FFF6DF", "#FF9E44", g);
    fogColorHex = lerpHexColor("#9EC4E4", "#E6A56E", g * 0.85);
    if (nightFactor > 0.1) {
      skyZenithHex = lerpHexColor(skyZenithHex, "#070E20", nightFactor);
      skyHorizonHex = lerpHexColor(skyHorizonHex, "#1C243C", nightFactor);
      fogColorHex = lerpHexColor(fogColorHex, "#131C30", nightFactor);
    }
  } else if (nightFactor > 0.05) {
    skyZenithHex = lerpHexColor("#1E5AA8", "#050A18", nightFactor);
    skyHorizonHex = lerpHexColor("#A7CBE8", "#101E38", nightFactor);
    sunColorHex = lerpHexColor("#FFF6DF", "#8BB2E8", nightFactor);
    fogColorHex = lerpHexColor("#9EC4E4", "#0D172B", nightFactor);
  }

  const sunIntensity =
    nightFactor > 0.8
      ? 0.35 // Cool moonlight
      : Math.max(0.45, Math.sin(Math.max(0, solarAngle)) * 2.15 + goldenHourFactor * 0.55);
  const ambientIntensity = 0.24 + (1 - nightFactor) * 0.78;

  return {
    hourWib,
    timeLabel,
    phaseLabel,
    sunDir,
    moonDir,
    sunElevationDeg: Math.round(sunElevationDeg),
    sunAzimuthDeg: Math.round(sunAzimuthDeg),
    nightFactor,
    goldenHourFactor,
    sunIntensity,
    ambientIntensity,
    skyZenithHex,
    skyHorizonHex,
    sunColorHex,
    fogColorHex,
  };
}
