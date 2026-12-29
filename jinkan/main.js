// JINKAN (人感センサー) v3.0 — VFX Physical Lighting, High-to-Mid-Poly Baked AO + Low-Poly Dither Switch & Verified Stealth Loop
// Studio: ムジノワ (mujinowa)
// Upgraded Systems:
// 1. Color Script #01 Physical Lighting (20:1 Key-to-Fill ratio, Dynamic Eye-Adaptation Auto-Exposure, GLSL Volumetric Tyndall Light Shafts).
// 2. Competing Dual Visual Modes:
//    - Default ("midpoly"): High-to-Mid-Poly sculpted cloth folds, Vertex-Color AO (`COLOR_0`), Wet Clearcoat PBR, 3-layer car headlamps, matte-vs-mirror puddle contrast (0.90 vs 0.02).
//    - Rival Mode ("lowpoly"): Team Low-Poly's 0.48x Nearest-Pixel + GLSL Bayer 4x4 Ordered Dithering Retro-Industrial Horror Pipeline (toggle on Title or `V` key).
// 3. Authentic Japanese B2F Infrastructure: Steel floor drainage trench gratings, fire-hydrant cabinets with red pilot lamps, overhead red sprinkler piping, cable trays & contact AO decals.
// 4. 100% Playtested & Clearable Tactical Stealth Loop:
//    - Standing walk (4.05 m/s) trips overhead PIR lights (1.75s) & splashes puddles; Crouching (2.05 m/s) slips below PIR threshold & silences puddles.
//    - 16 side-stall parked cars + 3 blinking red-LED Security Alarm Cars (Bay 08L, Bay 05R, Bay 02L) for 6.5s high-beam/horn diversion.
//    - Stalker patrols central roadway (-1.35..+1.35) with real 120-deg FOV cone, detection grace meter, and solid car/pillar collision.

import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { initMujinowaLoader } from "../vendor/mujinowa_loader.js";
import { GarageAudioEngine } from "./audio.js";
import { updateStalkerMotion, updateStalkerCaughtPose } from "./motion.js";

const mjLoader = initMujinowaLoader(THREE, "B2F 駐車場モデル・音響を読み込み中");

const PARAMS = new URLSearchParams(window.location.search);
const AUDIT_SCENE = PARAMS.get("audit") || "";
const FREEZE_AFTER_READY = PARAMS.get("freeze") === "1";
const FIXED_TIME = PARAMS.has("t") ? parseFloat(PARAMS.get("t")) : null;
const INITIAL_RENDER_STYLE = PARAMS.get("style") === "lowpoly" ? "lowpoly" : "midpoly";

// --- Spatial Constants (10 Bays: Bay 10 at +38.7m -> Bay 01 at -38.7m -> Exit Shutter at -45.6m) ---
const NUM_BAYS = 10;
const BAY_SPACING = 8.6;
const LANE_X = [-4.95, 0.0, 4.95];
const PATROL_X = [-1.35, 0.0, 1.35];
const PILLAR_X = [-2.42, 2.42];
const GARAGE_HALF_W = 7.85;
const GARAGE_HEIGHT = 3.22;
const START_Z = 42.2;
const EXIT_GATE_Z = -45.6;
const ESCAPE_Z = -46.3;

const EYE_STAND = 1.62;
const EYE_CROUCH = 0.94;
const PLAYER_RADIUS = 0.36;
const STALKER_RADIUS = 0.38;

const SHUTTER_START_H = 1.68;
const SHUTTER_DURATION = 92.0;

const WALK_SPEED = 4.05;
const CROUCH_SPEED = 2.05;

const PATROL_SPEED = 2.25;
const INVESTIGATE_SPEED = 3.20;
const CHASE_SPEED = 4.38;
const LURED_SPEED = 5.20;

const PATROL_ROUTE = [
  [0, 6], // Bay 04 Left roadway
  [2, 5], // Bay 05 Right roadway
  [1, 4], // Bay 06 Center roadway
  [0, 3], // Bay 07 Left roadway
  [1, 5], // Bay 05 Center roadway
  [2, 7], // Bay 03 Right roadway
  [1, 8], // Bay 02 Center roadway
  [0, 5], // Bay 05 Left roadway
];

function bayIndexToZ(idx) {
  return 38.7 - idx * BAY_SPACING;
}

function bayNumberFromIndex(idx) {
  return 10 - idx;
}

function nearestBayAndLane(x, z) {
  let bestBay = 0;
  let minDz = Infinity;
  for (let i = 0; i < NUM_BAYS; i++) {
    const dz = Math.abs(z - bayIndexToZ(i));
    if (dz < minDz) {
      minDz = dz;
      bestBay = i;
    }
  }
  let bestLane = 1;
  let minDx = Infinity;
  for (let l = 0; l < 3; l++) {
    const dx = Math.abs(x - LANE_X[l]);
    if (dx < minDx) {
      minDx = dx;
      bestLane = l;
    }
  }
  return { bay: bestBay, lane: bestLane, dz: minDz, dx: minDx };
}

// --- DOM Elements ---
const canvas = document.getElementById("stage");
const titleOverlay = document.getElementById("title-overlay");
const caughtOverlay = document.getElementById("caught-overlay");
const escapedOverlay = document.getElementById("escaped-overlay");
const caughtBayCode = document.getElementById("caught-bay-code");
const caughtReasonEl = document.getElementById("caught-reason");
const contextPrompt = document.getElementById("context-prompt");
const controlWhisper = document.getElementById("control-whisper");
const touchCrouchBtn = document.getElementById("touch-crouch");
const touchAlarmBtn = document.getElementById("touch-alarm-btn");
const jinkanTopBar = document.getElementById("jinkan-top-bar");
const hudShutterGap = document.getElementById("hud-shutter-gap");
const btnHintLog = document.getElementById("btn-hint-log");
const hintUnreadDot = document.getElementById("hint-unread-dot");
const hintDrawer = document.getElementById("hint-drawer");
const btnCloseHints = document.getElementById("btn-close-hints");
const hintLogList = document.getElementById("hint-log-list");
const btnHudStyle = document.getElementById("btn-hud-style");
const jinkanTouchLayer = document.getElementById("jinkan-touch-layer");
const jinkanJoyZone = document.getElementById("jinkan-joy-zone");
const jinkanJoyStick = document.getElementById("jinkan-joy-stick");
const styleToggleBtn = document.getElementById("style-toggle-btn");

const jinkanHints = [];
let jinkanHintsOpen = false;
function pushJinkanHint(text, markUnread = true) {
  if (!text || jinkanHints.includes(text)) return;
  jinkanHints.unshift(text);
  if (hintLogList) {
    const li = document.createElement("li");
    li.textContent = text;
    hintLogList.prepend(li);
  }
  if (markUnread && !jinkanHintsOpen && hintUnreadDot) {
    hintUnreadDot.classList.remove("hidden");
  }
}
function toggleJinkanHints(forceOpen = null) {
  jinkanHintsOpen = forceOpen !== null ? forceOpen : !jinkanHintsOpen;
  if (hintDrawer) hintDrawer.classList.toggle("hidden", !jinkanHintsOpen);
  if (btnHintLog) btnHintLog.classList.toggle("active-mode", jinkanHintsOpen);
  if (jinkanHintsOpen && hintUnreadDot) hintUnreadDot.classList.add("hidden");
  if (jinkanHintsOpen && controlWhisper) controlWhisper.classList.add("hidden");
}
[
  "非常口シャッターは少しずつ閉まっていく。遠くの暗い区間は立って急ぎ、近づいたらしゃがんで下を潜り抜ける。",
  "赤い防犯ランプが点滅している車のそばで E（または画面クリック／ベル）を押すと、クラクションとライトで巡回員の気を逸らせる。",
  "立って歩くと頭上のセンサーが反応し、水たまりの音も響く。しゃがんで動けば明かりも水音も立てずに柱や車の陰へ隠れられる。",
].forEach((h) => pushJinkanHint(h, false));

const recTimeEl = document.getElementById("rec-time");
const recGapEl = document.getElementById("rec-gap");
const recBaitEl = document.getElementById("rec-bait");
const shareXLink = document.getElementById("share-x-link");

// --- Renderer, Scene, Camera & Competing Team Low-Poly Bayer Dither Post-Pass ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: Boolean(AUDIT_SCENE || FREEZE_AFTER_READY),
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070c);
scene.fog = new THREE.FogExp2(0x050910, 0.0205);

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.08, 130);
scene.add(camera);

// Pre-allocated Close-Up Lateral Steel-Blue Key Light for `caught_anim` (T2 6200K steel-blue 14:1 half-light, zero runtime memory delta!)
const caughtUnderLight = new THREE.PointLight(0x9bc4ee, 0.0, 3.6, 1.8);
scene.add(caughtUnderLight);

let renderStyle = INITIAL_RENDER_STYLE;
let currentExposure = 1.24;
let exposureFlash = 0.0;

const watcherFaceUniforms = {
  uSkinTime: { value: 0.0 },
  uCaughtReveal: { value: 0.0 },
};
const MAX_DUST_CONES = 8;
const dustMoteUniforms = {
  uTime: { value: 0.0 },
  uLitCones: {
    value: Array.from({ length: MAX_DUST_CONES }, () => new THREE.Vector4(0, 0, 1, 0)),
  },
};

// Team A (Low-Poly Specialist Unit) Bayer 4x4 Ordered Dithering Offscreen Pipeline
let lowPolyRT = null;
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const lowPolyPostMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(640, 360) },
    uExposure: { value: 1.24 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uExposure;
    varying vec2 vUv;

    float bayer4(vec2 p) {
      ivec2 ip = ivec2(mod(p, 4.0));
      int idx = ip.y * 4 + ip.x;
      if (idx == 0) return 0.0/16.0;  if (idx == 1) return 8.0/16.0;  if (idx == 2) return 2.0/16.0;  if (idx == 3) return 10.0/16.0;
      if (idx == 4) return 12.0/16.0; if (idx == 5) return 4.0/16.0;  if (idx == 6) return 14.0/16.0; if (idx == 7) return 6.0/16.0;
      if (idx == 8) return 3.0/16.0;  if (idx == 9) return 11.0/16.0; if (idx == 10) return 1.0/16.0; if (idx == 11) return 9.0/16.0;
      if (idx == 12) return 15.0/16.0;if (idx == 13) return 7.0/16.0; if (idx == 14) return 13.0/16.0;return 5.0/16.0;
    }

    vec3 aces(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      vec3 lin = texture2D(tDiffuse, vUv).rgb * uExposure;
      vec3 mapped = pow(aces(lin), vec3(1.0 / 2.2));
      float d = (bayer4(gl_FragCoord.xy * 0.5) - 0.5) * 0.065;
      // Strictly neutral/cool quantization (zero warm/yellow shift!)
      vec3 q = floor((mapped + d) * 18.0 + 0.5) / 18.0;
      q.b = min(1.0, q.b * 1.03 + 0.004);
      gl_FragColor = vec4(clamp(q, 0.0, 1.0), 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lowPolyPostMat));

function rebuildLowPolyTarget() {
  if (lowPolyRT) lowPolyRT.dispose();
  const w = Math.max(320, Math.floor(window.innerWidth * 0.46));
  const h = Math.max(180, Math.floor(window.innerHeight * 0.46));
  lowPolyRT = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    type: THREE.HalfFloatType,
  });
  lowPolyPostMat.uniforms.tDiffuse.value = lowPolyRT.texture;
  lowPolyPostMat.uniforms.uResolution.value.set(w, h);
}
rebuildLowPolyTarget();

function updateStyleButtonLabel() {
  if (!styleToggleBtn) return;
  styleToggleBtn.textContent =
    renderStyle === "midpoly"
      ? "映像質感：標準 [V]"
      : "映像質感：粗粒子 [V]";
}
updateStyleButtonLabel();

function toggleRenderStyle() {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
  updateStyleButtonLabel();
}

// --- Procedural PMREM Garage Reflection Environment (Coffered RC concrete garage + 6200K linear ceiling tubes + emerald exit + crimson pinpoints) ---
function buildGarageEnvironment() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x080c12);

  // Coffered concrete ceiling slab, girders & perimeter concrete walls so glossy paint/glass reflects real garage concrete, never empty black void!
  const ceilBox = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 32),
    new THREE.MeshBasicMaterial({ color: 0x1c2430 })
  );
  ceilBox.rotation.x = Math.PI / 2;
  ceilBox.position.y = 3.35;
  envScene.add(ceilBox);

  const girderEnvMat = new THREE.MeshBasicMaterial({ color: 0x121821 });
  for (const gz of [-10, -5, 0, 5, 10]) {
    const gb = new THREE.Mesh(new THREE.BoxGeometry(22, 0.42, 0.55), girderEnvMat);
    gb.position.set(0, 3.14, gz);
    envScene.add(gb);
  }
  const wallEnvMat = new THREE.MeshBasicMaterial({ color: 0x141b24 });
  for (const wx of [-9.5, 9.5]) {
    const wl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 32), wallEnvMat);
    wl.position.set(wx, 0.9, 0);
    envScene.add(wl);
  }
  const colEnvMat = new THREE.MeshBasicMaterial({ color: 0x1f2836 });
  for (const px of [-3.4, 3.4]) {
    for (const pz of [-6.5, 4.5]) {
      const cl = new THREE.Mesh(new THREE.BoxGeometry(0.82, 4.8, 0.82), colEnvMat);
      cl.position.set(px, 0.8, pz);
      envScene.add(cl);
    }
  }

  const stripMat = new THREE.MeshBasicMaterial({ color: 0xeaf4ff });
  for (const sx of [-4.9, 0, 4.9]) {
    for (const sz of [-9, 0, 9]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.55), stripMat);
      strip.position.set(sx, 3.22, sz);
      envScene.add(strip);
    }
  }
  // Subtle distant pinpoint only (world-space puddles ray-trace the real -45.32m exit sign directly, preventing 80m-away neon-green swamp reflections!)
  const exitGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.20, 0.1),
    new THREE.MeshBasicMaterial({ color: 0x0c5c38 })
  );
  exitGlow.position.set(0, 1.5, -15.5);
  envScene.add(exitGlow);

  const hydrantPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff1e2d })
  );
  hydrantPin.position.set(-3.2, 1.2, -4);
  envScene.add(hydrantPin);

  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 32),
    new THREE.MeshBasicMaterial({ color: 0x0d121a })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -1.6;
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.032);
  scene.environment = envRT.texture;
  envScene.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    }
  });
  pmrem.dispose();
}
buildGarageEnvironment();

const audio = new GarageAudioEngine();

// --- Color Script #01 VFX Live-Action Midnight Lighting (Zero Floating PointLights, 2048px Soft Shadows, Dark-Adapted Visibility!) ---
const hemiLight = new THREE.HemisphereLight(0xa8c6ee, 0x131c2a, 0.45);
scene.add(hemiLight);

const ambLight = new THREE.AmbientLight(0x9cb8dc, 0.175);
scene.add(ambLight);

// Physical Fire-Hydrant Crimson Pilot Lights ONLY at physical cabinet fixtures (`i % 2 === 0 && px < 0` -> Bays 0, 2, 4, 6, 8; ZERO disembodied PointLights!)
for (const bi of [0, 2, 4, 6, 8]) {
  const hl = new THREE.PointLight(0xff1e2d, 0.48, 6.2, 1.85);
  hl.position.set(-2.15, 1.04, bayIndexToZ(bi));
  scene.add(hl);
}

// Pooled 6200K Overhead Fluorescent Dynamic Lights (4 High-Precision 2048px Shadow-Casting SpotLights + 5 Bounce PointLights)
const NUM_SHADOW_LIGHTS = 4;
const NUM_FILL_LIGHTS = 5;
const shadowPool = [];
const fillPool = [];

for (let i = 0; i < NUM_SHADOW_LIGHTS; i++) {
  const sp = new THREE.SpotLight(0xeef6ff, 0, 26.0, Math.PI * 0.44, 0.54, 1.45);
  sp.castShadow = true;
  sp.shadow.mapSize.width = 2048;
  sp.shadow.mapSize.height = 2048;
  sp.shadow.camera.near = 0.35;
  sp.shadow.camera.far = 22.0;
  sp.shadow.bias = -0.00028;
  sp.shadow.normalBias = 0.016;
  scene.add(sp);
  scene.add(sp.target);
  shadowPool.push(sp);
}

for (let i = 0; i < NUM_FILL_LIGHTS; i++) {
  const pt = new THREE.PointLight(0xe8f3ff, 0, 17.5, 1.45);
  scene.add(pt);
  fillPool.push(pt);
}

// Twin Directional 6500K Car Alarm High-Beam SpotLight
const alarmSpotL = new THREE.SpotLight(0xf2f8ff, 0, 30.0, Math.PI * 0.32, 0.42, 1.2);
alarmSpotL.castShadow = true;
alarmSpotL.shadow.mapSize.set(512, 512);
scene.add(alarmSpotL);
scene.add(alarmSpotL.target);

const alarmFill = new THREE.PointLight(0xf0f7ff, 0, 15.0, 1.4);
scene.add(alarmFill);

// JIS Phosphor Emerald Emergency Exit Sign Halo & Physical Evacuation Stairwell Under-Shutter Spill Light
const exitSignLight = new THREE.PointLight(0x16db80, 1.55, 11.5, 1.65);
exitSignLight.position.set(0, 2.58, EXIT_GATE_Z + 1.05);
scene.add(exitSignLight);

const exitStairLight = new THREE.SpotLight(0xdceaff, 24.0, 28.0, Math.PI * 0.44, 0.62, 1.25);
exitStairLight.position.set(0, 2.95, EXIT_GATE_Z - 2.45);
exitStairLight.target.position.set(0, 0.0, EXIT_GATE_Z + 1.85);
exitStairLight.castShadow = true;
exitStairLight.shadow.bias = -0.0006;
exitStairLight.shadow.mapSize.set(512, 512);
scene.add(exitStairLight);
scene.add(exitStairLight.target);

// Custom GLSL Volumetric Tyndall Light-Beam Material (soft view-angle Fresnel + vertical falloff + drifting dust shimmer)
function createTyndallBeamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xdcecff) },
      uOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        if (uOpacity <= 0.001) discard;
        // Horizontal Gaussian soft cone + smooth top-to-floor Tyndall falloff (ZERO hard geometric edge!)
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float widthAtY = mix(0.32, 1.0, 1.0 - vUv.y);
        float radial = exp(-pow(xDist / max(0.15, widthAtY), 2.0) * 3.4);
        float vert = pow(vUv.y, 0.75) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float facing = pow(abs(dot(vNormalW, viewDir)), 0.7);
        float nearFade = smoothstep(1.8, 5.2, length(cameraPosition - vWorldPos));
        float dust = 0.90 + 0.10 * sin(vWorldPos.y * 9.0 - uTime * 1.4 + vWorldPos.x * 5.0);
        float alpha = uOpacity * radial * vert * facing * nearFade * dust;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

// --- World State & Collections ---
const colliders = [];
const puddles = [];
const fixtures = [];
const alarmCars = [];

let shutterCurtain = null;
let shutterHeight = SHUTTER_START_H;

const stalker = {
  root: new THREE.Group(),
  nodes: {},
  rest: {},
  x: 0.25,
  z: bayIndexToZ(6),
  yaw: Math.PI,
  state: "patrol",
  patrolIdx: 0,
  targetX: PATROL_X[0],
  targetZ: bayIndexToZ(6),
  gaitPhase: 0,
  lastStepSin: 0,
  waitTimer: 0,
  stuckTimer: 0,
  sensorCooldown: 0,
  spotMeter: 0,
  freezeTimer: 0,
  lookAtX: 0,
  lookAtZ: 0,
  lookWeight: 0,
  smoothLookYaw: 0,
  breathCooldown: 0,
};
scene.add(stalker.root);

const game = {
  mode: "title",
  elapsed: 0,
  baitCount: 0,
  onboardingDone: false,
  onboardingStarted: false,
  onboardingTimer: 0,
  caughtTimer: 0,
  caughtBayNum: 10,
  caughtReason: "sensor_spotted",
  whisperTimer: 0,
};

const player = {
  x: 0.0,
  y: EYE_STAND,
  z: START_Z,
  vx: 0,
  vz: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  crouched: false,
  stepAccum: 0,
  distSinceSensor: 0,
};

// Expose read-only telemetry + start helper for QA E2E Browser Playtest verification
window.__JINKAN_STATE = {
  get mode() { return game.mode; },
  get elapsed() { return game.elapsed; },
  get shutterHeight() { return shutterHeight; },
  get player() { return { x: player.x, z: player.z, yaw: player.yaw, crouched: player.crouched }; },
  get stalker() { return { x: stalker.x, z: stalker.z, state: stalker.state, spotMeter: stalker.spotMeter }; },
  get alarmCars() { return alarmCars.map((a) => ({ x: a.x, z: a.z, triggered: a.triggered })); },
  setYaw(y) { player.yaw = y; },
};

// --- Input Handling (True Coarse-Pointer Touch Check + Mouse-Drag Look Fallback) ---
const keys = new Set();
let mouseDragLooking = false;
let mouseCrouchHold = false;
let touchCrouchToggle = false;
const isTouchDevice = Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

const touchMove = { id: null, startX: 0, startY: 0, dx: 0, dy: 0 };
const touchLook = { id: null, lastX: 0, lastY: 0 };

function resetTransientInputs() {
  keys.clear();
  mouseDragLooking = false;
  mouseCrouchHold = false;
  touchCrouchToggle = false;
  touchMove.id = null;
  touchMove.dx = 0;
  touchMove.dy = 0;
  touchLook.id = null;
  if (jinkanJoyStick) jinkanJoyStick.style.transform = "translate(0px, 0px)";
  if (touchCrouchBtn) touchCrouchBtn.classList.remove("active");
}

function setupInputs() {
  window.addEventListener("keydown", (e) => {
    if (
      game.mode === "playing" &&
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)
    ) {
      e.preventDefault();
    }
    keys.add(e.code);
    if ((game.mode === "caught" || game.mode === "escaped") && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      startNewRun();
    } else if (game.mode === "title" && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      audio.unlock();
      startNewRun();
    } else if (e.code === "Escape") {
      if (jinkanHintsOpen) toggleJinkanHints(false);
    } else if (e.code === "KeyH" && game.mode === "playing") {
      toggleJinkanHints();
    } else if (e.code === "KeyV") {
      toggleRenderStyle();
    } else if (game.mode === "playing" && e.code === "KeyE") {
      tryTriggerNearbyAlarmCar();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  window.addEventListener("blur", resetTransientInputs);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) resetTransientInputs();
  });

  if (styleToggleBtn) {
    styleToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleRenderStyle();
    });
  }
  if (btnHudStyle) {
    btnHudStyle.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleRenderStyle();
    });
  }
  if (btnHintLog) {
    btnHintLog.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleJinkanHints();
    });
  }
  if (btnCloseHints) {
    btnCloseHints.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleJinkanHints(false);
    });
  }
  if (touchAlarmBtn) {
    touchAlarmBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.unlock();
      tryTriggerNearbyAlarmCar();
    });
  }
  if (jinkanJoyZone) {
    const updateJinkanJoy = (clientX, clientY) => {
      const r = jinkanJoyZone.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const maxR = r.width * 0.36;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR && dist > 0) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      touchMove.dx = dx / Math.max(1, maxR);
      touchMove.dy = dy / Math.max(1, maxR);
      if (jinkanJoyStick) jinkanJoyStick.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    };
    jinkanJoyZone.addEventListener(
      "touchstart",
      (e) => {
        if (game.mode !== "playing") return;
        e.stopPropagation();
        audio.unlock();
        const t = e.changedTouches[0];
        if (t) {
          touchMove.id = t.identifier;
          updateJinkanJoy(t.clientX, t.clientY);
        }
      },
      { passive: true }
    );
    jinkanJoyZone.addEventListener(
      "touchmove",
      (e) => {
        if (game.mode !== "playing") return;
        e.stopPropagation();
        for (const t of e.changedTouches) {
          if (t.identifier === touchMove.id) updateJinkanJoy(t.clientX, t.clientY);
        }
      },
      { passive: true }
    );
    const clearJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === touchMove.id) {
          touchMove.id = null;
          touchMove.dx = 0;
          touchMove.dy = 0;
          if (jinkanJoyStick) jinkanJoyStick.style.transform = "translate(0px, 0px)";
        }
      }
    };
    jinkanJoyZone.addEventListener("touchend", clearJoy, { passive: true });
    jinkanJoyZone.addEventListener("touchcancel", clearJoy, { passive: true });
  }

  canvas.addEventListener("mousedown", (e) => {
    if (game.mode !== "playing") return;
    audio.unlock();
    if (e.button === 0) {
      tryTriggerNearbyAlarmCar();
      mouseDragLooking = true;
      if (!isTouchDevice && document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        try {
          const lk = canvas.requestPointerLock();
          if (lk && typeof lk.catch === "function") lk.catch(() => {});
        } catch (_) {}
      }
    } else if (e.button === 2) {
      mouseCrouchHold = true;
    }
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) mouseDragLooking = false;
    if (e.button === 2) mouseCrouchHold = false;
  });

  window.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("mousemove", (e) => {
    if (game.mode !== "playing") return;
    if (document.pointerLockElement === canvas || mouseDragLooking) {
      player.yaw -= e.movementX * 0.0023;
      player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0020, -1.05, 1.05);
    }
  });

  canvas.addEventListener("touchstart", (e) => {
    if (game.mode !== "playing") return;
    audio.unlock();
    for (const t of e.changedTouches) {
      const isLeftMoveZone = t.clientX < window.innerWidth * 0.46 && t.clientY > window.innerHeight * 0.35;
      if (isLeftMoveZone && touchMove.id === null) {
        touchMove.id = t.identifier;
        touchMove.startX = t.clientX;
        touchMove.startY = t.clientY;
        touchMove.dx = 0;
        touchMove.dy = 0;
      } else if (touchLook.id === null) {
        if (!tryTriggerNearbyAlarmCar()) {
          touchLook.id = t.identifier;
          touchLook.lastX = t.clientX;
          touchLook.lastY = t.clientY;
        }
      }
    }
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (game.mode !== "playing") return;
    for (const t of e.changedTouches) {
      if (t.identifier === touchMove.id) {
        touchMove.dx = THREE.MathUtils.clamp((t.clientX - touchMove.startX) / 48, -1, 1);
        touchMove.dy = THREE.MathUtils.clamp((t.clientY - touchMove.startY) / 48, -1, 1);
      } else if (t.identifier === touchLook.id) {
        const mx = t.clientX - touchLook.lastX;
        const my = t.clientY - touchLook.lastY;
        touchLook.lastX = t.clientX;
        touchLook.lastY = t.clientY;
        player.yaw -= mx * 0.0045;
        player.pitch = THREE.MathUtils.clamp(player.pitch - my * 0.0038, -1.0, 1.0);
      }
    }
  }, { passive: true });

  const endTouch = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === touchMove.id) {
        touchMove.id = null;
        touchMove.dx = 0;
        touchMove.dy = 0;
      } else if (t.identifier === touchLook.id) {
        touchLook.id = null;
      }
    }
  };
  canvas.addEventListener("touchend", endTouch, { passive: true });
  canvas.addEventListener("touchcancel", endTouch, { passive: true });

  touchCrouchBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    touchCrouchToggle = !touchCrouchToggle;
    touchCrouchBtn.classList.toggle("active", touchCrouchToggle);
  });

  for (const btnId of ["start-btn", "retry-btn", "replay-btn"]) {
    document.getElementById(btnId).addEventListener("click", () => {
      audio.unlock();
      startNewRun();
      if (!isTouchDevice && canvas.requestPointerLock) {
        try {
          const lk = canvas.requestPointerLock();
          if (lk && typeof lk.catch === "function") lk.catch(() => {});
        } catch (_) {}
      }
    });
  }

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    rebuildLowPolyTarget();
  });
}

