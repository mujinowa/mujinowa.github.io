// 苔水庭の箱庭 — 縁側トロ舟と湧水の朝 — v2.0 (1:1 Cover-Parity & Tactile Direct-Craft Biotope Edition)
// Studio: ムジノワ (mujinowa)
// Zero cheat auto-placement buttons: 100% direct 3D stone/driftwood drag & wheel-rotation, live 24x16 shallow-water
// leeward flow-pocket physics, deformable granular Akadama substrate, bamboo ladle gentle-pour vs fish-startling dump,
// live food dropper with Neocaridina shrimp tug-of-war humor, medaka floor shadows, photosynthesis pearling & tree frog visitor.

import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

const PARAMS = new URLSearchParams(window.location.search);
const AUDIT_MODE = PARAMS.get("audit") || "";
const FREEZE_FRAME = PARAMS.get("freeze") === "1";
const RUN_E2E = PARAMS.get("e2e_biotope") === "1";

const canvas = document.getElementById("biotope-canvas");
const reticleDot = document.getElementById("reticle-dot");
const focusWhisper = document.getElementById("focus-whisper");
const hudLayer = document.getElementById("hud-layer");
const hudCard = document.getElementById("hud-card");
const statusLine = document.getElementById("status-line");
const hintLine = document.getElementById("hint-line");
const toolBelt = document.getElementById("tool-belt");
const toolButtons = Array.from(document.querySelectorAll(".tool-slot"));
const toastBanner = document.getElementById("toast-banner");
const titleOverlay = document.getElementById("title-overlay");
const startBtn = document.getElementById("start-btn");
const timeflowBtn = document.getElementById("timeflow-btn");
const visualBtn = document.getElementById("visual-btn");
const notebookBtn = document.getElementById("notebook-btn");
const closeNotebookBtn = document.getElementById("close-notebook-btn");
const notebookDrawer = document.getElementById("notebook-drawer");
const chemistryBar = document.getElementById("chemistry-bar");
const sketchItems = Array.from(document.querySelectorAll("#sketch-list li"));
const diaryLogEl = document.getElementById("diary-log");
const shareXBtn = document.getElementById("share-x-btn");

const TOOLS = {
  HAND: "hand",
  TROWEL: "trowel",
  LADLE: "ladle",
  DROPPER: "dropper",
};

// Basin interior metric bounds (`TimberBasin_Hero` outer 1.16 x 0.80m, wall 0.058m -> inner water 1.04 x 0.68m)
const BASIN_INNER_HX = 0.515;
const BASIN_INNER_HZ = 0.335;
const WATER_Y = 0.275;
const BED_BASE_Y = 0.072;

// --- 48kHz Physical Hydro-Foley & Selective Auditory Attention Soundscape ---
class BiotopeSoundDirector {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [16.0, 5.5, 16.0],
      rt60Low: 0.68,
      rt60High: 0.24,
      reverbWet: 0.16,
    });
    this.started = false;
    this.spoutGain = null;
    this.spoutFilter = null;
    this._dripAcc = 0.4;
  }

  unlock() {
    const ctx = this.core.init();
    if (!ctx || this.started) return;
    this.started = true;

    // Continuous bamboo-spout spring water thread (`竹筧の湧水音` routed to envBus for selective ducking!)
    const sr = ctx.sampleRate;
    const len = sr * 3;
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const n = Math.random() * 2 - 1;
      lp = lp * 0.84 + n * 0.16;
      ch[i] = lp * (0.62 + 0.38 * Math.sin(t * Math.PI * 0.666));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    this.spoutFilter = ctx.createBiquadFilter();
    this.spoutFilter.type = "bandpass";
    this.spoutFilter.frequency.value = 780;
    this.spoutFilter.Q.value = 0.9;
    this.spoutGain = ctx.createGain();
    this.spoutGain.gain.value = 0.032;
    src.connect(this.spoutFilter);
    this.spoutFilter.connect(this.spoutGain);
    this.spoutGain.connect(this.core.envBus);
    src.start();
  }

  playMinnaertBubble(pos, radiusMm = 2.1, gain = 0.08) {
    if (!this.core.unlocked || !this.core.ctx) return;
    const ctx = this.core.ctx;
    const now = ctx.currentTime;
    const f0 = Math.min(3900, Math.max(420, 3.26 / (Math.max(0.9, radiusMm) * 0.001)));
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0 * 0.88, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.18, now + 0.025);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0004, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0003, now + 0.052);
    osc.connect(g);
    g.connect(this.core.master);
    osc.start(now);
    osc.stop(now + 0.058);
  }

  playKarplusDorianHarmonic(noteIdx = 0, vol = 0.14) {
    if (!this.core.unlocked || !this.core.ctx) return;
    const ctx = this.core.ctx;
    const dorianHz = [293.66, 440.0, 523.25, 659.25, 392.0, 587.33];
    const freq = dorianHz[Math.abs(noteIdx | 0) % dorianHz.length];
    const sr = ctx.sampleRate;
    const total = Math.floor(sr * 1.7);
    const period = Math.max(8, Math.round(sr / freq));
    const buf = ctx.createBuffer(1, total, sr);
    const ch = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < period; i++) {
      prev = 0.58 * prev + 0.42 * (Math.random() * 2 - 1);
      ch[i] = prev * 0.30;
    }
    for (let i = period; i < total; i++) {
      ch[i] = 0.994 * 0.5 * (ch[i - period] + ch[i - period + 1]);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 1.65);
    src.connect(g);
    g.connect(this.core.master);
    src.start();
  }

  playGentleLadlePour(pos) {
    if (!this.core.unlocked) return;
    // `@Hakosan_Vtuber` Selective Auditory Attention: duck background spout bed -12.5dB so delicate ladle trickle shines!
    this.core.duckEnvironmentBus(-12.5, 0.05, 0.45, 1.0);
    if (!this.core.playSpatialSample("bio_ladle_pour_gentle", { position: pos, gain: 0.72, pitchJitter: 0.05 })) {
      this.playMinnaertBubble(pos, 1.8, 0.10);
    }
  }

  playHardLadleSplash(pos) {
    if (!this.core.unlocked) return;
    this.core.duckEnvironmentBus(-8.0, 0.03, 0.25, 0.8);
    this.core.playSpatialSample("bio_ladle_splash_hard", { position: pos, gain: 0.85, pitchJitter: 0.06 });
  }

  playStoneSubmerge(pos, gain = 0.72) {
    if (!this.core.unlocked) return;
    this.core.playSpatialSample("bio_stone_submerge", { position: pos, gain, pitchJitter: 0.08 });
  }

  playMedakaNip(pos) {
    if (!this.core.unlocked) return;
    if (!this.core.playSpatialSample("bio_medaka_surface_nip", { position: pos, gain: 0.64, pitchJitter: 0.09 })) {
      this.playMinnaertBubble(pos, 1.3, 0.09);
    }
  }

  playFrogKero(pos) {
    if (!this.core.unlocked) return;
    this.core.duckEnvironmentBus(-9.0, 0.04, 0.25, 0.65);
    this.core.playSpatialSample("bio_frog_kero", { position: pos, gain: 0.62, pitchJitter: 0.04 });
  }

  update(dt, spoutFlowRate) {
    if (!this.core.unlocked) return;
    if (this.spoutGain && this.core.ctx) {
      this.spoutGain.gain.setTargetAtTime(0.014 + spoutFlowRate * 0.032, this.core.ctx.currentTime, 0.12);
    }
    this._dripAcc -= dt * (0.6 + spoutFlowRate);
    if (this._dripAcc <= 0) {
      this.playMinnaertBubble({ x: -0.30, y: WATER_Y, z: -0.20 }, 1.4 + Math.random() * 1.6, 0.045);
      this._dripAcc = 0.42 + Math.random() * 0.75;
    }
  }
}

const audio = new BiotopeSoundDirector();

// --- WebGL Renderer & Optical Post-FX (`[V]` Mid-Poly / Low-Poly Bayer 4x4 Dither Toggle) ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: Boolean(AUDIT_MODE || FREEZE_FRAME || RUN_E2E),
});
const shaderErrors = [];
renderer.debug.checkShaderErrors = true;
renderer.debug.onShaderError = (gl, prog, vs, fs) => {
  shaderErrors.push("VS:" + (gl.getShaderInfoLog(vs) || "") + " FS:" + (gl.getShaderInfoLog(fs) || ""));
};
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88b4d8);
scene.fog = new THREE.FogExp2(0x96bede, 0.028);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.04, 40);

let renderStyle = PARAMS.get("style") === "lowpoly" ? "lowpoly" : "midpoly";
let mainRT = null;
let lowPolyRT = null;

const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uLowPoly: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uLowPoly;
    varying vec2 vUv;
    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    float bayer4(vec2 p) {
      ivec2 ip = ivec2(mod(p, 4.0));
      int idx = ip.y * 4 + ip.x;
      if (idx == 0) return 0.0/16.0;  if (idx == 1) return 8.0/16.0;  if (idx == 2) return 2.0/16.0;  if (idx == 3) return 10.0/16.0;
      if (idx == 4) return 12.0/16.0; if (idx == 5) return 4.0/16.0;  if (idx == 6) return 14.0/16.0; if (idx == 7) return 6.0/16.0;
      if (idx == 8) return 3.0/16.0;  if (idx == 9) return 11.0/16.0; if (idx == 10) return 1.0/16.0; if (idx == 11) return 9.0/16.0;
      if (idx == 12) return 15.0/16.0;if (idx == 13) return 7.0/16.0; if (idx == 14) return 13.0/16.0;return 5.0/16.0;
    }
    void main() {
      vec2 px = 1.0 / max(uRes, vec2(1.0));
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      // Soft morning water-highlight bloom
      vec3 b1 = texture2D(tDiffuse, vUv + vec2(px.x * 2.2, px.y * 1.8)).rgb;
      vec3 b2 = texture2D(tDiffuse, vUv - vec2(px.x * 2.2, px.y * 1.8)).rgb;
      vec3 hi = max(vec3(0.0), (b1 + b2) * 0.5 - vec3(0.76));
      col += hi * 0.24;

      // Subtle natural 50mm lens edge vignette (strictly zero yellow sepia tint!)
      float r2 = dot(vUv - 0.5, vUv - 0.5);
      col *= 1.0 - r2 * 0.20;

      if (uLowPoly > 0.5) {
        float d = (bayer4(gl_FragCoord.xy * 0.5) - 0.5) * 0.04;
        col = floor((col + d) * 26.0 + 0.5) / 26.0;
      } else {
        col += (hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.008;
      }
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

function rebuildRenderTargets() {
  if (mainRT) mainRT.dispose();
  if (lowPolyRT) lowPolyRT.dispose();
  const pr = renderer.getPixelRatio();
  const w = Math.max(320, Math.floor(window.innerWidth * pr));
  const h = Math.max(200, Math.floor(window.innerHeight * pr));
  mainRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  lowPolyRT = new THREE.WebGLRenderTarget(
    Math.max(320, Math.floor(window.innerWidth * 0.46)),
    Math.max(200, Math.floor(window.innerHeight * 0.46)),
    { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }
  );
}
rebuildRenderTargets();

// --- Crisp Cool-Neutral Morning Satoyama Courtyard Daylight & PMREM Sky/Garden IBL (ZERO Yellow Cast!) ---
const hemiLight = new THREE.HemisphereLight(0xe0f0ff, 0x6a7668, 1.54);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xf8fbff, 3.45);
sunLight.position.set(-2.8, 7.2, 3.1);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 18;
sunLight.shadow.camera.left = -2.6;
sunLight.shadow.camera.right = 2.6;
sunLight.shadow.camera.top = 2.6;
sunLight.shadow.camera.bottom = -2.6;
sunLight.shadow.bias = -0.0003;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight);

{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSc = new THREE.Scene();
  const envGeo = new THREE.SphereGeometry(20, 24, 16);
  const ep = envGeo.attributes.position;
  const ec = new Float32Array(ep.count * 3);
  for (let i = 0; i < ep.count; i++) {
    const ny = ep.getY(i) / 20.0;
    if (ny >= 0) {
      ec[i * 3] = THREE.MathUtils.lerp(0.68, 0.34, ny);
      ec[i * 3 + 1] = THREE.MathUtils.lerp(0.82, 0.58, ny);
      ec[i * 3 + 2] = THREE.MathUtils.lerp(0.95, 0.88, ny);
    } else {
      ec[i * 3] = 0.18;
      ec[i * 3 + 1] = 0.24;
      ec[i * 3 + 2] = 0.20;
    }
  }
  envGeo.setAttribute("color", new THREE.BufferAttribute(ec, 3));
  envSc.add(new THREE.Mesh(envGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  scene.environment = pmrem.fromScene(envSc, 0.04).texture;
  envGeo.dispose();
  pmrem.dispose();
}

// --- Satoyama Courtyard Ground (`雨上がりの黒土` + `飛び石` Damp Slate Stepping Stones + Crevice Moss!) ---
function buildCourtyardEarthTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#262522";
  g.fillRect(0, 0, 512, 512);
  let s = 314159;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const r = 1.0 + rnd() * 3.2;
    g.fillStyle =
      i % 4 === 0
        ? "rgba(68, 66, 60, 0.42)"
        : i % 4 === 1
        ? "rgba(46, 64, 38, 0.34)"
        : "rgba(22, 20, 18, 0.45)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  return t;
}

const texLoader = new THREE.TextureLoader();
function loadBioCC0Tex(url, rx = 2, ry = 2, isColor = true) {
  const t = texLoader.load(url);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

const courtyardGround = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI * 0.5),
  new THREE.MeshStandardMaterial({
    map: loadBioCC0Tex("./assets/textures/cc0_coastal_ground_diff.jpg", 7, 7, true),
    normalMap: loadBioCC0Tex("./assets/textures/cc0_coastal_ground_nor_gl.jpg", 7, 7, false),
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: loadBioCC0Tex("./assets/textures/cc0_coastal_ground_rough.jpg", 7, 7, false),
    color: 0x9aa094,
    roughness: 0.90,
    metalness: 0.0,
  })
);
courtyardGround.receiveShadow = true;
scene.add(courtyardGround);

