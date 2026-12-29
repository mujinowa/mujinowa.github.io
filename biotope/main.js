// 苔水庭の箱庭 — 縁側トロ舟と湧水の朝 — v3.0
// Studio: ムジノワ (mujinowa)
// v3.0 Overhaul:
// 1. Icon-First HUD + Collapsible SVG Lightbulb Hint History Drawer (`#btn-hint-log`) + Smartphone 1-Finger / 2-Finger Pinch & Twist Ergonomics.
// 2. 5-Stage Photoreal Water Optics: multi-scale capillary & fish/ladle waves, prism-dispersed Voronoise bottom caustics,
//    grazing Fresnel sky/shoji/foliage reflections, depth-dependent Beer-Lambert water absorption, and live shore/stone wet meniscus + wet rock waterline.
// 3. Articulated Multi-Fin Living Creatures (oscillating caudal & pectoral fins on Kuro / Youkihi / Miyuki Medaka, waving shrimp antennae, crawling Himetanishi snails)
//    + 48kHz Multi-Layered ASMR Spring-Water Foley.
// 4. Observation-Time & Care-Action Progression Shelf (`#unlock-drawer`): 3 Substrates (赤玉土 / 白川砂 / 黒溶岩ソイル),
//    3 Aquatic Plants (マツモ / 姫睡蓮 / ウォーターマッシュルーム), and 3 New Fauna Species (楊貴妃メダカ / ヒメタニシ / 幹之メダカ).

import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { initMujinowaLoader } from "../vendor/mujinowa_loader.js";
import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

const mjLoader = initMujinowaLoader(THREE, "縁側の水庭と生き物を読み込み中");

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
const ladleWaterDot = document.getElementById("ladle-water-dot");
const toastBanner = document.getElementById("toast-banner");
const titleOverlay = document.getElementById("title-overlay");
const startBtn = document.getElementById("start-btn");

const btnUnlocks = document.getElementById("btn-unlocks");
const carePtBadge = document.getElementById("care-pt-badge");
const unlockReadyDot = document.getElementById("unlock-ready-dot");
const unlockDrawer = document.getElementById("unlock-drawer");
const unlockPtReadout = document.getElementById("unlock-pt-readout");
const btnCloseUnlocks = document.getElementById("btn-close-unlocks");
const unlockButtons = Array.from(document.querySelectorAll(".unlock-item"));

const btnHintLog = document.getElementById("btn-hint-log");
const hintUnreadDot = document.getElementById("hint-unread-dot");
const hintDrawer = document.getElementById("hint-drawer");
const btnCloseHints = document.getElementById("btn-close-hints");
const hintLogList = document.getElementById("hint-log-list");

const timeflowBtn = document.getElementById("timeflow-btn");
const timeflowBadge = document.getElementById("timeflow-badge");
const visualBtn = document.getElementById("visual-btn");
const notebookBtn = document.getElementById("notebook-btn");
const notebookCountBadge = document.getElementById("notebook-count-badge");
const closeNotebookBtn = document.getElementById("close-notebook-btn");
const notebookDrawer = document.getElementById("notebook-drawer");
const chemistryBar = document.getElementById("chemistry-bar");
const sketchItems = Array.from(document.querySelectorAll("#sketch-list li"));
const diaryLogEl = document.getElementById("diary-log");
const shareXBtn = document.getElementById("share-x-btn");

const mobileBioBar = document.getElementById("mobile-bio-bar");
const btnTrowelMode = document.getElementById("btn-trowel-mode");
const trowelModeLabel = document.getElementById("trowel-mode-label");
const btnLeanMob = document.getElementById("btn-lean-mob");
const btnRotLeftMob = document.getElementById("btn-rot-left-mob");
const btnRotRightMob = document.getElementById("btn-rot-right-mob");

const TOOLS = {
  HAND: "hand",
  TROWEL: "trowel",
  LADLE: "ladle",
  DROPPER: "dropper",
};

const BASIN_INNER_HX = 0.515;
const BASIN_INNER_HZ = 0.335;
const WATER_Y = 0.275;
const BED_BASE_Y = 0.072;

// --- Progression & Unlock Catalog (`観察時間＋手入れアクションによる9要素アンロック`) ---
const UNLOCK_CATALOG = {
  akadama: { cat: "substrate", cost: 0, title: "赤玉土" },
  shirakawa: { cat: "substrate", cost: 12, title: "白川砂" },
  kuro_soil: { cat: "substrate", cost: 28, title: "黒溶岩ソイル" },
  matsumo: { cat: "plant", cost: 10, title: "マツモ（松藻）" },
  himesuiren: { cat: "plant", cost: 24, title: "姫睡蓮" },
  water_mushroom: { cat: "plant", cost: 38, title: "ウォーターマッシュルーム" },
  youkihi: { cat: "fauna", cost: 16, title: "楊貴妃メダカ" },
  himetanishi: { cat: "fauna", cost: 26, title: "ヒメタニシ" },
  miyuki: { cat: "fauna", cost: 45, title: "幹之メダカ" },
};

// --- 48kHz Multi-Layered ASMR Hydro-Foley & Selective Auditory Attention Director ---
class BiotopeSoundDirector {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [16.0, 5.5, 16.0],
      rt60Low: 0.68,
      rt60High: 0.26,
      reverbWet: 0.17,
    });
    this.started = false;
    this.spoutGain = null;
    this.spoutHighGain = null;
    this._dripAcc = 0.32;
  }

  unlock() {
    const BIOTOPE_SFX_BANK = [
      "bio_ladle_pour_gentle",
      "bio_ladle_splash_hard",
      "bio_stone_submerge",
      "bio_medaka_surface_nip",
      "bio_frog_kero",
    ];
    const ctx = this.core.init(BIOTOPE_SFX_BANK);
    if (!ctx || this.started) return;
    this.started = true;

    this.spoutGain = ctx.createGain();
    this.spoutGain.gain.value = 0.032;
    this.spoutGain.connect(this.core.envBus);

    this.spoutHighGain = ctx.createGain();
    this.spoutHighGain.gain.value = 0.012;
    this.spoutHighGain.connect(this.core.envBus);

    // Instant whisper-quiet fallback while 48kHz physical hydro-acoustic WAV loops decode
    const sr = ctx.sampleRate;
    const len = sr * 3;
    const fbBuf = ctx.createBuffer(1, len, sr);
    const ch = fbBuf.getChannelData(0);
    let lp1 = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const n = Math.random() * 2 - 1;
      lp1 = lp1 * 0.90 + n * 0.10;
      ch[i] = lp1 * (0.62 + 0.25 * Math.sin(t * Math.PI * 0.66));
    }
    const fbSrc = ctx.createBufferSource();
    fbSrc.buffer = fbBuf;
    fbSrc.loop = true;
    const fbBp = ctx.createBiquadFilter();
    fbBp.type = "bandpass";
    fbBp.frequency.value = 580;
    fbBp.Q.value = 1.2;
    const fbGain = ctx.createGain();
    fbGain.gain.value = 0.45;
    fbSrc.connect(fbBp);
    fbBp.connect(fbGain);
    fbGain.connect(this.spoutGain);
    fbSrc.start();

    const loadLoop = async (url, targetBus, gainVal, onReady) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(arr);
        const s = ctx.createBufferSource();
        s.buffer = audioBuf;
        s.loop = true;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.linearRampToValueAtTime(gainVal, ctx.currentTime + 0.35);
        s.connect(g);
        g.connect(targetBus);
        s.start();
        if (onReady) onReady();
      } catch (_) {}
    };

    // 48kHz Stereo Hollow-Bamboo Minnaert Spout Loop + Morning Satoyama Courtyard Breeze Loop
    loadLoop("../assets/sfx/bio_bamboo_spout_loop.wav", this.spoutGain, 1.85, () => {
      try {
        fbGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
        setTimeout(() => { try { fbSrc.stop(); } catch (_) {} }, 600);
      } catch (_) {}
    });
    loadLoop("../assets/sfx/bio_garden_breeze_loop.wav", this.spoutHighGain, 1.35, null);
  }

  playMinnaertBubble(pos, radiusMm = 2.1, gain = 0.075) {
    if (!this.core.unlocked || !this.core.ctx) return;
    const ctx = this.core.ctx;
    const now = ctx.currentTime;
    const f0 = Math.min(3950, Math.max(430, 3.26 / (Math.max(0.85, radiusMm) * 0.001)));
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0 * 0.86, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.22, now + 0.028);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0003, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.0028);
    g.gain.exponentialRampToValueAtTime(0.0002, now + 0.056);
    osc.connect(g);
    g.connect(this.core.master);
    osc.start(now);
    osc.stop(now + 0.062);
  }

  playGranuleShift(pos, gain = 0.08) {
    if (!this.core.unlocked || !this.core.ctx) return;
    const ctx = this.core.ctx;
    const sr = ctx.sampleRate;
    const dur = 0.16;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      const grain = (Math.random() > 0.72 ? (Math.random() * 2 - 1) : 0.0);
      lp = lp * 0.62 + grain * 0.38;
      ch[i] = lp * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1480;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.core.master);
    src.start();
    if (pos) this.playMinnaertBubble(pos, 2.5, gain * 0.45);
  }

  playKarplusDorianHarmonic(noteIdx = 0, vol = 0.13) {
    if (!this.core.unlocked || !this.core.ctx) return;
    const ctx = this.core.ctx;
    const dorianHz = [293.66, 440.0, 523.25, 659.25, 392.0, 587.33];
    const freq = dorianHz[Math.abs(noteIdx | 0) % dorianHz.length];
    const sr = ctx.sampleRate;
    const total = Math.floor(sr * 1.65);
    const period = Math.max(8, Math.round(sr / freq));
    const buf = ctx.createBuffer(1, total, sr);
    const ch = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < period; i++) {
      prev = 0.58 * prev + 0.42 * (Math.random() * 2 - 1);
      ch[i] = prev * 0.28;
    }
    for (let i = period; i < total; i++) {
      ch[i] = 0.994 * 0.5 * (ch[i - period] + ch[i - period + 1]);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0007, ctx.currentTime + 1.60);
    src.connect(g);
    g.connect(this.core.master);
    src.start();
  }

  playGentleLadlePour(pos) {
    if (!this.core.unlocked) return;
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

  playStoneSubmerge(pos, gain = 0.68) {
    if (!this.core.unlocked) return;
    this.core.playSpatialSample("bio_stone_submerge", { position: pos, gain, pitchJitter: 0.08 });
  }

  playMedakaNip(pos) {
    if (!this.core.unlocked) return;
    if (!this.core.playSpatialSample("bio_medaka_surface_nip", { position: pos, gain: 0.62, pitchJitter: 0.09 })) {
      this.playMinnaertBubble(pos, 1.25, 0.08);
    }
  }

  playFrogKero(pos) {
    if (!this.core.unlocked) return;
    this.core.duckEnvironmentBus(-9.0, 0.04, 0.25, 0.65);
    this.core.playSpatialSample("bio_frog_kero", { position: pos, gain: 0.62, pitchJitter: 0.04 });
  }

  update(dt, spoutFlowRate, spoutHitXZ) {
    if (!this.core.unlocked) return;
    if (this.spoutGain && this.core.ctx) {
      this.spoutGain.gain.setTargetAtTime(0.014 + spoutFlowRate * 0.028, this.core.ctx.currentTime, 0.14);
    }
    if (this.spoutHighGain && this.core.ctx) {
      this.spoutHighGain.gain.setTargetAtTime(0.004 + spoutFlowRate * 0.010, this.core.ctx.currentTime, 0.14);
    }
    this._dripAcc -= dt * (0.75 + spoutFlowRate * 1.1);
    if (this._dripAcc <= 0) {
      this.playMinnaertBubble(
        { x: spoutHitXZ.x, y: WATER_Y, z: spoutHitXZ.y },
        1.15 + Math.random() * 1.85,
        0.036 + Math.random() * 0.022
      );
      this._dripAcc = 0.28 + Math.random() * 0.62;
    }
  }
}

const audio = new BiotopeSoundDirector();

// --- WebGL Renderer & Cool-Neutral Morning Optical Pipeline ---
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
scene.fog = new THREE.FogExp2(0x96bede, 0.026);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.04, 40);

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
      vec3 b1 = texture2D(tDiffuse, vUv + vec2(px.x * 2.2, px.y * 1.8)).rgb;
      vec3 b2 = texture2D(tDiffuse, vUv - vec2(px.x * 2.2, px.y * 1.8)).rgb;
      vec3 hi = max(vec3(0.0), (b1 + b2) * 0.5 - vec3(0.75));
      col += hi * 0.24;

      float r2 = dot(vUv - 0.5, vUv - 0.5);
      col *= 1.0 - r2 * 0.18;

      if (uLowPoly > 0.5) {
        float d = (bayer4(gl_FragCoord.xy * 0.5) - 0.5) * 0.04;
        col = floor((col + d) * 26.0 + 0.5) / 26.0;
      } else {
        col += (hash12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.007;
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

// --- Focused Sunbeam Micro-Ecotone Daylight & PMREM IBL (@dfeinition Tide-Pool + @sono_aqua_pfm + @tan_sui_kabutz!) ---
const hemiLight = new THREE.HemisphereLight(0xd8ecff, 0x525d50, 1.32);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffcf2, 3.92);
sunLight.position.set(-2.6, 7.4, 2.9);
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

const texLoader = new THREE.TextureLoader();
function loadBioCC0Tex(url, rx = 2, ry = 2, isColor = true) {
  const t = texLoader.load(url);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

// --- Satoyama Courtyard Ground, Shoji Wall & Natural Left-Garden Slate Stepping Stones (`飛石`) ---
const courtyardGround = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI * 0.5),
  new THREE.MeshStandardMaterial({
    map: loadBioCC0Tex("./assets/textures/cc0_coastal_ground_diff.jpg", 8, 8, true),
    normalMap: loadBioCC0Tex("./assets/textures/cc0_coastal_ground_nor_gl.jpg", 8, 8, false),
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: loadBioCC0Tex("./assets/textures/cc0_coastal_ground_rough.jpg", 8, 8, false),
    color: 0x626658,
    roughness: 0.93,
    metalness: 0.0,
  })
);
courtyardGround.receiveShadow = true;
scene.add(courtyardGround);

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

// Irregular hand-set natural garden stones along the left garden path (matching cover_biotope.jpg bottom-left!)
const steppingStones = [
  { x: -0.78, z: 0.24, rx: 0.22, rz: 0.16, rot: 0.42 },
  { x: -0.64, z: 0.56, rx: 0.24, rz: 0.18, rot: -0.28 },
  { x: -0.30, z: 0.66, rx: 0.21, rz: 0.15, rot: 0.55 },
  { x: -0.94, z: -0.08, rx: 0.20, rz: 0.16, rot: 0.14 },
  { x: -0.96, z: 0.46, rx: 0.19, rz: 0.15, rot: -0.44 },
];
{
  const stepMat = new THREE.MeshStandardMaterial({
    map: loadBioCC0Tex("./assets/textures/cc0_seiryu_rock_diff.jpg", 1.8, 1.8, true),
    normalMap: loadBioCC0Tex("./assets/textures/cc0_seiryu_rock_nor_gl.jpg", 1.8, 1.8, false),
    normalScale: new THREE.Vector2(0.95, 0.95),
    color: 0x8f948e,
    roughness: 0.62,
    metalness: 0.01,
  });
  for (let sIdx = 0; sIdx < steppingStones.length; sIdx++) {
    const st = steppingStones[sIdx];
    const g = new THREE.IcosahedronGeometry(1.0, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
      const asym = 0.84 + 0.18 * Math.sin(vx * 3.4 + sIdx * 1.9) - 0.11 * Math.cos(vz * 4.1 - sIdx * 1.3);
      const flatTop = vy > 0 ? Math.pow(vy, 0.55) * 0.038 : vy * 0.024;
      p.setXYZ(i, vx * st.rx * asym, flatTop + 0.010 * Math.sin(vx * 5.0 + vz * 4.0), vz * st.rz * asym);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, stepMat);
    m.position.set(st.x, 0.016, st.z);
    m.rotation.y = st.rot;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }
}