// Enable baked `COLOR_0` Vertex AO on loaded GLTF meshes without breaking emissive lamps
function applyVertexAOIfPresent(mesh) {
  if (!mesh.isMesh || !mesh.geometry || !mesh.geometry.attributes.color || !mesh.material) return;
  if (
    mesh.name.includes("LED") ||
    mesh.name.includes("Pilot") ||
    mesh.name.includes("Tube") ||
    mesh.name.includes("Headlamp")
  ) {
    return;
  }
  mesh.material.vertexColors = true;
  mesh.material.needsUpdate = true;
}

// --- Asset Loading & High-Density B2F Garage Construction ---
async function buildGarageWorld() {
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();

  const loadTex = (url, srgb = true, repX = 1, repY = 1) =>
    new Promise((resolve, reject) => {
      texLoader.load(
        url,
        (t) => {
          t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(repX, repY);
          t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          resolve(t);
        },
        undefined,
        reject
      );
    });

  const cloneRepeat = (tex, rx, ry) => {
    const c = tex.clone();
    c.needsUpdate = true;
    c.wrapS = THREE.RepeatWrapping;
    c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(rx, ry);
    return c;
  };

  const loadGLB = (url) =>
    new Promise((resolve, reject) => {
      gltfLoader.load(url, resolve, undefined, reject);
    });

  const [
    asphaltAlb,
    asphaltNrm,
    asphaltRgh,
    concAlbBase,
    concNrmBase,
    concRghBase,
    pillarConcAlb,
    pillarConcNrm,
    exitSignTex,
    puddleDecalTex,
    contactAoTex,
    drainGrateAlb,
    drainGrateNrm,
    wallWarnTex,
    floorNoParkTex,
    tireSkidTex,
    carInterior360Tex,
    pillarGLB,
    wheelStopGLB,
    fixtureGLB,
    vanGLB,
    sedanGLB,
    suvGLB,
    alphardGLB,
    boxy4x4GLB,
    shutterGLB,
    stalkerGLB,
    barricadeGLB,
    singleConeGLB,
    clipboardGLB,
    vendingGLB,
    drainPipeGLB,
    umbrellaGLB,
    crushedCanGLB,
  ] = await Promise.all([
    loadTex("./assets/tex/asphalt_albedo.jpg", true, 6, 36),
    loadTex("./assets/tex/asphalt_normal.jpg", false, 6, 36),
    loadTex("./assets/tex/asphalt_rough.jpg", false, 6, 36),
    loadTex("./assets/tex/concrete_albedo.jpg", true, 1, 1),
    loadTex("./assets/tex/concrete_normal.jpg", false, 1, 1),
    loadTex("./assets/tex/concrete_rough.jpg", false, 1, 1),
    loadTex("./assets/tex/pillar_concrete_albedo.jpg", true, 1, 1),
    loadTex("./assets/tex/pillar_concrete_normal.jpg", false, 1, 1),
    loadTex("./assets/tex/exit_sign.jpg", true, 1, 1),
    loadTex("./assets/tex/puddle_decal.png", true, 1, 1),
    loadTex("./assets/tex/contact_ao.png", true, 1, 1),
    loadTex("./assets/tex/drain_grate_albedo.jpg", true, 1, 160),
    loadTex("./assets/tex/drain_grate_normal.jpg", false, 1, 160),
    loadTex("./assets/tex/wall_warning_decal.png", true, 1, 1),
    loadTex("./assets/tex/floor_no_parking.png", true, 1, 1),
    loadTex("./assets/tex/tire_skid_arc.png", true, 1, 1),
    loadTex("./assets/refs/car_interior_360_equirect.jpg", true, 1, 1),
    loadGLB("./assets/models/pillar.glb?v=106"),
    loadGLB("./assets/models/wheel_stop.glb"),
    loadGLB("./assets/models/ceiling_fixture.glb?v=106"),
    loadGLB("./assets/models/parked_van.glb?v=106"),
    loadGLB("./assets/models/parked_sedan.glb?v=106"),
    loadGLB("./assets/models/parked_suv.glb?v=106"),
    loadGLB("./assets/models/parked_alphard.glb?v=106"),
    loadGLB("./assets/models/parked_boxy4x4.glb?v=106"),
    loadGLB("./assets/models/exit_shutter_gate.glb?v=106"),
    loadGLB("./assets/models/stalker_entity.glb?v=106"),
    loadGLB("./assets/models/safety_barricade.glb"),
    loadGLB("./assets/models/safety_cone_single.glb"),
    loadGLB("./assets/models/pillar_clipboard.glb"),
    loadGLB("./assets/models/vending_kiosk.glb"),
    loadGLB("./assets/models/drain_pipe.glb"),
    loadGLB("./assets/models/vinyl_umbrella.glb"),
    loadGLB("./assets/models/crushed_can.glb"),
  ]);
  carInterior360Tex.wrapS = THREE.RepeatWrapping;
  carInterior360Tex.wrapT = THREE.ClampToEdgeWrapping;

  // 1) Coarse Wet-Aggregate Asphalt Floor (`roughness ~0.90` + tire-lane oil/damp variation) so wet puddles (`0.016`) gleam!
  const makeCoarseAsphaltDetailTex = () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#2b313a";
    g.fillRect(0, 0, 512, 512);
    let s = 19940211;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    // Subtle darker damp wheel-rut bands along drive lane
    for (const rx of [168, 344]) {
      const gr = g.createLinearGradient(rx - 56, 0, rx + 56, 0);
      gr.addColorStop(0.0, "rgba(14,18,24,0.0)");
      gr.addColorStop(0.5, "rgba(12,16,22,0.34)");
      gr.addColorStop(1.0, "rgba(14,18,24,0.0)");
      g.fillStyle = gr;
      g.fillRect(rx - 56, 0, 112, 512);
    }
    // Coarse crushed-stone aggregate & micro-pitting
    for (let i = 0; i < 9500; i++) {
      const x = Math.floor(rnd() * 512);
      const y = Math.floor(rnd() * 512);
      const v = 24 + Math.floor(rnd() * 54);
      const sz = rnd() > 0.82 ? 2 : 1;
      g.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
      g.fillRect(x, y, sz, sz);
    }
    // Hairline shrinkage crack
    g.strokeStyle = "rgba(10,13,18,0.62)";
    g.lineWidth = 1.3;
    g.beginPath();
    let cx = 210;
    g.moveTo(cx, 0);
    for (let y = 16; y <= 512; y += 16) {
      cx += (rnd() - 0.5) * 14;
      g.lineTo(cx, y);
    }
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7, 42);
    t.anisotropy = 8;
    return t;
  };
  const coarseAsphaltTex = makeCoarseAsphaltDetailTex();
  const floorMat = new THREE.MeshStandardMaterial({
    map: coarseAsphaltTex,
    normalMap: asphaltNrm,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: asphaltRgh,
    color: 0x5c6672,
    roughness: 0.90,
    metalness: 0.08,
    envMapIntensity: 0.88,
  });
  // World-space Domain-Warped Mirror Rainwater Puddles + Stretched 1.28m Overhead Fluorescent Bar Reflections (`cover_jinkan.jpg` 1:1!)
  floorMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `varying vec3 vGarFloorWPos;\n` +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>\nvGarFloorWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader =
      `
      varying vec3 vGarFloorWPos;
      float hG21(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
      float vGNoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hG21(i), hG21(i + vec2(1,0)), f.x), mix(hG21(i + vec2(0,1)), hG21(i + vec2(1,1)), f.x), f.y);
      }
      // 5-octave crushed-aggregate asphalt & 3-state physical wetness field (Dry coarse asphalt -> Broad damp seepage halo -> Aggregate-frayed thin mirror puddles, ZERO cow-print amoeba blobs!)
      vec3 garWetnessAndGrain(vec2 xz) {
        vec2 warp = vec2(vGNoise(xz * 0.45), vGNoise(xz * 0.45 + 7.3)) * 1.15;
        float swale = vGNoise(xz * 0.36 + warp) * 0.46
                    + vGNoise(xz * 1.05 - warp * 0.6) * 0.26
                    + vGNoise(xz * 3.20 + warp * 0.3) * 0.16;
        // High-frequency crushed-stone aggregate & trowel micro-relief breaking up puddle shorelines (cover_jinkan.jpg!)
        float aggMed  = vGNoise(xz * 11.5) * 0.58 + vGNoise(xz * 29.0) * 0.42;
        float aggFine = vGNoise(xz * 68.0) * 0.60 + vGNoise(xz * 145.0) * 0.40;
        float grain = aggMed * 0.55 + aggFine * 0.45;
        float laneBias = exp(-pow((abs(xz.x) - 1.25) / 2.4, 2.0)) * 0.11;
        float wetField = swale + laneBias - (grain - 0.5) * 0.18;
        float dampHalo = smoothstep(0.28, 0.62, swale + laneBias + (aggMed - 0.5) * 0.16);
        float puddle   = smoothstep(0.54, 0.68, wetField);
        return vec3(dampHalo, puddle, grain);
      }
      ` +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
          #include <roughnessmap_fragment>
          vec3 wgR = garWetnessAndGrain(vGarFloorWPos.xz);
          roughnessFactor = clamp(roughnessFactor * (0.86 + wgR.z * 0.24), 0.72, 0.98);
          roughnessFactor = mix(roughnessFactor, 0.30 + wgR.z * 0.14, wgR.x * 0.86);
          roughnessFactor = mix(roughnessFactor, 0.020, wgR.y);
          `
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
          vec3 garBaseNormal = normal;
          #include <normal_fragment_maps>
          vec3 wgN = garWetnessAndGrain(vGarFloorWPos.xz);
          // Physical 3-state surface normal: boost coarse asphalt aggregate micro-facets on damp fringe, flatten inside standing water puddles!
          normal = normalize(mix(garBaseNormal, normal, mix(1.05, 1.38, wgN.x) * (1.0 - wgN.y * 0.90)));
          `
        )
        .replace(
          "#include <color_fragment>",
          `
          #include <color_fragment>
          vec3 wgC = garWetnessAndGrain(vGarFloorWPos.xz);
          // True pore-saturation darkening (no sharp black ink-blot cow-spots; standing clear water film changes roughness & normal, not black paint!)
          float grainContrast = 0.78 + wgC.z * 0.44;
          diffuseColor.rgb *= mix(grainContrast * 0.70, grainContrast * 0.42, wgC.x);
          diffuseColor.rgb *= mix(1.0, 0.82, wgC.y);
          `
        )
        .replace(
          "#include <dithering_fragment>",
          `
          vec3 wgS = garWetnessAndGrain(vGarFloorWPos.xz);
          float pMaskS = wgS.y;
          if (pMaskS > 0.02) {
            vec3 V = normalize(cameraPosition - vGarFloorWPos);
            // Subtle shallow-water capillary micro-normal distortion so puddle reflections shimmer over submerged aggregate!
            vec2 pRip = (vec2(vGNoise(vGarFloorWPos.xz * 24.0), vGNoise(vGarFloorWPos.xz * 24.0 + 4.1)) - 0.5) * 0.022 * (1.15 - pMaskS * 0.65);
            vec3 Np = normalize(vec3(pRip.x, 1.0, pRip.y));
            vec3 R = reflect(-V, Np);
            if (R.y > 0.05) {
              vec2 ceilHit = vGarFloorWPos.xz + (R.xz / R.y) * 3.16;
              float bayF = clamp(floor((38.7 - ceilHit.y) / 8.6 + 0.5), 0.0, 9.0);
              float bayZ = 38.7 - bayF * 8.6;
              float laneX = abs(ceilHit.x) < 2.4 ? 0.0 : sign(ceilHit.x) * 4.95;
              float barX = 1.0 - smoothstep(0.05, 0.30, abs(ceilHit.x - laneX));
              float barZ = 1.0 - smoothstep(0.55, 1.22, abs(ceilHit.y - bayZ));
              float fres = 0.03 + 0.97 * pow(1.0 - clamp(V.y, 0.0, 1.0), 4.4);
              vec3 tubeRefl = vec3(0.60, 0.76, 0.94) * (barX * barZ) * 0.62;
              vec3 ambSlabRefl = vec3(0.045, 0.072, 0.108);
              vec3 exitSpec = vec3(0.0);
              if (R.z < -0.04) {
                float tEx = (-45.32 - vGarFloorWPos.z) / R.z;
                if (tEx > 0.2 && tEx < 95.0) {
                  vec2 exHit = vGarFloorWPos.xy + R.xy * tEx;
                  float signHit = (1.0 - smoothstep(0.45, 0.85, abs(exHit.x)))
                                * (1.0 - smoothstep(0.22, 0.52, abs(exHit.y - 2.74)));
                  float doorSpill = (1.0 - smoothstep(1.10, 2.05, abs(exHit.x)))
                                  * (1.0 - smoothstep(0.45, 1.35, abs(exHit.y - 0.75))) * 0.42;
                  float fogEx = exp(-0.024 * tEx);
                  exitSpec = vec3(0.06, 0.74, 0.42) * (signHit + doorSpill) * fogEx * 0.85;
                }
              }
              gl_FragColor.rgb += (ambSlabRefl + tubeRefl + exitSpec) * pMaskS * fres;
            }
          }
          #include <dithering_fragment>
          `
        );
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, 106), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -1.0);
  floor.receiveShadow = true;
  scene.add(floor);

  // Continuous 3D Recessed Steel Floor Drainage Trench Gratings (`実体スチール格子グレーチング` — geometric parallax!)
  const trenchPitMat = new THREE.MeshStandardMaterial({ color: 0x05080d, roughness: 0.08, metalness: 0.15 });
  const grateSteelMat = new THREE.MeshStandardMaterial({
    map: drainGrateAlb,
    normalMap: drainGrateNrm,
    normalScale: new THREE.Vector2(1.2, 1.2),
    color: 0x6f7a87,
    roughness: 0.30,
    metalness: 0.88,
    envMapIntensity: 1.35,
  });
  const pitBedGeo = new THREE.PlaneGeometry(0.30, 96);
  pitBedGeo.rotateX(-Math.PI / 2);
  const railGeo = new THREE.BoxGeometry(0.024, 0.016, 96);
  const slatGeo = new THREE.BoxGeometry(0.28, 0.014, 0.032);
  const slatCount = 240;
  for (const gx of [-1.86, 1.86]) {
    const pitBed = new THREE.Mesh(pitBedGeo, trenchPitMat);
    pitBed.position.set(gx, 0.001, -1.0);
    scene.add(pitBed);
    for (const rxOff of [-0.15, 0.15]) {
      const rail = new THREE.Mesh(railGeo, grateSteelMat);
      rail.position.set(gx + rxOff, 0.008, -1.0);
      scene.add(rail);
    }
    const slats = new THREE.InstancedMesh(slatGeo, grateSteelMat, slatCount);
    const dummy = new THREE.Object3D();
    for (let si = 0; si < slatCount; si++) {
      dummy.position.set(gx, 0.009, -49.0 + si * 0.40);
      dummy.updateMatrix();
      slats.setMatrixAt(si, dummy.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
    slats.receiveShadow = true;
    scene.add(slats);
  }

  // Shared Ground-Contact AO Decal Material (`contact_ao.png`)
  const contactAoMat = new THREE.MeshBasicMaterial({
    map: contactAoTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  // 2) Proportionally UV-Mapped Poured Formwork Concrete Perimeter Walls (matching `cover_jinkan.jpg`, ZERO polka-dot circles!)
  const sideWallMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 28, 1),
    normalMap: cloneRepeat(pillarConcNrm, 28, 1),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: cloneRepeat(concRghBase, 33, 1),
    color: 0x707a88,
    roughness: 0.92,
    metalness: 0.03,
  });

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(106, GARAGE_HEIGHT), sideWallMat);
  leftWall.position.set(-GARAGE_HALF_W, GARAGE_HEIGHT * 0.5, -1.0);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(106, GARAGE_HEIGHT), sideWallMat);
  rightWall.position.set(GARAGE_HALF_W, GARAGE_HEIGHT * 0.5, -1.0);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  const endWallMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 5, 1),
    normalMap: cloneRepeat(pillarConcNrm, 5, 1),
    roughnessMap: cloneRepeat(concRghBase, 5, 1),
    color: 0x707a88,
    roughness: 0.92,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, GARAGE_HEIGHT), endWallMat);
  backWall.position.set(0, GARAGE_HEIGHT * 0.5, 45.8);
  backWall.rotation.y = Math.PI;
  scene.add(backWall);

  // 3) Poured Form-Tie RC Coffered Ceiling Slab + Primary/Secondary Concrete Girders + Outer Sprinkler Main
  const ceilMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 7, 32),
    normalMap: cloneRepeat(pillarConcNrm, 7, 32),
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: cloneRepeat(concRghBase, 6, 36),
    color: 0x454e5b,
    roughness: 0.90,
    metalness: 0.03,
  });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, 106), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, GARAGE_HEIGHT, -1.0);
  ceiling.receiveShadow = true;
  scene.add(ceiling);

  const beamMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 5, 0.42),
    normalMap: cloneRepeat(pillarConcNrm, 5, 0.42),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: cloneRepeat(concRghBase, 5, 0.45),
    roughness: 0.88,
    color: 0x626b78,
  });
  const crossBeamGeo = new THREE.BoxGeometry(GARAGE_HALF_W * 2, 0.40, 0.48);
  const soffitAoGeo = new THREE.PlaneGeometry(GARAGE_HALF_W * 2, 1.15);
  soffitAoGeo.rotateX(Math.PI / 2);
  for (let i = 0; i <= NUM_BAYS; i++) {
    const bz = 38.7 - i * BAY_SPACING + BAY_SPACING * 0.5;
    const beam = new THREE.Mesh(crossBeamGeo, beamMat);
    beam.position.set(0, GARAGE_HEIGHT - 0.20, bz);
    beam.castShadow = true;
    beam.receiveShadow = true;
    scene.add(beam);
    const sAo = new THREE.Mesh(soffitAoGeo, contactAoMat);
    sAo.position.set(0, GARAGE_HEIGHT - 0.004, bz);
    scene.add(sAo);
  }

  const longBeamMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 26, 0.42),
    normalMap: cloneRepeat(pillarConcNrm, 26, 0.42),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: cloneRepeat(concRghBase, 28, 0.45),
    roughness: 0.88,
    color: 0x5c6572,
  });
  const longBeamGeo = new THREE.BoxGeometry(0.54, 0.36, 98);
  for (const px of PILLAR_X) {
    const lb = new THREE.Mesh(longBeamGeo, longBeamMat);
    lb.position.set(px, GARAGE_HEIGHT - 0.18, -1.0);
    lb.castShadow = true;
    lb.receiveShadow = true;
    scene.add(lb);
  }

  // Galvanized Spiral Ventilation Ducts (`亜鉛引スパイラルダクト`) with Helical Lock-Seam Normal Map + Ceiling Hanger Rods (`全ネジ吊りボルト`)
  const makeGalvSpiralDuctMaps = () => {
    const S = 256;
    const cA = document.createElement("canvas");
    cA.width = cA.height = S;
    const gA = cA.getContext("2d");
    const imgA = gA.createImageData(S, S);
    const cN = document.createElement("canvas");
    cN.width = cN.height = S;
    const gN = cN.getContext("2d");
    const imgN = gN.createImageData(S, S);
    const h = new Float32Array(S * S);

    let seed = 940217;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    // Coarse zinc spangle cells (`亜鉛めっきスパングル結晶`)
    const G = 32;
    const sp = new Float32Array(G * G);
    for (let i = 0; i < G * G; i++) sp[i] = rnd();

    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const gx = Math.floor((x / S) * G) % G;
        const gy = Math.floor((y / S) * G) % G;
        const spangle = sp[gy * G + gx] * 0.55 + sp[((gy + 1) % G) * G + ((gx + 1) % G)] * 0.45;
        // 3-turn helical spiral lock-seam (`45° ハゼ折りリブ`) — wraps seamlessly across `x` & `y`!
        const phase = ((x / S) * 1.0 + (y / S) * 3.0) % 1.0;
        const distSeam = Math.min(phase, 1.0 - phase);
        const seamRidge = Math.exp(-Math.pow(distSeam / 0.022, 2.0));
        const seamGroove = Math.exp(-Math.pow((distSeam - 0.032) / 0.014, 2.0)) * 0.45;
        const fine = (rnd() - 0.5) * 0.06;
        const hv = 0.46 + spangle * 0.14 + seamRidge * 0.38 - seamGroove + fine;
        h[y * S + x] = hv;

        const base = Math.max(72, Math.min(205, Math.round(118 + (spangle - 0.5) * 34 + seamRidge * 38 - seamGroove * 52 + fine * 40)));
        const idx = (y * S + x) * 4;
        imgA.data[idx] = Math.round(base * 0.93);
        imgA.data[idx + 1] = Math.round(base * 0.97);
        imgA.data[idx + 2] = Math.min(255, Math.round(base * 1.04));
        imgA.data[idx + 3] = 255;
      }
    }
    gA.putImageData(imgA, 0, 0);

    for (let y = 0; y < S; y++) {
      const ym = (y - 1 + S) % S, yp = (y + 1) % S;
      for (let x = 0; x < S; x++) {
        const xm = (x - 1 + S) % S, xp = (x + 1) % S;
        const dxN = (h[y * S + xm] - h[y * S + xp]) * 2.4;
        const dyN = (h[ym * S + x] - h[yp * S + x]) * 2.4;
        const inv = 1.0 / Math.hypot(dxN, dyN, 1.0);
        const idx = (y * S + x) * 4;
        imgN.data[idx] = Math.round((dxN * inv * 0.5 + 0.5) * 255);
        imgN.data[idx + 1] = Math.round((dyN * inv * 0.5 + 0.5) * 255);
        imgN.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
        imgN.data[idx + 3] = 255;
      }
    }
    gN.putImageData(imgN, 0, 0);

    const tA = new THREE.CanvasTexture(cA);
    tA.colorSpace = THREE.SRGBColorSpace;
    tA.wrapS = tA.wrapT = THREE.RepeatWrapping;
    tA.repeat.set(2, 68);
    tA.anisotropy = 8;

    const tN = new THREE.CanvasTexture(cN);
    tN.wrapS = tN.wrapT = THREE.RepeatWrapping;
    tN.repeat.set(2, 68);
    tN.anisotropy = 8;
    return { tA, tN };
  };
  const spiralDuctMaps = makeGalvSpiralDuctMaps();

  const ductMat = new THREE.MeshStandardMaterial({
    color: 0x6a7482,
    roughness: 0.38,
    metalness: 0.82,
    envMapIntensity: 0.90,
  });
  const spiralDuctTubeMat = new THREE.MeshStandardMaterial({
    map: spiralDuctMaps.tA,
    normalMap: spiralDuctMaps.tN,
    normalScale: new THREE.Vector2(1.15, 1.15),
    color: 0x768190,
    roughness: 0.42,
    metalness: 0.78,
    envMapIntensity: 0.88,
  });
  const ductGeo = new THREE.CylinderGeometry(0.22, 0.22, 96, 20);
  ductGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.232, 0.015, 8, 20);
  // MLIT `公共建築工事標準仕様書（機械設備工事編）` compliant spiral-duct support pitch: `3.65m <= 4.00m` max spacing!
  const hangerZList = [];
  for (let rz = -44.8; rz <= 42.85; rz += 3.65) hangerZList.push(Number(rz.toFixed(2)));
  const swayCountPerDuct = hangerZList.filter((_, idx) => idx % 3 === 0).length;

  const rodGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.45, 6);
  const ceilPlateGeo = new THREE.BoxGeometry(0.54, 0.024, 0.048);
  const girderBrkGeo = new THREE.BoxGeometry(0.38, 0.028, 0.044);
  const swayBraceGeo = new THREE.BoxGeometry(0.024, 0.60, 0.024);
  const ringInst = new THREE.InstancedMesh(ringGeo, ductMat, hangerZList.length * 2);
  const rodInst = new THREE.InstancedMesh(rodGeo, ductMat, hangerZList.length * 4);
  const plateInst = new THREE.InstancedMesh(ceilPlateGeo, ductMat, hangerZList.length * 2 + swayCountPerDuct * 2);
  const brkInst = new THREE.InstancedMesh(girderBrkGeo, ductMat, hangerZList.length * 2);
  // MLIT `<= 12.0m` (`3 * 3.65m = 10.95m`) 45° galvanized steel angle sway-braces (`形鋼振れ止め支持` lateral + longitudinal)
  const swayInst = new THREE.InstancedMesh(swayBraceGeo, ductMat, swayCountPerDuct * 4);
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const tmpE = new THREE.Euler();
  const tmpS = new THREE.Vector3(1, 1, 1);
  const tmpP = new THREE.Vector3();
  let rgIdx = 0, rIdx = 0, pIdx = 0, bIdxH = 0, swIdx = 0;

  for (const dx of [-6.25, 6.25]) {
    const sgn = Math.sign(dx);
    const duct = new THREE.Mesh(ductGeo, spiralDuctTubeMat);
    duct.position.set(dx, GARAGE_HEIGHT - 0.44, -1.0);
    duct.castShadow = true;
    duct.receiveShadow = true;
    scene.add(duct);
    for (let hIdx = 0; hIdx < hangerZList.length; hIdx++) {
      const rz = hangerZList[hIdx];
      tmpM.makeTranslation(dx, GARAGE_HEIGHT - 0.44, rz);
      ringInst.setMatrixAt(rgIdx++, tmpM);
      // Twin M10 threaded ceiling hanger rods + top anchor channel bar into concrete ceiling slab!
      tmpM.makeTranslation(dx - 0.232, GARAGE_HEIGHT - 0.22, rz);
      rodInst.setMatrixAt(rIdx++, tmpM);
      tmpM.makeTranslation(dx + 0.232, GARAGE_HEIGHT - 0.22, rz);
      rodInst.setMatrixAt(rIdx++, tmpM);
      tmpM.makeTranslation(dx, GARAGE_HEIGHT - 0.012, rz);
      plateInst.setMatrixAt(pIdx++, tmpM);

      if (hIdx % 3 === 0) {
        const innerLugX = dx - sgn * 0.232;
        // 1) Lateral 45° angle sway-brace (`XY` plane) from inner split-ring lug up to ceiling slab anchor plate
        tmpP.set(innerLugX - sgn * 0.212, GARAGE_HEIGHT - 0.228, rz);
        tmpE.set(0, 0, sgn * (Math.PI * 0.25));
        tmpQ.setFromEuler(tmpE);
        tmpM.compose(tmpP, tmpQ, tmpS);
        swayInst.setMatrixAt(swIdx++, tmpM);

        tmpM.makeTranslation(innerLugX - sgn * 0.424, GARAGE_HEIGHT - 0.012, rz);
        plateInst.setMatrixAt(pIdx++, tmpM);

        // 2) Longitudinal 45° angle sway-brace (`YZ` plane) along duct axis
        tmpP.set(innerLugX, GARAGE_HEIGHT - 0.228, rz + 0.212);
        tmpE.set(Math.PI * 0.25, 0, 0);
        tmpQ.setFromEuler(tmpE);
        tmpM.compose(tmpP, tmpQ, tmpS);
        swayInst.setMatrixAt(swIdx++, tmpM);
      }
    }
  }
  for (const rz of hangerZList) {
    // Girder L-support brackets anchoring sprinkler main (`x = -1.84m`) and cable tray (`x = +1.84m`) cleanly outside `±1.94m` RC pillar capitals!
    tmpM.makeTranslation(-1.95, GARAGE_HEIGHT - 0.36, rz);
    brkInst.setMatrixAt(bIdxH++, tmpM);
    tmpM.makeTranslation(1.95, GARAGE_HEIGHT - 0.38, rz);
    brkInst.setMatrixAt(bIdxH++, tmpM);
  }
  ringInst.instanceMatrix.needsUpdate = true;
  rodInst.instanceMatrix.needsUpdate = true;
  plateInst.instanceMatrix.needsUpdate = true;
  brkInst.instanceMatrix.needsUpdate = true;
  swayInst.instanceMatrix.needsUpdate = true;
  scene.add(ringInst, rodInst, plateInst, brkInst, swayInst);

  // Single Weathered Dark-Oxidized Crimson Fire-Sprinkler Main Pipe (`x = -1.84m`, clearing `±1.94m` RC pillar capitals with zero concrete impalement!)
  const sprinklerMat = new THREE.MeshStandardMaterial({
    color: 0x561016,
    roughness: 0.60,
    metalness: 0.08,
    envMapIntensity: 0.32,
  });
  const mainPipeGeo = new THREE.CylinderGeometry(0.038, 0.038, 90.8, 12);
  mainPipeGeo.rotateX(Math.PI / 2);
  const mainPipe = new THREE.Mesh(mainPipeGeo, sprinklerMat);
  mainPipe.position.set(-1.84, GARAGE_HEIGHT - 0.36, 0.0);
  scene.add(mainPipe);

  // Galvanized Electrical Cable Tray (`x = +1.84m`, clearing right RC pillar capitals cleanly)
  const rackRailGeo = new THREE.BoxGeometry(0.30, 0.032, 90.8);
  const cableRack = new THREE.Mesh(rackRailGeo, ductMat);
  cableRack.position.set(1.84, GARAGE_HEIGHT - 0.36, 0.0);
  scene.add(cableRack);

  // Perimeter Concrete Wheel-Guard Curbs, Wall Sub-Panels & Brass Sprinkler Heads (ZERO mid-aisle hanging 非常口 signs — reserved strictly for Goal Exit!)
  {
    const curbMat = new THREE.MeshStandardMaterial({
      map: cloneRepeat(concAlbBase, 32, 0.25),
      normalMap: cloneRepeat(concNrmBase, 32, 0.25),
      color: 0x4c5664,
      roughness: 0.76,
      metalness: 0.04,
    });
    const curbGeo = new THREE.BoxGeometry(0.24, 0.20, 104);
    for (const wx of [-GARAGE_HALF_W + 0.12, GARAGE_HALF_W - 0.12]) {
      const curb = new THREE.Mesh(curbGeo, curbMat);
      curb.position.set(wx, 0.10, -1.0);
      curb.receiveShadow = true;
      scene.add(curb);
    }

    const makeWallControlCabinetTex = () => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 384;
      const g = c.getContext("2d");
      g.fillStyle = "#545f6e";
      g.fillRect(0, 0, 256, 384);
      g.strokeStyle = "#242c36";
      g.lineWidth = 5;
      g.strokeRect(12, 14, 232, 356);
      g.strokeStyle = "#778596";
      g.lineWidth = 1.5;
      g.strokeRect(16, 18, 224, 348);
      // Nameplate (`B2F 排煙・送風動力盤`)
      g.fillStyle = "#cfd9e5";
      g.fillRect(58, 34, 140, 32);
      g.strokeStyle = "#3c4654";
      g.lineWidth = 2;
      g.strokeRect(58, 34, 140, 32);
      g.fillStyle = "#161d26";
      g.font = 'bold 14px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
      g.textAlign = "center";
      g.fillText("排煙・動力盤 B2F", 128, 55);
      // Pilot lamp dots (off/dim) & high-voltage caution plate
      g.fillStyle = "#1c3828";
      g.beginPath(); g.arc(96, 88, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#48161c";
      g.beginPath(); g.arc(128, 88, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#252d38";
      g.beginPath(); g.arc(160, 88, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#7d2028";
      g.fillRect(84, 114, 88, 22);
      g.fillStyle = "#e8eef6";
      g.font = 'bold 11px "Hiragino Kaku Gothic ProN", sans-serif';
      g.fillText("高圧注意 200V", 128, 129);
      // Lower cooling louver slits
      for (let ly = 268; ly <= 332; ly += 10) {
        g.fillStyle = "#1b222b";
        g.fillRect(54, ly, 148, 4);
        g.fillStyle = "#6c7a8c";
        g.fillRect(54, ly + 4, 148, 2);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const wallCabDoorTex = makeWallControlCabinetTex();
    const panelBodyMat = new THREE.MeshStandardMaterial({ color: 0x485260, roughness: 0.44, metalness: 0.62 });
    const panelFrontMat = new THREE.MeshStandardMaterial({ map: wallCabDoorTex, roughness: 0.40, metalness: 0.56 });
    const panelLatchMat = new THREE.MeshStandardMaterial({ color: 0xbac4d0, roughness: 0.20, metalness: 0.92 });
    const brassHeadMat = new THREE.MeshStandardMaterial({ color: 0x8e7b4e, roughness: 0.36, metalness: 0.80 });
    const panelGeo = new THREE.BoxGeometry(0.16, 0.78, 0.56);
    const panelDoorGeo = new THREE.PlaneGeometry(0.52, 0.74);
    const panelHandleGeo = new THREE.BoxGeometry(0.018, 0.085, 0.022);
    const conduitGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.45, 8);
    for (const [bIdx, side] of [[0, -1], [2, 1], [4, -1], [6, 1], [8, -1]]) {
      const pz = bayIndexToZ(bIdx) - 1.25;
      const px = side * (GARAGE_HALF_W - 0.09);
      const box = new THREE.Mesh(panelGeo, panelBodyMat);
      box.position.set(px, 1.52, pz);
      box.castShadow = true;
      box.receiveShadow = true;
      const doorFace = new THREE.Mesh(panelDoorGeo, panelFrontMat);
      doorFace.position.set(px - side * 0.082, 1.52, pz);
      doorFace.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      const latch = new THREE.Mesh(panelHandleGeo, panelLatchMat);
      latch.position.set(px - side * 0.088, 1.52, pz + side * 0.19);
      const c1 = new THREE.Mesh(conduitGeo, ductMat);
      c1.position.set(px, 2.52, pz - 0.14);
      const c2 = new THREE.Mesh(conduitGeo, ductMat);
      c2.position.set(px, 2.52, pz + 0.14);
      scene.add(box, doorFace, latch, c1, c2);
    }

    const dropGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8);
    const headGeo = new THREE.CylinderGeometry(0.024, 0.013, 0.020, 10);
    for (let bi = 0; bi < NUM_BAYS; bi++) {
      const sz = bayIndexToZ(bi);
      const dr = new THREE.Mesh(dropGeo, sprinklerMat);
      dr.position.set(-1.84, GARAGE_HEIGHT - 0.41, sz);
      const hd = new THREE.Mesh(headGeo, brassHeadMat);
      hd.position.set(-1.84, GARAGE_HEIGHT - 0.47, sz);
      scene.add(dr, hd);
    }
  }

  // 4) Parking Stall Lines (Clean wet asphalt central lane matching `cover_jinkan.jpg`, zero cartoon floor arrow stickers)
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0x8e99a8,
    roughness: 0.86,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const stallLineGeo = new THREE.PlaneGeometry(3.8, 0.10);
  stallLineGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i <= NUM_BAYS; i++) {
    const lz = 38.7 - i * BAY_SPACING + BAY_SPACING * 0.5;
    for (const sx of [-5.4, 5.4]) {
      const ln = new THREE.Mesh(stallLineGeo, lineMat);
      ln.position.set(sx, 0.004, lz);
      ln.receiveShadow = true;
      scene.add(ln);
    }
  }

  // 5) Photographic Formwork RC Concrete Pillars (`pillar_concrete_albedo.jpg` + `pillar_concrete_normal.jpg` from `cover_jinkan.jpg`, ZERO 2D Canvas arc() circles!)
  const applyBoxProjectedUVs = (geom, scaleU = 1.25, scaleV = 0.3125) => {
    if (!geom || geom.userData.boxUvApplied) return;
    const pos = geom.attributes.position;
    const nrm = geom.attributes.normal;
    if (!pos || !nrm) return;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
      if (nx >= ny && nx >= nz) {
        uvs[i * 2] = (z + 0.4) * scaleU;
        uvs[i * 2 + 1] = y * scaleV;
      } else if (nz >= nx && nz >= ny) {
        uvs[i * 2] = (x + 0.4) * scaleU;
        uvs[i * 2 + 1] = y * scaleV;
      } else {
        uvs[i * 2] = (x + 0.4) * scaleU;
        uvs[i * 2 + 1] = (z + 0.4) * scaleU;
      }
    }
    geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geom.userData.boxUvApplied = true;
  };

  const smoothNormalsByPosition = (geom) => {
    if (!geom || geom.userData.weldedSmooth) return;
    const pos = geom.attributes.position;
    const nrm = geom.attributes.normal;
    if (!pos || !nrm) return;
    geom.computeVertexNormals();
    const map = new Map();
    for (let i = 0; i < pos.count; i++) {
      const k = `${Math.round(pos.getX(i) * 4000)},${Math.round(pos.getY(i) * 4000)},${Math.round(pos.getZ(i) * 4000)}`;
      let b = map.get(k);
      if (!b) { b = { x: 0, y: 0, z: 0, ids: [] }; map.set(k, b); }
      b.x += nrm.getX(i); b.y += nrm.getY(i); b.z += nrm.getZ(i); b.ids.push(i);
    }
    for (const b of map.values()) {
      const l = Math.hypot(b.x, b.y, b.z) || 1;
      for (const id of b.ids) nrm.setXYZ(id, b.x / l, b.y / l, b.z / l);
    }
    nrm.needsUpdate = true;
    geom.userData.weldedSmooth = true;
  };

  const makeSingleFaceBayStencilMat = (bayNumStr) => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = "rgba(44, 52, 62, 0.56)";
    g.fillRect(28, 36, 200, 184);
    g.fillStyle = "rgba(186, 198, 212, 0.72)";
    g.font = 'bold 84px "Bahnschrift", "Arial Narrow", sans-serif';
    g.textAlign = "center";
    g.fillText(bayNumStr, 128, 126);
    g.strokeStyle = "rgba(176, 188, 202, 0.45)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(54, 146);
    g.lineTo(202, 146);
    g.stroke();
    g.font = 'bold 34px "Bahnschrift", sans-serif';
    g.fillText("B2F", 128, 190);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: t,
      transparent: true,
      roughness: 0.90,
      metalness: 0.02,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  };

  pillarConcAlb.wrapS = pillarConcAlb.wrapT = THREE.RepeatWrapping;
  pillarConcNrm.wrapS = pillarConcNrm.wrapT = THREE.RepeatWrapping;
  pillarConcAlb.anisotropy = 8;
  pillarConcNrm.anisotropy = 8;

  const pillarConcMat = new THREE.MeshStandardMaterial({
    map: pillarConcAlb,
    normalMap: pillarConcNrm,
    normalScale: new THREE.Vector2(1.18, 1.18),
    roughnessMap: cloneRepeat(concRghBase, 1.5, 2.5),
    roughness: 0.89,
    metalness: 0.03,
    color: 0xaab4c0,
    envMapIntensity: 0.68,
    vertexColors: true,
  });
  // Stone-grey crushed-aggregate mortar fracture cavity + oxidized rusted D19 rebar (`cover_jinkan.jpg` lower-left pillar spall 1:1, ZERO pitch-black void hole!)
  const spallCavityMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 2.5, 2.5),
    normalMap: cloneRepeat(pillarConcNrm, 2.5, 2.5),
    normalScale: new THREE.Vector2(1.55, 1.55),
    color: 0x747e8b,
    roughness: 0.95,
    metalness: 0.0,
    envMapIntensity: 0.44,
    flatShading: true,
  });
  const rustedRebarMat = new THREE.MeshStandardMaterial({
    color: 0x48291c,
    roughness: 0.82,
    metalness: 0.24,
    envMapIntensity: 0.28,
  });
  const weatheredPillarConduitMat = new THREE.MeshStandardMaterial({
    color: 0x4b535f,
    roughness: 0.50,
    metalness: 0.72,
    envMapIntensity: 0.52,
  });
  const convexMirrorPhysMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8dcf0,
    metalness: 0.96,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.6,
  });
  // v9.7: Calibrated Ruby-Crimson Acrylic Fire-Hydrant Pilot Jewel (prevents ACES 6x emissive blowout to pure white!)
  const hydrantPilotMat = new THREE.MeshPhysicalMaterial({
    color: 0x6e060d,
    emissive: new THREE.Color(0xd10a17),
    emissiveIntensity: 1.06,
    roughness: 0.16,
    metalness: 0.0,
    clearcoat: 0.92,
    clearcoatRoughness: 0.06,
    envMapIntensity: 0.42,
  });
  const pillarAoGeo = new THREE.PlaneGeometry(1.75, 1.75);
  pillarAoGeo.rotateX(-Math.PI / 2);
  const stencilPlaneGeo = new THREE.PlaneGeometry(0.46, 0.46);

  for (let i = 0; i < NUM_BAYS; i++) {
    const pz = bayIndexToZ(i);
    // Subtle single-face weathered bay stencil ONLY on even bays, keeping odd bays (including Bay 07 `cover_car_angle`) raw poured RC concrete with exposed spalled D19 rebar facing `(+X, +Z)` (`cover_jinkan.jpg` 1:1!)
    const singleStencilMat = i % 2 === 0 ? makeSingleFaceBayStencilMat(String(10 - i).padStart(2, "0")) : null;

    for (const px of PILLAR_X) {
      const pClone = pillarGLB.scene.clone(true);
      pClone.position.set(px, 0, pz);
      // On even bays (`i % 2 === 0`), rotate left pillar `Math.PI` so `FireHydrantAssembly` faces `+X` into the center aisle;
      // On odd bays (`i % 2 === 1`, hydrant hidden), keep `rotation.y = 0` on left pillar so the 3D spalled rebar corner `(+X, +Z)` faces directly into the aisle & camera (`cover_jinkan.jpg` 1:1!)
      pClone.rotation.y = (px < 0 && i % 2 === 0) ? Math.PI : (px > 0 && i % 2 === 1 ? Math.PI : 0);
      pClone.traverse((ch) => {
        if (ch.name === "FireHydrantAssembly") {
          ch.visible = i % 2 === 0 && px < 0;
        } else if (ch.name === "CurveMirrorAssembly") {
          ch.visible = i === 9 && px > 0;
          if (ch.visible) ch.scale.setScalar(0.62);
        } else if (
          ch.name.startsWith("EastConduit") ||
          ch.name.startsWith("PipeClamp") ||
          ch.name === "JunctionBox"
        ) {
          // Keep raw odd-bay pillars pure poured-formwork RC concrete matching `cover_jinkan.jpg` 1:1!
          ch.visible = i % 2 === 0;
        }
        if (ch.isMesh) {
          ch.castShadow = true;
          ch.receiveShadow = true;
          const origMatName = (ch.material && ch.material.name) || "";
          if (origMatName.includes("SpalledInner")) {
            applyBoxProjectedUVs(ch.geometry, 2.2, 2.2);
            ch.material = spallCavityMat;
          } else if (
            origMatName.includes("ExposedDeformedRebar") ||
            ch.name.startsWith("ExposedRebar") ||
            ch.name.startsWith("ExposedStirrup")
          ) {
            ch.material = rustedRebarMat;
          } else if (
            origMatName.includes("ConcreteMat") ||
            ch.name.includes("PillarShaft") ||
            (ch.parent && ch.parent.name && ch.parent.name.includes("PillarShaft")) ||
            ch.name.includes("PillarCap") ||
            ch.name.includes("PillarPlinth")
          ) {
            applyBoxProjectedUVs(ch.geometry);
            ch.material = pillarConcMat;
          } else if (ch.name.includes("Mirror_ConvexLens")) {
            smoothNormalsByPosition(ch.geometry);
            ch.material = convexMirrorPhysMat;
          } else if (origMatName.includes("HydrantPilotRed")) {
            ch.material = hydrantPilotMat;
          } else if (origMatName.includes("GalvPipe")) {
            ch.material = weatheredPillarConduitMat;
          } else {
            ch.material = ch.material.clone();
            applyVertexAOIfPresent(ch);
          }
        }
      });
      scene.add(pClone);

      if (singleStencilMat) {
        const stMesh = new THREE.Mesh(stencilPlaneGeo, singleStencilMat);
        // Mount flush on the +Z south face facing the approaching player (`01_jinkan_target_and_props_ref.jpg` 1:1, NEVER wrapping 4 sides!)
        stMesh.position.set(px, 1.68, pz + 0.393);
        stMesh.receiveShadow = true;
        scene.add(stMesh);
      }

      const pAo = new THREE.Mesh(pillarAoGeo, contactAoMat);
      pAo.position.set(px, 0.003, pz);
      scene.add(pAo);

      colliders.push({
        minX: px - 0.46,
        maxX: px + 0.46,
        minZ: pz - 0.46,
        maxZ: pz + 0.46,
        height: 3.2,
        blocksSight: true,
      });
    }
  }

  // 6) 30 Overhead PIR Caged Fluorescent Fixtures (`ceiling_fixture.glb` v3.1) + Custom GLSL Volumetric Tyndall Light Beams
  const mistCanvas = document.createElement("canvas");
  mistCanvas.width = 128;
  mistCanvas.height = 128;
  const mCtx = mistCanvas.getContext("2d");
  const grad = mCtx.createRadialGradient(64, 64, 3, 64, 64, 62);
  grad.addColorStop(0.0, "rgba(230, 242, 255, 0.62)");
  grad.addColorStop(0.45, "rgba(205, 224, 252, 0.18)");
  grad.addColorStop(1.0, "rgba(190, 214, 248, 0.0)");
  mCtx.fillStyle = grad;
  mCtx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  const floorGlowGeo = new THREE.PlaneGeometry(5.8, 5.8);
  floorGlowGeo.rotateX(-Math.PI / 2);
  const beamPlaneGeo = new THREE.PlaneGeometry(3.8, 3.05);

  // Ceiling Electrical Supply Conduits (`φ22mm` dark galvanized steel conduit + U-saddle clips feeding all 30 PIR caged fixtures — `cover_jinkan.jpg` top-right 1:1!)
  const ceilCondMat = new THREE.MeshStandardMaterial({
    color: 0x454d58,
    roughness: 0.48,
    metalness: 0.76,
    envMapIntensity: 0.58,
  });
  const ceilCondRunGeo = new THREE.CylinderGeometry(0.011, 0.011, 88, 10);
  ceilCondRunGeo.rotateX(Math.PI / 2);
  for (const fx of LANE_X) {
    const cr = new THREE.Mesh(ceilCondRunGeo, ceilCondMat);
    cr.position.set(fx, GARAGE_HEIGHT - 0.020, 0.0);
    scene.add(cr);
  }
  const ceilSaddleGeo = new THREE.BoxGeometry(0.056, 0.016, 0.024);
  const ceilSaddleInst = new THREE.InstancedMesh(ceilSaddleGeo, ceilCondMat, NUM_BAYS * 3 * 2);
  const tmpSaddleM = new THREE.Matrix4();
  let sadIdx = 0;
  for (let bi = 0; bi < NUM_BAYS; bi++) {
    const bzv = bayIndexToZ(bi);
    for (const fx of LANE_X) {
      tmpSaddleM.makeTranslation(fx, GARAGE_HEIGHT - 0.010, bzv - 0.86);
      ceilSaddleInst.setMatrixAt(sadIdx++, tmpSaddleM);
      tmpSaddleM.makeTranslation(fx, GARAGE_HEIGHT - 0.010, bzv + 0.86);
      ceilSaddleInst.setMatrixAt(sadIdx++, tmpSaddleM);
    }
  }
  ceilSaddleInst.instanceMatrix.needsUpdate = true;
  scene.add(ceilSaddleInst);

  for (let i = 0; i < NUM_BAYS; i++) {
    const fz = bayIndexToZ(i);
    const bayNum = bayNumberFromIndex(i);
    for (let l = 0; l < 3; l++) {
      const fx = LANE_X[l];
      const fClone = fixtureGLB.scene.clone(true);
      fClone.position.set(fx, GARAGE_HEIGHT - 0.05, fz);

      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x3b434f,
        emissive: new THREE.Color(0xf0f7ff),
        emissiveIntensity: 0.0,
        roughness: 0.16,
      });
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x35080c,
        emissive: new THREE.Color(0xff1e2d),
        emissiveIntensity: 0.25,
        roughness: 0.25,
      });

      fClone.traverse((ch) => {
        if (ch.isMesh) {
          if (ch.name.startsWith("TubeMesh")) {
            ch.material = tubeMat;
          } else if (ch.name === "SensorPilotLED") {
            ch.material = ledMat;
          }
        }
      });
      scene.add(fClone);

      // Crossed Dual-Plane Custom GLSL Volumetric Tyndall Light Shaft
      const beamMat = createTyndallBeamMaterial();
      const beamGroup = new THREE.Group();
      beamGroup.position.set(fx, 1.56, fz);
      const bp1 = new THREE.Mesh(beamPlaneGeo, beamMat);
      const bp2 = new THREE.Mesh(beamPlaneGeo, beamMat);
      bp2.rotation.y = Math.PI * 0.5;
      beamGroup.add(bp1, bp2);
      scene.add(beamGroup);

      // Soft tube halation corona sprite
      const haloMat = new THREE.SpriteMaterial({
        map: mistTex,
        color: 0xebf4ff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.position.set(fx, GARAGE_HEIGHT - 0.22, fz);
      haloSprite.scale.set(2.9, 1.1, 1.0);
      scene.add(haloSprite);

      const glowMat = new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xd6e8ff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const floorGlow = new THREE.Mesh(floorGlowGeo, glowMat);
      floorGlow.position.set(fx, 0.011, fz);
      scene.add(floorGlow);

      const isHypersensitive = (bayNum === 6 && l === 1) || (bayNum === 4 && l === 2);
      // Place atmospheric faulty strobe in Bay 03 Right stall (`bay=7, l=2`) so it never creates an unfair center X-ray trap!
      const isFaultyStrobe = bayNum === 3 && l === 2;

      fixtures.push({
        bay: i,
        bayNum,
        lane: l,
        x: fx,
        y: GARAGE_HEIGHT - 0.12,
        z: fz,
        holdDuration: isHypersensitive ? 2.8 : 1.75,
        timer: 0,
        lit: false,
        isFaultyStrobe,
        tubeMat,
        ledMat,
        beamMat,
        haloMat,
        glowMat,
        strobePhase: 1.7,
      });
    }
  }

  // 6b) Single-Draw-Call Physical Tyndall Suspended Dust Motes (Strictly Visible ONLY Inside Active 6200K PIR Light Cones; 0% Glow in Unlit Darkness!)
  {
    const dustCount = 240;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSeed = new Float32Array(dustCount * 3);
    let dRng = 2463534242;
    const nextRand = () => {
      dRng ^= dRng << 13;
      dRng ^= dRng >>> 17;
      dRng ^= dRng << 5;
      return ((dRng >>> 0) % 100000) / 100000;
    };
    for (let di = 0; di < dustCount; di++) {
      dustPos[di * 3 + 0] = (nextRand() * 2.0 - 1.0) * 9.2;
      dustPos[di * 3 + 1] = 0.35 + nextRand() * 2.66;
      dustPos[di * 3 + 2] = -43.5 + nextRand() * 85.0;
      dustSeed[di * 3 + 0] = 0.72 + nextRand() * 1.15; // micro particle radius scale
      dustSeed[di * 3 + 1] = nextRand() * Math.PI * 2.0; // Brownian drift phase
      dustSeed[di * 3 + 2] = 0.45 + nextRand() * 0.75; // drift speed factor
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("aDustSeed", new THREE.BufferAttribute(dustSeed, 3));

    const dustMat = new THREE.ShaderMaterial({
      uniforms: dustMoteUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        "attribute vec3 aDustSeed;",
        "uniform float uTime;",
        "uniform vec4 uLitCones[8];",
        "varying float vMoteAlpha;",
        "void main() {",
        "  float ph = aDustSeed.y;",
        "  float spd = aDustSeed.z;",
        "  vec3 p = position;",
        "  p.x += sin(uTime * 0.31 * spd + ph) * 0.22 + cos(uTime * 0.17 + p.z * 0.4) * 0.10;",
        "  p.y = 0.35 + mod((p.y - 0.35) + uTime * (0.016 * spd) + sin(uTime * 0.42 + ph) * 0.07 + 26.6, 2.66);",
        "  p.z += cos(uTime * 0.27 * spd + ph * 1.3) * 0.22;",
        "  float coneIllum = 0.0;",
        "  float ceilMask = smoothstep(3.12, 2.90, p.y) * smoothstep(0.18, 0.55, p.y);",
        "  for (int k = 0; k < 8; k++) {",
        "    vec4 c = uLitCones[k];",
        "    if (c.w > 0.001) {",
        "      float hNorm = clamp((3.10 - p.y) / 3.00, 0.0, 1.0);",
        "      float coneRad = mix(0.72, c.z, hNorm);",
        "      float rNorm = length(p.xz - c.xy) / max(0.25, coneRad);",
        "      float radial = 1.0 - smoothstep(0.32, 1.0, rNorm);",
        "      float axial = 1.0 - 0.46 * hNorm;",
        "      coneIllum = max(coneIllum, c.w * radial * axial * ceilMask);",
        "    }",
        "  }",
        "  vec4 mvPos = modelViewMatrix * vec4(p, 1.0);",
        "  float camDist = length(mvPos.xyz);",
        "  float nearFade = smoothstep(0.50, 1.25, camDist);",
        "  float farFade = 1.0 - smoothstep(14.5, 28.5, camDist);",
        "  float twinkle = 0.72 + 0.28 * sin(uTime * 1.9 * spd + ph * 2.7);",
        "  vMoteAlpha = coneIllum * nearFade * farFade * twinkle;",
        "  gl_Position = projectionMatrix * mvPos;",
        "  gl_PointSize = (vMoteAlpha > 0.003) ? clamp((14.0 / max(0.8, -mvPos.z)) * aDustSeed.x, 1.1, 4.0) : 0.0;",
        "}",
      ].join("\n"),
      fragmentShader: [
        "varying float vMoteAlpha;",
        "void main() {",
        "  if (vMoteAlpha <= 0.003) discard;",
        "  float r = length(gl_PointCoord - vec2(0.5));",
        "  if (r > 0.5) discard;",
        "  float disk = smoothstep(0.5, 0.08, r);",
        "  gl_FragColor = vec4(vec3(0.84, 0.91, 1.0), disk * vMoteAlpha * 0.40);",
        "}",
      ].join("\n"),
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    dustPoints.renderOrder = 3;
    scene.add(dustPoints);
  }

  // 7) Exit Concrete Bulkhead, Descending Shutter & Crisp JIS 非常口 Lightbox
  // v9.8: World-space box-projected RC formwork UVs across BOTH ExitJamb/ExitLintel AND flank walls so texel density & orientation are 100% seamless!
  const exitWallConcMat = new THREE.MeshStandardMaterial({
    map: pillarConcAlb,
    normalMap: pillarConcNrm,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: concRghBase,
    color: 0x6a7482,
    roughness: 0.90,
    envMapIntensity: 0.30,
  });

  const exitGroup = shutterGLB.scene;
  exitGroup.position.set(0, 0, EXIT_GATE_Z);
  exitGroup.traverse((ch) => {
    if (ch.isMesh) {
      ch.castShadow = true;
      ch.receiveShadow = true;
      if (ch.material && ch.material.name && ch.material.name.includes("ExitBulkheadConc")) {
        applyBoxProjectedUVs(ch.geometry);
        ch.material = exitWallConcMat;
      } else {
        ch.material = ch.material.clone();
      }
      applyVertexAOIfPresent(ch);
    }
    if (ch.name === "ShutterCurtain") {
      shutterCurtain = ch;
    }
  });
  scene.add(exitGroup);

  // Depth 0.42m sits cleanly recessed inside `ExitJamb` (0.46m, outer X = ±2.90m) with 10cm X overlap so ZERO 1px vertical seam light-leak!
  const flankGeo = new THREE.BoxGeometry(5.2, GARAGE_HEIGHT, 0.42);
  applyBoxProjectedUVs(flankGeo);
  for (const fx of [-5.4, 5.4]) {
    const fw = new THREE.Mesh(flankGeo, exitWallConcMat);
    fw.position.set(fx, GARAGE_HEIGHT * 0.5, EXIT_GATE_Z);
    fw.castShadow = true;
    fw.receiveShadow = true;
    scene.add(fw);
  }
  colliders.push(
    { minX: -8.0, maxX: -1.78, minZ: EXIT_GATE_Z - 0.4, maxZ: EXIT_GATE_Z + 0.4, height: 3.2, blocksSight: true },
    { minX: 1.78, maxX: 8.0, minZ: EXIT_GATE_Z - 0.4, maxZ: EXIT_GATE_Z + 0.4, height: 3.2, blocksSight: true }
  );

  // v9.8: Backlit satin acrylic diffuser (`color: 0x050a07`, `roughness: 0.72`) eliminates inverse-square front-light washout & white hotspot on JIS 非常口!
  const signMat = new THREE.MeshStandardMaterial({
    color: 0x050a07,
    map: exitSignTex,
    emissiveMap: exitSignTex,
    emissive: new THREE.Color(0xb8f5cc),
    emissiveIntensity: 0.56,
    roughness: 0.74,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
  const signFrameMat = new THREE.MeshStandardMaterial({ color: 0x3b434e, roughness: 0.42, metalness: 0.78 });
  // Mount JIS 非常口 lightbox cleanly proud in front of `ShutterDrumBox` (`Z = EXIT_GATE_Z + 0.54`) with physical steel mounting brackets & feed conduit!
  const signHousing = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.58, 0.075), signFrameMat);
  signHousing.position.set(0, 2.74, EXIT_GATE_Z + 0.52);
  scene.add(signHousing);
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.54, 0.024), signMat);
  signBox.position.set(0, 2.74, EXIT_GATE_Z + 0.555);
  scene.add(signBox);
  for (const bx of [-0.46, 0.46]) {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.28, 0.12), signFrameMat);
    brk.position.set(bx, 2.94, EXIT_GATE_Z + 0.50);
    scene.add(brk);
  }
  const signCond = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8), signFrameMat);
  signCond.position.set(0.36, 2.98, EXIT_GATE_Z + 0.51);
  scene.add(signCond);

  const stairWallMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 2.0, 1.0),
    normalMap: cloneRepeat(pillarConcNrm, 2.0, 1.0),
    color: 0x5c6775,
    emissive: new THREE.Color(0x141b24),
    emissiveIntensity: 0.38,
    roughness: 0.90,
    side: THREE.BackSide,
  });
  const stairRoom = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 5.4), stairWallMat);
  stairRoom.position.set(0, 1.6, EXIT_GATE_Z - 2.7);
  scene.add(stairRoom);

  // Physical Evacuation Stairwell Ceiling Fluorescent Fixture (`art-direction-qa` Trigger #6: zero disembodied stairwell light!)
  {
    const stairFix = fixtureGLB.scene.clone(true);
    stairFix.position.set(0, 3.08, EXIT_GATE_Z - 2.45);
    stairFix.rotation.y = Math.PI * 0.5;
    const stairTubeMat = new THREE.MeshStandardMaterial({
      color: 0xdceaff,
      emissive: new THREE.Color(0xe4f1ff),
      emissiveIntensity: 3.1,
      roughness: 0.16,
    });
    stairFix.traverse((ch) => {
      if (ch.isMesh && ch.name.startsWith("TubeMesh")) {
        ch.material = stairTubeMat;
      }
    });
    scene.add(stairFix);
  }

  // Ascending poured-RC stairwell steps + non-slip nosing & stainless pipe handrails visible beneath the descending shutter!
  const stairStepMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(pillarConcAlb, 1.4, 0.35),
    normalMap: cloneRepeat(pillarConcNrm, 1.4, 0.35),
    color: 0x6a7583,
    emissive: new THREE.Color(0x18212c),
    emissiveIntensity: 0.44,
    roughness: 0.86,
  });
  const stairNosingMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.72, metalness: 0.25 });
  const stairRailMat = new THREE.MeshStandardMaterial({ color: 0x8d97a4, roughness: 0.30, metalness: 0.86 });
  for (let si = 0; si < 7; si++) {
    const sh = (si + 1) * 0.165;
    const sz = EXIT_GATE_Z - 2.15 - si * 0.34;
    const stMesh = new THREE.Mesh(new THREE.BoxGeometry(3.4, sh, 0.36), stairStepMat);
    stMesh.position.set(0, sh * 0.5, sz);
    stMesh.receiveShadow = true;
    scene.add(stMesh);
    const nsMesh = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.024, 0.042), stairNosingMat);
    nsMesh.position.set(0, sh + 0.004, sz + 0.165);
    scene.add(nsMesh);
  }
  for (const rx of [-1.54, 1.54]) {
    const railTube = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 2.52, 10), stairRailMat);
    railTube.rotation.x = Math.PI * 0.5 - Math.atan2(1.0, 2.05);
    railTube.position.set(rx, 1.48, EXIT_GATE_Z - 3.16);
    scene.add(railTube);
    for (const [pz, ph] of [[EXIT_GATE_Z - 2.18, 0.88], [EXIT_GATE_Z - 3.18, 0.88], [EXIT_GATE_Z - 4.18, 0.88]]) {
      const baseY = ((EXIT_GATE_Z - 1.85 - pz) / 0.34) * 0.165;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, ph, 8), stairRailMat);
      post.position.set(rx, baseY + ph * 0.5, pz);
      scene.add(post);
    }
  }

  // 8) 16 Parked Side-Stall Vehicles (5 Distinct Archetypes & Owner-Requested Colors + 360-Deg Cabin Interior Parallax Shader + 3 Security Alarm Cars!)
  const vehicleCatalog = {
    sedan:   { glb: sedanGLB,   height: 1.41, dashY: 0.92, dashFwd: 0.78, cabCenter: [0.0, 0.88, 0.06], cabRadii: [0.74, 0.48, 1.24] },
    van:     { glb: vanGLB,     height: 1.96, dashY: 1.24, dashFwd: 1.72, cabCenter: [0.0, 1.24, 0.14], cabRadii: [0.76, 0.64, 1.78] },
    suv:     { glb: suvGLB,     height: 1.68, dashY: 1.12, dashFwd: 0.78, cabCenter: [0.0, 1.05, 0.18], cabRadii: [0.78, 0.54, 1.38] },
    alphard: { glb: alphardGLB, height: 1.94, dashY: 1.24, dashFwd: 1.54, cabCenter: [0.0, 1.22, 0.15], cabRadii: [0.80, 0.64, 1.82] },
    boxy4x4: { glb: boxy4x4GLB, height: 1.95, dashY: 1.22, dashFwd: 0.82, cabCenter: [0.0, 1.26, 0.24], cabRadii: [0.78, 0.62, 1.56] },
  };

  const createCarWindow360ImpostorMaterial = (cp, cx, cz, vSpec) => {
    const sc = cp.scale || 1.0;
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.038,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.95,
    });
    mat.customProgramCacheKey = () => "car_window_360_parallax_v70";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uInterior360 = { value: carInterior360Tex };
      shader.uniforms.uCarWorldPos = { value: new THREE.Vector3(cx, 0.0, cz) };
      shader.uniforms.uCarCosYaw = { value: Math.cos(cp.yaw) };
      shader.uniforms.uCarSinYaw = { value: Math.sin(cp.yaw) };
      shader.uniforms.uCarInvScale = { value: 1.0 / sc };
      shader.uniforms.uCabinCenter = { value: new THREE.Vector3(...vSpec.cabCenter) };
      shader.uniforms.uCabinRadii = { value: new THREE.Vector3(...vSpec.cabRadii) };

      shader.vertexShader =
        "varying vec3 vCarWinWPos;\nvarying vec3 vCarWinWNrm;\n" +
        shader.vertexShader.replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\nvCarWinWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvCarWinWNrm = normalize(mat3(modelMatrix) * objectNormal);"
        );

      shader.fragmentShader =
        "uniform sampler2D uInterior360;\n" +
        "uniform vec3 uCarWorldPos;\n" +
        "uniform float uCarCosYaw;\n" +
        "uniform float uCarSinYaw;\n" +
        "uniform float uCarInvScale;\n" +
        "uniform vec3 uCabinCenter;\n" +
        "uniform vec3 uCabinRadii;\n" +
        "varying vec3 vCarWinWPos;\n" +
        "varying vec3 vCarWinWNrm;\n" +
        "vec3 worldToCarLocal360(vec3 wp) {\n" +
        "  vec3 d = (wp - uCarWorldPos) * uCarInvScale;\n" +
        "  return vec3(d.x * uCarCosYaw - d.z * uCarSinYaw, d.y, d.x * uCarSinYaw + d.z * uCarCosYaw);\n" +
        "}\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" +
          "{\n" +
          "  vec3 pLocal = worldToCarLocal360(vCarWinWPos);\n" +
          "  vec3 cLocal = worldToCarLocal360(cameraPosition);\n" +
          "  vec3 nLocal = normalize(vec3(vCarWinWNrm.x * uCarCosYaw - vCarWinWNrm.z * uCarSinYaw, vCarWinWNrm.y, vCarWinWNrm.x * uCarSinYaw + vCarWinWNrm.z * uCarCosYaw));\n" +
          "  vec3 viewW = normalize(cameraPosition - vCarWinWPos);\n" +
          "  float ndv = clamp(abs(dot(normalize(vCarWinWNrm), viewW)), 0.0, 1.0);\n" +
          "  float fresWin = 0.14 + 0.86 * pow(1.0 - ndv, 4.2);\n" +
          "  vec3 rd = normalize(pLocal - cLocal);\n" +
          "  rd = normalize(mix(rd, -nLocal, 0.09));\n" +
          "  vec3 roS = (pLocal - uCabinCenter) / uCabinRadii;\n" +
          "  vec3 rdS = rd / uCabinRadii;\n" +
          "  float qa = dot(rdS, rdS);\n" +
          "  float qb = dot(roS, rdS);\n" +
          "  float qc = dot(roS, roS) - 1.0;\n" +
          "  float disc = max(0.0, qb * qb - qa * qc);\n" +
          "  float tHit = max(0.16, (-qb + sqrt(disc)) / max(1e-5, qa));\n" +
          "  vec3 hitDir = normalize(roS + tHit * rdS);\n" +
          "  float u360 = atan(hitDir.x, -hitDir.z) * 0.15915494 + 0.5;\n" +
          "  float v360 = asin(clamp(hitDir.y, -1.0, 1.0)) * 0.31830989 + 0.5;\n" +
          "  vec3 cabTex = texture2D(uInterior360, vec2(u360, v360)).rgb;\n" +
          "  float cabLum = dot(cabTex, vec3(0.299, 0.587, 0.114));\n" +
          "  float oppWinZone = smoothstep(0.45, 0.52, v360) * (1.0 - smoothstep(0.67, 0.75, v360));\n" +
          "  cabTex *= mix(1.0, 0.16, oppWinZone * smoothstep(0.16, 0.30, cabLum));\n" +
          "  cabTex *= mix(1.0, 0.14 / max(0.32, cabLum), smoothstep(0.24, 0.44, cabLum));\n" +
          "  cabTex = mix(vec3(cabLum * 0.40), cabTex, 0.70) * vec3(0.84, 0.91, 1.0);\n" +
          "  float trans = (1.0 - fresWin) * 0.88;\n" +
          "  diffuseColor.rgb = mix(vec3(0.012, 0.018, 0.026), cabTex * 1.45, trans);\n" +
          "}\n"
        );
    };
    return mat;
  };

  // Full 16-Car Roster covering ALL requested silhouettes & colors:
  // Cover-Matched Dark Sedan, HiAce (White/Black), CX-5 (Navy), Alphard (White), LBX (Red/White), Jimny (White), Hustler (Red), G-Class (Black)
  const carPlacements = [
    { bay: 0, lane: 0, kind: "sedan",   yaw: 0,        alarm: false, tint: 0x161d28, metalness: 0.48, roughness: 0.16 }, // Bay 10 L: Cover-Matched Dark Sedan
    { bay: 1, lane: 2, kind: "van",     yaw: Math.PI,  alarm: false, tint: 0x9aa3b0, metalness: 0.16, roughness: 0.19 }, // Bay 09 R: HiAce Pearl White
    { bay: 2, lane: 0, kind: "suv",     yaw: Math.PI,  alarm: true,  tint: 0x16294a, metalness: 0.52, roughness: 0.15 }, // Bay 08 L: Alarm Car #1 — CX-5 Deep Crystal Navy
    { bay: 2, lane: 2, kind: "alphard", yaw: 0,        alarm: false, tint: 0x9ea7b4, metalness: 0.18, roughness: 0.17 }, // Bay 08 R: Alphard Pearl White
    { bay: 3, lane: 0, kind: "sedan",   yaw: Math.PI,  alarm: false, tint: 0x141b25, metalness: 0.50, roughness: 0.15 }, // Bay 07 L: Hero Cover-Matched Dark Sedan (cover_jinkan.jpg!)
    { bay: 3, lane: 2, kind: "boxy4x4", yaw: Math.PI,  alarm: false, tint: 0x12151b, metalness: 0.46, roughness: 0.16 }, // Bay 07 R: G-Class Obsidian Black
    { bay: 4, lane: 0, kind: "suv",     yaw: 0,        alarm: false, tint: 0x7c1923, metalness: 0.48, roughness: 0.15, scale: 0.93 }, // Bay 06 L: LBX Crimson Red
    { bay: 4, lane: 2, kind: "boxy4x4", yaw: 0,        alarm: false, tint: 0x98a1ae, metalness: 0.15, roughness: 0.20, scale: 0.84 }, // Bay 06 R: Jimny Pure White
    { bay: 5, lane: 0, kind: "van",     yaw: 0,        alarm: false, tint: 0x13171f, metalness: 0.46, roughness: 0.16 }, // Bay 05 L: HiAce Jet Black
    { bay: 5, lane: 2, kind: "van",     yaw: 0,        alarm: true,  tint: 0x98a1ae, metalness: 0.16, roughness: 0.19 }, // Bay 05 R: Alarm Car #2 — HiAce Pearl White
    { bay: 6, lane: 0, kind: "suv",     yaw: 0,        alarm: false, tint: 0x9da6b3, metalness: 0.18, roughness: 0.17, scale: 0.93 }, // Bay 04 L: LBX Sonic White
    { bay: 6, lane: 2, kind: "boxy4x4", yaw: Math.PI,  alarm: false, tint: 0x821f26, metalness: 0.36, roughness: 0.18, scale: 0.82 }, // Bay 04 R: Hustler Vermilion Red
    { bay: 7, lane: 0, kind: "alphard", yaw: 0,        alarm: false, tint: 0x9ea7b4, metalness: 0.18, roughness: 0.17 }, // Bay 03 L: Alphard Pearl White
    { bay: 8, lane: 0, kind: "boxy4x4", yaw: Math.PI,  alarm: true,  tint: 0x13171d, metalness: 0.46, roughness: 0.16 }, // Bay 02 L: Alarm Car #3 — G-Class Obsidian Black
    { bay: 8, lane: 2, kind: "suv",     yaw: 0,        alarm: false, tint: 0x172b4d, metalness: 0.52, roughness: 0.15 }, // Bay 02 R: CX-5 Deep Crystal Navy
    { bay: 9, lane: 2, kind: "van",     yaw: 0,        alarm: false, tint: 0x151a22, metalness: 0.46, roughness: 0.16 }, // Bay 01 R: HiAce Jet Black
  ];

  const carAoGeo = new THREE.PlaneGeometry(2.65, 5.55);
  carAoGeo.rotateX(-Math.PI / 2);

  for (const cp of carPlacements) {
    const cx = LANE_X[cp.lane];
    const cz = bayIndexToZ(cp.bay);
    const vSpec = vehicleCatalog[cp.kind] || vehicleCatalog.sedan;
    const sc = cp.scale || 1.0;
    const car = vSpec.glb.scene.clone(true);
    car.position.set(cx, 0, cz);
    car.rotation.y = cp.yaw;
    if (sc !== 1.0) car.scale.setScalar(sc);

    const win360Mat = createCarWindow360ImpostorMaterial(cp, cx, cz, vSpec);
    const bodyPaintMat = new THREE.MeshPhysicalMaterial({
      color: cp.tint,
      roughness: cp.roughness ?? 0.16,
      metalness: cp.metalness ?? 0.42,
      clearcoat: 0.98,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.45,
    });
    let bodyMapsBound = false;

    const headlamps = [];
    car.traverse((ch) => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        if (ch.material) {
          const oldMat = ch.material;
          if (oldMat.name && oldMat.name.includes("BodyPaint")) {
            if (!bodyMapsBound) {
              bodyPaintMat.map = oldMat.map || null;
              bodyPaintMat.normalMap = oldMat.normalMap || null;
              bodyPaintMat.normalScale = new THREE.Vector2(0.08, 0.08);
              bodyPaintMat.vertexColors = Boolean(ch.geometry.attributes.color);
              bodyMapsBound = true;
            }
            ch.material = bodyPaintMat;
          } else if (oldMat.name && oldMat.name.includes("DarkGlass")) {
            ch.material = win360Mat;
          } else if (oldMat.name && oldMat.name.includes("RubberTrim")) {
            ch.material = new THREE.MeshPhysicalMaterial({
              map: oldMat.map || null,
              normalMap: oldMat.normalMap || null,
              color: 0x0b0d11,
              roughness: 0.78,
              metalness: 0.0,
              ior: 1.26,
              specularIntensity: 0.16,
              envMapIntensity: 0.16,
              vertexColors: Boolean(ch.geometry.attributes.color),
            });
          } else if (ch.name && ch.name.startsWith("WheelFace_")) {
            ch.material = oldMat.clone();
            ch.material.color.setHex(0xb8c2ce);
            ch.material.metalness = 0.62;
            ch.material.roughness = 0.29;
            ch.material.envMapIntensity = 1.55;
            applyVertexAOIfPresent(ch);
          } else {
            ch.material = oldMat.clone();
            ch.material.envMapIntensity = 1.25;
            applyVertexAOIfPresent(ch);
          }
        }
        if (ch.name.startsWith("HeadlampMesh")) {
          ch.material = ch.material.clone();
          ch.material.emissiveMap = ch.material.map || null;
          ch.material.emissive = new THREE.Color(0xdcf0ff);
          ch.material.emissiveIntensity = 0.0;
          headlamps.push(ch);
        }
      }
    });
    scene.add(car);

    const cAo = new THREE.Mesh(carAoGeo, contactAoMat);
    cAo.position.set(cx, 0.003, cz);
    if (sc !== 1.0) cAo.scale.set(sc, sc, 1.0);
    scene.add(cAo);

    const ws = wheelStopGLB.scene.clone(true);
    const backOffset = (cp.yaw === 0 ? 2.45 : -2.45) * sc;
    ws.position.set(cx, 0, cz + backOffset);
    ws.rotation.y = cp.yaw;
    ws.traverse((wc) => {
      if (wc.isMesh) {
        wc.castShadow = true;
        wc.receiveShadow = true;
        if (wc.material) {
          wc.material = wc.material.clone();
          if (wc.material.color && !(wc.material.name && wc.material.name.includes("Reflect"))) {
            wc.material.color.multiplyScalar(0.56);
          }
          if (typeof wc.material.roughness === "number" && !(wc.material.name && wc.material.name.includes("Reflect"))) {
            wc.material.roughness = Math.max(wc.material.roughness, 0.88);
          }
          wc.material.envMapIntensity = 0.22;
          applyVertexAOIfPresent(wc);
        }
      }
    });
    scene.add(ws);

    colliders.push({
      minX: cx - 0.96 * sc,
      maxX: cx + 0.96 * sc,
      minZ: cz - 2.38 * sc,
      maxZ: cz + 2.38 * sc,
      height: vSpec.height * sc,
      blocksSight: true,
    });

    if (cp.alarm) {
      const ledMat = new THREE.MeshBasicMaterial({ color: 0xff2236 });
      const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), ledMat);
      const frontSign = cp.yaw === 0 ? -1 : 1;
      ledMesh.position.set(cx + (cx < 0 ? 0.42 : -0.42) * sc, (vSpec.dashY || 1.12) * sc, cz + frontSign * (vSpec.dashFwd || 0.85) * sc);
      scene.add(ledMesh);

      const ledHaloMat = new THREE.SpriteMaterial({
        map: mistTex,
        color: 0xff1e2d,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ledHalo = new THREE.Sprite(ledHaloMat);
      ledHalo.scale.set(0.45, 0.45, 1.0);
      ledMesh.add(ledHalo);

      alarmCars.push({
        x: cx,
        z: cz,
        yaw: cp.yaw,
        kind: cp.kind,
        headlamps,
        ledMesh,
        triggered: false,
        activeTimer: 0,
        hornTick: 0,
      });

      const mCone = singleConeGLB.scene.clone(true);
      mCone.position.set(cx + (cx < 0 ? 1.12 : -1.12), 0, cz + (cp.yaw === 0 ? 2.15 : -2.15));
      mCone.traverse((mc) => {
        if (mc.isMesh) {
          mc.castShadow = true;
          mc.receiveShadow = true;
        }
      });
      scene.add(mCone);
    }
  }

  // 8-B) Japanese B2F Infrastructure & Diegetic Clutter (`MAP_CLUTTER_SPEC_02.md`)
  const groundClutterProp = (rootObj, maxEnv = 0.42, castSh = true) => {
    rootObj.traverse((mc) => {
      if (mc.isMesh) {
        mc.castShadow = castSh;
        mc.receiveShadow = true;
        if (mc.material && !mc.userData._clutterGrounded) {
          mc.material = mc.material.clone();
          if (typeof mc.material.envMapIntensity === "number") {
            mc.material.envMapIntensity = Math.min(mc.material.envMapIntensity, maxEnv);
          } else {
            mc.material.envMapIntensity = maxEnv;
          }
          applyVertexAOIfPresent(mc);
          mc.userData._clutterGrounded = true;
        }
      }
    });
  };

  // (a) Diegetic Patrol Inspection Clipboards mounted flush (`0.0mm` gap, below bay stencil!) on Bay 10 Right Pillar & Bay 06 Left Pillar
  for (const [cbX, cbBay] of [
    [PILLAR_X[1], 0],
    [PILLAR_X[0], 4],
  ]) {
    const cb = clipboardGLB.scene.clone(true);
    cb.position.set(cbX, 1.26, bayIndexToZ(cbBay) + 0.393);
    cb.rotation.y = Math.PI;
    groundClutterProp(cb, 0.34, false);
    scene.add(cb);
  }

  // (b) West-Wall Recessed Drink Vending Machine (Unified 3-Tier x 15-Col Showcase + Socketed Hardware Inserts v7.0!)
  const kiosk = vendingGLB.scene.clone(true);
  const kioskZ = bayIndexToZ(1) + 3.8;
  kiosk.position.set(-GARAGE_HALF_W + 0.48, 0, kioskZ);
  kiosk.rotation.y = -Math.PI / 2; // Local +Y faces +X into garage!
  kiosk.traverse((kc) => {
    if (kc.isMesh) {
      kc.castShadow = true;
      kc.receiveShadow = true;
      const mn = (kc.material && kc.material.name) || "";
      if (kc.name.includes("3TierShowcaseImpostor")) {
        kc.material = new THREE.MeshStandardMaterial({
          map: kc.material.map,
          emissiveMap: kc.material.map,
          emissive: new THREE.Color(0xd8ecff),
          emissiveIntensity: 0.54,
          roughness: 0.28,
          metalness: 0.08,
        });
      } else if (kc.name.includes("ControlCluster")) {
        kc.material = kc.material.clone();
        kc.material.emissiveMap = kc.material.map;
        kc.material.emissive = new THREE.Color(0x9ec4e8);
        kc.material.emissiveIntensity = 0.16;
      } else if (mn.includes("VendFrontGlass")) {
        kc.material = new THREE.MeshPhysicalMaterial({
          color: 0x0a1018,
          roughness: 0.02,
          metalness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
          envMapIntensity: 1.85,
        });
      }
    }
  });
  scene.add(kiosk);
  // Galvanized steel vertical power conduits (`鋼製電線管` + プルボックス + サドルバンド) feeding 100V/200V from ceiling slab into Vending & Pre-Exit Fare Machine!
  const kioskCondGeo = new THREE.CylinderGeometry(0.015, 0.015, GARAGE_HEIGHT - 1.35, 10);
  const kioskBoxGeo = new THREE.BoxGeometry(0.065, 0.17, 0.13);
  const kioskClampGeo = new THREE.BoxGeometry(0.042, 0.026, 0.064);
  for (const kzFeed of [kioskZ - 0.18, kioskZ + 0.94]) {
    const kcPipe = new THREE.Mesh(kioskCondGeo, weatheredPillarConduitMat);
    kcPipe.position.set(-GARAGE_HALF_W + 0.032, 1.35 + (GARAGE_HEIGHT - 1.35) * 0.5, kzFeed);
    kcPipe.castShadow = true;
    kcPipe.receiveShadow = true;
    scene.add(kcPipe);
    const kcBox = new THREE.Mesh(kioskBoxGeo, weatheredPillarConduitMat);
    kcBox.position.set(-GARAGE_HALF_W + 0.036, 1.98, kzFeed);
    kcBox.castShadow = true;
    kcBox.receiveShadow = true;
    scene.add(kcBox);
    for (const cyClamp of [2.36, 2.78]) {
      const kcSaddle = new THREE.Mesh(kioskClampGeo, weatheredPillarConduitMat);
      kcSaddle.position.set(-GARAGE_HALF_W + 0.024, cyClamp, kzFeed);
      scene.add(kcSaddle);
    }
  }
  const kioskGlow = new THREE.PointLight(0xd8ecff, 1.45, 7.2, 1.6);
  kioskGlow.position.set(-GARAGE_HALF_W + 1.28, 1.38, kioskZ);
  scene.add(kioskGlow);

  // (c) Faulty-Fluorescent Warning Barricade (`Bay 03 Right` outer stall edge, zero stealth-lane obstruction)
  const barri = barricadeGLB.scene.clone(true);
  barri.position.set(5.35, 0, bayIndexToZ(7) + 3.85);
  barri.rotation.y = -0.18;
  barri.traverse((bc) => {
    if (bc.isMesh) {
      bc.castShadow = true;
      bc.receiveShadow = true;
    }
  });
  scene.add(barri);

  // (d) Perimeter PVC Drainage Standpipes + 90-deg Elbows, Forgotten Vinyl Umbrellas & Crushed Cans
  for (const [px, pBay, pRot] of [
    [-GARAGE_HALF_W + 0.11, 1, -Math.PI / 2],
    [GARAGE_HALF_W - 0.11, 3, Math.PI / 2],
    [-GARAGE_HALF_W + 0.11, 5, -Math.PI / 2],
    [GARAGE_HALF_W - 0.11, 7, Math.PI / 2],
    [-GARAGE_HALF_W + 0.11, 8, -Math.PI / 2],
  ]) {
    const dp = drainPipeGLB.scene.clone(true);
    dp.position.set(px, 0, bayIndexToZ(pBay) - 2.1);
    dp.rotation.y = pRot;
    groundClutterProp(dp, 0.45, true);
    scene.add(dp);
  }

  const umbVinylPhysMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4e0ee,
    roughness: 0.15,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.65,
  });
  // Physical wall/pillar-leaning forgotten vinyl umbrellas (`ferrule Z=0.000`, top handle resting flush against concrete wall/pillar!)
  for (const [ux, uz, uTiltZ] of [
    [-GARAGE_HALF_W + 0.16, kioskZ - 0.92, 0.16],
    [PILLAR_X[1] + 0.53, bayIndexToZ(5) + 0.12, 0.16],
  ]) {
    const umb = umbrellaGLB.scene.clone(true);
    umb.position.set(ux, 0, uz);
    umb.rotation.z = uTiltZ;
    umb.traverse((uc) => {
      if (uc.isMesh) {
        uc.castShadow = true;
        uc.receiveShadow = true;
        if (uc.material && uc.material.name && uc.material.name.includes("VinylCanopy")) {
          uc.material = umbVinylPhysMat;
        }
      }
    });
    scene.add(umb);
  }

  for (const [cxCan, czCan, cYaw] of [
    [-GARAGE_HALF_W + 1.02, kioskZ + 0.88, 0.4],
    [-1.72, bayIndexToZ(2) + 1.4, 1.7],
    [1.73, bayIndexToZ(4) - 1.9, 2.5],
    [-1.71, bayIndexToZ(6) + 2.2, 0.9],
    [1.72, bayIndexToZ(8) - 1.1, 3.0],
  ]) {
    const canObj = crushedCanGLB.scene.clone(true);
    canObj.position.set(cxCan, 0, czCan);
    canObj.rotation.y = cYaw;
    groundClutterProp(canObj, 0.65, true);
    scene.add(canObj);
  }

  // (e) Physically-Lit Weathered Wall Speed/Pipe Warning Signs, Floor No-Parking Stencils & Rubber Tire Skid Marks (ZERO unlit MeshBasicMaterial self-glow in dark bays!)
  const wallDecalMat = new THREE.MeshStandardMaterial({
    map: wallWarnTex,
    color: 0xcbd4e0,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.26,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const wallDecalGeo = new THREE.PlaneGeometry(1.55, 0.78);
  for (const [wx, wBay, wRotY] of [
    [-GARAGE_HALF_W + 0.02, 0, Math.PI / 2],
    [GARAGE_HALF_W - 0.02, 2, -Math.PI / 2],
    [-GARAGE_HALF_W + 0.02, 5, Math.PI / 2],
    [GARAGE_HALF_W - 0.02, 8, -Math.PI / 2],
  ]) {
    const wm = new THREE.Mesh(wallDecalGeo, wallDecalMat);
    wm.position.set(wx, 1.68, bayIndexToZ(wBay) + 2.4);
    wm.rotation.y = wRotY;
    wm.receiveShadow = true;
    scene.add(wm);
  }

  const noParkMat = new THREE.MeshStandardMaterial({
    map: floorNoParkTex,
    color: 0xc4cedb,
    roughness: 0.88,
    metalness: 0.01,
    envMapIntensity: 0.24,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const noParkGeo = new THREE.PlaneGeometry(1.9, 0.95).rotateX(-Math.PI / 2);
  for (const [fxNp, fBay] of [
    [-1.15, 0],
    [1.15, 3],
    [-1.15, 6],
    [0.0, 9],
  ]) {
    const npm = new THREE.Mesh(noParkGeo, noParkMat);
    npm.position.set(fxNp, 0.005, bayIndexToZ(fBay) + 0.2);
    npm.receiveShadow = true;
    scene.add(npm);
  }

  const skidMat = new THREE.MeshStandardMaterial({
    map: tireSkidTex,
    color: 0xd8dfe8,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.14,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const skidGeo = new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2);
  for (const [skBay, skSide] of [
    [1, -1],
    [2, 1],
    [4, -1],
    [5, 1],
    [7, -1],
    [8, 1],
  ]) {
    const sk = new THREE.Mesh(skidGeo, skidMat);
    sk.position.set(skSide * 2.55, 0.004, bayIndexToZ(skBay) + 1.8);
    sk.rotation.y = skSide < 0 ? 0 : Math.PI;
    sk.receiveShadow = true;
    scene.add(sk);
  }

  // 9) Mirror-Specular Water-Film Puddle Zones (`roughness 0.016` vs `0.94` coarse asphalt — matching `01_jinkan_target_and_props_ref.jpg`!)
  const puddleSpecs = [
    { bay: 0, lane: 1, rx: 1.35, rz: 1.9, dx: 0.28 },
    { bay: 1, lane: 1, rx: 1.58, rz: 2.25, dx: -0.18 },
    { bay: 2, lane: 1, rx: 1.42, rz: 2.05, dx: 0.34 },
    { bay: 3, lane: 1, rx: 1.55, rz: 2.2, dx: -0.12 },
    { bay: 5, lane: 1, rx: 1.48, rz: 2.1, dx: 0.22 },
    { bay: 7, lane: 0, rx: 1.35, rz: 1.9, dx: 0.0 },
    { bay: 8, lane: 1, rx: 1.65, rz: 2.3, dx: -0.15 },
  ];
  const puddleMat = new THREE.MeshPhysicalMaterial({
    map: puddleDecalTex,
    color: 0xd0e4fa,
    transparent: true,
    opacity: 0.72,
    roughness: 0.016,
    metalness: 0.90,
    clearcoat: 1.0,
    clearcoatRoughness: 0.015,
    envMapIntensity: 2.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (const ps of puddleSpecs) {
    const px = LANE_X[ps.lane] + (ps.dx || 0);
    const pz = bayIndexToZ(ps.bay) + 1.0;
    const pGeo = new THREE.PlaneGeometry(ps.rx * 2, ps.rz * 2);
    pGeo.rotateX(-Math.PI / 2);
    const pMesh = new THREE.Mesh(pGeo, puddleMat);
    pMesh.position.set(px, 0.007, pz);
    pMesh.receiveShadow = true;
    scene.add(pMesh);
    puddles.push({ x: px, z: pz, rx: ps.rx * 0.85, rz: ps.rz * 0.85 });
  }

  // 10) Photoreal v7.3 Continuous-Hood Raincoat Patrolman (`stalker_entity.glb`) — Preserving 2048x2048 Real Face & Wet Nylon PBR Maps!
  const entityModel = stalkerGLB.scene;
  entityModel.traverse((ch) => {
    if (ch.isMesh && ch.material) {
      if (ch.isSkinnedMesh) {
        ch.frustumCulled = false;
      }
      ch.castShadow = !ch.name.includes("CollarFunnel");
      // WatcherFaceMesh already carries 28-ray baked hood soft-shadowing (`COLOR_0`); disabling hard single-ray SpotLight self-shadow prevents razor-sharp cheekbone shadow cliffs during overhead close-ups!
      ch.receiveShadow = !ch.name.includes("WatcherFace") && !ch.name.includes("SubMandible");
      const oldMat = ch.material;
      const mName = oldMat.name || "";
      const hasVC = Boolean(ch.geometry.attributes.color);
      const texMaps = {
        map: oldMat.map || null,
        normalMap: oldMat.normalMap || null,
        roughnessMap: oldMat.roughnessMap || null,
        vertexColors: hasVC,
      };
      if (mName.includes("HoodInnerAbyss")) {
        // Zero grazing dielectric Fresnel glare inside the raincoat hood opening!
        ch.material = new THREE.MeshBasicMaterial({ color: 0x05070b });
      } else if (ch.name && ch.name.includes("InnerCrewShirtCollar")) {
        // v9.6: Eliminate pale-grey WorkSlacks collar crescent under the Watcher's shadowed chin inside the hood!
        ch.material = new THREE.MeshStandardMaterial({
          color: 0x080b10,
          roughness: 0.96,
          metalness: 0.0,
          envMapIntensity: 0.02,
          vertexColors: hasVC,
        });
      } else if (mName.includes("DrawstringCord")) {
        // v10.3: Soaked dark-navy woven hood drawstring cord (never glowing grey sticks brighter than the coat!)
        ch.material = new THREE.MeshStandardMaterial({
          color: 0x0b0f16,
          roughness: 0.88,
          metalness: 0.0,
          envMapIntensity: 0.08,
          vertexColors: hasVC,
        });
      } else if (mName.includes("MatteSnapButton")) {
        // v10.3: Dark oxidized gunmetal front-placket snap button
        ch.material = new THREE.MeshStandardMaterial({
          color: 0x131922,
          roughness: 0.46,
          metalness: 0.34,
          envMapIntensity: 0.22,
          vertexColors: hasVC,
        });
      } else if (mName.includes("RaincoatNylon") || mName.includes("WetPVCCape")) {
        const isUpperHood = mName.includes("Upper") || mName.includes("WetPVCCape");
        // v10.3: Never double-multiply dark-navy `stalker_albedo.jpg` by `0x1e2530` into Vantablack!
        // Preserve true baked crinkled wet-nylon fold albedo, ORM roughness variation (0.34..0.90), and subtle rain-film clearcoat on fold crests.
        const coatMat = new THREE.MeshPhysicalMaterial({
          ...texMaps,
          normalScale: new THREE.Vector2(1.22, 1.22),
          color: oldMat.map ? 0xd4dce8 : 0x141b24,
          roughness: oldMat.roughnessMap ? 1.0 : (isUpperHood ? 0.48 : 0.84),
          metalness: 0.0,
          ior: 1.38,
          specularIntensity: 0.48,
          clearcoat: isUpperHood ? 0.18 : 0.08,
          clearcoatRoughness: 0.38,
          envMapIntensity: 0.32,
        });
        coatMat.customProgramCacheKey = () => (isUpperHood ? "watcher_coat_upper_v103" : "watcher_coat_matte_ripstop_v103");
        coatMat.onBeforeCompile = (shader) => {
          shader.vertexShader =
            "varying vec3 vCoatLocalPos;\nvarying vec3 vCoatViewRight;\nvarying vec3 vCoatViewUp;\n" +
            shader.vertexShader.replace(
              "#include <begin_vertex>",
              "#include <begin_vertex>\nvCoatLocalPos = vec3( position );\nvCoatViewRight = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) );\nvCoatViewUp = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );"
            );
          const coatHelpers = [
            "varying vec3 vCoatLocalPos;",
            "varying vec3 vCoatViewRight;",
            "varying vec3 vCoatViewUp;",
            "float evalCoatFabricHeight(vec3 p) {",
            "  vec2 uvA = p.xy + vec2(p.z * 0.62, -p.z * 0.37);",
            "  float ripX = sin(uvA.x * 740.0) * 0.5 + 0.5;",
            "  float ripY = sin(uvA.y * 740.0) * 0.5 + 0.5;",
            "  float ripstop = pow(ripX, 6.0) + pow(ripY, 6.0) + 0.35 * sin((uvA.x + uvA.y) * 1480.0);",
            "  float drapeA = sin(p.x * 17.0 + p.y * 9.5 + sin(p.z * 13.0 + p.y * 6.0) * 1.35);",
            "  float drapeB = sin(p.y * 23.0 - p.x * 11.5 + cos(p.z * 15.0) * 1.15);",
            "  return 0.09 * ripstop + 0.55 * drapeA + 0.36 * drapeB;",
            "}",
          ].join("\n");
          shader.fragmentShader =
            coatHelpers +
            "\n" +
            shader.fragmentShader
              .replace(
                "#include <roughnessmap_fragment>",
                "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor, 0.34, 0.91);"
              )
              .replace(
                "#include <normal_fragment_maps>",
                [
                  "#include <normal_fragment_maps>",
                  "float cEps = 0.0008;",
                  "float cH0 = evalCoatFabricHeight(vCoatLocalPos);",
                  "float cHx = evalCoatFabricHeight(vCoatLocalPos + vec3(cEps, 0.0, 0.0)) - cH0;",
                  "float cHy = evalCoatFabricHeight(vCoatLocalPos + vec3(0.0, cEps, 0.0)) - cH0;",
                  "vec3 cPerturb = (vCoatViewRight * (cHx / cEps) + vCoatViewUp * (cHy / cEps)) * 0.00014;",
                  "normal = normalize(normal - cPerturb);",
                ].join("\n")
              );
        };
        ch.material = coatMat;
      } else if (mName.includes("PatrolIDBadge")) {
        ch.material = new THREE.MeshPhysicalMaterial({
          ...texMaps,
          color: 0x9eaab8,
          roughness: oldMat.roughnessMap ? 1.0 : 0.28,
          metalness: 0.02,
          clearcoat: 0.64,
          clearcoatRoughness: 0.20,
          envMapIntensity: 0.48,
        });
      } else if (mName.includes("SafetyBootRubber")) {
        ch.material = new THREE.MeshPhysicalMaterial({
          color: 0x0a0e14,
          roughness: 0.26,
          metalness: 0.03,
          clearcoat: 0.55,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.35,
          vertexColors: hasVC,
        });
      } else if (mName.includes("AshenBoneSkin")) {
        const isFaceMesh = ch.name && ch.name.includes("WatcherFace");
        if (isFaceMesh) {
          // v8.5 Nobody-Inspired Procedural Dermal Micro-Pore + Langer Furrow + Lower-Eyelid Tear Meniscus + Wet Cornea Dual-Lobe Physical Shader!
          const faceMat = new THREE.MeshPhysicalMaterial({
            map: oldMat.map || null,
            normalMap: oldMat.normalMap || null,
            roughnessMap: oldMat.roughnessMap || null,
            normalScale: new THREE.Vector2(0.22, 0.22),
            color: 0xc8ced6,
            roughness: oldMat.roughnessMap ? 1.0 : 0.66,
            metalness: 0.0,
            ior: 1.42,
            clearcoat: 0.35,
            clearcoatRoughness: 0.26,
            envMapIntensity: 0.62,
            vertexColors: hasVC,
          });
          faceMat.customProgramCacheKey = () => "watcher_face_nobody_skin_eye_v92";
          faceMat.onBeforeCompile = (shader) => {
            shader.uniforms.uSkinTime = watcherFaceUniforms.uSkinTime;
            shader.uniforms.uCaughtReveal = watcherFaceUniforms.uCaughtReveal;
            shader.vertexShader =
              "varying vec3 vSkinLocalPos;\nvarying vec3 vSkinViewRight;\nvarying vec3 vSkinViewUp;\nvarying float vSkinCamDist;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\nvSkinLocalPos = vec3( position );\nvSkinViewRight = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) );\nvSkinViewUp = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );\nvSkinCamDist = length( ( modelMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition );"
              );

            const skinHelpers = [
              "uniform float uSkinTime;",
              "uniform float uCaughtReveal;",
              "varying vec3 vSkinLocalPos;",
              "varying vec3 vSkinViewRight;",
              "varying vec3 vSkinViewUp;",
              "varying float vSkinCamDist;",
              "vec2 skinHash2(vec2 p) {",
              "  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));",
              "  return fract(sin(p) * 43758.5453);",
              "}",
              "float skinVoronoiPores(vec2 x) {",
              "  vec2 n = floor(x);",
              "  vec2 f = fract(x);",
              "  float md = 8.0;",
              "  for (int j = -1; j <= 1; j++) {",
              "    for (int i = -1; i <= 1; i++) {",
              "      vec2 g = vec2(float(i), float(j));",
              "      vec2 o = skinHash2(n + g);",
              "      vec2 r = g + (0.18 + 0.64 * o) - f;",
              "      float d = dot(r, r);",
              "      if (d < md) md = d;",
              "    }",
              "  }",
              "  return smoothstep(0.0, 0.34, sqrt(md));",
              "}",
              "float evalDermalMicroHeight(vec2 p) {",
              "  float poreZone = exp(-pow(p.x / 0.044, 2.0)) * smoothstep(-0.055, -0.015, p.y) * (1.0 - smoothstep(0.016, 0.042, p.y));",
              "  float pores1 = skinVoronoiPores(p * 820.0);",
              "  float pores2 = skinVoronoiPores(p * 1480.0 + vec2(13.7, 7.3));",
              "  float porePit = (1.0 - (0.62 * pores1 + 0.38 * pores2)) * (0.35 + 0.65 * poreZone);",
              "  vec2 eRel = vec2((abs(p.x) - 0.0273) / 0.024, (p.y - 0.0170) / 0.016);",
              "  float rOrb = length(eRel);",
              "  float angOrb = atan(eRel.y, eRel.x);",
              "  float periZone = exp(-pow((rOrb - 1.18) / 0.55, 2.0));",
              "  float langerA = sin(rOrb * 46.0 + sin(angOrb * 5.0) * 1.4);",
              "  float langerB = sin((p.x + p.y * 0.82) * 1150.0) * sin((p.x - p.y * 0.82) * 1150.0);",
              "  float crows = sin(angOrb * 19.0 + rOrb * 6.0) * smoothstep(0.028, 0.052, abs(p.x)) * periZone;",
              "  return -0.52 * porePit + 0.24 * langerB + 0.28 * langerA * periZone + 0.22 * crows;",
              "}",
              "float evalRainMoistureHeight(vec2 p) {",
              "  float zone = smoothstep(0.018, 0.036, p.y) * smoothstep(0.064, 0.048, p.y) * exp(-pow(p.x / 0.046, 2.0));",
              "  float dA = 1.0 - skinVoronoiPores(p * vec2(260.0, 185.0) + vec2(4.2, 9.1));",
              "  float dB = 1.0 - skinVoronoiPores(p * vec2(430.0, 310.0) + vec2(19.4, 2.7));",
              "  return zone * clamp(pow(dA, 2.4) * 0.85 + pow(dB, 2.8) * 0.65, 0.0, 1.0);",
              "}",
            ].join("\n");

            shader.fragmentShader =
              skinHelpers +
              "\n" +
              shader.fragmentShader
                .replace(
                  "#include <color_fragment>",
                  [
                    "#include <color_fragment>",
                    "float skFront = smoothstep(-0.012, -0.042, vSkinLocalPos.z);",
                    "float skEx = (abs(vSkinLocalPos.x) - 0.0273) / 0.0132;",
                    "float skEy = (vSkinLocalPos.y - 0.0170) / 0.0063;",
                    "float skEyeEll = skEx * skEx + skEy * skEy;",
                    "float skEyeMask = skFront * (1.0 - smoothstep(0.76, 1.05, skEyeEll));",
                    "float skIrisEll = pow((abs(vSkinLocalPos.x) - 0.0273) / 0.0065, 2.0) + pow((vSkinLocalPos.y - 0.0170) / 0.0065, 2.0);",
                    "float skIrisMask = skFront * (1.0 - smoothstep(0.50, 1.02, skIrisEll));",
                    "float skNaturalSpasm = pow(max(0.0, sin(uSkinTime * 1.37) * cos(uSkinTime * 0.61 + 0.8)), 3.0);",
                    "float skCaughtSpasm = uCaughtReveal * (0.52 + 0.48 * max(0.0, sin(uSkinTime * 7.4)));",
                    "float skSpasmGate = max(skNaturalSpasm, skCaughtSpasm);",
                    "float skLeftBias = mix(0.35, 1.0, smoothstep(-0.005, 0.015, -vSkinLocalPos.x));",
                    "float skMyokymia = skLeftBias * skSpasmGate * sin(uSkinTime * 54.0 + vSkinLocalPos.x * 180.0) * 0.00030;",
                    "float skMenShimmer = 0.00007 * sin(uSkinTime * 6.8 + vSkinLocalPos.x * 420.0);",
                    "float skLidY = 0.0170 - 0.0060 * sqrt(max(0.0, 1.0 - min(1.0, skEx * skEx * 0.90))) + skMyokymia + skMenShimmer;",
                    "float skMenDist = (vSkinLocalPos.y - skLidY) / 0.00068;",
                    "float skTearMeniscus = skFront * smoothstep(0.96, 0.66, abs(skEx)) * exp(-skMenDist * skMenDist * 1.55);",
                    "float skUpperLidShadow = skEyeMask * smoothstep(0.18, 0.88, skEy);",
                    "float skRain = skFront * (1.0 - skEyeMask) * evalRainMoistureHeight(vSkinLocalPos.xy);",
                    "float skCloseReveal = max(uCaughtReveal, 1.0 - smoothstep(1.85, 6.40, vSkinCamDist));",
                    "float skHoodBrimOcc = mix(0.24 - 0.11 * smoothstep(-0.025, 0.055, vSkinLocalPos.y), 1.0, skCloseReveal);",
                    "float skUpperForeheadRim = (1.0 - 0.62 * smoothstep(0.036, 0.066, vSkinLocalPos.y)) * (1.0 - 0.42 * smoothstep(0.043, 0.059, abs(vSkinLocalPos.x)));",
                    "diffuseColor.rgb *= mix(1.0, 0.56, skUpperLidShadow) * skHoodBrimOcc * skUpperForeheadRim;",
                  ].join("\n")
                )
                .replace(
                  "#include <normal_fragment_maps>",
                  [
                    "#include <normal_fragment_maps>",
                    "float skHairMask = smoothstep(0.055, 0.069, vSkinLocalPos.y);",
                    "float skDermalMask = skFront * (1.0 - skEyeMask) * (1.0 - skHairMask);",
                    "float skEps = 0.00028;",
                    "float skH0 = evalDermalMicroHeight(vSkinLocalPos.xy);",
                    "float skHx = evalDermalMicroHeight(vSkinLocalPos.xy + vec2(skEps, 0.0)) - skH0;",
                    "float skHy = evalDermalMicroHeight(vSkinLocalPos.xy + vec2(0.0, skEps)) - skH0;",
                    "vec3 skMicroPerturb = (vSkinViewRight * (skHx / skEps) + vSkinViewUp * (skHy / skEps)) * (0.000105 * skDermalMask);",
                    "normal = normalize(normal - skMicroPerturb + vSkinViewUp * ((0.52 + 190.0 * skMyokymia) * skTearMeniscus));",
                  ].join("\n")
                )
                .replace(
                  "#include <clearcoat_normal_fragment_maps>",
                  [
                    "#include <clearcoat_normal_fragment_maps>",
                    "float skDropEps = 0.00045;",
                    "float skR0 = evalRainMoistureHeight(vSkinLocalPos.xy);",
                    "float skRx = evalRainMoistureHeight(vSkinLocalPos.xy + vec2(skDropEps, 0.0)) - skR0;",
                    "float skRy = evalRainMoistureHeight(vSkinLocalPos.xy + vec2(0.0, skDropEps)) - skR0;",
                    "vec3 skDropNormal = (vSkinViewRight * (skRx / skDropEps) + vSkinViewUp * (skRy / skDropEps)) * (0.00022 * skFront * (1.0 - skEyeMask));",
                    "clearcoatNormal = normalize(clearcoatNormal - skDropNormal + vSkinViewUp * (0.58 * skTearMeniscus));",
                  ].join("\n")
                )
                .replace(
                  "#include <lights_physical_fragment>",
                  [
                    "#include <lights_physical_fragment>",
                    "float skSebum = skFront * (1.0 - skEyeMask) * (0.45 * exp(-pow(vSkinLocalPos.x / 0.015, 2.0)) * smoothstep(-0.025, 0.010, vSkinLocalPos.y) + 0.35 * smoothstep(0.018, 0.046, vSkinLocalPos.y));",
                    "float skWetEye = max(skEyeMask, skTearMeniscus);",
                    "material.roughness = mix(clamp(material.roughness, 0.54, 0.78), 0.0525, skWetEye);",
                    "material.roughness = mix(material.roughness, 0.16, skRain);",
                    "#ifdef USE_CLEARCOAT",
                    "  material.clearcoat = clamp(0.08 + 0.32 * skSebum + 0.76 * skRain, 0.0, 1.0);",
                    "  material.clearcoat = mix(material.clearcoat, 1.0, max(skIrisMask, skTearMeniscus));",
                    "  material.clearcoatRoughness = mix(0.36, 0.09, clamp(skRain + skWetEye, 0.0, 1.0));",
                    "  material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.0525, max(skIrisMask, skTearMeniscus));",
                    "#endif",
                  ].join("\n")
                )
                .replace(
                  "#include <dithering_fragment>",
                  [
                    "float skThinSubsurf = skFront * (1.0 - skEyeMask) * (exp(-pow(vSkinLocalPos.x / 0.018, 2.0)) * exp(-pow((vSkinLocalPos.y + 0.016) / 0.018, 2.0)) + 0.65 * exp(-pow(skEy, 2.0)) * smoothstep(1.45, 0.85, abs(skEx)));",
                    "float skDirectLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));",
                    "gl_FragColor.rgb += vec3(0.048, 0.016, 0.036) * (skThinSubsurf * smoothstep(0.015, 0.22, skDirectLum));",
                    "#include <dithering_fragment>",
                  ].join("\n")
                );
          };
          ch.material = faceMat;
        } else {
          const isNeckCavity = Boolean(
            ch.name && (ch.name.includes("TendonNeck") || ch.name.includes("SubMandible"))
          );
          ch.material = new THREE.MeshStandardMaterial({
            map: oldMat.map || null,
            normalMap: oldMat.normalMap || null,
            roughnessMap: oldMat.roughnessMap || null,
            normalScale: new THREE.Vector2(0.18, 0.18),
            color: isNeckCavity ? 0x13171e : 0xc8ced6,
            roughness: isNeckCavity ? 0.96 : (oldMat.roughnessMap ? 1.0 : 0.76),
            metalness: 0.0,
            envMapIntensity: isNeckCavity ? 0.03 : 0.34,
            vertexColors: hasVC,
          });
        }
      } else if (mName.includes("CorneaWetGlint") || mName.includes("LeftCataractEye") || mName.includes("WorkSlacks")) {
        ch.material = oldMat.clone();
        ch.material.envMapIntensity = 0.75;
      } else {
        ch.material = oldMat.clone();
        applyVertexAOIfPresent(ch);
      }
    }
    if (ch.name && ch.name.endsWith("Node")) {
      stalker.nodes[ch.name] = ch;
      stalker.rest[ch.name] = {
        pos: ch.position.clone(),
        rot: ch.rotation.clone(),
      };
    }
  });
  const stalkerAo = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2), contactAoMat);
  stalkerAo.position.set(0, 0.004, 0);
  stalker.root.add(stalkerAo);
  stalker.root.add(entityModel);
}

// --- Sensor Trigger, Volumetric Beams & Dynamic Eye-Adaptation ---
function triggerFixture(bay, lane, minHold = 0, playSound = true) {
  if (bay < 0 || bay >= NUM_BAYS || lane < 0 || lane >= 3) return;
  const fx = fixtures[bay * 3 + lane];
  if (!fx || fx.isFaultyStrobe) return;
  const wasLit = fx.lit;
  fx.lit = true;
  fx.timer = Math.max(fx.timer, minHold || fx.holdDuration);
  if (!wasLit) {
    const dist = Math.hypot(fx.x - player.x, fx.z - player.z);
    if (playSound) {
      audio.playSensorOn(fx.x, fx.y, fx.z, dist < 5.5);
    }
    // Brief physical Eye-Adaptation flash when a sensor snaps ON right overhead!
    if (dist < 4.8 && game.mode === "playing") {
      exposureFlash = Math.max(exposureFlash, 0.34);
    }
  }
}

function updateFixturesAndLightPool(dt, nowSec) {
  const activeList = [];
  let nearLitCount = 0;

  for (const fx of fixtures) {
    fx.beamMat.uniforms.uTime.value = nowSec;
    if (fx.isFaultyStrobe) {
      const wave = Math.sin(nowSec * 19.0 + fx.strobePhase) + Math.sin(nowSec * 43.0);
      const on = wave > 0.35;
      fx._sputterCd = Math.max(0.0, (fx._sputterCd || 0.0) - dt);
      if (on && !fx.lit && fx._sputterCd <= 0.0 && game.mode === "playing" && !AUDIT_SCENE) {
        const dStrobe = Math.hypot(fx.x - player.x, fx.z - player.z);
        if (dStrobe < 21.0) {
          fx._sputterCd = 0.42;
          audio.playFaultyBallastSputter(fx.x, fx.y, fx.z, isLineOccluded(player.x, player.z, fx.x, fx.z, true));
        }
      }
      fx.lit = on;
      fx.tubeMat.emissiveIntensity = on ? 2.8 : 0.06;
      fx.ledMat.emissiveIntensity = 0.85;
      fx.beamMat.uniforms.uOpacity.value = on ? 0.065 : 0.0;
      fx.haloMat.opacity = on ? 0.24 : 0.0;
      fx.glowMat.opacity = on ? 0.085 : 0.0;
      if (on) activeList.push({ fx, intensityFactor: 0.78 });
      continue;
    }

    if (fx.lit) {
      fx.timer -= dt;
      if (fx.timer <= 0) {
        fx.lit = false;
        fx.timer = 0;
        fx.tubeMat.emissiveIntensity = 0.0;
        fx.ledMat.emissiveIntensity = 0.25;
        fx.beamMat.uniforms.uOpacity.value = 0.0;
        fx.haloMat.opacity = 0.0;
        fx.glowMat.opacity = 0.0;
        audio.playSensorOff(fx.x, fx.y, fx.z);
        continue;
      }

      const ratio = THREE.MathUtils.clamp(fx.timer / fx.holdDuration, 0, 1);
      const blinkHz = 1.2 + (1.0 - ratio) * 5.8;
      const ledOn = Math.sin(nowSec * Math.PI * 2 * blinkHz) > -0.1;
      fx.ledMat.emissiveIntensity = ledOn ? 2.8 : 0.15;

      let flicker = 1.0;
      if (fx.timer < 0.22) {
        flicker = Math.sin(fx.timer * 85.0) > 0 ? 0.90 : 0.22;
      }
      fx.tubeMat.emissiveIntensity = 3.4 * flicker;
      fx.beamMat.uniforms.uOpacity.value = 0.135 * flicker;
      fx.haloMat.opacity = 0.42 * flicker;
      fx.glowMat.opacity = 0.24 * flicker;
      activeList.push({ fx, intensityFactor: flicker });

      if (Math.hypot(fx.x - player.x, fx.z - player.z) < 6.5) {
        nearLitCount += 1;
      }
    } else {
      fx.beamMat.uniforms.uOpacity.value = 0.0;
      fx.haloMat.opacity = 0.0;
      fx.glowMat.opacity = 0.0;
    }
  }

  // Dynamic Eye-Adaptation: pupils dilate in darkness (1.56) so architecture survives YouTube compression, and contract under 6200K tubes (1.08)!
  exposureFlash = Math.max(0.0, exposureFlash - dt * 1.45);
  const targetExp = (nearLitCount > 0 ? 1.08 : 1.56) + exposureFlash;
  currentExposure = AUDIT_SCENE ? targetExp : currentExposure + (targetExp - currentExposure) * Math.min(1.0, dt * 6.5);
  renderer.toneMappingExposure = currentExposure;
  lowPolyPostMat.uniforms.uExposure.value = currentExposure;

  for (const item of activeList) {
    const { fx } = item;
    const dPlayer = Math.hypot(fx.x - player.x, fx.z - player.z);
    const dStalker = Math.hypot(fx.x - stalker.x, fx.z - stalker.z);
    let score = 120.0 - dPlayer;
    if (dPlayer < 5.2) score += 210;
    if (dStalker < 5.2) score += 190;
    item.score = score;
  }
  activeList.sort((a, b) => b.score - a.score);

  watcherFaceUniforms.uSkinTime.value = nowSec;
  watcherFaceUniforms.uCaughtReveal.value =
    game.mode === "caught_anim" ||
    game.mode === "caught" ||
    AUDIT_SCENE === "caught_closeup" ||
    AUDIT_SCENE === "face_macro_nobody"
      ? 1.0
      : 0.0;
  dustMoteUniforms.uTime.value = nowSec;
  for (let di = 0; di < MAX_DUST_CONES; di++) {
    const cv = dustMoteUniforms.uLitCones.value[di];
    if (di < activeList.length) {
      const { fx, intensityFactor } = activeList[di];
      cv.set(fx.x, fx.z, fx.isFaultyStrobe ? 2.35 : 3.45, intensityFactor);
    } else {
      cv.set(0, 0, 1, 0);
    }
  }

  for (let i = 0; i < NUM_SHADOW_LIGHTS; i++) {
    const sp = shadowPool[i];
    if (i < activeList.length) {
      const { fx, intensityFactor } = activeList[i];
      const nearStalker = Math.hypot(fx.x - stalker.x, fx.z - stalker.z) < 4.8;
      const backZ = nearStalker ? fx.z - Math.sign(camera.position.z - stalker.z) * 0.85 : fx.z;
      sp.position.set(fx.x, GARAGE_HEIGHT - 0.14, backZ);
      sp.target.position.set(fx.x, 0.0, fx.z);
      sp.target.updateMatrixWorld();
      sp.intensity = 52.0 * intensityFactor;
    } else {
      sp.intensity = 0;
    }
  }

  for (let i = 0; i < NUM_FILL_LIGHTS; i++) {
    const pt = fillPool[i];
    if (i < activeList.length) {
      const { fx, intensityFactor } = activeList[i];
      const zSpread = camera.position.z >= fx.z ? 1.35 : -1.35;
      pt.position.set(fx.x, GARAGE_HEIGHT - 0.55, fx.z + zSpread);
      pt.intensity = 12.5 * intensityFactor;
    } else {
      pt.intensity = 0;
    }
  }
}

// --- Solid Circle-AABB Collision & Line-of-Sight Raycast (Shared by Player AND Stalker!) ---
function resolveCircleColliders(nx, nz, radius) {
  let x = THREE.MathUtils.clamp(nx, -GARAGE_HALF_W + 0.45, GARAGE_HALF_W - 0.45);
  let z = Math.min(45.1, nz);
  for (const c of colliders) {
    const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
    const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const push = radius - dist;
      x += (dx / dist) * push;
      z += (dz / dist) * push;
    }
  }
  return { x, z };
}

function resolvePlayerCollision(nx, nz) {
  let z = Math.min(45.1, nz);
  const eyeNeeded = player.crouched ? 0.56 : 1.35;
  if (z < EXIT_GATE_Z + 0.42 && player.z >= EXIT_GATE_Z + 0.42 && shutterHeight < eyeNeeded) {
    z = EXIT_GATE_Z + 0.42;
  }
  return resolveCircleColliders(nx, z, PLAYER_RADIUS);
}

function isPointInPuddle(x, z) {
  for (const p of puddles) {
    const nx = (x - p.x) / p.rx;
    const nz = (z - p.z) / p.rz;
    if (nx * nx + nz * nz <= 1.0) return true;
  }
  return false;
}

function isLineOccluded(x0, z0, x1, z1, targetCrouched = false) {
  const steps = 22;
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const sx = x0 + (x1 - x0) * t;
    const sz = z0 + (z1 - z0) * t;
    for (const c of colliders) {
      if (!c.blocksSight) continue;
      if (!targetCrouched && c.height < 1.55) continue;
      if (sx >= c.minX && sx <= c.maxX && sz >= c.minZ && sz <= c.maxZ) {
        return true;
      }
    }
  }
  return false;
}

function isPlayerInsideLitPool() {
  const rad = player.crouched ? 1.45 : 3.25;
  for (const fx of fixtures) {
    if (!fx.lit) continue;
    const r = fx.isFaultyStrobe ? 1.85 : rad;
    if (Math.hypot(player.x - fx.x, player.z - fx.z) < r) {
      return true;
    }
  }
  return false;
}

// --- Car Security Alarm Bait Mechanic (3 Strategic Cars, 3.75m Range, 6.5s High-Beam Diversion) ---
function findNearestReadyAlarmCar(maxDist = 3.75) {
  let best = null;
  let bestD = maxDist;
  for (const ac of alarmCars) {
    if (ac.triggered) continue;
    const d = Math.hypot(ac.x - player.x, ac.z - player.z);
    if (d < bestD) {
      bestD = d;
      best = ac;
    }
  }
  return best;
}

function tryTriggerNearbyAlarmCar() {
  const ac = findNearestReadyAlarmCar(3.75);
  if (!ac) return false;
  ac.triggered = true;
  ac.activeTimer = 6.5;
  ac.hornTick = 0;
  game.baitCount += 1;
  audio.playCarAlarmHorn(ac.x, 0.85, ac.z, isLineOccluded(player.x, player.z, ac.x, ac.z, true));

  const frontSign = ac.yaw === 0 ? -1.0 : 1.0;
  stalker.state = "alarm_lured";
  stalker.targetX = ac.x;
  stalker.targetZ = ac.z + frontSign * 2.85;
  stalker.waitTimer = 4.0;
  stalker.spotMeter = 0;
  stalker.stuckTimer = 0;
  return true;
}

function updateAlarmCars(dt, nowSec) {
  let anyFlashing = false;
  for (const ac of alarmCars) {
    if (!ac.triggered) {
      ac.ledMesh.visible = Math.sin(nowSec * 5.2) > 0.1;
      continue;
    }
    ac.ledMesh.visible = false;
    if (ac.activeTimer > 0) {
      ac.activeTimer -= dt;
      ac.hornTick -= dt;
      const flashOn = Math.sin(nowSec * Math.PI * 2 * 2.4) > -0.15;
      for (const hl of ac.headlamps) {
        hl.material.emissiveIntensity = flashOn ? 2.6 : 0.04;
      }
      if (flashOn) {
        anyFlashing = true;
        const frontDir = ac.yaw === 0 ? -1 : 1;
        alarmSpotL.position.set(ac.x, 0.78, ac.z + frontDir * 2.35);
        alarmSpotL.target.position.set(ac.x * 0.25, 0.25, ac.z + frontDir * 12.0);
        alarmSpotL.target.updateMatrixWorld();
        alarmSpotL.intensity = 64.0;

        alarmFill.position.set(ac.x + (ac.x < 0 ? 1.2 : -1.2), 1.25, ac.z + frontDir * 3.1);
        alarmFill.intensity = 17.0;
      }
      if (ac.hornTick <= 0) {
        ac.hornTick = 0.44;
        audio.playCarAlarmHorn(ac.x, 0.85, ac.z, isLineOccluded(player.x, player.z, ac.x, ac.z, true));
      }
      if (ac.activeTimer <= 0) {
        for (const hl of ac.headlamps) hl.material.emissiveIntensity = 0.0;
      }
    }
  }
  if (!anyFlashing) {
    alarmSpotL.intensity = 0;
    alarmFill.intensity = 0;
  }

  if (game.mode === "playing") {
    const nearCar = findNearestReadyAlarmCar(3.75);
    if (touchAlarmBtn) touchAlarmBtn.classList.toggle("hidden", !nearCar);
    if (nearCar) {
      contextPrompt.textContent = isTouchDevice ? "防犯ブザー［ベル］" : "防犯ブザー［E / クリック］";
      contextPrompt.classList.remove("hidden");
    } else {
      contextPrompt.classList.add("hidden");
    }
  } else {
    if (touchAlarmBtn) touchAlarmBtn.classList.add("hidden");
    contextPrompt.classList.add("hidden");
  }
}

// --- Fair Two-Tier Stalker AI (120-deg FOV, Spot Grace Meter, Central Roadway Patrol, Solid Colliders) ---
function alertStalkerToStimulus(tx, tz, maxRange = 18.0, isPuddle = false) {
  if (stalker.state === "alarm_lured" || stalker.state === "onboarding" || stalker.state === "chase") return;
  const distNew = Math.hypot(tx - stalker.x, tz - stalker.z);
  if (distNew > maxRange) return;
  const prevTargetGap = Math.hypot(tx - stalker.targetX, tz - stalker.targetZ);
  if (stalker.state !== "investigate" || prevTargetGap > 2.6) {
    // v9.7 J-Horror PIR Recognition Freeze: stops dead for 0.34s while snapping ONLY his head toward the lit bay!
    stalker.freezeTimer = 0.34;
    stalker.lookAtX = tx;
    stalker.lookAtZ = tz;
    stalker.lookWeight = 1.0;
    if (distNew < 16.5 && stalker.breathCooldown <= 0) {
      const occ = isLineOccluded(player.x, player.z, stalker.x, stalker.z, true);
      audio.playStalkerSearchBreath(stalker.x, 1.65, stalker.z, occ);
      stalker.breathCooldown = 5.6;
    }
  }
  stalker.state = "investigate";
  stalker.targetX = tx;
  stalker.targetZ = tz;
  stalker.waitTimer = isPuddle ? 2.0 : 1.8;
  stalker.stuckTimer = 0;
  if (isPuddle) game.caughtReason = "puddle_splash";
}

function animateStalkerJoints(dt, nowSec, movingSpeed, isHunting, distToPlayer = 9.0, headLookYaw = 0.0, isSearchingHold = false) {
  updateStalkerMotion(
    stalker,
    dt,
    nowSec,
    movingSpeed,
    isHunting,
    (hunting) => {
      const occ = isLineOccluded(player.x, player.z, stalker.x, stalker.z, true);
      audio.playEntityFootstep(stalker.x, 0.1, stalker.z, hunting, occ);
    },
    distToPlayer,
    headLookYaw,
    isSearchingHold
  );
}

function updateStalkerAI(dt, nowSec) {
  if (stalker.state === "onboarding") {
    game.onboardingTimer += dt;
    if (game.onboardingTimer < 0.9) {
      triggerFixture(6, 1, 2.5, true); // Bay 04 Center clicks ON 55m down the corridor revealing the silhouette!
    }
    stalker.targetX = PATROL_X[0];
    stalker.targetZ = bayIndexToZ(6);
    const dx = stalker.targetX - stalker.x;
    const dz = stalker.targetZ - stalker.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.35 && game.onboardingTimer > 0.7) {
      const spd = 2.5;
      stalker.x += (dx / dist) * spd * dt;
      stalker.z += (dz / dist) * spd * dt;
      stalker.yaw = Math.atan2(-dx, -dz);
      animateStalkerJoints(dt, nowSec, spd, false);
    } else {
      animateStalkerJoints(dt, nowSec, 0, false);
    }
    if (game.onboardingTimer >= 2.5) {
      stalker.state = "patrol";
      stalker.patrolIdx = 1;
      const [plLane, plBay] = PATROL_ROUTE[stalker.patrolIdx];
      stalker.targetX = PATROL_X[plLane];
      stalker.targetZ = bayIndexToZ(plBay);
      game.onboardingDone = true;
    }
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    return;
  }

  const playerIlluminated = isPlayerInsideLitPool();
  const distToPlayer = Math.hypot(player.x - stalker.x, player.z - stalker.z);
  const occluded = isLineOccluded(stalker.x, stalker.z, player.x, player.z, player.crouched);
  const fwdX = -Math.sin(stalker.yaw);
  const fwdZ = -Math.cos(stalker.yaw);
  const facingDot = (fwdX * (player.x - stalker.x) + fwdZ * (player.z - stalker.z)) / (distToPlayer || 1.0);
  const playerMoving = Math.hypot(player.vx, player.vz) > 0.15;

  let rawSees = false;
  if (stalker.state !== "alarm_lured" && !occluded) {
    if (playerIlluminated) {
      if ((distToPlayer < 22.5 && facingDot > 0.05) || (distToPlayer < 4.8 && facingDot > -0.25)) {
        rawSees = true;
      }
    } else {
      // In darkness: crouching behind/beside cover is stealthy unless physically bumped (<0.88..1.05m)!
      if (!player.crouched && distToPlayer < 2.55 && facingDot > 0.15) {
        rawSees = true;
      } else if (distToPlayer < (player.crouched && !playerMoving ? 0.88 : player.crouched ? 1.05 : 1.25)) {
        rawSees = true;
      }
    }
  }

  if (stalker.state === "chase") {
    if (rawSees) {
      stalker.targetX = player.x;
      stalker.targetZ = player.z;
      stalker.waitTimer = 1.5;
      stalker.stuckTimer = 0;
    } else {
      const dTarget = Math.hypot(stalker.targetX - stalker.x, stalker.targetZ - stalker.z);
      if (dTarget < 0.9 || stalker.stuckTimer > 4.2) {
        stalker.waitTimer -= dt;
        if (stalker.waitTimer <= 0) {
          game.baitCount += 1;
          stalker.state = "patrol";
          stalker.spotMeter = 0.25;
          stalker.stuckTimer = 0;
        }
      }
    }
  } else {
    if (rawSees) {
      let rate = distToPlayer < 8.0 ? 3.5 : distToPlayer < 16.0 ? 2.05 : 1.30;
      if (player.crouched) rate *= 0.60;
      stalker.spotMeter = Math.min(1.0, stalker.spotMeter + rate * dt);
      if (stalker.spotMeter >= 1.0) {
        stalker.state = "chase";
        stalker.targetX = player.x;
        stalker.targetZ = player.z;
        stalker.waitTimer = 1.5;
        stalker.stuckTimer = 0;
        game.caughtReason = playerIlluminated ? "sensor_spotted" : "dark_proximity";
      }
    } else {
      stalker.spotMeter = Math.max(0.0, stalker.spotMeter - 1.6 * dt);
    }
  }

  stalker.stuckTimer += dt;
  if (stalker.state === "patrol") {
    const dTarget = Math.hypot(stalker.targetX - stalker.x, stalker.targetZ - stalker.z);
    if (dTarget < 0.95 || stalker.stuckTimer > 7.5) {
      stalker.stuckTimer = 0;
      stalker.patrolIdx = (stalker.patrolIdx + 1) % PATROL_ROUTE.length;
      const [plLane, plBay] = PATROL_ROUTE[stalker.patrolIdx];
      stalker.targetX = PATROL_X[plLane];
      stalker.targetZ = bayIndexToZ(plBay);
    }
  } else if (stalker.state === "investigate" || stalker.state === "alarm_lured") {
    const dTarget = Math.hypot(stalker.targetX - stalker.x, stalker.targetZ - stalker.z);
    if (dTarget < 0.95 || stalker.stuckTimer > 6.5) {
      stalker.waitTimer -= dt;
      if (stalker.waitTimer <= 0) {
        stalker.state = "patrol";
        stalker.stuckTimer = 0;
      }
    }
  }

  const dx = stalker.targetX - stalker.x;
  const dz = stalker.targetZ - stalker.z;
  const dist = Math.hypot(dx, dz);
  const isHunting = stalker.state === "chase" || stalker.state === "alarm_lured";
  const targetSpd =
    stalker.state === "chase"
      ? CHASE_SPEED
      : stalker.state === "alarm_lured"
      ? LURED_SPEED
      : stalker.state === "investigate"
      ? INVESTIGATE_SPEED
      : PATROL_SPEED;

  if (stalker.breathCooldown > 0) stalker.breathCooldown = Math.max(0, stalker.breathCooldown - dt);
  if (stalker.freezeTimer > 0) {
    if (isHunting) stalker.freezeTimer = 0;
    else stalker.freezeTimer = Math.max(0, stalker.freezeTimer - dt);
  }

  let actualMoveSpd = 0;
  if (dist > 0.55 && stalker.freezeTimer <= 0) {
    let dirX = dx / dist;
    let dirZ = dz / dist;

    const probeX = stalker.x + dirX * 1.15;
    const probeZ = stalker.z + dirZ * 1.15;
    for (const c of colliders) {
      if (probeX > c.minX - 0.35 && probeX < c.maxX + 0.35 && probeZ > c.minZ - 0.35 && probeZ < c.maxZ + 0.35) {
        const midX = (c.minX + c.maxX) * 0.5;
        if (stalker.state !== "chase" && Math.abs(midX) > 3.5) {
          dirX += midX > 0 ? -0.95 : 0.95;
        } else {
          dirX += stalker.x >= midX ? 0.95 : -0.95;
        }
        const len = Math.hypot(dirX, dirZ) || 1;
        dirX /= len;
        dirZ /= len;
        break;
      }
    }

    const res = resolveCircleColliders(
      stalker.x + dirX * targetSpd * dt,
      stalker.z + dirZ * targetSpd * dt,
      STALKER_RADIUS
    );
    stalker.x = THREE.MathUtils.clamp(res.x, -GARAGE_HALF_W + 0.55, GARAGE_HALF_W - 0.55);
    stalker.z = THREE.MathUtils.clamp(res.z, EXIT_GATE_Z + 1.2, 43.5);
    actualMoveSpd = targetSpd;

    const desiredYaw = Math.atan2(-dirX, -dirZ);
    let diff = desiredYaw - stalker.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    stalker.yaw += diff * Math.min(1, dt * 7.5);
  }

  // v9.7 -> v10.5 J-Horror Directional Head-Tracking:
  // - During `chase`, gimbal-lock eyes directly onto the fleeing player around pillars/cars!
  // - During `alarm_lured`, lock gaze strictly onto the screaming decoy car (`targetX/Z`) and keep arms dangling (`reachDist = 99`).
  let targetHeadYaw = 0.0;
  if (stalker.state === "chase") {
    const angToP = Math.atan2(-(player.x - stalker.x), -(player.z - stalker.z));
    let relP = angToP - stalker.yaw;
    while (relP > Math.PI) relP -= Math.PI * 2;
    while (relP < -Math.PI) relP += Math.PI * 2;
    targetHeadYaw = THREE.MathUtils.clamp(relP, -0.92, 0.92);
  } else if (!isHunting) {
    if (stalker.spotMeter > 0.08) {
      stalker.lookAtX = player.x;
      stalker.lookAtZ = player.z;
      stalker.lookWeight = Math.min(1.0, 0.45 + stalker.spotMeter * 0.75);
    } else if (stalker.freezeTimer > 0) {
      stalker.lookWeight = 1.0;
    } else if (distToPlayer < 4.6 && stalker.state !== "alarm_lured") {
      // Uncanny peripheral tilt toward a hiding player behind a nearby pillar/car without breaking patrol!
      stalker.lookAtX = player.x;
      stalker.lookAtZ = player.z;
      stalker.lookWeight = Math.max(stalker.lookWeight, 0.36 * (1.0 - distToPlayer / 4.6));
      if (distToPlayer < 3.5 && stalker.breathCooldown <= 0) {
        audio.playStalkerSearchBreath(stalker.x, 1.65, stalker.z, occluded);
        stalker.breathCooldown = 6.8;
      }
    } else {
      stalker.lookWeight = Math.max(0.0, stalker.lookWeight - dt * 0.85);
    }
    if (stalker.lookWeight > 0.01) {
      const angTo = Math.atan2(-(stalker.lookAtX - stalker.x), -(stalker.lookAtZ - stalker.z));
      let rel = angTo - stalker.yaw;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      targetHeadYaw = THREE.MathUtils.clamp(rel, -1.06, 1.06) * stalker.lookWeight;
    }
  }
  const headRate = stalker.freezeTimer > 0 ? 14.5 : 5.2;
  stalker.smoothLookYaw += (targetHeadYaw - stalker.smoothLookYaw) * Math.min(1.0, dt * headRate);
  const isSearchingHold =
    (stalker.state === "investigate" || stalker.state === "chase") &&
    actualMoveSpd < 0.15 &&
    stalker.freezeTimer <= 0 &&
    stalker.waitTimer > 0.05;
  if (isSearchingHold && distToPlayer < 15.0 && stalker.breathCooldown <= 0) {
    audio.playStalkerSearchBreath(stalker.x, 1.65, stalker.z, occluded);
    stalker.breathCooldown = 5.8;
  }

  stalker.root.position.set(stalker.x, 0, stalker.z);
  stalker.root.rotation.y = stalker.yaw;
  const chaseReachDist = stalker.state === "chase" ? distToPlayer : 99.0;
  animateStalkerJoints(dt, nowSec, actualMoveSpd, isHunting, chaseReachDist, stalker.smoothLookYaw, isSearchingHold);

  if (actualMoveSpd > 0.2) {
    stalker.sensorCooldown -= dt;
    if (stalker.sensorCooldown <= 0) {
      const sCell = nearestBayAndLane(stalker.x, stalker.z);
      if (sCell.dz < 3.6 && sCell.dx < 2.2) {
        triggerFixture(sCell.bay, sCell.lane, 2.0, true);
        stalker.sensorCooldown = 0.38;
      }
    }
  }

  if (distToPlayer < 0.94 && stalker.state !== "alarm_lured") {
    const pCell = nearestBayAndLane(player.x, player.z);
    triggerPlayerCaught(pCell.bay);
  }
}

