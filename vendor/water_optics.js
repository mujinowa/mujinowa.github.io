// Work #03 Shared Physical Water Optics & Ethological Pause-Dart Aquatic Locomotion Core
// Implements `design/WATER_OPTICS_SHADER_SPEC_01.md` (Zero yellow/neon-cyan AI slop, CIELAB b* <= 129.0).
// Supports both Candidate A (`sump`: B3F Concrete Sump Specimen Tank) and Candidate B (`biotope`: Nitrified Moss Stone Basin).

import * as THREE from "./three.module.min.js";

export const WATER_PRESETS = {
  sump: {
    label: "候補A｜暗渠検体（B3F湧水処理槽・低透明度）",
    clarity: 0.32,
    depthMeters: 1.35,
    sigmaAbsorb: new THREE.Vector3(2.45, 1.34, 1.16), // Deep dark cistern emerald-slate mineral attenuation
    scatterColor: new THREE.Color(0x0c2123),
    skyReflectColor: new THREE.Color(0x6e8c9c),
    lightDir: new THREE.Vector3(-0.12, 0.94, 0.31).normalize(),
    lightColor: new THREE.Color(0xdaf0ff),
    waveAmp: 0.0175,
    flowVel: new THREE.Vector2(0.035, 0.095),
    causticStrength: 0.38,
    specimenCount: 3,
    pauseRange: [1.15, 2.35],
    dartSpeed: 2.35,
  },
  biotope: {
    label: "候補B｜苔水庭の箱庭（硝化完了・湧水トロ舟）",
    clarity: 0.91,
    depthMeters: 0.52,
    sigmaAbsorb: new THREE.Vector3(0.92, 0.54, 0.38),
    scatterColor: new THREE.Color(0x101c26),
    skyReflectColor: new THREE.Color(0x9cb4cc),
    lightDir: new THREE.Vector3(0.34, 0.89, 0.30).normalize(),
    lightColor: new THREE.Color(0xe6f2ff),
    waveAmp: 0.0065,
    flowVel: new THREE.Vector2(0.11, 0.04),
    causticStrength: 0.92,
    specimenCount: 7,
    pauseRange: [0.65, 1.45],
    dartSpeed: 1.45,
  },
};

const CAUSTIC_GLSL_CHUNK = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    return vec2(hash21(p), hash21(p + vec2(19.19, 73.41)));
  }

  // Sharp cellular refractive ridge network (2nd-minus-1st Voronoi ridge convergence)
  float voronoiRidge(vec2 uv, float t) {
    vec2 g = floor(uv);
    vec2 f = fract(uv);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 off = vec2(float(x), float(y));
        vec2 rnd = hash22(g + off);
        vec2 pos = off + 0.5 + 0.42 * sin(t * 1.35 + 6.2831 * rnd);
        vec2 diff = pos - f;
        float d = dot(diff, diff);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    float ridge = clamp(1.0 - sqrt(max(0.0, d2)) + sqrt(max(0.0, d1)), 0.0, 1.0);
    return pow(ridge, 5.2);
  }

  float dualLayerCaustics(vec2 worldXZ, float t, vec2 flow) {
    vec2 uv1 = worldXZ * 2.15 - flow * t * 1.4;
    vec2 uv2 = worldXZ * 3.05 + vec2(-flow.y, flow.x) * t * 0.95 + vec2(4.7, 2.3);
    float c1 = voronoiRidge(uv1, t);
    float c2 = voronoiRidge(uv2, t * 1.18 + 1.7);
    return clamp((c1 * 0.65 + c2 * 0.58), 0.0, 1.35);
  }