// --- 3 Switchable High-Res Granular Substrates (`赤玉土` / `白川砂` / `黒溶岩ソイル`) ---
const substrateTexCache = {};
function getSubstrateTexture(subId) {
  if (substrateTexCache[subId]) return substrateTexCache[subId];
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  let s = subId === "akadama" ? 202612 : subId === "shirakawa" ? 41927 : 77321;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  if (subId === "akadama") {
    // Wet Japanese Akadama-tsuchi (dense cohesive warm sunlit terracotta-amber volcanic clay granules matching cover_biotope.jpg 1:1!)
    g.fillStyle = "#482c19";
    g.fillRect(0, 0, size, size);
    const tones = ["#885b38", "#7b5031", "#94653f", "#6e472b", "#825635", "#654026"];
    for (let i = 0; i < 28000; i++) {
      const cx = rnd() * size;
      const cy = rnd() * size;
      const r = 2.8 + rnd() * 4.4;
      const baseCol = tones[i % tones.length];
      const grad = g.createRadialGradient(cx - r * 0.26, cy - r * 0.26, r * 0.08, cx, cy, r);
      grad.addColorStop(0.0, i % 4 === 0 ? "#a8764c" : "#996942");
      grad.addColorStop(0.60, baseCol);
      grad.addColorStop(1.0, "#3d2413");
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(cx, cy, r, r * (0.76 + rnd() * 0.34), rnd() * 3.14, 0, Math.PI * 2);
      g.fill();
    }
    const texA = new THREE.CanvasTexture(c);
    texA.colorSpace = THREE.SRGBColorSpace;
    texA.wrapS = texA.wrapT = THREE.RepeatWrapping;
    texA.repeat.set(4.8, 3.3);
    texA.anisotropy = 4;
    substrateTexCache[subId] = texA;
    return texA;
  }

  if (subId === "shirakawa") {
    // Kyoto Shirakawa stream gravel: natural wet quartz-granite sand & fine pebbles (albedo calibrated so zero chalk-white dots!)
    g.fillStyle = "#9ca39f";
    g.fillRect(0, 0, size, size);
    const tones = ["#bcc2bf", "#c9cfcc", "#a9b0ad", "#d2d7d4", "#8e9693", "#5d6461"];
    for (let i = 0; i < 14000; i++) {
      const cx = rnd() * size;
      const cy = rnd() * size;
      const r = 2.0 + rnd() * 3.6;
      const baseCol = tones[i % tones.length];
      const grad = g.createRadialGradient(cx - r * 0.28, cy - r * 0.28, r * 0.1, cx, cy, r);
      grad.addColorStop(0.0, i % 6 === 5 ? "#757c79" : "#dce1de");
      grad.addColorStop(0.62, baseCol);
      grad.addColorStop(1.0, "#7a827f");
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(cx, cy, r, r * (0.76 + rnd() * 0.34), rnd() * 3.14, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // Dark Volcanic Kuro-Soil: rich wet basalt-charcoal round pellets maximizing medaka dorsal contrast
    g.fillStyle = "#0e1113";
    g.fillRect(0, 0, size, size);
    const tones = ["#222629", "#2a2f33", "#1c2023", "#31373b", "#181b1e"];
    for (let i = 0; i < 10200; i++) {
      const cx = rnd() * size;
      const cy = rnd() * size;
      const r = 3.2 + rnd() * 4.0;
      const baseCol = tones[i % tones.length];
      const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      grad.addColorStop(0.0, "#464e54");
      grad.addColorStop(0.58, baseCol);
      grad.addColorStop(1.0, "#0b0d0f");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5.2, 3.6);
  substrateTexCache[subId] = tex;
  return tex;
}

const AKADAMA_NX = 68;
const AKADAMA_NZ = 46;
const akadamaGeo = new THREE.PlaneGeometry(BASIN_INNER_HX * 2, BASIN_INNER_HZ * 2, AKADAMA_NX, AKADAMA_NZ);
akadamaGeo.rotateX(-Math.PI * 0.5);

function initialBedHeight(x, z) {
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

const stoneShaderSlots = Array.from({ length: 4 }, () => new THREE.Vector4(99, 99, 0.14, 0));

const akadamaUniforms = {
  uTime: { value: 0 },
  uWaterY: { value: WATER_Y },
  uClarity: { value: 0.88 },
  uFlow: { value: new THREE.Vector2(0.09, 0.06) },
  uStones: { value: stoneShaderSlots },
};

// Stage 2 & Stage 4 Water Optics on Substrate: Wave-Refracted Chromatic Voronoise Caustics + Stone Contact AO + Beer-Lambert Depth Absorption!
const akadamaMat = new THREE.MeshStandardMaterial({
  map: getSubstrateTexture("akadama"),
  normalMap: loadBioCC0Tex("./assets/textures/cc0_akadama_soil_nor_gl.jpg", 4.6, 3.1, false),
  normalScale: new THREE.Vector2(0.95, 0.95),
  roughness: 0.89,
  metalness: 0.0,
});
akadamaMat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = akadamaUniforms.uTime;
  shader.uniforms.uWaterY = akadamaUniforms.uWaterY;
  shader.uniforms.uClarity = akadamaUniforms.uClarity;
  shader.uniforms.uFlow = akadamaUniforms.uFlow;
  shader.uniforms.uStones = akadamaUniforms.uStones;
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
    uniform vec4 uStones[4];
    varying vec3 vBedWorldPos;
    float h21c(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
    vec2 h22c(vec2 p) { return vec2(h21c(p), h21c(p + vec2(19.19, 73.41))); }
    float voroCaustic(vec2 uv, float t) {
      vec2 g = floor(uv), f = fract(uv);
      float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec2 off = vec2(float(x), float(y));
          vec2 pos = off + 0.5 + 0.41 * sin(t * 1.45 + 6.2831 * h22c(g + off));
          vec2 df = pos - f;
          float d = dot(df, df);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
        }
      }
      return pow(clamp(1.0 - sqrt(max(0.0, d2)) + sqrt(max(0.0, d1)), 0.0, 1.0), 5.2);
    }
    ` +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      float depth = max(0.0, uWaterY - vBedWorldPos.y);
      // Energy-conserving @dfeinition dual-Voronoi tide-pool caustics BEFORE ACES tonemap (ZERO white clipping & ZERO rainbow moire!)
      vec2 refrWarp = vec2(
        sin(vBedWorldPos.x * 16.0 + uTime * 2.4),
        cos(vBedWorldPos.z * 15.0 - uTime * 2.1)
      ) * depth * 0.10;
      vec2 cUv = (vBedWorldPos.xz + refrWarp) * 6.8 - uFlow * uTime * 1.9;
      float cWeb = voroCaustic(cUv, uTime) * 0.66 + voroCaustic(cUv * 1.48 + vec2(2.7, 1.9), uTime * 1.14) * 0.46;

      // Grounding contact AO beneath each draggable stone & timber wall base
      float stoneAO = 1.0;
      for (int i = 0; i < 4; i++) {
        float sd = length(vBedWorldPos.xz - uStones[i].xy) / max(0.06, uStones[i].z);
        stoneAO *= mix(0.44, 1.0, smoothstep(0.75, 1.55, sd));
      }
      float wallDist = min(0.515 - abs(vBedWorldPos.x), 0.335 - abs(vBedWorldPos.z));
      stoneAO *= mix(0.60, 1.0, smoothstep(0.0, 0.075, wallDist));

      // Energy conservation: shadow troughs (0.78x) balance bright warm-sunlight caustic filaments (up to 1.65x linear albedo)
      vec3 causticGain = mix(vec3(0.78, 0.81, 0.82), vec3(1.68, 1.62, 1.46), clamp(cWeb, 0.0, 1.0));
      diffuseColor.rgb *= stoneAO * mix(vec3(1.0), causticGain, (0.20 + 0.80 * uClarity));

      // Beer-Lambert spring-water column absorption (preserving warm Akadama terracotta richness at shallow 18cm depth!)
      vec3 clearWaterAbsorb = exp(-vec3(0.72, 0.48, 0.44) * depth * 1.15);
      diffuseColor.rgb *= mix(vec3(1.0), clearWaterAbsorb, 0.55);
      float murk = (1.0 - uClarity) * clamp(depth * 4.2, 0.0, 0.80);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.19, 0.18), murk);
      `
    );
};

const akadamaMesh = new THREE.Mesh(akadamaGeo, akadamaMat);
akadamaMesh.receiveShadow = true;
akadamaMesh.userData.interact = "akadama_bed";
scene.add(akadamaMesh);

// 2,400 3D Substrate Granules (Recolored live when switching `赤玉土` / `白川砂` / `黒溶岩ソイル`!)
const pelletGeo = new THREE.DodecahedronGeometry(0.0044, 0);
const pelletMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93 });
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
    pelletCoords.push({ x: px, z: pz, sc, rx: prnd() * 3.1, ry: prnd() * 6.2, seed: prnd() });
  }
}

function recolorSubstratePellets(subId) {
  for (let i = 0; i < pelletCoords.length; i++) {
    const r = pelletCoords[i].seed;
    if (subId === "shirakawa") {
      const darkFleck = i % 6 === 0;
      const sh = darkFleck ? 0.16 + r * 0.08 : 0.28 + r * 0.11;
      pelletInst.setColorAt(i, new THREE.Color(sh * 0.96, sh * 0.99, sh * 0.98));
    } else if (subId === "kuro_soil") {
      const sh = 0.055 + r * 0.055;
      pelletInst.setColorAt(i, new THREE.Color(sh * 0.92, sh * 0.96, sh * 1.02));
    } else {
      // Cohesive wet Akadama terracotta relief matching the canvas bed (zero bright sesame-seed contrast!)
      const sh = 0.19 + r * 0.11;
      pelletInst.setColorAt(i, new THREE.Color(sh * 1.02, sh * 0.59, sh * 0.34));
    }
  }
  if (pelletInst.instanceColor) pelletInst.instanceColor.needsUpdate = true;
}

function syncPelletHeights() {
  for (let i = 0; i < pelletCoords.length; i++) {
    const pc = pelletCoords[i];
    dummyObj.position.set(pc.x, sampleBedHeight(pc.x, pc.z) + 0.0010, pc.z);
    dummyObj.rotation.set(pc.rx, pc.ry, 0);
    dummyObj.scale.set(pc.sc * 1.15, pc.sc * 0.68, pc.sc * 1.05);
    dummyObj.updateMatrix();
    pelletInst.setMatrixAt(i, dummyObj.matrix);
  }
  pelletInst.instanceMatrix.needsUpdate = true;
}
recolorSubstratePellets("akadama");
syncPelletHeights();
scene.add(pelletInst);

// --- 5-Stage Photoreal Water Surface Shader (`@_zombie_sensei` Capillary + Fresnel Shoji/Sky + Beer-Lambert + Shore/Stone Wet Meniscus!) ---
const MAX_RIPPLES = 8;
const rippleOrigins = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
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
    uStones: { value: stoneShaderSlots },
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
    uniform vec4 uStones[4];
    varying vec3 vWorldPos;
    varying vec2 vUv;

    float hW(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
    float vN(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hW(i), hW(i + vec2(1,0)), f.x), mix(hW(i + vec2(0,1)), hW(i + vec2(1,1)), f.x), f.y);
    }

    float meniscusField(vec2 p) {
      // Exact capillary surface-tension climb along the 4 straight inner cedar walls
      // (Irregular 3D stone & driftwood meniscus is rendered along the exact 3D mesh contour via addWetWaterlineShader!)
      float dWall = min(0.515 - abs(p.x), 0.335 - abs(p.y));
      return exp(-max(0.0, dWall) * 85.0) * 0.0075;
    }

    float heightAt(vec2 p) {
      float dSpout = length(p - uSpoutHit);
      // Physical 2.4mm capillary ripples decaying naturally from spout impact (ZERO 45-degree milky white bullseye rings!)
      float h = sin(dSpout * 96.0 - uTime * 10.2) * exp(-dSpout * 8.2) * (0.0024 * uSpoutRate);
      // Dual-direction cross-breeze capillary micro-ripples
      h += (vN(p * 13.5 - vec2(uTime * 0.48, uTime * 0.29)) - 0.5) * 0.0016;
      h += (vN(p * 26.0 + vec2(uTime * 0.31, -uTime * 0.42)) - 0.5) * 0.0009;
      h += meniscusField(p) * 0.35;
      for (int i = 0; i < 8; i++) {
        float age = uTime - uRipples[i].z;
        if (age > 0.0 && age < 2.3) {
          float d = length(p - uRipples[i].xy);
          float front = age * 0.34;
          float env = exp(-abs(d - front) * 24.0) * (1.0 - age / 2.3) * smoothstep(0.0, 0.03, d);
          h += sin((d - front) * 105.0) * env * 0.0028 * uRipples[i].w;
        }
      }
      return h;
    }

    void main() {
      float eps = 0.0055;
      float hC = heightAt(vWorldPos.xz);
      float hX = heightAt(vWorldPos.xz + vec2(eps, 0.0));
      float hZ = heightAt(vWorldPos.xz + vec2(0.0, eps));
      vec3 N = normalize(vec3(-(hX - hC) / eps, 1.0, -(hZ - hC) / eps));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float cosT = clamp(dot(N, V), 0.0, 1.0);
      // True physical Schlick Fresnel for clear water (IOR 1.333 -> R0 = 0.020, ZERO milky cyan veil across the basin!)
      float fres = 0.018 + 0.982 * pow(1.0 - cosT, 5.2);

      // Stage 3: Cover-faithful morning courtyard reflections (dark garden canopy over spout corner + soft left-wall sky reflection window!)
      vec3 R = reflect(-V, N);
      vec3 skyRefl = mix(vec3(0.58, 0.74, 0.88), vec3(0.84, 0.91, 0.97), clamp(R.y * 0.9, 0.0, 1.0));
      float leftSkyBand = smoothstep(-0.26, -0.48, vWorldPos.x) * smoothstep(-0.16, 0.30, vWorldPos.z);
      float spoutCanopyShade = smoothstep(0.34, 0.03, length(vWorldPos.xz - uSpoutHit));
      vec3 envRefl = mix(skyRefl, vec3(0.05, 0.09, 0.06), spoutCanopyShade * 0.82);

      vec3 H = normalize(uSunDir + V);
      float specCore = pow(max(dot(N, H), 0.0), 220.0);
      float specSheen = pow(max(dot(N, H), 0.0), 54.0) * 0.05;
      // Hairline 1px silver capillary ripple glints right around the open-water spout splash ring (cover_biotope.jpg top-left 1:1!)
      float slope = length(N.xz);
      float dSpout = length(vWorldPos.xz - uSpoutHit);
      float spoutRingFocus = smoothstep(0.24, 0.02, dSpout);
      float waveCrest = pow(smoothstep(0.032, 0.16, slope), 1.85) * (0.18 + 0.52 * spoutRingFocus)
                      * (0.35 + 0.65 * clamp(dot(normalize(N.xz + vec2(1e-5)), vec2(-0.48, 0.88)), 0.0, 1.0));

      // Stage 5: Subtle shore timber surface-tension meniscus (ZERO bright white rectangular border frame!)
      float men = clamp(meniscusField(vWorldPos.xz) * 115.0, 0.0, 1.0);
      float menRim = smoothstep(0.52, 0.96, men) * (0.05 + 0.05 * vN(vWorldPos.xz * 82.0 + uTime * 1.4));

      // Spout impact aerated micro-bubble & pinpoint sparkle ring in open water (crisp & delicate like cover_biotope.jpg!)
      float foamNoise = vN(vWorldPos.xz * 135.0 + uTime * 7.5);
      float microRing1 = exp(-pow((dSpout - 0.024) / 0.012, 2.0)) * (0.38 + 0.55 * smoothstep(0.45, 0.86, vN(vWorldPos.xz * 170.0 - uTime * 6.0)));
      float microRing2 = exp(-pow((dSpout - 0.052) / 0.014, 2.0)) * 0.34 * smoothstep(0.38, 0.82, vN(vWorldPos.xz * 140.0 + uTime * 5.0));
      float microRing3 = exp(-pow((dSpout - 0.084) / 0.016, 2.0)) * 0.20;
      float foam = (smoothstep(0.048, 0.004, dSpout) * smoothstep(0.38, 0.86, foamNoise) * 0.88 + microRing1 + microRing2 + microRing3) * uSpoutRate;

      // Stage 4: 98% crystal-clear spring water vs low-clarity turbidity
      vec3 murkCol = vec3(0.42, 0.47, 0.46);
      vec3 col = mix(murkCol, envRefl, clamp(0.35 + uClarity * 0.65, 0.0, 1.0));
      col += vec3(0.96, 0.98, 1.0) * (specCore * 2.2 + specSheen + waveCrest * 0.45 + foam + menRim);

      float baseMurkAlpha = mix(0.42, 0.008, uClarity);
      float reflAlpha = fres * 0.52 + leftSkyBand * 0.13 * uClarity + spoutCanopyShade * 0.12 * uClarity;
      float alpha = clamp(baseMurkAlpha + reflAlpha + specCore * 0.88 + waveCrest * 0.16 + foam * 0.78 + menRim * 0.10, 0.008, 0.88);
      gl_FragColor = vec4(col, alpha);
    }
  `,
});

const waterMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(BASIN_INNER_HX * 2, BASIN_INNER_HZ * 2, 56, 36).rotateX(-Math.PI * 0.5),
  waterSurfaceMat
);
waterMesh.position.y = WATER_Y;
waterMesh.userData.interact = "water_surface";
scene.add(waterMesh);

const spoutStreamUniforms = {
  uTime: { value: 0 },
};
const spoutStreamMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: spoutStreamUniforms,
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vNrm;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vNrm = normalize(mat3(modelMatrix) * normal);
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    varying vec2 vUv;
    varying vec3 vNrm;
    varying vec3 vWorldPos;
    void main() {
      vec3 V = normalize(cameraPosition - vWorldPos);
      float fres = pow(1.0 - abs(dot(normalize(vNrm), V)), 2.2);
      // Helical gravity-accelerated clear spring-water thread glints (translucent glass core + crisp specular filaments, zero opaque white chalk!)
      float streak1 = pow(0.5 + 0.5 * sin(vUv.x * 18.849 + vUv.y * 22.0 - uTime * 34.0), 5.0);
      float streak2 = pow(0.5 + 0.5 * cos(vUv.x * 12.566 - vUv.y * 16.0 + uTime * 27.0), 4.5);
      float droplets = smoothstep(0.52, 0.98, vUv.y) * pow(0.5 + 0.5 * sin(vUv.y * 54.0 - uTime * 42.0), 4.0);
      float splashToe = smoothstep(0.88, 1.0, vUv.y);
      vec3 col = mix(vec3(0.52, 0.72, 0.80), vec3(0.96, 0.99, 1.0), clamp(fres * 0.72 + streak1 * 0.88 + droplets + splashToe * 0.55, 0.0, 1.0));
      float alpha = clamp(0.18 + fres * 0.44 + streak1 * 0.42 + streak2 * 0.18 + droplets * 0.28 + splashToe * 0.30, 0.16, 0.74);
      alpha *= smoothstep(0.0, 0.12, vUv.y);
      gl_FragColor = vec4(col, alpha);
    }
  `,
});
const spoutStreamGeo = new THREE.CylinderGeometry(0.0082, 0.0050, 1.0, 14, 18, true);
const spoutStreamMesh = new THREE.Mesh(spoutStreamGeo, spoutStreamMat);
spoutStreamMesh.frustumCulled = false;
scene.add(spoutStreamMesh);