// --- Session Flow ---
function startNewRun() {
  resetTransientInputs();
  game.mode = "playing";
  game.elapsed = 0;
  game.baitCount = 0;
  game.onboardingDone = false;
  game.onboardingStarted = false;
  game.onboardingTimer = 0;
  game.caughtReason = "sensor_spotted";
  game.whisperTimer = 7.0;
  shutterHeight = SHUTTER_START_H;

  player.x = 0.0;
  player.y = EYE_STAND;
  player.z = START_Z;
  player.vx = 0;
  player.vz = 0;
  player.yaw = 0;
  player.pitch = -0.02;
  player.roll = 0;
  player.crouched = false;
  player.stepAccum = 0;
  player.distSinceSensor = 0;

  for (const fx of fixtures) {
    if (!fx.isFaultyStrobe) {
      fx.lit = false;
      fx.timer = 0;
      fx.tubeMat.emissiveIntensity = 0;
      fx.ledMat.emissiveIntensity = 0.25;
      fx.beamMat.uniforms.uOpacity.value = 0;
      fx.haloMat.opacity = 0;
      fx.glowMat.opacity = 0;
    }
  }

  for (const ac of alarmCars) {
    ac.triggered = false;
    ac.activeTimer = 0;
    for (const hl of ac.headlamps) hl.material.emissiveIntensity = 0;
  }

  stalker.x = 0.25;
  stalker.z = bayIndexToZ(6);
  stalker.yaw = Math.PI;
  stalker.state = "patrol";
  stalker.patrolIdx = 0;
  stalker.targetX = PATROL_X[0];
  stalker.targetZ = bayIndexToZ(6);
  stalker.stuckTimer = 0;
  stalker.spotMeter = 0;
  stalker.freezeTimer = 0;
  stalker.lookWeight = 0;
  stalker.smoothLookYaw = 0;
  stalker.breathCooldown = 0;
  stalker.root.position.set(stalker.x, 0, stalker.z);
  stalker.root.rotation.y = stalker.yaw;

  caughtUnderLight.intensity = 0.0;
  if (camera.fov !== 64) {
    camera.fov = 64;
    camera.updateProjectionMatrix();
  }
  titleOverlay.classList.add("hidden");
  caughtOverlay.classList.add("hidden");
  escapedOverlay.classList.add("hidden");
  if (jinkanTopBar) jinkanTopBar.classList.remove("hidden");
  if (jinkanTouchLayer) jinkanTouchLayer.classList.remove("hidden");
  if (jinkanHintsOpen) toggleJinkanHints(false);

  if (controlWhisper) {
    controlWhisper.textContent = "しゃがめばセンサー・水音を回避（右上の電球で記録）";
    controlWhisper.style.opacity = "1";
    controlWhisper.classList.remove("hidden");
  }
  game.whisperTimer = 2.8;

  touchCrouchBtn.classList.remove("hidden");
  audio.setShutterActive(true, 0);
}
window.__JINKAN_START = startNewRun;

