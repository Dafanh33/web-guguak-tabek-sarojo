import * as THREE from "three";
import type { DroneMapPointItem } from "./seed-data";
import type {
  CameraMode,
  DronePresetId,
  DroneState,
  SolarState,
} from "./drone-sim-config";
import {
  DEFAULT_ORIGIN_LAT,
  DEFAULT_ORIGIN_LNG,
  SatelliteMosaicEngine,
  TerrariumDemEngine,
  latLngToLocalXZ,
  localXZToLatLng,
} from "./drone-terrain-dem";
import {
  createGodRaysMaterial,
  createMsfsTerrainMaterial,
  createSkyDomeMaterial,
} from "./drone-msfs-shaders";

export interface RemotePilotInput {
  id: string;
  pilotName: string;
  registrationNo: string;
  presetId: DronePresetId;
  lat: number;
  lng: number;
  altMsl: number;
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  speedKmh: number;
  throttlePower: number;
  lightsOn: boolean;
}

export interface ProjectedPilotLabel {
  id: string;
  pilotName: string;
  registrationNo: string;
  presetId: DronePresetId;
  screenX: number;
  screenY: number;
  distanceM: number;
  isSelf: boolean;
}

interface BladeTrailRibbon {
  mesh: THREE.Mesh;
  positions: Float32Array;
  history: THREE.Vector3[];
  tipLocal: THREE.Vector3;
}

interface DroneRig {
  root: THREE.Group;
  rotors: THREE.Object3D[];
  gimbalNode: THREE.Object3D;
  strobeWhite: THREE.Mesh;
  strobeWhiteMat: THREE.MeshBasicMaterial;
  landingBeam: THREE.Mesh;
  landingBeamMat: THREE.MeshBasicMaterial;
  landingSpotLight?: THREE.PointLight;
  trails: BladeTrailRibbon[];
  presetId: DronePresetId;
}

interface RemoteDroneTrack {
  id: string;
  pilotName: string;
  registrationNo: string;
  presetId: DronePresetId;
  rig: DroneRig;
  curPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  prevPos: THREE.Vector3;
  velVec: THREE.Vector3;
  curYaw: number;
  targetYaw: number;
  curPitch: number;
  targetPitch: number;
  curRoll: number;
  targetRoll: number;
  speedKmh: number;
  throttlePower: number;
  lightsOn: boolean;
  lastUpdateMs: number;
}

const TRAIL_SEGMENTS = 18;
const TERRAIN_SEGMENTS = 152; // 153x153 power-warped continuous MSFS terrain mesh (1 draw call!)
const HEIGHTMAP_RES = 128;
const HEIGHTMAP_SPAN_M = 16000;

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(0,0,0,0.68)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.28)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a detailed PBR 3D quadcopter with 4 spinning rotors, Cinewhoop ducts,
 * night strobes, downward landing beam, and 4 blade-tip condensation vapor trails.
 */