// Traditional Shoji / Timber House Wall Silhouette behind the Veranda (`+X > 1.52`)
{
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.9 });
  const shojiPaperMat = new THREE.MeshStandardMaterial({ color: 0xdbe2e4, roughness: 0.85 });
  const houseBack = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 4.2), wallMat);
  houseBack.position.set(1.56, 1.1, 0.0);
  houseBack.castShadow = true;
  houseBack.receiveShadow = true;
  scene.add(houseBack);

  const shojiPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.45), shojiPaperMat);
  shojiPanel.rotation.y = -Math.PI * 0.5;
  shojiPanel.position.set(1.49, 1.12, -0.15);
  scene.add(shojiPanel);
}

// Damp Dark Slate Garden Stepping Stones (`飛び石` — `cover_biotope.jpg` lower-left!)
const slateStoneTex = (() => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#565a58";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 83) % 256;
    const y = (i * 149) % 256;
    g.fillStyle = i % 3 === 0 ? "rgba(35,38,37,0.34)" : i % 3 === 1 ? "rgba(138,144,140,0.26)" : "rgba(62,86,52,0.20)";
    g.fillRect(x, y, 2 + (i % 4), 2 + (i % 3));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const steppingStones = [
  { x: -0.78, z: 0.24, rx: 0.21, rz: 0.17, rot: 0.35 },
  { x: -0.64, z: 0.62, rx: 0.25, rz: 0.19, rot: -0.22 },
  { x: -0.22, z: 0.72, rx: 0.20, rz: 0.16, rot: 0.48 },
  { x: -0.94, z: -0.18, rx: 0.19, rz: 0.16, rot: 0.12 },
  { x: 0.36, z: 0.68, rx: 0.22, rz: 0.16, rot: -0.35 },
];
{
  const stepMat = new THREE.MeshStandardMaterial({
    map: loadBioCC0Tex("./assets/textures/cc0_seiryu_rock_diff.jpg", 2, 2, true),
    normalMap: loadBioCC0Tex("./assets/textures/cc0_seiryu_rock_nor_gl.jpg", 2, 2, false),
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xb6bcba,
    roughness: 0.54,
    metalness: 0.02,
  });
  for (const st of steppingStones) {
    const g = new THREE.CylinderGeometry(1.0, 1.04, 0.055, 14, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const j = 0.88 + 0.16 * Math.sin(vx * 4.2 + st.rot * 5.0) * Math.cos(vz * 3.8);
      p.setXYZ(i, vx * st.rx * j, vy, vz * st.rz * j);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, stepMat);
    m.position.set(st.x, 0.024, st.z);
    m.rotation.y = st.rot;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }
}

// --- Granular Porous `赤玉土` (Akadama Soil) Deformable Substrate + `2,400` 3D Terracotta Granules (`cover_biotope.jpg` 1:1!) ---
function buildAkadamaGranuleTexture() {
  // 1024x1024 tightly packed individual 3D-shaded round porous terracotta Akadama pellets!
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#3a2415"; // Warm wet pore cavities between Akadama pellets
  g.fillRect(0, 0, size, size);

  let s = 88421;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const tones = ["#845838", "#946542", "#754d30", "#9e6e49", "#6b452a"];
  for (let i = 0; i < 8800; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const r = 3.8 + rnd() * 4.4;
    const baseCol = tones[i % tones.length];
    const grad = g.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.12, cx, cy, r);
    grad.addColorStop(0.0, "#b4845d");
    grad.addColorStop(0.58, baseCol);
    grad.addColorStop(1.0, "#3e2717");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6.2, 4.2);
  return tex;
}

const AKADAMA_NX = 68;
const AKADAMA_NZ = 46;
const akadamaGeo = new THREE.PlaneGeometry(BASIN_INNER_HX * 2, BASIN_INNER_HZ * 2, AKADAMA_NX, AKADAMA_NZ);
akadamaGeo.rotateX(-Math.PI * 0.5);

function initialBedHeight(x, z) {
  // Natural gentle slope: deeper front-center pocket (`0.068m`) for medaka schooling, slightly raised back shoal (`0.118m`)
  const backSlope = (-z / BASIN_INNER_HZ) * 0.022;
  const edgeBank = Math.pow(Math.abs(x) / BASIN_INNER_HX, 2.4) * 0.018;
  const micro = Math.sin(x * 8.5 + z * 6.2) * 0.005;
  return BED_BASE_Y + 0.022 + backSlope + edgeBank + micro;
}

{
  const ap = akadamaGeo.attributes.position;
  for (let i = 0; i < ap.count; i++) {
    ap.setY(i, initialBedHeight(ap.getX(i), ap.getZ(i)));
  }
  akadamaGeo.computeVertexNormals();
}

function sampleBedHeight(wx, wz) {
  const ux = THREE.MathUtils.clamp((wx + BASIN_INNER_HX) / (BASIN_INNER_HX * 2), 0, 1);
  const uz = THREE.MathUtils.clamp((wz + BASIN_INNER_HZ) / (BASIN_INNER_HZ * 2), 0, 1);
  const ix = Math.round(ux * AKADAMA_NX);
  const iz = Math.round(uz * AKADAMA_NZ);
  const idx = iz * (AKADAMA_NX + 1) + ix;
  const ap = akadamaGeo.attributes.position;
  return idx >= 0 && idx < ap.count ? ap.getY(idx) : BED_BASE_Y + 0.02;
}

const akadamaTex = buildAkadamaGranuleTexture();
const akadamaUniforms = {
  uTime: { value: 0 },
  uWaterY: { value: WATER_Y },
  uClarity: { value: 0.88 },
  uLightDir: { value: sunLight.position.clone().normalize() },
  uFlow: { value: new THREE.Vector2(0.09, 0.06) },
};

// Custom PBR + Voronoise Sunlight Caustics + Beer-Lambert Water Column Absorption on Akadama Bed!
const akadamaMat = new THREE.MeshStandardMaterial({
  map: loadBioCC0Tex("./assets/textures/cc0_akadama_soil_diff.jpg", 4.6, 3.1, true),
  normalMap: loadBioCC0Tex("./assets/textures/cc0_akadama_soil_nor_gl.jpg", 4.6, 3.1, false),
  normalScale: new THREE.Vector2(0.95, 0.95),
  roughness: 0.91,
  metalness: 0.0,
});
akadamaMat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = akadamaUniforms.uTime;
  shader.uniforms.uWaterY = akadamaUniforms.uWaterY;
  shader.uniforms.uClarity = akadamaUniforms.uClarity;
  shader.uniforms.uFlow = akadamaUniforms.uFlow;
  shader.vertexShader =
    `varying vec3 vBedWorldPos;\n` +
    shader.vertexShader.replace(
      "#include <worldpos_vertex>",
      `
      #include <worldpos_vertex>
      vBedWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      `
    );
  shader.fragmentShader =
    `
    uniform float uTime;
    uniform float uWaterY;
    uniform float uClarity;
    uniform vec2 uFlow;
    varying vec3 vBedWorldPos;
    float h21c(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
    vec2 h22c(vec2 p) { return vec2(h21c(p), h21c(p + vec2(19.19, 73.41))); }
    float voroCaustic(vec2 uv, float t) {
      vec2 g = floor(uv), f = fract(uv);
      float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 off = vec2(float(x), float(y));
          vec2 pos = off + 0.5 + 0.40 * sin(t * 1.45 + 6.2831 * h22c(g + off));
          vec2 df = pos - f;
          float d = dot(df, df);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
        }
      }
      return pow(clamp(1.0 - sqrt(max(0.0, d2)) + sqrt(max(0.0, d1)), 0.0, 1.0), 4.8);
    }
    ` +
    shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `
      float depth = max(0.0, uWaterY - vBedWorldPos.y);
      float cNet = voroCaustic(vBedWorldPos.xz * 6.8 - uFlow * uTime * 2.2, uTime) * 0.65
                 + voroCaustic(vBedWorldPos.xz * 10.2 + uFlow * uTime * 1.6 + 3.1, uTime * 1.15) * 0.52;
      // Crisp sunlight caustic network dancing across the Akadama pellets as water clears!
      gl_FragColor.rgb += vec3(0.92, 0.97, 1.0) * cNet * (0.06 + 0.28 * uClarity);
      // Milky bacterial turbidity haze when NH4+ is elevated (uClarity low) vs crystal transparency when cycled!
      float murk = (1.0 - uClarity) * clamp(depth * 4.2, 0.0, 0.82);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.36, 0.41, 0.42), murk);
      #include <dithering_fragment>
      `
    );
};

const akadamaMesh = new THREE.Mesh(akadamaGeo, akadamaMat);
akadamaMesh.receiveShadow = true;
akadamaMesh.userData.interact = "akadama_bed";
scene.add(akadamaMesh);

// 2,400 Color-Matched 3D Terracotta Akadama Granules blended seamlessly into the substrate!
const pelletGeo = new THREE.DodecahedronGeometry(0.0044, 0);
const pelletMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
const pelletInst = new THREE.InstancedMesh(pelletGeo, pelletMat, 2400);
const dummyObj = new THREE.Object3D();
const pelletCoords = [];
{
  let ps = 55123;
  const prnd = () => { ps = (ps * 1664525 + 1013904223) >>> 0; return ps / 4294967296; };
  for (let i = 0; i < 2400; i++) {
    const px = (prnd() - 0.5) * (BASIN_INNER_HX * 1.94);
    const pz = (prnd() - 0.5) * (BASIN_INNER_HZ * 1.92);
    const sc = 0.72 + prnd() * 0.68;
    pelletCoords.push({ x: px, z: pz, sc, rx: prnd() * 3.1, ry: prnd() * 6.2 });
    const sh = 0.30 + prnd() * 0.14;
    pelletInst.setColorAt(i, new THREE.Color(sh * 0.92, sh * 0.56, sh * 0.33));
  }
}
function syncPelletHeights() {
  for (let i = 0; i < pelletCoords.length; i++) {
    const pc = pelletCoords[i];
    dummyObj.position.set(pc.x, sampleBedHeight(pc.x, pc.z) + 0.0022, pc.z);
    dummyObj.rotation.set(pc.rx, pc.ry, 0);
    dummyObj.scale.set(pc.sc * 1.1, pc.sc * 0.85, pc.sc);
    dummyObj.updateMatrix();
    pelletInst.setMatrixAt(i, dummyObj.matrix);
  }
  pelletInst.instanceMatrix.needsUpdate = true;
}
syncPelletHeights();
scene.add(pelletInst);

// --- Live Interactive Water Surface with Concentric Capillary Ripple Ring Buffer (`竹筧波紋・柄杓波紋・ぱちゃっ波紋`) ---
const MAX_RIPPLES = 8;
const rippleOrigins = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0)); // (x, z, birthTime, strength)
let rippleCursor = 0;

function triggerWaterRipple(wx, wz, strength = 1.0) {
  rippleOrigins[rippleCursor].set(wx, wz, clockState.nowSec, strength);
  rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
}

const waterSurfaceMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    uTime: { value: 0 },
    uClarity: { value: 0.88 },
    uSpoutHit: { value: new THREE.Vector2(-0.31, -0.21) },
    uSpoutRate: { value: 0.65 },
    uSunDir: { value: sunLight.position.clone().normalize() },
    uRipples: { value: rippleOrigins },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uClarity;
    uniform vec2 uSpoutHit;
    uniform float uSpoutRate;
    uniform vec3 uSunDir;
    uniform vec4 uRipples[8];
    varying vec3 vWorldPos;
    varying vec2 vUv;

    float hW(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
    float vN(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hW(i), hW(i + vec2(1,0)), f.x), mix(hW(i + vec2(0,1)), hW(i + vec2(1,1)), f.x), f.y);
    }

    float heightAt(vec2 p) {
      // Continuous concentric ripples radiating from the bamboo spout impact (cover_biotope.jpg upper-left!)
      float dSpout = length(p - uSpoutHit);
      float h = sin(dSpout * 86.0 - uTime * 9.5) * exp(-dSpout * 5.2) * (0.012 * uSpoutRate);
      // Ambient breeze micro-capillaries
      h += (vN(p * 12.0 - vec2(uTime * 0.45, uTime * 0.28)) - 0.5) * 0.0038;
      // Interactive player/fish ripple rings
      for (int i = 0; i < 8; i++) {
        float age = uTime - uRipples[i].z;
        if (age > 0.0 && age < 2.2) {
          float d = length(p - uRipples[i].xy);
          float front = age * 0.36;
          float env = exp(-abs(d - front) * 18.0) * (1.0 - age / 2.2);
          h += sin((d - front) * 95.0) * env * 0.011 * uRipples[i].w;
        }
      }
      return h;
    }

    void main() {
      float eps = 0.008;
      float hC = heightAt(vWorldPos.xz);
      float hX = heightAt(vWorldPos.xz + vec2(eps, 0.0));
      float hZ = heightAt(vWorldPos.xz + vec2(0.0, eps));
      vec3 N = normalize(vec3(-(hX - hC) / eps, 1.0, -(hZ - hC) / eps));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float cosT = clamp(dot(N, V), 0.0, 1.0);
      float fres = 0.024 + 0.976 * pow(1.0 - cosT, 4.2);

      // Cool morning satoyama sky & tree canopy reflection (cover_biotope.jpg left-edge silver-blue reflection, B >= G >= R!)
      vec3 R = reflect(-V, N);
      float canopyMask = smoothstep(-0.15, 0.25, sin(R.x * 4.5) * cos(R.z * 3.5));
      vec3 skyRefl = mix(vec3(0.58, 0.76, 0.92), vec3(0.78, 0.89, 0.98), clamp(R.y * 0.8, 0.0, 1.0));
      skyRefl = mix(skyRefl, vec3(0.18, 0.26, 0.22), (1.0 - clamp(R.y * 2.2, 0.0, 1.0)) * canopyMask * 0.55);

      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(dot(N, H), 0.0), 110.0);
      float rippleGlint = pow(clamp(length(N.xz) * 2.6, 0.0, 1.0), 1.6) * 0.34;

      // Spout impact white micro-foam ring
      float dSpout = length(vWorldPos.xz - uSpoutHit);
      float foam = smoothstep(0.13, 0.012, dSpout) * vN(vWorldPos.xz * 65.0 + uTime * 6.0) * 0.72 * uSpoutRate;

      vec3 murkCol = vec3(0.46, 0.51, 0.52);
      vec3 col = mix(murkCol, skyRefl, clamp(0.40 + uClarity * 0.60, 0.0, 1.0));
      col += vec3(0.96, 0.99, 1.0) * (spec * 1.65 + rippleGlint + foam);

      // Crystal-clear normal incidence when cycled (uClarity -> 0.94), cloudy when NH4+ blooms (uClarity -> 0.30)!
      float baseMurkAlpha = mix(0.42, 0.03, uClarity);
      float alpha = clamp(baseMurkAlpha + fres * 0.78 + spec * 0.75 + rippleGlint * 0.65 + foam * 0.72, 0.03, 0.90);
      gl_FragColor = vec4(col, alpha);
    }
  `,
});

const waterMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(BASIN_INNER_HX * 2, BASIN_INNER_HZ * 2, 48, 32).rotateX(-Math.PI * 0.5),
  waterSurfaceMat
);
waterMesh.position.y = WATER_Y;
waterMesh.userData.interact = "water_surface";
scene.add(waterMesh);

// Live Falling Translucent Spring-Water Stream from the `竹筧` Bamboo Spout (`cover_biotope.jpg` upper-left!)
const spoutStreamMat = new THREE.MeshPhysicalMaterial({
  color: 0xdff0ff,
  roughness: 0.08,
  metalness: 0.0,
  transparent: true,
  opacity: 0.72,
});
const spoutStreamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0075, 0.30, 10, 8), spoutStreamMat);
scene.add(spoutStreamMesh);

// --- Floating `アマゾンフロッグピット` (`浮草`, 2 Corner Rosette Clusters = 18 Glossy Leaves + Rootlets!) ---
const frogbitLeaves = [];
{
  const leafGeo = new THREE.CylinderGeometry(0.022, 0.020, 0.0025, 14);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x5c8f38, roughness: 0.34, metalness: 0.0 });
  const rootGeo = new THREE.CylinderGeometry(0.0012, 0.0005, 0.042, 5);
  const rootMat = new THREE.MeshBasicMaterial({ color: 0x3b352c, transparent: true, opacity: 0.65 });

  const clusters = [
    // Upper-left corner cluster (`cover_biotope.jpg` upper-left below spout!)
    [-0.43, -0.22], [-0.38, -0.26], [-0.46, -0.17], [-0.40, -0.18], [-0.35, -0.22],
    [-0.44, -0.27], [-0.48, -0.22], [-0.37, -0.14], [-0.42, -0.12], [-0.33, -0.27],
    // Lower-right corner cluster (`cover_biotope.jpg` right corner!)
    [0.39, 0.21], [0.44, 0.18], [0.42, 0.25], [0.35, 0.24],
    [0.46, 0.23], [0.38, 0.16], [0.45, 0.13], [0.33, 0.19],
  ];
  clusters.forEach(([lx, lz], idx) => {
    const grp = new THREE.Group();
    const sc = 0.72 + (idx % 4) * 0.16;
    const lf = new THREE.Mesh(leafGeo, leafMat);
    lf.scale.set(sc * 1.12, 1.0, sc * 0.94);
    lf.castShadow = true;
    const rt = new THREE.Mesh(rootGeo, rootMat);
    rt.position.y = -0.022;
    grp.add(lf, rt);
    grp.position.set(lx, WATER_Y + 0.0015, lz);
    grp.rotation.y = idx * 1.1;
    scene.add(grp);
    frogbitLeaves.push({ grp, homeX: lx, homeZ: lz, phase: idx * 0.85 });
  });
}

// --- 3,600 GPU-Instanced Lush Feathery 3D `ハイゴケ` Bryophyte Moss Shoots (Blanketing Stones & Driftwood!) ---
function buildFeatheryMossShootGeo() {
  // 3 crossed low-creeping bryophyte moss fronds (`11mm` tall, `7mm` wide — authentic creeping Haigoke, NOT tall grass!)
  const pos = [];
  const idx = [];
  let base = 0;
  for (const yaw of [0.0, 2.09, 4.18]) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const w = 0.0068, h = 0.0115;
    pos.push(-w * c, 0, -w * s, w * c, 0, w * s, 0.0025 * s, h, -0.0025 * c);
    idx.push(base, base + 1, base + 2);
    base += 3;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const MOSS_SHOOT_COUNT = 3600;
const mossShootMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.92,
  metalness: 0.0,
  side: THREE.DoubleSide,
});
const mossShootInst = new THREE.InstancedMesh(buildFeatheryMossShootGeo(), mossShootMat, MOSS_SHOOT_COUNT);
scene.add(mossShootInst);

// --- Silver Photosynthesis `O2` Pearling & Spout Micro-Bubble Particle Pool (`光合成の銀気泡`) ---
const BUBBLE_POOL_SIZE = 72;
const bubbleParticles = [];
{
  const bGeo = new THREE.SphereGeometry(0.0028, 7, 6);
  const bMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf6ff,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });
  for (let i = 0; i < BUBBLE_POOL_SIZE; i++) {
    const m = new THREE.Mesh(bGeo, bMat);
    m.visible = false;
    scene.add(m);
    bubbleParticles.push({ mesh: m, life: 0, vy: 0.09, wobble: i * 1.3 });
  }
}

function spawnSilverBubble(x, y, z, vy = 0.085, scale = 1.0) {
  const b = bubbleParticles.find((p) => p.life <= 0);
  if (!b) return;
  b.life = 2.6;
  b.vy = vy;
  b.mesh.position.set(x, y, z);
  b.mesh.scale.setScalar(scale);
  b.mesh.visible = true;
}

// --- Live Food Pellets (`ミジンコ・赤虫粒`) for Medaka Surface Nip & Shrimp Tug-of-War! ---
const foodPellets = [];
const foodGeo = new THREE.SphereGeometry(0.0042, 7, 6);
const foodMat = new THREE.MeshStandardMaterial({ color: 0xa83824, roughness: 0.65 });

function spawnFoodDrop(wx, wz) {
  if (foodPellets.length >= 12) return;
  const m = new THREE.Mesh(foodGeo, foodMat);
  m.position.set(wx, WATER_Y + 0.002, wz);
  scene.add(m);
  foodPellets.push({
    mesh: m,
    floatingTime: 1.8 + Math.random() * 1.4, // Floats on surface first so medaka can nip, or sinks to stone for shrimp tug-of-war!
    sunk: false,
    claimedByTug: false,
    eaten: false,
  });
  triggerWaterRipple(wx, wz, 0.75);
  audio.playMinnaertBubble({ x: wx, y: WATER_Y, z: wz }, 1.5, 0.06);
  // Causal aquascaping: overfeeding spikes ammonia NH4+!
  eco.nh4 = Math.min(1.4, eco.nh4 + 0.032);
}

// --- 24x16 Real-Time 2D Shallow-Water Velocity & Leeward Calm-Pocket Grid (`緩流ポケット物理`) ---
const FLOW_NX = 24;
const FLOW_NZ = 16;
const flowVx = new Float32Array(FLOW_NX * FLOW_NZ);
const flowVz = new Float32Array(FLOW_NX * FLOW_NZ);
const flowSpeed = new Float32Array(FLOW_NX * FLOW_NZ);

const movablePieces = []; // `{ id, label, obj, rx, rz, height, isDriftwood, mossAnchors }`
const mossStaticAnchors = [];

function recomputeFlowField() {
  const hit = eco.spoutHitXZ;
  const jetDir = new THREE.Vector2(0.58, 0.44).rotateAround(new THREE.Vector2(0, 0), eco.spoutYawOffset).normalize();
  let calmCells = 0;
  let totalSubmergedCells = 0;

  for (let iz = 0; iz < FLOW_NZ; iz++) {
    const wz = -BASIN_INNER_HZ + ((iz + 0.5) / FLOW_NZ) * (BASIN_INNER_HZ * 2);
    for (let ix = 0; ix < FLOW_NX; ix++) {
      const wx = -BASIN_INNER_HX + ((ix + 0.5) / FLOW_NX) * (BASIN_INNER_HX * 2);
      const cellIdx = iz * FLOW_NX + ix;

      // Base bamboo spout inflow jet + gentle clockwise basin circulation
      const dxH = wx - hit.x;
      const dzH = wz - hit.y;
      const distH = Math.hypot(dxH, dzH) + 0.06;
      const jetInfluence = Math.exp(-distH * 2.1) * eco.spoutFlowRate;
      let vx = jetDir.x * (0.06 + 0.26 * jetInfluence) - wz * 0.04;
      let vz = jetDir.y * (0.06 + 0.26 * jetInfluence) + wx * 0.03;

      // Tangential deflection & leeward Karman wake pocket behind each angled Seiryu stone & driftwood!
      for (const pc of movablePieces) {
        if (!pc.inBasin) continue;
        const lx = wx - pc.obj.position.x;
        const lz = wz - pc.obj.position.z;
        const c = Math.cos(-pc.obj.rotation.y);
        const s = Math.sin(-pc.obj.rotation.y);
        const rxLocal = (lx * c - lz * s) / Math.max(0.06, pc.rx);
        const rzLocal = (lx * s + lz * c) / Math.max(0.06, pc.rz);
        const rNorm = Math.hypot(rxLocal, rzLocal);

        if (rNorm < 1.05) {
          // Inside stone footprint: zero flow
          vx *= 0.04;
          vz *= 0.04;
        } else if (rNorm < 2.65) {
          // Check if cell lies in the downstream leeward shadow of this angled stone!
          const toCellLen = Math.hypot(lx, lz) || 1.0;
          const downstreamDot = (lx * jetDir.x + lz * jetDir.y) / toCellLen;
          // Broadside angle bonus: angling the stone broadside to `jetDir` widens the calm leeward pocket!
          const stoneBroadAxisX = Math.cos(pc.obj.rotation.y);
          const stoneBroadAxisZ = Math.sin(pc.obj.rotation.y);
          const broadside = 0.55 + 0.45 * Math.abs(stoneBroadAxisX * (-jetDir.y) + stoneBroadAxisZ * jetDir.x);
          if (downstreamDot > 0.18) {
            const wake = Math.exp(-(rNorm - 1.05) * 1.25) * downstreamDot * broadside;
            vx *= Math.max(0.08, 1.0 - wake * 0.88);
            vz *= Math.max(0.08, 1.0 - wake * 0.88);
          } else {
            // Deflect flow smoothly around stone flanks
            const nx = lx / toCellLen, nz = lz / toCellLen;
            const vn = vx * nx + vz * nz;
            if (vn < 0) {
              vx -= nx * vn * 0.85;
              vz -= nz * vn * 0.85;
            }
          }
        }
      }

      // Deep Akadama troughs also slow bottom water velocity
      const bedDepth = WATER_Y - sampleBedHeight(wx, wz);
      if (bedDepth > 0.19) {
        vx *= 0.78;
        vz *= 0.78;
      }

      flowVx[cellIdx] = vx;
      flowVz[cellIdx] = vz;
      const spd = Math.hypot(vx, vz);
      flowSpeed[cellIdx] = spd;

      totalSubmergedCells++;
      if (spd < 0.068 && spd > 0.005) calmCells++;
    }
  }

  eco.calmPocketPct = Math.round(THREE.MathUtils.clamp((calmCells / Math.max(1, totalSubmergedCells)) * 158, 18, 97));
  if (eco.calmPocketPct >= 58) {
    unlockSketch("stone_eddy");
  }
}

function sampleFlowAt(wx, wz, outVec) {
  const fx = THREE.MathUtils.clamp(((wx + BASIN_INNER_HX) / (BASIN_INNER_HX * 2)) * FLOW_NX - 0.5, 0, FLOW_NX - 1);
  const fz = THREE.MathUtils.clamp(((wz + BASIN_INNER_HZ) / (BASIN_INNER_HZ * 2)) * FLOW_NZ - 0.5, 0, FLOW_NZ - 1);
  const ix = Math.round(fx), iz = Math.round(fz);
  const idx = iz * FLOW_NX + ix;
  outVec.set(flowVx[idx] || 0, 0, flowVz[idx] || 0);
  return flowSpeed[idx] || 0;
}

// --- Rebuild GPU-Instanced Feathery `ハイゴケ` Shoots Across Current Stone/Driftwood Positions ---
function rebuildMossInstances() {
  let mIdx = 0;
  let ms = 90909;
  const mrnd = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; };

  // 1. Asymmetric creeping moss patches hugging one wet shoulder of each Seiryu stone (leaving bare fractured stone peaks exposed like `cover_biotope.jpg`!)
  for (const pc of movablePieces) {
    const count = pc.isDriftwood ? 760 : 620;
    const cy = Math.cos(pc.obj.rotation.y);
    const sy = Math.sin(pc.obj.rotation.y);
    for (let k = 0; k < count && mIdx < MOSS_SHOOT_COUNT - 260; k++) {
      let lx, ly, lz;
      if (pc.isDriftwood) {
        const cl = k % 2 === 0 ? 0.24 : 0.74;
        const t = cl + (mrnd() - 0.5) * 0.30;
        lx = -0.06 + t * 0.24 + (mrnd() - 0.5) * 0.055;
        lz = -0.01 - t * 0.05 + Math.sin(t * 9.0) * 0.025 + (mrnd() - 0.5) * 0.055;
        ly = 0.095 + t * 0.055 + (mrnd() - 0.5) * 0.014;
      } else {
        // Offset moss patch asymmetrically to one rock shoulder so crisp bare veined stone peak stays exposed (`cover_biotope.jpg`!)
        const offX = -0.24;
        const offZ = -0.18;
        const ang = mrnd() * Math.PI * 2;
        const rad = Math.pow(mrnd(), 0.62) * 0.42;
        lx = (offX + Math.cos(ang) * rad) * pc.rx;
        lz = (offZ + Math.sin(ang) * rad) * pc.rz;
        const distCenter = Math.min(1.0, Math.hypot(lx / pc.rx, lz / pc.rz));
        ly = pc.height * (1.08 - 0.22 * distCenter) + (mrnd() - 0.5) * 0.012;
      }
      const wx = pc.obj.position.x + lx * cy + lz * sy;
      const wz = pc.obj.position.z - lx * sy + lz * cy;
      const wy = pc.obj.position.y + ly;

      dummyObj.position.set(wx, wy, wz);
      dummyObj.rotation.set((mrnd() - 0.5) * 0.65, mrnd() * Math.PI * 2, (mrnd() - 0.5) * 0.65);
      const sc = 0.85 + mrnd() * 0.75;
      dummyObj.scale.set(sc, sc * (0.85 + mrnd() * 0.55), sc);
      dummyObj.updateMatrix();
      mossShootInst.setMatrixAt(mIdx, dummyObj.matrix);
      mossShootInst.setColorAt(
        mIdx,
        new THREE.Color().setHSL(0.245 + (mrnd() - 0.5) * 0.055, 0.58, 0.24 + mrnd() * 0.16)
      );
      mIdx++;
    }
  }

  // 2. Subtle damp moss tucked right along the wooden basin base & stepping-stone edges (`cover_biotope.jpg` lower-left!)
  while (mIdx < MOSS_SHOOT_COUNT) {
    const st = steppingStones[mIdx % steppingStones.length];
    const ang = mrnd() * Math.PI * 2;
    const wx = st.x + Math.cos(ang) * (st.rx * 0.96 + mrnd() * 0.028);
    const wz = st.z + Math.sin(ang) * (st.rz * 0.96 + mrnd() * 0.028);
    dummyObj.position.set(wx, 0.004, wz);
    dummyObj.rotation.set((mrnd() - 0.5) * 0.4, mrnd() * 6.28, (mrnd() - 0.5) * 0.4);
    const sc = 0.75 + mrnd() * 0.55;
    dummyObj.scale.set(sc, sc, sc);
    dummyObj.updateMatrix();
    mossShootInst.setMatrixAt(mIdx, dummyObj.matrix);
    mossShootInst.setColorAt(mIdx, new THREE.Color().setHSL(0.25 + (mrnd() - 0.5) * 0.04, 0.50, 0.22 + mrnd() * 0.12));
    mIdx++;
  }
  mossShootInst.count = mIdx;
  mossShootInst.instanceMatrix.needsUpdate = true;
  if (mossShootInst.instanceColor) mossShootInst.instanceColor.needsUpdate = true;
}

// --- Ecological, Water-Chemistry & Player Courtyard Camera State ---
const clockState = { nowSec: 0 };

const eco = {
  started: false,
  notebookOpen: false,
  timeScale: 1.0, // `[T]` toggles 1.0x <-> 6.0x gentle morning breeze time-lapse
  activeTool: TOOLS.HAND,
  ladleWaterLevel: 0.0, // 0..1 scooped from `石つくばい`
  pouringHoldSec: 0.0,
  isPouringLadle: false,
  spoutYawOffset: 0.0,
  spoutFlowRate: 0.68,
  spoutHitXZ: new THREE.Vector2(-0.31, -0.21),
  nh4: 0.52,
  no2: 0.18,
  no3: 0.82,
  siltTurbidity: 0.0,
  clarity: 0.44,
  calmPocketPct: 48,
  bedSculptStrokes: 0,
  fishPanicTimer: 0.0,
  pearlingUnlocked: false,
  pearlingAcc: 0.0,
  unlockedSketches: new Set(),
  diaryEntries: ["立ち上げたばかりの古木枠トロ舟に、竹筧から山の冷たい湧水が細く落ちている。"],
};

// Default camera matches `site/assets/covers/cover_biotope.jpg` 3/4 diagonal overhead composition 1:1!
const camCtrl = {
  target: new THREE.Vector3(0.03, 0.15, 0.01),
  yaw: -0.44,
  pitch: 0.86, // Overhead 3/4 garden observation angle
  dist: 1.62,
  macroLean: false, // `[C]` leans right down to the basin rim!
};

const worldProps = {
  basin: null,
  veranda: null,
  tsukubai: null,
  spoutPivot: null,
  dish: null,
  ladleOnDish: null,
  ladleWaterDisc: null,
  handGroup: new THREE.Group(),
  handLadle: null,
  handDropper: null,
  handTrowel: null,
  frog: null,
  frogThroat: null,
  frogState: { active: false, diveTimer: 0, keroAcc: 2.5, throatPulse: 0 },
};

camera.add(worldProps.handGroup);
worldProps.handGroup.position.set(0.24, -0.19, -0.46);
scene.add(camera);

// --- Wild Black Medaka (`クロメダカ` 10 Schooling Fish + Projected Floor Shadows!) & `ミナミヌマエビ` (4 Shrimp + Tug-of-War!) ---
const MEDAKA_COUNT = 10;
const medakaAgents = [];
const medakaShadowGeo = new THREE.PlaneGeometry(0.048, 0.014).rotateX(-Math.PI * 0.5);
const medakaShadowMat = new THREE.MeshBasicMaterial({
  color: 0x120d08,
  transparent: true,
  opacity: 0.48,
  depthWrite: false,
});
const medakaShadowInst = new THREE.InstancedMesh(medakaShadowGeo, medakaShadowMat, MEDAKA_COUNT);
scene.add(medakaShadowInst);

const SHRIMP_COUNT = 4;
const shrimpAgents = [];
const tugOfWar = {
  active: false,
  timer: 0,
  pellet: null,
  shrimpA: null,
  shrimpB: null,
  center: new THREE.Vector3(),
};

function recordDiary(line) {
  if (!eco.diaryEntries.includes(line)) {
    eco.diaryEntries.push(line);
    if (diaryLogEl) diaryLogEl.textContent = eco.diaryEntries.join("\n");
  }
}

let toastTimer = null;
function showToast(msg, sec = 4.0) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBanner.classList.add("hidden"), sec * 1000);
}

function unlockSketch(id) {
  if (eco.unlockedSketches.has(id)) return;
  eco.unlockedSketches.add(id);
  const li = sketchItems.find((el) => el.dataset.sketch === id);
  if (li) {
    li.classList.remove("locked");
    li.classList.add("unlocked");
  }
  audio.playKarplusDorianHarmonic(eco.unlockedSketches.size, 0.16);
  updateShareLink();
}

function updateShareLink() {
  const txt = `朝の縁側の古木枠トロ舟で青華石を組み、透明度 ${eco.clarity.toFixed(2)} の湧水ビオトープを育てた（水庭観察手帖 ${eco.unlockedSketches.size}/5景）。\n『苔水庭の箱庭』 #苔水庭の箱庭 #mujinowa`;
  shareXBtn.href = `https://x.com/intent/tweet?text=${encodeURIComponent(txt)}&url=${encodeURIComponent("https://mujinowa.github.io/biotope/")}`;
}