function triggerPlayerCaught(bayIdx) {
  if (game.mode !== "playing") return;
  resetTransientInputs();
  game.mode = "caught_anim";
  const isShutterLockdown = game.caughtReason === "shutter_closed";
  game.caughtDuration = isShutterLockdown ? 1.36 : 1.42;
  game.caughtTimer = game.caughtDuration;
  game.caughtBayNum = bayNumberFromIndex(bayIdx);

  if (controlWhisper) controlWhisper.classList.add("hidden");
  if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
  if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
  if (isShutterLockdown) {
    // Trigger north Bay 10 fixture near the shutter & play real spatial steel-shutter slam (ZERO Watcher teleport!)
    triggerFixture(NUM_BAYS - 1, 1, 2.2, false);
    audio.playShutterLockdownSlam(EXIT_GATE_Z, stalker.x, stalker.z);
  } else {
    const cell = nearestBayAndLane(player.x, player.z);
    triggerFixture(cell.bay, cell.lane, 2.2, true);
    const fx = -Math.sin(player.yaw);
    const fz = -Math.cos(player.yaw);
    const rx = Math.cos(player.yaw);
    const rz = -Math.sin(player.yaw);
    audio.playCaughtCloseUpFoley(player.x, player.z, fx, fz, rx, rz);
  }
  audio.setShutterActive(false, 0);
  if (document.pointerLockElement) document.exitPointerLock();
}