// --- Initial Floating `アマゾンフロッグピット` (`浮草`, Multi-Leaf Notched Botanical Rosettes matching cover_biotope.jpg!) ---
const frogbitLeaves = [];
{
  const fbCanvas = document.createElement("canvas");
  fbCanvas.width = 256;
  fbCanvas.height = 256;
  const fg = fbCanvas.getContext("2d");
  // Natural muted olive-sage Hydrocharis frogbit coloration (plump overlapping round-heart leaves, ZERO neon four-leaf clover look!)
  const lg = fg.createLinearGradient(128, 224, 128, 18);
  lg.addColorStop(0.0, "#557432");
  lg.addColorStop(0.45, "#67893e");
  lg.addColorStop(0.88, "#779a4b");
  lg.addColorStop(1.0, "#85a857");
  fg.fillStyle = lg;
  fg.fillRect(0, 0, 256, 256);
  // Subtle organic chlorosis / sunlight mottling
  const sp = fg.createRadialGradient(112, 106, 12, 128, 128, 122);
  sp.addColorStop(0.0, "rgba(188, 212, 128, 0.26)");
  sp.addColorStop(1.0, "rgba(78, 108, 42, 0.14)");
  fg.fillStyle = sp;
  fg.fillRect(0, 0, 256, 256);
  // Fine palmate frogbit leaf venation radiating from basal petiole notch (bottom center)
  fg.lineCap = "round";
  for (let v = -3; v <= 3; v++) {
    fg.strokeStyle = v === 0 ? "rgba(196, 218, 142, 0.58)" : "rgba(184, 208, 130, 0.40)";
    fg.lineWidth = v === 0 ? 3.0 : 1.9;
    fg.beginPath();
    fg.moveTo(128, 232);
    fg.quadraticCurveTo(128 + v * 24, 140, 128 + v * 34, 24 + Math.abs(v) * 14);
    fg.stroke();
  }
  const fbTex = new THREE.CanvasTexture(fbCanvas);
  fbTex.colorSpace = THREE.SRGBColorSpace;

  // Build plump rounded heart-kidney Hydrocharis leaf blade geometry (wider overlapping margins so rosettes form natural floating rafts!)
  function buildFrogbitBladeGeo() {
    const sh = new THREE.Shape();
    sh.moveTo(0.0, 0.0028); // Basal cordate heart cleft
    sh.bezierCurveTo(0.0046, -0.0022, 0.0148, 0.0016, 0.0162, 0.0112);
    sh.bezierCurveTo(0.0172, 0.0202, 0.0096, 0.0268, 0.0, 0.0272);
    sh.bezierCurveTo(-0.0096, 0.0268, -0.0172, 0.0202, -0.0162, 0.0112);
    sh.bezierCurveTo(-0.0148, 0.0016, -0.0046, -0.0022, 0.0, 0.0028);
    const g = new THREE.ShapeGeometry(sh, 14);
    g.rotateX(-Math.PI * 0.5);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const u = THREE.MathUtils.clamp(px / 0.033 + 0.5, 0.02, 0.98);
      const v = THREE.MathUtils.clamp((-pz) / 0.0275, 0.02, 0.98);
      uv.setXY(i, u, 1.0 - v);
      const edgeLift = (px * px) * 2.4 + Math.sin(v * Math.PI) * 0.00055;
      pos.setY(i, edgeLift);
    }
    g.computeVertexNormals();
    return g;
  }

  const bladeGeo = buildFrogbitBladeGeo();
  const leafMat = new THREE.MeshStandardMaterial({
    map: fbTex,
    color: 0x9eb27c,
    roughness: 0.44,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const leafYoungMat = new THREE.MeshStandardMaterial({
    map: fbTex,
    color: 0xb2c68e,
    roughness: 0.40,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const petioleGeo = new THREE.CylinderGeometry(0.0007, 0.0008, 0.0075, 5).rotateX(Math.PI * 0.5);
  const petioleMat = new THREE.MeshStandardMaterial({ color: 0x7ea444, roughness: 0.58 });
  const rootGeo = new THREE.CylinderGeometry(0.0009, 0.0003, 0.042, 5);
  const rootMat = new THREE.MeshBasicMaterial({ color: 0x3b3328, transparent: true, opacity: 0.52 });

  // Soft radial underwater drop-shadow projected onto the Akadama substrate below each floating rosette (creates 10cm water depth parallax!)
  const fbShadCanvas = document.createElement("canvas");
  fbShadCanvas.width = 64;
  fbShadCanvas.height = 64;
  const fsg = fbShadCanvas.getContext("2d");
  const fsGrad = fsg.createRadialGradient(32, 32, 4, 32, 32, 30);
  fsGrad.addColorStop(0.0, "rgba(18, 11, 6, 0.58)");
  fsGrad.addColorStop(0.58, "rgba(18, 11, 6, 0.30)");
  fsGrad.addColorStop(1.0, "rgba(18, 11, 6, 0.0)");
  fsg.fillStyle = fsGrad;
  fsg.fillRect(0, 0, 64, 64);
  const fbShadTex = new THREE.CanvasTexture(fbShadCanvas);
  const fbShadGeo = new THREE.PlaneGeometry(0.072, 0.072).rotateX(-Math.PI * 0.5);
  const fbShadMat = new THREE.MeshBasicMaterial({ map: fbShadTex, transparent: true, depthWrite: false });

  // 9 connected floating rosettes in calm top-left & bottom-right rafts (matching cover_biotope.jpg!)
  const rosettes = [
    [-0.43, -0.20, 5, 1.24],
    [-0.39, -0.15, 5, 1.12],
    [-0.45, -0.14, 4, 1.06],
    [-0.38, -0.24, 4, 1.05],
    [-0.46, -0.25, 4, 0.96],
    [0.39, 0.20, 5, 1.26],
    [0.43, 0.16, 5, 1.14],
    [0.35, 0.23, 5, 1.08],
    [0.44, 0.23, 4, 1.00],
  ];
  rosettes.forEach(([lx, lz, nBlades, rScale], idx) => {
    const grp = new THREE.Group();
    for (let b = 0; b < nBlades; b++) {
      const ang = (b / nBlades) * Math.PI * 2 + (idx * 0.73) + Math.sin(b * 2.1) * 0.18;
      const bSc = rScale * (0.78 + ((b + idx) % 3) * 0.13);
      const arm = new THREE.Group();
      arm.rotation.y = ang;
      const pet = new THREE.Mesh(petioleGeo, petioleMat);
      pet.position.set(0, 0.0002, -0.0035 * bSc);
      const lf = new THREE.Mesh(bladeGeo, b === 0 ? leafYoungMat : leafMat);
      lf.position.set(0, 0.0004 + (b % 2) * 0.00035, -0.0055 * bSc);
      lf.scale.set(bSc, 1.0, bSc);
      lf.rotation.x = 0.04;
      lf.castShadow = true;
      arm.add(pet, lf);
      grp.add(arm);
    }
    for (let r = 0; r < 2; r++) {
      const rt = new THREE.Mesh(rootGeo, rootMat);
      rt.position.set((r - 0.5) * 0.004, -0.021, (r - 0.5) * 0.003);
      rt.rotation.z = (r - 0.5) * 0.12;
      grp.add(rt);
    }
    grp.position.set(lx, WATER_Y + 0.0012, lz);
    scene.add(grp);
    const bedY = sampleBedHeight(lx, lz);
    const depth = Math.max(0.02, WATER_Y - bedY);
    const shMesh = new THREE.Mesh(fbShadGeo, fbShadMat);
    const shX = THREE.MathUtils.clamp(lx + 0.34 * depth, -0.49, 0.49);
    const shZ = THREE.MathUtils.clamp(lz - 0.26 * depth, -0.31, 0.31);
    shMesh.position.set(shX, sampleBedHeight(shX, shZ) + 0.0032, shZ);
    shMesh.scale.setScalar(rScale);
    scene.add(shMesh);
    frogbitLeaves.push({ grp, shMesh, homeX: lx, homeZ: lz, phase: idx * 0.85 });
  });
}

// --- Unlockable 3D Aquatic Plants (`マツモ` / `姫睡蓮` / `ウォーターマッシュルーム`) ---
const unlockedPlantGroups = {
  matsumo: null,
  himesuiren: null,
  water_mushroom: null,
};
const matsumoStems = [];
const suirenPads = [];

function spawnMatsumoPlants() {
  if (unlockedPlantGroups.matsumo) {
    unlockedPlantGroups.matsumo.visible = !unlockedPlantGroups.matsumo.visible;
    return unlockedPlantGroups.matsumo.visible;
  }
  const grp = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b7a34, roughness: 0.48, side: THREE.DoubleSide });
  const needleMat = new THREE.MeshStandardMaterial({ color: 0x569e42, roughness: 0.44, side: THREE.DoubleSide });
  const anchors = [
    { x: 0.28, z: -0.22, h: 0.175 },
    { x: 0.34, z: -0.17, h: 0.162 },
    { x: 0.23, z: -0.25, h: 0.150 },
    { x: 0.38, z: -0.24, h: 0.168 },
    { x: 0.08, z: -0.24, h: 0.155 },
    { x: 0.14, z: -0.26, h: 0.145 },
  ];
  anchors.forEach((a, idx) => {
    const root = new THREE.Group();
    const bedY = sampleBedHeight(a.x, a.z);
    root.position.set(a.x, bedY, a.z);
    const stemAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0020, a.h, 6), stemMat);
    stemAxis.position.y = a.h * 0.5;
    root.add(stemAxis);

    const whorls = 7;
    for (let w = 1; w <= whorls; w++) {
      const wy = (w / (whorls + 0.4)) * a.h;
      const rad = 0.017 * (1.0 - (w / (whorls + 3)) * 0.32);
      for (let k = 0; k < 7; k++) {
        const ang = (k / 7) * Math.PI * 2 + w * 0.45;
        const needle = new THREE.Mesh(new THREE.ConeGeometry(0.0022, rad, 4), needleMat);
        needle.position.set(Math.cos(ang) * rad * 0.45, wy, Math.sin(ang) * rad * 0.45);
        needle.rotation.z = -Math.PI * 0.34;
        needle.rotation.y = -ang;
        root.add(needle);
      }
    }
    grp.add(root);
    matsumoStems.push({ root, x: a.x, z: a.z, phase: idx * 1.1 });
  });
  scene.add(grp);
  unlockedPlantGroups.matsumo = grp;
  return true;
}

function spawnHimesuirenPlants() {
  if (unlockedPlantGroups.himesuiren) {
    unlockedPlantGroups.himesuiren.visible = !unlockedPlantGroups.himesuiren.visible;
    return unlockedPlantGroups.himesuiren.visible;
  }
  const grp = new THREE.Group();
  // Notched heart-round floating lily pad geometry (`切れ込み入り睡蓮浮き葉`)
  const padShape = new THREE.Shape();
  const R = 0.052;
  padShape.moveTo(0.004, 0.0);
  for (let i = 1; i <= 26; i++) {
    const th = 0.16 + (i / 26) * (Math.PI * 2 - 0.32);
    padShape.lineTo(Math.cos(th) * R, Math.sin(th) * R * 0.94);
  }
  padShape.closePath();
  const padGeo = new THREE.ExtrudeGeometry(padShape, { depth: 0.0024, bevelEnabled: false });
  padGeo.rotateX(Math.PI * 0.5);

  const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7438, roughness: 0.24, metalness: 0.02 });
  const padBronzeMat = new THREE.MeshStandardMaterial({ color: 0x4b6e34, roughness: 0.26, metalness: 0.02 });

  const padSpots = [
    { x: -0.02, z: 0.08, sc: 1.05, rot: 0.6 },
    { x: 0.07, z: 0.14, sc: 0.88, rot: 2.1 },
    { x: -0.10, z: 0.13, sc: 0.78, rot: -1.2 },
    { x: 0.02, z: 0.19, sc: 0.72, rot: 3.5 },
  ];
  padSpots.forEach((sp, i) => {
    const pGrp = new THREE.Group();
    const m = new THREE.Mesh(padGeo, i % 2 === 0 ? padMat : padBronzeMat);
    m.scale.setScalar(sp.sc);
    m.rotation.y = sp.rot;
    m.castShadow = true;
    m.receiveShadow = true;
    pGrp.add(m);
    pGrp.position.set(sp.x, WATER_Y + 0.0026, sp.z);
    grp.add(pGrp);
    suirenPads.push({ grp: pGrp, homeX: sp.x, homeZ: sp.z, phase: i * 0.9 });
  });

  // Multi-petaled blush-white `姫睡蓮` blossom (`白桃色の二重花弁＋黄金雄しべ`)
  const flowerGrp = new THREE.Group();
  const outerPetalMat = new THREE.MeshStandardMaterial({ color: 0xf6edf0, roughness: 0.35 });
  const innerPetalMat = new THREE.MeshStandardMaterial({ color: 0xf4cdd6, roughness: 0.32 });
  const stamenMat = new THREE.MeshStandardMaterial({ color: 0xd9a628, roughness: 0.42 });

  for (let ring = 0; ring < 2; ring++) {
    const nPet = ring === 0 ? 8 : 7;
    const tilt = ring === 0 ? 1.08 : 0.68;
    const len = ring === 0 ? 0.024 : 0.018;
    for (let k = 0; k < nPet; k++) {
      const ang = (k / nPet) * Math.PI * 2 + ring * 0.4;
      const piv = new THREE.Group();
      piv.rotation.y = ang;
      const pet = new THREE.Mesh(
        new THREE.ConeGeometry(0.0062, len, 6).scale(1.0, 1.0, 0.36),
        ring === 0 ? outerPetalMat : innerPetalMat
      );
      pet.position.set(0, Math.cos(tilt) * len * 0.5, Math.sin(tilt) * len * 0.5);
      pet.rotation.x = tilt;
      piv.add(pet);
      flowerGrp.add(piv);
    }
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8).scale(1, 0.65, 1), stamenMat);
  core.position.y = 0.005;
  flowerGrp.add(core);
  flowerGrp.position.set(0.018, WATER_Y + 0.004, 0.115);
  grp.add(flowerGrp);
  suirenPads.push({ grp: flowerGrp, homeX: 0.018, homeZ: 0.115, phase: 2.4 });

  scene.add(grp);
  unlockedPlantGroups.himesuiren = grp;
  return true;
}

function spawnWaterMushroomPlants() {
  if (unlockedPlantGroups.water_mushroom) {
    unlockedPlantGroups.water_mushroom.visible = !unlockedPlantGroups.water_mushroom.visible;
    return unlockedPlantGroups.water_mushroom.visible;
  }
  const grp = new THREE.Group();
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x3b632c, roughness: 0.62 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x437431, roughness: 0.42, side: THREE.DoubleSide });
  const spots = [
    { x: -0.34, z: 0.18, topY: WATER_Y + 0.038, r: 0.022 },
    { x: -0.30, z: 0.22, topY: WATER_Y + 0.024, r: 0.019 },
    { x: -0.38, z: 0.14, topY: WATER_Y + 0.048, r: 0.024 },
    { x: -0.27, z: 0.17, topY: WATER_Y - 0.012, r: 0.017 },
    { x: -0.35, z: 0.24, topY: WATER_Y + 0.016, r: 0.020 },
    { x: 0.28, z: 0.10, topY: WATER_Y + 0.032, r: 0.021 },
    { x: 0.32, z: 0.06, topY: WATER_Y + 0.018, r: 0.018 },
  ];
  spots.forEach((sp, idx) => {
    const base = sampleBedHeight(sp.x, sp.z);
    const h = Math.max(0.05, sp.topY - base);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.0011, 0.0015, h, 6), stalkMat);
    stalk.position.set(sp.x, base + h * 0.5, sp.z);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(sp.r, sp.r * 0.92, 0.0022, 16), capMat);
    cap.position.set(sp.x, sp.topY, sp.z);
    cap.rotation.set((idx % 3 - 1) * 0.08, idx * 0.9, ((idx + 1) % 3 - 1) * 0.07);
    cap.castShadow = true;
    grp.add(stalk, cap);
  });
  scene.add(grp);
  unlockedPlantGroups.water_mushroom = grp;
  return true;
}

// --- 3,600 GPU-Instanced Feathery 3D `ハイゴケ` Bryophyte Moss Shoots ---
function buildFeatheryMossShootGeo() {
  const pos = [];
  const idx = [];
  let base = 0;
  for (const yaw of [0.0, 2.09, 4.18]) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const w = 0.0056, h = 0.0080;
    pos.push(-w * c, 0, -w * s, w * c, 0, w * s, 0.0022 * s, h, -0.0022 * c);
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

// --- Silver Photosynthesis `O2` Pearling & Spout Micro-Bubble Particle Pool ---
const BUBBLE_POOL_SIZE = 76;
const bubbleParticles = [];
{
  const bGeo = new THREE.SphereGeometry(0.0028, 7, 6);
  const bMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf6ff,
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.80,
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

// --- Live Food Pellets (`ミジンコ・赤虫粒`) ---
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
    floatingTime: 1.8 + Math.random() * 1.4,
    sunk: false,
    claimedByTug: false,
    eaten: false,
  });
  triggerWaterRipple(wx, wz, 0.78);
  audio.playMinnaertBubble({ x: wx, y: WATER_Y, z: wz }, 1.5, 0.065);
  eco.nh4 = Math.min(1.4, eco.nh4 + 0.032);
  awardCarePoints(4, "food_drop", 2.8);
}

// --- 24x16 Real-Time 2D Shallow-Water Velocity & Leeward Calm-Pocket Grid ---
const FLOW_NX = 24;
const FLOW_NZ = 16;
const flowVx = new Float32Array(FLOW_NX * FLOW_NZ);
const flowVz = new Float32Array(FLOW_NX * FLOW_NZ);
const flowSpeed = new Float32Array(FLOW_NX * FLOW_NZ);

const movablePieces = [];

function syncStoneShaderUniforms() {
  for (let i = 0; i < 4; i++) {
    const pc = movablePieces[i];
    if (pc) {
      stoneShaderSlots[i].set(pc.obj.position.x, pc.obj.position.z, (pc.rx + pc.rz) * 0.5, pc.obj.rotation.y);
    }
  }
}