function buildDroneRig(
  presetId: DronePresetId,
  withPointLight: boolean
): DroneRig {
  const root = new THREE.Group();
  const rotors: THREE.Object3D[] = [];
  const isAerial = presetId === "aerial";
  const isFpv = presetId === "fpv";
  const isCine = presetId === "cinewhoop";

  // High-grade PBR materials that reflect sky dome colors via scene.environment
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isAerial ? 0xf2efe9 : isFpv ? 0x1d2220 : 0x064e3b,
    roughness: isFpv ? 0.25 : 0.28,
    metalness: isFpv ? 0.65 : 0.35,
    envMapIntensity: 1.45,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x181615,
    roughness: 0.32,
    metalness: 0.7,
    envMapIntensity: 1.2,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isFpv ? 0xf59e0b : 0xb45309,
    roughness: 0.22,
    metalness: 0.82,
    envMapIntensity: 1.6,
  });
  const propMat = new THREE.MeshStandardMaterial({
    color: 0x121110,
    roughness: 0.3,
    metalness: 0.35,
    transparent: true,
    opacity: 0.88,
  });
  const propBlurMat = new THREE.MeshBasicMaterial({
    color: isFpv ? 0xfbbf24 : 0xe7e5e4,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const portRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const starboardGreenMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const strobeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Central fuselage
  const bodyGeo = isFpv
    ? new THREE.BoxGeometry(0.56, 0.14, 1.06)
    : isCine
    ? new THREE.BoxGeometry(0.64, 0.21, 0.82)
    : new THREE.BoxGeometry(0.68, 0.26, 1.24);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  root.add(body);

  // Songket gold dorsal accent canopy
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(isFpv ? 0.3 : 0.42, 0.055, isCine ? 0.54 : 0.86),
    accentMat
  );
  stripe.position.set(0, isFpv ? 0.095 : 0.15, 0);
  root.add(stripe);

  if (isFpv) {
    const camBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), carbonMat);
    camBox.position.set(0, 0.18, -0.34);
    camBox.rotation.x = 0.25;
    root.add(camBox);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 14), accentMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.18, -0.46);
    root.add(lens);
  }

  // Gimbal camera assembly
  const gimbalNode = new THREE.Group();
  gimbalNode.position.set(0, -0.14, -0.48);
  const gimbalHousing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), carbonMat);
  const gimbalLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 14), accentMat);
  gimbalLens.rotation.x = Math.PI / 2;
  gimbalLens.position.set(0, 0, -0.09);
  gimbalNode.add(gimbalHousing, gimbalLens);
  root.add(gimbalNode);

  // Pulsing tail white strobe (for night visibility & multiplayer spotting!)
  const strobeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), strobeWhiteMat);
  strobeWhite.position.set(0, 0.05, isCine ? 0.46 : 0.66);
  root.add(strobeWhite);

  // Downward landing spotlight cone (visible automatically at dusk/night)
  const beamGeo = new THREE.ConeGeometry(3.8, 16, 16, 1, true);
  beamGeo.translate(0, -8, 0);
  const landingBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const landingBeam = new THREE.Mesh(beamGeo, landingBeamMat);
  landingBeam.position.set(0, -0.18, -0.15);
  root.add(landingBeam);

  let landingSpotLight: THREE.PointLight | undefined;
  if (withPointLight) {
    landingSpotLight = new THREE.PointLight(0xffefc2, 0, 55, 1.4);
    landingSpotLight.position.set(0, -1.2, -0.4);
    root.add(landingSpotLight);
  }

  // 4 Arms, Motors, Ducts, Navigation LEDs, Spinning Props & Blade-Tip Condensation Trails
  const armSpanX = isCine ? 0.64 : isFpv ? 0.88 : 0.98;
  const armSpanZ = isCine ? 0.6 : isFpv ? 0.8 : 0.9;
  const propRadius = isCine ? 0.36 : isFpv ? 0.49 : 0.57;

  const motorSpecs: Array<[number, number, boolean]> = [
    [-armSpanX, -armSpanZ, true],  // Front-Left (Port Red)
    [armSpanX, -armSpanZ, false],  // Front-Right (Starboard Green)
    [-armSpanX, armSpanZ, true],   // Rear-Left (Port Red)
    [armSpanX, armSpanZ, false],   // Rear-Right (Starboard Green)
  ];

  const trails: BladeTrailRibbon[] = [];

  motorSpecs.forEach(([mx, mz, isLeft]) => {
    const len = Math.hypot(mx, mz);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.065, len),
      isAerial ? bodyMat : carbonMat
    );
    arm.position.set(mx * 0.5, 0.01, mz * 0.5);
    arm.rotation.y = Math.atan2(mx, mz);
    root.add(arm);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 14), carbonMat);
    motor.position.set(mx, 0.08, mz);
    root.add(motor);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.04, 10), accentMat);
    cap.position.set(mx, 0.15, mz);
    root.add(cap);

    // Navigation LEDs (aviation red port / green starboard)
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 8),
      isLeft ? portRedMat : starboardGreenMat
    );
    led.position.set(mx, -0.02, mz);
    root.add(led);

    if (isCine) {
      const duct = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 10, 24), bodyMat);
      duct.rotation.x = Math.PI / 2;
      duct.position.set(mx, 0.11, mz);
      root.add(duct);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.016, 8, 24), accentMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.set(mx, 0.155, mz);
      root.add(trim);
    }

    if (isAerial) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.25, 8), carbonMat);
      skid.position.set(mx * 0.72, -0.14, mz * 0.72);
      root.add(skid);
    }

    const rotorGroup = new THREE.Group();
    rotorGroup.position.set(mx, 0.16, mz);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(propRadius * 2, 0.015, 0.07), propMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.015, propRadius * 2), propMat);
    const blur = new THREE.Mesh(new THREE.RingGeometry(0.08, propRadius, 22), propBlurMat);
    blur.rotation.x = -Math.PI / 2;
    rotorGroup.add(blade1, blade2, blur);
    root.add(rotorGroup);
    rotors.push(rotorGroup);

    // Blade-tip condensation ribbon geometry (world-space updated dynamically)
    const vertCount = TRAIL_SEGMENTS * 2;
    const positions = new Float32Array(vertCount * 3);
    const alphas = new Float32Array(vertCount);
    const indices: number[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const fade = 1 - i / (TRAIL_SEGMENTS - 1);
      alphas[i * 2] = fade;
      alphas[i * 2 + 1] = fade;
      if (i < TRAIL_SEGMENTS - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    trailGeo.setAttribute("aFade", new THREE.BufferAttribute(alphas, 1));
    trailGeo.setIndex(indices);

    const trailMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aFade;
        varying float vFade;
        void main() {
          vFade = aFade;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vFade;
        void main() {
          gl_FragColor = vec4(0.95, 0.98, 1.0, vFade * vFade * uOpacity);
        }
      `,
    });

    const trailMesh = new THREE.Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;

    // Outer blade tip local offset on drone
    const tipSignX = mx >= 0 ? 1 : -1;
    const tipLocal = new THREE.Vector3(mx + tipSignX * propRadius * 0.72, 0.16, mz);
    const history: THREE.Vector3[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      history.push(new THREE.Vector3());
    }
    trails.push({ mesh: trailMesh, positions, history, tipLocal });
  });

  // Slightly scale drone up 1.35x so silhouette reads crisply at 1:1 MSFS scale
  root.scale.setScalar(1.35);

  return {
    root,
    rotors,
    gimbalNode,
    strobeWhite,
    strobeWhiteMat,
    landingBeam,
    landingBeamMat,
    landingSpotLight,
    trails,
    presetId,
  };
}

/**
 * Builds an authentic Minangkabau Rumah Gadang with sweeping curved multi-spired Gonjong roof
 */
function buildRumahGadang(nightWindowMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.75 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4, metalness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.55, metalness: 0.35 });

  // Stilts & stone foundation
  const stilts = new THREE.Mesh(new THREE.BoxGeometry(17.5, 2.2, 6.2), timberMat);
  stilts.position.y = 1.1;
  g.add(stilts);

  // Main carved timber hall (slightly flared trapezoidal Minang silhouette)
  const hall = new THREE.Mesh(new THREE.BoxGeometry(18.5, 3.8, 7.0), timberMat);
  hall.position.y = 4.1;
  g.add(hall);

  // Carved songket gold fascia belt
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.55, 7.25), goldTrimMat);
  fascia.position.y = 5.8;
  g.add(fascia);

  // Warm glowing windows along front & back facade
  for (let i = -3; i <= 3; i++) {
    const winF = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), nightWindowMat);
    winF.position.set(i * 2.3, 4.2, 3.55);
    g.add(winF);
    const winB = winF.clone();
    winB.position.z = -3.55;
    winB.rotation.y = Math.PI;
    g.add(winB);
  }

  // Sweeping multi-spired Gonjong roof (4 dramatic upward buffalo-horn spires!)
  const mainRidge = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.6, 8.2), roofMat);
  mainRidge.position.y = 7.2;
  g.add(mainRidge);

  const spirePositions = [-9.6, -4.6, 4.6, 9.6];
  spirePositions.forEach((sx, idx) => {
    const tall = idx === 0 || idx === 3 ? 6.8 : 5.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.35, tall, 4), roofMat);
    spire.position.set(sx, 8.2 + tall * 0.22, 0);
    spire.rotation.y = Math.PI / 4;
    spire.rotation.z = sx < 0 ? 0.24 : -0.24;
    g.add(spire);
  });

  // Central entrance rangkiang porch gonjong
  const porch = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.6, 4), roofMat);
  porch.position.set(0, 8.5, 4.3);
  porch.rotation.y = Math.PI / 4;
  g.add(porch);

  return g;
}

/**
 * Builds the iconic Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi spanning Ngarai Sianok!
 * Engineered with generous clearance underneath so FPV & Cinewhoop pilots can fly under it!
 */
function buildJembatanGantung(nightLightMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const steelRedMat = new THREE.MeshStandardMaterial({ color: 0x881b1b, roughness: 0.45, metalness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.65 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x44362b, roughness: 0.85 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.4, metalness: 0.7 });

  const spanLength = 148;
  const deckWidth = 4.6;
  const towerHeight = 26;

  // Suspension wooden/steel deck (positioned at local Y = 0 -> placed ~38m above gorge floor!)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(spanLength, 0.75, deckWidth), deckMat);
  g.add(deck);

  // Side safety railings
  [-deckWidth / 2, deckWidth / 2].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(spanLength, 1.35, 0.16), steelRedMat);
    rail.position.set(0, 0.9, rz);
    g.add(rail);
  });

  // Twin Minang-inspired Pylon Towers at +/- 52m
  [-52, 52].forEach((tx) => {
    [-deckWidth / 2 - 0.5, deckWidth / 2 + 0.5].forEach((tz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.5, towerHeight + 18, 1.5), steelRedMat);
      col.position.set(tx, towerHeight / 2 - 9, tz);
      g.add(col);
    });
    // Cross beams
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, deckWidth + 2.6), goldMat);
    topBeam.position.set(tx, towerHeight - 1, 0);
    g.add(topBeam);
    // Curved gonjong crown motif atop tower
    const crownL = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 4), goldMat);
    crownL.position.set(tx, towerHeight + 1.6, -deckWidth / 2 - 0.4);
    crownL.rotation.x = -0.25;
    const crownR = crownL.clone();
    crownR.position.z = deckWidth / 2 + 0.4;
    crownR.rotation.x = 0.25;
    g.add(crownL, crownR);
  });

  // Parabolic main suspension cables + vertical suspenders + warm bridge lamps!
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const x0 = -52 + t0 * 104;
    const x1 = -52 + t1 * 104;
    const y0 = 2.8 + Math.pow((x0 / 52), 2) * (towerHeight - 4.2);
    const y1 = 2.8 + Math.pow((x1 / 52), 2) * (towerHeight - 4.2);

    const segLen = Math.hypot(x1 - x0, y1 - y0);
    const segAngle = Math.atan2(y1 - y0, x1 - x0);

    [-deckWidth / 2 - 0.35, deckWidth / 2 + 0.35].forEach((cz) => {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, segLen, 6), cableMat);
      cable.position.set((x0 + x1) / 2, (y0 + y1) / 2, cz);
      cable.rotation.z = segAngle - Math.PI / 2;
      g.add(cable);

      // Vertical suspender cable
      if (i > 0) {
        const susp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, y0, 4), cableMat);
        susp.position.set(x0, y0 / 2, cz);
        g.add(susp);
      }
    });

    // Warm night bridge lights every 2 segments
    if (i % 2 === 0 && i > 0) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), nightLightMat);
      lamp.position.set(x0, 2.1, 0);
      g.add(lamp);
    }
  }

  return g;
}

/** Builds a traditional tiered Minangkabau Mosque / Surau */
function buildSurauMinang(nightWindowMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.45, metalness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.7 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(11, 5, 11), wallMat);
  base.position.y = 2.5;
  g.add(base);

  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(9.2, 3.2, 4), roofMat);
  tier1.position.y = 6.5;
  tier1.rotation.y = Math.PI / 4;
  g.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(6.4, 3.0, 4), roofMat);
  tier2.position.y = 9.0;
  tier2.rotation.y = Math.PI / 4;
  g.add(tier2);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.8, 8), goldMat);
  spire.position.y = 11.4;
  g.add(spire);

  const winRing = new THREE.Mesh(new THREE.BoxGeometry(11.15, 1.3, 6.2), nightWindowMat);
  winRing.position.y = 2.8;
  g.add(winRing);

  return g;
}

interface MovingVehicle {
  roadIdx: number;
  progress: number;
  speed: number;
  dir: number;
}

interface FlyingBird {
  centerX: number;
  centerZ: number;
  radius: number;
  altOffset: number;
  angle: number;
  speed: number;
  wingPhase: number;
}

interface LivingFigure {
  x: number;
  z: number;
  baseY: number;
  phase: number;
  radius: number;
}

/**
 * Full 1:1 Scale Microsoft Flight Simulator-Grade Three.js Open-World Engine
 * Combines Terrarium DEM + Esri Satellite Mosaic + Custom GLSL Shaders + 3-Tier LOD Living Nagari
 * + Volumetric God Rays + PBR Drone Reflections + Blade-Tip Trails + Multiplayer Fleet Sync
 */
export class MsfsDroneWorld {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envScene: THREE.Scene;
  private envSkyMesh: THREE.Mesh;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private lastEnvUpdateHour = -99;

  public readonly dem = new TerrariumDemEngine();
  private readonly satMosaic = new SatelliteMosaicEngine();
  private satTexture: THREE.CanvasTexture;
  private heightData = new Uint8Array(HEIGHTMAP_RES * HEIGHTMAP_RES * 4);
  private heightTexture: THREE.DataTexture;

  private skyDome: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private terrainMesh: THREE.Mesh;
  private terrainMat: THREE.ShaderMaterial;
  private terrainCenterX = 0;
  private terrainCenterZ = 0;
  private lastDemRevision = -1;

  // Lighting
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private godRayGroup: THREE.Group;
  private godRayMat: THREE.ShaderMaterial;

  // Player drone rig + ground shadow
  private playerRig: DroneRig;
  private shadowDecal: THREE.Mesh;
  private shadowDecalMat: THREE.MeshBasicMaterial;

  // Living 3-Tier LOD Nagari Ecosystem
  private worldPropsGroup = new THREE.Group();
  private nightWindowMat: THREE.MeshBasicMaterial;
  private streetLampBulbMat: THREE.MeshBasicMaterial;
  private vehicleHeadlightMat: THREE.MeshBasicMaterial;
  private houseInstanced: THREE.InstancedMesh | null = null;
  private treeCanopyInstanced: THREE.InstancedMesh | null = null;
  private treeTrunkInstanced: THREE.InstancedMesh | null = null;
  private vehicleInstanced: THREE.InstancedMesh | null = null;
  private vehicleLightsInstanced: THREE.InstancedMesh | null = null;
  private birdInstanced: THREE.InstancedMesh | null = null;
  private villagerInstanced: THREE.InstancedMesh | null = null;
  private livestockInstanced: THREE.InstancedMesh | null = null;
  private beaconGroup = new THREE.Group();

  private roadSplines: THREE.CatmullRomCurve3[] = [];
  private vehicles: MovingVehicle[] = [];
  private birds: FlyingBird[] = [];
  private villagers: LivingFigure[] = [];
  private livestock: LivingFigure[] = [];
  private landmarksBuilt = false;

  // Multiplayer Remote Fleet
  private remoteTracks = new Map<string, RemoteDroneTrack>();
  private tempObj = new THREE.Object3D();
  private tempVec = new THREE.Vector3();

  // Smooth Chase & Orbit camera states
  private smoothCamPos = new THREE.Vector3();
  private smoothLookAt = new THREE.Vector3();
  private camInitialized = false;
  private orbitAngleRad = 0;
  private elapsedSec = 0;
  private disposed = false;

  constructor(container: HTMLElement, initialPreset: DronePresetId, initialState: DroneState) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, Math.max(1, container.clientHeight));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      62,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.4,
      95000
    );

    // PMREM Environment Generator for realistic PBR Sky Reflections on the Drone Hull!
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.envScene = new THREE.Scene();
    this.skyMat = createSkyDomeMaterial();
    this.envSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), this.skyMat);
    this.envScene.add(this.envSkyMesh);

    // Physical Sky Dome centered on camera
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(52000, 36, 22), this.skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Real Esri Satellite Mosaic + GPU Shadow Heightmap DataTexture
    this.satTexture = new THREE.CanvasTexture(this.satMosaic.canvas);
    this.satTexture.colorSpace = THREE.SRGBColorSpace;
    this.satTexture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.satMosaic.onUpdate = () => {
      this.satTexture.needsUpdate = true;
      this.terrainMat.uniforms.uSatReady.value = 1.0;
      const b = this.satMosaic.bounds;
      this.terrainMat.uniforms.uSatBounds.value.set(b.minLng, b.maxLng, b.minLat, b.maxLat);
    };

    this.heightTexture = new THREE.DataTexture(
      this.heightData,
      HEIGHTMAP_RES,
      HEIGHTMAP_RES,
      THREE.RGBAFormat
    );
    this.heightTexture.magFilter = THREE.LinearFilter;
    this.heightTexture.minFilter = THREE.LinearFilter;
    this.heightTexture.needsUpdate = true;

    // Single Continuous Power-Warped MSFS Terrain Mesh (1 Draw Call, Silky Smooth, Seamless Horizon!)
    this.terrainMat = createMsfsTerrainMaterial(this.satTexture, this.heightTexture);
    const terrainGeo = new THREE.PlaneGeometry(2, 2, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    terrainGeo.rotateX(-Math.PI / 2);
    this.terrainMesh = new THREE.Mesh(terrainGeo, this.terrainMat);
    this.terrainMesh.frustumCulled = false;
    this.scene.add(this.terrainMesh);

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x264428, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5dc, 2.0);
    this.sunLight.position.set(1200, 1800, -400);
    this.scene.add(this.sunLight);

    // Volumetric God Rays piercing Ngarai Sianok cliffs & mountain saddles
    this.godRayMat = createGodRaysMaterial();
    this.godRayGroup = new THREE.Group();
    this.buildGodRayShafts();
    this.scene.add(this.godRayGroup);

    // Night emissive shared materials for 3-Tier LOD settlements & vehicles
    this.nightWindowMat = new THREE.MeshBasicMaterial({ color: 0x302a24 });
    this.streetLampBulbMat = new THREE.MeshBasicMaterial({ color: 0x4b4237 });
    this.vehicleHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });

    this.scene.add(this.worldPropsGroup);
    this.scene.add(this.beaconGroup);

    // Player Drone Rig + Soft Projected Ground Shadow Decal
    this.playerRig = buildDroneRig(initialPreset, true);
    this.scene.add(this.playerRig.root);
    this.playerRig.trails.forEach((tr) => this.scene.add(tr.mesh));

    this.shadowDecalMat = new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.shadowDecal = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), this.shadowDecalMat);
    this.shadowDecal.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadowDecal);

    // Kick off real Terrarium DEM & Esri Satellite prefetch immediately!
    this.dem.prefetchAround(initialState.lat, initialState.lng);
    this.satMosaic.updateAround(initialState.lat, initialState.lng);

    const startXZ = latLngToLocalXZ(
      initialState.lat,
      initialState.lng,
      DEFAULT_ORIGIN_LAT,
      DEFAULT_ORIGIN_LNG
    );
    this.rebuildTerrainAround(startXZ.x, startXZ.z);
    this.buildLivingNagariEcosystem();
  }

  public setPreset(presetId: DronePresetId): void {
    if (this.playerRig.presetId === presetId) return;
    this.scene.remove(this.playerRig.root);
    this.playerRig.trails.forEach((tr) => this.scene.remove(tr.mesh));
    this.playerRig = buildDroneRig(presetId, true);
    this.scene.add(this.playerRig.root);
    this.playerRig.trails.forEach((tr) => this.scene.add(tr.mesh));
  }

  public setMappedBeacons(points: DroneMapPointItem[]): void {
    while (this.beaconGroup.children.length > 0) {
      this.beaconGroup.remove(this.beaconGroup.children[0]);
    }
    const catColors: Record<string, number> = {
      RAWAN_BENCANA: 0xef4444,
      AGROWISATA: 0x10b981,
      MITRA_UMKM: 0xf59e0b,
      ZONA_AGRO: 0x22c55e,
    };

    points.forEach((pt) => {
      const xz = latLngToLocalXZ(pt.lat, pt.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const y = this.dem.sampleElevation(pt.lat, pt.lng);
      const col = catColors[pt.category] ?? 0xf59e0b;

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.9, 68, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      beam.position.set(xz.x, y + 34, xz.z);
      this.beaconGroup.add(beam);

      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(3.2, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      diamond.position.set(xz.x, y + 70, xz.z);
      this.beaconGroup.add(diamond);
    });
  }

  public resize(): void {
    if (this.disposed) return;
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public sampleGroundElevation(lat: number, lng: number): number {
    return this.dem.sampleElevation(lat, lng);
  }

  private buildGodRayShafts(): void {
    const shaftSpots: Array<{ lat: number; lng: number; scaleW: number; scaleH: number }> = [
      { lat: -0.3097, lng: 100.3638, scaleW: 110, scaleH: 520 }, // Jembatan Gantung gorge
      { lat: -0.3075, lng: 100.3675, scaleW: 150, scaleH: 580 }, // Ngarai Sianok North gap
      { lat: -0.3145, lng: 100.3652, scaleW: 130, scaleH: 540 }, // Ngarai Sianok South cliff
      { lat: -0.3195, lng: 100.3545, scaleW: 140, scaleH: 520 }, // Koto Gadang valley edge
      { lat: -0.362, lng: 100.336, scaleW: 320, scaleH: 980 },   // Singgalang North shoulder
      { lat: -0.392, lng: 100.348, scaleW: 380, scaleH: 1100 },  // Singgalang East saddle
      { lat: -0.316, lng: 100.228, scaleW: 260, scaleH: 780 },   // Kelok 44 caldera cliff
      { lat: -0.326, lng: 100.219, scaleW: 280, scaleH: 820 },   // Danau Maninjau rim
    ];

    shaftSpots.forEach((s) => {
      const xz = latLngToLocalXZ(s.lat, s.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const y = this.dem.sampleElevation(s.lat, s.lng);
      const geo = new THREE.PlaneGeometry(s.scaleW, s.scaleH);
      geo.translate(0, s.scaleH * 0.45, 0);
      const meshA = new THREE.Mesh(geo, this.godRayMat);
      const meshB = new THREE.Mesh(geo, this.godRayMat);
      meshB.rotation.y = Math.PI * 0.5;
      const pivot = new THREE.Group();
      pivot.position.set(xz.x, y - 20, xz.z);
      pivot.add(meshA, meshB);
      this.godRayGroup.add(pivot);
    });
  }

  /**
   * Rebuilds the single seamless power-warped terrain mesh & GPU shadow heightmap around (cx, cz).
   * Ultra-fine ~4-6m mesh under the drone -> smooth 44 km seamless volcanic horizon!
   */
  private rebuildTerrainAround(cx: number, cz: number): void {
    this.terrainCenterX = cx;
    this.terrainCenterZ = cz;
    this.lastDemRevision = this.dem.revision;

    const geo = this.terrainMesh.geometry as THREE.PlaneGeometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = TERRAIN_SEGMENTS + 1;

    for (let j = 0; j < cols; j++) {
      const v = (j / TERRAIN_SEGMENTS) * 2 - 1; // -1 .. +1
      const dz = Math.sign(v) * (Math.abs(v) * 340 + Math.pow(Math.abs(v), 2.85) * 44000);
      for (let i = 0; i < cols; i++) {
        const u = (i / TERRAIN_SEGMENTS) * 2 - 1;
        const dx = Math.sign(u) * (Math.abs(u) * 340 + Math.pow(Math.abs(u), 2.85) * 44000);

        const wx = cx + dx;
        const wz = cz + dz;
        const { lat, lng } = localXZToLatLng(wx, wz, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const wy = this.dem.sampleElevation(lat, lng);

        const idx = j * cols + i;
        pos.setXYZ(idx, wx, wy, wz);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // Update GPU 16-bit Shadow Heightmap Texture (16km x 16km centered on drone)
    const centerGeo = localXZToLatLng(cx, cz, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const { minH, maxH } = this.dem.fillShadowHeightmap(
      this.heightData,
      HEIGHTMAP_RES,
      centerGeo.lat,
      centerGeo.lng,
      HEIGHTMAP_SPAN_M
    );
    this.heightTexture.needsUpdate = true;
    this.terrainMat.uniforms.uHeightBounds.value.set(cx, cz, HEIGHTMAP_SPAN_M, minH);
    this.terrainMat.uniforms.uHeightRange.value = maxH - minH;
  }

  /**
   * Populates the 3-Tier LOD Living Minangkabau Ecosystem (1:1 scale):
   * - Tier 1: Jembatan Gantung, Rumah Gadang Gonjong, Surau/Masjid Nagari
   * - Tier 2: InstancedMesh Rumah Warga, Hutan Tropis & Kebun Kopi, Bebatuan Sungai, Jalan & Lampu Jalan, Kendaraan Melintas
   * - Tier 3: Warga & Petani beraktivitas, Kerbau/Sapi ternak, Kawanan Burung terbang
   */
  private buildLivingNagariEcosystem(): void {
    if (this.landmarksBuilt) return;
    this.landmarksBuilt = true;
    const rng = seededRand(202708);

    // 1. Hero Landmark: Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi (-0.3097, 100.3638)
    const bridgeXZ = latLngToLocalXZ(-0.3097, 100.3638, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const bridgeFloorY = this.dem.sampleElevation(-0.3097, 100.3638);
    const bridge = buildJembatanGantung(this.streetLampBulbMat);
    // Elevate deck ~36m above Ngarai Sianok riverbed so FPV & Cinewhoop drones can fly underneath!
    bridge.position.set(bridgeXZ.x, bridgeFloorY + 36, bridgeXZ.z);
    bridge.rotation.y = 0.62;
    this.worldPropsGroup.add(bridge);

    // 2. Hero Landmarks: Authentic Rumah Gadang Gonjong across 3 Jorong & Koto Gadang
    const rumahGadangCoords: Array<[number, number, number]> = [
      [-0.3134, 100.3592, 0.25], // Kantor & Pusat Jorong Guguak Randah
      [-0.3142, 100.3604, -0.4], // Rumah Gadang Adat Guguak Randah
      [-0.3125, 100.3612, 0.9],  // Dekat akses Jembatan Gantung
      [-0.3168, 100.3578, 0.1],  // Jorong Pakan Sinayan
      [-0.3152, 100.3562, -0.7], // Sentra Emas Pakan Sinayan
      [-0.3112, 100.3568, 0.45], // Jorong Guguak Tinggi
      [-0.3186, 100.3504, 0.3],  // Koto Gadang
      [-0.3318, 100.2902, -0.2], // Sungai Landia
    ];
    rumahGadangCoords.forEach(([lat, lng, rot]) => {
      const xz = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const y = this.dem.sampleElevation(lat, lng);
      const rg = buildRumahGadang(this.nightWindowMat);
      rg.position.set(xz.x, y - 0.5, xz.z);
      rg.rotation.y = rot;
      this.worldPropsGroup.add(rg);
    });

    // 3. Hero Landmarks: Surau & Masjid Nagari
    const surauCoords: Array<[number, number]> = [
      [-0.3148, 100.3596],
      [-0.3118, 100.3584],
      [-0.3182, 100.3516],
      [-0.3492, 100.3398],
    ];
    surauCoords.forEach(([lat, lng]) => {
      const xz = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const y = this.dem.sampleElevation(lat, lng);
      const surau = buildSurauMinang(this.nightWindowMat);
      surau.position.set(xz.x, y - 0.5, xz.z);
      this.worldPropsGroup.add(surau);
    });

    // 4. Tier 2 InstancedMesh: Rumah Warga (~440 houses across 3 Jorong, Koto Gadang, Balingka, Sungai Landia)
    const settlementClusters: Array<{ lat: number; lng: number; radiusM: number; count: number }> = [
      { lat: -0.3138, lng: 100.3595, radiusM: 520, count: 135 }, // Guguak Randah
      { lat: -0.3158, lng: 100.358, radiusM: 420, count: 95 },   // Pakan Sinayan
      { lat: -0.311, lng: 100.356, radiusM: 480, count: 80 },    // Guguak Tinggi
      { lat: -0.319, lng: 100.3502, radiusM: 520, count: 70 },   // Koto Gadang
      { lat: -0.3315, lng: 100.2895, radiusM: 480, count: 30 },  // Sungai Landia
      { lat: -0.3498, lng: 100.3396, radiusM: 520, count: 30 },  // Balingka
    ];
    const housePositions: Array<{ x: number; y: number; z: number; rot: number; sx: number; sz: number }> = [];
    settlementClusters.forEach((c) => {
      const cXZ = latLngToLocalXZ(c.lat, c.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      for (let i = 0; i < c.count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * c.radiusM;
        const x = cXZ.x + Math.cos(ang) * rad;
        const z = cXZ.z + Math.sin(ang) * rad;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const y = this.dem.sampleElevation(ll.lat, ll.lng);
        // Keep houses out of deep Ngarai Sianok canyon floor
        if (y < 855) continue;
        housePositions.push({
          x,
          y,
          z,
          rot: rng() * Math.PI * 2,
          sx: 6.5 + rng() * 4.5,
          sz: 6.0 + rng() * 3.8,
        });
      }
    });

    const houseBodyGeo = new THREE.BoxGeometry(1, 3.6, 1);
    houseBodyGeo.translate(0, 1.8, 0);
    const houseBodyMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.78 });
    const houseRoofGeo = new THREE.ConeGeometry(0.82, 2.2, 4);
    houseRoofGeo.rotateY(Math.PI / 4);
    houseRoofGeo.translate(0, 4.6, 0);
    const houseRoofMat = new THREE.MeshStandardMaterial({ color: 0x6b2d22, roughness: 0.65 });

    const houseBodies = new THREE.InstancedMesh(houseBodyGeo, houseBodyMat, housePositions.length);
    const houseRoofs = new THREE.InstancedMesh(houseRoofGeo, houseRoofMat, housePositions.length);
    const houseWindows = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.04, 1.0, 0.55),
      this.nightWindowMat,
      housePositions.length
    );

    housePositions.forEach((hp, i) => {
      this.tempObj.position.set(hp.x, hp.y - 0.6, hp.z);
      this.tempObj.rotation.set(0, hp.rot, 0);
      this.tempObj.scale.set(hp.sx, 1, hp.sz);
      this.tempObj.updateMatrix();
      houseBodies.setMatrixAt(i, this.tempObj.matrix);
      houseRoofs.setMatrixAt(i, this.tempObj.matrix);
      this.tempObj.position.set(hp.x, hp.y + 1.4, hp.z);
      this.tempObj.updateMatrix();
      houseWindows.setMatrixAt(i, this.tempObj.matrix);
    });
    houseBodies.instanceMatrix.needsUpdate = true;
    houseRoofs.instanceMatrix.needsUpdate = true;
    houseWindows.instanceMatrix.needsUpdate = true;
    this.houseInstanced = houseBodies;
    this.worldPropsGroup.add(houseBodies, houseRoofs, houseWindows);

    // 5. Tier 2 InstancedMesh: Dense Tropical Rainforest Trees, Palm & Coffee Trees (~1,750 instances!)
    const treeData: Array<{ x: number; y: number; z: number; s: number; shade: number }> = [];
    const treeZones: Array<{ lat: number; lng: number; radiusM: number; count: number }> = [
      { lat: -0.3138, lng: 100.3595, radiusM: 2200, count: 650 }, // Nagari + Ngarai rim
      { lat: -0.3189, lng: 100.3502, radiusM: 1800, count: 260 }, // Koto Gadang slopes
      { lat: -0.3498, lng: 100.3396, radiusM: 2600, count: 280 }, // Balingka coffee slopes
      { lat: -0.378, lng: 100.334, radiusM: 3200, count: 320 },   // Gunung Singgalang montane forest
      { lat: -0.3147, lng: 100.2285, radiusM: 2200, count: 240 }, // Kelok 44 rainforest ridges
    ];
    treeZones.forEach((tz) => {
      const cXZ = latLngToLocalXZ(tz.lat, tz.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      for (let i = 0; i < tz.count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = 45 + Math.sqrt(rng()) * tz.radiusM;
        const x = cXZ.x + Math.cos(ang) * rad;
        const z = cXZ.z + Math.sin(ang) * rad;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const y = this.dem.sampleElevation(ll.lat, ll.lng);
        // Skip Danau Maninjau water & summit rocky peak
        if (y < 475 || y > 2580) continue;
        treeData.push({ x, y, z, s: 0.75 + rng() * 1.35, shade: rng() });
      }
    });

    const trunkGeo = new THREE.CylinderGeometry(0.45, 0.72, 6.2, 5);
    trunkGeo.translate(0, 3.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.9 });

    const canopyGeo = new THREE.DodecahedronGeometry(4.4, 1);
    canopyGeo.scale(1, 1.15, 1);
    canopyGeo.translate(0, 8.2, 0);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e532b, roughness: 0.85 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeData.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeData.length);
    const tmpColor = new THREE.Color();

    treeData.forEach((td, i) => {
      this.tempObj.position.set(td.x, td.y - 0.8, td.z);
      this.tempObj.rotation.set(0, td.shade * Math.PI * 2, 0);
      this.tempObj.scale.setScalar(td.s);
      this.tempObj.updateMatrix();
      trunks.setMatrixAt(i, this.tempObj.matrix);
      canopies.setMatrixAt(i, this.tempObj.matrix);
      // Natural tropical greens varying with elevation (bright valley -> deep emerald montane)
      const gShift = td.y > 1500 ? 0.24 : 0.36;
      tmpColor.setRGB(0.08 + td.shade * 0.09, gShift + td.shade * 0.14, 0.1 + td.shade * 0.06);
      canopies.setColorAt(i, tmpColor);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    this.treeTrunkInstanced = trunks;
    this.treeCanopyInstanced = canopies;
    this.worldPropsGroup.add(trunks, canopies);

    // 6. Tier 2 InstancedMesh: Bebatuan Sungai along Batang Sianok river gorge (~160 boulders)
    const boulderGeo = new THREE.DodecahedronGeometry(2.2, 0);
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0x625d57, roughness: 0.92 });
    const boulders = new THREE.InstancedMesh(boulderGeo, boulderMat, 160);
    for (let i = 0; i < 160; i++) {
      const along = (rng() - 0.5) * 3200;
      const across = (rng() - 0.5) * 85;
      const rx = bridgeXZ.x + along * 0.58 + across * 0.81;
      const rz = bridgeXZ.z + along * 0.81 - across * 0.58;
      const ll = localXZToLatLng(rx, rz, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const ry = this.dem.sampleElevation(ll.lat, ll.lng);
      this.tempObj.position.set(rx, ry + 0.4, rz);
      this.tempObj.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      this.tempObj.scale.set(0.8 + rng() * 1.6, 0.5 + rng() * 0.9, 0.8 + rng() * 1.5);
      this.tempObj.updateMatrix();
      boulders.setMatrixAt(i, this.tempObj.matrix);
    }
    boulders.instanceMatrix.needsUpdate = true;
    this.worldPropsGroup.add(boulders);

    // 7. Winding Paved Roads (Nagari Main Road + Kelok 44 Hairpins), Street Lamps & Moving Vehicles!
    const roadPathsGeo: Array<Array<[number, number]>> = [
      // Route A: Guguak Tinggi -> Guguak Randah -> Pasar Pakan Sinayan -> Koto Gadang
      [
        [-0.3085, 100.3545],
        [-0.3112, 100.3568],
        [-0.3136, 100.3592],
        [-0.3156, 100.3584],
        [-0.3175, 100.3554],
        [-0.3189, 100.3502],
        [-0.3228, 100.3465],
      ],
      // Route B: Kelok 44 iconic winding hairpin switchbacks overlooking Danau Maninjau!
      [
        [-0.3095, 100.2365],
        [-0.3125, 100.2315],
        [-0.3138, 100.2335],
        [-0.3152, 100.2278],
        [-0.3168, 100.2305],
        [-0.3185, 100.2242],
        [-0.3204, 100.227],
        [-0.3225, 100.2202],
      ],
    ];

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x2c2d30, roughness: 0.88 });
    const lampPositions: THREE.Vector3[] = [];

    roadPathsGeo.forEach((waypoints, roadIdx) => {
      const pts3D = waypoints.map(([lat, lng]) => {
        const xz = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const y = this.dem.sampleElevation(lat, lng) + 0.55;
        return new THREE.Vector3(xz.x, y, xz.z);
      });
      const spline = new THREE.CatmullRomCurve3(pts3D);
      this.roadSplines.push(spline);

      // Build clean flat ribbon mesh hugging terrain along spline
      const samples = 96;
      const roadPositions: number[] = [];
      const roadIndices: number[] = [];
      const halfW = 3.8;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const p = spline.getPoint(t);
        const tan = spline.getTangent(t).normalize();
        const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
        const ll = localXZToLatLng(p.x, p.z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const gy = this.dem.sampleElevation(ll.lat, ll.lng) + 0.6;
        roadPositions.push(p.x - side.x * halfW, gy, p.z - side.z * halfW);
        roadPositions.push(p.x + side.x * halfW, gy, p.z + side.z * halfW);
        if (i < samples) {
          const a = i * 2;
          roadIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        if (i % 3 === 0) {
          lampPositions.push(new THREE.Vector3(p.x + side.x * (halfW + 1.4), gy, p.z + side.z * (halfW + 1.4)));
        }
      }
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadPositions, 3));
      rGeo.setIndex(roadIndices);
      rGeo.computeVertexNormals();
      const roadMesh = new THREE.Mesh(rGeo, roadMat);
      this.worldPropsGroup.add(roadMesh);

      // Spawn 20 moving cars/motorbikes per road
      for (let v = 0; v < 20; v++) {
        this.vehicles.push({
          roadIdx,
          progress: rng(),
          speed: 0.014 + rng() * 0.016,
          dir: v % 2 === 0 ? 1 : -1,
        });
      }
    });

    // Street Lamps (auto glow at dusk/night!)
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.18, 6.2, 5);
    poleGeo.translate(0, 3.1, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.5 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.42, 6, 6),
      this.streetLampBulbMat,
      lampPositions.length
    );
    lampPositions.forEach((lp, i) => {
      this.tempObj.position.copy(lp);
      this.tempObj.rotation.set(0, 0, 0);
      this.tempObj.scale.setScalar(1);
      this.tempObj.updateMatrix();
      poles.setMatrixAt(i, this.tempObj.matrix);
      this.tempObj.position.set(lp.x, lp.y + 6.2, lp.z);
      this.tempObj.updateMatrix();
      bulbs.setMatrixAt(i, this.tempObj.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    this.worldPropsGroup.add(poles, bulbs);

    // Animated Vehicles + Night Headlights
    const carGeo = new THREE.BoxGeometry(2.1, 1.5, 4.2);
    carGeo.translate(0, 0.9, 0);
    const carMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.4, metalness: 0.4 });
    this.vehicleInstanced = new THREE.InstancedMesh(carGeo, carMat, this.vehicles.length);
    this.vehicleLightsInstanced = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.6, 0.45, 0.4),
      this.vehicleHeadlightMat,
      this.vehicles.length
    );
    const carPalette = [0xf8fafc, 0x1e293b, 0x991b1b, 0xb45309, 0x065f46, 0x334155];
    this.vehicles.forEach((_, i) => {
      this.vehicleInstanced?.setColorAt(i, new THREE.Color(carPalette[i % carPalette.length]));
    });
    if (this.vehicleInstanced.instanceColor) this.vehicleInstanced.instanceColor.needsUpdate = true;
    this.worldPropsGroup.add(this.vehicleInstanced, this.vehicleLightsInstanced);

    // 8. Tier 3 Close-Up Living Nagari: Animated Farmers / Villagers (~52 figures in sawah & Pasar Pakan Sinayan)
    const villagerCenters: Array<[number, number, number]> = [
      [-0.3156, 100.3584, 24], // Pasar Pakan Sinayan
      [-0.3134, 100.3596, 14], // Guguak Randah
      [-0.3118, 100.3574, 14], // Sawah Guguak Tinggi
    ];
    villagerCenters.forEach(([lat, lng, count]) => {
      const cXZ = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      for (let i = 0; i < count; i++) {
        const x = cXZ.x + (rng() - 0.5) * 180;
        const z = cXZ.z + (rng() - 0.5) * 180;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const y = this.dem.sampleElevation(ll.lat, ll.lng);
        this.villagers.push({ x, z, baseY: y, phase: rng() * Math.PI * 2, radius: 3 + rng() * 7 });
      }
    });
    const personGeo = new THREE.CapsuleGeometry(0.42, 1.15, 4, 6);
    personGeo.translate(0, 1.0, 0);
    const personMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 });
    this.villagerInstanced = new THREE.InstancedMesh(personGeo, personMat, this.villagers.length);
    const clothColors = [0xb45309, 0x064e3b, 0x991b1b, 0xe7e5e4, 0x1d4ed8];
    this.villagers.forEach((_, i) => {
      this.villagerInstanced?.setColorAt(i, new THREE.Color(clothColors[i % clothColors.length]));
    });
    if (this.villagerInstanced.instanceColor) this.villagerInstanced.instanceColor.needsUpdate = true;
    this.worldPropsGroup.add(this.villagerInstanced);

    // 9. Tier 3 Close-Up Livestock: Kerbau / Sapi (~28 grazing in valley rice paddies)
    const buffaloCenter = latLngToLocalXZ(-0.3128, 100.3578, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    for (let i = 0; i < 28; i++) {
      const x = buffaloCenter.x + (rng() - 0.5) * 420;
      const z = buffaloCenter.z + (rng() - 0.5) * 420;
      const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const y = this.dem.sampleElevation(ll.lat, ll.lng);
      this.livestock.push({ x, z, baseY: y, phase: rng() * Math.PI * 2, radius: 5 + rng() * 10 });
    }
    const cowGeo = new THREE.BoxGeometry(1.15, 1.25, 2.35);
    cowGeo.translate(0, 0.75, 0);
    const cowMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.88 });
    this.livestockInstanced = new THREE.InstancedMesh(cowGeo, cowMat, this.livestock.length);
    this.worldPropsGroup.add(this.livestockInstanced);

    // 10. Tier 3 Living Sky: Kawanan Burung Terbang (~48 soaring birds over Ngarai Sianok & Nagari!)
    const birdSpots: Array<[number, number]> = [
      [-0.3138, 100.3595],
      [-0.3097, 100.3638],
      [-0.3189, 100.3502],
      [-0.3147, 100.2285],
    ];
    for (let i = 0; i < 48; i++) {
      const spot = birdSpots[i % birdSpots.length];
      const xz = latLngToLocalXZ(spot[0], spot[1], DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      this.birds.push({
        centerX: xz.x + (rng() - 0.5) * 260,
        centerZ: xz.z + (rng() - 0.5) * 260,
        radius: 65 + rng() * 170,
        altOffset: 38 + rng() * 85,
        angle: rng() * Math.PI * 2,
        speed: 0.14 + rng() * 0.18,
        wingPhase: rng() * Math.PI * 2,
      });
    }
    const birdGeo = new THREE.ConeGeometry(0.95, 2.4, 3);
    birdGeo.rotateX(Math.PI / 2);
    birdGeo.scale(2.2, 0.28, 1.0); // Sleek V-wing gull/eagle silhouette
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
    this.birdInstanced = new THREE.InstancedMesh(birdGeo, birdMat, this.birds.length);
    this.worldPropsGroup.add(this.birdInstanced);
  }

  /** Updates multiplayer remote pilot fleet targets from /api/drone-sessions */
  public syncRemotePilots(sessions: RemotePilotInput[]): void {
    const now = performance.now();
    const seen = new Set<string>();

    sessions.forEach((s) => {
      seen.add(s.id);
      const xz = latLngToLocalXZ(s.lat, s.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const targetPos = new THREE.Vector3(xz.x, s.altMsl, xz.z);
      const existing = this.remoteTracks.get(s.id);

      if (!existing) {
        const rig = buildDroneRig(s.presetId, false);
        rig.root.position.copy(targetPos);
        this.scene.add(rig.root);
        rig.trails.forEach((tr) => {
          tr.history.forEach((h) => h.copy(targetPos));
          this.scene.add(tr.mesh);
        });
        this.remoteTracks.set(s.id, {
          id: s.id,
          pilotName: s.pilotName,
          registrationNo: s.registrationNo,
          presetId: s.presetId,
          rig,
          curPos: targetPos.clone(),
          targetPos: targetPos.clone(),
          prevPos: targetPos.clone(),
          velVec: new THREE.Vector3(),
          curYaw: s.yawDeg,
          targetYaw: s.yawDeg,
          curPitch: s.pitchDeg,
          targetPitch: s.pitchDeg,
          curRoll: s.rollDeg,
          targetRoll: s.rollDeg,
          speedKmh: s.speedKmh,
          throttlePower: s.throttlePower,
          lightsOn: s.lightsOn,
          lastUpdateMs: now,
        });
      } else {
        // Rebuild remote rig if remote pilot switched drone model
        if (existing.presetId !== s.presetId) {
          this.scene.remove(existing.rig.root);
          existing.rig.trails.forEach((tr) => this.scene.remove(tr.mesh));
          const rig = buildDroneRig(s.presetId, false);
          rig.root.position.copy(existing.curPos);
          this.scene.add(rig.root);
          rig.trails.forEach((tr) => this.scene.add(tr.mesh));
          existing.rig = rig;
          existing.presetId = s.presetId;
        }
        const dtSec = Math.max(0.2, (now - existing.lastUpdateMs) / 1000);
        existing.prevPos.copy(existing.targetPos);
        existing.targetPos.copy(targetPos);
        existing.velVec
          .subVectors(existing.targetPos, existing.prevPos)
          .divideScalar(dtSec)
          .clampLength(0, 60);
        existing.pilotName = s.pilotName;
        existing.registrationNo = s.registrationNo;
        existing.targetYaw = s.yawDeg;
        existing.targetPitch = s.pitchDeg;
        existing.targetRoll = s.rollDeg;
        existing.speedKmh = s.speedKmh;
        existing.throttlePower = s.throttlePower;
        existing.lightsOn = s.lightsOn;
        existing.lastUpdateMs = now;
      }
    });

    // Remove departed pilots cleanly
    for (const [id, track] of this.remoteTracks.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(track.rig.root);
        track.rig.trails.forEach((tr) => this.scene.remove(tr.mesh));
        this.remoteTracks.delete(id);
      }
    }
  }

  private updateBladeTrails(
    rig: DroneRig,
    speedKmh: number,
    angularRateDegS: number
  ): void {
    // Emit white blade-tip condensation vapor trails when fast (>70 km/j) or pulling sharp maneuvers!
    const speedStrength = Math.max(0, Math.min(1, (speedKmh - 62) / 48));
    const turnStrength = Math.max(0, Math.min(1, (angularRateDegS - 68) / 110));
    const trailAlpha = Math.max(speedStrength, turnStrength * 0.85) * 0.65;

    rig.root.updateMatrixWorld(true);
    const camRight = new THREE.Vector3();
    this.camera.getWorldDirection(this.tempVec);
    camRight.crossVectors(this.tempVec, this.camera.up).normalize();

    rig.trails.forEach((tr) => {
      const mat = tr.mesh.material as THREE.ShaderMaterial;
      mat.uniforms.uOpacity.value = trailAlpha;

      // Shift history buffer back
      for (let i = TRAIL_SEGMENTS - 1; i > 0; i--) {
        tr.history[i].copy(tr.history[i - 1]);
      }
      tr.history[0].copy(tr.tipLocal).applyMatrix4(rig.root.matrixWorld);

      if (trailAlpha < 0.01) {
        tr.mesh.visible = false;
        return;
      }
      tr.mesh.visible = true;

      for (let i = 0; i < TRAIL_SEGMENTS; i++) {
        const p = tr.history[i];
        const halfWidth = 0.075 + (i / TRAIL_SEGMENTS) * 0.24;
        const idx = i * 6;
        tr.positions[idx] = p.x - camRight.x * halfWidth;
        tr.positions[idx + 1] = p.y - camRight.y * halfWidth;
        tr.positions[idx + 2] = p.z - camRight.z * halfWidth;
        tr.positions[idx + 3] = p.x + camRight.x * halfWidth;
        tr.positions[idx + 4] = p.y + camRight.y * halfWidth;
        tr.positions[idx + 5] = p.z + camRight.z * halfWidth;
      }
      (tr.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    });
  }

  private updateRigLightingAndProps(
    rig: DroneRig,
    throttlePower: number,
    nightFactor: number,
    dt: number,
    nowSec: number
  ): void {
    const rpmRadS = 22 + throttlePower * 78;
    rig.rotors.forEach((r, idx) => {
      r.rotation.y += (idx === 0 || idx === 3 ? 1 : -1) * rpmRadS * dt;
    });

    // Navigation tail strobe pulse (brighter at night!)
    const pulse = Math.sin(nowSec * 9.0) > 0.72 ? 1 : 0.15;
    const strobeBoost = 0.35 + nightFactor * 0.65;
    rig.strobeWhiteMat.color.setScalar(pulse * strobeBoost + 0.1);

    // Automatic landing spotlight cone at dusk/night
    rig.landingBeamMat.opacity = nightFactor > 0.25 ? (nightFactor - 0.25) * 0.36 : 0;
    if (rig.landingSpotLight) {
      rig.landingSpotLight.intensity = nightFactor > 0.25 ? (nightFactor - 0.25) * 28 : 0;
    }
  }

  private refreshPbrSkyEnv(solar: SolarState): void {
    if (Math.abs(solar.hourWib - this.lastEnvUpdateHour) < 0.18 && this.envRenderTarget) {
      return;
    }
    this.lastEnvUpdateHour = solar.hourWib;
    const prevTarget = this.envRenderTarget;
    this.envRenderTarget = this.pmremGenerator.fromScene(this.envScene, 0.02);
    this.scene.environment = this.envRenderTarget.texture;
    if (prevTarget) prevTarget.dispose();
  }

  /**
   * Main per-frame update & render step (60 FPS target).
   * Returns screen-projected floating badges for multiplayer pilots (and self in Chase/Orbit).
   */
  public renderFrame(
    state: DroneState,
    cameraMode: CameraMode,
    solar: SolarState,
    selfLabel: { pilotName: string; registrationNo: string; sessionId: string },
    dt: number
  ): ProjectedPilotLabel[] {
    if (this.disposed) return [];
    const clampedDt = Math.min(0.05, Math.max(0.004, dt));
    this.elapsedSec += clampedDt;

    // 1. Stream real Terrarium DEM & Esri Satellite Mosaic around current GPS
    this.dem.prefetchAround(state.lat, state.lng);
    this.satMosaic.updateAround(state.lat, state.lng);

    const droneXZ = latLngToLocalXZ(state.lat, state.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const dronePos = new THREE.Vector3(droneXZ.x, state.altMsl, droneXZ.z);

    // Rebuild power-warped MSFS terrain mesh if drone flew >180m or new real DEM tile landed
    const shiftDist = Math.hypot(droneXZ.x - this.terrainCenterX, droneXZ.z - this.terrainCenterZ);
    if (shiftDist > 180 || this.dem.revision !== this.lastDemRevision) {
      this.rebuildTerrainAround(droneXZ.x, droneXZ.z);
    }

    // 2. Update Atmospheric Scattering Sky Dome, Sunlight, Shadows, Night Lights & God Rays
    const sunVec = new THREE.Vector3(solar.sunDir.x, solar.sunDir.y, solar.sunDir.z).normalize();
    const moonVec = new THREE.Vector3(solar.moonDir.x, solar.moonDir.y, solar.moonDir.z).normalize();

    this.skyMat.uniforms.uSunDir.value.copy(sunVec);
    this.skyMat.uniforms.uMoonDir.value.copy(moonVec);
    this.skyMat.uniforms.uZenithColor.value.set(solar.skyZenithHex);
    this.skyMat.uniforms.uHorizonColor.value.set(solar.skyHorizonHex);
    this.skyMat.uniforms.uSunColor.value.set(solar.sunColorHex);
    this.skyMat.uniforms.uNightFactor.value = solar.nightFactor;
    this.skyMat.uniforms.uGoldenFactor.value = solar.goldenHourFactor;
    this.skyMat.uniforms.uTime.value = this.elapsedSec;

    this.refreshPbrSkyEnv(solar);

    // Real-time Terrain Shadow Occlusion at Drone Position (dims drone hull behind Singgalang/Ngarai cliffs & boosts God Rays!)
    const sunOcclusion = this.dem.computeSunOcclusion(
      state.lat,
      state.lng,
      state.altMsl,
      solar.sunDir
    );
    const droneSunFactor = 1 - sunOcclusion * 0.72;

    this.sunLight.position.copy(sunVec).multiplyScalar(3000).add(dronePos);
    this.sunLight.color.set(solar.sunColorHex);
    this.sunLight.intensity = solar.sunIntensity * droneSunFactor;
    this.hemiLight.color.set(solar.skyHorizonHex);
    this.hemiLight.groundColor.set(solar.nightFactor > 0.6 ? "#0e1522" : "#254024");
    this.hemiLight.intensity = solar.ambientIntensity;

    // Terrain Shader Uniforms
    this.terrainMat.uniforms.uSunDir.value.copy(sunVec);
    this.terrainMat.uniforms.uSunColor.value.set(solar.sunColorHex);
    this.terrainMat.uniforms.uHorizonColor.value.set(solar.skyHorizonHex);
    this.terrainMat.uniforms.uFogColor.value.set(solar.fogColorHex);
    this.terrainMat.uniforms.uSunIntensity.value = solar.sunIntensity;
    this.terrainMat.uniforms.uAmbientIntensity.value = solar.ambientIntensity;
    this.terrainMat.uniforms.uNightFactor.value = solar.nightFactor;
    this.terrainMat.uniforms.uGoldenFactor.value = solar.goldenHourFactor;
    this.terrainMat.uniforms.uTime.value = this.elapsedSec;

    // Volumetric God Rays align toward sun & intensify dramatically during golden hour / cliff occlusion!
    const godRayStrength =
      (solar.goldenHourFactor * 0.32 + sunOcclusion * 0.14 * (1 - solar.nightFactor)) *
      (1 - solar.nightFactor * 0.92);
    this.godRayMat.uniforms.uOpacity.value = Math.max(0, Math.min(0.42, godRayStrength));
    this.godRayMat.uniforms.uColor.value.set(solar.sunColorHex);
    this.godRayMat.uniforms.uTime.value = this.elapsedSec;
    this.godRayGroup.visible = godRayStrength > 0.025;
    if (this.godRayGroup.visible) {
      const tiltX = Math.max(-0.9, Math.min(0.9, -sunVec.z * 0.85));
      const tiltZ = Math.max(-0.9, Math.min(0.9, sunVec.x * 0.85));
      this.godRayGroup.children.forEach((pivot) => {
        pivot.rotation.set(tiltX, 0, tiltZ);
      });
    }

    // Automatic Night Lighting for Nagari Rumah Gadang, Houses, Street Lamps & Vehicles
    const nightGlow = solar.nightFactor;
    this.nightWindowMat.color.setRGB(
      0.18 + nightGlow * 0.82,
      0.16 + nightGlow * 0.62,
      0.14 + nightGlow * 0.22
    );
    this.streetLampBulbMat.color.setRGB(
      0.3 + nightGlow * 0.7,
      0.26 + nightGlow * 0.56,
      0.2 + nightGlow * 0.18
    );

    // 3. Position & Orient Player 3D Drone (full 6-DOF Euler YXZ supporting 360° Acro!)
    const yawRad = (-state.yawDeg * Math.PI) / 180;
    const pitchRad = (-state.pitchDeg * Math.PI) / 180;
    const rollRad = (-state.rollDeg * Math.PI) / 180;

    this.playerRig.root.position.copy(dronePos);
    this.playerRig.root.rotation.order = "YXZ";
    this.playerRig.root.rotation.set(pitchRad, yawRad, rollRad);
    this.playerRig.gimbalNode.rotation.x = (state.gimbalDeg * Math.PI) / 180;
    this.playerRig.root.visible = cameraMode !== "fpv";

    this.updateRigLightingAndProps(
      this.playerRig,
      state.throttlePower,
      solar.nightFactor,
      clampedDt,
      this.elapsedSec
    );
    this.updateBladeTrails(this.playerRig, state.speedKmh, state.angularRateDegS);

    // Real Projected Drone Ground Shadow (shifts cleanly with sun angle & softens with AGL!)
    const shadowShiftX = sunVec.y > 0.12 ? (-sunVec.x / Math.max(0.28, sunVec.y)) * Math.min(45, state.agl * 0.45) : 0;
    const shadowShiftZ = sunVec.y > 0.12 ? (-sunVec.z / Math.max(0.28, sunVec.y)) * Math.min(45, state.agl * 0.45) : 0;
    const shadowLL = localXZToLatLng(
      droneXZ.x + shadowShiftX,
      droneXZ.z + shadowShiftZ,
      DEFAULT_ORIGIN_LAT,
      DEFAULT_ORIGIN_LNG
    );
    const shadowY = this.dem.sampleElevation(shadowLL.lat, shadowLL.lng) + 0.35;
    this.shadowDecal.position.set(droneXZ.x + shadowShiftX, shadowY, droneXZ.z + shadowShiftZ);
    const shadowScale = 1.0 + Math.min(3.5, state.agl * 0.04);
    this.shadowDecal.scale.setScalar(shadowScale);
    this.shadowDecalMat.opacity =
      Math.max(0, 0.7 - state.agl * 0.008) * (1 - solar.nightFactor * 0.85) * droneSunFactor;

    // 4. Animate Living Nagari Ecosystem (Vehicles, Villagers, Livestock & Birds!)
    this.animateLivingWorld(clampedDt, solar.nightFactor);

    // 5. Interpolate & Render Multiplayer Remote 3D Drones
    this.updateRemoteDrones(clampedDt, solar.nightFactor);

    // 6. Compute Active Camera Mode (1: FPV, 2: Third-Person Chase, 3: Top-Down 90° Survey, 4: Cinematic Orbit)
    this.updateCamera(dronePos, state, cameraMode, clampedDt);

    // Keep sky dome locked on camera so horizon is infinite & seamless
    this.skyDome.position.copy(this.camera.position);
    this.terrainMat.uniforms.uCamWorldPos.value.copy(this.camera.position);

    this.renderer.render(this.scene, this.camera);

    // 7. Project Floating Pilot Name & Registration ID Badges onto 2D screen coordinates
    return this.projectPilotLabels(dronePos, cameraMode, selfLabel);
  }

  private animateLivingWorld(dt: number, nightFactor: number): void {
    // Vehicles moving smoothly along Nagari roads & Kelok 44
    if (this.vehicleInstanced && this.vehicleLightsInstanced) {
      this.vehicles.forEach((v, i) => {
        const spline = this.roadSplines[v.roadIdx];
        if (!spline) return;
        v.progress = (v.progress + v.speed * v.dir * dt + 1) % 1;
        const pos = spline.getPoint(v.progress);
        const tan = spline.getTangent(v.progress).multiplyScalar(v.dir);
        const heading = Math.atan2(tan.x, tan.z);
        const ll = localXZToLatLng(pos.x, pos.z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const gy = this.dem.sampleElevation(ll.lat, ll.lng) + 0.55;

        this.tempObj.position.set(pos.x, gy, pos.z);
        this.tempObj.rotation.set(0, heading, 0);
        this.tempObj.scale.setScalar(1);
        this.tempObj.updateMatrix();
        this.vehicleInstanced?.setMatrixAt(i, this.tempObj.matrix);

        // Headlights shine at night
        const lightScale = nightFactor > 0.25 ? 1 : 0.001;
        this.tempObj.position.set(pos.x + Math.sin(heading) * 2.2, gy + 0.9, pos.z + Math.cos(heading) * 2.2);
        this.tempObj.scale.setScalar(lightScale);
        this.tempObj.updateMatrix();
        this.vehicleLightsInstanced?.setMatrixAt(i, this.tempObj.matrix);
      });
      this.vehicleInstanced.instanceMatrix.needsUpdate = true;
      this.vehicleLightsInstanced.instanceMatrix.needsUpdate = true;
    }

    // Villagers & farmers gently active around sawah & Pasar Pakan Sinayan
    if (this.villagerInstanced) {
      const dayScale = nightFactor > 0.78 ? 0.01 : 1; // Residents return indoors at late night
      this.villagers.forEach((p, i) => {
        const t = this.elapsedSec * 0.45 + p.phase;
        const x = p.x + Math.cos(t) * p.radius;
        const z = p.z + Math.sin(t * 0.85) * p.radius;
        const bob = Math.abs(Math.sin(t * 5.0)) * 0.16;
        this.tempObj.position.set(x, p.baseY + bob, z);
        this.tempObj.rotation.set(0, -t, 0);
        this.tempObj.scale.setScalar(dayScale);
        this.tempObj.updateMatrix();
        this.villagerInstanced?.setMatrixAt(i, this.tempObj.matrix);
      });
      this.villagerInstanced.instanceMatrix.needsUpdate = true;
    }

    // Grazing buffalo / cattle
    if (this.livestockInstanced) {
      this.livestock.forEach((c, i) => {
        const t = this.elapsedSec * 0.12 + c.phase;
        const x = c.x + Math.cos(t) * c.radius;
        const z = c.z + Math.sin(t) * c.radius;
        this.tempObj.position.set(x, c.baseY, z);
        this.tempObj.rotation.set(0, -t + Math.PI * 0.5, 0);
        this.tempObj.scale.setScalar(1);
        this.tempObj.updateMatrix();
        this.livestockInstanced?.setMatrixAt(i, this.tempObj.matrix);
      });
      this.livestockInstanced.instanceMatrix.needsUpdate = true;
    }

    // Soaring tropical birds circling Ngarai Sianok & Nagari skies (active daytime)
    if (this.birdInstanced) {
      const birdScale = nightFactor > 0.65 ? 0.01 : 1.0;
      this.birds.forEach((b, i) => {
        b.angle += b.speed * dt;
        const x = b.centerX + Math.cos(b.angle) * b.radius;
        const z = b.centerZ + Math.sin(b.angle) * b.radius;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const groundY = this.dem.sampleElevation(ll.lat, ll.lng);
        const flap = 0.75 + Math.sin(this.elapsedSec * 7.5 + b.wingPhase) * 0.55;
        this.tempObj.position.set(x, groundY + b.altOffset + Math.sin(b.angle * 2) * 6, z);
        this.tempObj.rotation.set(0, -b.angle, Math.sin(b.angle) * 0.18);
        this.tempObj.scale.set(birdScale, birdScale * flap, birdScale);
        this.tempObj.updateMatrix();
        this.birdInstanced?.setMatrixAt(i, this.tempObj.matrix);
      });
      this.birdInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  private updateRemoteDrones(dt: number, nightFactor: number): void {
    const smoothLerp = 1 - Math.exp(-5.5 * dt);
    for (const track of this.remoteTracks.values()) {
      // Smooth dead-reckoning + exponential interpolation between 800ms polls
      const ageSec = Math.min(1.0, (performance.now() - track.lastUpdateMs) / 1000);
      const predicted = this.tempVec
        .copy(track.targetPos)
        .addScaledVector(track.velVec, ageSec * 0.35);
      track.curPos.lerp(predicted, smoothLerp);

      // Shortest-angle yaw interpolation
      let dYaw = ((track.targetYaw - track.curYaw + 540) % 360) - 180;
      if (!Number.isFinite(dYaw)) dYaw = 0;
      track.curYaw = (track.curYaw + dYaw * smoothLerp + 360) % 360;
      track.curPitch += (track.targetPitch - track.curPitch) * smoothLerp;
      track.curRoll += (track.targetRoll - track.curRoll) * smoothLerp;

      track.rig.root.position.copy(track.curPos);
      track.rig.root.rotation.order = "YXZ";
      track.rig.root.rotation.set(
        (-track.curPitch * Math.PI) / 180,
        (-track.curYaw * Math.PI) / 180,
        (-track.curRoll * Math.PI) / 180
      );

      const remoteNight = track.lightsOn ? Math.max(0.8, nightFactor) : nightFactor;
      this.updateRigLightingAndProps(
        track.rig,
        track.throttlePower,
        remoteNight,
        dt,
        this.elapsedSec
      );
      this.updateBladeTrails(track.rig, track.speedKmh, Math.abs(dYaw) * 2.5);
    }
  }

  private updateCamera(
    dronePos: THREE.Vector3,
    state: DroneState,
    mode: CameraMode,
    dt: number
  ): void {
    const yawRad = (state.yawDeg * Math.PI) / 180;
    const fwd = new THREE.Vector3(Math.sin(yawRad), 0, -Math.cos(yawRad));
    const gimbalRad = (state.gimbalDeg * Math.PI) / 180;

    if (mode === "fpv") {
      // Pure First-Person View on drone nose with full 360° Acro pitch/roll!
      const noseOffset = new THREE.Vector3(0, 0.12, -0.75).applyQuaternion(
        this.playerRig.root.quaternion
      );
      this.camera.position.copy(dronePos).add(noseOffset);
      this.camera.quaternion.copy(this.playerRig.root.quaternion);
      // Apply gimbal pitch tilt cleanly in camera local frame
      const gimbalQ = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(1, 0, 0),
        gimbalRad * 0.85
      );
      this.camera.quaternion.multiply(gimbalQ);
      this.smoothCamPos.copy(this.camera.position);
      this.camInitialized = true;
      return;
    }

    if (mode === "top-down") {
      // Gimbal Top-Down Survey (90° vertical nadir view for Nagari & UMKM mapping!)
      const desiredPos = new THREE.Vector3(dronePos.x, dronePos.y + 42, dronePos.z);
      if (!this.camInitialized) {
        this.smoothCamPos.copy(desiredPos);
      } else {
        this.smoothCamPos.lerp(desiredPos, 1 - Math.exp(-9 * dt));
      }
      this.camera.position.copy(this.smoothCamPos);
      // Orient camera straight down with heading aligned to North/drone yaw
      this.camera.up.set(fwd.x, 0, fwd.z);
      this.camera.lookAt(dronePos.x, dronePos.y - 60, dronePos.z);
      this.camera.up.set(0, 1, 0);
      this.camInitialized = true;
      return;
    }

    if (mode === "orbit") {
      // Cinematic Orbit Cam gently revolving 360° around the flying drone
      this.orbitAngleRad += 0.34 * dt;
      const orbitDist = 13.5;
      const orbitHeight = 4.6 + Math.sin(this.orbitAngleRad * 0.7) * 1.4;
      const desiredPos = new THREE.Vector3(
        dronePos.x + Math.sin(this.orbitAngleRad) * orbitDist,
        dronePos.y + orbitHeight,
        dronePos.z + Math.cos(this.orbitAngleRad) * orbitDist
      );
      // Keep orbit camera safely above terrain
      const camLL = localXZToLatLng(desiredPos.x, desiredPos.z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const camGround = this.dem.sampleElevation(camLL.lat, camLL.lng) + 2.5;
      if (desiredPos.y < camGround) desiredPos.y = camGround;

      if (!this.camInitialized) {
        this.smoothCamPos.copy(desiredPos);
        this.smoothLookAt.copy(dronePos);
      } else {
        this.smoothCamPos.lerp(desiredPos, 1 - Math.exp(-6 * dt));
        this.smoothLookAt.lerp(dronePos, 1 - Math.exp(-9 * dt));
      }
      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(this.smoothCamPos);
      this.camera.lookAt(this.smoothLookAt);
      this.camInitialized = true;
      return;
    }

    // Default: Third-Person Chase Cam with silky spring damping behind & above drone
    const speedPull = Math.min(4.2, (state.speedKmh / 110) * 4.2);
    const chaseDist = 8.4 + speedPull;
    const chaseHeight = 3.2 - Math.sin(gimbalRad) * 1.6;
    const desiredPos = new THREE.Vector3(
      dronePos.x - fwd.x * chaseDist,
      dronePos.y + chaseHeight,
      dronePos.z - fwd.z * chaseDist
    );

    // Prevent chase camera from dipping below steep hillside behind drone
    const camLL = localXZToLatLng(desiredPos.x, desiredPos.z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const camGround = this.dem.sampleElevation(camLL.lat, camLL.lng) + 2.2;
    if (desiredPos.y < camGround) desiredPos.y = camGround;

    const lookAhead = 28;
    const desiredLook = new THREE.Vector3(
      dronePos.x + fwd.x * lookAhead,
      dronePos.y + Math.sin(gimbalRad) * lookAhead - 1.2,
      dronePos.z + fwd.z * lookAhead
    );

    if (!this.camInitialized) {
      this.smoothCamPos.copy(desiredPos);
      this.smoothLookAt.copy(desiredLook);
      this.camInitialized = true;
    } else {
      const posAlpha = 1 - Math.exp(-8.5 * dt);
      const lookAlpha = 1 - Math.exp(-11 * dt);
      this.smoothCamPos.lerp(desiredPos, posAlpha);
      this.smoothLookAt.lerp(desiredLook, lookAlpha);
    }

    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.smoothCamPos);
    this.camera.lookAt(this.smoothLookAt);
  }

  private projectPilotLabels(
    dronePos: THREE.Vector3,
    cameraMode: CameraMode,
    selfLabel: { pilotName: string; registrationNo: string; sessionId: string }
  ): ProjectedPilotLabel[] {
    const labels: ProjectedPilotLabel[] = [];
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 10 || h < 10) return labels;

    const projectWorldPoint = (wp: THREE.Vector3): { x: number; y: number } | null => {
      this.tempVec.copy(wp).project(this.camera);
      if (this.tempVec.z > 1 || this.tempVec.z < -1) return null;
      const sx = (this.tempVec.x * 0.5 + 0.5) * w;
      const sy = (-this.tempVec.y * 0.5 + 0.5) * h;
      if (sx < -80 || sx > w + 80 || sy < -60 || sy > h + 60) return null;
      return { x: sx, y: sy };
    };

    // Own pilot floating tag above own 3D drone in Chase / Orbit views
    if (cameraMode === "third-person" || cameraMode === "orbit") {
      const selfAnchor = new THREE.Vector3(dronePos.x, dronePos.y + 1.55, dronePos.z);
      const pt = projectWorldPoint(selfAnchor);
      if (pt) {
        labels.push({
          id: selfLabel.sessionId,
          pilotName: selfLabel.pilotName,
          registrationNo: selfLabel.registrationNo,
          presetId: this.playerRig.presetId,
          screenX: pt.x,
          screenY: pt.y,
          distanceM: 0,
          isSelf: true,
        });
      }
    }

    // Multiplayer remote pilot floating tags
    for (const track of this.remoteTracks.values()) {
      const dist = track.curPos.distanceTo(dronePos);
      const anchor = new THREE.Vector3(track.curPos.x, track.curPos.y + 2.4, track.curPos.z);
      const pt = projectWorldPoint(anchor);
      if (pt) {
        labels.push({
          id: track.id,
          pilotName: track.pilotName,
          registrationNo: track.registrationNo,
          presetId: track.presetId,
          screenX: pt.x,
          screenY: pt.y,
          distanceM: Math.round(dist),
          isSelf: false,
        });
      }
    }

    return labels;
  }

  public dispose(): void {
    this.disposed = true;
    this.envRenderTarget?.dispose();
    this.pmremGenerator.dispose();
    this.satTexture.dispose();
    this.heightTexture.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