`;

export function createSubmergedBasinMaterial(initialPreset = WATER_PRESETS.biotope) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWaterY: { value: 0.0 },
      uClarity: { value: initialPreset.clarity },
      uSigmaAbsorb: { value: initialPreset.sigmaAbsorb.clone() },
      uScatterColor: { value: initialPreset.scatterColor.clone() },
      uLightDir: { value: initialPreset.lightDir.clone() },
      uLightColor: { value: initialPreset.lightColor.clone() },
      uFlow: { value: initialPreset.flowVel.clone() },
      uCausticStrength: { value: initialPreset.causticStrength },
      uIsSump: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vVertColor;
      void main() {
        vVertColor = color;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWaterY;
      uniform float uClarity;
      uniform vec3 uSigmaAbsorb;
      uniform vec3 uScatterColor;
      uniform vec3 uLightDir;
      uniform vec3 uLightColor;
      uniform vec2 uFlow;
      uniform float uCausticStrength;
      uniform float uIsSump;

      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vVertColor;

      ${CAUSTIC_GLSL_CHUNK}

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm3(vec2 p) {
        return valueNoise(p) * 0.55 + valueNoise(p * 2.13 + 3.7) * 0.30 + valueNoise(p * 4.71 + 9.2) * 0.15;
      }

      void main() {
        vec3 N = normalize(vNormalW);
        float ndl = max(dot(N, uLightDir), 0.0);
        float rockFbm = fbm3(vWorldPos.xz * 7.5 + vWorldPos.y * 4.0);
        float microGrain = 0.86 + 0.28 * valueNoise(vWorldPos.xz * 52.0 + vWorldPos.y * 38.0);
        vec3 albedo = vVertColor * (0.82 + 0.34 * rockFbm) * microGrain;

        // Organic waterline bryophyte moss in biotope mode (grows naturally on emergent stone crevices, NEVER a pancake!)
        if (uIsSump < 0.5 && vWorldPos.y > uWaterY - 0.028 && abs(vWorldPos.x) < 1.12 && abs(vWorldPos.z) < 0.76) {
          float mossNoise = fbm3(vWorldPos.xz * 14.0 + 2.1);
          float mossMask = smoothstep(-0.022, 0.028, vWorldPos.y - uWaterY)
                         * smoothstep(0.30, 0.68, N.y)
                         * smoothstep(0.34, 0.64, mossNoise);
          vec3 coolMoss = vec3(0.075, 0.155, 0.148) * (0.75 + 0.55 * valueNoise(vWorldPos.xz * 110.0));
          albedo = mix(albedo, coolMoss, clamp(mossMask, 0.0, 0.92));
        }

        // Wet darkening capillary fringe 4.5cm above waterline + wet mineral specular sheen on emergent stones
        float aboveWater = max(0.0, vWorldPos.y - uWaterY);
        float wetFringe = 1.0 - smoothstep(0.0, 0.048, aboveWater);
        float wetBand = 1.0 - 0.36 * wetFringe;
        albedo *= wetBand;

        vec3 V_surf = normalize(cameraPosition - vWorldPos);
        vec3 H_surf = normalize(uLightDir + V_surf);
        float wetSpec = pow(max(dot(N, H_surf), 0.0), 56.0) * (0.22 * wetFringe) * (1.0 - uIsSump * 0.5);

        vec3 lit = albedo * (0.24 + 0.88 * ndl) * uLightColor + uLightColor * wetSpec;

        // In B3F Sump mode, a cold 6500K handheld inspection spotlight pierces around the bobber & culvert mouth!
        if (uIsSump > 0.5) {
          float spotDist = length(vWorldPos.xz - vec2(0.04, -0.22));
          float spot = exp(-spotDist * spotDist * 2.1) * (0.35 + 0.65 * max(0.0, N.y * 0.6 + 0.4));
          lit += albedo * vec3(0.76, 0.89, 1.0) * (spot * 2.75);
        }

        if (vWorldPos.y < uWaterY) {
          float subDepth = uWaterY - vWorldPos.y;
          vec2 causticCoord = vWorldPos.xz - uLightDir.xz * (subDepth * 0.42);
          float causticNet = dualLayerCaustics(causticCoord, uTime, uFlow);
          float depthFade = exp(-subDepth * mix(2.2, 0.72, uClarity));
          float upFacing = clamp(N.y * 0.75 + 0.35, 0.0, 1.0);
          float causticBoost = causticNet * uCausticStrength * (0.22 + 0.78 * uClarity) * depthFade * upFacing;
          lit += uLightColor * albedo * (causticBoost * 2.05) + uLightColor * (causticBoost * 0.12);

          // Beer-Lambert dual-path optical column absorption
          vec3 V = normalize(cameraPosition - vWorldPos);
          float viewCos = max(abs(V.y), 0.28);
          float opticalPath = subDepth * (1.0 + 0.78 / viewCos) * mix(1.65, 0.78, uClarity);
          vec3 transmittance = exp(-uSigmaAbsorb * opticalPath);
          vec3 inScatter = uScatterColor * (1.0 - transmittance) * mix(1.15, 0.65, uClarity);
          lit = lit * transmittance + inScatter;
        }

        gl_FragColor = vec4(lit, 1.0);
      }
    `,
  });
}