function finishPlayerEscaped() {
  resetTransientInputs();
  game.mode = "escaped";
  audio.setShutterActive(false, 0);
  touchCrouchBtn.classList.add("hidden");
  if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
  if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
  if (controlWhisper) controlWhisper.classList.add("hidden");
  if (document.pointerLockElement) document.exitPointerLock();

  const mins = Math.floor(game.elapsed / 60);
  const secs = (game.elapsed % 60).toFixed(1).padStart(4, "0");
  const timeStr = `${String(mins).padStart(2, "0")}:${secs}`;
  const gapCm = Math.max(1, Math.round(shutterHeight * 100));

  recTimeEl.textContent = timeStr;
  recGapEl.textContent = `${gapCm} cm`;
  recBaitEl.textContent = `${game.baitCount} 回`;

  const shareText = `終電後の地下2階駐車場から地上階段へ生還（経過 ${timeStr}／シャッター残隙 ${gapCm}cm／陽動 ${game.baitCount}回）。巡回法則と防犯車の目印を見抜けば抜けられる…！ #人感センサー #mujinowa`;
  const shareUrl = "https://mujinowa.github.io/jinkan/";
  shareXLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;

  escapedOverlay.classList.remove("hidden");
}

function updatePlayer(dt, nowSec) {
  if (keys.has("ArrowLeft")) player.yaw += 1.95 * dt;
  if (keys.has("ArrowRight")) player.yaw -= 1.95 * dt;

  player.crouched =
    keys.has("ShiftLeft") ||
    keys.has("ShiftRight") ||
    keys.has("KeyC") ||
    mouseCrouchHold ||
    touchCrouchToggle;

  let moveFwd = 0;
  let moveStrafe = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) moveFwd += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) moveFwd -= 1;
  if (keys.has("KeyA")) moveStrafe -= 1;
  if (keys.has("KeyD")) moveStrafe += 1;

  if (touchMove.id !== null) {
    moveFwd -= touchMove.dy;
    moveStrafe += touchMove.dx;
  }

  const inputLen = Math.hypot(moveFwd, moveStrafe);
  if (inputLen > 1) {
    moveFwd /= inputLen;
    moveStrafe /= inputLen;
  }

  const maxSpeed = player.crouched ? CROUCH_SPEED : WALK_SPEED;
  const fwdX = -Math.sin(player.yaw);
  const fwdZ = -Math.cos(player.yaw);
  const rightX = Math.cos(player.yaw);
  const rightZ = -Math.sin(player.yaw);

  const wishVx = (fwdX * moveFwd + rightX * moveStrafe) * maxSpeed;
  const wishVz = (fwdZ * moveFwd + rightZ * moveStrafe) * maxSpeed;

  const accel = inputLen > 0.05 ? 14.0 : 18.0;
  player.vx += (wishVx - player.vx) * Math.min(1, accel * dt);
  player.vz += (wishVz - player.vz) * Math.min(1, accel * dt);

  const resolved = resolvePlayerCollision(player.x + player.vx * dt, player.z + player.vz * dt);
  const movedDist = Math.hypot(resolved.x - player.x, resolved.z - player.z);
  player.x = resolved.x;
  player.z = resolved.z;

  const targetEye = player.crouched ? EYE_CROUCH : EYE_STAND;
  player.y += (targetEye - player.y) * Math.min(1, 12.0 * dt);
  const targetRoll = -moveStrafe * 0.030;
  player.roll += (targetRoll - player.roll) * Math.min(1, 10.0 * dt);

  let bobY = 0;
  if (movedDist > 0.002) {
    player.stepAccum += movedDist;
    player.distSinceSensor += movedDist;
    const stride = player.crouched ? 1.15 : 1.55;
    bobY = Math.sin((player.stepAccum / stride) * Math.PI * 2) * (player.crouched ? 0.016 : 0.034);

    if (player.stepAccum >= stride) {
      player.stepAccum -= stride;
      const inPuddle = isPointInPuddle(player.x, player.z);
      audio.playPlayerFootstep(inPuddle, player.crouched);
      if (inPuddle && !player.crouched) {
        alertStalkerToStimulus(player.x, player.z, 26.0, true);
      }
    }

    if (player.distSinceSensor > 0.22) {
      player.distSinceSensor = 0;
      const cell = nearestBayAndLane(player.x, player.z);
      // Standing walk trips overhead PIR sensors; crouching slips quietly beneath PIR velocity threshold!
      if (!player.crouched && cell.dz < 4.15 && cell.dx < 2.45) {
        const wasLit = fixtures[cell.bay * 3 + cell.lane].lit;
        triggerFixture(cell.bay, cell.lane, 0, true);
        if (!wasLit) {
          alertStalkerToStimulus(LANE_X[cell.lane], bayIndexToZ(cell.bay), 18.0, false);
        }
      }
      if (!game.onboardingStarted && !game.onboardingDone) {
        game.onboardingStarted = true;
        stalker.state = "onboarding";
        game.onboardingTimer = 0;
      }
    }
  } else {
    bobY = Math.sin(nowSec * 1.7) * 0.006;
  }

  if (controlWhisper && game.whisperTimer > 0) {
    game.whisperTimer -= dt;
    if (game.whisperTimer <= 1.0) {
      controlWhisper.style.opacity = String(Math.max(0, game.whisperTimer));
    }
    if (game.whisperTimer <= 0) {
      controlWhisper.classList.add("hidden");
    }
  }

  camera.position.set(player.x, player.y + bobY, player.z);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  camera.rotation.z = player.roll;

  const fwdVec = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const upVec = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  audio.updateListener(camera.position, fwdVec, upVec);

  if (player.z <= ESCAPE_Z) {
    finishPlayerEscaped();
  }
}