function updateHudAndChemistry() {
  const clarityDesc =
    eco.clarity >= 0.86 ? "清澄湧水" : eco.clarity >= 0.65 ? "澄みはじめ" : "立ち上げ微濁";
  const posture = camCtrl.macroLean ? "水面マクロ覗き込み［C］" : "縁側見下ろし［C：覗き込む］";
  statusLine.textContent = `${posture} ／ 透明度 ${eco.clarity.toFixed(2)}（${clarityDesc}） ／ 緩流ポケット ${eco.calmPocketPct}%`;

  chemistryBar.textContent =
    `透明度 ${eco.clarity.toFixed(2)} ｜ NH4+ ${eco.nh4.toFixed(2)} mg/L → NO2- ${eco.no2.toFixed(2)} mg/L → NO3- ${eco.no3.toFixed(2)} mg/L ｜ 緩流ポケット ${eco.calmPocketPct}%`;

  if (eco.pearlingUnlocked) {
    hudCard.classList.add("equilibrium-calm");
  }

  if (eco.activeTool === TOOLS.HAND) {
    hintLine.textContent = "素手［1］：青華石や苔流木をドラッグ移動＆ホイール（またはQ/E）で角度を回し、竹筧の流れの裏に緩流ポケットを作ろう。";
  } else if (eco.activeTool === TOOLS.TROWEL) {
    hintLine.textContent = "赤玉土コテ［2］：水底の赤玉土をドラッグして浅瀬を盛る（Shift押しながらで深場を掘る）。";
  } else if (eco.activeTool === TOOLS.LADLE) {
    hintLine.textContent =
      eco.ladleWaterLevel > 0.1
        ? `竹柄杓（湧水 ${Math.round(eco.ladleWaterLevel * 100)}%）：トロ舟の上で「長押し」するとそっと酸素注水。素早くダブルクリックするとドバッとこぼれる！`
        : "竹柄杓［3］：左上の『石つくばい』をクリックして冷たい山の湧水を汲もう。";
  } else if (eco.activeTool === TOOLS.DROPPER) {
    hintLine.textContent = "活き餌スポイト［4］：水面をクリックして一滴落とす。メダカの捕食や、苔石の上でのヌマエビの引っ張り合いを観察しよう。";
  }
}

function setTool(tool) {
  eco.activeTool = tool;
  toolButtons.forEach((b) => b.classList.toggle("active", b.dataset.tool === tool));
  if (worldProps.handLadle) worldProps.handLadle.visible = tool === TOOLS.LADLE;
  if (worldProps.handTrowel) worldProps.handTrowel.visible = tool === TOOLS.TROWEL;
  if (worldProps.handDropper) worldProps.handDropper.visible = tool === TOOLS.DROPPER;
  if (worldProps.ladleOnDish) worldProps.ladleOnDish.visible = tool !== TOOLS.LADLE;
  updateHudAndChemistry();
}

// --- Load `biotope_courtyard_v2.glb` & Bind Real Poly Haven CC0 2K Photogrammetry Maps ---
function buildPhotorealCourtyardMaterials() {
  const woodDiff = loadBioCC0Tex("./assets/textures/cc0_silver_cedar_diff.jpg", 2, 2, true);
  const woodNor = loadBioCC0Tex("./assets/textures/cc0_weathered_wood_nor_gl.jpg", 2, 2, false);
  const woodRough = loadBioCC0Tex("./assets/textures/cc0_weathered_wood_rough.jpg", 2, 2, false);

  const rockDiff = loadBioCC0Tex("./assets/textures/cc0_seiryu_rock_diff.jpg", 1.5, 1.5, true);
  const rockNor = loadBioCC0Tex("./assets/textures/cc0_seiryu_rock_nor_gl.jpg", 1.5, 1.5, false);
  const rockRough = loadBioCC0Tex("./assets/textures/cc0_seiryu_rock_rough.jpg", 1.5, 1.5, false);

  const barkDiff = loadBioCC0Tex("./assets/textures/cc0_pine_bark_diff.jpg", 2, 3, true);
  const barkNor = loadBioCC0Tex("./assets/textures/cc0_pine_bark_nor_gl.jpg", 2, 3, false);

  const mossDiff = loadBioCC0Tex("./assets/textures/cc0_coastal_ground_diff.jpg", 3, 3, true);
  const mossNor = loadBioCC0Tex("./assets/textures/cc0_coastal_ground_nor_gl.jpg", 3, 3, false);

  return {
    cedarDry: new THREE.MeshStandardMaterial({
      map: woodDiff,
      normalMap: woodNor,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: woodRough,
      color: 0xf4efe8,
      roughness: 0.86,
      metalness: 0.0,
    }),
    cedarWet: new THREE.MeshStandardMaterial({
      map: woodDiff,
      normalMap: woodNor,
      normalScale: new THREE.Vector2(0.75, 0.75),
      color: 0x7e7264,
      roughness: 0.30,
      metalness: 0.0,
    }),
    seiryu: new THREE.MeshStandardMaterial({
      map: rockDiff,
      normalMap: rockNor,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: rockRough,
      color: 0xd0d8da,
      roughness: 0.62,
      metalness: 0.02,
    }),
    granite: new THREE.MeshStandardMaterial({
      map: rockDiff,
      normalMap: rockNor,
      normalScale: new THREE.Vector2(1.15, 1.15),
      color: 0xa8aca4,
      roughness: 0.74,
      metalness: 0.01,
    }),
    mossPad: new THREE.MeshStandardMaterial({
      map: mossDiff,
      normalMap: mossNor,
      color: 0x628c46,
      roughness: 0.94,
      metalness: 0.0,
    }),
    driftwood: new THREE.MeshStandardMaterial({
      map: barkDiff,
      normalMap: barkNor,
      normalScale: new THREE.Vector2(0.95, 0.95),
      color: 0x8e725c,
      roughness: 0.78,
      metalness: 0.0,
    }),
    celadon: new THREE.MeshStandardMaterial({ color: 0x828c84, roughness: 0.30, metalness: 0.02 }),
    bambooLadle: new THREE.MeshStandardMaterial({ color: 0xb89660, roughness: 0.52, metalness: 0.0 }),
  };
}

