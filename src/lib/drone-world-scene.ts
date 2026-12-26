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

interface StaticLandmarkRef {
  lat: number;
  lng: number;
  x: number;
  z: number;
  yOffset: number;
  object: THREE.Object3D;
}

interface HouseSpec {
  lat: number;
  lng: number;
  x: number;
  z: number;
  rot: number;
  sx: number;
  sz: number;
}

interface TreeSpec {
  lat: number;
  lng: number;
  x: number;
  z: number;
  s: number;
  shade: number;
}

interface BoulderSpec {
  lat: number;
  lng: number;
  x: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
}

interface RoadSpec {
  waypoints: Array<[number, number]>;
  mesh: THREE.Mesh;
  sampleCoords: Array<{ lat: number; lng: number; x: number; z: number; sideX: number; sideZ: number }>;
}

interface LampSpec {
  lat: number;
  lng: number;
  x: number;
  z: number;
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
  lat: number;
  lng: number;
  x: number;
  z: number;
  baseY: number;
  phase: number;
  radius: number;
}

const TRAIL_SEGMENTS = 18;
const TERRAIN_SEGMENTS = 152;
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

function buildDroneRig(presetId: DronePresetId, withPointLight: boolean): DroneRig {
  const root = new THREE.Group();
  const rotors: THREE.Object3D[] = [];
  const isAerial = presetId === "aerial";
  const isFpv = presetId === "fpv";
  const isCine = presetId === "cinewhoop";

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

  const bodyGeo = isFpv
    ? new THREE.BoxGeometry(0.56, 0.14, 1.06)
    : isCine
    ? new THREE.BoxGeometry(0.64, 0.21, 0.82)
    : new THREE.BoxGeometry(0.68, 0.26, 1.24);
  root.add(new THREE.Mesh(bodyGeo, bodyMat));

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

  const gimbalNode = new THREE.Group();
  gimbalNode.position.set(0, -0.14, -0.48);
  const gimbalHousing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), carbonMat);
  const gimbalLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 14), accentMat);
  gimbalLens.rotation.x = Math.PI / 2;
  gimbalLens.position.set(0, 0, -0.09);
  gimbalNode.add(gimbalHousing, gimbalLens);
  root.add(gimbalNode);

  const strobeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), strobeWhiteMat);
  strobeWhite.position.set(0, 0.05, isCine ? 0.46 : 0.66);
  root.add(strobeWhite);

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

  const armSpanX = isCine ? 0.64 : isFpv ? 0.88 : 0.98;
  const armSpanZ = isCine ? 0.6 : isFpv ? 0.8 : 0.9;
  const propRadius = isCine ? 0.36 : isFpv ? 0.49 : 0.57;

  const motorSpecs: Array<[number, number, boolean]> = [
    [-armSpanX, -armSpanZ, true],
    [armSpanX, -armSpanZ, false],
    [-armSpanX, armSpanZ, true],
    [armSpanX, armSpanZ, false],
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
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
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
      uniforms: { uOpacity: { value: 0 } },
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

    const tipSignX = mx >= 0 ? 1 : -1;
    const tipLocal = new THREE.Vector3(mx + tipSignX * propRadius * 0.72, 0.16, mz);
    const history: THREE.Vector3[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS; i++) history.push(new THREE.Vector3());
    trails.push({ mesh: trailMesh, positions, history, tipLocal });
  });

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
 * Minangkabau Rumah Gadang with deep stone/timber foundation extending -4.2m underground
 * so it sits solidly embedded on sloping highland contours with ZERO floating corners.
 */
function buildRumahGadang(nightWindowMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4c4640, roughness: 0.9 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.75 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4, metalness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.55, metalness: 0.35 });

  // Deep hillside foundation plinth (reaches from -4.2m underground to +1.8m above grade)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(17.8, 6.0, 6.6), stoneMat);
  plinth.position.y = -1.2;
  g.add(plinth);

  const hall = new THREE.Mesh(new THREE.BoxGeometry(18.5, 3.8, 7.0), timberMat);
  hall.position.y = 3.7;
  g.add(hall);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.55, 7.25), goldTrimMat);
  fascia.position.y = 5.4;
  g.add(fascia);

  for (let i = -3; i <= 3; i++) {
    const winF = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), nightWindowMat);
    winF.position.set(i * 2.3, 3.8, 3.55);
    g.add(winF);
    const winB = winF.clone();
    winB.position.z = -3.55;
    winB.rotation.y = Math.PI;
    g.add(winB);
  }

  const mainRidge = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.6, 8.2), roofMat);
  mainRidge.position.y = 6.8;
  g.add(mainRidge);

  const spirePositions = [-9.6, -4.6, 4.6, 9.6];
  spirePositions.forEach((sx, idx) => {
    const tall = idx === 0 || idx === 3 ? 6.8 : 5.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.35, tall, 4), roofMat);
    spire.position.set(sx, 7.8 + tall * 0.22, 0);
    spire.rotation.y = Math.PI / 4;
    spire.rotation.z = sx < 0 ? 0.24 : -0.24;
    g.add(spire);
  });

  const porch = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.6, 4), roofMat);
  porch.position.set(0, 8.1, 4.3);
  porch.rotation.y = Math.PI / 4;
  g.add(porch);

  return g;
}

/**
 * Iconic Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi with tall anchored pylon piers
 * reaching deep into both valley walls while preserving generous fly-under airspace!
 */