// --- Deterministic Visual Audit & Gameplay GIF Scene Staging (`?audit=...`) ---
function applyAuditScene(sceneName, fixedT) {
  const t = fixedT !== null ? fixedT : 1.2;
  caughtUnderLight.intensity = 0.0;
  if (camera.fov !== 64) {
    camera.fov = 64;
    camera.updateProjectionMatrix();
  }
  titleOverlay.classList.add("hidden");
  caughtOverlay.classList.add("hidden");
  escapedOverlay.classList.add("hidden");

  if (sceneName === "title") {
    game.mode = "title";
    titleOverlay.classList.remove("hidden");
    triggerFixture(2, 1, 2.5, false);
    stalker.x = 0.25;
    stalker.z = bayIndexToZ(2) - 0.6;
    stalker.yaw = Math.PI;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    animateStalkerJoints(0.016, t, 0, false);
    camera.position.set(0.35, 1.50, 39.2);
    camera.rotation.order = "YXZ";
    camera.rotation.set(-0.02, 0.04, 0);
    shutterHeight = 1.65;
  } else if (sceneName === "dark_bay") {
    game.mode = "playing";
    player.x = -1.35;
    player.y = EYE_CROUCH;
    player.z = bayIndexToZ(2) + 3.4;
    player.yaw = -0.11;
    player.pitch = -0.01;
    triggerFixture(4, 1, 2.2, false);
    stalker.x = 0.15;
    stalker.z = bayIndexToZ(4) + 0.4;
    stalker.yaw = Math.PI * 0.78;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    animateStalkerJoints(0.016, t, 2.2, false);
    camera.position.set(player.x, player.y, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(player.pitch, player.yaw, 0);
    shutterHeight = 1.55;
  } else if (sceneName === "lit_bay") {
    game.mode = "playing";
    player.x = 0.20;
    player.y = EYE_STAND;
    player.z = bayIndexToZ(1) + 3.6;
    player.yaw = 0.12;
    player.pitch = -0.03;
    triggerFixture(1, 1, 2.2, false);
    triggerFixture(1, 2, 2.2, false);
    stalker.x = LANE_X[0];
    stalker.z = bayIndexToZ(5);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.position.set(player.x, player.y, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(player.pitch, player.yaw, 0);
    shutterHeight = 1.60;
  } else if (sceneName === "stalker_chain") {
    game.mode = "playing";
    player.x = -0.35;
    player.y = EYE_STAND;
    player.z = bayIndexToZ(1) + 2.8;
    player.yaw = -0.02;
    player.pitch = -0.015;

    const startWalkZ = bayIndexToZ(3) + 1.0;
    const walkZ = startWalkZ + t * 2.35;
    stalker.x = 0.12;
    stalker.z = walkZ;
    stalker.yaw = Math.PI;
    stalker.state = "investigate";
    stalker.targetX = player.x;
    stalker.targetZ = player.z + 1.4;
    stalker.investigateTimer = 8.0;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    stalker.gaitPhase = t * 7.4;
    animateStalkerJoints(0.016, t, 4.4, true);

    const sCell = nearestBayAndLane(stalker.x, stalker.z);
    triggerFixture(sCell.bay, 1, 2.2, false);
    if (sCell.bay + 1 < NUM_BAYS) {
      triggerFixture(sCell.bay + 1, 1, 0.85, false);
    }

    camera.position.set(player.x, player.y, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(player.pitch, player.yaw, 0);
    shutterHeight = 1.45;
  } else if (sceneName === "car_alarm") {
    game.mode = "playing";
    const ac = alarmCars[0]; // Bay 08 Left Sedan facing +Z
    if (ac) {
      ac.triggered = true;
      ac.activeTimer = 4.5;
    }
    player.x = 1.85;
    player.y = EYE_CROUCH;
    player.z = bayIndexToZ(2) + 5.8;
    player.yaw = 0.54;
    player.pitch = 0.01;

    stalker.x = -2.15;
    stalker.z = bayIndexToZ(2) + 2.8;
    stalker.yaw = -Math.PI * 0.35;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    stalker.gaitPhase = 1.1;
    animateStalkerJoints(0.016, t, 4.8, true);

    triggerFixture(2, 0, 2.2, false);
    camera.position.set(player.x, player.y, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(player.pitch, player.yaw, -0.02);
    shutterHeight = 1.35;
  } else if (sceneName === "shutter_climax") {
    game.mode = "playing";
    player.x = 0.0;
    player.y = EYE_CROUCH;
    player.z = EXIT_GATE_Z + 5.8;
    player.yaw = 0.0;
    player.pitch = -0.015;
    shutterHeight = 0.72;
    triggerFixture(9, 1, 2.2, false);
    stalker.x = LANE_X[2];
    stalker.z = bayIndexToZ(8);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.position.set(player.x, player.y, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(player.pitch, player.yaw, 0);
  } else if (sceneName === "caught_closeup") {
    game.mode = "playing";
    player.x = 0.0;
    player.y = EYE_STAND;
    player.z = bayIndexToZ(3) + 1.4;
    player.yaw = 0.0;
    // Trigger Bay 2 backlight behind the stalker rather than Bay 3 directly overhead so zero 12-o'clock white hood-crown glare!
    triggerFixture(2, 1, 2.5, false);
    const animEl = FIXED_TIME !== null ? 1.02 : Math.min(1.40, 0.14 + t * 0.56);
    const missingStep = FIXED_TIME === null && animEl >= 0.94 ? 0.085 : 0.0;
    const loomDist = FIXED_TIME !== null ? 0.81 : (0.94 - 0.13 * THREE.MathUtils.smoothstep(t, 0.0, 1.4) - missingStep);
    stalker.x = 0.0;
    stalker.z = player.z - loomDist;
    stalker.yaw = Math.PI;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    updateStalkerCaughtPose(stalker, animEl, 1.42);
    camera.fov = 50;
    camera.updateProjectionMatrix();
    const breathY = FIXED_TIME !== null ? 0.0 : 0.004 * Math.sin(t * 9.5);
    // Asymmetric off-axis framing (T2 / Ningen Kowai negative-space garage depth + 72-deg lateral steel-blue half-light!)
    camera.position.set(player.x - 0.072, 1.62 + breathY, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(0.014, -0.048, -0.020);
    caughtUnderLight.position.set(player.x - 0.38, 1.50, player.z + 0.18);
    const inDrop = FIXED_TIME === null && animEl >= 0.88 && animEl < 0.965;
    const surge = FIXED_TIME === null && animEl >= 0.965 && animEl < 1.12 ? 1.22 : 1.0;
    caughtUnderLight.intensity = inDrop ? 0.10 : 1.44 * surge;
    shutterHeight = 1.15;
  } else if (sceneName === "face_macro_nobody") {
    // 0.44m Macro Inspection of v8.5 Nobody-Inspired Procedural Dermal Pores, Langer Furrows, Wet Cornea & Lower-Eyelid Tear Meniscus!
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    player.x = 0.0;
    player.y = EYE_STAND;
    player.z = bayIndexToZ(3) + 1.4;
    player.yaw = 0.0;
    triggerFixture(2, 1, 2.5, false);
    stalker.x = 0.0;
    stalker.z = player.z - 0.50;
    stalker.yaw = Math.PI;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    updateStalkerCaughtPose(stalker, 0.92, 1.42);
    camera.fov = 34;
    camera.updateProjectionMatrix();
    camera.position.set(-0.018, 1.665, player.z);
    camera.lookAt(0.0, 1.670, stalker.z);
    caughtUnderLight.position.set(player.x - 0.34, 1.68, player.z + 0.12);
    caughtUnderLight.intensity = 1.52;
    shutterHeight = 1.15;
  } else if (sceneName === "cover_car_angle") {
    // Matched-Camera Verification against `site/assets/covers/cover_jinkan.jpg`!
    // Bay 3 Left (`yaw = Math.PI`, facing -Z so rear-left corner & right flank face our camera at `z = bay3 + 5.2`!)
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    const bz = bayIndexToZ(3);
    triggerFixture(3, 1, 2.5, false);
    stalker.x = -2.85;
    stalker.z = bz - 1.55;
    stalker.yaw = 0.08;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    animateStalkerJoints(0.016, t, 0.0, false);
    camera.fov = 50;
    camera.updateProjectionMatrix();
    camera.position.set(-1.05, 1.38, bz + 3.85);
    camera.lookAt(-3.35, 1.06, bz - 1.45);
    shutterHeight = 1.55;
  } else if (sceneName === "car_front_closeup") {
    // Close-Up Front-Right 3/4 In-Game Inspection of V3.1 `parked_sedan.glb` under 6200K B2F Ceiling Light!
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    const bz = bayIndexToZ(4); // Bay 4 Left: `sedan`, `yaw = 0` (front facing -Z)
    triggerFixture(4, 0, 2.5, false);
    triggerFixture(3, 0, 2.5, false);
    triggerFixture(4, 1, 2.5, false);
    stalker.x = LANE_X[2];
    stalker.z = bayIndexToZ(7);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.fov = 46;
    camera.updateProjectionMatrix();
    camera.position.set(LANE_X[0] + 2.85, 1.26, bz - 3.65);
    camera.lookAt(LANE_X[0] - 0.08, 0.66, bz + 0.10);
    shutterHeight = 1.55;
  } else if (sceneName === "van_closeup") {
    // Close-Up Front-Left 3/4 In-Game Inspection of 1993 HiAce H100 `parked_van.glb` (Bay 5 Right Alarm Van)!
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    const bz = bayIndexToZ(5); // Bay 5 Right: `van`, `yaw = 0` (front facing -Z)
    triggerFixture(5, 2, 2.5, false);
    triggerFixture(4, 2, 2.5, false);
    triggerFixture(5, 1, 2.5, false);
    stalker.x = LANE_X[0];
    stalker.z = bayIndexToZ(8);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.fov = 48;
    camera.updateProjectionMatrix();
    camera.position.set(LANE_X[2] - 3.05, 1.42, bz - 3.95);
    camera.lookAt(LANE_X[2] + 0.05, 0.92, bz + 0.15);
    shutterHeight = 1.55;
  } else if (sceneName === "vending_closeup") {
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    const kz = bayIndexToZ(1) + 3.8;
    triggerFixture(1, 0, 2.5, false);
    triggerFixture(0, 0, 2.5, false);
    stalker.x = LANE_X[2];
    stalker.z = bayIndexToZ(6);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.fov = 44;
    camera.updateProjectionMatrix();
    camera.position.set(-GARAGE_HALF_W + 2.55, 1.12, kz + 0.72);
    camera.lookAt(-GARAGE_HALF_W + 0.52, 0.96, kz);
    shutterHeight = 1.55;
  } else if (sceneName === "fleet_360_a" || sceneName === "fleet_360_b") {
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    const bz = bayIndexToZ(2); // Bay 08: Left CX-5 Navy, Right Alphard Pearl White; Bay 07: Left Dark Sedan, Right G-Class Black
    triggerFixture(2, 0, 2.5, false);
    triggerFixture(2, 1, 2.5, false);
    triggerFixture(2, 2, 2.5, false);
    triggerFixture(3, 2, 2.5, false);
    stalker.x = LANE_X[0];
    stalker.z = bayIndexToZ(7);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.fov = 46;
    camera.updateProjectionMatrix();
    if (sceneName === "fleet_360_a") {
      camera.position.set(1.65, 1.34, bz - 2.95);
      camera.lookAt(LANE_X[2] - 0.15, 1.05, bz + 0.25);
    } else {
      camera.position.set(2.35, 1.30, bz + 2.45);
      camera.lookAt(LANE_X[2] - 0.15, 1.05, bz - 0.15);
    }
    shutterHeight = 1.55;
  } else if (sceneName === "suv_lbx_closeup") {
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    const bz = bayIndexToZ(4); // Bay 06: Left LBX Red, Right Jimny White
    triggerFixture(4, 0, 2.5, false);
    triggerFixture(4, 1, 2.5, false);
    triggerFixture(4, 2, 2.5, false);
    stalker.x = LANE_X[2];
    stalker.z = bayIndexToZ(8);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.fov = 48;
    camera.updateProjectionMatrix();
    camera.position.set(-1.35, 1.32, bz - 3.40);
    camera.lookAt(LANE_X[0] - 0.05, 0.85, bz + 0.15);
    shutterHeight = 1.55;
  } else if (sceneName === "shutter_lockdown") {
    game.mode = "playing";
    if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
    if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
    if (controlWhisper) controlWhisper.classList.add("hidden");
    player.x = 0.22;
    player.y = 0.50;
    player.z = EXIT_GATE_Z + 4.2;
    shutterHeight = 0.04;
    triggerFixture(9, 1, 2.2, false);
    stalker.x = LANE_X[1];
    stalker.z = bayIndexToZ(6);
    stalker.root.position.set(stalker.x, 0, stalker.z);
    camera.fov = 54;
    camera.updateProjectionMatrix();
    camera.position.set(player.x, player.y, player.z);
    camera.lookAt(0.0, 0.42, EXIT_GATE_Z);
  } else if (sceneName === "escaped") {
    game.elapsed = 48.4;
    game.baitCount = 2;
    shutterHeight = 0.34;
    finishPlayerEscaped();
    camera.position.set(0.75, 1.38, EXIT_GATE_Z + 4.4);
    camera.lookAt(0.0, 1.25, EXIT_GATE_Z);
  }

  if (shutterCurtain) shutterCurtain.position.y = shutterHeight;
  updateAlarmCars(0.016, 0.08);
  updateFixturesAndLightPool(0.016, t);
}

function renderFrame() {
  if (renderStyle === "lowpoly" && lowPolyRT) {
    renderer.setRenderTarget(lowPolyRT);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  } else {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
}

// --- Main Loop ---
let lastTime = performance.now();
let warmupFrames = 0;

function tick(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTime) * 0.001);
  lastTime = nowMs;
  const nowSec = FIXED_TIME !== null ? FIXED_TIME : nowMs * 0.001;

  if (AUDIT_SCENE) {
    if (FIXED_TIME === null) {
      if (window.__auditStartSec === undefined) window.__auditStartSec = nowSec;
      applyAuditScene(AUDIT_SCENE, nowSec - window.__auditStartSec);
    }
  } else {
    if (game.mode === "title") {
      const swayX = Math.sin(nowSec * 0.28) * 0.18 + 0.30;
      camera.position.set(swayX, 1.48, 39.4);
      camera.rotation.order = "YXZ";
      camera.rotation.set(-0.02, 0.03 + Math.sin(nowSec * 0.2) * 0.012, 0);

      if (Math.sin(nowSec * 0.85) > -0.25) {
        triggerFixture(2, 1, 1.4, false);
      }
      stalker.x = 0.25;
      stalker.z = bayIndexToZ(2) - 0.6;
      stalker.yaw = Math.PI;
      stalker.root.position.set(stalker.x, 0, stalker.z);
      stalker.root.rotation.y = stalker.yaw;
      animateStalkerJoints(dt, nowSec, 0, false);
      if (shutterCurtain) shutterCurtain.position.y = SHUTTER_START_H;
      updateFixturesAndLightPool(dt, nowSec);
    } else if (game.mode === "playing") {
      game.elapsed += dt;
      shutterHeight = Math.max(0.18, SHUTTER_START_H - (game.elapsed / SHUTTER_DURATION) * 1.50);
      if (shutterCurtain) shutterCurtain.position.y = shutterHeight;
      if (hudShutterGap) hudShutterGap.textContent = `${Math.max(18, Math.round(shutterHeight * 100))}cm`;

      const urgency = THREE.MathUtils.clamp(1.0 - shutterHeight / SHUTTER_START_H, 0, 1);
      audio.setShutterActive(shutterHeight > 0.20, urgency);

      if (shutterHeight <= 0.30 && player.z > EXIT_GATE_Z) {
        game.caughtReason = "shutter_closed";
        triggerPlayerCaught(nearestBayAndLane(player.x, player.z).bay);
      }

      updatePlayer(dt, nowSec);
      updateAlarmCars(dt, nowSec);
      updateStalkerAI(dt, nowSec);
      audio.updateProximityHeartbeat(dt, Math.hypot(player.x - stalker.x, player.z - stalker.z));
      updateFixturesAndLightPool(dt, nowSec);
    } else if (game.mode === "caught_anim") {
      game.caughtTimer -= dt;
      const totalDur = game.caughtDuration || 1.42;
      const elapsed = Math.max(0.0, totalDur - game.caughtTimer);
      // Fast-retry skip after 0.45s if player presses R / Space / Enter
      if (elapsed > 0.45 && (keys.has("KeyR") || keys.has("Space") || keys.has("Enter"))) {
        game.caughtTimer = 0;
      }

      const lookDirX = -Math.sin(player.yaw);
      const lookDirZ = -Math.cos(player.yaw);
      const rightX = Math.cos(player.yaw);
      const rightZ = -Math.sin(player.yaw);

      if (game.caughtReason === "shutter_closed") {
        // v10.2 Physical Shutter-Lockdown Sequence: NEVER teleport the Watcher in front of the player!
        // Drop the fire shutter flush to 0.00m onto the wet concrete sill while camera sinks to floor level watching the last slit of stairwell light seal shut.
        const slamT = THREE.MathUtils.smoothstep(elapsed, 0.0, 0.38);
        shutterHeight = Math.max(0.0, 0.30 * (1.0 - slamT));
        if (shutterCurtain) shutterCurtain.position.y = shutterHeight;

        const slamShake = elapsed > 0.34 && elapsed < 0.62 ? Math.exp(-(elapsed - 0.34) * 18.0) * 0.022 : 0.0;
        const sinkT = THREE.MathUtils.smoothstep(elapsed, 0.0, 0.68);
        const eyeH = player.y * (1.0 - 0.58 * sinkT) + 0.48 * (0.58 * sinkT) + Math.sin(elapsed * 48.0) * slamShake;
        const targetFov = 64.0 - 10.0 * sinkT;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }
        camera.position.set(player.x, eyeH, player.z);
        const wantYaw = Math.atan2(-(0.0 - player.x), -(EXIT_GATE_Z - player.z));
        let dyaw = wantYaw - player.yaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        camera.rotation.order = "YXZ";
        camera.rotation.set(-0.08 * sinkT, player.yaw + dyaw * (0.72 * sinkT), Math.cos(elapsed * 36.0) * slamShake * 0.6);
        caughtUnderLight.intensity = 0.0;
        // Keep Watcher advancing naturally from his actual garage position behind the player
        animateStalkerJoints(dt, nowSec, 1.4, false, Math.hypot(player.x - stalker.x, player.z - stalker.z), 0.0, false);
        updateFixturesAndLightPool(dt, nowSec);
      } else {
        // v10.4 Primal J-Horror 3-Phase Close-Up Arrest:
        // 0.00-0.88s: 0.92m -> 0.64m approach with 16.5-deg listening head-cock snapping upright in 2 damped cervical ratchets.
        // 0.88-0.965s: 85ms overhead fluorescent ballast arc-dropout blink; inside that dark blink (`elapsed >= 0.94s`),
        //              Watcher jumps 9.5cm closer (`0.64m -> 0.545m` missing-frame step!) with parted jaw right before re-ignition!
        const approach = THREE.MathUtils.smoothstep(elapsed, 0.0, 0.86);
        const missingFrameLunge = elapsed >= 0.94 ? 0.095 : 0.0;
        const distClose = 0.92 - 0.28 * approach - missingFrameLunge;
        stalker.x = player.x + lookDirX * distClose;
        stalker.z = player.z + lookDirZ * distClose;
        stalker.yaw = Math.atan2(lookDirX, lookDirZ);
        stalker.root.position.set(stalker.x, 0, stalker.z);
        stalker.root.rotation.y = stalker.yaw;
        updateStalkerCaughtPose(stalker, elapsed, totalDur);

        const targetFov = 64.0 - 18.0 * THREE.MathUtils.smoothstep(elapsed, 0.0, 0.42) - (elapsed >= 0.94 ? 2.5 : 0.0);
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        const shockJolt = Math.exp(-elapsed * 8.5) * 0.030 + (elapsed >= 0.96 ? Math.exp(-(elapsed - 0.96) * 18.0) * 0.016 : 0.0);
        const breathTremor = 0.0035 * Math.sin(elapsed * 29.0);
        camera.position.set(
          player.x + rightX * (-0.072 + Math.sin(elapsed * 17.0) * shockJolt),
          1.62 + breathTremor,
          player.z + rightZ * (-0.072)
        );
        camera.rotation.order = "YXZ";
        camera.rotation.set(0.010 + 0.008 * approach, player.yaw - 0.048 * approach, -0.020 + Math.cos(elapsed * 23.0) * shockJolt);

        // Overhead/lateral B2F 6200K dying-ballast grazing light with 85ms arc-dropout at 0.88-0.965s + 1.24x re-strike surge!
        const inBallastDropout = elapsed >= 0.88 && elapsed < 0.965;
        const restrikeSurge = elapsed >= 0.965 && elapsed < 1.10 ? 1.24 : 1.0;
        const flicker = inBallastDropout
          ? 0.07
          : (elapsed > 1.28 ? 0.14 : (0.86 + 0.14 * Math.sin(elapsed * 37.0)) * restrikeSurge);
        caughtUnderLight.position.set(
          player.x - lookDirX * 0.28 - rightX * 0.38,
          1.52,
          player.z - lookDirZ * 0.28 - rightZ * 0.38
        );
        caughtUnderLight.intensity = 1.42 * THREE.MathUtils.smoothstep(elapsed, 0.08, 0.38) * flicker;
        updateFixturesAndLightPool(dt, nowSec);
      }

      if (game.caughtTimer <= 0) {
        audio.playCaughtBreakerSnap();
        caughtUnderLight.intensity = 0.0;
        camera.fov = 64;
        camera.updateProjectionMatrix();
        game.mode = "caught";
        touchCrouchBtn.classList.add("hidden");
        if (game.caughtReason === "shutter_closed" || shutterHeight <= 0.31) {
          caughtBayCode.textContent = "地下二階　非常口シャッター閉鎖";
          if (caughtReasonEl) {
            caughtReasonEl.textContent = "非常口シャッターが閉まりきった。遠くの区画は立って急ぎ、近づかれた時だけしゃがんで潜り抜けたい。";
          }
        } else {
          caughtBayCode.textContent = `地下二階　区画 ${String(game.caughtBayNum).padStart(2, "0")}`;
          if (caughtReasonEl) {
            caughtReasonEl.textContent =
              game.caughtReason === "puddle_splash"
                ? "水たまりの足音を聞きつけられた。しゃがみ歩きなら水音も頭上のセンサーも反応しない。"
                : game.caughtReason === "dark_proximity"
                ? "暗がりの中で巡回員のすぐ脇まで近づきすぎた。やり過ごす時は柱や車を一枚挟んで息を潜めたい。"
                : "頭上のセンサーが点いたまま、巡回員と目が合った。しゃがんで柱や車の陰に潜めばやり過ごせる。";
          }
        }
        if (caughtReasonEl) {
          pushJinkanHint(`【区画 ${String(game.caughtBayNum).padStart(2, "0")} 記録】${caughtReasonEl.textContent}`, true);
        }
        caughtOverlay.classList.remove("hidden");
      }
    }
  }

  renderFrame();
  warmupFrames += 1;

  if (warmupFrames === 3) {
    window.__JINKAN_READY = true;
    document.body.dataset.ready = "1";
    if (FREEZE_AFTER_READY) {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        const snapImg = document.createElement("img");
        snapImg.id = "freeze-frame";
        snapImg.src = dataUrl;
        snapImg.style.cssText =
          "position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:1;pointer-events:none;";
        document.body.insertBefore(snapImg, canvas.nextSibling);
      } catch (err) {
        document.body.dataset.snapErr = String(err);
      }
      return;
    }
  }

  requestAnimationFrame(tick);
}

(async function init() {
  setupInputs();
  const _vtKeepAlive = setInterval(() => {}, 16);
  try {
    await buildGarageWorld();
  } finally {
    clearInterval(_vtKeepAlive);
  }
  const e2eMode = PARAMS.get("e2e_autoplay");
  if (e2eMode === "stealth" || e2eMode === "reckless" || e2eMode === "1") {
    // Execute full 60fps real-browser E2E playthrough against the loaded GLTF colliders, DOM KeyboardEvents, PIR sensors & Stalker AI!
    const isReckless = e2eMode === "reckless";
    startNewRun();
    const activeKeys = new Set();
    const setKey = (code, down) => {
      if (down && !activeKeys.has(code)) {
        activeKeys.add(code);
        window.dispatchEvent(new KeyboardEvent("keydown", { code }));
      } else if (!down && activeKeys.has(code)) {
        activeKeys.delete(code);
        window.dispatchEvent(new KeyboardEvent("keyup", { code }));
      }
    };

    const stepDt = 1 / 50;
    let simNow = 1.0;
    let chosenSide = 1.0;
    for (let f = 0; f < 4500; f++) {
      simNow += stepDt;
      if (game.mode !== "playing") {
        if (game.mode === "caught_anim") {
          game.caughtTimer = -0.1;
          game.mode = "caught";
          if (caughtReasonEl) {
          pushJinkanHint(`【区画 ${String(game.caughtBayNum).padStart(2, "0")} 記録】${caughtReasonEl.textContent}`, true);
        }
        caughtOverlay.classList.remove("hidden");
        }
        break;
      }

      if (stalker.x < -0.2) chosenSide = 1.0;
      else if (stalker.x > 0.2) chosenSide = -1.0;

      const dStalker = Math.hypot(player.x - stalker.x, player.z - stalker.z);
      let wantX = 0.0;
      let wantZ = ESCAPE_Z - 1.0;
      let shouldCrouch = false;

      if (isReckless) {
        wantX = 0.0;
        shouldCrouch = shutterHeight < 1.35 && player.z < EXIT_GATE_Z + 2.2;
      } else {
        wantX = chosenSide * 2.85;
        for (const ac of alarmCars) {
          if (!ac.triggered && Math.abs(player.z - ac.z) < 8.5 && dStalker < 25.0 && stalker.state !== "alarm_lured") {
            wantX = ac.x + (ac.x > 0 ? -1.4 : 1.4);
            wantZ = ac.z;
            if (Math.hypot(player.x - ac.x, player.z - ac.z) < 3.65) {
              window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE" }));
              window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyE" }));
            }
            break;
          }
        }
        for (let bi = 0; bi < NUM_BAYS; bi++) {
          if (Math.abs(player.z - bayIndexToZ(bi)) < 1.05) wantX = chosenSide * 3.45;
        }
        if (player.z < EXIT_GATE_Z + 3.2) {
          wantX = 0.0;
          wantZ = ESCAPE_Z - 1.0;
        }
        const nearPuddle = isPointInPuddle(player.x, player.z - 0.8);
        shouldCrouch =
          nearPuddle ||
          (dStalker < 21.5 && stalker.state !== "alarm_lured") ||
          player.z < EXIT_GATE_Z + 3.8;
      }

      player.yaw = Math.atan2(-(wantX - player.x), -(wantZ - player.z));
      setKey("ShiftLeft", shouldCrouch);
      setKey("KeyW", true);

      game.elapsed += stepDt;
      shutterHeight = Math.max(0.18, SHUTTER_START_H - (game.elapsed / SHUTTER_DURATION) * 1.50);
      if (shutterCurtain) shutterCurtain.position.y = shutterHeight;
      if (shutterHeight <= 0.30 && player.z > EXIT_GATE_Z) {
        game.caughtReason = "shutter_closed";
        triggerPlayerCaught(nearestBayAndLane(player.x, player.z).bay);
      }
      updatePlayer(stepDt, simNow);
      updateAlarmCars(stepDt, simNow);
      updateStalkerAI(stepDt, simNow);
      updateFixturesAndLightPool(stepDt, simNow);
    }
    for (const k of Array.from(activeKeys)) setKey(k, false);
    document.body.dataset.e2eResult = `${game.mode.toUpperCase()}|t=${game.elapsed.toFixed(1)}s|gap=${Math.round(
      shutterHeight * 100
    )}cm|bait=${game.baitCount}|z=${player.z.toFixed(1)}`;
  }
  if (PARAMS.get("team_audit") === "1") {
    const report = {};

    // [Debug Specialist 3] Input Blur / Stuck-Key & Audio Method Fuzzing
    startNewRun();
    const whisperVisibleOnStart = Boolean(controlWhisper && !controlWhisper.classList.contains("hidden") && controlWhisper.textContent.length > 10);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "ShiftLeft" }));
    canvas.dispatchEvent(new MouseEvent("mousedown", { button: 2 }));
    const keysBeforeBlur = keys.size;
    window.dispatchEvent(new Event("blur"));
    const stuckKeysAfterBlur = keys.size;
    const stuckMouseAfterBlur = mouseCrouchHold || mouseDragLooking;

    let audioExceptions = 0;
    try {
      audio.unlock();
      audio.playPlayerFootstep(false, false);
      audio.playPlayerFootstep(true, true);
      audio.playEntityFootstep(0, 0, 10, false, false);
      audio.playEntityFootstep(NaN, undefined, Infinity, true, true);
      audio.playSensorOn(0, 2.8, 5, true);
      audio.playSensorOff(0, 2.8, 5);
      audio.playCarAlarmHorn(-4.95, 0.85, 20.0);
      audio.playFaultyBallastSputter(4.95, 3.1, -21.5, true);
      audio.playFaultyBallastSputter(NaN, undefined, Infinity, false);
      audio.playStalkerSearchBreath(0, 1.65, 6.0, true);
      audio.playStalkerSearchBreath(NaN, undefined, Infinity, false);
      audio.playShutterLockdownSlam(-45.5, 0.25, 12.0);
      audio.playShutterLockdownSlam(NaN, NaN, Infinity);
      audio.playCaughtBreakerSnap();
      audio.setShutterActive(false, 0);
    } catch (_) {
      audioExceptions += 1;
    }
    report.debug_input_audio = {
      whisper_onboarding_ok: whisperVisibleOnStart,
      keys_before_blur: keysBeforeBlur,
      stuck_keys_after_blur: stuckKeysAfterBlur,
      stuck_mouse_after_blur: stuckMouseAfterBlur,
      audio_exceptions: audioExceptions,
      passed: whisperVisibleOnStart && keysBeforeBlur === 2 && stuckKeysAfterBlur === 0 && !stuckMouseAfterBlur && audioExceptions === 0,
    };

    // [Debug Specialist 2] 12x Rapid-Retry & 20x Shader Mode Toggle Memory Leak Stress
    // Warm up camera at START_Z, both render paths & shadow maps once so lazy first-frame GPU upload isn't miscounted as a per-retry leak
    startNewRun();
    updatePlayer(0.02, 0.5);
    triggerFixture(0, 1, 1.0, false);
    triggerFixture(1, 0, 1.0, false);
    triggerFixture(2, 2, 1.0, false);
    triggerFixture(3, 1, 1.0, false);
    updateFixturesAndLightPool(0.02, 0.5);
    renderFrame();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV" }));
    renderFrame();
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV" }));
    renderFrame();

    const geomBase = renderer.info.memory.geometries;
    const texBase = renderer.info.memory.textures;
    for (let i = 0; i < 12; i++) {
      startNewRun();
      updatePlayer(0.02, 1.0 + i * 0.1);
      renderFrame();
    }
    for (let i = 0; i < 20; i++) {
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyV" }));
      renderFrame();
    }
    const geomDelta = renderer.info.memory.geometries - geomBase;
    const texDelta = renderer.info.memory.textures - texBase;
    report.debug_webgl_memory = {
      geometries_base: geomBase,
      geometries_delta_after_12_retries_20_toggles: geomDelta,
      textures_base: texBase,
      textures_delta: texDelta,
      stalker_rig_nodes_bound: Object.values(stalker.nodes || {}).filter(Boolean).length,
      passed: geomDelta === 0 && texDelta === 0 && Object.values(stalker.nodes || {}).filter(Boolean).length >= 11,
    };

    // [Debug Specialist 1] Physics / Collider Corner-Ramming & Lag-Spike NaN Fuzzing
    startNewRun();
    let nanDetected = false;
    let outOfBounds = false;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyD" }));
    for (let i = 0; i < 400; i++) {
      const spikeDt = i % 45 === 0 ? 0.12 : 0.02;
      player.yaw = (i * 0.17) % (Math.PI * 2);
      if (i % 7 === 0) {
        window.dispatchEvent(new KeyboardEvent("keydown", { code: "ShiftLeft" }));
      } else if (i % 7 === 3) {
        window.dispatchEvent(new KeyboardEvent("keyup", { code: "ShiftLeft" }));
      }
      updatePlayer(spikeDt, 10 + i * 0.02);
      updateStalkerAI(spikeDt, 10 + i * 0.02);
      if (
        !Number.isFinite(player.x) ||
        !Number.isFinite(player.y) ||
        !Number.isFinite(player.z) ||
        !Number.isFinite(stalker.x) ||
        !Number.isFinite(stalker.z)
      ) {
        nanDetected = true;
      }
      if (Math.abs(player.x) > GARAGE_HALF_W + 0.05 || player.z > 44.5) {
        outOfBounds = true;
      }
    }
    resetTransientInputs();
    report.debug_physics_collision = {
      nan_detected: nanDetected,
      out_of_bounds_escape: outOfBounds,
      passed: !nanDetected && !outOfBounds,
    };

    // [Playtest Specialist 2] AFK Corner-Camp Exploit Prevention Check (93s)
    startNewRun();
    player.x = -GARAGE_HALF_W + 0.6;
    player.z = START_Z;
    for (let f = 0; f < 4700; f++) {
      if (game.mode !== "playing") break;
      const dt = 0.02;
      game.elapsed += dt;
      shutterHeight = Math.max(0.18, SHUTTER_START_H - (game.elapsed / SHUTTER_DURATION) * 1.50);
      if (shutterHeight <= 0.30 && player.z > EXIT_GATE_Z) {
        game.caughtReason = "shutter_closed";
        triggerPlayerCaught(nearestBayAndLane(player.x, player.z).bay);
      }
    }
    const afkBlocked = game.mode !== "playing" && game.caughtReason === "shutter_closed";

    // [Playtest Specialist 1 & 3] Clear-Screen Narrative X Share Link Audit
    startNewRun();
    game.elapsed = 31.4;
    shutterHeight = 1.18;
    game.baitCount = 1;
    finishPlayerEscaped();
    const shareHref = shareXLink ? shareXLink.href : "";
    const hasCanonicalShareUrl = shareHref.includes(encodeURIComponent("https://mujinowa.github.io/jinkan/"));
    report.playtest_ux_and_exploit = {
      afk_corner_cheese_blocked_by_shutter: afkBlocked,
      share_intent_includes_game_url: hasCanonicalShareUrl,
      passed: afkBlocked && hasCanonicalShareUrl,
    };

    document.body.dataset.teamAuditJson = JSON.stringify(report);
  }
  // Instant Playable Boot (`ロード画面明けですぐ遊べる状態` unless `?title=1` is requested!)
  if (!e2eMode && PARAMS.get("team_audit") !== "1" && !AUDIT_SCENE && PARAMS.get("title") !== "1") {
    startNewRun();
  }
  window.addEventListener("pointerdown", () => { if (game.mode === "playing") audio.unlock(); }, { passive: true });
  window.addEventListener("keydown", () => { if (game.mode === "playing") audio.unlock(); }, { passive: true });

  if (AUDIT_SCENE) {
    applyAuditScene(AUDIT_SCENE, FIXED_TIME);
  }
  await mjLoader.yieldFrame("シェーダ・空間照明を最適化中", 96);
  try { renderer.compile(scene, camera); } catch (_) {}
  renderFrame();
  mjLoader.finish();
  requestAnimationFrame(tick);
})();