export function createWaterSurfaceMaterial(initialPreset = WATER_PRESETS.biotope) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uClarity: { value: initialPreset.clarity },
      uWaveAmp: { value: initialPreset.waveAmp },
      uFlow: { value: initialPreset.flowVel.clone() },
      uSkyReflectColor: { value: initialPreset.skyReflectColor.clone() },
      uScatterColor: { value: initialPreset.scatterColor.clone() },
      uLightDir: { value: initialPreset.lightDir.clone() },
      uLightColor: { value: initialPreset.lightColor.clone() },
      uIsSump: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWaveAmp;
      uniform vec2 uFlow;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      float waveHeight(vec2 p, float t) {
        float w1 = sin(dot(p, vec2(3.7, 2.3)) - t * 2.1);
        float w2 = sin(dot(p, vec2(-2.9, 4.7)) - t * 2.8);
        return (w1 * 0.55 + w2 * 0.45) * uWaveAmp;
      }

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += waveHeight(wp.xz, uTime);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uClarity;
      uniform float uWaveAmp;
      uniform vec2 uFlow;
      uniform vec3 uSkyReflectColor;
      uniform vec3 uScatterColor;
      uniform vec3 uLightDir;
      uniform vec3 uLightColor;
      uniform float uIsSump;

      varying vec3 vWorldPos;
      varying vec2 vUv;

      float hashW(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float vNoiseW(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hashW(i), hashW(i + vec2(1.0, 0.0)), f.x),
          mix(hashW(i + vec2(0.0, 1.0)), hashW(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float surfaceField(vec2 p, float t) {
        if (uIsSump > 0.5) {
          // Anisotropic cistern capillary wavelets + Hume pipe cascade ripples matching cover_culvert.jpg (ZERO big cow-spot blobs!)
          vec2 q1 = vec2(p.x * 9.5, p.y * 28.0) - vec2(uFlow.x, uFlow.y * 2.4) * t * 3.8;
          vec2 q2 = vec2(p.x * 21.0 + p.y * 6.0, p.y * 46.0 - p.x * 4.0) + vec2(-uFlow.y, uFlow.x) * t * 3.1;
          vec2 q3 = p * 54.0 - uFlow * t * 5.2;
          float waveA = sin(p.y * 34.0 + p.x * 5.5 - t * 3.6) * 0.18 + sin(p.y * 52.0 - p.x * 9.0 - t * 4.4) * 0.12;
          float f = waveA + (vNoiseW(q1) - 0.5) * 0.24 + (vNoiseW(q2) - 0.5) * 0.16 + (vNoiseW(q3) - 0.5) * 0.09;
          float dOutfall = length(p - vec2(-0.26, -0.62));
          f += sin(dOutfall * 36.0 - t * 6.8) * exp(-dOutfall * 1.45) * 0.24;
          float dBob = length(p - vec2(0.08, 0.05));
          f += sin(dBob * 58.0 - t * 4.4) * exp(-dBob * 3.4) * 0.11;
          return f * (uWaveAmp * 1.45);
        }
        vec2 q1 = p * 5.8 - uFlow * t * 4.1;
        vec2 q2 = p * 14.6 + vec2(-uFlow.y, uFlow.x) * t * 3.2;
        vec2 q3 = p * 31.0 - uFlow * t * 5.8;
        vec2 q4 = p * 52.0 + uFlow * t * 4.4;
        float f = (vNoiseW(q1) - 0.5) * 0.50 + (vNoiseW(q2) - 0.5) * 0.30 + (vNoiseW(q3) - 0.5) * 0.16 + (vNoiseW(q4) - 0.5) * 0.08;
        return f * (uWaveAmp * 9.5);
      }

      void main() {
        float eps = 0.018;
        float hC = surfaceField(vWorldPos.xz, uTime);
        float hX = surfaceField(vWorldPos.xz + vec2(eps, 0.0), uTime);
        float hZ = surfaceField(vWorldPos.xz + vec2(0.0, eps), uTime);
        vec3 N = normalize(vec3(-(hX - hC) / eps, 1.0, -(hZ - hC) / eps));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float cosTheta = clamp(dot(N, V), 0.0, 1.0);

        // Schlick Fresnel (F0 = 0.024)
        float F0 = 0.024;
        float fresnel = F0 + (1.0 - F0) * pow(1.0 - cosTheta, 4.2);

        // Dual overhead 6200K caged fluorescent tube reflections + deep cistern emerald-slate wave sheen (cover_culvert.jpg 1:1!)
        vec3 R = reflect(-V, N);
        vec2 ceilHit = vWorldPos.xz + (R.xz / max(R.y, 0.22)) * 1.45;
        float tube1 = (1.0 - smoothstep(0.08, 0.42, abs(ceilHit.x + 0.14)))
                    * (1.0 - smoothstep(0.25, 0.85, abs(ceilHit.y + 0.42)));
        float tube2 = (1.0 - smoothstep(0.08, 0.46, abs(ceilHit.x - 0.32)))
                    * (1.0 - smoothstep(0.25, 0.88, abs(ceilHit.y + 1.05)));
        float tubeFixture = clamp(tube1 * 0.85 + tube2 * 0.75, 0.0, 1.0);

        float slopeGlint = smoothstep(0.035, 0.22, length(N.xz))
                         * (0.25 + 0.75 * clamp(dot(normalize(N.xz + vec2(1e-5)), vec2(0.10, 0.99)), 0.0, 1.0));
        // Perimeter concrete wall contact ambient occlusion & meniscus darkening in B3F Sump Basin (BASIN_W=2.62, BASIN_D=1.84)
        float wallDist = min(1.31 - abs(vWorldPos.x), 0.92 - abs(vWorldPos.z));
        float wallAO = uIsSump > 0.5 ? mix(0.32, 1.0, smoothstep(0.0, 0.32, wallDist)) : 1.0;
        vec3 sumpWallRefl = mix(vec3(0.038, 0.095, 0.104), vec3(0.095, 0.185, 0.202), clamp(R.y * 0.85 + slopeGlint * 0.35, 0.0, 1.0));
        vec3 envRefl = uIsSump > 0.5
          ? (mix(sumpWallRefl, uLightColor * 0.88, tubeFixture * 0.72) + vec3(0.075, 0.135, 0.150) * slopeGlint * 0.34) * wallAO
          : mix(uSkyReflectColor * 0.44, uLightColor * 0.78, clamp(R.y * 0.65, 0.0, 1.0));

        vec3 H = normalize(uLightDir + V);
        float spec = pow(max(dot(N, H), 0.0), 150.0) * (uIsSump > 0.5 ? 0.68 * wallAO : 0.85);

        float reflWeight = uIsSump > 0.5 ? clamp(0.20 + fresnel * 1.95 + slopeGlint * 0.18, 0.20, 0.88) : clamp(fresnel * 1.95, 0.05, 0.88);
        vec3 surfColor = mix(uScatterColor * wallAO, envRefl, reflWeight) + uLightColor * spec;
        float turbidityAlpha = mix(0.52, 0.05, uClarity);
        float alpha = clamp(turbidityAlpha + fresnel * 0.72 + spec * 0.48 + tubeFixture * 0.26 + slopeGlint * 0.14, 0.06, 0.94);

        gl_FragColor = vec4(surfColor, alpha);
      }
    `,
  });
}

export function createTravelingWaveSpecimenMaterial(baseHex = 0x5c6e80) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSwimPhase: { value: 0.0 },
      uBodyLength: { value: 0.16 },
      uWaveAmp: { value: 0.014 },
      uLightDir: { value: new THREE.Vector3(0.3, 0.9, 0.25).normalize() },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uDepthDarken: { value: 0.82 },
    },
    vertexShader: /* glsl */ `
      uniform float uSwimPhase;
      uniform float uBodyLength;
      uniform float uWaveAmp;
      varying vec3 vNormalW;
      varying float vSpineT;

      void main() {
        // Local +Z is head (+0.5*L), -Z is caudal tail fin (-0.5*L)
        float s = clamp(0.5 - (position.z / max(uBodyLength, 0.01)), 0.0, 1.0);
        vSpineT = s;
        float env = 0.10 + 0.90 * pow(s, 1.85);
        float lateral = sin(s * 5.6 - uSwimPhase) * uWaveAmp * env;
        vec3 displaced = vec3(position.x + lateral, position.y, position.z);
        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform vec3 uBaseColor;
      uniform float uDepthDarken;
      varying vec3 vNormalW;
      varying float vSpineT;

      void main() {
        vec3 N = normalize(vNormalW);
        float ndl = max(dot(N, uLightDir), 0.0);
        // Subtle silver-slate lateral line flash + darker dorsal back
        float dorsal = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 bodyCol = mix(uBaseColor * 1.28, uBaseColor * 0.54, dorsal);
        vec3 col = bodyCol * (0.30 + 0.85 * ndl) * uDepthDarken;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function buildSegmentedSpecimenGeometry(length = 0.15, width = 0.024, height = 0.032) {
  const segsZ = 22;
  const segsR = 12;
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segsZ; i++) {
    const s = i / segsZ; // 0 = snout (+Z), 1 = tail tip (-Z)
    const z = (0.5 - s) * length;
    // Fusiform fish/amphibian profile + pinched peduncle + flared caudal fin at s > 0.82
    let rx, ry;
    if (s < 0.80) {
      const bodyEnv = Math.sin(Math.pow(s / 0.80, 0.72) * Math.PI);
      rx = Math.max(0.002, width * 0.5 * bodyEnv);
      ry = Math.max(0.003, height * 0.5 * (0.25 + 0.75 * bodyEnv));
    } else {
      const finU = (s - 0.80) / 0.20;
      rx = width * 0.08 * (1.0 - 0.6 * finU);
      ry = height * (0.18 + 0.44 * finU);
    }
    for (let j = 0; j <= segsR; j++) {
      const ang = (j / segsR) * Math.PI * 2;
      positions.push(Math.cos(ang) * rx, Math.sin(ang) * ry, z);
    }
  }

  const ringStride = segsR + 1;
  for (let i = 0; i < segsZ; i++) {
    for (let j = 0; j < segsR; j++) {
      const a = i * ringStride + j;
      const b = a + 1;
      const c = (i + 1) * ringStride + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export class EthologicalSpecimenController {
  constructor(mesh, mat, boundsHalfXZ, yRange, seed = 1) {
    this.mesh = mesh;
    this.mat = mat;
    this.bounds = boundsHalfXZ;
    this.yRange = yRange;
    this.rngState = (seed * 1664525 + 1013904223) >>> 0;
    this.state = "pause"; // "pause" (stone-shadow station holding) | "dart" (explosive S-start glide)
    this.timer = 0.4 + this._rand() * 0.9;
    this.speed = 0.0;
    this.yaw = this._rand() * Math.PI * 2;
    this.targetYaw = this.yaw;
    this.swimPhase = this._rand() * 10.0;
    this.mesh.rotation.y = this.yaw;
  }

  _rand() {
    this.rngState = (1664525 * this.rngState + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  update(dt, preset) {
    this.timer -= dt;
    if (this.state === "pause") {
      this.speed *= Math.exp(-dt * 9.0);
      this.swimPhase += dt * 3.4; // Subtle gill/fin stabilization hover
      this.mat.uniforms.uWaveAmp.value = 0.0035;
      if (this.timer <= 0) {
        this.state = "dart";
        this.timer = 0.32 + this._rand() * 0.46;
        // Steer away from walls or toward stone-edge cover pockets
        const px = this.mesh.position.x;
        const pz = this.mesh.position.z;
        if (Math.abs(px) > this.bounds.x * 0.72 || Math.abs(pz) > this.bounds.z * 0.72) {
          this.targetYaw = Math.atan2(-px, -pz) + (this._rand() - 0.5) * 0.7;
        } else {
          this.targetYaw = this.yaw + (this._rand() - 0.5) * 1.65;
        }
        this.speed = preset.dartSpeed * (0.75 + 0.4 * this._rand());
      }
    } else {
      // Explosive S-start burst followed by hydrodynamic glide decay
      let dyaw = this.targetYaw - this.yaw;
      while (dyaw > Math.PI) dyaw -= Math.PI * 2;
      while (dyaw < -Math.PI) dyaw += Math.PI * 2;
      this.yaw += dyaw * Math.min(1.0, dt * 14.0);
      this.speed *= Math.exp(-dt * 2.6);
      this.swimPhase += dt * (11.0 + this.speed * 13.5);
      this.mat.uniforms.uWaveAmp.value = 0.015;
      if (this.timer <= 0) {
        this.state = "pause";
        const [pMin, pMax] = preset.pauseRange;
        this.timer = pMin + this._rand() * (pMax - pMin);
      }
    }

    this.mesh.position.x = THREE.MathUtils.clamp(
      this.mesh.position.x + Math.sin(this.yaw) * this.speed * dt,
      -this.bounds.x * 0.88,
      this.bounds.x * 0.88
    );
    this.mesh.position.z = THREE.MathUtils.clamp(
      this.mesh.position.z + Math.cos(this.yaw) * this.speed * dt,
      -this.bounds.z * 0.88,
      this.bounds.z * 0.88
    );
    this.mesh.rotation.y = this.yaw;
    this.mat.uniforms.uSwimPhase.value = this.swimPhase;
  }
}