async function loadCourtyardAssets() {
  const loader = new GLTFLoader();
  const glb = await new Promise((resolve) => {
    loader.load("./assets/models/biotope_courtyard_v2.glb", (g) => resolve(g), undefined, () => resolve(null));
  });
  if (!glb || !glb.scene) return;

  const pbr = buildPhotorealCourtyardMaterials();
  const root = glb.scene;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      const mn = (o.material && o.material.name) || "";
      if (o.name.includes("MossCap")) {
        // Hide round dome cap so crisp fractured bare Seiryu rock peaks show cleanly beside asymmetric creeping 3D moss!
        o.visible = false;
      } else if (o.name.includes("DriftMossPad")) {
        o.visible = true;
        o.scale.set(0.85, 0.65, 0.75);
        o.material = pbr.mossPad;
      } else if (mn.includes("WeatheredCedar")) {
        o.material = pbr.cedarDry;
      } else if (mn.includes("WetInnerCedar")) {
        o.material = pbr.cedarWet;
      } else if (mn.includes("SeiryuStone")) {
        o.material = pbr.seiryu;
      } else if (mn.includes("TsukubaiGranite")) {
        o.material = pbr.granite;
      } else if (mn.includes("SunkenDriftwood")) {
        o.material = pbr.driftwood;
      } else if (mn.includes("CeladonDish")) {
        o.material = pbr.celadon;
      } else if (mn.includes("CraftBambooLadle")) {
        o.material = pbr.bambooLadle;
      }
    }
  });

  const grab = (nm) => root.getObjectByName(nm);
  worldProps.basin = grab("TimberBasin_Hero");
  worldProps.veranda = grab("EngawaVeranda_Hero");
  worldProps.tsukubai = grab("TsukubaiAndSpout_Hero");
  worldProps.dish = grab("CeladonDish");
  worldProps.ladleOnDish = grab("BambooLadle_Hero");

  if (worldProps.basin) scene.add(worldProps.basin);
  if (worldProps.veranda) scene.add(worldProps.veranda);

  // Position `石つくばい＋竹筧` at upper-left (`-X, -Z`) pointing INWARD over the upper-left corner of the `トロ舟` (`cover_biotope.jpg` 1:1!)
  if (worldProps.tsukubai) {
    worldProps.tsukubai.position.set(-0.42, 0.0, -0.58);
    worldProps.tsukubai.rotation.y = Math.PI * 1.16;
    worldProps.spoutPivot = worldProps.tsukubai.getObjectByName("SpoutPivotNode");
    worldProps.spoutPipe = worldProps.tsukubai.getObjectByName("BambooSpoutPipe");
    const tWater = new THREE.Mesh(
      new THREE.CircleGeometry(0.168, 24).rotateX(-Math.PI * 0.5),
      new THREE.MeshPhysicalMaterial({ color: 0x162422, roughness: 0.04, metalness: 0.05 })
    );
    tWater.position.y = 0.395;
    tWater.userData.interact = "tsukubai";
    worldProps.tsukubai.add(tWater);
    worldProps.tsukubai.traverse((o) => {
      if (o.isMesh) {
        o.userData.interact = o.name.includes("Spout") || o.name.includes("Bamboo") ? "bamboo_spout" : "tsukubai";
      }
    });
    scene.add(worldProps.tsukubai);
  }

  // Position Celadon Dish + Pierced-Handle Bamboo Ladle (`通し柄の竹柄杓`) on the upper-right veranda planks (`cover_biotope.jpg` 1:1!)
  if (worldProps.dish) {
    worldProps.dish.position.set(0.80, 0.372, -0.06);
    worldProps.dish.traverse((o) => {
      if (o.isMesh) o.userData.interact = "ladle_dish";
    });
    scene.add(worldProps.dish);
  }
  if (worldProps.ladleOnDish) {
    worldProps.ladleOnDish.position.set(0.82, 0.390, -0.05);
    worldProps.ladleOnDish.rotation.set(0, -0.52, 0);
    worldProps.ladleOnDish.traverse((o) => {
      if (o.isMesh) o.userData.interact = "ladle_dish";
    });
    scene.add(worldProps.ladleOnDish);

    // Clone handheld 3D bamboo ladle with visible internal water level disc!
    worldProps.handLadle = worldProps.ladleOnDish.clone(true);
    worldProps.handLadle.position.set(0.02, -0.03, -0.04);
    worldProps.handLadle.rotation.set(0.25, 2.55, 0.0);
    const wDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.035, 18).rotateX(-Math.PI * 0.5),
      new THREE.MeshPhysicalMaterial({ color: 0x8ec8f2, roughness: 0.06, transparent: true, opacity: 0.82 })
    );
    wDisc.position.y = 0.068;
    wDisc.visible = false;
    worldProps.handLadle.add(wDisc);
    worldProps.ladleWaterDisc = wDisc;
    worldProps.handLadle.visible = false;
    worldProps.handGroup.add(worldProps.handLadle);
  }

  // Build simple handheld wooden Akadama trowel & glass live-food dropper for `[2]` and `[4]`
  {
    const tr = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.004, 0.095),
      new THREE.MeshStandardMaterial({ color: 0x5c6266, roughness: 0.45, metalness: 0.65 })
    );
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.010, 0.11, 10).rotateX(Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x8a6d4b, roughness: 0.78 })
    );
    grip.position.z = 0.09;
    tr.add(blade, grip);
    tr.rotation.set(0.35, 0.2, 0);
    tr.visible = false;
    worldProps.handTrowel = tr;
    worldProps.handGroup.add(tr);

    const dr = new THREE.Group();
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.002, 0.13, 10).rotateX(Math.PI * 0.42),
      new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: 0.08, transparent: true, opacity: 0.72 })
    );
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x3c4448, roughness: 0.72 })
    );
    bulb.position.set(0, 0.016, 0.062);
    dr.add(glass, bulb);
    dr.visible = false;
    worldProps.handDropper = dr;
    worldProps.handGroup.add(dr);
  }

  // Mount the 3 Veined `青華石` Stones + `苔流木` in Exact `cover_biotope.jpg` Triangle Layout (100% Draggable & Rotatable!)
  const stoneConfigs = [
    { name: "SeiryuStone_A", label: "白脈の親青華石", x: -0.06, z: -0.09, rot: 0.42, rx: 0.18, rz: 0.15, h: 0.24, isDriftwood: false },
    { name: "SeiryuStone_B", label: "水際の副青華石", x: -0.26, z: 0.09, rot: -0.58, rx: 0.16, rz: 0.13, h: 0.21, isDriftwood: false },
    { name: "SeiryuStone_C", label: "苔沈みの添え石", x: 0.16, z: 0.13, rot: 1.15, rx: 0.13, rz: 0.12, h: 0.15, isDriftwood: false },
    { name: "MossDriftwood_Hero", label: "ハイゴケの沈木", x: 0.14, z: 0.02, rot: -0.45, rx: 0.21, rz: 0.09, h: 0.16, isDriftwood: true },
  ];
  for (const cfg of stoneConfigs) {
    const obj = grab(cfg.name);
    if (!obj) continue;
    obj.position.set(cfg.x, sampleBedHeight(cfg.x, cfg.z) - 0.015, cfg.z);
    obj.rotation.set(0, cfg.rot, 0);
    const piece = {
      id: cfg.name,
      label: cfg.label,
      obj,
      rx: cfg.rx,
      rz: cfg.rz,
      height: cfg.h,
      isDriftwood: cfg.isDriftwood,
      inBasin: true,
    };
    obj.traverse((o) => {
      if (o.isMesh) {
        o.userData.interact = "movable_piece";
        o.userData.piece = piece;
      }
    });
    scene.add(obj);
    movablePieces.push(piece);
  }

  // Spawn 10 Wild Black Medaka (`クロメダカ` — crisp dark dorsal silhouette + clear floor shadow!)
  const medakaProto = grab("Medaka_Proto");
  const darkMedakaMat = new THREE.MeshStandardMaterial({ color: 0x161715, roughness: 0.46, metalness: 0.04 });
  for (let i = 0; i < MEDAKA_COUNT; i++) {
    const mObj = medakaProto
      ? medakaProto.clone(true)
      : new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.052, 7).rotateX(Math.PI * 0.5), darkMedakaMat);
    mObj.scale.set(1.32, 1.25, 1.35);
    mObj.traverse((o) => {
      if (o.isMesh && o.name.includes("MedakaBody")) o.material = darkMedakaMat;
    });
    const sx = -0.10 + ((i % 4) - 1.5) * 0.075;
    const sz = 0.17 + (Math.floor(i / 4) - 0.8) * 0.058;
    mObj.position.set(sx, WATER_Y - 0.048 - (i % 3) * 0.022, sz);
    mObj.visible = true;
    scene.add(mObj);
    medakaAgents.push({
      obj: mObj,
      pos: mObj.position,
      vel: new THREE.Vector3(0.02, 0, 0.01),
      yaw: 0.4 + (i % 5) * 0.18,
      phase: i * 1.17,
      surfTimer: 0,
      nipCooldown: 0,
    });
  }

  // Spawn 4 Translucent `ミナミヌマエビ` (`Shrimp_Proto`) perched on mossy rocks & bed
  const shrimpProto = grab("Shrimp_Proto");
  const shrimpSpots = [
    { x: 0.15, z: 0.11 },
    { x: 0.19, z: 0.15 },
    { x: -0.05, z: -0.06 },
    { x: -0.24, z: 0.08 },
  ];
  for (let i = 0; i < SHRIMP_COUNT; i++) {
    const sObj = shrimpProto
      ? shrimpProto.clone(true)
      : new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.022, 4, 6).rotateX(Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0x7c8274 }));
    const sp = shrimpSpots[i];
    sObj.position.set(sp.x, WATER_Y - 0.07, sp.z);
    sObj.visible = true;
    scene.add(sObj);
    shrimpAgents.push({
      obj: sObj,
      pos: sObj.position,
      homeX: sp.x,
      homeZ: sp.z,
      yaw: i * 1.5,
      hopVelY: 0,
      backJumpTimer: 0,
    });
  }

  // Mount Emerald Tree Frog (`ニホンアマガエル`) waiting quietly until crystal-clear equilibrium (`pearling_frog`)!
  const frogProto = grab("Frog_Proto");
  if (frogProto) {
    worldProps.frog = frogProto.clone(true);
    worldProps.frogThroat = worldProps.frog.getObjectByName("ThroatSacNode");
    worldProps.frog.position.set(-0.54, 0.342, 0.36);
    worldProps.frog.rotation.y = 2.35;
    worldProps.frog.visible = false;
    worldProps.frog.traverse((o) => {
      if (o.isMesh) o.userData.interact = "tree_frog";
    });
    scene.add(worldProps.frog);
  }

  syncSpoutStreamGeometry();
  recomputeFlowField();
  rebuildMossInstances();
}

function syncSpoutStreamGeometry() {
  // Exact 3D attachment: transform actual `BambooSpoutPipe` lower-lip mouth `(0, 0, -0.56)` into world space (`0.0mm` gap!)
  const yaw = eco.spoutYawOffset;
  if (worldProps.spoutPivot) {
    worldProps.spoutPivot.rotation.y = yaw;
  }
  let tipWorld = new THREE.Vector3(-0.30, 0.37, -0.22);
  let baseWorld = new THREE.Vector3(-0.38, 0.48, -0.44);
  if (worldProps.spoutPipe && worldProps.tsukubai) {
    worldProps.tsukubai.updateMatrixWorld(true);
    tipWorld = worldProps.spoutPipe.localToWorld(new THREE.Vector3(0.0, -0.024, -0.54));
    baseWorld = worldProps.spoutPipe.localToWorld(new THREE.Vector3(0.0, 0.0, 0.0));
  }
  const dirXZ = new THREE.Vector2(tipWorld.x - baseWorld.x, tipWorld.z - baseWorld.z).normalize();
  const dropH = Math.max(0.04, tipWorld.y - WATER_Y);
  const hitX = THREE.MathUtils.clamp(tipWorld.x + dirXZ.x * 0.042, -BASIN_INNER_HX + 0.06, BASIN_INNER_HX - 0.06);
  const hitZ = THREE.MathUtils.clamp(tipWorld.z + dirXZ.y * 0.042, -BASIN_INNER_HZ + 0.06, BASIN_INNER_HZ - 0.06);
  eco.spoutHitXZ.set(hitX, hitZ);
  waterSurfaceMat.uniforms.uSpoutHit.value.set(hitX, hitZ);
  waterSurfaceMat.uniforms.uSpoutRate.value = eco.spoutFlowRate;

  const p0 = tipWorld.clone().add(new THREE.Vector3(0, 0.012, 0));
  const p1 = new THREE.Vector3(hitX, WATER_Y - 0.01, hitZ);
  const seg = p1.clone().sub(p0);
  const len = seg.length();
  spoutStreamMesh.position.copy(p0).add(p1).multiplyScalar(0.5);
  spoutStreamMesh.scale.set(0.75 + eco.spoutFlowRate * 0.35, len / 0.30, 0.75 + eco.spoutFlowRate * 0.35);
  spoutStreamMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), seg.clone().normalize());
}

// --- Direct 3D Raycasting & Tactile Manipulation Handlers ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerMovedOnce = false;
const groundDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.12);
const planeHitPt = new THREE.Vector3();

let draggingPiece = null;
let lastSelectedPiece = null;
let draggingSpout = false;
let sculptingBed = false;
let rightOrbitDragging = false;
let lastPtr = { x: 0, y: 0 };
let lastLadleClickMs = 0;
const heldKeys = new Set();

function setPointerFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  pointerNDC.y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  pointerMovedOnce = true;
}

function pickInteractive(ev = null) {
  if (ev) setPointerFromEvent(ev);
  else pointerNDC.set(0, 0);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const h of hits) {
    let cur = h.object;
    while (cur) {
      if (cur.userData && cur.userData.interact) {
        // When using Trowel/Ladle/Dropper, prioritize `akadama_bed` / `water_surface` / `tsukubai`!
        const tag = cur.userData.interact;
        if (eco.activeTool === TOOLS.TROWEL && tag !== "akadama_bed") break;
        if (eco.activeTool === TOOLS.DROPPER && tag !== "water_surface") break;
        if (eco.activeTool === TOOLS.LADLE && tag !== "tsukubai" && tag !== "ladle_dish" && tag !== "water_surface") break;
        return { tag, point: h.point, piece: cur.userData.piece || null };
      }
      cur = cur.parent;
    }
  }
  return null;
}

function movePieceTo(piece, wx, wz) {
  piece.obj.position.x = THREE.MathUtils.clamp(wx, -BASIN_INNER_HX + piece.rx * 0.65, BASIN_INNER_HX - piece.rx * 0.65);
  piece.obj.position.z = THREE.MathUtils.clamp(wz, -BASIN_INNER_HZ + piece.rz * 0.65, BASIN_INNER_HZ - piece.rz * 0.65);
  piece.obj.position.y = sampleBedHeight(piece.obj.position.x, piece.obj.position.z) - 0.015;
  recomputeFlowField();
  rebuildMossInstances();
  updateHudAndChemistry();
}

function rotatePiece(piece, deltaRad) {
  piece.obj.rotation.y += deltaRad;
  triggerWaterRipple(piece.obj.position.x, piece.obj.position.z, 0.55);
  recomputeFlowField();
  rebuildMossInstances();
  updateHudAndChemistry();
}

function sculptAkadamaAt(wx, wz, digTrough = false) {
  const ap = akadamaGeo.attributes.position;
  const radius = 0.14;
  const delta = digTrough ? -0.012 : 0.012;
  let changed = false;
  for (let i = 0; i < ap.count; i++) {
    const vx = ap.getX(i), vz = ap.getZ(i);
    const d = Math.hypot(vx - wx, vz - wz);
    if (d < radius) {
      const w = 0.5 * (1.0 + Math.cos((Math.PI * d) / radius));
      const ny = THREE.MathUtils.clamp(ap.getY(i) + delta * w, BED_BASE_Y - 0.018, WATER_Y - 0.045);
      ap.setY(i, ny);
      changed = true;
    }
  }
  if (changed) {
    ap.needsUpdate = true;
    akadamaGeo.computeVertexNormals();
    syncPelletHeights();
    for (const pc of movablePieces) {
      pc.obj.position.y = sampleBedHeight(pc.obj.position.x, pc.obj.position.z) - 0.015;
    }
    rebuildMossInstances();
    recomputeFlowField();
    eco.bedSculptStrokes += 1;
    eco.siltTurbidity = Math.min(0.28, eco.siltTurbidity + 0.025);
    triggerWaterRipple(wx, wz, 0.45);
    if (eco.bedSculptStrokes === 2) {
      unlockSketch("medaka_ripple");
      recordDiary("赤玉土を手でならして日当たりの浅瀬と涼しい深場をつくると、水底にクロメダカの小さな影がくっきり落ちた。");
    }
  }
}