function buildJembatanGantung(nightLightMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const steelRedMat = new THREE.MeshStandardMaterial({ color: 0x881b1b, roughness: 0.45, metalness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.65 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x44362b, roughness: 0.85 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.4, metalness: 0.7 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x6b665f, roughness: 0.9 });

  const spanLength = 152;
  const deckWidth = 4.6;
  const towerHeight = 26;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(spanLength, 0.8, deckWidth), deckMat);
  g.add(deck);

  [-deckWidth / 2, deckWidth / 2].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(spanLength, 1.35, 0.16), steelRedMat);
    rail.position.set(0, 0.9, rz);
    g.add(rail);
  });

  // Twin Pylon Towers + Deep Concrete Abutments anchored -35m into canyon banks
  [-54, 54].forEach((tx) => {
    const abutment = new THREE.Mesh(new THREE.BoxGeometry(10, 38, deckWidth + 4), concreteMat);
    abutment.position.set(tx + (tx < 0 ? -12 : 12), -19.2, 0);
    g.add(abutment);

    [-deckWidth / 2 - 0.5, deckWidth / 2 + 0.5].forEach((tz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.5, towerHeight + 34, 1.5), steelRedMat);
      col.position.set(tx, towerHeight / 2 - 17, tz);
      g.add(col);
    });
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, deckWidth + 2.6), goldMat);
    topBeam.position.set(tx, towerHeight - 1, 0);
    g.add(topBeam);

    const crownL = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 4), goldMat);
    crownL.position.set(tx, towerHeight + 1.6, -deckWidth / 2 - 0.4);
    crownL.rotation.x = -0.25;
    const crownR = crownL.clone();
    crownR.position.z = deckWidth / 2 + 0.4;
    crownR.rotation.x = 0.25;
    g.add(crownL, crownR);
  });

  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const x0 = -54 + (i / steps) * 108;
    const x1 = -54 + ((i + 1) / steps) * 108;
    const y0 = 2.8 + Math.pow(x0 / 54, 2) * (towerHeight - 4.2);
    const y1 = 2.8 + Math.pow(x1 / 54, 2) * (towerHeight - 4.2);

    const segLen = Math.hypot(x1 - x0, y1 - y0);
    const segAngle = Math.atan2(y1 - y0, x1 - x0);

    [-deckWidth / 2 - 0.35, deckWidth / 2 + 0.35].forEach((cz) => {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, segLen, 6), cableMat);
      cable.position.set((x0 + x1) / 2, (y0 + y1) / 2, cz);
      cable.rotation.z = segAngle - Math.PI / 2;
      g.add(cable);

      if (i > 0) {
        const susp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, y0, 4), cableMat);
        susp.position.set(x0, y0 / 2, cz);
        g.add(susp);
      }
    });

    if (i % 2 === 0 && i > 0) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), nightLightMat);
      lamp.position.set(x0, 2.1, 0);
      g.add(lamp);
    }
  }

  return g;
}

/** Traditional tiered Minangkabau Surau / Mosque with deep grounded foundation */
function buildSurauMinang(nightWindowMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.45, metalness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.7 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(11.4, 4.4, 11.4), stoneMat);
  foundation.position.y = -2.0;
  g.add(foundation);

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