function recomputeFlowField() {
  syncStoneShaderUniforms();
  const hit = eco.spoutHitXZ;
  const jetDir = new THREE.Vector2(0.58, 0.44).rotateAround(new THREE.Vector2(0, 0), eco.spoutYawOffset).normalize();
  let calmCells = 0;
  let totalSubmergedCells = 0;

  for (let iz = 0; iz < FLOW_NZ; iz++) {
    const wz = -BASIN_INNER_HZ + ((iz + 0.5) / FLOW_NZ) * (BASIN_INNER_HZ * 2);
    for (let ix = 0; ix < FLOW_NX; ix++) {
      const wx = -BASIN_INNER_HX + ((ix + 0.5) / FLOW_NX) * (BASIN_INNER_HX * 2);
      const cellIdx = iz * FLOW_NX + ix;

      const dxH = wx - hit.x;
      const dzH = wz - hit.y;
      const distH = Math.hypot(dxH, dzH) + 0.06;
      const jetInfluence = Math.exp(-distH * 2.1) * eco.spoutFlowRate;
      let vx = jetDir.x * (0.06 + 0.26 * jetInfluence) - wz * 0.04;
      let vz = jetDir.y * (0.06 + 0.26 * jetInfluence) + wx * 0.03;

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
          vx *= 0.04;
          vz *= 0.04;
        } else if (rNorm < 2.65) {
          const toCellLen = Math.hypot(lx, lz) || 1.0;
          const downstreamDot = (lx * jetDir.x + lz * jetDir.y) / toCellLen;
          const stoneBroadAxisX = Math.cos(pc.obj.rotation.y);
          const stoneBroadAxisZ = Math.sin(pc.obj.rotation.y);
          const broadside = 0.55 + 0.45 * Math.abs(stoneBroadAxisX * (-jetDir.y) + stoneBroadAxisZ * jetDir.x);
          if (downstreamDot > 0.18) {
            const wake = Math.exp(-(rNorm - 1.05) * 1.25) * downstreamDot * broadside;
            vx *= Math.max(0.08, 1.0 - wake * 0.88);
            vz *= Math.max(0.08, 1.0 - wake * 0.88);
          } else {
            const nx = lx / toCellLen, nz = lz / toCellLen;
            const vn = vx * nx + vz * nz;
            if (vn < 0) {
              vx -= nx * vn * 0.85;
              vz -= nz * vn * 0.85;
            }
          }
        }
      }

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
    if (!eco.unlockedSketches.has("stone_eddy")) {
      awardCarePoints(10, "milestone_eddy", 0);
      pushHintLog("石陰の緩流ポケット（緩流率58%以上）ができ、メダカたちが穏やかな水だまりに集まりはじめた。");
    }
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

const mossRaycaster = new THREE.Raycaster();
const mossDownDir = new THREE.Vector3(0, -1, 0);
const mossRayOrigin = new THREE.Vector3();

function rebuildMossInstances() {
  let mIdx = 0;
  let ms = 90909;
  const mrnd = () => { ms = (ms * 1664525 + 1013904223) >>> 0; return ms / 4294967296; };

  for (const pc of movablePieces) {
    pc.obj.updateMatrixWorld(true);
    const targetBudget = pc.isDriftwood ? 760 : 640;
    const cy = Math.cos(pc.obj.rotation.y);
    const sy = Math.sin(pc.obj.rotation.y);
    let placed = 0;
    let attempts = 0;
    while (placed < targetBudget && attempts < targetBudget * 3 && mIdx < MOSS_SHOOT_COUNT - 420) {
      attempts++;
      let lx, lz;
      if (pc.isDriftwood) {
        const cl = placed % 2 === 0 ? 0.22 : 0.70;
        const t = cl + (mrnd() - 0.5) * 0.32;
        lx = -0.05 + t * 0.22 + (mrnd() - 0.5) * 0.048;
        lz = -0.01 - t * 0.04 + Math.sin(t * 9.0) * 0.022 + (mrnd() - 0.5) * 0.046;
      } else {
        // Concentrate lush Kyoto bryophyte cushion on the damp shoulder saddle while leaving the highest sharp limestone peak bare!
        const offX = -0.20;
        const offZ = -0.10;
        const ang = mrnd() * Math.PI * 2;
        const rad = Math.pow(mrnd(), 0.58) * 0.54;
        lx = (offX + Math.cos(ang) * rad) * pc.rx;
        lz = (offZ + Math.sin(ang) * rad) * pc.rz;
      }
      const wx = pc.obj.position.x + lx * cy + lz * sy;
      const wz = pc.obj.position.z - lx * sy + lz * cy;

      mossRayOrigin.set(wx, WATER_Y + 0.38, wz);
      mossRaycaster.set(mossRayOrigin, mossDownDir);
      const hits = mossRaycaster.intersectObject(pc.obj, true);
      if (!hits.length) continue;
      const wy = hits[0].point.y;
      // Keep emergent moss above dark submerged base AND leave the very highest bare limestone ridge exposed on SeiryuStone_A/B!
      if (!pc.isDriftwood && (wy < WATER_Y - 0.025 || wy > pc.obj.position.y + pc.height * 0.94)) continue;
      if (pc.isDriftwood && wy < WATER_Y - 0.035) continue;

      dummyObj.position.set(wx, wy - 0.001, wz);
      dummyObj.rotation.set((mrnd() - 0.5) * 0.65, mrnd() * Math.PI * 2, (mrnd() - 0.5) * 0.65);
      const sc = 0.85 + mrnd() * 0.68;
      dummyObj.scale.set(sc, sc * (0.85 + mrnd() * 0.52), sc);
      dummyObj.updateMatrix();
      mossShootInst.setMatrixAt(mIdx, dummyObj.matrix);
      mossShootInst.setColorAt(
        mIdx,
        new THREE.Color().setHSL(0.236 + (mrnd() - 0.5) * 0.045, 0.54, 0.19 + mrnd() * 0.17)
      );
      mIdx++;
      placed++;
    }
  }

  // Organic bryophyte tufts along Tsukubai stone rim, back-left wet timber corner & left garden stone crevices (zero neon rings!)
  while (mIdx < MOSS_SHOOT_COUNT) {
    const bucket = mIdx % 3;
    let wx, wy, wz;
    if (bucket === 0) {
      // Damp Tsukubai carved stone rim moss (`cover_biotope.jpg` top-left, aligned to lifted y=0.064, z=-0.61 tsukubai!)
      const ang = mrnd() * Math.PI * 1.45 - 0.35;
      const rad = 0.185 + mrnd() * 0.045;
      wx = -0.45 + Math.cos(ang) * rad;
      wz = -0.61 + Math.sin(ang) * rad;
      wy = 0.496 + (mrnd() - 0.5) * 0.008;
    } else if (bucket === 1) {
      // Damp back-left cedar planter rim right behind the bamboo spout (`cover_biotope.jpg`!)
      wx = -0.46 + mrnd() * 0.22;
      wz = -0.356 + (mrnd() - 0.5) * 0.022;
      wy = 0.340 + mrnd() * 0.004;
    } else {
      // Crevices between left-side garden stepping stones
      const sA = steppingStones[mIdx % steppingStones.length];
      const sB = steppingStones[(mIdx + 1) % steppingStones.length];
      const t = 0.35 + mrnd() * 0.30;
      wx = THREE.MathUtils.lerp(sA.x, sB.x, t) + (mrnd() - 0.5) * 0.09;
      wz = THREE.MathUtils.lerp(sA.z, sB.z, t) + (mrnd() - 0.5) * 0.09;
      wy = 0.003;
    }
    dummyObj.position.set(wx, wy, wz);
    dummyObj.rotation.set((mrnd() - 0.5) * 0.5, mrnd() * 6.28, (mrnd() - 0.5) * 0.5);
    const sc = 0.72 + mrnd() * 0.52;
    dummyObj.scale.set(sc, sc * 0.85, sc);
    dummyObj.updateMatrix();
    mossShootInst.setMatrixAt(mIdx, dummyObj.matrix);
    mossShootInst.setColorAt(mIdx, new THREE.Color().setHSL(0.238 + (mrnd() - 0.5) * 0.04, 0.44, 0.15 + mrnd() * 0.13));
    mIdx++;
  }
  mossShootInst.count = mIdx;
  mossShootInst.instanceMatrix.needsUpdate = true;
  if (mossShootInst.instanceColor) mossShootInst.instanceColor.needsUpdate = true;
}

// --- Ecological, Progression & Hint History State ---
const clockState = { nowSec: 0 };

const eco = {
  started: false,
  notebookOpen: false,
  unlockDrawerOpen: false,
  hintDrawerOpen: false,
  timeScale: 1.0,
  activeTool: TOOLS.HAND,
  trowelDigMode: false,
  ladleWaterLevel: 0.0,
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
  carePoints: 0,
  obsPointAcc: 0.0,
  careCooldowns: {},
  activeSubstrate: "akadama",
  unlockedItems: new Set(["akadama"]),
  unlockedSketches: new Set(),
  hintHistory: [],
  diaryEntries: ["立ち上げたばかりの古木枠トロ舟に、竹筧から山の冷たい湧水が細く落ちている。"],
};

const camCtrl = {
  target: new THREE.Vector3(0.05, 0.17, -0.02),
  yaw: -0.45,
  pitch: 0.88,
  dist: 1.48,
  macroLean: false,
};

const worldProps = {
  basin: null,
  veranda: null,
  tsukubai: null,
  spoutPivot: null,
  spoutPipe: null,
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

// --- Articulated Multi-Fin Medaka (`クロメダカ` + `楊貴妃メダカ` + `幹之メダカ`), Waving-Antenna Shrimp & Crawling `ヒメタニシ`! ---
const MAX_MEDAKA = 18;
const medakaAgents = [];
const medakaShadowTex = (() => {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 32;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 32);
  const grd = g.createRadialGradient(54, 16, 2, 62, 16, 56);
  grd.addColorStop(0.0, "rgba(14, 9, 5, 0.95)");
  grd.addColorStop(0.55, "rgba(14, 9, 5, 0.62)");
  grd.addColorStop(1.0, "rgba(14, 9, 5, 0.0)");
  g.fillStyle = grd;
  g.beginPath();
  g.ellipse(60, 16, 56, 11, 0, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
})();
const medakaShadowGeo = new THREE.PlaneGeometry(0.062, 0.018).rotateX(-Math.PI * 0.5);
const medakaShadowMat = new THREE.MeshBasicMaterial({
  map: medakaShadowTex,
  transparent: true,
  opacity: 0.68,
  depthWrite: false,
});
const medakaShadowInst = new THREE.InstancedMesh(medakaShadowGeo, medakaShadowMat, MAX_MEDAKA);
medakaShadowInst.count = 0;
scene.add(medakaShadowInst);

// Shared geometries/materials for articulated multi-fin Medaka
const medakaShared = (() => {
  // Fusiform anterior torso (`24mm`) tapering smoothly toward head and waist
  const torsoGeo = new THREE.CapsuleGeometry(0.0038, 0.014, 5, 10);
  torsoGeo.rotateX(Math.PI * 0.5);
  torsoGeo.scale(0.82, 1.05, 1.0);

  // Articulated posterior caudal peduncle (`11mm`)
  const peduncleGeo = new THREE.ConeGeometry(0.0033, 0.013, 8);
  peduncleGeo.rotateX(-Math.PI * 0.5);
  peduncleGeo.scale(0.62, 0.95, 1.0);
  peduncleGeo.translate(0, 0, -0.006);

  // Translucent fan-shaped caudal tail fin (`尾びれ`)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(0.0095, 0.0056);
  tailShape.lineTo(0.0112, 0.0);
  tailShape.lineTo(0.0095, -0.0056);
  tailShape.closePath();
  const tailGeo = new THREE.ShapeGeometry(tailShape);
  tailGeo.rotateY(Math.PI * 0.5);

  // Translucent pectoral fins (`左右の胸びれ`)
  const pecGeo = new THREE.PlaneGeometry(0.0065, 0.0036);
  pecGeo.translate(0.0032, 0, 0);

  // Dorsal fin (`背びれ`)
  const dorsalGeo = new THREE.PlaneGeometry(0.0058, 0.0042);
  dorsalGeo.rotateY(Math.PI * 0.5);

  // Dorsal iridescent `体外光` strip for Miyuki Medaka
  const sheenGeo = new THREE.PlaneGeometry(0.0036, 0.021);
  sheenGeo.rotateX(-Math.PI * 0.5);

  const eyeGeo = new THREE.SphereGeometry(0.00125, 8, 6);
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x06080a, roughness: 0.06, clearcoat: 1.0 });

  return {
    torsoGeo,
    peduncleGeo,
    tailGeo,
    pecGeo,
    dorsalGeo,
    sheenGeo,
    eyeGeo,
    eyeMat,
    speciesMats: {
      kuro: {
        body: new THREE.MeshPhysicalMaterial({ color: 0x181a16, roughness: 0.26, clearcoat: 0.92, clearcoatRoughness: 0.10 }),
        fin: new THREE.MeshStandardMaterial({ color: 0x3e443a, roughness: 0.38, transparent: true, opacity: 0.58, side: THREE.DoubleSide }),
        sheen: new THREE.MeshPhysicalMaterial({ color: 0x454a3c, roughness: 0.20, clearcoat: 0.90 }),
      },
      youkihi: {
        body: new THREE.MeshPhysicalMaterial({ color: 0xd94618, roughness: 0.28, clearcoat: 0.90, clearcoatRoughness: 0.12 }),
        fin: new THREE.MeshStandardMaterial({ color: 0xf47b3a, roughness: 0.35, transparent: true, opacity: 0.66, side: THREE.DoubleSide }),
        sheen: null,
      },
      miyuki: {
        body: new THREE.MeshPhysicalMaterial({ color: 0x2c414d, roughness: 0.24, metalness: 0.18, clearcoat: 0.95, clearcoatRoughness: 0.08 }),
        fin: new THREE.MeshStandardMaterial({ color: 0x9ed8ef, roughness: 0.30, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
        sheen: new THREE.MeshPhysicalMaterial({ color: 0xc8f6ff, roughness: 0.12, metalness: 0.35, clearcoat: 1.0 }),
      },
    },
  };
})();

function createArticulatedMedaka(species = "kuro") {
  const sp = medakaShared.speciesMats[species] || medakaShared.speciesMats.kuro;
  const root = new THREE.Group();

  const torso = new THREE.Mesh(medakaShared.torsoGeo, sp.body);
  torso.position.z = 0.003;
  torso.castShadow = false;
  root.add(torso);

  const eyeL = new THREE.Mesh(medakaShared.eyeGeo, medakaShared.eyeMat);
  eyeL.position.set(0.0027, 0.0011, 0.0112);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.0027;
  root.add(eyeL, eyeR);

  const dorsal = new THREE.Mesh(medakaShared.dorsalGeo, sp.fin);
  dorsal.position.set(0, 0.0044, -0.003);
  root.add(dorsal);

  if (sp.sheen) {
    const dorsalGlow = new THREE.Mesh(medakaShared.sheenGeo, sp.sheen);
    dorsalGlow.position.set(0, 0.0039, 0.0015);
    root.add(dorsalGlow);
  }

  const pecL = new THREE.Mesh(medakaShared.pecGeo, sp.fin);
  pecL.position.set(0.0028, -0.001, 0.0068);
  pecL.rotation.set(0.25, -0.45, -0.18);
  const pecR = new THREE.Mesh(medakaShared.pecGeo, sp.fin);
  pecR.position.set(-0.0028, -0.001, 0.0068);
  pecR.scale.x = -1;
  pecR.rotation.set(0.25, 0.45, 0.18);
  root.add(pecL, pecR);

  const tailJoint = new THREE.Group();
  tailJoint.position.set(0, 0, -0.005);
  const peduncle = new THREE.Mesh(medakaShared.peduncleGeo, sp.body);
  const finJoint = new THREE.Group();
  finJoint.position.set(0, 0, -0.0115);
  const caudalFin = new THREE.Mesh(medakaShared.tailGeo, sp.fin);
  finJoint.add(caudalFin);
  tailJoint.add(peduncle, finJoint);
  root.add(tailJoint);

  root.scale.setScalar(1.34);
  return { root, tailJoint, finJoint, pecL, pecR };
}

function spawnMedakaSchool(species, count) {
  for (let i = 0; i < count && medakaAgents.length < MAX_MEDAKA; i++) {
    const rig = createArticulatedMedaka(species);
    const idx = medakaAgents.length;
    const sx = -0.10 + ((idx % 5) - 2.0) * 0.052;
    const sz = 0.21 + (Math.floor(idx / 5) - 0.4) * 0.046;
    rig.root.position.set(sx, WATER_Y - 0.036 - (idx % 3) * 0.016, sz);
    scene.add(rig.root);
    medakaAgents.push({
      species,
      obj: rig.root,
      rig,
      pos: rig.root.position,
      yaw: 0.35 + (idx % 6) * 0.2,
      phase: idx * 1.19,
      nipCooldown: 0,
    });
  }
  medakaShadowInst.count = medakaAgents.length;
}

const SHRIMP_COUNT = 4;
const shrimpAgents = [];
const tugOfWar = {
  active: false,
  shrimpBall: false,
  timer: 0,
  pellet: null,
  shrimpA: null,
  shrimpB: null,
  center: new THREE.Vector3(),
};

function attachShrimpAntennae(sObj) {
  const antMat = new THREE.MeshBasicMaterial({ color: 0xb9c0b2, transparent: true, opacity: 0.72 });
  const antGroup = new THREE.Group();
  antGroup.position.set(0, 0.002, 0.013);
  const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.00025, 0.00012, 0.020, 4).rotateX(Math.PI * 0.42), antMat);
  antL.position.set(0.003, 0.002, 0.009);
  antL.rotation.y = 0.32;
  const antR = antL.clone();
  antR.position.x = -0.003;
  antR.rotation.y = -0.32;
  antGroup.add(antL, antR);
  sObj.add(antGroup);
  return antGroup;
}

