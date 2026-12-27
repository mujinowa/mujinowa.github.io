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
}
[
  "［非常口シャッター］最奥の緑色非常口シャッターは少しずつ降下します。遠方の安全区間は立って急ぎ、接近時のみしゃがんで潜り抜けましょう。",
  "［防犯ブザー車 08L / 05R / 02L］赤く点滅する車両の近くで E / 左クリック（スマホはベルアイコン）を押すと6.5秒間クラクションとハイビームで巡回影を陽動できます。",
  "［しゃがみ潜伏 Shift / C / 右下アイコン］立った歩行は頭上の人感センサーが点灯し、水たまりの飛沫音も響きます。しゃがみ移動ならセンサーも水音も抑えて柱・車両の陰に隠れられます。",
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

// --- Procedural PMREM Garage Reflection Environment (High-contrast cold ceiling tubes + emerald exit + crimson pinpoints) ---
function buildGarageEnvironment() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060a10);

  const stripMat = new THREE.MeshBasicMaterial({ color: 0xe6f2ff });
  for (const sx of [-4.8, 0, 4.8]) {
    for (const sz of [-9, 0, 9]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 2.8), stripMat);
      strip.position.set(sx, 3.2, sz);
      envScene.add(strip);
    }
  }
  const exitGlow = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.3, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x16dc80 })
  );
  exitGlow.position.set(0, 1.3, -14);
  envScene.add(exitGlow);

  const hydrantPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff1e2d })
  );
  hydrantPin.position.set(-3.2, 1.4, -4);
  envScene.add(hydrantPin);

  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 28),
    new THREE.MeshBasicMaterial({ color: 0x0b1018 })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -1.6;
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.035);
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

// JIS Phosphor Emerald Emergency Exit Sign & Stairwell Floodlight
const exitSignLight = new THREE.PointLight(0x16db80, 2.5, 16.0, 1.5);
exitSignLight.position.set(0, 2.55, EXIT_GATE_Z + 0.85);
scene.add(exitSignLight);