function scoopWaterIntoLadle() {
  eco.ladleWaterLevel = 1.0;
  if (worldProps.ladleWaterDisc) worldProps.ladleWaterDisc.visible = true;
  audio.playMinnaertBubble({ x: -0.46, y: 0.38, z: -0.58 }, 2.4, 0.10);
  showToast("石つくばいから冷たい山の湧水を竹柄杓に汲んだ。トロ舟の上で「長押し」するとそっと注水できる。");
  updateHudAndChemistry();
}

function dumpLadleHard(wx, wz) {
  if (eco.ladleWaterLevel <= 0.05) return;
  eco.ladleWaterLevel = 0.0;
  eco.isPouringLadle = false;
  if (worldProps.ladleWaterDisc) worldProps.ladleWaterDisc.visible = false;
  audio.playHardLadleSplash({ x: wx, y: WATER_Y, z: wz });
  triggerWaterRipple(wx, wz, 1.85);
  eco.siltTurbidity = Math.min(0.45, eco.siltTurbidity + 0.24);
  eco.fishPanicTimer = 3.4; // Emergent Humor #1: All medaka panic-hide under driftwood & stones!
  for (let k = 0; k < 10; k++) {
    spawnSilverBubble(wx + (Math.random() - 0.5) * 0.14, WATER_Y - 0.06, wz + (Math.random() - 0.5) * 0.14, 0.13, 1.3);
  }
  if (worldProps.frogState.active && worldProps.frog && worldProps.frog.visible) {
    worldProps.frogState.diveTimer = 4.5;
    worldProps.frog.visible = false;
    triggerWaterRipple(-0.44, 0.28, 1.2);
    recordDiary("柄杓の水を勢いよくこぼした瞬間、木枠にいたアマガエルが「ちゃぽん！」と浮草の陰へ飛び込んだ。");
  }
  unlockSketch("gentle_ladle");
  recordDiary("柄杓からドバッと水をこぼしてしまい、赤玉土の微塵が舞ってクロメダカたちが一斉に苔流木の下へ隠れた！");
  showToast("ドバッ！ 勢いよく注ぎすぎて赤玉土が舞い、びっくりしたメダカたちが流木の陰へ隠れてしまった！");
  updateHudAndChemistry();
}

// --- Input Event Wiring ---
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener("pointerdown", (ev) => {
  if (!eco.started || eco.notebookOpen) return;
  audio.unlock();
  lastPtr.x = ev.clientX;
  lastPtr.y = ev.clientY;

  if (ev.button === 2) {
    rightOrbitDragging = true;
    return;
  }

  const hit = pickInteractive(ev);
  if (!hit) {
    rightOrbitDragging = true;
    return;
  }

  if (hit.tag === "ladle_dish") {
    setTool(TOOLS.LADLE);
    scoopWaterIntoLadle();
    return;
  }

  if (eco.activeTool === TOOLS.HAND) {
    if (hit.tag === "movable_piece" && hit.piece) {
      draggingPiece = hit.piece;
      lastSelectedPiece = hit.piece;
      audio.playStoneSubmerge(hit.piece.obj.position, 0.52);
      triggerWaterRipple(hit.piece.obj.position.x, hit.piece.obj.position.z, 0.85);
    } else if (hit.tag === "bamboo_spout") {
      draggingSpout = true;
      showToast("左右ドラッグで竹筧の向きを調整できます。");
    } else if (hit.tag === "tree_frog") {
      audio.playFrogKero(worldProps.frog.position);
      worldProps.frogState.throatPulse = 1.0;
      showToast("ケロ・ケロッ。アマガエルが濡れた木枠の上で喉をふくらませた。");
    } else {
      rightOrbitDragging = true;
    }
  } else if (eco.activeTool === TOOLS.TROWEL && hit.tag === "akadama_bed") {
    sculptingBed = true;
    sculptAkadamaAt(hit.point.x, hit.point.z, ev.shiftKey);
    audio.playStoneSubmerge(hit.point, 0.42);
  } else if (eco.activeTool === TOOLS.LADLE) {
    if (hit.tag === "tsukubai") {
      scoopWaterIntoLadle();
    } else if (hit.tag === "water_surface") {
      if (eco.ladleWaterLevel <= 0.05) {
        showToast("柄杓が空だ。左上の『石つくばい』をクリックして湧水を汲もう。");
        return;
      }
      const nowMs = performance.now();
      if (nowMs - lastLadleClickMs < 310) {
        dumpLadleHard(hit.point.x, hit.point.z);
      } else {
        eco.isPouringLadle = true;
        eco.pouringHoldSec = 0;
        audio.playGentleLadlePour(hit.point);
      }
      lastLadleClickMs = nowMs;
    }
  } else if (eco.activeTool === TOOLS.DROPPER && hit.tag === "water_surface") {
    spawnFoodDrop(hit.point.x, hit.point.z);
  }
});

window.addEventListener("pointermove", (ev) => {
  if (!eco.started || eco.notebookOpen) return;
  const dx = ev.clientX - lastPtr.x;
  const dy = ev.clientY - lastPtr.y;
  lastPtr.x = ev.clientX;
  lastPtr.y = ev.clientY;

  if (rightOrbitDragging) {
    camCtrl.yaw -= dx * 0.0055;
    camCtrl.pitch = THREE.MathUtils.clamp(camCtrl.pitch + dy * 0.0045, 0.28, 1.28);
    return;
  }

  setPointerFromEvent(ev);
  raycaster.setFromCamera(pointerNDC, camera);

  if (draggingPiece) {
    if (raycaster.ray.intersectPlane(groundDragPlane, planeHitPt)) {
      movePieceTo(draggingPiece, planeHitPt.x, planeHitPt.z);
    }
    return;
  }
  if (draggingSpout) {
    eco.spoutYawOffset = THREE.MathUtils.clamp(eco.spoutYawOffset + dx * 0.005, -0.45, 0.52);
    syncSpoutStreamGeometry();
    recomputeFlowField();
    return;
  }
  if (sculptingBed) {
    const hit = raycaster.intersectObject(akadamaMesh, false)[0];
    if (hit) sculptAkadamaAt(hit.point.x, hit.point.z, ev.shiftKey);
  }
});

window.addEventListener("pointerup", () => {
  if (draggingPiece) {
    audio.playStoneSubmerge(draggingPiece.obj.position, 0.65);
    triggerWaterRipple(draggingPiece.obj.position.x, draggingPiece.obj.position.z, 0.9);
    draggingPiece = null;
  }
  draggingSpout = false;
  sculptingBed = false;
  rightOrbitDragging = false;
  eco.isPouringLadle = false;
});

canvas.addEventListener(
  "wheel",
  (ev) => {
    if (!eco.started || eco.notebookOpen) return;
    ev.preventDefault();
    const hit = pickInteractive(ev);
    if (eco.activeTool === TOOLS.HAND && (draggingPiece || (hit && hit.piece))) {
      const targetPiece = draggingPiece || hit.piece;
      rotatePiece(targetPiece, ev.deltaY > 0 ? 0.22 : -0.22);
      showToast(`${targetPiece.label}の角度を回した（緩流ポケット率 ${eco.calmPocketPct}%）`, 2.2);
    } else {
      camCtrl.dist = THREE.MathUtils.clamp(camCtrl.dist + ev.deltaY * 0.0012, 0.82, 2.55);
    }
  },
  { passive: false }
);

window.addEventListener("blur", () => {
  heldKeys.clear();
  draggingPiece = null;
  draggingSpout = false;
  sculptingBed = false;
  rightOrbitDragging = false;
  eco.isPouringLadle = false;
});

window.addEventListener("keydown", (ev) => {
  heldKeys.add(ev.code);
  if (ev.code === "KeyV") {
    renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
    visualBtn.textContent = renderStyle === "midpoly" ? "映像：標準 [V]" : "映像：粗粒子 [V]";
    return;
  }
  if (ev.code === "KeyJ" && eco.started) {
    toggleNotebook();
    return;
  }
  if (!eco.started || eco.notebookOpen) return;
  if (ev.code === "Digit1") setTool(TOOLS.HAND);
  else if (ev.code === "Digit2") setTool(TOOLS.TROWEL);
  else if (ev.code === "Digit3") setTool(TOOLS.LADLE);
  else if (ev.code === "Digit4") setTool(TOOLS.DROPPER);
  else if (ev.code === "KeyC") {
    camCtrl.macroLean = !camCtrl.macroLean;
    updateHudAndChemistry();
  } else if (ev.code === "KeyT") {
    toggleTimeflow();
  } else if ((ev.code === "KeyQ" || ev.code === "KeyE") && eco.activeTool === TOOLS.HAND) {
    const targetPiece = draggingPiece || movablePieces[0];
    if (targetPiece) {
      rotatePiece(targetPiece, ev.code === "KeyQ" ? -0.24 : 0.24);
      showToast(`${targetPiece.label}の角度を調整した（緩流ポケット率 ${eco.calmPocketPct}%）`, 2.2);
    }
  }
});

window.addEventListener("keyup", (ev) => heldKeys.delete(ev.code));

function toggleTimeflow() {
  eco.timeScale = eco.timeScale > 1.5 ? 1.0 : 6.0;
  timeflowBtn.textContent = eco.timeScale > 1.5 ? "時の流れ：早送り [T]" : "時の流れ：等速 [T]";
}

function toggleNotebook(forceOpen = null) {
  eco.notebookOpen = forceOpen !== null ? forceOpen : !eco.notebookOpen;
  notebookDrawer.classList.toggle("hidden", !eco.notebookOpen);
  updateHudAndChemistry();
  updateShareLink();
}

const mobileBioBar = document.getElementById("mobile-bio-bar");
const btnLeanMob = document.getElementById("btn-lean-mob");
const btnRotLeftMob = document.getElementById("btn-rot-left-mob");
const btnRotRightMob = document.getElementById("btn-rot-right-mob");

if (btnLeanMob) {
  btnLeanMob.addEventListener("click", () => {
    camCtrl.macroLean = !camCtrl.macroLean;
    btnLeanMob.textContent = camCtrl.macroLean ? "縁側へ戻る" : "水面を覗く";
    updateHudAndChemistry();
  });
}
if (btnRotLeftMob) {
  btnRotLeftMob.addEventListener("click", () => {
    const targetPiece = lastSelectedPiece || movablePieces[0];
    if (targetPiece) {
      rotatePiece(targetPiece, -0.26);
      audio.playStoneSubmerge(targetPiece.obj.position, 0.45);
      showToast(`${targetPiece.label}を左へ回した（緩流ポケット率 ${eco.calmPocketPct}%）`, 2.2);
    }
  });
}
if (btnRotRightMob) {
  btnRotRightMob.addEventListener("click", () => {
    const targetPiece = lastSelectedPiece || movablePieces[0];
    if (targetPiece) {
      rotatePiece(targetPiece, 0.26);
      audio.playStoneSubmerge(targetPiece.obj.position, 0.45);
      showToast(`${targetPiece.label}を右へ回した（緩流ポケット率 ${eco.calmPocketPct}%）`, 2.2);
    }
  });
}

// 2-Finger Smartphone Pinch-Zoom on Courtyard Basin
let pinchStartDist = 0;
let pinchStartCamDist = 1.62;
canvas.addEventListener("touchstart", (ev) => {
  if (ev.touches.length === 2) {
    pinchStartDist = Math.hypot(
      ev.touches[0].clientX - ev.touches[1].clientX,
      ev.touches[0].clientY - ev.touches[1].clientY
    );
    pinchStartCamDist = camCtrl.dist;
  }
}, { passive: true });
canvas.addEventListener("touchmove", (ev) => {
  if (ev.touches.length === 2 && pinchStartDist > 12) {
    const curD = Math.hypot(
      ev.touches[0].clientX - ev.touches[1].clientX,
      ev.touches[0].clientY - ev.touches[1].clientY
    );
    camCtrl.dist = THREE.MathUtils.clamp(pinchStartCamDist * (pinchStartDist / Math.max(12, curD)), 0.82, 2.55);
  }
}, { passive: true });

function startBiotopeSession() {
  audio.unlock();
  eco.started = true;
  titleOverlay.classList.add("hidden");
  hudLayer.classList.remove("hidden");
  toolBelt.classList.remove("hidden");
  if (mobileBioBar) mobileBioBar.classList.remove("hidden");
  reticleDot.classList.remove("hidden");
  setTool(TOOLS.HAND);
  updateHudAndChemistry();
}

startBtn.addEventListener("click", startBiotopeSession);
timeflowBtn.addEventListener("click", toggleTimeflow);
visualBtn.addEventListener("click", () => {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
  visualBtn.textContent = renderStyle === "midpoly" ? "映像：標準 [V]" : "映像：粗粒子 [V]";
});
notebookBtn.addEventListener("click", () => toggleNotebook());
closeNotebookBtn.addEventListener("click", () => toggleNotebook(false));
toolButtons.forEach((btn) => btn.addEventListener("click", () => setTool(btn.dataset.tool)));

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  rebuildRenderTargets();
});

// --- Continuous Nitrification Chemistry + Medaka Schooling + Shrimp Tug-of-War Simulation ---
const tmpFlow = new THREE.Vector3();