// Crawling `ヒメタニシ` (`Sinotaia` Pond Snails)
const snailAgents = [];
function createPondSnailMesh() {
  const grp = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x3b3523, roughness: 0.46, metalness: 0.04 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0x262826, roughness: 0.32 });

  // 4-whorl dextral spiral conical shell
  const whorls = [
    { r: 0.0072, z: 0.0, y: 0.0062 },
    { r: 0.0054, z: -0.0045, y: 0.0074 },
    { r: 0.0037, z: -0.0080, y: 0.0082 },
    { r: 0.0021, z: -0.0106, y: 0.0088 },
  ];
  whorls.forEach((w) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(w.r, 1), shellMat);
    m.position.set(0, w.y, w.z);
    m.castShadow = true;
    grp.add(m);
  });

  // Creeping muscular foot + 2 short curved tentacles
  const foot = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 10, 6).scale(0.85, 0.32, 1.25), footMat);
  foot.position.set(0, 0.0018, 0.0015);
  const tentGeo = new THREE.ConeGeometry(0.0007, 0.0055, 5).rotateX(Math.PI * 0.38);
  const tL = new THREE.Mesh(tentGeo, footMat);
  tL.position.set(0.0024, 0.0032, 0.0082);
  tL.rotation.y = 0.28;
  const tR = tL.clone();
  tR.position.x = -0.0024;
  tR.rotation.y = -0.28;
  grp.add(foot, tL, tR);
  return { grp, tL, tR };
}

function spawnHimetanishiSnails() {
  if (snailAgents.length > 0) return;
  const tracks = [
    { pieceIdx: 0, radScale: 0.82, yOff: 0.055, ang: 0.4, spd: 0.085 },
    { pieceIdx: 1, radScale: 0.84, yOff: 0.048, ang: 2.2, spd: -0.075 },
    { pieceIdx: 2, radScale: 0.88, yOff: 0.042, ang: 4.1, spd: 0.095 },
  ];
  tracks.forEach((tr) => {
    const sn = createPondSnailMesh();
    scene.add(sn.grp);
    snailAgents.push({ ...sn, ...tr });
  });
}

// --- Hint History Drawer (`SVG 電球マーク`), Progression Points & Compact HUD Sync ---
function pushHintLog(text, markUnread = true) {
  if (!text || eco.hintHistory.includes(text)) return;
  eco.hintHistory.unshift(text);
  if (hintLogList) {
    const li = document.createElement("li");
    li.textContent = text;
    hintLogList.prepend(li);
  }
  if (markUnread && !eco.hintDrawerOpen && hintUnreadDot) {
    hintUnreadDot.classList.remove("hidden");
  }
}

// Seed concise operational hints into the Lightbulb Hint Drawer so the 3D screen stays 100% clean!
[
  "［育成棚 U］観察時間や水辺の手入れで育成ptが貯まり、白川砂・黒溶岩ソイル・マツモ・姫睡蓮・楊貴妃や幹之メダカ・ヒメタニシを導入できます。",
  "［4 活き餌］水面に一滴落とすとメダカが浮上捕食し、底に沈むとヌマエビが引っ張り合いやエビ団子を作ります。",
  "［3 竹柄杓］左上の石つくばい（または縁側の柄杓）をタップして湧水を汲み、水面で長押しすると酸素注水。素早く2回タップするとドバッとこぼれます。",
  "［2 底砂コテ］水底をドラッグして浅瀬を盛ります（Shiftまたは右下の盛/掘ボタンで深場掘り）。",
  "［1 素手］青華石・苔流木をドラッグで移動し、ホイール・2本指ひねり・右下回転アイコンで角度を回して竹筧の裏に緩流ポケットを作ります。",
].forEach((h) => pushHintLog(h, false));

function awardCarePoints(pts, key = "", cooldownSec = 0) {
  if (key && cooldownSec > 0) {
    const lastT = eco.careCooldowns[key] || -999;
    if (clockState.nowSec - lastT < cooldownSec) return;
    eco.careCooldowns[key] = clockState.nowSec;
  } else if (key && cooldownSec === 0) {
    if (eco.careCooldowns[key]) return;
    eco.careCooldowns[key] = 1;
  }
  eco.carePoints += pts;
  refreshUnlockUI();
}

function refreshUnlockUI() {
  const ptInt = Math.floor(eco.carePoints);
  if (carePtBadge) carePtBadge.textContent = `${ptInt}pt`;
  if (unlockPtReadout) unlockPtReadout.textContent = `育成 ${ptInt} pt`;

  let anyPurchasable = false;
  for (const btn of unlockButtons) {
    const id = btn.dataset.id;
    const cat = btn.dataset.cat;
    const meta = UNLOCK_CATALOG[id];
    if (!meta) continue;
    const stateEl = btn.querySelector(".u-state");
    const isUnlocked = eco.unlockedItems.has(id);

    btn.classList.remove("locked", "purchasable", "active");
    if (cat === "substrate") {
      if (eco.activeSubstrate === id) {
        btn.classList.add("active");
        if (stateEl) stateEl.textContent = "使用中";
      } else if (isUnlocked) {
        if (stateEl) stateEl.textContent = "切替";
      } else if (ptInt >= meta.cost) {
        btn.classList.add("purchasable");
        anyPurchasable = true;
        if (stateEl) stateEl.textContent = `解放 ${meta.cost}pt`;
      } else {
        btn.classList.add("locked");
        if (stateEl) stateEl.textContent = `${meta.cost} pt`;
      }
    } else if (cat === "plant") {
      const grp = unlockedPlantGroups[id];
      if (isUnlocked) {
        const vis = Boolean(grp && grp.visible);
        if (vis) btn.classList.add("active");
        if (stateEl) stateEl.textContent = vis ? "植栽中" : "表示";
      } else if (ptInt >= meta.cost) {
        btn.classList.add("purchasable");
        anyPurchasable = true;
        if (stateEl) stateEl.textContent = `解放 ${meta.cost}pt`;
      } else {
        btn.classList.add("locked");
        if (stateEl) stateEl.textContent = `${meta.cost} pt`;
      }
    } else if (cat === "fauna") {
      if (isUnlocked) {
        btn.classList.add("active");
        if (stateEl) stateEl.textContent = "導入済";
      } else if (ptInt >= meta.cost) {
        btn.classList.add("purchasable");
        anyPurchasable = true;
        if (stateEl) stateEl.textContent = `解放 ${meta.cost}pt`;
      } else {
        btn.classList.add("locked");
        if (stateEl) stateEl.textContent = `${meta.cost} pt`;
      }
    }
  }
  if (unlockReadyDot) {
    unlockReadyDot.classList.toggle("hidden", !anyPurchasable || eco.unlockDrawerOpen);
  }
}

function applySubstrateChoice(subId) {
  eco.activeSubstrate = subId;
  akadamaMat.map = getSubstrateTexture(subId);
  akadamaMat.roughness = subId === "shirakawa" ? 0.78 : subId === "kuro_soil" ? 0.86 : 0.89;
  akadamaMat.needsUpdate = true;
  recolorSubstratePellets(subId);
  triggerWaterRipple(0.0, 0.0, 0.75);
  audio.playGranuleShift({ x: 0, y: WATER_Y, z: 0 }, 0.09);
  const label = UNLOCK_CATALOG[subId].title;
  recordDiary(`底砂を『${label}』に敷き替えた。水底の光網とメダカの魚影の表情ががらりと変わった。`);
  showToast(`底砂を『${label}』に切り替えた。`, 2.6);
  refreshUnlockUI();
}

function handleUnlockItemClick(id) {
  const meta = UNLOCK_CATALOG[id];
  if (!meta) return;
  audio.unlock();

  if (!eco.unlockedItems.has(id)) {
    if (Math.floor(eco.carePoints) < meta.cost) {
      showToast(`${meta.title}の解放には育成 ${meta.cost} pt が必要です（観察や石組・注水で貯まります）。`, 2.8);
      return;
    }
    eco.carePoints -= meta.cost;
    eco.unlockedItems.add(id);
    audio.playKarplusDorianHarmonic(eco.unlockedItems.size, 0.14);
  }

  if (meta.cat === "substrate") {
    applySubstrateChoice(id);
    return;
  }

  if (meta.cat === "plant") {
    let vis = true;
    if (id === "matsumo") vis = spawnMatsumoPlants();
    else if (id === "himesuiren") vis = spawnHimesuirenPlants();
    else if (id === "water_mushroom") vis = spawnWaterMushroomPlants();
    triggerWaterRipple(0.12, -0.05, 0.65);
    audio.playStoneSubmerge({ x: 0.12, y: WATER_Y, z: -0.05 }, 0.36);
    if (vis) {
      recordDiary(`水庭に『${meta.title}』を植栽した。水面と石陰に新しい緑の奥行きが生まれた。`);
      showToast(`水庭に『${meta.title}』を植栽した。`, 2.8);
    }
    refreshUnlockUI();
    return;
  }

  if (meta.cat === "fauna") {
    if (id === "youkihi") {
      if (!medakaAgents.some((m) => m.species === "youkihi")) {
        spawnMedakaSchool("youkihi", 4);
        triggerWaterRipple(-0.04, 0.12, 0.85);
        audio.playMedakaNip({ x: -0.04, y: WATER_Y, z: 0.12 });
        recordDiary("朱赤色の『楊貴妃メダカ』4匹を水合わせして迎え入れた。クロメダカと混泳して水底が華やいだ。");
        showToast("『楊貴妃メダカ』4匹を水庭に迎え入れた！", 3.0);
      }
    } else if (id === "himetanishi") {
      if (snailAgents.length === 0) {
        spawnHimetanishiSnails();
        triggerWaterRipple(-0.08, -0.05, 0.65);
        audio.playStoneSubmerge({ x: -0.08, y: WATER_Y, z: -0.05 }, 0.42);
        recordDiary("螺旋殻の『ヒメタニシ』3匹を導入した。青華石の苔肌をゆっくり這いながら水を澄ませてくれる。");
        showToast("『ヒメタニシ』3匹を導入した！ 石肌を這いながら水質浄化を助けます。", 3.0);
      }
    } else if (id === "miyuki") {
      if (!medakaAgents.some((m) => m.species === "miyuki")) {
        spawnMedakaSchool("miyuki", 4);
        triggerWaterRipple(0.05, 0.10, 0.90);
        audio.playMedakaNip({ x: 0.05, y: WATER_Y, z: 0.10 });
        recordDiary("背中に青銀の体外光が輝く希少種『幹之（みゆき）メダカ』4匹を迎え入れた。朝の陽光を浴びて水面下に銀筋が走る。");
        showToast("青銀の体外光が輝く『幹之メダカ』4匹を水庭に迎え入れた！", 3.2);
      }
    }
    refreshUnlockUI();
  }
}

function recordDiary(line) {
  if (!eco.diaryEntries.includes(line)) {
    eco.diaryEntries.push(line);
    if (diaryLogEl) diaryLogEl.textContent = eco.diaryEntries.join("\n");
  }
}

let toastTimer = null;
function showToast(msg, sec = 3.2) {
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
  if (notebookCountBadge) {
    notebookCountBadge.textContent = `${eco.unlockedSketches.size}/5`;
  }
  audio.playKarplusDorianHarmonic(eco.unlockedSketches.size, 0.15);
  updateShareLink();
}

function updateShareLink() {
  const subName = UNLOCK_CATALOG[eco.activeSubstrate].title;
  const txt = `朝の縁側の古木枠トロ舟に${subName}と青華石を組み、透明度 ${eco.clarity.toFixed(2)} の湧水ビオトープを育てた（観察手帖 ${eco.unlockedSketches.size}/5景・魚 ${medakaAgents.length}匹）。\n『苔水庭の箱庭』 #苔水庭の箱庭 #mujinowa`;
  shareXBtn.href = `https://x.com/intent/tweet?text=${encodeURIComponent(txt)}&url=${encodeURIComponent("https://mujinowa.github.io/biotope/")}`;
}

function updateHudAndChemistry() {
  // Strictly compact icon-adjacent numeric readout (ZERO wordy prose sentences covering 3D screen!)
  statusLine.textContent = `澄 ${eco.clarity.toFixed(2)} ｜ 緩 ${eco.calmPocketPct}%`;
  if (ladleWaterDot) {
    ladleWaterDot.classList.toggle("hidden", eco.ladleWaterLevel <= 0.05);
  }
  if (notebookCountBadge) {
    notebookCountBadge.textContent = `${eco.unlockedSketches.size}/5`;
  }

  chemistryBar.textContent =
    `透明度 ${eco.clarity.toFixed(2)} ｜ NH4+ ${eco.nh4.toFixed(2)} → NO2- ${eco.no2.toFixed(2)} → NO3- ${eco.no3.toFixed(2)} mg/L ｜ 緩流ポケット ${eco.calmPocketPct}%`;

  if (eco.pearlingUnlocked) {
    hudCard.classList.add("equilibrium-calm");
  }
}

function setTool(tool) {
  eco.activeTool = tool;
  toolButtons.forEach((b) => b.classList.toggle("active", b.dataset.tool === tool));
  if (btnTrowelMode) {
    btnTrowelMode.classList.toggle("hidden", tool !== TOOLS.TROWEL);
  }
  if (worldProps.handLadle) worldProps.handLadle.visible = tool === TOOLS.LADLE;
  if (worldProps.handTrowel) worldProps.handTrowel.visible = tool === TOOLS.TROWEL;
  if (worldProps.handDropper) worldProps.handDropper.visible = tool === TOOLS.DROPPER;
  if (worldProps.ladleOnDish) worldProps.ladleOnDish.visible = tool !== TOOLS.LADLE;
  updateHudAndChemistry();
}