/**
 * Full 1:1 Scale Microsoft Flight Simulator-Grade Three.js Open-World Engine
 * Every 3D building, Rumah Gadang, tree, road, lamp post, boulder, villager, livestock & beacon
 * dynamically re-snaps onto live Terrarium DEM elevation whenever tiles stream in — ZERO floating!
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
  private lastObjectSnapRevision = -1;
  private lastObjectSnapMs = 0;

  // Lighting & God Rays
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private godRayGroup: THREE.Group;
  private godRayMat: THREE.ShaderMaterial;
  private godRaySpecs: Array<{ lat: number; lng: number; x: number; z: number; pivot: THREE.Group }> = [];

  // Player drone rig + ground shadow
  private playerRig: DroneRig;
  private shadowDecal: THREE.Mesh;
  private shadowDecalMat: THREE.MeshBasicMaterial;

  // Living 3-Tier LOD Nagari Ecosystem + Re-Snap Spec Arrays
  private worldPropsGroup = new THREE.Group();
  private nightWindowMat: THREE.MeshBasicMaterial;
  private streetLampBulbMat: THREE.MeshBasicMaterial;
  private vehicleHeadlightMat: THREE.MeshBasicMaterial;

  private staticLandmarks: StaticLandmarkRef[] = [];
  private bridgeRef: { lat: number; lng: number; x: number; z: number; group: THREE.Group } | null = null;

  private houseSpecs: HouseSpec[] = [];
  private houseBodiesInst: THREE.InstancedMesh | null = null;
  private houseRoofsInst: THREE.InstancedMesh | null = null;
  private houseWindowsInst: THREE.InstancedMesh | null = null;

  private treeSpecs: TreeSpec[] = [];
  private treeTrunksInst: THREE.InstancedMesh | null = null;
  private treeCanopyLowInst: THREE.InstancedMesh | null = null;
  private treeCanopyTopInst: THREE.InstancedMesh | null = null;

  private boulderSpecs: BoulderSpec[] = [];
  private bouldersInst: THREE.InstancedMesh | null = null;

  private roadSpecs: RoadSpec[] = [];
  private roadSplines: THREE.CatmullRomCurve3[] = [];
  private lampSpecs: LampSpec[] = [];
  private polesInst: THREE.InstancedMesh | null = null;
  private bulbsInst: THREE.InstancedMesh | null = null;

  private vehicleInstanced: THREE.InstancedMesh | null = null;
  private vehicleLightsInstanced: THREE.InstancedMesh | null = null;
  private birdInstanced: THREE.InstancedMesh | null = null;
  private villagerInstanced: THREE.InstancedMesh | null = null;
  private livestockInstanced: THREE.InstancedMesh | null = null;

  private beaconGroup = new THREE.Group();
  private mappedPointsCache: DroneMapPointItem[] = [];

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
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      62,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.4,
      95000
    );

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.envScene = new THREE.Scene();
    this.skyMat = createSkyDomeMaterial();
    this.envSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), this.skyMat);
    this.envScene.add(this.envSkyMesh);

    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(52000, 36, 22), this.skyMat);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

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

    this.terrainMat = createMsfsTerrainMaterial(this.satTexture, this.heightTexture);
    const terrainGeo = new THREE.PlaneGeometry(2, 2, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
    terrainGeo.rotateX(-Math.PI / 2);
    this.terrainMesh = new THREE.Mesh(terrainGeo, this.terrainMat);
    this.terrainMesh.frustumCulled = false;
    this.scene.add(this.terrainMesh);

    this.hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x2a4b2c, 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5dc, 2.05);
    this.sunLight.position.set(1200, 1800, -400);
    this.scene.add(this.sunLight);

    this.godRayMat = createGodRaysMaterial();
    this.godRayGroup = new THREE.Group();
    this.buildGodRayShafts();
    this.scene.add(this.godRayGroup);

    this.nightWindowMat = new THREE.MeshBasicMaterial({ color: 0x302a24 });
    this.streetLampBulbMat = new THREE.MeshBasicMaterial({ color: 0x4b4237 });
    this.vehicleHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });

    this.scene.add(this.worldPropsGroup);
    this.scene.add(this.beaconGroup);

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
    this.reprojectWorldObjectsToTerrain();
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
    this.mappedPointsCache = points;
    this.rebuildBeacons();
  }

  private rebuildBeacons(): void {
    while (this.beaconGroup.children.length > 0) {
      this.beaconGroup.remove(this.beaconGroup.children[0]);
    }
    const catColors: Record<string, number> = {
      RAWAN_BENCANA: 0xef4444,
      AGROWISATA: 0x10b981,
      MITRA_UMKM: 0xf59e0b,
      ZONA_AGRO: 0x22c55e,
    };

    this.mappedPointsCache.forEach((pt) => {
      const xz = latLngToLocalXZ(pt.lat, pt.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const y = this.dem.sampleElevation(pt.lat, pt.lng);
      const col = catColors[pt.category] ?? 0xf59e0b;

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.9, 64, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      beam.position.set(xz.x, y + 32, xz.z);
      this.beaconGroup.add(beam);

      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(3.0, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      diamond.position.set(xz.x, y + 66, xz.z);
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

  /** Computes local terrain slope (rise / run) around (x, z) to keep buildings off vertical cliffs */
  private sampleLocalSlope(x: number, z: number): number {
    const ll1 = localXZToLatLng(x + 14, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const ll2 = localXZToLatLng(x - 14, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const ll3 = localXZToLatLng(x, z + 14, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const ll4 = localXZToLatLng(x, z - 14, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const dx = (this.dem.sampleElevation(ll1.lat, ll1.lng) - this.dem.sampleElevation(ll2.lat, ll2.lng)) / 28;
    const dz = (this.dem.sampleElevation(ll3.lat, ll3.lng) - this.dem.sampleElevation(ll4.lat, ll4.lng)) / 28;
    return Math.hypot(dx, dz);
  }

  private buildGodRayShafts(): void {
    const shaftSpots: Array<{ lat: number; lng: number; scaleW: number; scaleH: number }> = [
      { lat: -0.3097, lng: 100.3638, scaleW: 110, scaleH: 520 },
      { lat: -0.3075, lng: 100.3675, scaleW: 150, scaleH: 580 },
      { lat: -0.3145, lng: 100.3652, scaleW: 130, scaleH: 540 },
      { lat: -0.3195, lng: 100.3545, scaleW: 140, scaleH: 520 },
      { lat: -0.362, lng: 100.336, scaleW: 320, scaleH: 980 },
      { lat: -0.392, lng: 100.348, scaleW: 380, scaleH: 1100 },
      { lat: -0.316, lng: 100.228, scaleW: 260, scaleH: 780 },
      { lat: -0.326, lng: 100.219, scaleW: 280, scaleH: 820 },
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
      this.godRaySpecs.push({ lat: s.lat, lng: s.lng, x: xz.x, z: xz.z, pivot });
    });
  }

  private rebuildTerrainAround(cx: number, cz: number): void {
    this.terrainCenterX = cx;
    this.terrainCenterZ = cz;
    this.lastDemRevision = this.dem.revision;

    const geo = this.terrainMesh.geometry as THREE.PlaneGeometry;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const cols = TERRAIN_SEGMENTS + 1;

    for (let j = 0; j < cols; j++) {
      const v = (j / TERRAIN_SEGMENTS) * 2 - 1;
      const dz = Math.sign(v) * (Math.abs(v) * 340 + Math.pow(Math.abs(v), 2.85) * 44000);
      for (let i = 0; i < cols; i++) {
        const u = (i / TERRAIN_SEGMENTS) * 2 - 1;
        const dx = Math.sign(u) * (Math.abs(u) * 340 + Math.pow(Math.abs(u), 2.85) * 44000);

        const wx = cx + dx;
        const wz = cz + dz;
        const { lat, lng } = localXZToLatLng(wx, wz, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const wy = this.dem.sampleElevation(lat, lng);

        pos.setXYZ(j * cols + i, wx, wy, wz);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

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
   * Builds all 3-Tier LOD Living Nagari Ecosystem meshes & stores geodetic blueprints
   * so `reprojectWorldObjectsToTerrain()` can keep EVERY object 100% locked to live DEM!
   */
  private buildLivingNagariEcosystem(): void {
    if (this.landmarksBuilt) return;
    this.landmarksBuilt = true;
    const rng = seededRand(202708);

    // 1. Hero Landmark: Jembatan Gantung Guguak Tabek Sarojo – Bukittinggi
    const bridgeLat = -0.3097;
    const bridgeLng = 100.3638;
    const bridgeXZ = latLngToLocalXZ(bridgeLat, bridgeLng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const bridge = buildJembatanGantung(this.streetLampBulbMat);
    bridge.rotation.y = 0.62;
    this.worldPropsGroup.add(bridge);
    this.bridgeRef = { lat: bridgeLat, lng: bridgeLng, x: bridgeXZ.x, z: bridgeXZ.z, group: bridge };

    // 2. Hero Landmarks: Authentic Rumah Gadang Gonjong
    const rumahGadangCoords: Array<[number, number, number]> = [
      [-0.3134, 100.3592, 0.25],
      [-0.3142, 100.3604, -0.4],
      [-0.3125, 100.3612, 0.9],
      [-0.3168, 100.3578, 0.1],
      [-0.3152, 100.3562, -0.7],
      [-0.3112, 100.3568, 0.45],
      [-0.3186, 100.3504, 0.3],
      [-0.3318, 100.2902, -0.2],
    ];
    rumahGadangCoords.forEach(([lat, lng, rot]) => {
      const xz = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const rg = buildRumahGadang(this.nightWindowMat);
      rg.rotation.y = rot;
      this.worldPropsGroup.add(rg);
      this.staticLandmarks.push({ lat, lng, x: xz.x, z: xz.z, yOffset: -0.2, object: rg });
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
      const surau = buildSurauMinang(this.nightWindowMat);
      this.worldPropsGroup.add(surau);
      this.staticLandmarks.push({ lat, lng, x: xz.x, z: xz.z, yOffset: -0.2, object: surau });
    });

    // 4. Tier 2 InstancedMesh: Rumah Warga (deep grounded foundations -3.5m into hillsides!)
    const settlementClusters: Array<{ lat: number; lng: number; radiusM: number; count: number }> = [
      { lat: -0.3138, lng: 100.3595, radiusM: 520, count: 135 },
      { lat: -0.3158, lng: 100.358, radiusM: 420, count: 95 },
      { lat: -0.311, lng: 100.356, radiusM: 480, count: 80 },
      { lat: -0.319, lng: 100.3502, radiusM: 520, count: 70 },
      { lat: -0.3315, lng: 100.2895, radiusM: 480, count: 30 },
      { lat: -0.3498, lng: 100.3396, radiusM: 520, count: 30 },
    ];
    settlementClusters.forEach((c) => {
      const cXZ = latLngToLocalXZ(c.lat, c.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      for (let i = 0; i < c.count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * c.radiusM;
        const x = cXZ.x + Math.cos(ang) * rad;
        const z = cXZ.z + Math.sin(ang) * rad;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        this.houseSpecs.push({
          lat: ll.lat,
          lng: ll.lng,
          x,
          z,
          rot: rng() * Math.PI * 2,
          sx: 6.5 + rng() * 4.2,
          sz: 6.0 + rng() * 3.6,
        });
      }
    });

    // Wall + deep foundation (-3.5m underground to +3.6m wall top) -> NEVER floats on slopes!
    const houseBodyGeo = new THREE.BoxGeometry(1, 7.1, 1);
    houseBodyGeo.translate(0, 0.05, 0);
    const houseBodyMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.78 });
    const houseRoofGeo = new THREE.ConeGeometry(0.84, 2.3, 4);
    houseRoofGeo.rotateY(Math.PI / 4);
    houseRoofGeo.translate(0, 4.65, 0);
    const houseRoofMat = new THREE.MeshStandardMaterial({ color: 0x6b2d22, roughness: 0.65 });
    const houseWinGeo = new THREE.BoxGeometry(1.04, 1.0, 0.55);
    houseWinGeo.translate(0, 2.0, 0);

    this.houseBodiesInst = new THREE.InstancedMesh(houseBodyGeo, houseBodyMat, this.houseSpecs.length);
    this.houseRoofsInst = new THREE.InstancedMesh(houseRoofGeo, houseRoofMat, this.houseSpecs.length);
    this.houseWindowsInst = new THREE.InstancedMesh(houseWinGeo, this.nightWindowMat, this.houseSpecs.length);
    this.houseBodiesInst.frustumCulled = false;
    this.houseRoofsInst.frustumCulled = false;
    this.houseWindowsInst.frustumCulled = false;
    this.worldPropsGroup.add(this.houseBodiesInst, this.houseRoofsInst, this.houseWindowsInst);

    // 5. Tier 2 InstancedMesh: Natural Multi-Layered Tropical Trees & Coffee Canopy (~1,650 trees!)
    const treeZones: Array<{ lat: number; lng: number; radiusM: number; count: number }> = [
      { lat: -0.3138, lng: 100.3595, radiusM: 2200, count: 600 },
      { lat: -0.3189, lng: 100.3502, radiusM: 1800, count: 250 },
      { lat: -0.3498, lng: 100.3396, radiusM: 2600, count: 270 },
      { lat: -0.378, lng: 100.334, radiusM: 3200, count: 300 },
      { lat: -0.3147, lng: 100.2285, radiusM: 2200, count: 230 },
    ];
    treeZones.forEach((tz) => {
      const cXZ = latLngToLocalXZ(tz.lat, tz.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      for (let i = 0; i < tz.count; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = 50 + Math.sqrt(rng()) * tz.radiusM;
        const x = cXZ.x + Math.cos(ang) * rad;
        const z = cXZ.z + Math.sin(ang) * rad;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        this.treeSpecs.push({
          lat: ll.lat,
          lng: ll.lng,
          x,
          z,
          s: 0.72 + rng() * 1.15,
          shade: rng(),
        });
      }
    });

    // Grounded trunk (-2.8m underground up to +5.8m) + layered organic emerald foliage crowns!
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.62, 8.6, 5);
    trunkGeo.translate(0, 1.5, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3a29, roughness: 0.92 });

    const canopyLowGeo = new THREE.ConeGeometry(4.4, 5.6, 7);
    canopyLowGeo.translate(0, 6.2, 0);
    const canopyLowMat = new THREE.MeshStandardMaterial({ color: 0x265c2e, roughness: 0.85 });

    const canopyTopGeo = new THREE.ConeGeometry(3.1, 4.8, 7);
    canopyTopGeo.translate(0, 9.2, 0);
    const canopyTopMat = new THREE.MeshStandardMaterial({ color: 0x357537, roughness: 0.82 });

    this.treeTrunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, this.treeSpecs.length);
    this.treeCanopyLowInst = new THREE.InstancedMesh(canopyLowGeo, canopyLowMat, this.treeSpecs.length);
    this.treeCanopyTopInst = new THREE.InstancedMesh(canopyTopGeo, canopyTopMat, this.treeSpecs.length);
    this.treeTrunksInst.frustumCulled = false;
    this.treeCanopyLowInst.frustumCulled = false;
    this.treeCanopyTopInst.frustumCulled = false;

    const tmpColor = new THREE.Color();
    this.treeSpecs.forEach((td, i) => {
      tmpColor.setRGB(0.14 + td.shade * 0.12, 0.34 + td.shade * 0.18, 0.13 + td.shade * 0.08);
      this.treeCanopyLowInst?.setColorAt(i, tmpColor);
      tmpColor.setRGB(0.18 + td.shade * 0.14, 0.43 + td.shade * 0.18, 0.15 + td.shade * 0.08);
      this.treeCanopyTopInst?.setColorAt(i, tmpColor);
    });
    if (this.treeCanopyLowInst.instanceColor) this.treeCanopyLowInst.instanceColor.needsUpdate = true;
    if (this.treeCanopyTopInst.instanceColor) this.treeCanopyTopInst.instanceColor.needsUpdate = true;
    this.worldPropsGroup.add(this.treeTrunksInst, this.treeCanopyLowInst, this.treeCanopyTopInst);

    // 6. Tier 2 InstancedMesh: Bebatuan Sungai along Batang Sianok river gorge
    for (let i = 0; i < 160; i++) {
      const along = (rng() - 0.5) * 3200;
      const across = (rng() - 0.5) * 85;
      const rx = bridgeXZ.x + along * 0.58 + across * 0.81;
      const rz = bridgeXZ.z + along * 0.81 - across * 0.58;
      const ll = localXZToLatLng(rx, rz, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      this.boulderSpecs.push({
        lat: ll.lat,
        lng: ll.lng,
        x: rx,
        z: rz,
        rx: rng() * 3,
        ry: rng() * 3,
        rz: rng() * 3,
        sx: 0.8 + rng() * 1.6,
        sy: 0.5 + rng() * 0.9,
        sz: 0.8 + rng() * 1.5,
      });
    }
    const boulderGeo = new THREE.DodecahedronGeometry(2.0, 0);
    const boulderMat = new THREE.MeshStandardMaterial({ color: 0x625d57, roughness: 0.92 });
    this.bouldersInst = new THREE.InstancedMesh(boulderGeo, boulderMat, this.boulderSpecs.length);
    this.bouldersInst.frustumCulled = false;
    this.worldPropsGroup.add(this.bouldersInst);

    // 7. Winding Paved Roads (Nagari Main Road + Kelok 44 Hairpins), Street Lamps & Moving Vehicles
    const roadPathsGeo: Array<Array<[number, number]>> = [
      [
        [-0.3085, 100.3545],
        [-0.3112, 100.3568],
        [-0.3136, 100.3592],
        [-0.3156, 100.3584],
        [-0.3175, 100.3554],
        [-0.3189, 100.3502],
        [-0.3228, 100.3465],
      ],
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

    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x2c2d30,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    roadPathsGeo.forEach((waypoints, roadIdx) => {
      const pts2D = waypoints.map(([lat, lng]) => {
        const xz = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        return new THREE.Vector3(xz.x, 0, xz.z);
      });
      const flatSpline = new THREE.CatmullRomCurve3(pts2D);
      const samples = 96;
      const sampleCoords: RoadSpec["sampleCoords"] = [];
      const roadPositions = new Float32Array((samples + 1) * 2 * 3);
      const roadIndices: number[] = [];
      const halfW = 3.8;

      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const p = flatSpline.getPoint(t);
        const tan = flatSpline.getTangent(t).normalize();
        const sideX = -tan.z;
        const sideZ = tan.x;
        const ll = localXZToLatLng(p.x, p.z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        sampleCoords.push({ lat: ll.lat, lng: ll.lng, x: p.x, z: p.z, sideX, sideZ });

        if (i < samples) {
          const a = i * 2;
          roadIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        if (i % 3 === 0) {
          const lx = p.x + sideX * (halfW + 1.4);
          const lz = p.z + sideZ * (halfW + 1.4);
          const lampLL = localXZToLatLng(lx, lz, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
          this.lampSpecs.push({ lat: lampLL.lat, lng: lampLL.lng, x: lx, z: lz });
        }
      }

      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.BufferAttribute(roadPositions, 3));
      rGeo.setIndex(roadIndices);
      const roadMesh = new THREE.Mesh(rGeo, roadMat);
      roadMesh.frustumCulled = false;
      this.worldPropsGroup.add(roadMesh);
      this.roadSpecs.push({ waypoints, mesh: roadMesh, sampleCoords });
      this.roadSplines.push(flatSpline);

      for (let v = 0; v < 20; v++) {
        this.vehicles.push({
          roadIdx,
          progress: rng(),
          speed: 0.014 + rng() * 0.016,
          dir: v % 2 === 0 ? 1 : -1,
        });
      }
    });

    // Street Lamps (grounded -2.6m into roadside!)
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.18, 8.8, 5);
    poleGeo.translate(0, 1.8, 0);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.5 });
    this.polesInst = new THREE.InstancedMesh(poleGeo, poleMat, this.lampSpecs.length);
    this.bulbsInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.42, 6, 6),
      this.streetLampBulbMat,
      this.lampSpecs.length
    );
    this.polesInst.frustumCulled = false;
    this.bulbsInst.frustumCulled = false;
    this.worldPropsGroup.add(this.polesInst, this.bulbsInst);

    // Animated Vehicles + Night Headlights
    const carGeo = new THREE.BoxGeometry(2.1, 1.5, 4.2);
    carGeo.translate(0, 0.85, 0);
    const carMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.4, metalness: 0.4 });
    this.vehicleInstanced = new THREE.InstancedMesh(carGeo, carMat, this.vehicles.length);
    this.vehicleLightsInstanced = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.6, 0.45, 0.4),
      this.vehicleHeadlightMat,
      this.vehicles.length
    );
    this.vehicleInstanced.frustumCulled = false;
    this.vehicleLightsInstanced.frustumCulled = false;
    const carPalette = [0xf8fafc, 0x1e293b, 0x991b1b, 0xb45309, 0x065f46, 0x334155];
    this.vehicles.forEach((_, i) => {
      this.vehicleInstanced?.setColorAt(i, new THREE.Color(carPalette[i % carPalette.length]));
    });
    if (this.vehicleInstanced.instanceColor) this.vehicleInstanced.instanceColor.needsUpdate = true;
    this.worldPropsGroup.add(this.vehicleInstanced, this.vehicleLightsInstanced);

    // 8. Tier 3 Close-Up Living Nagari: Farmers & Villagers
    const villagerCenters: Array<[number, number, number]> = [
      [-0.3156, 100.3584, 24],
      [-0.3134, 100.3596, 14],
      [-0.3118, 100.3574, 14],
    ];
    villagerCenters.forEach(([lat, lng, count]) => {
      const cXZ = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      for (let i = 0; i < count; i++) {
        const x = cXZ.x + (rng() - 0.5) * 180;
        const z = cXZ.z + (rng() - 0.5) * 180;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        this.villagers.push({
          lat: ll.lat,
          lng: ll.lng,
          x,
          z,
          baseY: this.dem.sampleElevation(ll.lat, ll.lng),
          phase: rng() * Math.PI * 2,
          radius: 3 + rng() * 7,
        });
      }
    });
    const personGeo = new THREE.CapsuleGeometry(0.42, 1.15, 4, 6);
    personGeo.translate(0, 1.0, 0);
    const personMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 });
    this.villagerInstanced = new THREE.InstancedMesh(personGeo, personMat, this.villagers.length);
    this.villagerInstanced.frustumCulled = false;
    const clothColors = [0xb45309, 0x064e3b, 0x991b1b, 0xe7e5e4, 0x1d4ed8];
    this.villagers.forEach((_, i) => {
      this.villagerInstanced?.setColorAt(i, new THREE.Color(clothColors[i % clothColors.length]));
    });
    if (this.villagerInstanced.instanceColor) this.villagerInstanced.instanceColor.needsUpdate = true;
    this.worldPropsGroup.add(this.villagerInstanced);

    // 9. Tier 3 Close-Up Livestock: Kerbau & Sapi
    const buffaloCenter = latLngToLocalXZ(-0.3128, 100.3578, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    for (let i = 0; i < 28; i++) {
      const x = buffaloCenter.x + (rng() - 0.5) * 420;
      const z = buffaloCenter.z + (rng() - 0.5) * 420;
      const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      this.livestock.push({
        lat: ll.lat,
        lng: ll.lng,
        x,
        z,
        baseY: this.dem.sampleElevation(ll.lat, ll.lng),
        phase: rng() * Math.PI * 2,
        radius: 5 + rng() * 10,
      });
    }
    const cowGeo = new THREE.BoxGeometry(1.15, 1.25, 2.35);
    cowGeo.translate(0, 0.65, 0);
    const cowMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.88 });
    this.livestockInstanced = new THREE.InstancedMesh(cowGeo, cowMat, this.livestock.length);
    this.livestockInstanced.frustumCulled = false;
    this.worldPropsGroup.add(this.livestockInstanced);

    // 10. Tier 3 Living Sky: Kawanan Burung Terbang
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
    birdGeo.scale(2.2, 0.28, 1.0);
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
    this.birdInstanced = new THREE.InstancedMesh(birdGeo, birdMat, this.birds.length);
    this.birdInstanced.frustumCulled = false;
    this.worldPropsGroup.add(this.birdInstanced);
  }

  /**
   * CRITICAL GROUNDING PASS:
   * Re-snaps EVERY SINGLE 3D building, Rumah Gadang, Surau, Jembatan Gantung, house, tree,
   * road ribbon, streetlamp, boulder, god ray, villager, buffalo & beacon directly onto the
   * live Terrarium DEM surface whenever DEM tiles arrive! ZERO floating items!
   */
  private reprojectWorldObjectsToTerrain(): void {
    this.lastObjectSnapRevision = this.dem.revision;
    this.lastObjectSnapMs = performance.now();

    // 1. Jembatan Gantung anchored to canyon walls with clear fly-under gorge clearance
    if (this.bridgeRef) {
      const { lat, lng, x, z, group } = this.bridgeRef;
      const centerY = this.dem.sampleElevation(lat, lng);
      const cosR = Math.cos(0.62);
      const sinR = Math.sin(0.62);
      const bankA = localXZToLatLng(x - 62 * cosR, z + 62 * sinR, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const bankB = localXZToLatLng(x + 62 * cosR, z - 62 * sinR, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
      const bankAvg = (this.dem.sampleElevation(bankA.lat, bankA.lng) + this.dem.sampleElevation(bankB.lat, bankB.lng)) * 0.5;
      const deckY = Math.max(centerY + 18, bankAvg + 1.5);
      group.position.set(x, deckY, z);
    }

    // 2. Hero Rumah Gadang & Surau Minang
    this.staticLandmarks.forEach((lm) => {
      const y = this.dem.sampleElevation(lm.lat, lm.lng);
      lm.object.position.set(lm.x, y + lm.yOffset, lm.z);
    });

    // 3. God Ray shaft anchors
    this.godRaySpecs.forEach((gr) => {
      const y = this.dem.sampleElevation(gr.lat, gr.lng);
      gr.pivot.position.set(gr.x, y - 24, gr.z);
    });

    // 4. InstancedMesh Rumah Warga (hide houses on steep canyon walls or underwater)
    if (this.houseBodiesInst && this.houseRoofsInst && this.houseWindowsInst) {
      this.houseSpecs.forEach((hp, i) => {
        const y = this.dem.sampleElevation(hp.lat, hp.lng);
        const slope = this.sampleLocalSlope(hp.x, hp.z);
        if (y < 840 || slope > 0.36) {
          this.tempObj.position.set(hp.x, -5000, hp.z);
          this.tempObj.scale.setScalar(0.001);
        } else {
          this.tempObj.position.set(hp.x, y - 0.15, hp.z);
          this.tempObj.rotation.set(0, hp.rot, 0);
          this.tempObj.scale.set(hp.sx, 1, hp.sz);
        }
        this.tempObj.updateMatrix();
        this.houseBodiesInst!.setMatrixAt(i, this.tempObj.matrix);
        this.houseRoofsInst!.setMatrixAt(i, this.tempObj.matrix);
        this.houseWindowsInst!.setMatrixAt(i, this.tempObj.matrix);
      });
      this.houseBodiesInst.instanceMatrix.needsUpdate = true;
      this.houseRoofsInst.instanceMatrix.needsUpdate = true;
      this.houseWindowsInst.instanceMatrix.needsUpdate = true;
    }

    // 5. InstancedMesh Layered Tropical Trees (skip underwater Danau Maninjau & bare summit crater)
    if (this.treeTrunksInst && this.treeCanopyLowInst && this.treeCanopyTopInst) {
      this.treeSpecs.forEach((td, i) => {
        const y = this.dem.sampleElevation(td.lat, td.lng);
        const slope = this.sampleLocalSlope(td.x, td.z);
        if (y < 474 || y > 2580 || slope > 0.72) {
          this.tempObj.position.set(td.x, -5000, td.z);
          this.tempObj.scale.setScalar(0.001);
        } else {
          this.tempObj.position.set(td.x, y - 0.35, td.z);
          this.tempObj.rotation.set(0, td.shade * Math.PI * 2, 0);
          this.tempObj.scale.setScalar(td.s);
        }
        this.tempObj.updateMatrix();
        this.treeTrunksInst!.setMatrixAt(i, this.tempObj.matrix);
        this.treeCanopyLowInst!.setMatrixAt(i, this.tempObj.matrix);
        this.treeCanopyTopInst!.setMatrixAt(i, this.tempObj.matrix);
      });
      this.treeTrunksInst.instanceMatrix.needsUpdate = true;
      this.treeCanopyLowInst.instanceMatrix.needsUpdate = true;
      this.treeCanopyTopInst.instanceMatrix.needsUpdate = true;
    }

    // 6. InstancedMesh River Boulders
    if (this.bouldersInst) {
      this.boulderSpecs.forEach((b, i) => {
        const y = this.dem.sampleElevation(b.lat, b.lng);
        this.tempObj.position.set(b.x, y + 0.15, b.z);
        this.tempObj.rotation.set(b.rx, b.ry, b.rz);
        this.tempObj.scale.set(b.sx, b.sy, b.sz);
        this.tempObj.updateMatrix();
        this.bouldersInst!.setMatrixAt(i, this.tempObj.matrix);
      });
      this.bouldersInst.instanceMatrix.needsUpdate = true;
    }

    // 7. Paved Roads Ribbons & 3D Vehicle Splines hugging exact live DEM!
    const halfW = 3.8;
    this.roadSpecs.forEach((rs, idx) => {
      const posAttr = rs.mesh.geometry.attributes.position as THREE.BufferAttribute;
      rs.sampleCoords.forEach((sc, i) => {
        const leftLL = localXZToLatLng(sc.x - sc.sideX * halfW, sc.z - sc.sideZ * halfW, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const rightLL = localXZToLatLng(sc.x + sc.sideX * halfW, sc.z + sc.sideZ * halfW, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const yL = this.dem.sampleElevation(leftLL.lat, leftLL.lng) + 0.45;
        const yR = this.dem.sampleElevation(rightLL.lat, rightLL.lng) + 0.45;
        posAttr.setXYZ(i * 2, sc.x - sc.sideX * halfW, yL, sc.z - sc.sideZ * halfW);
        posAttr.setXYZ(i * 2 + 1, sc.x + sc.sideX * halfW, yR, sc.z + sc.sideZ * halfW);
      });
      posAttr.needsUpdate = true;
      rs.mesh.geometry.computeVertexNormals();

      // Update spline height references too
      const pts3D = rs.waypoints.map(([lat, lng]) => {
        const xz = latLngToLocalXZ(lat, lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        return new THREE.Vector3(xz.x, this.dem.sampleElevation(lat, lng) + 0.45, xz.z);
      });
      this.roadSplines[idx] = new THREE.CatmullRomCurve3(pts3D);
    });

    // 8. Roadside Street Lamps (poles & glowing night bulbs)
    if (this.polesInst && this.bulbsInst) {
      this.lampSpecs.forEach((lp, i) => {
        const y = this.dem.sampleElevation(lp.lat, lp.lng);
        this.tempObj.position.set(lp.x, y, lp.z);
        this.tempObj.rotation.set(0, 0, 0);
        this.tempObj.scale.setScalar(1);
        this.tempObj.updateMatrix();
        this.polesInst!.setMatrixAt(i, this.tempObj.matrix);
        this.tempObj.position.set(lp.x, y + 6.2, lp.z);
        this.tempObj.updateMatrix();
        this.bulbsInst!.setMatrixAt(i, this.tempObj.matrix);
      });
      this.polesInst.instanceMatrix.needsUpdate = true;
      this.bulbsInst.instanceMatrix.needsUpdate = true;
    }

    // 9. Update Villagers & Livestock baseline ground height
    this.villagers.forEach((v) => {
      v.baseY = this.dem.sampleElevation(v.lat, v.lng);
    });
    this.livestock.forEach((c) => {
      c.baseY = this.dem.sampleElevation(c.lat, c.lng);
    });

    // 10. Re-snap Mapped Nagari Sky Beacons
    this.rebuildBeacons();
  }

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

    for (const [id, track] of this.remoteTracks.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(track.rig.root);
        track.rig.trails.forEach((tr) => this.scene.remove(tr.mesh));
        this.remoteTracks.delete(id);
      }
    }
  }

  private updateBladeTrails(rig: DroneRig, speedKmh: number, angularRateDegS: number): void {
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

    const pulse = Math.sin(nowSec * 9.0) > 0.72 ? 1 : 0.15;
    const strobeBoost = 0.35 + nightFactor * 0.65;
    rig.strobeWhiteMat.color.setScalar(pulse * strobeBoost + 0.1);

    rig.landingBeamMat.opacity = nightFactor > 0.25 ? (nightFactor - 0.25) * 0.34 : 0;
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

    this.dem.prefetchAround(state.lat, state.lng);
    this.satMosaic.updateAround(state.lat, state.lng);

    const droneXZ = latLngToLocalXZ(state.lat, state.lng, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
    const dronePos = new THREE.Vector3(droneXZ.x, state.altMsl, droneXZ.z);

    // Rebuild terrain whenever drone shifts >180m OR new real Terrarium DEM tiles arrive
    const shiftDist = Math.hypot(droneXZ.x - this.terrainCenterX, droneXZ.z - this.terrainCenterZ);
    const demChanged = this.dem.revision !== this.lastDemRevision;
    if (shiftDist > 180 || demChanged) {
      this.rebuildTerrainAround(droneXZ.x, droneXZ.z);
    }

    // Re-snap EVERY 3D building, tree, Rumah Gadang, bridge, road, lamp & beacon whenever DEM updates!
    if (
      this.dem.revision !== this.lastObjectSnapRevision &&
      performance.now() - this.lastObjectSnapMs > 220
    ) {
      this.reprojectWorldObjectsToTerrain();
    }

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
    this.hemiLight.groundColor.set(solar.nightFactor > 0.6 ? "#101829" : "#2b4d2a");
    this.hemiLight.intensity = solar.ambientIntensity;

    this.terrainMat.uniforms.uSunDir.value.copy(sunVec);
    this.terrainMat.uniforms.uSunColor.value.set(solar.sunColorHex);
    this.terrainMat.uniforms.uHorizonColor.value.set(solar.skyHorizonHex);
    this.terrainMat.uniforms.uFogColor.value.set(solar.fogColorHex);
    this.terrainMat.uniforms.uSunIntensity.value = solar.sunIntensity;
    this.terrainMat.uniforms.uAmbientIntensity.value = solar.ambientIntensity;
    this.terrainMat.uniforms.uNightFactor.value = solar.nightFactor;
    this.terrainMat.uniforms.uGoldenFactor.value = solar.goldenHourFactor;
    this.terrainMat.uniforms.uTime.value = this.elapsedSec;

    const godRayStrength =
      (solar.goldenHourFactor * 0.3 + sunOcclusion * 0.14 * (1 - solar.nightFactor)) *
      (1 - solar.nightFactor * 0.92);
    this.godRayMat.uniforms.uOpacity.value = Math.max(0, Math.min(0.38, godRayStrength));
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

    const shadowShiftX =
      sunVec.y > 0.12 ? (-sunVec.x / Math.max(0.28, sunVec.y)) * Math.min(45, state.agl * 0.45) : 0;
    const shadowShiftZ =
      sunVec.y > 0.12 ? (-sunVec.z / Math.max(0.28, sunVec.y)) * Math.min(45, state.agl * 0.45) : 0;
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

    this.animateLivingWorld(clampedDt, solar.nightFactor);
    this.updateRemoteDrones(clampedDt, solar.nightFactor);
    this.updateCamera(dronePos, state, cameraMode, clampedDt);

    this.skyDome.position.copy(this.camera.position);
    this.terrainMat.uniforms.uCamWorldPos.value.copy(this.camera.position);

    this.renderer.render(this.scene, this.camera);

    return this.projectPilotLabels(dronePos, cameraMode, selfLabel);
  }

  private animateLivingWorld(dt: number, nightFactor: number): void {
    if (this.vehicleInstanced && this.vehicleLightsInstanced) {
      this.vehicles.forEach((v, i) => {
        const spline = this.roadSplines[v.roadIdx];
        if (!spline) return;
        v.progress = (v.progress + v.speed * v.dir * dt + 1) % 1;
        const pos = spline.getPoint(v.progress);
        const tan = spline.getTangent(v.progress).multiplyScalar(v.dir);
        const heading = Math.atan2(tan.x, tan.z);
        const ll = localXZToLatLng(pos.x, pos.z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const gy = this.dem.sampleElevation(ll.lat, ll.lng) + 0.45;

        this.tempObj.position.set(pos.x, gy, pos.z);
        this.tempObj.rotation.set(0, heading, 0);
        this.tempObj.scale.setScalar(1);
        this.tempObj.updateMatrix();
        this.vehicleInstanced?.setMatrixAt(i, this.tempObj.matrix);

        const lightScale = nightFactor > 0.25 ? 1 : 0.001;
        this.tempObj.position.set(
          pos.x + Math.sin(heading) * 2.2,
          gy + 0.85,
          pos.z + Math.cos(heading) * 2.2
        );
        this.tempObj.scale.setScalar(lightScale);
        this.tempObj.updateMatrix();
        this.vehicleLightsInstanced?.setMatrixAt(i, this.tempObj.matrix);
      });
      this.vehicleInstanced.instanceMatrix.needsUpdate = true;
      this.vehicleLightsInstanced.instanceMatrix.needsUpdate = true;
    }

    if (this.villagerInstanced) {
      const dayScale = nightFactor > 0.78 ? 0.01 : 1;
      this.villagers.forEach((p, i) => {
        const t = this.elapsedSec * 0.45 + p.phase;
        const x = p.x + Math.cos(t) * p.radius;
        const z = p.z + Math.sin(t * 0.85) * p.radius;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const gy = this.dem.sampleElevation(ll.lat, ll.lng);
        const bob = Math.abs(Math.sin(t * 5.0)) * 0.14;
        this.tempObj.position.set(x, gy + bob, z);
        this.tempObj.rotation.set(0, -t, 0);
        this.tempObj.scale.setScalar(dayScale);
        this.tempObj.updateMatrix();
        this.villagerInstanced?.setMatrixAt(i, this.tempObj.matrix);
      });
      this.villagerInstanced.instanceMatrix.needsUpdate = true;
    }

    if (this.livestockInstanced) {
      this.livestock.forEach((c, i) => {
        const t = this.elapsedSec * 0.12 + c.phase;
        const x = c.x + Math.cos(t) * c.radius;
        const z = c.z + Math.sin(t) * c.radius;
        const ll = localXZToLatLng(x, z, DEFAULT_ORIGIN_LAT, DEFAULT_ORIGIN_LNG);
        const gy = this.dem.sampleElevation(ll.lat, ll.lng);
        this.tempObj.position.set(x, gy, z);
        this.tempObj.rotation.set(0, -t + Math.PI * 0.5, 0);
        this.tempObj.scale.setScalar(1);
        this.tempObj.updateMatrix();
        this.livestockInstanced?.setMatrixAt(i, this.tempObj.matrix);
      });
      this.livestockInstanced.instanceMatrix.needsUpdate = true;
    }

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
      const ageSec = Math.min(1.0, (performance.now() - track.lastUpdateMs) / 1000);
      const predicted = this.tempVec
        .copy(track.targetPos)
        .addScaledVector(track.velVec, ageSec * 0.35);
      track.curPos.lerp(predicted, smoothLerp);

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
      const noseOffset = new THREE.Vector3(0, 0.12, -0.75).applyQuaternion(
        this.playerRig.root.quaternion
      );
      this.camera.position.copy(dronePos).add(noseOffset);
      this.camera.quaternion.copy(this.playerRig.root.quaternion);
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
      const desiredPos = new THREE.Vector3(dronePos.x, dronePos.y + 42, dronePos.z);
      if (!this.camInitialized) this.smoothCamPos.copy(desiredPos);
      else this.smoothCamPos.lerp(desiredPos, 1 - Math.exp(-9 * dt));
      this.camera.position.copy(this.smoothCamPos);
      this.camera.up.set(fwd.x, 0, fwd.z);
      this.camera.lookAt(dronePos.x, dronePos.y - 60, dronePos.z);
      this.camera.up.set(0, 1, 0);
      this.camInitialized = true;
      return;
    }

    if (mode === "orbit") {
      this.orbitAngleRad += 0.34 * dt;
      const orbitDist = 13.5;
      const orbitHeight = 4.6 + Math.sin(this.orbitAngleRad * 0.7) * 1.4;
      const desiredPos = new THREE.Vector3(
        dronePos.x + Math.sin(this.orbitAngleRad) * orbitDist,
        dronePos.y + orbitHeight,
        dronePos.z + Math.cos(this.orbitAngleRad) * orbitDist
      );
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

    const speedPull = Math.min(4.2, (state.speedKmh / 110) * 4.2);
    const chaseDist = 8.4 + speedPull;
    const chaseHeight = 3.2 - Math.sin(gimbalRad) * 1.6;
    const desiredPos = new THREE.Vector3(
      dronePos.x - fwd.x * chaseDist,
      dronePos.y + chaseHeight,
      dronePos.z - fwd.z * chaseDist
    );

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
      this.smoothCamPos.lerp(desiredPos, 1 - Math.exp(-8.5 * dt));
      this.smoothLookAt.lerp(desiredLook, 1 - Math.exp(-11 * dt));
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

    if (cameraMode === "third-person" || cameraMode === "orbit") {
      const pt = projectWorldPoint(new THREE.Vector3(dronePos.x, dronePos.y + 1.55, dronePos.z));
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

    for (const track of this.remoteTracks.values()) {
      const dist = track.curPos.distanceTo(dronePos);
      const pt = projectWorldPoint(
        new THREE.Vector3(track.curPos.x, track.curPos.y + 2.4, track.curPos.z)
      );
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