function stepEcologyAndFauna(dt, nowSec) {
  const bioDt = dt * eco.timeScale;

  // 1. Gentle Ladle Pouring (`ちょろちょろ` Oxygenation & Rapid Nitrification Boost!)
  if (eco.isPouringLadle && eco.ladleWaterLevel > 0) {
    eco.pouringHoldSec += dt;
    const used = Math.min(eco.ladleWaterLevel, dt * 0.42);
    eco.ladleWaterLevel -= used;
    eco.nh4 = Math.max(0.01, eco.nh4 - used * 0.22);
    eco.no2 = Math.max(0.01, eco.no2 - used * 0.14);
    eco.siltTurbidity = Math.max(0, eco.siltTurbidity - used * 0.25);
    if (Math.random() < dt * 16.0) {
      const rx = (Math.random() - 0.5) * 0.24;
      const rz = (Math.random() - 0.5) * 0.18;
      spawnSilverBubble(rx, WATER_Y - 0.04, rz, 0.095, 0.9);
      triggerWaterRipple(rx, rz, 0.42);
    }
    if (eco.pouringHoldSec > 0.65) {
      unlockSketch("gentle_ladle");
      recordDiary("石つくばいから汲んだ湧水を竹柄杓から細く長く注ぎ、細かい銀の気泡が赤玉土の隙間へ染み渡った。");
    }
    if (eco.ladleWaterLevel <= 0.01) {
      eco.ladleWaterLevel = 0;
      eco.isPouringLadle = false;
      if (worldProps.ladleWaterDisc) worldProps.ladleWaterDisc.visible = false;
    }
    updateHudAndChemistry();
  }

  // 2. Continuous Real-Time 2-Stage Nitrification (`NH4+ -> NO2- -> NO3- -> Moss Uptake`)
  const calmFactor = 0.65 + (eco.calmPocketPct / 100) * 0.85;
  const nitrosomonasRate = 0.026 * calmFactor * bioDt;
  const nitrobacterRate = 0.030 * calmFactor * bioDt;
  const dNh4 = Math.min(eco.nh4 - 0.015, Math.max(0, nitrosomonasRate));
  eco.nh4 = Math.max(0.015, eco.nh4 + 0.003 * bioDt - dNh4);
  const dNo2 = Math.min(eco.no2 + dNh4 * 0.82 - 0.01, Math.max(0, nitrobacterRate));
  eco.no2 = Math.max(0.010, eco.no2 + dNh4 * 0.82 - dNo2);
  eco.no3 = Math.max(0.18, eco.no3 + dNo2 * 0.85 - 0.034 * bioDt);
  eco.siltTurbidity = Math.max(0, eco.siltTurbidity - dt * 0.085);

  const chemTurbidity = Math.max(0, eco.nh4 - 0.04) * 0.72 + Math.max(0, eco.no2 - 0.03) * 0.55 + eco.siltTurbidity;
  const targetClarity = THREE.MathUtils.clamp(0.95 - chemTurbidity, 0.22, 0.95);
  eco.clarity = THREE.MathUtils.lerp(eco.clarity, targetClarity, Math.min(1.0, dt * 1.8));

  waterSurfaceMat.uniforms.uClarity.value = eco.clarity;
  akadamaUniforms.uClarity.value = eco.clarity;

  // 3. Seamless Living Equilibrium: Moss Photosynthesis Pearling (`光合成の銀気泡`) + Emerald Tree Frog Arrival!
  if (!eco.pearlingUnlocked && eco.started && eco.clarity >= 0.86 && eco.calmPocketPct >= 58) {
    eco.pearlingUnlocked = true;
    unlockSketch("pearling_frog");
    if (worldProps.frog) {
      worldProps.frog.visible = true;
      worldProps.frogState.active = true;
      audio.playFrogKero(worldProps.frog.position);
    }
    recordDiary("水がガラスのように澄み渡り、ハイゴケの葉先から光合成の銀気泡がぷつぷつと昇りはじめた。木枠の角に小さなアマガエルが来ている。");
    showToast("硝化循環が定着して水が澄み渡り、苔から光合成の銀気泡が昇りはじめた。木枠の角にアマガエルが訪れた！", 5.2);
    updateHudAndChemistry();
  }

  if (eco.pearlingUnlocked) {
    eco.pearlingAcc -= dt;
    if (eco.pearlingAcc <= 0) {
      eco.pearlingAcc = 0.28 + Math.random() * 0.35;
      const pc = movablePieces[Math.floor(Math.random() * movablePieces.length)];
      if (pc) {
        spawnSilverBubble(
          pc.obj.position.x + (Math.random() - 0.5) * 0.14,
          WATER_Y - 0.065,
          pc.obj.position.z + (Math.random() - 0.5) * 0.14,
          0.048,
          0.72
        );
      }
    }
    if (worldProps.frog && worldProps.frogState.active) {
      if (worldProps.frogState.diveTimer > 0) {
        worldProps.frogState.diveTimer -= dt;
        if (worldProps.frogState.diveTimer <= 0) worldProps.frog.visible = true;
      } else {
        worldProps.frogState.keroAcc -= dt;
        if (worldProps.frogState.keroAcc <= 0) {
          worldProps.frogState.keroAcc = 6.5 + Math.random() * 5.0;
          worldProps.frogState.throatPulse = 1.0;
          audio.playFrogKero(worldProps.frog.position);
        }
        worldProps.frogState.throatPulse = Math.max(0, worldProps.frogState.throatPulse - dt * 2.8);
        if (worldProps.frogThroat) {
          const s = 1.0 + Math.sin(worldProps.frogState.throatPulse * Math.PI * 2) * 0.55 * worldProps.frogState.throatPulse;
          worldProps.frogThroat.scale.setScalar(Math.max(0.8, s));
        }
      }
    }
  }

  // 4. Update Live Food Pellets & Trigger Neocaridina Shrimp Tug-of-War (`ミナミヌマエビの餌引っ張り合い`)!
  for (let i = foodPellets.length - 1; i >= 0; i--) {
    const fp = foodPellets[i];
    if (fp.eaten) {
      scene.remove(fp.mesh);
      foodPellets.splice(i, 1);
      continue;
    }
    if (!fp.sunk) {
      fp.floatingTime -= dt;
      sampleFlowAt(fp.mesh.position.x, fp.mesh.position.z, tmpFlow);
      fp.mesh.position.x = THREE.MathUtils.clamp(fp.mesh.position.x + tmpFlow.x * dt * 0.55, -0.46, 0.46);
      fp.mesh.position.z = THREE.MathUtils.clamp(fp.mesh.position.z + tmpFlow.z * dt * 0.55, -0.29, 0.29);
      if (fp.floatingTime <= 0) {
        const floorY = sampleBedHeight(fp.mesh.position.x, fp.mesh.position.z) + 0.012;
        fp.mesh.position.y -= dt * 0.065;
        if (fp.mesh.position.y <= floorY) {
          fp.mesh.position.y = floorY;
          fp.sunk = true;
          // `@kengo700` *Bee Shrimp Aquarium* Emergent Ecology:
          // If 2+ sunk pellets cluster (or tugOfWar is already active), ALL 4 shrimp converge into a wiggling `"エビ団子"` (`Shrimp Ball`)!
          const sunkCount = foodPellets.filter((p) => p.sunk && !p.eaten).length;
          if ((sunkCount >= 2 || tugOfWar.active) && shrimpAgents.length >= 4) {
            tugOfWar.active = true;
            tugOfWar.shrimpBall = true;
            tugOfWar.timer = 3.4;
            tugOfWar.pellet = fp;
            tugOfWar.center.copy(fp.mesh.position);
            fp.claimedByTug = true;
          } else if (!tugOfWar.active && shrimpAgents.length >= 2) {
            tugOfWar.active = true;
            tugOfWar.shrimpBall = false;
            tugOfWar.timer = 2.6;
            tugOfWar.pellet = fp;
            tugOfWar.shrimpA = shrimpAgents[0];
            tugOfWar.shrimpB = shrimpAgents[1];
            tugOfWar.center.copy(fp.mesh.position);
            fp.claimedByTug = true;
          }
        }
      }
    }
  }

  // Step 2-Shrimp Tug-of-War OR 4-Shrimp `"エビ団子"` (`Shrimp Ball`) Drama!
  if (tugOfWar.active && tugOfWar.pellet) {
    tugOfWar.timer -= dt;
    const c = tugOfWar.center;
    if (tugOfWar.shrimpBall) {
      const wob = Math.sin((3.4 - tugOfWar.timer) * 14.0) * 0.006;
      tugOfWar.pellet.mesh.position.set(c.x + wob, c.y + 0.009, c.z - wob);
      for (let si = 0; si < shrimpAgents.length; si++) {
        const ang = (si / shrimpAgents.length) * Math.PI * 2 + Math.sin(nowSec * 6.5 + si) * 0.18;
        const rad = 0.020 + Math.sin(nowSec * 12.0 + si * 1.7) * 0.004;
        const sx = c.x + Math.cos(ang) * rad;
        const sz = c.z + Math.sin(ang) * rad;
        shrimpAgents[si].pos.lerp(new THREE.Vector3(sx, c.y + 0.007 + (si % 2) * 0.005, sz), Math.min(1, dt * 8));
        shrimpAgents[si].obj.rotation.y = Math.atan2(c.x - sx, c.z - sz);
      }
      if (tugOfWar.timer <= 0) {
        for (const p of foodPellets) {
          if (p.sunk) p.eaten = true;
        }
        shrimpAgents[0].backJumpTimer = 0.55;
        tugOfWar.active = false;
        tugOfWar.shrimpBall = false;
        unlockSketch("shrimp_tug");
        recordDiary("餌を続けて落としたら、トロ舟じゅうのミナミヌマエビがわらわらと集まって可愛い『エビ団子』ができた！");
        showToast("トロ舟のミナミヌマエビたちが一斉に群がり、わらわらと動く『エビ団子』ができた！");
      }
    } else {
      const tugOsc = Math.sin((2.6 - tugOfWar.timer) * 11.5) * 0.014;
      tugOfWar.pellet.mesh.position.set(c.x + tugOsc, c.y + 0.008, c.z);
      tugOfWar.shrimpA.pos.lerp(new THREE.Vector3(c.x - 0.022 + tugOsc, c.y + 0.006, c.z), Math.min(1, dt * 9));
      tugOfWar.shrimpB.pos.lerp(new THREE.Vector3(c.x + 0.022 + tugOsc, c.y + 0.006, c.z), Math.min(1, dt * 9));
      tugOfWar.shrimpA.obj.rotation.y = Math.PI * 0.5;
      tugOfWar.shrimpB.obj.rotation.y = -Math.PI * 0.5;

      if (tugOfWar.timer <= 0) {
        tugOfWar.pellet.eaten = true;
        tugOfWar.shrimpA.backJumpTimer = 0.55; // Winner snaps tail fan backward!
        tugOfWar.active = false;
        unlockSketch("shrimp_tug");
        recordDiary("沈んだ餌を2匹のミナミヌマエビが左右から掴んでツンツン引っ張り合い、勝った1匹が尾扇を弾いて後ろへ跳び去った！");
        showToast("2匹のミナミヌマエビが餌をツンツン引っ張り合い、勝った方がピョイッと後ろ飛びで持ち去った！");
      }
    }
  }

  for (let i = 0; i < shrimpAgents.length; i++) {
    const sh = shrimpAgents[i];
    if (tugOfWar.active && (tugOfWar.shrimpBall || sh === tugOfWar.shrimpA || sh === tugOfWar.shrimpB)) continue;
    if (sh.backJumpTimer > 0) {
      sh.backJumpTimer -= dt;
      sh.pos.x = THREE.MathUtils.clamp(sh.pos.x - dt * 0.22, -0.45, 0.45);
      sh.pos.y = sampleBedHeight(sh.pos.x, sh.pos.z) + 0.015 + Math.sin(sh.backJumpTimer * Math.PI / 0.55) * 0.038;
    } else {
      const gx = sh.homeX + Math.sin(nowSec * 0.45 + i * 2.1) * 0.045;
      const gz = sh.homeZ + Math.cos(nowSec * 0.38 + i * 1.7) * 0.040;
      sh.pos.x += (gx - sh.pos.x) * dt * 1.2;
      sh.pos.z += (gz - sh.pos.z) * dt * 1.2;
      sh.pos.y = sampleBedHeight(sh.pos.x, sh.pos.z) + 0.012;
      sh.obj.rotation.y = Math.atan2(gx - sh.pos.x, gz - sh.pos.z);
    }
  }

  // 5. Step 10 Wild Black Medaka (`クロメダカ`) + Real Projected Floor Shadows (`cover_biotope.jpg` bottom-center!)
  eco.fishPanicTimer = Math.max(0, eco.fishPanicTimer - dt);
  const floatFood = foodPellets.find((p) => !p.sunk && !p.eaten);
  const driftwoodPiece = movablePieces.find((p) => p.isDriftwood) || movablePieces[0];

  for (let i = 0; i < medakaAgents.length; i++) {
    const f = medakaAgents[i];
    f.nipCooldown = Math.max(0, f.nipCooldown - dt);
    const spdHere = sampleFlowAt(f.pos.x, f.pos.z, tmpFlow);

    let goalX = -0.06 + Math.sin(nowSec * 0.55 + i * 0.9) * 0.16;
    let goalZ = 0.17 + Math.cos(nowSec * 0.48 + i * 1.1) * 0.10;
    let goalY = WATER_Y - 0.055 - (i % 3) * 0.022;
    let swimSpd = 0.18;

    if (eco.fishPanicTimer > 0 && driftwoodPiece) {
      // Panic-hide underneath the moss driftwood!
      goalX = driftwoodPiece.obj.position.x + ((i % 3) - 1) * 0.035;
      goalZ = driftwoodPiece.obj.position.z + ((i % 2) - 0.5) * 0.035;
      goalY = sampleBedHeight(goalX, goalZ) + 0.022;
      swimSpd = 0.72;
    } else if (floatFood && i < 4 && f.nipCooldown <= 0) {
      // Converge on floating food speck (`ぱちゃっ！`)
      goalX = floatFood.mesh.position.x;
      goalZ = floatFood.mesh.position.z;
      goalY = WATER_Y - 0.012;
      swimSpd = 0.42;
      if (Math.hypot(f.pos.x - goalX, f.pos.z - goalZ) < 0.028) {
        floatFood.eaten = true;
        f.nipCooldown = 1.6;
        audio.playMedakaNip(f.pos);
        triggerWaterRipple(goalX, goalZ, 0.95);
        unlockSketch("medaka_ripple");
        recordDiary("水面に落とした一滴の餌にクロメダカが素早く浮上し、「ぱちゃっ」と小さな波紋を広げた。");
      }
    } else if (i === 9 && Math.sin(nowSec * 0.25) > 0.55) {
      // Playful stream-surfing medaka riding near the bamboo spout inflow!
      goalX = eco.spoutHitXZ.x + 0.10;
      goalZ = eco.spoutHitXZ.y + 0.09;
      swimSpd = 0.34;
    }

    // Avoid colliding through emergent Seiryu stone cores
    for (const pc of movablePieces) {
      if (pc.isDriftwood) continue;
      const dx = f.pos.x - pc.obj.position.x;
      const dz = f.pos.z - pc.obj.position.z;
      const dist = Math.hypot(dx, dz);
      const minR = Math.max(pc.rx, pc.rz) * 0.78;
      if (dist < minR && dist > 0.001) {
        goalX = pc.obj.position.x + (dx / dist) * (minR + 0.05);
        goalZ = pc.obj.position.z + (dz / dist) * (minR + 0.05);
      }
    }

    const dx = goalX - f.pos.x;
    const dz = goalZ - f.pos.z;
    const dLen = Math.hypot(dx, dz) || 1.0;
    const step = Math.min(dLen, swimSpd * dt);
    f.pos.x = THREE.MathUtils.clamp(f.pos.x + (dx / dLen) * step + tmpFlow.x * dt * 0.35, -0.46, 0.46);
    f.pos.z = THREE.MathUtils.clamp(f.pos.z + (dz / dLen) * step + tmpFlow.z * dt * 0.35, -0.29, 0.29);
    const bedY = sampleBedHeight(f.pos.x, f.pos.z) + 0.018;
    f.pos.y = Math.max(bedY, f.pos.y + (goalY - f.pos.y) * Math.min(1, dt * 4.5));

    const targetYaw = Math.atan2(dx, dz);
    let dYaw = targetYaw - f.yaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    f.yaw += dYaw * Math.min(1, dt * 7.0);

    // Traveling-wave caudal tail wiggle proportional to swim speed + current
    const tailWiggle = Math.sin(nowSec * (11.0 + spdHere * 35.0) + f.phase) * 0.11;
    f.obj.rotation.set(0, f.yaw + Math.PI + tailWiggle, 0);

    // Project crisp sunlight-offset fish shadow onto the granular Akadama floor (`cover_biotope.jpg` hallmark!)
    const waterCol = Math.max(0.01, f.pos.y - bedY);
    const shX = THREE.MathUtils.clamp(f.pos.x + 0.38 * waterCol, -0.49, 0.49);
    const shZ = THREE.MathUtils.clamp(f.pos.z - 0.30 * waterCol, -0.31, 0.31);
    dummyObj.position.set(shX, sampleBedHeight(shX, shZ) + 0.0035, shZ);
    dummyObj.rotation.set(0, f.yaw + Math.PI * 0.5, 0);
    dummyObj.scale.setScalar(eco.fishPanicTimer > 0 ? 0.4 : 1.0);
    dummyObj.updateMatrix();
    medakaShadowInst.setMatrixAt(i, dummyObj.matrix);
  }
  medakaShadowInst.instanceMatrix.needsUpdate = true;
  medakaShadowMat.opacity = THREE.MathUtils.lerp(0.10, 0.52, eco.clarity);

  // 6. Bob Floating Frogbit Leaves & Step Rising Silver Bubbles
  for (const lf of frogbitLeaves) {
    lf.grp.position.y = WATER_Y + 0.0015 + Math.sin(nowSec * 2.1 + lf.phase) * 0.0014;
    lf.grp.position.x = lf.homeX + Math.sin(nowSec * 0.45 + lf.phase) * 0.008;
    lf.grp.position.z = lf.homeZ + Math.cos(nowSec * 0.38 + lf.phase) * 0.008;
  }

  for (const b of bubbleParticles) {
    if (b.life <= 0) continue;
    b.life -= dt;
    b.mesh.position.y += b.vy * dt;
    b.mesh.position.x += Math.sin(nowSec * 7.0 + b.wobble) * 0.006 * dt;
    if (b.mesh.position.y >= WATER_Y || b.life <= 0) {
      if (b.mesh.position.y >= WATER_Y && Math.random() < 0.25) {
        triggerWaterRipple(b.mesh.position.x, b.mesh.position.z, 0.22);
      }
      b.life = 0;
      b.mesh.visible = false;
    }
  }

  // Continuously spray tiny bubbles under the bamboo spout impact
  if (Math.random() < dt * 14.0 * eco.spoutFlowRate) {
    spawnSilverBubble(
      eco.spoutHitXZ.x + (Math.random() - 0.5) * 0.05,
      WATER_Y - 0.05 - Math.random() * 0.05,
      eco.spoutHitXZ.y + (Math.random() - 0.5) * 0.05,
      0.11,
      0.85
    );
  }
}