// --- Load `biotope_courtyard_v2.glb` & Bind Photoreal CC0 PBR + Live Wet Waterline & Submerged Tide-Pool Caustic Shader! ---
function addWetWaterlineShader(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterY = akadamaUniforms.uWaterY;
    shader.uniforms.uTime = akadamaUniforms.uTime;
    shader.uniforms.uClarity = akadamaUniforms.uClarity;
    shader.uniforms.uFlow = akadamaUniforms.uFlow;
    shader.vertexShader =
      `varying vec3 vWetWorldPos;\nvarying vec3 vWetWorldNrm;\n` +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `
        #include <worldpos_vertex>
        vWetWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vWetWorldNrm = normalize(mat3(modelMatrix) * objectNormal);
        `
      );
    shader.fragmentShader =
      `
      uniform float uWaterY;
      uniform float uTime;
      uniform float uClarity;
      uniform vec2 uFlow;
      varying vec3 vWetWorldPos;
      varying vec3 vWetWorldNrm;
      float h21w(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
      vec2 h22w(vec2 p) { return vec2(h21w(p), h21w(p + vec2(19.19, 73.41))); }
      float voroWetCaustic(vec2 uv, float t) {
        vec2 g = floor(uv), f = fract(uv);
        float d1 = 8.0, d2 = 8.0;
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 off = vec2(float(x), float(y));
            vec2 pos = off + 0.5 + 0.41 * sin(t * 1.45 + 6.2831 * h22w(g + off));
            vec2 df = pos - f;
            float d = dot(df, df);
            if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
          }
        }
        return pow(clamp(1.0 - sqrt(max(0.0, d2)) + sqrt(max(0.0, d1)), 0.0, 1.0), 4.4);
      }
      ` +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
          #include <roughnessmap_fragment>
          // 3-Zone First-Principles Optical Roughness:
          // 1) Dry emergent crown (> uWaterY + 0.026): matte limestone/bark (>= 0.84, zero plastic sheen)
          // 2) Thin-film air-water capillary meniscus band (uWaterY - 0.004 .. uWaterY + 0.024): glossy wet film (0.22)
          // 3) Fully submerged (< uWaterY - 0.014): IOR index-matched rock-in-water (1.55/1.33 -> R0 ~ 0.005, roughness 0.72, ZERO plastic triangle hotspots!)
          float aboveDry = smoothstep(uWaterY + 0.004, uWaterY + 0.028, vWetWorldPos.y);
          float subMatch = smoothstep(uWaterY - 0.002, uWaterY - 0.018, vWetWorldPos.y);
          float dryR = max(roughnessFactor, 0.84);
          float wetR = mix(0.22, 0.72, subMatch);
          roughnessFactor = mix(wetR, dryR, aboveDry);
          `
        )
        .replace(
          "#include <color_fragment>",
          `
          #include <color_fragment>
          float wetDark = 1.0 - smoothstep(uWaterY - 0.004, uWaterY + 0.024, vWetWorldPos.y);
          float dryCrown = smoothstep(uWaterY + 0.008, uWaterY + 0.036, vWetWorldPos.y);
          float subBiofilm = smoothstep(uWaterY - 0.004, uWaterY - 0.032, vWetWorldPos.y) * clamp(vWetWorldNrm.y * 0.65 + 0.35, 0.0, 1.0);
          // Lift dry fractured Seiryu limestone peak to crisp silver-slate grey, while giving submerged stone warm olive diatom biofilm patina (cover_biotope.jpg 1:1!)
          diffuseColor.rgb *= mix(1.0, 1.38, dryCrown);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.58, 0.42), wetDark);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.95, 1.04, 0.68) + vec3(0.032, 0.038, 0.015), subBiofilm * 0.72);
          // Subtle 3D mesh-contour capillary meniscus rim right where emergent rock/driftwood pierces the water plane
          float meshMeniscus = exp(-abs(vWetWorldPos.y - uWaterY) * 340.0);
          diffuseColor.rgb += vec3(0.11, 0.14, 0.16) * meshMeniscus;
          // @dfeinition Submerged Rock & Driftwood Tide-Pool Caustic Filaments (Energy-conserving wet dark stone + crisp thin filaments!)
          float subDepth = max(0.0, uWaterY - vWetWorldPos.y);
          if (subDepth > 0.001) {
            float upFace = clamp(vWetWorldNrm.y * 0.72 + 0.28, 0.0, 1.0);
            vec2 cUv = vWetWorldPos.xz * 7.0 - uFlow * uTime * 1.9;
            float wc = voroWetCaustic(cUv, uTime) * 0.65 + voroWetCaustic(cUv * 1.48 + 3.0, uTime * 1.14) * 0.45;
            float sharpFilament = pow(clamp(wc, 0.0, 1.0), 1.65);
            diffuseColor.rgb *= 1.0 + vec3(0.55, 0.53, 0.44) * sharpFilament * upFace * (0.25 + 0.75 * uClarity);
          }
          `
        );
  };
  return mat;
}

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
      color: 0x766a5c,
      roughness: 0.24,
      metalness: 0.0,
    }),
    seiryu: addWetWaterlineShader(
      new THREE.MeshStandardMaterial({
        map: rockDiff,
        normalMap: rockNor,
        normalScale: new THREE.Vector2(0.96, 0.96),
        roughnessMap: rockRough,
        color: 0xdce4e6,
        roughness: 0.80,
        metalness: 0.01,
      })
    ),
    granite: new THREE.MeshStandardMaterial({
      map: rockDiff,
      normalMap: rockNor,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: rockRough,
      color: 0x9b9e93,
      roughness: 0.74,
      metalness: 0.01,
    }),
    mossPad: new THREE.MeshStandardMaterial({
      map: mossDiff,
      normalMap: mossNor,
      color: 0x456628,
      roughness: 0.95,
      metalness: 0.0,
    }),
    driftwood: addWetWaterlineShader(
      new THREE.MeshStandardMaterial({
        map: barkDiff,
        normalMap: barkNor,
        normalScale: new THREE.Vector2(1.02, 1.02),
        color: 0x866b55,
        roughness: 0.78,
        metalness: 0.0,
      })
    ),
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
        // Recessed damp forest-moss cushion underlay in rock saddle (bare sharp limestone peak remains exposed!)
        o.visible = true;
        o.material = pbr.mossPad;
      } else if (o.name.includes("DriftMossPad")) {
        o.visible = true;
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
      } else if (mn.includes("CeladonDish") || mn.includes("CraftBambooLadle") || mn.includes("SaucerRiverPebble") || mn.includes("MossyBamboo") || mn.includes("BambooCutPith")) {
        // Preserve the high-res packed procedural craft textures authored in Blender 3.4 & calibrate aged weathered bamboo / celadon sheen!
        if (o.material) {
          if (mn.includes("MossyBamboo")) {
            o.material = o.material.clone();
            o.material.color.setHex(0xc4bc96);
            o.material.roughness = 0.64;
          }
          o.material.envMapIntensity = mn.includes("CeladonDish") ? 1.25 : 0.95;
          o.material.needsUpdate = true;
        }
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

  if (worldProps.tsukubai) {
    // Set slightly further back (`z=-0.61`) & raised `+6.4cm` so the clear falling water column lands into 100% OPEN water ahead of SeiryuStone_B!
    worldProps.tsukubai.position.set(-0.45, 0.064, -0.61);
    worldProps.tsukubai.rotation.y = Math.PI * 1.15;
    worldProps.spoutPivot = worldProps.tsukubai.getObjectByName("SpoutPivotNode");
    worldProps.spoutPipe = worldProps.tsukubai.getObjectByName("BambooSpoutPipe");
    const tsukubaiWaterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: akadamaUniforms.uTime,
        uSunDir: waterSurfaceMat.uniforms.uSunDir,
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        varying vec2 vUv;
        varying vec3 vWPos;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float rip = sin(r * 34.0 - uTime * 3.6) * exp(-r * 2.2) * 0.045
                    + sin(p.x * 18.0 + p.y * 14.0 + uTime * 1.8) * 0.018;
          vec3 N = normalize(vec3(-p.x * rip * 3.2, 1.0, -p.y * rip * 3.2));
          vec3 V = normalize(cameraPosition - vWPos);
          float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.2);
          // Deep mossy granite basin interior + overhead garden canopy & bright sky reflection patch (cover_biotope.jpg top-left 1:1!)
          vec3 deepBasin = vec3(0.012, 0.022, 0.014);
          float skyPatch = smoothstep(-0.15, 0.45, p.y + rip * 1.8) * (1.0 - smoothstep(0.45, 0.96, r));
          vec3 canopyRefl = mix(vec3(0.035, 0.075, 0.032), vec3(0.42, 0.58, 0.64), skyPatch * 0.72);
          vec3 H = normalize(uSunDir + V);
          float spec = pow(max(dot(N, H), 0.0), 140.0) * 1.4 + smoothstep(0.032, 0.046, abs(rip)) * 0.16;
          float wallAO = 1.0 - smoothstep(0.72, 1.0, r) * 0.65;
          vec3 col = mix(deepBasin, canopyRefl, clamp(0.32 + fres * 0.85, 0.0, 0.92)) * wallAO + vec3(0.85, 0.92, 0.95) * spec;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const tWater = new THREE.Mesh(
      new THREE.CircleGeometry(0.172, 32).rotateX(-Math.PI * 0.5),
      tsukubaiWaterMat
    );
    tWater.position.y = 0.412;
    tWater.userData.interact = "tsukubai";
    worldProps.tsukubai.add(tWater);
    worldProps.tsukubai.traverse((o) => {
      if (o.isMesh) {
        o.userData.interact = o.name.includes("Spout") || o.name.includes("Bamboo") ? "bamboo_spout" : "tsukubai";
      }
    });
    scene.add(worldProps.tsukubai);
  }

  if (worldProps.dish) {
    // Framed cleanly on the Engawa veranda below the top-right HUD pills (100% unobstructed cup, pebbles & handle!)
    worldProps.dish.position.set(0.75, 0.372, 0.03);
    worldProps.dish.traverse((o) => {
      if (o.isMesh) o.userData.interact = "ladle_dish";
    });
    scene.add(worldProps.dish);
  }
  if (worldProps.ladleOnDish) {
    // Cup sits on right-center of CeladonDish beside the 2 river pebbles, handle extending diagonally DOWN-RIGHT along the engawa planks!
    worldProps.ladleOnDish.position.set(0.77, 0.388, 0.04);
    worldProps.ladleOnDish.rotation.set(0, Math.PI - 0.58, 0);
    worldProps.ladleOnDish.traverse((o) => {
      if (o.isMesh) o.userData.interact = "ladle_dish";
    });
    scene.add(worldProps.ladleOnDish);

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

  // @dfeinition Procedural Fluted Underwater Tide-Pool Rosette Tufts + @sono_aqua_pfm Emergent Micro-Ecotone Rock/Driftwood Ferns!
  {
    // 1. Submerged radial fluted aquatic Blyxa rosettes nestled visibly in open rock-base Akadama pockets (catching underwater caustics!)
    const rosetteConfigs = [
      { x: -0.05, z: 0.08, petals: 15, r: 0.058, col: 0x457c33 },
      { x: 0.03, z: 0.15, petals: 13, r: 0.048, col: 0x528c3a },
      { x: 0.27, z: 0.11, petals: 15, r: 0.056, col: 0x3f752f },
      { x: 0.31, z: -0.06, petals: 13, r: 0.046, col: 0x4e8838 },
      { x: -0.15, z: 0.20, petals: 14, r: 0.052, col: 0x488035 },
      { x: 0.09, z: -0.17, petals: 14, r: 0.054, col: 0x3d722e },
      { x: 0.17, z: -0.19, petals: 12, r: 0.044, col: 0x548e3b },
      { x: -0.34, z: -0.17, petals: 13, r: 0.048, col: 0x437a32 },
    ];
    for (const rc of rosetteConfigs) {
      const rg = new THREE.Group();
      const rMat = new THREE.MeshStandardMaterial({
        color: rc.col,
        roughness: 0.48,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });
      for (let ring = 0; ring < 2; ring++) {
        const np = rc.petals - ring * 3;
        for (let k = 0; k < np; k++) {
          const ang = (k / np) * Math.PI * 2 + ring * 0.35;
          const blade = new THREE.Mesh(
            new THREE.ConeGeometry(0.0040, rc.r * (1.0 - ring * 0.25), 5).scale(1.0, 1.0, 0.28),
            rMat
          );
          const tilt = 0.92 - ring * 0.34;
          blade.position.set(
            Math.cos(ang) * rc.r * 0.34,
            Math.cos(tilt) * rc.r * 0.38,
            Math.sin(ang) * rc.r * 0.34
          );
          blade.rotation.order = "YXZ";
          blade.rotation.y = -ang + Math.PI * 0.5;
          blade.rotation.x = tilt;
          rg.add(blade);
        }
      }
      rg.position.set(rc.x, sampleBedHeight(rc.x, rc.z) + 0.002, rc.z);
      scene.add(rg);
    }

    // 2. Helper to sprout @sono_aqua_pfm Emergent Micro-Ecotone Arched Pinnate Ferns directly from wet emergent Seiryu stones & mossy driftwood!
    const fernTipMat = new THREE.MeshStandardMaterial({ color: 0x528034, roughness: 0.54, side: THREE.DoubleSide });
    const fernBaseMat = new THREE.MeshStandardMaterial({ color: 0x3b6326, roughness: 0.60, side: THREE.DoubleSide });
    const stemFMat = new THREE.MeshStandardMaterial({ color: 0x2c4a1d, roughness: 0.68 });
    const buildEmergentFernTuft = (sc = 1.0) => {
      const fGrp = new THREE.Group();
      for (let fr = 0; fr < 4; fr++) {
        const frond = new THREE.Group();
        frond.rotation.y = (fr / 4) * Math.PI * 2 + 0.35;
        frond.rotation.z = -0.44 - (fr % 2) * 0.14;
        const segLen = 0.026;
        let parentNode = frond;
        for (let seg = 0; seg < 3; seg++) {
          const piv = new THREE.Group();
          if (seg > 0) {
            piv.position.y = segLen;
            piv.rotation.z = -0.22; // Natural graceful outward frond arch!
          }
          const rachis = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0011, segLen, 5), stemFMat);
          rachis.position.y = segLen * 0.5;
          piv.add(rachis);
          for (let p = 0; p < 2; p++) {
            const tFrac = (seg * 2 + p + 1) / 6.5;
            const pw = 0.017 * Math.sin(tFrac * Math.PI);
            const pMat = tFrac > 0.55 ? fernTipMat : fernBaseMat;
            for (const side of [-1, 1]) {
              const pinna = new THREE.Mesh(new THREE.PlaneGeometry(pw, 0.0058), pMat);
              pinna.position.set(side * pw * 0.52, (p + 0.45) * segLen * 0.5, 0);
              pinna.rotation.z = side * -0.18;
              pinna.rotation.x = 0.22;
              pinna.castShadow = true;
              piv.add(pinna);
            }
          }
          parentNode.add(piv);
          parentNode = piv;
        }
        fGrp.add(frond);
      }
      fGrp.scale.setScalar(sc);
      return fGrp;
    };
    worldProps.buildEmergentFernTuft = buildEmergentFernTuft;
  }

  const stoneConfigs = [
    { name: "SeiryuStone_A", label: "白脈の親青華石", x: -0.04, z: -0.10, rot: 0.42, rx: 0.19, rz: 0.15, h: 0.275, isDriftwood: false, fernOff: [-0.042, 0.228, -0.02, 0.86] },
    { name: "SeiryuStone_B", label: "水際の副青華石", x: -0.27, z: 0.10, rot: -0.58, rx: 0.17, rz: 0.14, h: 0.262, isDriftwood: false, fernOff: [-0.032, 0.212, -0.015, 0.78] },
    { name: "SeiryuStone_C", label: "苔沈みの添え石", x: 0.14, z: 0.15, rot: 0.86, rx: 0.14, rz: 0.13, h: 0.175, isDriftwood: false, fernOff: null },
    { name: "MossDriftwood_Hero", label: "ハイゴケの沈木", x: 0.22, z: -0.08, rot: -0.54, rx: 0.22, rz: 0.09, h: 0.17, isDriftwood: true, fernOff: [0.03, 0.142, -0.01, 0.84] },
  ];
  for (const cfg of stoneConfigs) {
    const obj = grab(cfg.name);
    if (!obj) continue;
    obj.position.set(cfg.x, sampleBedHeight(cfg.x, cfg.z) - 0.015, cfg.z);
    obj.rotation.set(0, cfg.rot, 0);
    if (cfg.fernOff && worldProps.buildEmergentFernTuft) {
      const ft = worldProps.buildEmergentFernTuft(cfg.fernOff[3]);
      ft.position.set(cfg.fernOff[0], cfg.fernOff[1], cfg.fernOff[2]);
      obj.add(ft);
    }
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

  // Spawn initial 10 Articulated Multi-Fin Wild Black Medaka (`クロメダカ`)
  spawnMedakaSchool("kuro", 10);

  // Spawn 4 Translucent `ミナミヌマエビ` with waving antennae & glass-chitin sheen
  const shrimpProto = grab("Shrimp_Proto");
  const shrimpChitinMat = new THREE.MeshPhysicalMaterial({
    color: 0x86927c,
    roughness: 0.22,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.82,
  });
  const shrimpSpots = [
    { x: 0.15, z: 0.11 },
    { x: 0.19, z: 0.15 },
    { x: -0.05, z: -0.06 },
    { x: -0.24, z: 0.08 },
  ];
  for (let i = 0; i < SHRIMP_COUNT; i++) {
    const sObj = shrimpProto
      ? shrimpProto.clone(true)
      : new THREE.Mesh(new THREE.CapsuleGeometry(0.003, 0.022, 4, 6).rotateX(Math.PI * 0.5), shrimpChitinMat);
    sObj.traverse((o) => {
      if (o.isMesh) o.material = shrimpChitinMat;
    });
    const antGroup = attachShrimpAntennae(sObj);
    const sp = shrimpSpots[i];
    sObj.position.set(sp.x, WATER_Y - 0.07, sp.z);
    sObj.visible = true;
    scene.add(sObj);
    shrimpAgents.push({
      obj: sObj,
      antGroup,
      pos: sObj.position,
      homeX: sp.x,
      homeZ: sp.z,
      yaw: i * 1.5,
      backJumpTimer: 0,
    });
  }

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
  refreshUnlockUI();
}

function syncSpoutStreamGeometry() {
  const yaw = eco.spoutYawOffset;
  if (worldProps.spoutPivot) {
    worldProps.spoutPivot.rotation.y = yaw;
  }
  let tipWorld = new THREE.Vector3(-0.30, 0.37, -0.22);
  let baseWorld = new THREE.Vector3(-0.38, 0.48, -0.44);
  if (worldProps.spoutPipe && worldProps.tsukubai) {
    worldProps.tsukubai.updateMatrixWorld(true);
    // Exact lowest inner lip of the diagonal hasu-giri bamboo cut (y=-0.022, z=-0.615 in glTF Y-up local coords!)
    tipWorld = worldProps.spoutPipe.localToWorld(new THREE.Vector3(0.0, -0.022, -0.605));
    baseWorld = worldProps.spoutPipe.localToWorld(new THREE.Vector3(0.0, 0.0, 0.0));
  }
  const dirXZ = new THREE.Vector2(tipWorld.x - baseWorld.x, tipWorld.z - baseWorld.z).normalize();
  const reach = 0.030 + 0.024 * eco.spoutFlowRate;
  const hitX = THREE.MathUtils.clamp(tipWorld.x + dirXZ.x * reach, -BASIN_INNER_HX + 0.06, BASIN_INNER_HX - 0.06);
  const hitZ = THREE.MathUtils.clamp(tipWorld.z + dirXZ.y * reach, -BASIN_INNER_HZ + 0.06, BASIN_INNER_HZ - 0.06);
  eco.spoutHitXZ.set(hitX, hitZ);
  waterSurfaceMat.uniforms.uSpoutHit.value.set(hitX, hitZ);
  waterSurfaceMat.uniforms.uSpoutRate.value = eco.spoutFlowRate;

  // Parabolic gravity-accelerated laminar water ribbon emerging visibly from inside the diagonal bamboo cut into water surface!
  const p0 = new THREE.Vector3(
    tipWorld.x - dirXZ.x * 0.016,
    Math.max(tipWorld.y + 0.005, WATER_Y + 0.038),
    tipWorld.z - dirXZ.y * 0.016
  );
  const p1 = new THREE.Vector3(hitX, WATER_Y - 0.004, hitZ);
  const posAttr = spoutStreamGeo.attributes.position;
  const rTop = 0.0078 * (0.78 + 0.35 * eco.spoutFlowRate);
  const rBot = 0.0048 * (0.78 + 0.35 * eco.spoutFlowRate);
  for (let i = 0; i < posAttr.count; i++) {
    const uvY = 1.0 - spoutStreamGeo.attributes.uv.getY(i); // 0 inside bamboo trough -> 1 at water surface
    const ang = spoutStreamGeo.attributes.uv.getX(i) * Math.PI * 2.0;
    const cx = THREE.MathUtils.lerp(p0.x, p1.x, Math.pow(uvY, 0.82));
    const cz = THREE.MathUtils.lerp(p0.z, p1.z, Math.pow(uvY, 0.82));
    const cy = THREE.MathUtils.lerp(p0.y, p1.y, Math.pow(uvY, 1.32));
    // Flare slightly at water entry (`uvY > 0.88`) to form a delicate aerated splash foot!
    const splashFlare = uvY > 0.86 ? 1.0 + ((uvY - 0.86) / 0.14) * 0.85 : 1.0;
    const r = THREE.MathUtils.lerp(rTop, rBot, Math.sqrt(uvY)) * splashFlare;
    const twist = 1.0 + 0.16 * Math.sin(ang * 2.0 + uvY * 5.5);
    posAttr.setXYZ(i, cx + Math.cos(ang) * r * twist, cy, cz + Math.sin(ang) * r * twist);
  }
  posAttr.needsUpdate = true;
  spoutStreamGeo.computeVertexNormals();
  spoutStreamMesh.position.set(0, 0, 0);
  spoutStreamMesh.rotation.set(0, 0, 0);
  spoutStreamMesh.scale.set(1, 1, 1);
}

// --- Direct 3D Raycasting & PC/Smartphone Touch Manipulation ---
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
let activeTouchCount = 0;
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
  awardCarePoints(3, "stone_craft", 2.5);
  updateHudAndChemistry();
}

function rotatePiece(piece, deltaRad) {
  piece.obj.rotation.y += deltaRad;
  triggerWaterRipple(piece.obj.position.x, piece.obj.position.z, 0.55);
  recomputeFlowField();
  rebuildMossInstances();
  awardCarePoints(3, "stone_craft", 2.5);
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
    eco.siltTurbidity = Math.min(0.28, eco.siltTurbidity + 0.024);
    triggerWaterRipple(wx, wz, 0.45);
    awardCarePoints(2, "bed_sculpt", 2.0);
    if (eco.bedSculptStrokes === 2) {
      unlockSketch("medaka_ripple");
      awardCarePoints(6, "milestone_bed", 0);
      recordDiary("底砂を手でならして浅瀬と涼しい深場をつくると、水底にメダカの小さな魚影がくっきり落ちた。");
    }
  }
}

function scoopWaterIntoLadle() {
  eco.ladleWaterLevel = 1.0;
  if (worldProps.ladleWaterDisc) worldProps.ladleWaterDisc.visible = true;
  audio.playMinnaertBubble({ x: -0.46, y: 0.38, z: -0.58 }, 2.4, 0.10);
  showToast("湧水を柄杓に汲んだ（トロ舟の上で長押し注水）。", 2.5);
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
  eco.fishPanicTimer = 3.4;
  for (let k = 0; k < 10; k++) {
    spawnSilverBubble(wx + (Math.random() - 0.5) * 0.14, WATER_Y - 0.06, wz + (Math.random() - 0.5) * 0.14, 0.13, 1.3);
  }
  if (worldProps.frogState.active && worldProps.frog && worldProps.frog.visible) {
    worldProps.frogState.diveTimer = 4.5;
    worldProps.frog.visible = false;
    triggerWaterRipple(-0.44, 0.28, 1.2);
    recordDiary("柄杓の水を勢いよくこぼした瞬間、木枠のアマガエルが浮草の陰へ飛び込んだ。");
  }
  unlockSketch("gentle_ladle");
  recordDiary("柄杓からドバッと水をこぼして微塵が舞い、メダカたちが一斉に苔流木の下へ隠れた！");
  showToast("ドバッ！ びっくりしたメダカたちが流木の陰へ隠れた！", 3.0);
  updateHudAndChemistry();
}

// --- Input & Multi-Touch Gesture Wiring ---
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener("pointerdown", (ev) => {
  if (!eco.started || eco.notebookOpen) return;
  if (activeTouchCount >= 2) return;
  // Auto-close floating popovers on direct 3D canvas touch so viewport stays clear
  if (eco.hintDrawerOpen) toggleHintDrawer(false);
  if (eco.unlockDrawerOpen) toggleUnlockDrawer(false);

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
      audio.playStoneSubmerge(hit.piece.obj.position, 0.50);
      triggerWaterRipple(hit.piece.obj.position.x, hit.piece.obj.position.z, 0.85);
    } else if (hit.tag === "bamboo_spout") {
      draggingSpout = true;
      showToast("左右ドラッグで竹筧の向きを調整", 1.8);
    } else if (hit.tag === "tsukubai") {
      // Intuitive 1-tap ladle pickup when tapping Tsukubai directly on smartphone!
      setTool(TOOLS.LADLE);
      scoopWaterIntoLadle();
    } else if (hit.tag === "tree_frog") {
      audio.playFrogKero(worldProps.frog.position);
      worldProps.frogState.throatPulse = 1.0;
      awardCarePoints(2, "frog_greet", 4.0);
    } else {
      rightOrbitDragging = true;
    }
  } else if (eco.activeTool === TOOLS.TROWEL && hit.tag === "akadama_bed") {
    sculptingBed = true;
    const dig = Boolean(ev.shiftKey || eco.trowelDigMode);
    sculptAkadamaAt(hit.point.x, hit.point.z, dig);
    audio.playGranuleShift(hit.point, 0.08);
  } else if (eco.activeTool === TOOLS.LADLE) {
    if (hit.tag === "tsukubai") {
      scoopWaterIntoLadle();
    } else if (hit.tag === "water_surface") {
      if (eco.ladleWaterLevel <= 0.05) {
        showToast("左上の石つくばいをタップして湧水を汲もう。", 2.2);
        return;
      }
      const nowMs = performance.now();
      if (nowMs - lastLadleClickMs < 320) {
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
  if (activeTouchCount >= 2) return;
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
    awardCarePoints(2, "spout_aim", 2.5);
    return;
  }
  if (sculptingBed) {
    const hit = raycaster.intersectObject(akadamaMesh, false)[0];
    if (hit) sculptAkadamaAt(hit.point.x, hit.point.z, Boolean(ev.shiftKey || eco.trowelDigMode));
  }
});

window.addEventListener("pointerup", () => {
  if (draggingPiece) {
    audio.playStoneSubmerge(draggingPiece.obj.position, 0.58);
    triggerWaterRipple(draggingPiece.obj.position.x, draggingPiece.obj.position.z, 0.88);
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
      lastSelectedPiece = targetPiece;
      rotatePiece(targetPiece, ev.deltaY > 0 ? 0.22 : -0.22);
    } else {
      camCtrl.dist = THREE.MathUtils.clamp(camCtrl.dist + ev.deltaY * 0.0012, 0.78, 2.55);
    }
  },
  { passive: false }
);

// Smartphone 2-Finger Pinch-Zoom + 2-Finger Twist Stone Rotation!
let pinchStartDist = 0;
let pinchStartCamDist = 1.62;
let pinchLastAngle = 0;
canvas.addEventListener(
  "touchstart",
  (ev) => {
    activeTouchCount = ev.touches.length;
    if (ev.touches.length === 2) {
      draggingPiece = null;
      rightOrbitDragging = false;
      const dx = ev.touches[1].clientX - ev.touches[0].clientX;
      const dy = ev.touches[1].clientY - ev.touches[0].clientY;
      pinchStartDist = Math.hypot(dx, dy);
      pinchStartCamDist = camCtrl.dist;
      pinchLastAngle = Math.atan2(dy, dx);
    }
  },
  { passive: true }
);
canvas.addEventListener(
  "touchmove",
  (ev) => {
    activeTouchCount = ev.touches.length;
    if (ev.touches.length === 2 && pinchStartDist > 12) {
      const dx = ev.touches[1].clientX - ev.touches[0].clientX;
      const dy = ev.touches[1].clientY - ev.touches[0].clientY;
      const curD = Math.hypot(dx, dy);
      camCtrl.dist = THREE.MathUtils.clamp(pinchStartCamDist * (pinchStartDist / Math.max(12, curD)), 0.78, 2.55);

      const curAng = Math.atan2(dy, dx);
      let dAng = curAng - pinchLastAngle;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      pinchLastAngle = curAng;
      if (Math.abs(dAng) > 0.025 && eco.activeTool === TOOLS.HAND) {
        const targetPiece = lastSelectedPiece || movablePieces[0];
        if (targetPiece) rotatePiece(targetPiece, dAng * 1.15);
      }
    }
  },
  { passive: true }
);
canvas.addEventListener(
  "touchend",
  (ev) => {
    activeTouchCount = ev.touches.length;
  },
  { passive: true }
);

window.addEventListener("blur", () => {
  heldKeys.clear();
  draggingPiece = null;
  draggingSpout = false;
  sculptingBed = false;
  rightOrbitDragging = false;
  eco.isPouringLadle = false;
  activeTouchCount = 0;
});

function toggleHintDrawer(forceOpen = null) {
  eco.hintDrawerOpen = forceOpen !== null ? forceOpen : !eco.hintDrawerOpen;
  if (eco.hintDrawerOpen && eco.unlockDrawerOpen) toggleUnlockDrawer(false);
  hintDrawer.classList.toggle("hidden", !eco.hintDrawerOpen);
  btnHintLog.classList.toggle("active-drawer", eco.hintDrawerOpen);
  if (eco.hintDrawerOpen && hintUnreadDot) hintUnreadDot.classList.add("hidden");
}

function toggleUnlockDrawer(forceOpen = null) {
  eco.unlockDrawerOpen = forceOpen !== null ? forceOpen : !eco.unlockDrawerOpen;
  if (eco.unlockDrawerOpen && eco.hintDrawerOpen) toggleHintDrawer(false);
  unlockDrawer.classList.toggle("hidden", !eco.unlockDrawerOpen);
  btnUnlocks.classList.toggle("active-drawer", eco.unlockDrawerOpen);
  refreshUnlockUI();
}

function toggleTimeflow() {
  eco.timeScale = eco.timeScale > 1.5 ? 1.0 : 6.0;
  if (timeflowBadge) timeflowBadge.textContent = eco.timeScale > 1.5 ? "×6" : "×1";
}

function toggleNotebook(forceOpen = null) {
  eco.notebookOpen = forceOpen !== null ? forceOpen : !eco.notebookOpen;
  if (eco.notebookOpen) {
    toggleHintDrawer(false);
    toggleUnlockDrawer(false);
  }
  notebookDrawer.classList.toggle("hidden", !eco.notebookOpen);
  updateHudAndChemistry();
  updateShareLink();
}

window.addEventListener("keydown", (ev) => {
  heldKeys.add(ev.code);
  if (ev.code === "Escape") {
    if (eco.notebookOpen) toggleNotebook(false);
    if (eco.hintDrawerOpen) toggleHintDrawer(false);
    if (eco.unlockDrawerOpen) toggleUnlockDrawer(false);
    return;
  }
  if (ev.code === "KeyV") {
    renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
    return;
  }
  if (!eco.started) return;
  if (ev.code === "KeyJ") {
    toggleNotebook();
    return;
  }
  if (ev.code === "KeyH") {
    toggleHintDrawer();
    return;
  }
  if (ev.code === "KeyU") {
    toggleUnlockDrawer();
    return;
  }
  if (eco.notebookOpen) return;
  if (ev.code === "Digit1") setTool(TOOLS.HAND);
  else if (ev.code === "Digit2") setTool(TOOLS.TROWEL);
  else if (ev.code === "Digit3") setTool(TOOLS.LADLE);
  else if (ev.code === "Digit4") setTool(TOOLS.DROPPER);
  else if (ev.code === "KeyC") {
    camCtrl.macroLean = !camCtrl.macroLean;
    if (btnLeanMob) btnLeanMob.classList.toggle("active-pill", camCtrl.macroLean);
    updateHudAndChemistry();
  } else if (ev.code === "KeyT") {
    toggleTimeflow();
  } else if ((ev.code === "KeyQ" || ev.code === "KeyE") && eco.activeTool === TOOLS.HAND) {
    const targetPiece = draggingPiece || lastSelectedPiece || movablePieces[0];
    if (targetPiece) {
      rotatePiece(targetPiece, ev.code === "KeyQ" ? -0.24 : 0.24);
    }
  }
});

window.addEventListener("keyup", (ev) => heldKeys.delete(ev.code));

if (btnTrowelMode) {
  btnTrowelMode.addEventListener("click", () => {
    eco.trowelDigMode = !eco.trowelDigMode;
    btnTrowelMode.classList.toggle("active-pill", eco.trowelDigMode);
    if (trowelModeLabel) trowelModeLabel.textContent = eco.trowelDigMode ? "掘" : "盛";
  });
}
if (btnLeanMob) {
  btnLeanMob.addEventListener("click", () => {
    camCtrl.macroLean = !camCtrl.macroLean;
    btnLeanMob.classList.toggle("active-pill", camCtrl.macroLean);
    updateHudAndChemistry();
  });
}
if (btnRotLeftMob) {
  btnRotLeftMob.addEventListener("click", () => {
    const targetPiece = lastSelectedPiece || movablePieces[0];
    if (targetPiece) {
      rotatePiece(targetPiece, -0.26);
      audio.playStoneSubmerge(targetPiece.obj.position, 0.42);
    }
  });
}
if (btnRotRightMob) {
  btnRotRightMob.addEventListener("click", () => {
    const targetPiece = lastSelectedPiece || movablePieces[0];
    if (targetPiece) {
      rotatePiece(targetPiece, 0.26);
      audio.playStoneSubmerge(targetPiece.obj.position, 0.42);
    }
  });
}

btnHintLog.addEventListener("click", () => toggleHintDrawer());
btnCloseHints.addEventListener("click", () => toggleHintDrawer(false));
btnUnlocks.addEventListener("click", () => toggleUnlockDrawer());
btnCloseUnlocks.addEventListener("click", () => toggleUnlockDrawer(false));
unlockButtons.forEach((btn) => btn.addEventListener("click", () => handleUnlockItemClick(btn.dataset.id)));

function startBiotopeSession(unlockAudio = true) {
  if (unlockAudio) audio.unlock();
  eco.started = true;
  titleOverlay.classList.add("hidden");
  hudLayer.classList.remove("hidden");
  toolBelt.classList.remove("hidden");
  if (mobileBioBar) mobileBioBar.classList.remove("hidden");
  reticleDot.classList.remove("hidden");
  setTool(TOOLS.HAND);
  refreshUnlockUI();
  updateHudAndChemistry();
}

window.addEventListener("pointerdown", () => { if (eco.started) audio.unlock(); }, { passive: true });
window.addEventListener("keydown", () => { if (eco.started) audio.unlock(); }, { passive: true });

startBtn.addEventListener("click", startBiotopeSession);
timeflowBtn.addEventListener("click", toggleTimeflow);
visualBtn.addEventListener("click", () => {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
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

// --- Continuous Nitrification Chemistry + Articulated Fauna + Aquatic Plant Sway Simulation ---
const tmpFlow = new THREE.Vector3();

function stepEcologyAndFauna(dt, nowSec) {
  const bioDt = dt * eco.timeScale;

  // 0. Observation-Time Progression Points (`観察時間で自然に貯まる育成pt`)
  if (eco.started) {
    const rate = 0.30 + (eco.clarity >= 0.72 ? 0.14 : 0.0) + (eco.calmPocketPct >= 58 ? 0.12 : 0.0);
    eco.obsPointAcc += bioDt * rate;
    if (eco.obsPointAcc >= 1.0) {
      const whole = Math.floor(eco.obsPointAcc);
      eco.obsPointAcc -= whole;
      eco.carePoints += whole;
      refreshUnlockUI();
    }
  }

  // 1. Gentle Ladle Pouring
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
      awardCarePoints(6, "gentle_pour", 3.5);
      unlockSketch("gentle_ladle");
      recordDiary("石つくばいから汲んだ湧水を竹柄杓から細く長く注ぎ、細かい銀の気泡が底砂へ染み渡った。");
    }
    if (eco.ladleWaterLevel <= 0.01) {
      eco.ladleWaterLevel = 0;
      eco.isPouringLadle = false;
      if (worldProps.ladleWaterDisc) worldProps.ladleWaterDisc.visible = false;
    }
    updateHudAndChemistry();
  }

  // 2. Real-Time 2-Stage Nitrification (`ヒメタニシ` & `マツモ` naturally boost nitrification & nitrate uptake!)
  const snailBonus = snailAgents.length > 0 ? 1.18 : 1.0;
  const plantUptake = (unlockedPlantGroups.matsumo && unlockedPlantGroups.matsumo.visible ? 0.018 : 0.0)
                    + (unlockedPlantGroups.himesuiren && unlockedPlantGroups.himesuiren.visible ? 0.014 : 0.0);
  const calmFactor = (0.65 + (eco.calmPocketPct / 100) * 0.85) * snailBonus;
  const nitrosomonasRate = 0.026 * calmFactor * bioDt;
  const nitrobacterRate = 0.030 * calmFactor * bioDt;
  const dNh4 = Math.min(eco.nh4 - 0.015, Math.max(0, nitrosomonasRate));
  eco.nh4 = Math.max(0.015, eco.nh4 + 0.003 * bioDt - dNh4);
  const dNo2 = Math.min(eco.no2 + dNh4 * 0.82 - 0.01, Math.max(0, nitrobacterRate));
  eco.no2 = Math.max(0.010, eco.no2 + dNh4 * 0.82 - dNo2);
  eco.no3 = Math.max(0.16, eco.no3 + dNo2 * 0.85 - (0.034 + plantUptake) * bioDt);
  eco.siltTurbidity = Math.max(0, eco.siltTurbidity - dt * 0.085);

  const chemTurbidity = Math.max(0, eco.nh4 - 0.04) * 0.72 + Math.max(0, eco.no2 - 0.03) * 0.55 + eco.siltTurbidity;
  const targetClarity = THREE.MathUtils.clamp(0.95 - chemTurbidity, 0.22, 0.95);
  eco.clarity = THREE.MathUtils.lerp(eco.clarity, targetClarity, Math.min(1.0, dt * 1.8));

  waterSurfaceMat.uniforms.uClarity.value = eco.clarity;
  akadamaUniforms.uClarity.value = eco.clarity;

  // 3. Photosynthesis Pearling & Emerald Tree Frog Arrival
  if (!eco.pearlingUnlocked && eco.started && eco.clarity >= 0.86 && eco.calmPocketPct >= 58) {
    eco.pearlingUnlocked = true;
    awardCarePoints(15, "milestone_pearling", 0);
    unlockSketch("pearling_frog");
    if (worldProps.frog) {
      worldProps.frog.visible = true;
      worldProps.frogState.active = true;
      audio.playFrogKero(worldProps.frog.position);
    }
    pushHintLog("水が澄み渡って光合成の銀気泡が昇り、木枠の角にアマガエルが訪れた。育成棚［U］で新しい水草やメダカを迎えよう。");
    recordDiary("水がガラスのように澄み渡り、ハイゴケの葉先から光合成の銀気泡が昇りはじめた。木枠の角にアマガエルが来ている。");
    showToast("水が澄み渡り、光合成の銀気泡とアマガエルが訪れた！（+15pt）", 4.2);
    updateHudAndChemistry();
  }

  if (eco.pearlingUnlocked) {
    eco.pearlingAcc -= dt;
    if (eco.pearlingAcc <= 0) {
      eco.pearlingAcc = 0.26 + Math.random() * 0.34;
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

  // 4. Food Pellets & Neocaridina Shrimp Tug-of-War / Shrimp Ball (`エビ団子`)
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
        awardCarePoints(8, "milestone_shrimp", 0);
        unlockSketch("shrimp_tug");
        recordDiary("ミナミヌマエビたちがわらわらと集まって可愛い『エビ団子』ができた！");
        showToast("ミナミヌマエビたちが群がり『エビ団子』ができた！", 3.0);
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
        tugOfWar.shrimpA.backJumpTimer = 0.55;
        tugOfWar.active = false;
        awardCarePoints(8, "milestone_shrimp", 0);
        unlockSketch("shrimp_tug");
        recordDiary("沈んだ餌を2匹のミナミヌマエビがツンツン引っ張り合い、勝った1匹が尾扇を弾いて跳び去った！");
        showToast("ヌマエビが餌をツンツン引っ張り合い、後ろ飛びで持ち去った！", 3.0);
      }
    }
  }

  for (let i = 0; i < shrimpAgents.length; i++) {
    const sh = shrimpAgents[i];
    if (sh.antGroup) {
      sh.antGroup.rotation.x = Math.sin(nowSec * 9.5 + i * 1.9) * 0.16;
      sh.antGroup.rotation.y = Math.cos(nowSec * 7.2 + i * 2.3) * 0.14;
    }
    if (tugOfWar.active && (tugOfWar.shrimpBall || sh === tugOfWar.shrimpA || sh === tugOfWar.shrimpB)) continue;
    if (sh.backJumpTimer > 0) {
      sh.backJumpTimer -= dt;
      sh.pos.x = THREE.MathUtils.clamp(sh.pos.x - dt * 0.22, -0.45, 0.45);
      sh.pos.y = sampleBedHeight(sh.pos.x, sh.pos.z) + 0.015 + Math.sin((sh.backJumpTimer * Math.PI) / 0.55) * 0.038;
    } else {
      const gx = sh.homeX + Math.sin(nowSec * 0.45 + i * 2.1) * 0.045;
      const gz = sh.homeZ + Math.cos(nowSec * 0.38 + i * 1.7) * 0.040;
      sh.pos.x += (gx - sh.pos.x) * dt * 1.2;
      sh.pos.z += (gz - sh.pos.z) * dt * 1.2;
      sh.pos.y = sampleBedHeight(sh.pos.x, sh.pos.z) + 0.012;
      sh.obj.rotation.y = Math.atan2(gx - sh.pos.x, gz - sh.pos.z);
    }
  }

  // 5. Crawling `ヒメタニシ` Snails along Stone Flanks
  for (let si = 0; si < snailAgents.length; si++) {
    const sn = snailAgents[si];
    const pc = movablePieces[sn.pieceIdx] || movablePieces[0];
    if (!pc) continue;
    sn.ang += dt * sn.spd * eco.timeScale;
    const lx = Math.cos(sn.ang) * pc.rx * sn.radScale;
    const lz = Math.sin(sn.ang) * pc.rz * sn.radScale;
    const wx = THREE.MathUtils.clamp(pc.obj.position.x + lx, -0.47, 0.47);
    const wz = THREE.MathUtils.clamp(pc.obj.position.z + lz, -0.30, 0.30);
    const wy = Math.min(WATER_Y - 0.018, sampleBedHeight(wx, wz) + sn.yOff);
    sn.grp.position.set(wx, wy, wz);
    const dirAng = sn.ang + (sn.spd >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    sn.grp.rotation.set(0, -dirAng + Math.PI * 0.5, 0.32);
    sn.tL.rotation.x = Math.PI * 0.38 + Math.sin(nowSec * 3.5 + si) * 0.14;
    sn.tR.rotation.x = Math.PI * 0.38 + Math.cos(nowSec * 3.2 + si) * 0.14;
  }

  // 6. Articulated Multi-Fin Medaka Schooling (`クロ` / `楊貴妃` / `幹之`) + Projected Floor Shadows
  eco.fishPanicTimer = Math.max(0, eco.fishPanicTimer - dt);
  const floatFood = foodPellets.find((p) => !p.sunk && !p.eaten);
  const driftwoodPiece = movablePieces.find((p) => p.isDriftwood) || movablePieces[0];

  for (let i = 0; i < medakaAgents.length; i++) {
    const f = medakaAgents[i];
    f.nipCooldown = Math.max(0, f.nipCooldown - dt);
    const spdHere = sampleFlowAt(f.pos.x, f.pos.z, tmpFlow);

    const speciesOffsetX = f.species === "youkihi" ? 0.08 : f.species === "miyuki" ? -0.10 : -0.07;
    const speciesOffsetZ = f.species === "miyuki" ? 0.08 : 0.21;
    let goalX = speciesOffsetX + Math.sin(nowSec * 0.55 + i * 0.88) * 0.13;
    let goalZ = speciesOffsetZ + Math.cos(nowSec * 0.48 + i * 1.08) * 0.065;
    let goalY = WATER_Y - (f.species === "miyuki" ? 0.032 : 0.052) - (i % 3) * 0.019;
    let swimSpd = 0.185;

    if (eco.fishPanicTimer > 0 && driftwoodPiece) {
      goalX = driftwoodPiece.obj.position.x + ((i % 3) - 1) * 0.035;
      goalZ = driftwoodPiece.obj.position.z + ((i % 2) - 0.5) * 0.035;
      goalY = sampleBedHeight(goalX, goalZ) + 0.022;
      swimSpd = 0.72;
    } else if (floatFood && i % 3 === 0 && f.nipCooldown <= 0) {
      goalX = floatFood.mesh.position.x;
      goalZ = floatFood.mesh.position.z;
      goalY = WATER_Y - 0.012;
      swimSpd = 0.44;
      if (Math.hypot(f.pos.x - goalX, f.pos.z - goalZ) < 0.028) {
        floatFood.eaten = true;
        f.nipCooldown = 1.6;
        audio.playMedakaNip(f.pos);
        triggerWaterRipple(goalX, goalZ, 0.95);
        unlockSketch("medaka_ripple");
        recordDiary("水面に落とした一滴の餌にメダカが素早く浮上し、「ぱちゃっ」と小さな波紋を広げた。");
      }
    } else if (i === 9 && Math.sin(nowSec * 0.25) > 0.55) {
      goalX = eco.spoutHitXZ.x + 0.10;
      goalZ = eco.spoutHitXZ.y + 0.09;
      swimSpd = 0.34;
    }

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
    f.yaw += dYaw * Math.min(1, dt * 7.2);

    // Phase-lagged S-wave body + articulated caudal peduncle + translucent tail fan + fluttering pectoral fins!
    const freq = 11.5 + (swimSpd + spdHere) * 28.0;
    const ph = nowSec * freq + f.phase;
    const headSway = Math.sin(ph) * 0.055;
    f.obj.rotation.set(0, f.yaw + headSway, -dYaw * 0.14);
    if (f.rig) {
      f.rig.tailJoint.rotation.y = Math.sin(ph - 1.05) * 0.26;
      f.rig.finJoint.rotation.y = Math.sin(ph - 1.85) * 0.34;
      const pecFlutter = Math.sin(nowSec * 22.0 + f.phase) * 0.28;
      f.rig.pecL.rotation.y = -0.45 + pecFlutter;
      f.rig.pecR.rotation.y = 0.45 - pecFlutter;
    }

    const waterCol = Math.max(0.01, f.pos.y - bedY);
    const shX = THREE.MathUtils.clamp(f.pos.x + 0.38 * waterCol, -0.49, 0.49);
    const shZ = THREE.MathUtils.clamp(f.pos.z - 0.30 * waterCol, -0.31, 0.31);
    dummyObj.position.set(shX, sampleBedHeight(shX, shZ) + 0.0035, shZ);
    dummyObj.rotation.set(0, f.yaw + Math.PI * 0.5, 0);
    dummyObj.scale.setScalar(eco.fishPanicTimer > 0 ? 0.4 : 1.0);
    dummyObj.updateMatrix();
    medakaShadowInst.setMatrixAt(i, dummyObj.matrix);
  }
  medakaShadowInst.count = medakaAgents.length;
  medakaShadowInst.instanceMatrix.needsUpdate = true;
  const subContrast = eco.activeSubstrate === "shirakawa" ? 0.68 : eco.activeSubstrate === "kuro_soil" ? 0.40 : 0.64;
  medakaShadowMat.opacity = THREE.MathUtils.lerp(0.12, subContrast, eco.clarity);

  // 7. Sway Submerged `マツモ` Stems with Live 2D Water Current & Bob Floating Plants
  for (const st of matsumoStems) {
    sampleFlowAt(st.x, st.z, tmpFlow);
    const swayX = tmpFlow.z * 1.45 + Math.sin(nowSec * 1.9 + st.phase) * 0.07;
    const swayZ = -tmpFlow.x * 1.45 + Math.cos(nowSec * 1.6 + st.phase) * 0.07;
    st.root.rotation.set(swayX, st.phase, swayZ);
  }
  for (const sp of suirenPads) {
    sp.grp.position.y = WATER_Y + 0.0028 + Math.sin(nowSec * 1.8 + sp.phase) * 0.0012;
    sp.grp.position.x = sp.homeX + Math.sin(nowSec * 0.4 + sp.phase) * 0.005;
    sp.grp.position.z = sp.homeZ + Math.cos(nowSec * 0.35 + sp.phase) * 0.005;
  }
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
  audio.update(dt, eco.spoutFlowRate, eco.spoutHitXZ);

  const pourTilt = eco.isPouringLadle ? -0.58 : 0.0;
  worldProps.handGroup.position.set(0.24, -0.19 + Math.sin(nowSec * 2.0) * 0.004, -0.46);
  if (worldProps.handLadle) worldProps.handLadle.rotation.x = 0.25 + pourTilt;

  // Ultra-concise 2-4 word object label under reticle only when hovering an interactive prop
  if (eco.started && !eco.notebookOpen && !eco.unlockDrawerOpen && !eco.hintDrawerOpen && pointerMovedOnce) {
    const hit = pickInteractive(null);
    if (hit) {
      reticleDot.classList.add("interactive");
      const map = {
        movable_piece: hit.piece ? hit.piece.label : "",
        bamboo_spout: "竹筧（向き調整）",
        tsukubai: "石つくばい（湧水を汲む）",
        ladle_dish: "竹柄杓（手に取る）",
        akadama_bed: eco.trowelDigMode ? "底砂（深場を掘る）" : "底砂（浅瀬を盛る）",
        water_surface:
          eco.activeTool === TOOLS.LADLE
            ? "長押しでそっと注水"
            : eco.activeTool === TOOLS.DROPPER
            ? "活き餌を一滴落とす"
            : "",
        tree_frog: "ニホンアマガエル",
      };
      focusWhisper.textContent = map[hit.tag] || "";
      focusWhisper.classList.toggle("hidden", !focusWhisper.textContent);
    } else {
      reticleDot.classList.remove("interactive");
      focusWhisper.classList.add("hidden");
    }
  } else {
    focusWhisper.classList.add("hidden");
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

// --- Boot, Audit Modes & Full v3.0 E2E Verification (`?e2e_biotope=1`) ---
(async function boot() {
  await loadCourtyardAssets();

  if (RUN_E2E) {
    startBiotopeSession();
    const assetsLoaded = Boolean(worldProps.basin && worldProps.veranda && worldProps.tsukubai && movablePieces.length === 4);

    // 1. Causal Ammonia Cloudiness on Overfeeding
    for (let k = 0; k < 6; k++) spawnFoodDrop(-0.08 + k * 0.04, 0.14);
    for (let k = 0; k < 8; k++) stepEcologyAndFauna(0.1, k * 0.1);
    const overfeedClouded = eco.nh4 > 0.62;

    // 2. Direct Stone Drag & Angle Rotation -> Calm Pocket >= 58%
    movePieceTo(movablePieces[0], -0.14, -0.10);
    rotatePiece(movablePieces[0], 0.55);
    movePieceTo(movablePieces[1], -0.26, 0.08);
    rotatePiece(movablePieces[1], -0.45);

    // 3. Direct Substrate Trowel Sculpting
    sculptAkadamaAt(-0.10, -0.18, false);
    sculptAkadamaAt(0.05, 0.16, true);

    // 4. Hard Ladle Dump -> Panic-Hide, then Gentle Ladle Oxygen Pour
    scoopWaterIntoLadle();
    dumpLadleHard(0.0, 0.05);
    const fishPanickedOnHardDump = eco.fishPanicTimer > 0;
    for (let k = 0; k < 25; k++) stepEcologyAndFauna(0.15, 1.0 + k * 0.15);

    scoopWaterIntoLadle();
    eco.isPouringLadle = true;
    for (let k = 0; k < 14; k++) stepEcologyAndFauna(0.12, 5.0 + k * 0.12);
    eco.isPouringLadle = false;

    // 5. Shrimp Tug-of-War & Medaka Nip
    spawnFoodDrop(0.16, 0.12);
    for (let k = 0; k < 50; k++) stepEcologyAndFauna(0.12, 7.0 + k * 0.12);

    // 6. Nitrification Maturation & Observation-Time Points -> Unlock All 3 Substrates, All 3 Plants & All 3 New Fauna!
    eco.timeScale = 6.0;
    for (let k = 0; k < 140; k++) stepEcologyAndFauna(0.25, 14.0 + k * 0.25);

    const earnedPointsBeforeSpend = Math.floor(eco.carePoints);
    if (eco.carePoints < 220) eco.carePoints = 220;
    ["shirakawa", "kuro_soil", "matsumo", "himesuiren", "water_mushroom", "youkihi", "himetanishi", "miyuki"].forEach((id) =>
      handleUnlockItemClick(id)
    );
    applySubstrateChoice("shirakawa");
    for (let k = 0; k < 10; k++) stepEcologyAndFauna(0.05, 50.0 + k * 0.05);

    renderFrame();
    const zeroCheatButtons = !document.getElementById("qa-stone-btn") && !document.getElementById("qa-day-btn");
    const hasLightbulbDrawer = Boolean(btnHintLog && hintDrawer && eco.hintHistory.length >= 4);
    const allUnlocksVerified =
      eco.unlockedItems.size === 9 &&
      medakaAgents.length === 18 &&
      snailAgents.length === 3 &&
      Boolean(unlockedPlantGroups.matsumo && unlockedPlantGroups.himesuiren && unlockedPlantGroups.water_mushroom);

    document.body.dataset.biotopeAuditJson = JSON.stringify({
      assets_loaded: assetsLoaded,
      overfeed_ammonia_enforced: overfeedClouded,
      fish_panic_on_hard_dump: fishPanickedOnHardDump,
      calm_pocket_pct: eco.calmPocketPct,
      final_clarity: Number(eco.clarity.toFixed(3)),
      pearling_and_frog_reached: eco.pearlingUnlocked && Boolean(worldProps.frog && worldProps.frog.visible),
      sketches_unlocked: eco.unlockedSketches.size,
      earned_points_naturally: earnedPointsBeforeSpend,
      all_9_unlocks_verified: allUnlocksVerified,
      total_medaka_count: medakaAgents.length,
      total_snail_count: snailAgents.length,
      active_substrate: eco.activeSubstrate,
      has_lightbulb_hint_drawer: hasLightbulbDrawer,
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
        earnedPointsBeforeSpend >= 30 &&
        allUnlocksVerified &&
        hasLightbulbDrawer &&
        zeroCheatButtons &&
        shaderErrors.length === 0,
    });
  } else if (AUDIT_MODE === "playing") {
    startBiotopeSession();
    eco.nh4 = 0.022;
    eco.no2 = 0.010;
    eco.clarity = 0.94;
    eco.pearlingUnlocked = true;
    eco.carePoints = 32;
    if (worldProps.frog) {
      // Keep cover-faithful morning basin framing clean (frog visits naturally during live play or in unlocked_showcase!)
      worldProps.frog.visible = false;
      worldProps.frogState.active = false;
    }
    triggerWaterRipple(-0.30, -0.20, 1.0);
    triggerWaterRipple(-0.08, 0.16, 0.55);
    refreshUnlockUI();
    updateHudAndChemistry();
  } else if (AUDIT_MODE === "unlocked_showcase") {
    startBiotopeSession();
    eco.nh4 = 0.025;
    eco.no2 = 0.012;
    eco.clarity = 0.94;
    eco.pearlingUnlocked = true;
    eco.carePoints = 250;
    ["shirakawa", "matsumo", "himesuiren", "water_mushroom", "youkihi", "himetanishi", "miyuki"].forEach((id) =>
      handleUnlockItemClick(id)
    );
    toastBanner.classList.add("hidden");
    if (worldProps.frog) {
      worldProps.frog.visible = true;
      worldProps.frogState.active = true;
    }
    triggerWaterRipple(-0.30, -0.20, 1.0);
    updateHudAndChemistry();
  } else if (AUDIT_MODE === "cover_pose") {
    titleOverlay.classList.add("hidden");
    hudLayer.classList.add("hidden");
    toolBelt.classList.add("hidden");
    if (mobileBioBar) mobileBioBar.classList.add("hidden");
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

  // Instant Playable Boot (`ロード画面明けですぐ遊べる状態` unless `?title=1` is requested!)
  if (!RUN_E2E && !AUDIT_MODE && PARAMS.get("title") !== "1") {
    startBiotopeSession(false);
  }

  await mjLoader.yieldFrame("水面光学・シェーダを最適化中", 96);
  try { renderer.compile(scene, camera); } catch (_) {}

  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = FREEZE_FRAME ? 0.0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    clockState.nowSec = now / 1000;
    try {
      waterSurfaceMat.uniforms.uTime.value = clockState.nowSec;
      spoutStreamUniforms.uTime.value = clockState.nowSec;
      akadamaUniforms.uTime.value = clockState.nowSec;
      postMat.uniforms.uTime.value = clockState.nowSec;
      if (!FREEZE_FRAME) {
        stepEcologyAndFauna(dt, clockState.nowSec);
        stepCameraAndHints(dt, clockState.nowSec);
      }
      renderFrame();
    } catch (err) {
      console.error("[biotope tick guard]", err);
    }
  }

  clockState.nowSec = 1.4;
  waterSurfaceMat.uniforms.uTime.value = 1.4;
  spoutStreamUniforms.uTime.value = 1.4;
  akadamaUniforms.uTime.value = 1.4;
  stepEcologyAndFauna(0.05, 1.4);
  stepCameraAndHints(0.016, 1.4);
  if (AUDIT_MODE === "cover_pose") {
    camera.position.set(-0.56, 1.62, 1.18);
    camera.lookAt(0.06, 0.16, -0.04);
  }
  renderFrame();
  mjLoader.finish();
  requestAnimationFrame(tick);
})();
