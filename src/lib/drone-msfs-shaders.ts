import * as THREE from "three";

/**
 * Custom GLSL Shaders for Microsoft Flight Simulator-Grade Surface Smoothness:
 * 1. Physical Atmospheric Sky Dome (Rayleigh + Mie scattering, sun corona, stars, volumetric fBm clouds)
 * 2. MSFS Smooth Terrain Shader (fBm micro-displacement, tri-planar cliff/paddy/forest/river splatting,
 *    harmonic Esri satellite ortho fusion, GPU horizon shadow raymarching, aerial perspective, night village glow)
 * 3. Volumetric God Rays / Crepuscular Light Shafts Shader
 */

export function createSkyDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.2).normalize() },
      uMoonDir: { value: new THREE.Vector3(-0.4, 0.4, 0.2).normalize() },
      uZenithColor: { value: new THREE.Color("#1E5AA8") },
      uHorizonColor: { value: new THREE.Color("#A7CBE8") },
      uSunColor: { value: new THREE.Color("#FFF6DF") },
      uNightFactor: { value: 0.0 },
      uGoldenFactor: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uMoonDir;
      uniform vec3 uZenithColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      uniform float uGoldenFactor;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbmCloud(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float elev = clamp(dir.y, -0.15, 1.0);

        // Rayleigh atmospheric scattering dome gradient
        float horizonBlend = pow(1.0 - max(elev, 0.0), 2.8);
        vec3 sky = mix(uZenithColor, uHorizonColor, horizonBlend);

        // Warm golden horizon band near sunrise/sunset
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieGlow = pow(sunDot, 6.0) * (0.38 + uGoldenFactor * 0.72) * (1.0 - uNightFactor * 0.85);
        float sunCorona = pow(sunDot, 72.0) * 1.15 * (1.0 - uNightFactor * 0.92);
        float sunDisc = smoothstep(0.9991, 0.99965, sunDot) * 2.2 * (1.0 - uNightFactor);
        sky += uSunColor * (mieGlow + sunCorona + sunDisc);

        // Soft volumetric high-altitude Sumatran cumulus clouds
        if (dir.y > 0.03) {
          vec2 cloudUV = dir.xz / (dir.y + 0.18) * 1.35 + vec2(uTime * 0.0045, uTime * 0.0018);
          float c1 = fbmCloud(cloudUV);
          float c2 = fbmCloud(cloudUV * 2.1 + vec2(4.3, -2.1));
          float cloudDensity = smoothstep(0.50, 0.78, c1 * 0.72 + c2 * 0.28) * smoothstep(0.03, 0.22, dir.y);
          vec3 cloudBright = mix(vec3(0.98, 0.97, 0.95), vec3(1.0, 0.76, 0.52), uGoldenFactor);
          cloudBright = mix(cloudBright, vec3(0.14, 0.19, 0.30), uNightFactor);
          vec3 cloudShade = mix(vec3(0.68, 0.76, 0.86), vec3(0.45, 0.35, 0.42), uGoldenFactor);
          cloudShade = mix(cloudShade, vec3(0.06, 0.09, 0.16), uNightFactor);
          float lit = clamp(0.42 + sunDot * 0.55 + c2 * 0.25, 0.0, 1.0);
          vec3 cloudCol = mix(cloudShade, cloudBright, lit);
          sky = mix(sky, cloudCol, cloudDensity * 0.76);
        }

        // Crisp starfield & moon during night
        if (uNightFactor > 0.15 && dir.y > 0.02) {
          vec2 starGrid = floor((dir.xz / (dir.y + 0.32)) * 220.0);
          float starRand = hash21(starGrid);
          if (starRand > 0.9955) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + starRand * 80.0);
            sky += vec3(0.86, 0.92, 1.0) * twinkle * uNightFactor * smoothstep(0.02, 0.25, dir.y);
          }
          float moonDot = max(dot(dir, normalize(uMoonDir)), 0.0);
          float moonGlow = pow(moonDot, 24.0) * 0.24 * uNightFactor;
          float moonDisc = smoothstep(0.9988, 0.9994, moonDot) * 1.1 * uNightFactor;
          sky += vec3(0.84, 0.90, 1.0) * (moonGlow + moonDisc);
        }

        // Seamless lower hemisphere blend so horizon never shows black seam
        if (dir.y < 0.0) {
          sky = mix(uHorizonColor, uHorizonColor * 0.58, clamp(-dir.y * 4.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

export function createMsfsTerrainMaterial(
  satelliteTex: THREE.Texture,
  heightMapTex: THREE.DataTexture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.2).normalize() },
      uSunColor: { value: new THREE.Color("#FFF6DF") },
      uHorizonColor: { value: new THREE.Color("#A7CBE8") },
      uFogColor: { value: new THREE.Color("#9EC4E4") },
      uSunIntensity: { value: 1.9 },
      uAmbientIntensity: { value: 0.9 },
      uNightFactor: { value: 0.0 },
      uGoldenFactor: { value: 0.0 },
      uTime: { value: 0.0 },
      uCamWorldPos: { value: new THREE.Vector3(0, 1000, 0) },
      uOriginLatLng: { value: new THREE.Vector2(-0.3138, 100.3595) },
      uSatelliteMap: { value: satelliteTex },
      uSatReady: { value: 0.0 },
      // x: minLng, y: maxLng, z: minLat, w: maxLat
      uSatBounds: { value: new THREE.Vector4(100.2, 100.5, -0.4, -0.2) },
      uHeightMap: { value: heightMapTex },
      // x: centerX (local), y: centerZ (local), z: spanMeters, w: minH
      uHeightBounds: { value: new THREE.Vector4(0, 0, 16000, 400) },
      uHeightRange: { value: 2700.0 },
    },
    vertexShader: /* glsl */ `
      uniform vec3 uCamWorldPos;
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vElevMsl;
      varying float vDist;

      float hashV(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noiseV(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hashV(i), hashV(i + vec2(1.0, 0.0)), u.x),
          mix(hashV(i + vec2(0.0, 1.0)), hashV(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dist = length(wp.xyz - uCamWorldPos);

        // Ultra-gentle fBm micro-displacement (±0.22m) so terrain stays 100% locked with grounded buildings & roads
        float microMask = (1.0 - smoothstep(160.0, 2200.0, dist)) * smoothstep(468.0, 480.0, wp.y);
        float microDisp = (noiseV(wp.xz * 0.016) - 0.5) * 0.45 * microMask;
        wp.y += microDisp;

        vWorldPos = wp.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vElevMsl = wp.y;
        vDist = dist;

        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uFogColor;
      uniform float uSunIntensity;
      uniform float uAmbientIntensity;
      uniform float uNightFactor;
      uniform float uGoldenFactor;
      uniform float uTime;
      uniform vec3 uCamWorldPos;
      uniform vec2 uOriginLatLng;
      uniform sampler2D uSatelliteMap;
      uniform float uSatReady;
      uniform vec4 uSatBounds;
      uniform sampler2D uHeightMap;
      uniform vec4 uHeightBounds;
      uniform float uHeightRange;

      varying vec3 vWorldPos;
      varying vec3 vNormal;
      varying float vElevMsl;
      varying float vDist;

      float hash2(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = r * p * 2.03;
          a *= 0.5;
        }
        return v;
      }

      // Decode 16-bit height from heightmap texture
      float sampleHeightTex(vec2 worldXZ) {
        vec2 uv = (worldXZ - uHeightBounds.xy) / uHeightBounds.z + 0.5;
        if (uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99) {
          return -9999.0;
        }
        vec4 s = texture2D(uHeightMap, uv);
        float norm = (s.r * 255.0 * 256.0 + s.g * 255.0) / 65535.0;
        return uHeightBounds.w + norm * uHeightRange;
      }

      // Real-time GPU Terrain Horizon Shadow Raymarch along sun direction!
      float computeTerrainShadow(vec3 worldPos, vec3 sunDir) {
        if (sunDir.y < 0.02 || uNightFactor > 0.85) return 0.25;
        float shadow = 1.0;
        float distStep = 75.0;
        for (int i = 1; i <= 8; i++) {
          float d = distStep * float(i) * (1.0 + float(i) * 0.28);
          vec3 samplePos = worldPos + sunDir * d;
          float h = sampleHeightTex(samplePos.xz);
          if (h > -5000.0) {
            float penumbra = (samplePos.y - h) / (d * 0.045 + 14.0);
            shadow = min(shadow, smoothstep(-0.35, 0.55, penumbra));
          }
        }
        return mix(0.26, 1.0, shadow);
      }

      // Tri-planar rock texture for steep Ngarai Sianok & Kelok 44 cliffs (zero vertical stretch!)
      vec3 triplanarCliff(vec3 p, vec3 n) {
        vec3 w = pow(abs(n), vec3(4.0));
        w /= max(0.001, w.x + w.y + w.z);
        float sXY = fbm(vec2(p.x * 0.032, p.y * 0.075));
        float sZY = fbm(vec2(p.z * 0.032, p.y * 0.075));
        float sXZ = fbm(p.xz * 0.035);
        float rockF = sXY * w.z + sZY * w.x + sXZ * w.y;
        // Volcanic tuff & sedimentary strata banding characteristic of Ngarai Sianok
        float strata = 0.5 + 0.5 * sin(p.y * 0.34 + rockF * 5.0);
        vec3 tuffLight = vec3(0.49, 0.44, 0.37);
        vec3 basaltDark = vec3(0.24, 0.22, 0.20);
        vec3 mossTint = vec3(0.18, 0.28, 0.16);
        vec3 col = mix(basaltDark, tuffLight, rockF * 0.72 + strata * 0.28);
        return mix(col, mossTint, smoothstep(0.4, 0.75, n.y) * 0.38);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 sunDir = normalize(uSunDir);
        vec3 viewDir = normalize(uCamWorldPos - vWorldPos);
        float slope = 1.0 - clamp(N.y, 0.0, 1.0);

        // Compute geodetic lat/lng for real satellite ortho alignment & water bodies
        float cosLat = max(0.2, cos(radians(uOriginLatLng.x)));
        float lat = uOriginLatLng.x - vWorldPos.z / 111320.0;
        float lng = uOriginLatLng.y + vWorldPos.x / (111320.0 * cosLat);

        // Detect Danau Maninjau mirror caldera water & Batang Sianok river floor
        bool isManinjau = (lng < 100.238 && vElevMsl < 467.5);
        bool isRiverFloor = (vElevMsl < 812.0 && slope < 0.08 && lng > 100.335 && lng < 100.395 && lat > -0.345 && lat < -0.28);
        bool isWater = isManinjau || isRiverFloor;

        // Multi-scale procedural fBm micro-detail & smooth normal perturbation (MSFS close-up crispness!)
        float detailFade = 1.0 - smoothstep(260.0, 2200.0, vDist);
        float macroNoise = fbm(vWorldPos.xz * 0.0022);
        float midNoise = fbm(vWorldPos.xz * 0.016);
        float fineNoise = vnoise(vWorldPos.xz * 0.095);

        vec3 perturbedN = N;
        if (detailFade > 0.01 && !isWater) {
          float eps = 1.4;
          float hC = fbm(vWorldPos.xz * 0.035);
          float hX = fbm((vWorldPos.xz + vec2(eps, 0.0)) * 0.035);
          float hZ = fbm((vWorldPos.xz + vec2(0.0, eps)) * 0.035);
          vec3 bump = vec3((hC - hX) * 1.45, 0.0, (hC - hZ) * 1.45) * detailFade;
          perturbedN = normalize(N + bump);
        }

        // Biome color splatting by elevation & slope
        // 1. Terraced emerald rice paddies & Nagari valley (< 1050 mdpl)
        float terraceBands = 0.5 + 0.5 * sin(vElevMsl * 1.35 + macroNoise * 4.5);
        vec3 paddyLush = mix(vec3(0.20, 0.43, 0.18), vec3(0.35, 0.54, 0.21), terraceBands);
        vec3 paddyGold = vec3(0.48, 0.52, 0.22);
        vec3 valleyCol = mix(paddyLush, paddyGold, smoothstep(0.55, 0.85, macroNoise) * 0.45);
        valleyCol *= (0.86 + 0.28 * midNoise);

        // 2. Coffee & Horticulture mid-slopes (1050 - 1550 mdpl)
        vec3 agroCol = mix(vec3(0.14, 0.34, 0.16), vec3(0.24, 0.41, 0.19), midNoise);

        // 3. Dense Tropical Montane Rainforest (1550 - 2250 mdpl)
        vec3 forestCol = mix(vec3(0.08, 0.23, 0.13), vec3(0.15, 0.31, 0.16), fineNoise * 0.6 + macroNoise * 0.4);

        // 4. Mossy Volcanic Summit Cone (> 2250 mdpl - Singgalang & Marapi peaks)
        vec3 alpineCol = mix(vec3(0.20, 0.26, 0.19), vec3(0.32, 0.30, 0.28), smoothstep(2350.0, 2820.0, vElevMsl));

        vec3 baseAlbedo = valleyCol;
        baseAlbedo = mix(baseAlbedo, agroCol, smoothstep(980.0, 1220.0, vElevMsl));
        baseAlbedo = mix(baseAlbedo, forestCol, smoothstep(1400.0, 1780.0, vElevMsl));
        baseAlbedo = mix(baseAlbedo, alpineCol, smoothstep(2180.0, 2580.0, vElevMsl));

        // Tri-planar cliff rock splatting on steep slopes (Ngarai Sianok & Kelok 44 walls)
        vec3 cliffCol = triplanarCliff(vWorldPos, N);
        float cliffMask = smoothstep(0.22, 0.46, slope);
        baseAlbedo = mix(baseAlbedo, cliffCol, cliffMask);

        // Fuse real Esri World Imagery satellite texture harmonically (MSFS ortho + micro-detail blend!)
        if (uSatReady > 0.5 && !isWater) {
          float su = (lng - uSatBounds.x) / max(0.0001, uSatBounds.y - uSatBounds.x);
          float sv = (uSatBounds.w - lat) / max(0.0001, uSatBounds.w - uSatBounds.z);
          if (su > 0.02 && su < 0.98 && sv > 0.02 && sv < 0.98) {
            float edgeMask =
              smoothstep(0.02, 0.10, su) * (1.0 - smoothstep(0.90, 0.98, su)) *
              smoothstep(0.02, 0.10, sv) * (1.0 - smoothstep(0.90, 0.98, sv));
            vec3 satSample = texture2D(uSatelliteMap, vec2(su, 1.0 - sv)).rgb;
            // Rich real satellite ortho fusion at mid/high altitude, smooth procedural grass/rock micro-detail close up
            float satWeight = mix(0.42, 0.78, smoothstep(55.0, 480.0, vDist)) * edgeMask * (1.0 - cliffMask * 0.55);
            baseAlbedo = mix(baseAlbedo, satSample * (0.90 + 0.20 * fineNoise), satWeight);
          }
        }

        // Real-time GPU Terrain Self-Shadowing (Sun occlusion across mountains & cliffs)
        float terrainShadow = computeTerrainShadow(vWorldPos, sunDir);
        float ndotl = max(dot(perturbedN, sunDir), 0.0);
        float wrapDiff = max(0.0, (dot(perturbedN, sunDir) + 0.22) / 1.22);

        vec3 litColor;
        if (isWater) {
          // Reflective animated river & Danau Maninjau caldera water shader
          vec2 wUV1 = vWorldPos.xz * 0.045 + vec2(uTime * 0.25, uTime * 0.16);
          vec2 wUV2 = vWorldPos.xz * 0.085 - vec2(uTime * 0.18, -uTime * 0.22);
          float r1 = vnoise(wUV1) - 0.5;
          float r2 = vnoise(wUV2) - 0.5;
          vec3 waterN = normalize(vec3((r1 + r2) * 0.12, 1.0, (r1 - r2) * 0.12));
          float fresnel = pow(1.0 - max(dot(waterN, viewDir), 0.0), 4.0);
          vec3 waterDeep = mix(vec3(0.04, 0.21, 0.24), vec3(0.02, 0.05, 0.11), uNightFactor);
          vec3 skyRefl = mix(uHorizonColor, uSunColor, uGoldenFactor * 0.45);
          vec3 halfVec = normalize(sunDir + viewDir);
          float spec = pow(max(dot(waterN, halfVec), 0.0), 120.0) * (1.2 + uGoldenFactor * 1.4) * terrainShadow;
          litColor = mix(waterDeep, skyRefl, clamp(0.18 + fresnel * 0.72, 0.0, 0.92));
          litColor += uSunColor * spec * (1.0 - uNightFactor * 0.8);
        } else {
          // Physical hemisphere + sunlit terrain shading + soft cool moonlight on night mountain silhouettes
          vec3 skyAmbient = mix(vec3(0.32, 0.44, 0.56), vec3(0.10, 0.15, 0.26), uNightFactor);
          vec3 groundBounce = mix(vec3(0.18, 0.22, 0.14), vec3(0.04, 0.06, 0.10), uNightFactor);
          vec3 ambient = mix(groundBounce, skyAmbient, perturbedN.y * 0.5 + 0.5) * uAmbientIntensity;
          vec3 direct = uSunColor * uSunIntensity * (ndotl * 0.82 + wrapDiff * 0.18) * terrainShadow;
          // Crisp nocturnal silver moonlight rim on Singgalang & Bukik Barisan contours
          vec3 moonDir = normalize(vec3(-sunDir.x, max(0.32, -sunDir.y), -sunDir.z));
          float moonLit = max(dot(perturbedN, moonDir), 0.0) * uNightFactor * 0.28;
          litColor = baseAlbedo * (ambient * 0.65 + direct * 0.78 + vec3(0.55, 0.68, 0.92) * moonLit);

          // Soft specular sheen on wet terraced rice paddies
          if (vElevMsl < 1030.0 && slope < 0.14) {
            vec3 halfVec = normalize(sunDir + viewDir);
            float wetSpec = pow(max(dot(perturbedN, halfVec), 0.0), 32.0) * 0.14 * terrainShadow * (1.0 - uNightFactor);
            litColor += uSunColor * wetSpec;
          }
        }

        // Crisp pinpoint Nagari village & street light sparkles at night (MSFS night-city sparkle, zero yellow blobs!)
        if (uNightFactor > 0.08 && !isWater && slope < 0.22 && vElevMsl > 835.0 && vElevMsl < 1160.0) {
          float settleCluster = smoothstep(0.52, 0.74, fbm(vWorldPos.xz * 0.0011 + vec2(1.7, -0.9)));
          vec2 cell = floor(vWorldPos.xz * 0.16); // ~6m residential lamp grid
          vec2 local = fract(vWorldPos.xz * 0.16) - 0.5;
          float rnd = hash2(cell);
          float pin = smoothstep(0.24, 0.02, length(local)) * step(0.84, rnd);
          // Subtle road ribbon amber pinpoints + faint warm residential bounce
          float softBounce = settleCluster * 0.055 * uNightFactor;
          float sharpLamp = settleCluster * pin * uNightFactor * (1.0 - smoothstep(2500.0, 9000.0, vDist));
          litColor += vec3(1.0, 0.74, 0.32) * (sharpLamp * 0.95 + softBounce);
        }

        // Aerial Perspective (Rayleigh & Mie Scattering) -> Seamless Horizon Fade!
        float distKm = vDist * 0.001;
        float heightAtten = exp(-max(0.0, vElevMsl - 850.0) * 0.00038);
        float fogAmount = 1.0 - exp(-distKm * (0.042 + 0.025 * heightAtten));
        // Extra horizon skirt fade beyond 26 km so terrain meets sky with zero hard seam
        fogAmount = max(fogAmount, smoothstep(22.0, 42.0, distKm));
        fogAmount = clamp(fogAmount, 0.0, 1.0);

        float sunScatter = pow(max(dot(-viewDir, sunDir), 0.0), 5.0);
        vec3 scatterFog = mix(uFogColor, uSunColor, sunScatter * (0.28 + uGoldenFactor * 0.45) * (1.0 - uNightFactor * 0.85));

        vec3 finalColor = mix(litColor, scatterFog, fogAmount);

        // Gentle filmic ACES-style tone mapping for silky smooth MSFS highlights
        finalColor = (finalColor * (2.51 * finalColor + 0.03)) / (finalColor * (2.43 * finalColor + 0.59) + 0.14);

        gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
      }
    `,
  });
}

/**
 * Volumetric God Rays (Crepuscular Sun Shafts) material piercing Ngarai Sianok cliffs & mountain saddles
 */
export function createGodRaysMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color("#FFD28E") },
      uOpacity: { value: 0.22 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        // Soft volumetric beam fading smoothly at sides and both ends
        float edgeX = sin(vUv.x * 3.14159265);
        float edgeY = pow(vUv.y, 0.75) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
        float streaks = 0.68 + 0.32 * sin(vUv.x * 22.0 + uTime * 0.35) * cos(vUv.x * 9.0 - uTime * 0.2);
        float alpha = pow(max(edgeX, 0.0), 1.7) * edgeY * streaks * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}