const exitStairLight = new THREE.SpotLight(0x16e886, 22.0, 34.0, Math.PI * 0.44, 0.55, 1.2);
exitStairLight.position.set(0, 1.65, EXIT_GATE_Z - 2.6);
exitStairLight.target.position.set(0, 0.0, EXIT_GATE_Z + 8.5);
exitStairLight.castShadow = true;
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
    floorArrowTex,
    puddleDecalTex,
    contactAoTex,
    drainGrateAlb,
    drainGrateNrm,
    wallWarnTex,
    floorNoParkTex,
    tireSkidTex,
    pillarGLB,
    wheelStopGLB,
    fixtureGLB,
    vanGLB,
    sedanGLB,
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
    loadTex("./assets/tex/pillar_concrete_albedo.jpg", true, 1, 2),
    loadTex("./assets/tex/pillar_concrete_normal.jpg", false, 1, 2),
    loadTex("./assets/tex/exit_sign.jpg", true, 1, 1),
    loadTex("./assets/tex/floor_arrow.png", true, 1, 1),
    loadTex("./assets/tex/puddle_decal.png", true, 1, 1),
    loadTex("./assets/tex/contact_ao.png", true, 1, 1),
    loadTex("./assets/tex/drain_grate_albedo.jpg", true, 1, 160),
    loadTex("./assets/tex/drain_grate_normal.jpg", false, 1, 160),
    loadTex("./assets/tex/wall_warning_decal.png", true, 1, 1),
    loadTex("./assets/tex/floor_no_parking.png", true, 1, 1),
    loadTex("./assets/tex/tire_skid_arc.png", true, 1, 1),
    loadGLB("./assets/models/pillar.glb"),
    loadGLB("./assets/models/wheel_stop.glb"),
    loadGLB("./assets/models/ceiling_fixture.glb"),
    loadGLB("./assets/models/parked_van.glb"),
    loadGLB("./assets/models/parked_sedan.glb"),
    loadGLB("./assets/models/exit_shutter_gate.glb"),
    loadGLB("./assets/models/stalker_entity.glb"),
    loadGLB("./assets/models/safety_barricade.glb"),
    loadGLB("./assets/models/safety_cone_single.glb"),
    loadGLB("./assets/models/pillar_clipboard.glb"),
    loadGLB("./assets/models/vending_kiosk.glb"),
    loadGLB("./assets/models/drain_pipe.glb"),
    loadGLB("./assets/models/vinyl_umbrella.glb"),
    loadGLB("./assets/models/crushed_can.glb"),
  ]);

  const pillarBandTexs = await Promise.all(
    Array.from({ length: NUM_BAYS }, (_, i) => {
      const num = String(10 - i).padStart(2, "0");
      return loadTex(`./assets/tex/pillar_${num}.jpg`, true, 1, 1);
    })
  );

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
        float wetField = swale + laneBias - (grain - 0.5) * 0.19;
        float dampHalo = smoothstep(0.38, 0.58, swale + laneBias + (aggMed - 0.5) * 0.14);
        float puddle   = smoothstep(0.55, 0.64, wetField);
        return vec3(dampHalo, puddle, grain);
      }
      ` +
      shader.fragmentShader
        .replace(
          "#include <roughnessmap_fragment>",
          `
          #include <roughnessmap_fragment>
          vec3 wgR = garWetnessAndGrain(vGarFloorWPos.xz);
          roughnessFactor = clamp(roughnessFactor * (0.86 + wgR.z * 0.26), 0.72, 0.98);
          roughnessFactor = mix(roughnessFactor, 0.38, wgR.x * 0.78);
          roughnessFactor = mix(roughnessFactor, 0.022, wgR.y);
          `
        )
        .replace(
          "#include <color_fragment>",
          `
          #include <color_fragment>
          vec3 wgC = garWetnessAndGrain(vGarFloorWPos.xz);
          // Multi-scale crushed asphalt aggregate grain + porous damp halo darkening + deep wet mirror film (cover_jinkan.jpg!)
          float grainContrast = 0.76 + wgC.z * 0.46;
          diffuseColor.rgb *= mix(grainContrast * 0.68, grainContrast * 0.40, wgC.x);
          diffuseColor.rgb *= mix(1.0, 0.48, wgC.y);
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
              gl_FragColor.rgb += (ambSlabRefl + tubeRefl) * pMaskS * fres;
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

  // 2) Proportionally UV-Mapped Poured Concrete Perimeter Walls
  const sideWallMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 33, 1),
    normalMap: cloneRepeat(concNrmBase, 33, 1),
    roughnessMap: cloneRepeat(concRghBase, 33, 1),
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
    map: cloneRepeat(concAlbBase, 5, 1),
    normalMap: cloneRepeat(concNrmBase, 5, 1),
    roughnessMap: cloneRepeat(concRghBase, 5, 1),
    roughness: 0.92,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, GARAGE_HEIGHT), endWallMat);
  backWall.position.set(0, GARAGE_HEIGHT * 0.5, 45.8);
  backWall.rotation.y = Math.PI;
  scene.add(backWall);

  // 3) Poured Form-Tie RC Ceiling Slab + Primary/Secondary Concrete Girders + Spiral Ducts + Red Sprinkler Piping + Cable Racks
  const ceilMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 6, 36),
    normalMap: cloneRepeat(concNrmBase, 6, 36),
    roughnessMap: cloneRepeat(concRghBase, 6, 36),
    color: 0x5c6674,
    roughness: 0.88,
    metalness: 0.04,
  });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, 106), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, GARAGE_HEIGHT, -1.0);
  scene.add(ceiling);

  const beamMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 5, 0.45),
    normalMap: cloneRepeat(concNrmBase, 5, 0.45),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: cloneRepeat(concRghBase, 5, 0.45),
    roughness: 0.86,
    color: 0x76808e,
  });
  const crossBeamGeo = new THREE.BoxGeometry(GARAGE_HALF_W * 2, 0.38, 0.48);
  for (let i = 0; i <= NUM_BAYS; i++) {
    const bz = 38.7 - i * BAY_SPACING + BAY_SPACING * 0.5;
    const beam = new THREE.Mesh(crossBeamGeo, beamMat);
    beam.position.set(0, GARAGE_HEIGHT - 0.19, bz);
    beam.castShadow = true;
    beam.receiveShadow = true;
    scene.add(beam);
  }

  const longBeamMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 28, 0.45),
    normalMap: cloneRepeat(concNrmBase, 28, 0.45),
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: cloneRepeat(concRghBase, 28, 0.45),
    roughness: 0.86,
    color: 0x6e7886,
  });
  const longBeamGeo = new THREE.BoxGeometry(0.54, 0.34, 98);
  for (const px of PILLAR_X) {
    const lb = new THREE.Mesh(longBeamGeo, longBeamMat);
    lb.position.set(px, GARAGE_HEIGHT - 0.17, -1.0);
    scene.add(lb);
  }

  // Galvanized Spiral Ventilation Ducts + Overhead Cable Ladder Racks + Crimson Fire-Sprinkler Piping!
  const ductMat = new THREE.MeshStandardMaterial({
    color: 0x76808e,
    roughness: 0.28,
    metalness: 0.86,
    envMapIntensity: 1.05,
  });
  const ductGeo = new THREE.CylinderGeometry(0.22, 0.22, 96, 16);
  ductGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.23, 0.015, 8, 18);
  for (const dx of [-6.25, 6.25]) {
    const duct = new THREE.Mesh(ductGeo, ductMat);
    duct.position.set(dx, GARAGE_HEIGHT - 0.44, -1.0);
    scene.add(duct);
    for (let rz = -42; rz <= 40; rz += 4.3) {
      const rg = new THREE.Mesh(ringGeo, ductMat);
      rg.position.set(dx, GARAGE_HEIGHT - 0.44, rz);
      scene.add(rg);
    }
  }

  // Overhead Red Fire-Sprinkler Main Pipes (`消火配管`) along x = +-1.48m
  const sprinklerMat = new THREE.MeshStandardMaterial({
    color: 0x7a121b,
    roughness: 0.32,
    metalness: 0.55,
    envMapIntensity: 1.1,
  });
  const mainPipeGeo = new THREE.CylinderGeometry(0.036, 0.036, 96, 12);
  mainPipeGeo.rotateX(Math.PI / 2);
  for (const sx of [-1.48, 1.48]) {
    const pipe = new THREE.Mesh(mainPipeGeo, sprinklerMat);
    pipe.position.set(sx, GARAGE_HEIGHT - 0.36, -1.0);
    scene.add(pipe);
  }

  // Galvanized Electrical Cable Tray (`ケーブルラック`) along x = 0.88m
  const rackRailGeo = new THREE.BoxGeometry(0.36, 0.035, 96);
  const cableRack = new THREE.Mesh(rackRailGeo, ductMat);
  cableRack.position.set(0.88, GARAGE_HEIGHT - 0.35, -1.0);
  scene.add(cableRack);

  // Upgraded B2F Architectural Relief: Perimeter Wheel-Guard Plinths, Electrical Distribution Panels, Sprinkler Heads & Overhead Zone Signs!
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

    const panelBodyMat = new THREE.MeshStandardMaterial({ color: 0x3b4654, roughness: 0.42, metalness: 0.68 });
    const brassHeadMat = new THREE.MeshStandardMaterial({ color: 0x9b8654, roughness: 0.34, metalness: 0.82 });
    const panelGeo = new THREE.BoxGeometry(0.16, 0.78, 0.56);
    const conduitGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.45, 8);
    for (const [bIdx, side] of [[0, -1], [2, 1], [4, -1], [6, 1], [8, -1]]) {
      const pz = bayIndexToZ(bIdx) - 1.25;
      const px = side * (GARAGE_HALF_W - 0.09);
      const box = new THREE.Mesh(panelGeo, panelBodyMat);
      box.position.set(px, 1.52, pz);
      const c1 = new THREE.Mesh(conduitGeo, ductMat);
      c1.position.set(px, 2.52, pz - 0.14);
      const c2 = new THREE.Mesh(conduitGeo, ductMat);
      c2.position.set(px, 2.52, pz + 0.14);
      scene.add(box, c1, c2);
    }

    const dropGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.11, 8);
    const headGeo = new THREE.CylinderGeometry(0.026, 0.014, 0.022, 10);
    for (let bi = 0; bi < NUM_BAYS; bi++) {
      const sz = bayIndexToZ(bi);
      for (const sx of [-1.48, 1.48]) {
        const dr = new THREE.Mesh(dropGeo, sprinklerMat);
        dr.position.set(sx, GARAGE_HEIGHT - 0.41, sz);
        const hd = new THREE.Mesh(headGeo, brassHeadMat);
        hd.position.set(sx, GARAGE_HEIGHT - 0.47, sz);
        scene.add(dr, hd);
      }
    }

    const makeZoneSignTex = (txtLeft, txtRight) => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 96;
      const g = c.getContext("2d");
      g.fillStyle = "#121a24";
      g.fillRect(0, 0, 512, 96);
      g.fillStyle = "#176946";
      g.fillRect(10, 10, 150, 76);
      g.strokeStyle = "#56687c";
      g.lineWidth = 3;
      g.strokeRect(4, 4, 504, 88);
      g.fillStyle = "#e6f5ee";
      g.font = 'bold 26px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
      g.fillText(txtLeft, 24, 58);
      g.fillStyle = "#cedbe8";
      g.font = 'bold 24px "Bahnschrift", "Hiragino Kaku Gothic ProN", sans-serif';
      g.fillText(txtRight, 182, 57);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8);
    for (const [bIdx, labelR] of [
      [1, "B2F 区画 09 - 07  直進"],
      [4, "B2F 区画 06 - 04  直進"],
      [7, "B2F 区画 03 - 01  非常階段"],
    ]) {
      const sz = bayIndexToZ(bIdx) + BAY_SPACING * 0.5;
      const sTex = makeZoneSignTex("非常口", labelR);
      const sMat = new THREE.MeshStandardMaterial({
        map: sTex,
        emissiveMap: sTex,
        emissive: new THREE.Color(0x9ab8d4),
        emissiveIntensity: 0.22,
        roughness: 0.38,
      });
      const signMesh = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.32, 0.06), sMat);
      signMesh.position.set(0, GARAGE_HEIGHT - 0.54, sz);
      const rL = new THREE.Mesh(rodGeo, ductMat);
      rL.position.set(-0.72, GARAGE_HEIGHT - 0.28, sz);
      const rR = new THREE.Mesh(rodGeo, ductMat);
      rR.position.set(0.72, GARAGE_HEIGHT - 0.28, sz);
      scene.add(signMesh, rL, rR);
    }
  }

  // 4) Parking Stall Lines & Directional Arrows
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b6,
    roughness: 0.84,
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

  const arrowMat = new THREE.MeshStandardMaterial({
    map: floorArrowTex,
    transparent: true,
    opacity: 0.68,
    roughness: 0.82,
    depthWrite: false,
  });
  const arrowGeo = new THREE.PlaneGeometry(1.35, 1.85);
  arrowGeo.rotateX(-Math.PI / 2);
  for (const bi of [1, 4, 7, 9]) {
    const ar = new THREE.Mesh(arrowGeo, arrowMat);
    ar.position.set(0, 0.005, bayIndexToZ(bi));
    ar.receiveShadow = true;
    scene.add(ar);
  }

  // 5) Weathered Form-Tie RC Concrete Pillars (`pillar.glb`) + Water Stains, Spalled Rebar Pocket, Smooth Chrome Curve Mirror & `消火栓` Stencil!
  const makeWeatheredPillarTexPair = () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 1024;
    const g = c.getContext("2d");
    g.fillStyle = "#6c7580";
    g.fillRect(0, 0, 512, 1024);

    let s = 884412;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

    // Poured concrete aggregate grain & subtle mottled trowel patches
    for (let i = 0; i < 14000; i++) {
      const x = Math.floor(rnd() * 512);
      const y = Math.floor(rnd() * 1024);
      const v = 74 + Math.floor(rnd() * 64);
      const sz = rnd() > 0.75 ? 3 : 2;
      g.fillStyle = `rgba(${v},${v + 4},${v + 9},0.48)`;
      g.fillRect(x, y, sz, sz);
    }
    // Horizontal plywood form-board seams & soft organic damp concrete mottling (`cover_jinkan.jpg` raw RC concrete finish, zero barcode stripes!)
    g.strokeStyle = "rgba(32, 38, 46, 0.42)";
    g.lineWidth = 2;
    for (const sy of [180, 360, 540, 720, 880]) {
      g.beginPath();
      g.moveTo(0, sy);
      g.lineTo(512, sy);
      g.stroke();
    }
    for (let k = 0; k < 34; k++) {
      const cx = Math.floor(rnd() * 512);
      const cy = Math.floor(rnd() * 1024);
      const rx = 28 + Math.floor(rnd() * 68);
      const ry = 48 + Math.floor(rnd() * 120);
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      const dark = rnd() > 0.35;
      gr.addColorStop(0.0, dark ? "rgba(26, 32, 40, 0.22)" : "rgba(134, 144, 156, 0.16)");
      gr.addColorStop(1.0, "rgba(26, 32, 40, 0.0)");
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
    // Form-tie cone holes with soft feathered moisture tails
    for (const ty of [120, 270, 450, 630, 800]) {
      for (const tx of [96, 256, 416]) {
        const tail = g.createLinearGradient(tx, ty + 4, tx, ty + 78);
        tail.addColorStop(0.0, "rgba(24, 30, 38, 0.30)");
        tail.addColorStop(1.0, "rgba(24, 30, 38, 0.0)");
        g.fillStyle = tail;
        g.beginPath();
        g.ellipse(tx, ty + 38, 7, 36, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#1c222b";
        g.beginPath();
        g.arc(tx, ty, 6.5, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(150, 162, 176, 0.28)";
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(tx, ty, 8.0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    // Capillary groundwater damp darkening near pillar base (`y > 830`)
    const baseGr = g.createLinearGradient(0, 820, 0, 1024);
    baseGr.addColorStop(0.0, "rgba(16, 21, 28, 0.0)");
    baseGr.addColorStop(1.0, "rgba(14, 18, 25, 0.62)");
    g.fillStyle = baseGr;
    g.fillRect(0, 820, 512, 204);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  };

  // Ensure box-projected metric UVs on `PillarShaft` & `PillarCap` so concrete grain & tie-holes never stretch or collapse!
  const applyBoxProjectedUVs = (geom, scaleU = 1.25, scaleV = 0.34) => {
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

  const makeHydrantStencilTex = () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 256, 128);
    g.fillStyle = "rgba(236, 242, 248, 0.92)";
    g.font = 'bold 46px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    g.textAlign = "center";
    g.fillText("消 火 栓", 128, 78);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const hydrantLabelMat = new THREE.MeshStandardMaterial({
    map: makeHydrantStencilTex(),
    transparent: true,
    roughness: 0.45,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const weatheredPillarTex = makeWeatheredPillarTexPair();
  const pillarConcMat = new THREE.MeshStandardMaterial({
    map: weatheredPillarTex,
    normalMap: cloneRepeat(concNrmBase, 1.5, 2.5),
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: cloneRepeat(concRghBase, 1.5, 2.5),
    roughness: 0.88,
    metalness: 0.04,
    color: 0xb0bac6,
    envMapIntensity: 0.72,
    vertexColors: true,
  });
  const convexMirrorPhysMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8dcf0,
    metalness: 0.96,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.6,
  });
  const spalledPocketMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 2, 2),
    normalMap: cloneRepeat(concNrmBase, 2, 2),
    color: 0x262d36,
    roughness: 0.96,
  });
  const pillarAoGeo = new THREE.PlaneGeometry(1.75, 1.75);
  pillarAoGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < NUM_BAYS; i++) {
    const pz = bayIndexToZ(i);
    const bandMat = new THREE.MeshStandardMaterial({
      map: pillarBandTexs[i],
      normalMap: cloneRepeat(concNrmBase, 2, 0.8),
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0x7c8692,
      roughness: 0.88,
      metalness: 0.03,
      transparent: true,
      opacity: 0.84,
    });
    const bandGeo = new THREE.BoxGeometry(0.784, 0.56, 0.784);

    for (const px of PILLAR_X) {
      const pClone = pillarGLB.scene.clone(true);
      pClone.position.set(px, 0, pz);
      pClone.rotation.y = px < 0 ? Math.PI : 0;
      pClone.traverse((ch) => {
        if (ch.name === "FireHydrantAssembly") {
          ch.visible = i % 2 === 0 && px < 0;
        } else if (ch.name === "CurveMirrorAssembly") {
          // Only mount compact corner safety mirror at far exit corner bay (i === 9), NEVER an oversized sphere on foreground pillars!
          ch.visible = i === 9 && px > 0;
          if (ch.visible) ch.scale.setScalar(0.62);
        }
        if (ch.isMesh) {
          ch.castShadow = true;
          ch.receiveShadow = true;
          if (ch.name.includes("PillarShaft") || ch.name.includes("PillarCap") || ch.name.includes("PillarPlinth")) {
            applyBoxProjectedUVs(ch.geometry);
            ch.material = pillarConcMat;
          } else if (ch.name.includes("Mirror_ConvexLens")) {
            smoothNormalsByPosition(ch.geometry);
            ch.material = convexMirrorPhysMat;
          } else {
            ch.material = ch.material.clone();
            applyVertexAOIfPresent(ch);
          }
        }
      });
      // NOTE: `pillar.glb` already contains the Boolean-carved recessed spall pocket & 3D D19 rusty rebar bars!
      scene.add(pClone);

      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.set(px, 1.66, pz);
      band.receiveShadow = true;
      scene.add(band);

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

  // 6) 30 Overhead PIR Fluorescent Fixtures + Custom GLSL Volumetric Tyndall Light Beams & Floor Pools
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

  // Shared 3D Galvanized Wire Protective Cage (`ワイヤーガード` matching `01_jinkan_target_and_props_ref.jpg` top-center 1:1!)
  const wireCageProto = (() => {
    const grp = new THREE.Group();
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0x9aa6b4,
      roughness: 0.30,
      metalness: 0.88,
      envMapIntensity: 1.25,
    });
    const chassisReflectorMat = new THREE.MeshStandardMaterial({
      color: 0x7d8896,
      roughness: 0.38,
      metalness: 0.72,
    });
    // White-gray enameled steel reflector trough + ceiling hanger brackets
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 1.34), chassisReflectorMat);
    trough.position.set(0, -0.025, 0);
    grp.add(trough);
    for (const bz of [-0.52, 0.52]) {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.04), wireMat);
      brk.position.set(0, 0.015, bz);
      grp.add(brk);
    }
    // 4 longitudinal wire rails (`L = 1.36m`)
    const longWireGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 1.36, 6).rotateX(Math.PI * 0.5);
    for (const [wx, wy] of [[-0.145, -0.055], [0.145, -0.055], [-0.115, -0.132], [0.115, -0.132]]) {
      const lw = new THREE.Mesh(longWireGeo, wireMat);
      lw.position.set(wx, wy, 0);
      grp.add(lw);
    }
    // 8 transverse U-shaped wire guard ribs wrapping around the twin fluorescent tubes
    const sideDropGeo = new THREE.CylinderGeometry(0.0030, 0.0030, 0.088, 6);
    const botCrossGeo = new THREE.CylinderGeometry(0.0030, 0.0030, 0.24, 6).rotateZ(Math.PI * 0.5);
    for (let ri = 0; ri < 8; ri++) {
      const rz = -0.63 + (ri / 7) * 1.26;
      const dL = new THREE.Mesh(sideDropGeo, wireMat);
      dL.position.set(-0.13, -0.092, rz);
      dL.rotation.z = 0.22;
      const dR = new THREE.Mesh(sideDropGeo, wireMat);
      dR.position.set(0.13, -0.092, rz);
      dR.rotation.z = -0.22;
      const bc = new THREE.Mesh(botCrossGeo, wireMat);
      bc.position.set(0, -0.134, rz);
      grp.add(dL, dR, bc);
    }
    return grp;
  })();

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

  // 7) Exit Concrete Bulkhead, Descending Shutter & Crisp JIS 非常口 Lightbox
  const exitGroup = shutterGLB.scene;
  exitGroup.position.set(0, 0, EXIT_GATE_Z);
  exitGroup.traverse((ch) => {
    if (ch.isMesh) {
      ch.castShadow = true;
      ch.receiveShadow = true;
      ch.material = ch.material.clone();
      applyVertexAOIfPresent(ch);
    }
    if (ch.name === "ShutterCurtain") {
      shutterCurtain = ch;
    }
  });
  scene.add(exitGroup);

  const flankWallMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 1.6, 1),
    normalMap: cloneRepeat(concNrmBase, 1.6, 1),
    roughnessMap: cloneRepeat(concRghBase, 1.6, 1),
    roughness: 0.90,
  });
  const flankGeo = new THREE.BoxGeometry(5.2, GARAGE_HEIGHT, 0.55);
  for (const fx of [-5.4, 5.4]) {
    const fw = new THREE.Mesh(flankGeo, flankWallMat);
    fw.position.set(fx, GARAGE_HEIGHT * 0.5, EXIT_GATE_Z);
    scene.add(fw);
  }
  colliders.push(
    { minX: -8.0, maxX: -1.78, minZ: EXIT_GATE_Z - 0.4, maxZ: EXIT_GATE_Z + 0.4, height: 3.2, blocksSight: true },
    { minX: 1.78, maxX: 8.0, minZ: EXIT_GATE_Z - 0.4, maxZ: EXIT_GATE_Z + 0.4, height: 3.2, blocksSight: true }
  );

  const signMat = new THREE.MeshStandardMaterial({
    map: exitSignTex,
    emissiveMap: exitSignTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.62,
    roughness: 0.28,
  });
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.54, 0.10), signMat);
  signBox.position.set(0, 2.74, EXIT_GATE_Z + 0.28);
  scene.add(signBox);

  const stairRoom = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.2, 5.0),
    new THREE.MeshStandardMaterial({ color: 0x354249, roughness: 0.85, side: THREE.BackSide })
  );
  stairRoom.position.set(0, 1.6, EXIT_GATE_Z - 2.5);
  scene.add(stairRoom);

  // 8) 16 Parked Side-Stall Vehicles (Cover in EVERY Bay 10..01!) + 3 Security Alarm Cars + Clearcoat PBR + Contact AO!
  const carPlacements = [
    { bay: 0, lane: 0, kind: "sedan", yaw: 0, alarm: false, tint: 0x566170 },
    { bay: 1, lane: 2, kind: "van", yaw: Math.PI, alarm: false, tint: 0x2e3744 },
    { bay: 2, lane: 0, kind: "sedan", yaw: Math.PI, alarm: true, tint: 0x626e7f },  // Alarm Car #1: Bay 08 Left
    { bay: 2, lane: 2, kind: "van", yaw: 0, alarm: false, tint: 0x414b59 },
    { bay: 3, lane: 0, kind: "sedan", yaw: Math.PI, alarm: false, tint: 0x505b6a },
    { bay: 3, lane: 2, kind: "van", yaw: Math.PI, alarm: false, tint: 0x2b3340 },
    { bay: 4, lane: 0, kind: "sedan", yaw: 0, alarm: false, tint: 0x475261 },
    { bay: 4, lane: 2, kind: "sedan", yaw: 0, alarm: false, tint: 0x545f6e },
    { bay: 5, lane: 0, kind: "van", yaw: 0, alarm: false, tint: 0x36404f },
    { bay: 5, lane: 2, kind: "van", yaw: 0, alarm: true, tint: 0x4d596b },          // Alarm Car #2: Bay 05 Right
    { bay: 6, lane: 0, kind: "sedan", yaw: 0, alarm: false, tint: 0x434d5b },
    { bay: 6, lane: 2, kind: "sedan", yaw: Math.PI, alarm: false, tint: 0x647080 },
    { bay: 7, lane: 0, kind: "sedan", yaw: 0, alarm: false, tint: 0x4a5463 },
    { bay: 8, lane: 0, kind: "van", yaw: Math.PI, alarm: true, tint: 0x394454 },    // Alarm Car #3: Bay 02 Left
    { bay: 8, lane: 2, kind: "sedan", yaw: 0, alarm: false, tint: 0x515c6b },
    { bay: 9, lane: 2, kind: "sedan", yaw: 0, alarm: false, tint: 0x586372 },
  ];

  const carAoGeo = new THREE.PlaneGeometry(2.65, 5.55);
  carAoGeo.rotateX(-Math.PI / 2);

  for (const cp of carPlacements) {
    const cx = LANE_X[cp.lane];
    const cz = bayIndexToZ(cp.bay);
    const srcGLB = cp.kind === "van" ? vanGLB : sedanGLB;
    const car = srcGLB.scene.clone(true);
    car.position.set(cx, 0, cz);
    car.rotation.y = cp.yaw;

    const headlamps = [];
    car.traverse((ch) => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
        if (ch.material) {
          const oldMat = ch.material;
          if (oldMat.name && oldMat.name.includes("BodyPaint")) {
            ch.material = new THREE.MeshPhysicalMaterial({
              color: cp.tint,
              roughness: 0.20,
              metalness: 0.72,
              clearcoat: 0.88,
              clearcoatRoughness: 0.12,
              envMapIntensity: 1.35,
              vertexColors: Boolean(ch.geometry.attributes.color),
            });
          } else if (oldMat.name && oldMat.name.includes("DarkGlass")) {
            ch.material = new THREE.MeshPhysicalMaterial({
              color: 0x0b121c,
              roughness: 0.04,
              metalness: 0.18,
              clearcoat: 1.0,
              clearcoatRoughness: 0.04,
              transparent: true,
              opacity: 0.74,
              depthWrite: false,
              envMapIntensity: 1.85,
            });
          } else {
            ch.material = oldMat.clone();
            ch.material.envMapIntensity = 1.2;
            applyVertexAOIfPresent(ch);
          }
        }
        if (ch.name.startsWith("HeadlampMesh")) {
          ch.material.emissive = new THREE.Color(0xf0f8ff);
          ch.material.emissiveIntensity = 0.0;
          headlamps.push(ch);
        }
      }
    });
    scene.add(car);

    const cAo = new THREE.Mesh(carAoGeo, contactAoMat);
    cAo.position.set(cx, 0.003, cz);
    scene.add(cAo);

    const ws = wheelStopGLB.scene.clone(true);
    const backOffset = cp.yaw === 0 ? 2.45 : -2.45;
    ws.position.set(cx, 0, cz + backOffset);
    ws.rotation.y = cp.yaw;
    scene.add(ws);

    colliders.push({
      minX: cx - 0.96,
      maxX: cx + 0.96,
      minZ: cz - 2.38,
      maxZ: cz + 2.38,
      height: cp.kind === "van" ? 1.92 : 1.38,
      blocksSight: true,
    });

    if (cp.alarm) {
      const ledMat = new THREE.MeshBasicMaterial({ color: 0xff2236 });
      const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), ledMat);
      const frontSign = cp.yaw === 0 ? -1 : 1;
      ledMesh.position.set(cx + (cx < 0 ? 0.42 : -0.42), cp.kind === "van" ? 1.24 : 1.02, cz + frontSign * 0.92);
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

      // Diegetic Guard Inspection Marker Cone next to each Security Alarm Car (`08L / 05R / 02L`, matches patrol_clipboard_10.jpg!)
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

  // 8-B) v2.2 High-Density Japanese B2F Infrastructure & Diegetic Law Clutter (`MAP_CLUTTER_SPEC_02.md`)
  // (a) Diegetic Patrol Inspection Clipboards mounted on Bay 10 Right Pillar (start bay!) & Bay 06 Left Pillar
  for (const [cbX, cbBay] of [
    [PILLAR_X[1], 0],
    [PILLAR_X[0], 4],
  ]) {
    const cb = clipboardGLB.scene.clone(true);
    cb.position.set(cbX, 1.44, bayIndexToZ(cbBay) + 0.44);
    cb.rotation.y = Math.PI; // Blender +Y -> Three.js -Z; rotate PI so paper faces +Z toward approaching player!
    scene.add(cb);
  }

  // (b) West-Wall Recessed Drink Vending Machine (24 cans) + Parking Pre-Payment Kiosk at Bay 09 Alcove
  const kiosk = vendingGLB.scene.clone(true);
  const kioskZ = bayIndexToZ(1) + 3.8;
  kiosk.position.set(-GARAGE_HALF_W + 0.48, 0, kioskZ);
  kiosk.rotation.y = -Math.PI / 2; // Face +X into garage
  kiosk.traverse((kc) => {
    if (kc.isMesh) {
      kc.castShadow = true;
      kc.receiveShadow = true;
    }
  });
  scene.add(kiosk);
  const kioskGlow = new THREE.PointLight(0xd8ecff, 1.35, 6.8, 1.6);
  kioskGlow.position.set(-GARAGE_HALF_W + 1.25, 1.38, kioskZ);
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
    scene.add(dp);
  }

  for (const [ux, uz, uTiltZ] of [
    [-GARAGE_HALF_W + 0.72, kioskZ - 0.92, -0.16],
    [PILLAR_X[1] + 0.36, bayIndexToZ(5) + 0.38, 0.15],
  ]) {
    const umb = umbrellaGLB.scene.clone(true);
    umb.position.set(ux, 0, uz);
    umb.rotation.z = uTiltZ;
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
    scene.add(canObj);
  }

  // (e) Weathered Wall Speed/Pipe Warning Signs, Floor No-Parking Stencils & Curved Tire-Entry Skid Marks
  const wallDecalMat = new THREE.MeshBasicMaterial({
    map: wallWarnTex,
    transparent: true,
    opacity: 0.82,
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
    scene.add(wm);
  }

  const noParkMat = new THREE.MeshBasicMaterial({
    map: floorNoParkTex,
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
    scene.add(npm);
  }

  const skidMat = new THREE.MeshBasicMaterial({
    map: tireSkidTex,
    transparent: true,
    opacity: 0.65,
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

  // 10) Primal Close-Up Horror v4.3 B2F_WATCHER (`stalker_entity.glb`) — Preserving 2048x2048 PBR Albedo/Normal/Roughness Maps!
  const entityModel = stalkerGLB.scene;
  entityModel.traverse((ch) => {
    if (ch.isMesh && ch.material) {
      ch.castShadow = true;
      ch.receiveShadow = true;
      const oldMat = ch.material;
      const mName = oldMat.name || "";
      const hasVC = Boolean(ch.geometry.attributes.color);
      const texMaps = {
        map: oldMat.map || null,
        normalMap: oldMat.normalMap || null,
        roughnessMap: oldMat.roughnessMap || null,
        vertexColors: hasVC,
      };
      if (mName.includes("WetPVCCape")) {
        ch.material = new THREE.MeshPhysicalMaterial({
          ...texMaps,
          color: oldMat.map ? 0xffffff : 0x101620,
          roughness: oldMat.roughnessMap ? 1.0 : 0.26,
          metalness: 0.03,
          clearcoat: 0.58,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.35,
        });
      } else if (mName.includes("PatrolIDBadge")) {
        ch.material = new THREE.MeshPhysicalMaterial({
          ...texMaps,
          color: 0xdce8f4,
          roughness: oldMat.roughnessMap ? 1.0 : 0.20,
          metalness: 0.02,
          clearcoat: 0.85,
          clearcoatRoughness: 0.12,
          envMapIntensity: 1.4,
        });
      } else if (mName.includes("CoolSilverTape")) {
        ch.material = new THREE.MeshPhysicalMaterial({
          ...texMaps,
          color: oldMat.map ? 0xffffff : 0x5c6878,
          roughness: oldMat.roughnessMap ? 1.0 : 0.16,
          metalness: 0.45,
          clearcoat: 0.42,
          envMapIntensity: 1.95,
        });
      } else if (mName.includes("SafetyBootRubber")) {
        ch.material = new THREE.MeshPhysicalMaterial({
          color: 0x0a0e14,
          roughness: 0.22,
          metalness: 0.03,
          clearcoat: 0.65,
          envMapIntensity: 1.4,
          vertexColors: hasVC,
        });
      } else if (mName.includes("CorneaWetGlint") || mName.includes("LeftCataractEye")) {
        ch.material = oldMat.clone();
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
  audio.playCarAlarmHorn(ac.x, 0.85, ac.z);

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
        hl.material.emissiveIntensity = flashOn ? 7.5 : 0.15;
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
        audio.playCarAlarmHorn(ac.x, 0.85, ac.z);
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
  stalker.state = "investigate";
  stalker.targetX = tx;
  stalker.targetZ = tz;
  stalker.waitTimer = isPuddle ? 2.0 : 1.8;
  stalker.stuckTimer = 0;
  if (isPuddle) game.caughtReason = "puddle_splash";
}

function animateStalkerJoints(dt, nowSec, movingSpeed, isHunting, distToPlayer = 9.0) {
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
    distToPlayer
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

  let actualMoveSpd = 0;
  if (dist > 0.55) {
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

  stalker.root.position.set(stalker.x, 0, stalker.z);
  stalker.root.rotation.y = stalker.yaw;
  animateStalkerJoints(dt, nowSec, actualMoveSpd, isHunting, distToPlayer);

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
    controlWhisper.textContent = "しゃがみ移動で人感センサー・水音を回避（電球アイコン［H］でヒント履歴）";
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
  game.caughtDuration = 1.42;
  game.caughtTimer = 1.42;
  game.caughtBayNum = bayNumberFromIndex(bayIdx);

  if (controlWhisper) controlWhisper.classList.add("hidden");
  if (jinkanTopBar) jinkanTopBar.classList.add("hidden");
  if (jinkanTouchLayer) jinkanTouchLayer.classList.add("hidden");
  const cell = nearestBayAndLane(player.x, player.z);
  triggerFixture(cell.bay, cell.lane, 2.2, true);
  audio.playCaughtCloseUpFoley();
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
    triggerFixture(3, 1, 2.5, false);
    stalker.x = 0.0;
    stalker.z = player.z - 0.80;
    stalker.yaw = Math.PI;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    updateStalkerCaughtPose(stalker, 0.92, 1.42);
    camera.fov = 50;
    camera.updateProjectionMatrix();
    // Asymmetric off-axis framing (T2 / Ningen Kowai negative-space garage depth + 72-deg lateral steel-blue half-light!)
    camera.position.set(player.x - 0.072, 1.62, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(0.014, -0.048, -0.020);
    caughtUnderLight.position.set(player.x - 0.58, 1.92, player.z - 0.46);
    caughtUnderLight.intensity = 0.56;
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

  if (!AUDIT_SCENE) {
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

      // Phase 1->2: Smoothly loom inward from 0.96m -> 0.78m so full hooded visor, cataract eye, teeth & B2F ID badge frame cleanly!
      const approach = THREE.MathUtils.smoothstep(elapsed, 0.0, 0.88);
      const distClose = 0.96 - 0.18 * approach;
      stalker.x = player.x + lookDirX * distClose;
      stalker.z = player.z + lookDirZ * distClose;
      stalker.yaw = Math.atan2(lookDirX, lookDirZ);
      stalker.root.position.set(stalker.x, 0, stalker.z);
      stalker.root.rotation.y = stalker.yaw;
      updateStalkerCaughtPose(stalker, elapsed, totalDur);

      const targetFov = 64.0 - 14.0 * THREE.MathUtils.smoothstep(elapsed, 0.0, 0.34);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }

      const shockJolt = Math.exp(-elapsed * 8.5) * 0.030;
      const breathTremor = 0.0035 * Math.sin(elapsed * 29.0);
      camera.position.set(
        player.x + rightX * (-0.072 + Math.sin(elapsed * 17.0) * shockJolt),
        1.62 + breathTremor,
        player.z + rightZ * (-0.072)
      );
      camera.rotation.order = "YXZ";
      camera.rotation.set(0.010 + 0.008 * approach, player.yaw - 0.048 * approach, -0.020 + Math.cos(elapsed * 23.0) * shockJolt);

      // T2 6200K steel-blue 72-deg lateral-high grazing key light (14:1 half-light: plunges right socket & throat into deep shadow while cutting out left cataract eye, wet teeth & B2F ID badge!)
      const flicker = elapsed > 1.24 ? 0.15 : 0.86 + 0.14 * Math.sin(elapsed * 37.0);
      caughtUnderLight.position.set(
        player.x + lookDirX * 0.46 - rightX * 0.58,
        1.92,
        player.z + lookDirZ * 0.46 - rightZ * 0.58
      );
      caughtUnderLight.intensity = 0.56 * THREE.MathUtils.smoothstep(elapsed, 0.08, 0.38) * flicker;
      updateFixturesAndLightPool(dt, nowSec);

      if (game.caughtTimer <= 0) {
        audio.playCaughtBreakerSnap();
        caughtUnderLight.intensity = 0.0;
        camera.fov = 64;
        camera.updateProjectionMatrix();
        game.mode = "caught";
        touchCrouchBtn.classList.add("hidden");
        if (game.caughtReason === "shutter_closed" || shutterHeight <= 0.31) {
          caughtBayCode.textContent = "地下2階　非常口シャッター閉鎖";
          if (caughtReasonEl) {
            caughtReasonEl.textContent = "遠方の安全区間は立って急ぎ、接近時のみしゃがんで潜り抜けろ";
          }
        } else {
          caughtBayCode.textContent = `地下2階　区画 ${String(game.caughtBayNum).padStart(2, "0")}`;
          if (caughtReasonEl) {
            caughtReasonEl.textContent =
              game.caughtReason === "puddle_splash"
                ? "水たまりの飛沫音を探知された ／ しゃがみ移動なら水音もセンサーも抑えられる"
                : "センサー点灯中に視認された ／ しゃがみ移動と柱・車両の死角、防犯ブザー車（E）を使え";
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