const camFwd = new THREE.Vector3();
function stepCameraAndHints(dt, nowSec) {
  if (AUDIT_MODE === "cover_pose") return;

  // WASD gentle courtyard walk / pan around the veranda & basin
  let mx = 0, mz = 0;
  if (heldKeys.has("KeyW") || heldKeys.has("ArrowUp")) mz -= 1;
  if (heldKeys.has("KeyS") || heldKeys.has("ArrowDown")) mz += 1;
  if (heldKeys.has("KeyA") || heldKeys.has("ArrowLeft")) mx -= 1;
  if (heldKeys.has("KeyD") || heldKeys.has("ArrowRight")) mx += 1;
  if (mx !== 0 || mz !== 0) {
    const sy = Math.sin(camCtrl.yaw), cy = Math.cos(camCtrl.yaw);
    camCtrl.target.x = THREE.MathUtils.clamp(camCtrl.target.x + (mx * cy + mz * sy) * dt * 0.75, -0.55, 0.65);
    camCtrl.target.z = THREE.MathUtils.clamp(camCtrl.target.z + (-mx * sy + mz * cy) * dt * 0.75, -0.45, 0.55);
  }

  const effDist = camCtrl.macroLean ? 0.84 : camCtrl.dist;
  const effPitch = camCtrl.macroLean ? 0.66 : camCtrl.pitch;
  const horiz = Math.cos(effPitch) * effDist;
  camera.position.set(
    camCtrl.target.x + Math.sin(camCtrl.yaw) * horiz,
    camCtrl.target.y + Math.sin(effPitch) * effDist,
    camCtrl.target.z + Math.cos(camCtrl.yaw) * horiz
  );
  camera.lookAt(camCtrl.target);

  camera.getWorldDirection(camFwd);
  audio.core.updateListener(camera.position, camFwd, { x: 0, y: 1, z: 0 });
  audio.update(dt, eco.spoutFlowRate);

  // Subtle handheld tool bob & pouring tilt
  const pourTilt = eco.isPouringLadle ? -0.58 : 0.0;
  worldProps.handGroup.position.set(0.24, -0.19 + Math.sin(nowSec * 2.0) * 0.004, -0.46);
  if (worldProps.handLadle) worldProps.handLadle.rotation.x = 0.25 + pourTilt;

  // Contextual whisper caption under cursor (only after pointer moves so center basin view stays clean on launch!)
  if (eco.started && !eco.notebookOpen && pointerMovedOnce) {
    const hit = pickInteractive(null);
    if (hit) {
      reticleDot.classList.add("interactive");
      const map = {
        movable_piece: hit.piece ? `${hit.piece.label}（ドラッグで移動 ／ ホイール・Q/Eで角度回転）` : "",
        bamboo_spout: "苔むした竹筧（左右ドラッグで湧水の注ぎ角度を調整）",
        tsukubai: "石つくばい（竹柄杓［3］クリックで冷たい湧水を汲む）",
        ladle_dish: "青磁小皿と通し柄の竹柄杓（クリックで手に取って湧水を汲む）",
        akadama_bed: "多孔質の赤玉土（コテ［2］ドラッグで浅瀬を盛る ／ Shiftで深場を掘る）",
        water_surface:
          eco.activeTool === TOOLS.LADLE
            ? "湧水トロ舟の水面（長押しでそっと酸素注水 ／ 素早くダブルクリックでドバッと注ぐ）"
            : eco.activeTool === TOOLS.DROPPER
            ? "湧水トロ舟の水面（クリックで活き餌を一滴落とす）"
            : "湧水トロ舟の水面（［C］で水面を間近に覗き込む）",
        tree_frog: "ニホンアマガエル（クリックで声を聞く）",
      };
      focusWhisper.textContent = map[hit.tag] || "";
      focusWhisper.classList.toggle("hidden", !focusWhisper.textContent);
    } else {
      reticleDot.classList.remove("interactive");
      focusWhisper.classList.add("hidden");
    }
  }
}

function renderFrame() {
  const rt = renderStyle === "lowpoly" ? lowPolyRT : mainRT;
  if (rt) {
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    postMat.uniforms.tDiffuse.value = rt.texture;
    postMat.uniforms.uRes.value.set(rt.width, rt.height);
    postMat.uniforms.uLowPoly.value = renderStyle === "lowpoly" ? 1.0 : 0.0;
    renderer.render(postScene, postCam);
  } else {
    renderer.render(scene, camera);
  }
}

// --- Boot, Cover-Pose Framing Audit & Full Interactive v2.0 E2E Verification (`?e2e_biotope=1`) ---
(async function boot() {
  await loadCourtyardAssets();

  if (RUN_E2E) {
    startBiotopeSession();
    const assetsLoaded = Boolean(worldProps.basin && worldProps.veranda && worldProps.tsukubai && movablePieces.length === 4);

    // 1. Test Causal Ammonia Cloudiness on Overfeeding before Nitrification!
    for (let k = 0; k < 6; k++) spawnFoodDrop(-0.08 + k * 0.04, 0.14);
    for (let k = 0; k < 8; k++) stepEcologyAndFauna(0.1, k * 0.1);
    const overfeedClouded = eco.nh4 > 0.62;

    // 2. Test Direct Stone Drag & Angle Rotation -> Leeward Calm-Pocket >= 58% (`stone_eddy`)!
    movePieceTo(movablePieces[0], -0.14, -0.10);
    rotatePiece(movablePieces[0], 0.55);
    movePieceTo(movablePieces[1], -0.26, 0.08);
    rotatePiece(movablePieces[1], -0.45);

    // 3. Test Direct Akadama Trowel Sculpting (`medaka_ripple`)
    sculptAkadamaAt(-0.10, -0.18, false);
    sculptAkadamaAt(0.05, 0.16, true);

    // 4. Test Hard Ladle Dump -> Medaka Panic-Hide under Driftwood (`fishPanicTimer > 0`), then Gentle Ladle Oxygen Pour (`gentle_ladle`)!
    scoopWaterIntoLadle();
    dumpLadleHard(0.0, 0.05);
    const fishPanickedOnHardDump = eco.fishPanicTimer > 0;
    for (let k = 0; k < 25; k++) stepEcologyAndFauna(0.15, 1.0 + k * 0.15);

    scoopWaterIntoLadle();
    eco.isPouringLadle = true;
    for (let k = 0; k < 14; k++) stepEcologyAndFauna(0.12, 5.0 + k * 0.12);
    eco.isPouringLadle = false;

    // 5. Test Shrimp Tug-of-War (`shrimp_tug`) & Medaka Surface Nip
    spawnFoodDrop(0.16, 0.12);
    for (let k = 0; k < 50; k++) stepEcologyAndFauna(0.12, 7.0 + k * 0.12);

    // 6. Test Nitrification Maturation -> Crystal Clarity >= 0.86, Photosynthesis Pearling & Emerald Tree Frog Arrival (`pearling_frog`)!
    eco.timeScale = 6.0;
    for (let k = 0; k < 90; k++) stepEcologyAndFauna(0.15, 14.0 + k * 0.15);

    renderFrame();
    const zeroCheatButtons = !document.getElementById("qa-stone-btn") && !document.getElementById("qa-day-btn");
    document.body.dataset.biotopeAuditJson = JSON.stringify({
      assets_loaded: assetsLoaded,
      overfeed_ammonia_enforced: overfeedClouded,
      fish_panic_on_hard_dump: fishPanickedOnHardDump,
      calm_pocket_pct: eco.calmPocketPct,
      final_clarity: Number(eco.clarity.toFixed(3)),
      pearling_and_frog_reached: eco.pearlingUnlocked && Boolean(worldProps.frog && worldProps.frog.visible),
      sketches_unlocked: eco.unlockedSketches.size,
      zero_cheat_buttons: zeroCheatButtons,
      shader_errors: shaderErrors,
      passed:
        assetsLoaded &&
        overfeedClouded &&
        fishPanickedOnHardDump &&
        eco.calmPocketPct >= 58 &&
        eco.clarity >= 0.86 &&
        eco.pearlingUnlocked &&
        eco.unlockedSketches.size >= 5 &&
        zeroCheatButtons &&
        shaderErrors.length === 0,
    });
  } else if (AUDIT_MODE === "playing") {
    startBiotopeSession();
    eco.nh4 = 0.03;
    eco.no2 = 0.015;
    eco.clarity = 0.92;
    eco.pearlingUnlocked = true;
    if (worldProps.frog) {
      worldProps.frog.visible = true;
      worldProps.frogState.active = true;
    }
    triggerWaterRipple(-0.30, -0.20, 1.0);
    triggerWaterRipple(-0.08, 0.16, 0.65);
    updateHudAndChemistry();
  } else if (AUDIT_MODE === "cover_pose") {
    // 1:1 Matched Overhead 3/4 Diagonal Framing against `site/assets/covers/cover_biotope.jpg`!
    titleOverlay.classList.add("hidden");
    hudLayer.classList.add("hidden");
    toolBelt.classList.add("hidden");
    toastBanner.classList.add("hidden");
    worldProps.handGroup.visible = false;
    eco.nh4 = 0.025;
    eco.no2 = 0.012;
    eco.clarity = 0.93;
    triggerWaterRipple(-0.31, -0.21, 1.1);
    camera.fov = 43;
    camera.updateProjectionMatrix();
    camera.position.set(-0.56, 1.62, 1.18);
    camera.lookAt(0.06, 0.16, -0.04);
  }

  let last = performance.now();
  function tick(now) {
    const dt = FREEZE_FRAME ? 0.0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    clockState.nowSec = now / 1000;
    waterSurfaceMat.uniforms.uTime.value = clockState.nowSec;
    akadamaUniforms.uTime.value = clockState.nowSec;
    postMat.uniforms.uTime.value = clockState.nowSec;
    if (!FREEZE_FRAME) {
      stepEcologyAndFauna(dt, clockState.nowSec);
      stepCameraAndHints(dt, clockState.nowSec);
    }
    renderFrame();
    requestAnimationFrame(tick);
  }

  clockState.nowSec = 1.4;
  waterSurfaceMat.uniforms.uTime.value = 1.4;
  akadamaUniforms.uTime.value = 1.4;
  stepEcologyAndFauna(0.05, 1.4);
  stepCameraAndHints(0.016, 1.4);
  if (AUDIT_MODE === "cover_pose") {
    camera.position.set(-0.56, 1.62, 1.18);
    camera.lookAt(0.06, 0.16, -0.04);
  }
  renderFrame();
  requestAnimationFrame(tick);
})();
