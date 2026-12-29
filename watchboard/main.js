// NIGHT WATCHBOARD (深夜守衛盤 — B1F防災センター —) v1.0 Playable Vertical Slice
// Studio: ムジノワ (mujinowa)
// 100% Diegetic 3D 1-Desk Console: 3 Live WebGLRenderTarget CRT Sub-Cameras + Cold-Phosphor Scanline GLSL
// + 3D Raycast Rotary Knob, 6 Articulated Fire-Shutter Toggle Levers (2-Shutter Breaker Cap),
// Liftable Black Telephone Handset + Bandpass Foley Deduction, and Team A/B Low-Poly Bayer Dither Toggle.

import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { initMujinowaLoader } from "../vendor/mujinowa_loader.js";
import { WatchboardAudioEngine } from "./audio.js";

const mjLoader = initMujinowaLoader(THREE, "B1F 監視盤・映像回線を読み込み中");

const PARAMS = new URLSearchParams(window.location.search);
const AUDIT_MODE = PARAMS.get("audit") || "";
const FREEZE_FRAME = PARAMS.get("freeze") === "1";

const canvas = document.getElementById("stage");
const focusLabel = document.getElementById("focus-label");
const phoneTranscript = document.getElementById("phone-transcript");
const phoneToast = document.getElementById("phone-toast");
const wbTopBar = document.getElementById("wb-top-bar");
const wbCallBadge = document.getElementById("wb-call-badge");
const wbPowerBadge = document.getElementById("wb-power-badge");
const wbCamRange = document.getElementById("wb-cam-range");
const btnHintLog = document.getElementById("btn-hint-log");
const hintUnreadDot = document.getElementById("hint-unread-dot");
const hintDrawer = document.getElementById("hint-drawer");
const btnCloseHints = document.getElementById("btn-close-hints");
const hintLogList = document.getElementById("hint-log-list");
const wbHudStyleBtn = document.getElementById("wb-hud-style-btn");
const wbShutterPills = Array.from(document.querySelectorAll(".wb-shutter-pill"));
const quickActionsStrip = document.getElementById("console-quick-actions");
const qaPhoneBtn = document.getElementById("qa-phone-btn");
const qaCamBtn = document.getElementById("qa-cam-btn");
const qaConfirmBtn = document.getElementById("qa-confirm-btn");

const wbHints = [];
let wbHintsOpen = false;
let phoneToastTimer = null;
function pushWbHint(text, markUnread = true) {
  if (!text || wbHints.includes(text)) return;
  wbHints.unshift(text);
  if (hintLogList) {
    const li = document.createElement("li");
    li.textContent = text;
    hintLogList.prepend(li);
  }
  if (markUnread && !wbHintsOpen && hintUnreadDot) {
    hintUnreadDot.classList.remove("hidden");
  }
}
function toggleWbHints(forceOpen = null) {
  wbHintsOpen = forceOpen !== null ? forceOpen : !wbHintsOpen;
  if (hintDrawer) hintDrawer.classList.toggle("hidden", !wbHintsOpen);
  if (btnHintLog) btnHintLog.classList.toggle("active-mode", wbHintsOpen);
  if (wbHintsOpen && hintUnreadDot) hintUnreadDot.classList.add("hidden");
}
[
  "【原則三】正常に天井人感灯が点灯し、申告区画と映像・呼吸音が一致する作業員の区画は開放したままチェック確定で退避させます。",
  "【原則二】電話の申告区画と、監視映像・盤面センサー反応区画が食い違う位置偽装は、実際に潜んでいる反応区画のレバーを閉鎖します。",
  "【原則一】天井人感灯が消灯したまま動く影（自販機光のみ等）は異形です。該当区画のシャッター（下ドック 1〜6 または3Dレバー）を閉鎖して確定（同時閉鎖2区画まで）。",
].forEach((h) => pushWbHint(h, false));
if (phoneToast) {
  phoneToast.addEventListener("click", () => phoneToast.classList.add("hidden"));
}
const titleOverlay = document.getElementById("title-overlay");
const breachOverlay = document.getElementById("breach-overlay");
const clearOverlay = document.getElementById("clear-overlay");
const breachReasonEl = document.getElementById("breach-reason");
const styleToggleBtn = document.getElementById("style-toggle-btn");
const recSavedEl = document.getElementById("rec-saved");
const recIsolatedEl = document.getElementById("rec-isolated");
const recPowerEl = document.getElementById("rec-power");
const shareXLink = document.getElementById("share-x-link");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: Boolean(AUDIT_MODE || FREEZE_FRAME),
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.26;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const audio = new WatchboardAudioEngine();
let renderStyle = PARAMS.get("style") === "lowpoly" ? "lowpoly" : "midpoly";

// --- Team A Low-Poly Bayer 4x4 Ordered Dithering Post-Process ---
let lowPolyRT = null;
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const lowPolyMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    float bayer4(vec2 p) {
      ivec2 ip = ivec2(mod(p, 4.0));
      int idx = ip.y * 4 + ip.x;
      if (idx == 0) return 0.0/16.0;  if (idx == 1) return 8.0/16.0;  if (idx == 2) return 2.0/16.0;  if (idx == 3) return 10.0/16.0;
      if (idx == 4) return 12.0/16.0; if (idx == 5) return 4.0/16.0;  if (idx == 6) return 14.0/16.0; if (idx == 7) return 6.0/16.0;
      if (idx == 8) return 3.0/16.0;  if (idx == 9) return 11.0/16.0; if (idx == 10) return 1.0/16.0; if (idx == 11) return 9.0/16.0;
      if (idx == 12) return 15.0/16.0;if (idx == 13) return 7.0/16.0; if (idx == 14) return 13.0/16.0;return 5.0/16.0;
    }
    void main() {
      vec3 srgb = texture2D(tDiffuse, vUv).rgb;
      float d = (bayer4(gl_FragCoord.xy * 0.5) - 0.5) * 0.038;
      vec3 q = floor((srgb + d) * 24.0 + 0.5) / 24.0;
      q.b = min(1.0, q.b * 1.02 + 0.003);
      gl_FragColor = vec4(clamp(q, 0.0, 1.0), 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
  toneMapped: false,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lowPolyMat));

function rebuildLowPolyTarget() {
  if (lowPolyRT) lowPolyRT.dispose();
  const w = Math.max(420, Math.floor(window.innerWidth * 0.55));
  const h = Math.max(236, Math.floor(window.innerHeight * 0.55));
  lowPolyRT = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  lowPolyRT.texture.colorSpace = THREE.SRGBColorSpace;
  lowPolyMat.uniforms.tDiffuse.value = lowPolyRT.texture;
}
rebuildLowPolyTarget();

function updateStyleLabel() {
  if (!styleToggleBtn) return;
  styleToggleBtn.textContent =
    renderStyle === "midpoly"
      ? "監視信号：標準 [V]"
      : "監視信号：粗粒子 [V]";
}
updateStyleLabel();

// --- World A: B1F Central Security Console Room (`consoleScene`) ---
const consoleScene = new THREE.Scene();
consoleScene.background = new THREE.Color(0x04070c);
consoleScene.fog = new THREE.FogExp2(0x04070c, 0.09);

const playerCam = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.05, 30);
// Guard seated behind console: adapt FOV & Z pullback smoothly on portrait smartphones so all 3 CRTs + 6 levers stay playable!
function updateCameraFraming() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  playerCam.aspect = aspect;
  if (aspect < 1.25) {
    const narrow = THREE.MathUtils.clamp((1.25 - aspect) / 0.80, 0, 1);
    playerCam.fov = 50 + narrow * 28;
    playerCam.position.set(0, 1.22 + narrow * 0.10, 0.80 + narrow * 0.88);
  } else {
    playerCam.fov = 50;
    playerCam.position.set(0, 1.17, 0.80);
  }
  playerCam.updateProjectionMatrix();
}
updateCameraFraming();
consoleScene.add(playerCam);

const roomHemi = new THREE.HemisphereLight(0xa2c0e4, 0x0e141c, 0.30);
consoleScene.add(roomHemi);

// 6500K Inverter Desk Lamp SpotLight + Moody B1F Chiaroscuro Corridor Behind Wired Glass (`cover_watchboard.jpg` 1:1!)
const deskSpot = new THREE.SpotLight(0xdcebf8, 7.6, 5.8, Math.PI * 0.44, 0.58, 1.35);
deskSpot.position.set(0.55, 1.42, -0.05);
deskSpot.target.position.set(0.0, 0.74, 0.08);
deskSpot.castShadow = true;
deskSpot.shadow.mapSize.set(1024, 1024);
deskSpot.shadow.bias = -0.0005;
consoleScene.add(deskSpot);
consoleScene.add(deskSpot.target);

const corridorFluorescentA = new THREE.PointLight(0xa8c6e4, 1.45, 6.8, 1.55);
corridorFluorescentA.position.set(-0.35, 2.38, -2.15);
const corridorFluorescentB = new THREE.PointLight(0x9ab8d8, 0.92, 6.5, 1.60);
corridorFluorescentB.position.set(0.65, 2.35, -3.15);
const boothCeilingFill = new THREE.PointLight(0x94b2d0, 0.72, 4.8, 1.65);
boothCeilingFill.position.set(-0.55, 2.25, 0.45);
consoleScene.add(corridorFluorescentA, corridorFluorescentB, boothCeilingFill);

// Cold CRT Phosphor Fill Bounce onto Switches & Black Rotary Telephone
const crtBounce = new THREE.PointLight(0x88b8ea, 1.85, 2.8, 1.45);
crtBounce.position.set(0, 1.02, 0.22);
consoleScene.add(crtBounce);

// Enclosing B1F Concrete Booth Walls + Front Wire-Reinforced Security Observation Window (`z = -0.92`)
// Looking out into the cold-fluorescent-lit B1F exterior concrete corridor (`cover_watchboard.jpg` & `02_watchboard_target_and_props_ref.jpg` 1:1!)
const boothWallMat = new THREE.MeshStandardMaterial({ color: 0x3b4754, roughness: 0.88, metalness: 0.04 });
const corridorWallMat = new THREE.MeshStandardMaterial({ color: 0x465462, roughness: 0.86 });
const frameSteelMat = new THREE.MeshStandardMaterial({ color: 0x52606e, roughness: 0.42, metalness: 0.68 });

const boothShell = new THREE.Group();
// Floor, Ceiling, Left/Right/Back walls of booth + exterior corridor
const bFloor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6.2).rotateX(-Math.PI / 2), boothWallMat);
bFloor.receiveShadow = true;
const bCeil = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6.2).rotateX(Math.PI / 2), boothWallMat);
bCeil.position.y = 2.7;
const bBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.7, 0.15), corridorWallMat);
bBack.position.set(0, 1.35, -3.5);
const bRearPlayer = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.7, 0.15), boothWallMat);
bRearPlayer.position.set(0, 1.35, 2.2);
const bLeft = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, 5.8), boothWallMat);
bLeft.position.set(-2.0, 1.35, -0.65);
const bRight = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, 5.8), boothWallMat);
bRight.position.set(2.0, 1.35, -0.65);
boothShell.add(bFloor, bCeil, bBack, bRearPlayer, bLeft, bRight);

// Front booth partition wall at z = -0.92 with a wide observation window opening (x in [-1.18, 1.18], y in [1.02, 2.18])
const partLower = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.02, 0.14), boothWallMat);
partLower.position.set(0, 0.51, -0.92);
const partUpper = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.52, 0.14), boothWallMat);
partUpper.position.set(0, 2.44, -0.92);
const partLeft = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.16, 0.14), boothWallMat);
partLeft.position.set(-1.59, 1.60, -0.92);
const partRight = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.16, 0.14), boothWallMat);
partRight.position.set(1.59, 1.60, -0.92);
const sill = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.04, 0.20), frameSteelMat);
sill.position.set(0, 1.02, -0.92);
// Vertical mullions & wire-reinforced security glass pane
for (const mx of [-1.18, -0.40, 0.40, 1.18]) {
  const mul = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.16, 0.06), frameSteelMat);
  mul.position.set(mx, 1.60, -0.92);
  boothShell.add(mul);
}

function makeWireGlassTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  // Ultra-clean central observation glass with subtle peripheral security-booth condensation (never stamps milky grid across center entity!)
  const rad = g.createRadialGradient(256, 256, 150, 256, 256, 360);
  rad.addColorStop(0.0, "rgba(136, 168, 198, 0.015)");
  rad.addColorStop(1.0, "rgba(86, 114, 144, 0.16)");
  g.fillStyle = rad;
  g.fillRect(0, 0, 512, 512);

  // Authentic fine hairline 45-degree embedded fire-rated wire mesh (subtle dark-steel filament, zero bright white X-grid artifact!)
  g.strokeStyle = "rgba(148, 174, 200, 0.11)";
  g.lineWidth = 0.85;
  for (let k = -512; k < 1024; k += 40) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + 512, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(k + 512, 0);
    g.lineTo(k, 512);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4.2, 2.0);
  return t;
}
const glassPane = new THREE.Mesh(
  new THREE.PlaneGeometry(2.36, 1.14),
  new THREE.MeshPhysicalMaterial({
    map: makeWireGlassTexture(),
    color: 0xa8c6e4,
    transparent: true,
    opacity: 0.24,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
    depthWrite: false,
  })
);
glassPane.position.set(0, 1.60, -0.91);
boothShell.add(partLower, partUpper, partLeft, partRight, sill, glassPane);

// Signature Window Silhouettes from `cover_watchboard.jpg` & `02_watchboard_target_and_props_ref.jpg`:
// (A) Left Window Frame Hook + Coiled Black BNC Patch Cables & Chrome Connectors (`x = -0.78, y = 1.70, z = -0.96`)
// (B) Right Window Frame Hook + Vintage Brushed-Metal Monitor Headphones (`x = +0.62, y = 1.68, z = -0.96`)
// (C) Visible 1994 Underground Concrete Corridor Ceiling Fluorescent Fixture, Pilasters & Conduits (`z = -1.2 .. -3.5`)
{
  const cordRubberMat = new THREE.MeshStandardMaterial({ color: 0x0c0f14, roughness: 0.42, metalness: 0.08 });
  const chromePlugMat = new THREE.MeshStandardMaterial({ color: 0xbac8d6, roughness: 0.22, metalness: 0.90 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262e38, roughness: 0.44, metalness: 0.72 });

  // (A) Hanging Coiled BNC Patch Cables on Left Mullion Hook
  const cableHookGrp = new THREE.Group();
  cableHookGrp.position.set(-0.76, 1.62, -0.955);
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.022), chromePlugMat);
  const hookPin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 8).rotateX(Math.PI * 0.5), chromePlugMat);
  hookPin.position.set(0, -0.02, 0.025);
  cableHookGrp.add(bracket, hookPin);
  for (let ci = 0; ci < 4; ci++) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.115 + (ci % 2) * 0.014, 0.0055, 8, 28),
      cordRubberMat
    );
    loop.scale.set(0.78, 1.25, 1.0);
    loop.position.set((ci - 1.5) * 0.008, -0.155 - (ci % 2) * 0.012, 0.022 + ci * 0.005);
    loop.rotation.y = (ci - 1.5) * 0.08;
    cableHookGrp.add(loop);
  }
  // Two dangling BNC cable tails + silver bayonet plugs
  for (const [tx, len, tilt] of [[-0.068, 0.30, 0.05], [0.052, 0.26, -0.06]]) {
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, len, 8), cordRubberMat);
    tail.position.set(tx, -0.22 - len * 0.5, 0.026);
    tail.rotation.z = tilt;
    const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.008, 0.036, 10), chromePlugMat);
    plug.position.set(tx + Math.sin(tilt) * len * 0.5, -0.22 - len - 0.016, 0.026);
    cableHookGrp.add(tail, plug);
  }
  boothShell.add(cableHookGrp);

  // (B) Hanging Vintage Studio Monitor Headphones on Right Mullion Hook
  const hpGrp = new THREE.Group();
  hpGrp.position.set(0.62, 1.54, -0.955);
  const hpBracket = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.09, 0.022), chromePlugMat);
  const hpPin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 8).rotateX(Math.PI * 0.5), chromePlugMat);
  hpPin.position.set(0, -0.015, 0.025);
  // Arched spring-steel headband + leather cushion band
  const headband = new THREE.Mesh(
    new THREE.TorusGeometry(0.092, 0.007, 8, 22, Math.PI * 1.08),
    cordRubberMat
  );
  headband.position.set(0, -0.105, 0.028);
  headband.rotation.z = -0.04 * Math.PI;
  const wireBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.099, 0.0032, 6, 22, Math.PI * 1.12),
    chromePlugMat
  );
  wireBand.position.set(0, -0.105, 0.028);
  wireBand.rotation.z = -0.06 * Math.PI;
  hpGrp.add(hpBracket, hpPin, headband, wireBand);
  for (const sx of [-1, 1]) {
    const cupGroup = new THREE.Group();
    cupGroup.position.set(sx * 0.082, -0.215, 0.028);
    cupGroup.rotation.z = sx * -0.16;
    const outerShell = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.028, 16).rotateZ(Math.PI * 0.5), chromePlugMat);
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.020, 16).rotateZ(Math.PI * 0.5), cordRubberMat);
    cushion.position.x = -sx * 0.018;
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.075, 6), chromePlugMat);
    yoke.position.y = 0.055;
    cupGroup.add(outerShell, cushion, yoke);
    hpGrp.add(cupGroup);
  }
  const hpLead = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.34, 6), cordRubberMat);
  hpLead.position.set(-0.058, -0.40, 0.026);
  hpLead.rotation.z = 0.08;
  hpGrp.add(hpLead);
  boothShell.add(hpGrp);

  // (C) Exterior Corridor Overhead Twin-Tube Cold Fluorescent Fixture & Concrete Pilasters (`z = -1.3 .. -3.4`)
  const corrFixtureMount = new THREE.Group();
  corrFixtureMount.position.set(-0.38, 2.56, -2.35);
  corrFixtureMount.rotation.y = Math.PI * 0.5;
  const corrTubeHousing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.055, 0.24), darkMetalMat);
  const corrBallastSpine = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.024, 0.052), darkMetalMat);
  corrBallastSpine.position.y = -0.032;
  const corrSatinTubeMat = new THREE.MeshStandardMaterial({
    color: 0xc2d8ee,
    emissive: new THREE.Color(0x8ab4dc),
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.05,
  });
  const corrTubeGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.08, 12).rotateZ(Math.PI * 0.5);
  const corrTubeL = new THREE.Mesh(corrTubeGeo, corrSatinTubeMat);
  corrTubeL.position.set(0, -0.036, -0.062);
  const corrTubeR = new THREE.Mesh(corrTubeGeo, corrSatinTubeMat);
  corrTubeR.position.set(0, -0.036, 0.062);
  for (const ex of [-0.555, 0.555]) {
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.062, 0.244), darkMetalMat);
    endCap.position.set(ex, -0.018, 0);
    corrFixtureMount.add(endCap);
  }
  corrFixtureMount.add(corrTubeHousing, corrBallastSpine, corrTubeL, corrTubeR);
  corrFixtureMount.name = "ExteriorCorridorFixtureMount";
  boothShell.add(corrFixtureMount);
  for (const [px, pz] of [[-1.45, -2.15], [1.45, -2.15], [-1.45, -3.25], [1.45, -3.25]]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.7, 0.26), corridorWallMat);
    pil.position.set(px, 1.35, pz);
    boothShell.add(pil);
  }
}

// Distant Ceiling-Suspended JIS Running-Man Emergency Exit Sign & Cold Corridor Light outside the security window
// Positioned at x = -0.56 so it sits cleanly inside the center glass bay without being sliced by the x = -0.40 steel mullion!
const extExitGroup = new THREE.Group();
extExitGroup.position.set(-0.56, 2.04, -3.35);
const extExitBezel = new THREE.Mesh(
  new THREE.BoxGeometry(0.39, 0.156, 0.048),
  new THREE.MeshStandardMaterial({ color: 0x26303c, roughness: 0.42, metalness: 0.72 })
);
const extExitSignMat = new THREE.MeshStandardMaterial({
  color: 0xc8ebd8,
  emissive: new THREE.Color(0x52c48c),
  emissiveIntensity: 0.62,
  roughness: 0.36,
  metalness: 0.02,
});
const extExitFace = new THREE.Mesh(new THREE.PlaneGeometry(0.354, 0.126), extExitSignMat);
extExitFace.position.z = 0.025;
for (const rx of [-0.13, 0.13]) {
  const suspRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.62, 8),
    new THREE.MeshStandardMaterial({ color: 0x323e4c, roughness: 0.46, metalness: 0.78 })
  );
  suspRod.position.set(rx, 0.37, 0);
  extExitGroup.add(suspRod);
}
extExitGroup.add(extExitBezel, extExitFace);
const extExitLight = new THREE.PointLight(0x42c888, 0.68, 4.2, 1.7);
extExitLight.position.set(-0.56, 1.97, -3.12);
const breachCorridorLight = new THREE.PointLight(0xb8d4f0, 0.56, 7.0, 1.55);
breachCorridorLight.position.set(-0.38, 2.36, -2.15);
const breachUnderBounce = new THREE.PointLight(0x8ec4fa, 0.0, 2.4, 1.6);
breachUnderBounce.position.set(0.0, 1.08, -0.80);
boothShell.add(extExitGroup, extExitLight, breachCorridorLight, breachUnderBounce);
consoleScene.add(boothShell);

// --- World B: 6-Sector Remote Surveillance Facility (`facilityScene` + 3 Live CRT RenderTargets) ---
const facilityScene = new THREE.Scene();
facilityScene.background = new THREE.Color(0x050910);
facilityScene.fog = new THREE.FogExp2(0x050910, 0.032);

const facHemi = new THREE.HemisphereLight(0xb8d4f8, 0x0d1520, 0.72);
facilityScene.add(facHemi);

const SECTOR_NAMES = [
  "CAM 01  B1F 東連絡通路",
  "CAM 02  B2F 北車路",
  "CAM 03  B1F 昇降機ホール",
  "CAM 04  B1F 荷捌き前室",
  "CAM 05  B2F 西ポンプ室前",
  "CAM 06  B2F 非常口シャッター",
];

function makeSectorOSDTexture(label) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 240;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 320, 240);
  g.fillStyle = "rgba(6, 11, 18, 0.62)";
  g.fillRect(12, 12, 198, 24);
  g.fillStyle = "#dceeff";
  g.font = 'bold 13px "Consolas", "Hiragino Kaku Gothic ProN", monospace';
  g.fillText(label, 18, 29);
  // Subtle corner viewfinder ticks
  g.strokeStyle = "rgba(196, 224, 252, 0.55)";
  g.lineWidth = 1.5;
  for (const [cx, cy, sx, sy] of [
    [12, 226, 1, -1],
    [308, 14, -1, 1],
    [308, 226, -1, -1],
  ]) {
    g.beginPath();
    g.moveTo(cx, cy + sy * 12);
    g.lineTo(cx, cy);
    g.lineTo(cx + sx * 12, cy);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}
const sectorOSDTexs = SECTOR_NAMES.map(makeSectorOSDTexture);

const crtRTs = [0, 1, 2].map(
  () =>
    new THREE.WebGLRenderTarget(320, 240, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    })
);
const subCam = new THREE.PerspectiveCamera(56, 4 / 3, 0.1, 40);

function createCRTPhosphorMaterial(rtTexture, osdTexture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFeed: { value: rtTexture },
      uOSD: { value: osdTexture },
      uTime: { value: 0.0 },
      uStaticBurst: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform sampler2D uFeed;
      uniform sampler2D uOSD;
      uniform float uTime;
      uniform float uStaticBurst;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        // glTF UV convention has v=0 at top and v=1 at bottom; flip Y so WebGLRenderTarget & CanvasTexture render upright!
        vec2 uvUpright = vec2(vUv.x, 1.0 - vUv.y);
        vec2 c = uvUpright * 2.0 - 1.0;
        vec2 buv = uvUpright + c * dot(c, c) * 0.042;
        if (buv.x < 0.0 || buv.x > 1.0 || buv.y < 0.0 || buv.y > 1.0) {
          gl_FragColor = vec4(0.01, 0.015, 0.022, 1.0);
          return;
        }
        vec3 raw = texture2D(uFeed, buv).rgb;
        vec4 osd = texture2D(uOSD, buv);
        float lum = dot(raw, vec3(0.24, 0.64, 0.12));
        lum = pow(clamp(lum * 2.15 + 0.045, 0.0, 1.0), 0.80);
        float scan = 0.90 + 0.10 * sin(buv.y * 240.0 * 3.14159);
        float rollBar = 0.97 + 0.03 * sin(buv.y * 6.0 - uTime * 2.2);
        float noise = (hash(buv * 320.0 + fract(uTime * 7.3)) - 0.5) * (0.022 + uStaticBurst * 0.65);
        float vig = smoothstep(1.34, 0.36, length(c));
        // Cold blue-slate monochrome CRT phosphor (#b8d4f0, zero yellow!)
        vec3 phos = vec3(0.70, 0.86, 0.99) * clamp((lum * scan * rollBar + noise) * vig, 0.035, 1.0);
        phos = mix(phos, osd.rgb * vec3(0.88, 0.95, 1.0), osd.a);
        gl_FragColor = vec4(phos, 1.0);
      }
    `,
  });
}

// --- 5 Escalating Deduction Incidents (Audio + PIR Sensor + Visual Discrepancy Laws!) ---
const INCIDENTS = [
  {
    title: "着信 01｜00:51 夜間設備員",
    claimedSector: 0, // CAM 01 (B1F 東連絡通路)
    actualSector: 0,
    isAnomaly: false,
    pirLightsUp: true,
    audioCue: "human_breath",
    lineText: "『…ハァ、ハァ…B1F 第1区画（CAM 01）の設備員です！非常ベルで閉じ込められました、第1隔壁を開けたまま通してください！』",
    failIfBlockedReason: "人感センサー正常点灯・呼吸音一致の生存作業員を誤って隔離し見殺しにした",
    failIfPassedReason: "",
  },
  {
    title: "着信 02｜01:18 巡回警備音声（偽装）",
    claimedSector: 1, // CAM 02 (B2F 北車路)
    actualSector: 1,
    isAnomaly: true,
    pirLightsUp: false, // LAW #1 VIOLATION: Moving figure in CAM 02, yet PIR overhead light & PIR LED stay DEAD DARK!
    audioCue: "anomaly_drag_and_hum",
    lineText: "『…こちら警備。第2区画（CAM 02）を通過する。隔壁を開けておけ…（※背後に引きずり音と120Hz安定器ノイズ）』",
    failIfBlockedReason: "",
    failIfPassedReason: "法則違反①：CAM 02に動く長身影が映っているのに頭上の人感センサーが一切点灯していない異形を通過させた",
  },
  {
    title: "着信 03｜01:54 残業事務員",
    claimedSector: 2, // CAM 03 (B1F エレベーター前)
    actualSector: 2,
    isAnomaly: false,
    pirLightsUp: true,
    audioCue: "human_breath",
    lineText: "『…もしもし！？ 第3区画（CAM 03）のエレベーター前にいます、頭上の蛍光灯も点いています！開けてください！』",
    failIfBlockedReason: "センサー点灯・映像一致の残業社員を誤って封鎖した",
    failIfPassedReason: "",
  },
  {
    title: "着信 04｜02:29 位置偽装音声",
    claimedSector: 3, // Claims CAM 04, while actual entity + PIR trigger is in CAM 05 (sector 4)!
    actualSector: 4,
    isAnomaly: true,
    pirLightsUp: true, // Lights up Sector 5 (`CAM 05`), NOT Sector 4 (`CAM 04`)!
    audioCue: "anomaly_drag_and_hum",
    lineText: "『…第4区画（CAM 04）にいます…開けてください…（※CAM 04は無人・監視盤では第5区画のセンサーが反応中！）』",
    failIfBlockedReason: "",
    failIfPassedReason: "法則違反②：第4区画と名乗りながら第5区画（CAM 05）に潜んでいた異形の隔壁（第5レバー）を閉鎖しなかった",
  },
  {
    title: "着信 05｜03:41 昇降機ホール自販機前（光源偽装）",
    claimedSector: 2, // CAM 03 (B1F 昇降機ホール with glowing vending machine, while ceiling PIR bar is DEAD OFF!)
    actualSector: 2,
    isAnomaly: true,
    pirLightsUp: false, // LAW #3: Vending machine glows, yet the overhead PIR bar & PIR LED #3 are completely OFF!
    audioCue: "anomaly_drag_and_hum",
    lineText: "『…第3区画（CAM 03）の自販機前で転びました…明かりは点いています、通してください…（※自販機の光のみで天井人感灯は消灯・長身雨衣の影！）』",
    failIfBlockedReason: "",
    failIfPassedReason: "法則違反③：自販機の光だけで天井人感灯が消灯している異形（CAM 03）を見抜けず防災センターへの侵入を許した",
  },
  {
    title: "着信 06｜04:48 B2F駐車場からの最終脱出者（『人感センサー』交差）",
    claimedSector: 5, // CAM 06 (B2F 非常口シャッター前)
    actualSector: 5,
    isAnomaly: false,
    pirLightsUp: true,
    audioCue: "human_breath",
    lineText: "『…B2F 非常口前（CAM 06）まで逃げ切りました！後ろから奴が来ています、第6区画は開けて地上階段へ通してください！』",
    failIfBlockedReason: "B2F駐車場から逃げ延びた最終生存者の非常口を閉ざしてしまった",
    failIfPassedReason: "",
  },
];

// --- Runtime State ---
const state = {
  mode: "title",
  incidentIdx: 0,
  camBankOffset: 0, // 0 => CRTs show CAM 01, 02, 03; 1 => CAM 02, 03, 04 ...
  shutterClosed: [false, false, false, false, false, false],
  handsetLifted: false,
  ringPulseTimer: 0,
  staticBurst: 0,
  resolvingTimer: 0,
  resolveBanner: "",
  breachAnimTimer: 0,
  pendingBreachReason: "",
  shakeAmp: 0,
  savedHumans: 0,
  isolatedAnomalies: 0,
  powerPct: 100,
  lookYaw: 0,
  lookPitch: -0.26,
};

const consoleRefs = {
  crtMaterials: [],
  rotaryKnob: null,
  shutterLevers: [],
  pirLeds: [],
  alarmLeds: [],
  handset: null,
  handsetRestPos: new THREE.Vector3(),
  handsetRestRot: new THREE.Euler(),
  phoneRingLed: null,
  boothStalker: null,
  ductHatch: null,
  ductHinge: null,
  ductCords: null,
  interactables: [],
};

const sectorBays = []; // 6 miniature 3D surveillance bays inside `facilityScene`

// Materials for Dynamic Switchboard LEDs
const matLedOff = new THREE.MeshStandardMaterial({ color: 0x161d28, roughness: 0.55 });
const matLedPirOn = new THREE.MeshStandardMaterial({
  color: 0xd8ecff,
  emissive: new THREE.Color(0x9ecaff),
  emissiveIntensity: 2.2,
  roughness: 0.2,
});
const matLedAlarmOn = new THREE.MeshStandardMaterial({
  color: 0xff2638,
  emissive: new THREE.Color(0xff1a2d),
  emissiveIntensity: 2.4,
  roughness: 0.2,
});

function makeBlueprintSheetTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 704;
  const g = c.getContext("2d");
  // Cool slate paper (#cbd8e6 -> zero yellow!)
  g.fillStyle = "#c8d6e6";
  g.fillRect(0, 0, 512, 704);
  g.strokeStyle = "#2b3b4e";
  g.lineWidth = 4;
  g.strokeRect(18, 18, 476, 668);

  g.fillStyle = "#14202e";
  g.font = 'bold 24px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  g.fillText("中央防災センター 夜勤守衛内規", 42, 66);
  g.fillStyle = "#2e4158";
  g.font = 'bold 15px "Consolas", "Hiragino Kaku Gothic ProN", monospace';
  g.fillText("B1F / B2F 防火隔壁系統図（同時閉鎖上限：2区画）", 42, 96);

  // 6-Sector Schematic Grid
  const boxes = [
    ["01 東連絡路", 42, 122],
    ["02 北車路", 188, 122],
    ["03 昇降機前", 334, 122],
    ["04 荷捌前室", 42, 214],
    ["05 ポンプ前", 188, 214],
    ["06 非常口前", 334, 214],
  ];
  for (const [lbl, bx, by] of boxes) {
    g.fillStyle = "#b5c6da";
    g.fillRect(bx, by, 134, 74);
    g.strokeStyle = "#233244";
    g.lineWidth = 2.5;
    g.strokeRect(bx, by, 134, 74);
    g.fillStyle = "#121c28";
    g.font = 'bold 16px "Hiragino Kaku Gothic ProN", sans-serif';
    g.fillText(lbl, bx + 12, by + 44);
  }

  // Three Printed Deduction Rules
  g.fillStyle = "#14202e";
  g.font = 'bold 18px "Hiragino Kaku Gothic ProN", sans-serif';
  const rules = [
    "【異常識別三原則】",
    "一、天井人感灯が消灯のまま動く",
    "　　影（自販機光のみ等）は即閉鎖。",
    "二、通話申告区画と盤面反応LEDが",
    "　　食い違う場合、反応区画を閉鎖。",
    "三、正常点灯かつ音声一致の作業員",
    "　　区画は開방して退避させよ。",
  ];
  rules.forEach((line, idx) => {
    g.fillText(line.replace("開방", "開放"), 42, 344 + idx * 34);
  });

  // Red Confirmation Stamp Box at bottom
  g.strokeStyle = "#8e1c28";
  g.lineWidth = 3;
  g.strokeRect(42, 594, 428, 62);
  g.fillStyle = "#7a1622";
  g.font = 'bold 20px "Hiragino Kaku Gothic ProN", sans-serif';
  g.fillText("押印／クリック：現在の隔壁判定を確定", 68, 633);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

async function buildScenes() {
  const loader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const loadGLB = (u) => new Promise((res, rej) => loader.load(u, res, undefined, rej));
  const loadTex = (u, srgb = true, rx = 2, ry = 2) =>
    new Promise((res) => {
      texLoader.load(
        u,
        (t) => {
          t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          t.wrapS = THREE.RepeatWrapping;
          t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(rx, ry);
          res(t);
        },
        undefined,
        () => res(null)
      );
    });

  const [
    consoleGLB,
    pillarGLB,
    sedanGLB,
    vanGLB,
    operatorGLB,
    facilityStaffGLB,
    ceilingFixtureGLB,
    ductGLB,
    shutterGLB,
    vendingGLB,
    barricadeGLB,
    coneGLB,
    wallPanelsGLB,
    concAlb,
    concNrm,
    concRgh,
    asphAlb,
    asphNrm,
    grateAlb,
    grateNrm,
    exitSignTex,
  ] = await Promise.all([
    loadGLB("./assets/models/watchboard_console.glb"),
    loadGLB("../jinkan/assets/models/pillar.glb?v=106"),
    loadGLB("../jinkan/assets/models/parked_sedan.glb?v=106"),
    loadGLB("../jinkan/assets/models/parked_van.glb?v=106"),
    loadGLB("./assets/models/watchboard_operator.glb?v=72"),
    loadGLB("./assets/models/facility_staff.glb?v=72"),
    loadGLB("../jinkan/assets/models/ceiling_fixture.glb?v=106"),
    loadGLB("./assets/models/b1f_ceiling_duct_hatch.glb"),
    loadGLB("../jinkan/assets/models/exit_shutter_gate.glb?v=106"),
    loadGLB("../jinkan/assets/models/vending_kiosk.glb"),
    loadGLB("../jinkan/assets/models/safety_barricade.glb"),
    loadGLB("../jinkan/assets/models/safety_cone_single.glb"),
    loadGLB("./assets/models/watchboard_wall_panels.glb"),
    loadTex("../jinkan/assets/tex/concrete_albedo.jpg", true, 3, 2),
    loadTex("../jinkan/assets/tex/concrete_normal.jpg", false, 3, 2),
    loadTex("../jinkan/assets/tex/concrete_rough.jpg", false, 3, 2),
    loadTex("../jinkan/assets/tex/asphalt_albedo.jpg", true, 4, 4),
    loadTex("../jinkan/assets/tex/asphalt_normal.jpg", false, 4, 4),
    loadTex("../jinkan/assets/tex/drain_grate_albedo.jpg", true, 6, 1),
    loadTex("../jinkan/assets/tex/drain_grate_normal.jpg", false, 6, 1),
    loadTex("../jinkan/assets/tex/exit_sign.jpg", true, 1, 1),
  ]);

  if (exitSignTex) {
    exitSignTex.wrapS = THREE.ClampToEdgeWrapping;
    exitSignTex.wrapT = THREE.ClampToEdgeWrapping;
    extExitSignMat.map = exitSignTex;
    extExitSignMat.emissiveMap = exitSignTex;
    extExitSignMat.color.setHex(0xdff5ea);
    extExitSignMat.emissive.setHex(0x88e6b4);
    extExitSignMat.emissiveIntensity = 0.68;
    extExitSignMat.needsUpdate = true;
  }
  if (ceilingFixtureGLB && ceilingFixtureGLB.scene) {
    const corrMount = boothShell.getObjectByName("ExteriorCorridorFixtureMount");
    if (corrMount) {
      corrMount.clear();
      const fx = ceilingFixtureGLB.scene.clone(true);
      fx.rotation.y = Math.PI * 0.5;
      corrMount.rotation.set(0, 0, 0);
      corrMount.position.set(-0.38, 2.60, -2.35);
      corrMount.add(fx);
    }
  }

  // Upgrade B1F Security Booth & Exterior Corridor Materials with Real CC0 PBR Maps + Architectural Props!
  if (concAlb && concNrm) {
    boothWallMat.map = concAlb;
    boothWallMat.normalMap = concNrm;
    boothWallMat.roughnessMap = concRgh;
    boothWallMat.color.setHex(0x3a4654);
    boothWallMat.needsUpdate = true;

    corridorWallMat.map = concAlb;
    corridorWallMat.normalMap = concNrm;
    corridorWallMat.color.setHex(0x28323c);
    corridorWallMat.needsUpdate = true;
    boothWallMat.color.setHex(0x2e3944);
    boothWallMat.needsUpdate = true;
  }
  {
    // B1F Booth Wall-Mounted 20-Window Fire-Alarm Annunciator Matrix Cabinet (`防災受信盤`), Steel Key Box (`watchboard_wall_panels.glb`) & Exterior Floor Grate
    if (wallPanelsGLB && wallPanelsGLB.scene) {
      const faNode = wallPanelsGLB.scene.getObjectByName("FireAlarmAnnunciator");
      if (faNode) {
        const fa = faNode.clone(true);
        fa.position.set(-1.90, 1.48, -0.15);
        consoleScene.add(fa);
      }
      const kbNode = wallPanelsGLB.scene.getObjectByName("EmergencyKeyCabinet");
      if (kbNode) {
        const kb = kbNode.clone(true);
        kb.position.set(1.90, 1.44, -0.10);
        consoleScene.add(kb);
      }
    }
    const extGrate = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.018, 0.32),
      new THREE.MeshStandardMaterial({
        map: grateAlb,
        normalMap: grateNrm,
        color: 0x6e7d8e,
        roughness: 0.36,
        metalness: 0.78,
      })
    );
    extGrate.position.set(0, 0.009, -1.45);
    consoleScene.add(extGrate);
  }

  // 1. Mount B1F Security Console (`watchboard_console.glb`), Re-Material to 1994 Sony PVM Charcoal CRTs + Chipped Steel Desk + Brushed Aluminum Switchboard, & Add 600-A2 Black Rotary Phone!
  const applyConsoleBoxUVs = (geom, su = 1.4, sv = 1.4) => {
    if (!geom || geom.attributes.uv) return;
    const pos = geom.attributes.position;
    const nrm = geom.attributes.normal;
    if (!pos || !nrm) return;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i));
      if (ny >= nx && ny >= nz) { uvs[i * 2] = x * su + 0.5; uvs[i * 2 + 1] = z * sv + 0.5; }
      else if (nx >= ny && nx >= nz) { uvs[i * 2] = z * su + 0.5; uvs[i * 2 + 1] = y * sv + 0.5; }
      else { uvs[i * 2] = x * su + 0.5; uvs[i * 2 + 1] = y * sv + 0.5; }
    }
    geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  };

  // Chipped & Worn 1994 Cold Slate-Olive Steel Guard Desk Texture (strictly cold B >= R, zero yellow!)
  const makeChippedSteelDeskTex = () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = "#364147";
    g.fillRect(0, 0, 512, 512);
    let s = 19940519;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    // Subtle brushed enamel grain & dark grime patches
    for (let i = 0; i < 6500; i++) {
      const x = Math.floor(rnd() * 512);
      const y = Math.floor(rnd() * 512);
      const v = 38 + Math.floor(rnd() * 34);
      g.fillStyle = `rgba(${v},${v + 8},${v + 12},0.35)`;
      g.fillRect(x, y, 2 + Math.floor(rnd() * 4), 2);
    }
    // Fine bare-steel paint chips & scratches from years of night-shift logbooks & elbows
    for (let k = 0; k < 220; k++) {
      const sx = rnd() * 512;
      const sy = rnd() * 512;
      if (rnd() > 0.45) {
        g.strokeStyle = "rgba(154, 170, 184, 0.52)";
        g.lineWidth = 0.9 + rnd() * 1.1;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + (rnd() - 0.5) * 26, sy + (rnd() - 0.5) * 10);
        g.stroke();
      } else {
        g.fillStyle = rnd() > 0.5 ? "rgba(22, 28, 34, 0.65)" : "rgba(136, 152, 166, 0.48)";
        g.fillRect(sx, sy, 2 + rnd() * 5, 1.5 + rnd() * 3.5);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  // Hammered Dark Charcoal-Anthracite Sony PVM Monitor Shell Texture
  const makeHammeredCharcoalTex = () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#22272e";
    g.fillRect(0, 0, 256, 256);
    let s = 771994;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < 4200; i++) {
      const v = 24 + Math.floor(rnd() * 24);
      g.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
      g.fillRect(Math.floor(rnd() * 256), Math.floor(rnd() * 256), 2, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  // Brushed Anodized Aluminum Texture for 6-Toggle Switchboard
  const makeBrushedAlumTex = () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#8e9ba8";
    g.fillRect(0, 0, 256, 256);
    let s = 331108;
    const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let y = 0; y < 256; y++) {
      const v = 128 + Math.floor(rnd() * 34);
      g.fillStyle = `rgba(${v},${v + 6},${v + 13},0.42)`;
      g.fillRect(0, y, 256, 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  const deskTex = makeChippedSteelDeskTex();
  const pvmTex = makeHammeredCharcoalTex();
  const alumTex = makeBrushedAlumTex();

  const deskTopPbrMat = new THREE.MeshStandardMaterial({
    map: deskTex,
    bumpMap: deskTex,
    bumpScale: 0.0024,
    color: 0x62707a,
    roughness: 0.66,
    metalness: 0.28,
  });
  const deskBodyPbrMat = new THREE.MeshStandardMaterial({
    map: deskTex,
    color: 0x48545e,
    roughness: 0.72,
    metalness: 0.32,
  });
  const pvmChassisPbrMat = new THREE.MeshStandardMaterial({
    map: pvmTex,
    bumpMap: pvmTex,
    bumpScale: 0.0016,
    color: 0x48525c,
    roughness: 0.64,
    metalness: 0.28,
  });
  const pvmInnerBezelMat = new THREE.MeshStandardMaterial({
    color: 0x14181e,
    roughness: 0.76,
    metalness: 0.12,
  });
  const switchAlumPbrMat = new THREE.MeshStandardMaterial({
    map: alumTex,
    bumpMap: alumTex,
    bumpScale: 0.0012,
    color: 0x7c8a98,
    roughness: 0.38,
    metalness: 0.74,
  });
  const toggleChromePbrMat = new THREE.MeshStandardMaterial({
    color: 0xd0dce8,
    roughness: 0.18,
    metalness: 0.94,
  });
  const crimsonGuardPbrMat = new THREE.MeshStandardMaterial({
    color: 0x981c28,
    roughness: 0.36,
    metalness: 0.18,
  });

  const deskRoot = consoleGLB.scene;
  let memoRootNode = null;
  const crtUnitNodes = [];
  deskRoot.traverse((o) => {
    if (o.name && o.name.startsWith("CRTUnitNode_")) {
      crtUnitNodes.push(o);
    }
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      applyConsoleBoxUVs(o.geometry);
      const nm = o.name || "";
      if (nm.startsWith("DeskTop") || nm.startsWith("DeskEdge") || nm.startsWith("JISSteelDeskTop")) {
        o.material = deskTopPbrMat;
      } else if (
        nm.startsWith("DrawerHandle") ||
        nm.startsWith("JISDrawerChromeHandle") ||
        nm.startsWith("CenterDrawerKeyLock") ||
        nm.startsWith("ToggleBat") ||
        nm.startsWith("ToggleHexNut") ||
        nm.startsWith("SwitchScrew") ||
        nm.startsWith("PVMSilverBadge") ||
        nm.startsWith("PVMRearBNC")
      ) {
        o.material = toggleChromePbrMat;
      } else if (
        nm.startsWith("Desk") ||
        nm.startsWith("DrawerFace") ||
        nm.startsWith("JISDesk") ||
        nm.startsWith("JISCenter") ||
        nm.startsWith("JISRight") ||
        nm.startsWith("JISLeft") ||
        nm.startsWith("JISFoot") ||
        nm.startsWith("JISModesty") ||
        nm.startsWith("JISDrawer") ||
        nm.startsWith("PedestalLeg")
      ) {
        o.material = deskBodyPbrMat;
      } else if (
        nm.startsWith("CRTFrontShell") ||
        nm.startsWith("CRTRearNeck") ||
        nm.startsWith("CRTStand") ||
        nm.startsWith("PVMSheetMetalBody") ||
        nm.startsWith("CamSelector") ||
        nm.startsWith("LampShadeHood") ||
        nm.startsWith("LampClampBase")
      ) {
        o.material = pvmChassisPbrMat;
      } else if (
        nm.startsWith("Bezel") ||
        nm.startsWith("CRTTrimKnob") ||
        nm.startsWith("PVMFrontMask") ||
        nm.startsWith("PVMControlPanel") ||
        nm.startsWith("PVMRotaryPot") ||
        nm.startsWith("PVMFoot") ||
        nm.startsWith("PVMPowerSwitch")
      ) {
        o.material = pvmInnerBezelMat;
      } else if (nm.startsWith("Switchboard") || nm.startsWith("SwitchConsole") || nm.startsWith("SwitchGraphicFaceplate")) {
        o.material = switchAlumPbrMat;
      } else if (nm.startsWith("SafetyGuard")) {
        o.material = crimsonGuardPbrMat;
      } else if (nm.startsWith("SectorFrame")) {
        o.material = pvmInnerBezelMat;
      }
    }
    for (let i = 0; i < 3; i++) {
      if (o.name === `CRTScreen_${i}` && o.isMesh) {
        const crtMat = createCRTPhosphorMaterial(crtRTs[i].texture, sectorOSDTexs[i]);
        o.material = crtMat;
        consoleRefs.crtMaterials[i] = crtMat;
        o.userData.action = { type: "cycle_cam", label: `監視チャンネル切替（現在 CAM 0${i + 1}）` };
        consoleRefs.interactables.push(o);
      }
    }
    if (o.name === "RotaryCamKnobNode") {
      consoleRefs.rotaryKnob = o;
      o.traverse((ch) => {
        if (ch.isMesh) {
          ch.userData.action = { type: "cycle_cam", label: "ロータリーツマミ：監視カメラ切替（CAM 01〜06）" };
          consoleRefs.interactables.push(ch);
        }
      });
    }
    for (let s = 0; s < 6; s++) {
      if (o.name === `ShutterLeverNode_${s}`) {
        consoleRefs.shutterLevers[s] = o;
        o.traverse((ch) => {
          if (ch.isMesh) {
            ch.userData.action = {
              type: "toggle_shutter",
              sector: s,
              label: `第${s + 1}区画（CAM 0${s + 1}）防火シャッター開閉トグル［同時閉鎖2枚上限］`,
            };
            consoleRefs.interactables.push(ch);
          }
        });
      }
      if (o.name === `SectorFrame_${s}` && o.isMesh) {
        o.userData.action = {
          type: "toggle_shutter",
          sector: s,
          label: `第${s + 1}区画（CAM 0${s + 1}）防火シャッター開閉トグル［同時閉鎖2枚上限］`,
        };
        consoleRefs.interactables.push(o);
      }
      if (o.name === `SectorPIRLED_${s}` && o.isMesh) consoleRefs.pirLeds[s] = o;
      if (o.name === `SectorAlarmLED_${s}` && o.isMesh) consoleRefs.alarmLeds[s] = o;
    }
    if (o.name === "IntercomPhoneRoot") {
      // Reposition compact keypad sub-unit to far-left edge like the vintage intercom/calculator in `02_watchboard_target_and_props_ref.jpg`!
      o.position.set(-0.66, 0.74, 0.14);
      o.scale.setScalar(0.84);
      o.traverse((ch) => {
        if (ch.isMesh) {
          ch.material = pvmChassisPbrMat;
          ch.userData.action = { type: "pickup_phone", label: "構内直通黒電話：受話器を取る／音声を再確認" };
          consoleRefs.interactables.push(ch);
        }
      });
    }
    if (o.name === "PhoneRingLED" && o.isMesh) consoleRefs.phoneRingLed = o;
    if (o.name === "SafePinTag_1" && o.isMesh) {
      o.scale.set(1.6, 1.6, 1.6);
      o.userData.action = { type: "confirm_decision", label: "緑タグ押印：現在のシャッター状態で【応答・判定確定】（Space / Enter）" };
      consoleRefs.interactables.push(o);
    }
    if (o.name === "SuspectPinTag_0" && o.isMesh) {
      o.scale.set(1.6, 1.6, 1.6);
      o.userData.action = { type: "confirm_decision", label: "赤タグ押印：現在のシャッター状態で【隔離・判定確定】（Space / Enter）" };
      consoleRefs.interactables.push(o);
    }
    if (o.name === "DiegeticMemoRoot") {
      memoRootNode = o;
      // Place Guard Logbook & Blueprint neatly on the front-left desk beside the stainless ashtray (`02_watchboard_target_and_props_ref.jpg` 1:1!)
      o.position.set(-0.52, 0.742, 0.25);
      o.rotation.y = 0.08;
    }
    if (o.name === "MemoMapSheet" && o.isMesh) {
      o.userData.action = { type: "confirm_decision", label: "守衛日誌バインダー：現在のシャッター状態で【判定確定】（Space / Enter）" };
      consoleRefs.interactables.push(o);
    }
  });

  // NOTE: Sony PVM-1442Q lower control knobs/tally buttons and pressed stainless ashtray with cigarette butts
  // are now built directly into `watchboard_console.glb` (`tools/model_watchboard_v3.py`)!

  // Mount Blender-Modeled 16-View Silhouette-Verified 1994 Glossy Black 600-A2 Rotary Dial Telephone (`./assets/models/rotary_phone_600a2.glb`)!
  {
    const bakeliteMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a0e14,
      roughness: 0.13,
      metalness: 0.05,
      clearcoat: 0.92,
      clearcoatRoughness: 0.09,
    });
    const dialPlateMat = new THREE.MeshStandardMaterial({
      color: 0x6e7c8a,
      map: (() => {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 256;
        const g = c.getContext("2d");
        g.fillStyle = "#161d26";
        g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#8da0b4";
        g.lineWidth = 4;
        g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke();
        const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
        g.font = 'bold 24px "Consolas", sans-serif';
        g.textAlign = "center";
        g.textBaseline = "middle";
        digits.forEach((dg, di) => {
          const ang = -0.35 - di * 0.44;
          const hx = 128 + Math.cos(ang) * 89;
          const hy = 128 - Math.sin(ang) * 89;
          g.fillStyle = "#dce8f4";
          g.beginPath(); g.arc(hx, hy, 14, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#0e141c";
          g.fillText(dg, hx, hy + 1);
        });
        g.fillStyle = "#cfdce8";
        g.beginPath(); g.arc(128, 128, 46, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#3a4a5c";
        g.lineWidth = 3;
        g.beginPath(); g.arc(128, 128, 43, 0, Math.PI * 2); g.stroke();
        g.fillStyle = "#141d28";
        g.font = 'bold 15px "Hiragino Kaku Gothic ProN", sans-serif';
        g.fillText("防災直通", 128, 121);
        g.fillText("B1F-04", 128, 140);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      })(),
      roughness: 0.48,
      metalness: 0.08,
    });
    const centerCardMat = new THREE.MeshStandardMaterial({
      color: 0x6e7c8a,
      map: (() => {
        const c = document.createElement("canvas");
        c.width = 128;
        c.height = 128;
        const g = c.getContext("2d");
        g.fillStyle = "#cfdce8";
        g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#2b3948";
        g.lineWidth = 5;
        g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.stroke();
        g.fillStyle = "#121a24";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = 'bold 20px "Hiragino Kaku Gothic ProN", sans-serif';
        g.fillText("防災直通", 64, 52);
        g.font = 'bold 22px "Consolas", sans-serif';
        g.fillText("B1F-04", 64, 79);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      })(),
      roughness: 0.55,
      metalness: 0.05,
    });
    const fingerWheelDarkMat = new THREE.MeshPhysicalMaterial({
      color: 0x121821,
      roughness: 0.16,
      metalness: 0.18,
      clearcoat: 0.90,
      clearcoatRoughness: 0.10,
    });

    const phoneGLB = await new Promise((resolve) => {
      loader.load("./assets/models/rotary_phone_600a2.glb", (g) => resolve(g), undefined, () => resolve(null));
    });
    if (phoneGLB && phoneGLB.scene) {
      const rotaryPhoneRoot = phoneGLB.scene;
      rotaryPhoneRoot.position.set(0.47, 0.741, 0.19);
      rotaryPhoneRoot.rotation.y = -0.26; // Blender -Y front -> glTF +Z facing seated guard directly!
      const ringDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), matLedOff);
      ringDot.position.set(-0.058, 0.104, 0.015);
      consoleRefs.phoneRingLed = ringDot;
      rotaryPhoneRoot.add(ringDot);

      rotaryPhoneRoot.traverse((ch) => {
        if (ch.name === "HandsetLiftNode") {
          consoleRefs.handset = ch;
          consoleRefs.handsetRestPos.copy(ch.position);
          consoleRefs.handsetRestRot.copy(ch.rotation);
        }
        if (ch.isMesh) {
          ch.castShadow = true;
          ch.receiveShadow = true;
          if (ch.name.includes("CenterCard")) {
            ch.material = centerCardMat;
          } else if (ch.name.includes("NumberPlate")) {
            ch.material = dialPlateMat;
          } else if (ch.name.includes("FingerWheel")) {
            ch.material = fingerWheelDarkMat;
          } else if (ch.name.includes("Plunger") || ch.name.includes("FingerStop")) {
            ch.material = toggleChromePbrMat;
          } else {
            ch.material = bakeliteMat;
          }
          ch.userData.action = { type: "pickup_phone", label: "600-A2 構内直通黒電話：受話器を取る／音声を再確認" };
          consoleRefs.interactables.push(ch);
        }
      });
      deskRoot.add(rotaryPhoneRoot);
    }
  }
  if (memoRootNode) {
    const bpTex = makeBlueprintSheetTexture();
    const bpPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.212, 0.292).rotateX(-Math.PI / 2),
      // Compensate albedo (`0x3e4c5e`) for close-range 6500K deskSpot inverse-square intensity so ink never blows out!
      new THREE.MeshStandardMaterial({ map: bpTex, color: 0x3e4c5e, roughness: 0.96, metalness: 0.0 })
    );
    bpPlane.position.set(0, 0.0088, 0.005);
    bpPlane.userData.action = { type: "confirm_decision", label: "守衛内規・区画図バインダー：現在のシャッター状態で【判定確定】（Enter）" };
    memoRootNode.add(bpPlane);
    consoleRefs.interactables.push(bpPlane);
  }
  consoleScene.add(deskRoot);

const operatorMatCache = new Map();
function tuneOperatorMaterials(root, isCloseBooth = false) {
  // Multi-Band Physical Realism Standard (`art-direction-qa` Axis 5):
  // Matte soiled cloth/skin (`roughness: 0.94`) contrasts against glossy Bakelite speaking horn/earcup (`0.24`),
  // spring-steel chrome gooseneck boom (`0.26 / metalness: 0.88`), tarnished 6.35mm brass plugs (`0.26 / metalness: 0.88`),
  // and mirror-wet cataract corneas (`0.08`)!
  root.traverse((ch) => {
    if (!ch.isMesh || !ch.material) return;
    ch.castShadow = isCloseBooth;
    ch.receiveShadow = false;
    const oldMat = ch.material;
    const mName = oldMat.name || "";
    const hasVC = Boolean(ch.geometry && ch.geometry.attributes && ch.geometry.attributes.color);
    const cacheKey = `${mName}|${hasVC ? 1 : 0}|${isCloseBooth ? "B" : "C"}`;
    if (operatorMatCache.has(cacheKey)) {
      ch.material = operatorMatCache.get(cacheKey);
      return;
    }
    const isBrass = mName.includes("Brass");
    const isChrome = mName.includes("Chrome");
    const isBakelite = mName.includes("Bakelite");
    const isSclera = mName.includes("Sclera");
    const isLoafer = mName.includes("Loafer");
    const tuned = new THREE.MeshStandardMaterial({
      map: oldMat.map || null,
      normalMap: isCloseBooth ? (oldMat.normalMap || null) : null,
      normalScale: new THREE.Vector2(0.48, 0.48),
      color: oldMat.map ? 0xdde5ee : (oldMat.color ? oldMat.color.getHex() : 0x222934),
      roughness: isSclera ? 0.08 : isBakelite ? 0.24 : isBrass ? 0.26 : isChrome ? 0.26 : isLoafer ? 0.42 : 0.94,
      metalness: isChrome ? 0.88 : isBrass ? 0.88 : isBakelite ? 0.14 : isLoafer ? 0.06 : 0.0,
      envMapIntensity: isSclera ? 0.65 : isChrome ? 0.90 : isBrass ? 0.88 : isBakelite ? 0.50 : 0.08,
      vertexColors: hasVC,
    });
    operatorMatCache.set(cacheKey, tuned);
    ch.material = tuned;
  });
}

function bindOperatorNodes(root) {
  const nodes = {};
  root.traverse((o) => {
    if (
      o.name === "NeckTwistNode" ||
      o.name === "SpineArchNode" ||
      o.name === "UpperArmRNode" ||
      o.name === "ForeArmRNode" ||
      o.name === "CordBundleLNode" ||
      o.name === "CordBundleRNode"
    ) {
      nodes[o.name] = o;
    }
  });
  root.userData.opNodes = nodes;
}

  // 1b. Mount Dedicated B1F Entity `PATCHBAY_OPERATOR` (`watchboard_operator.glb`) + Overhead Ceiling Duct Hatch!
  const boothStalker = operatorGLB.scene.clone(true);
  tuneOperatorMaterials(boothStalker, true);
  bindOperatorNodes(boothStalker);
  boothStalker.position.set(0.0, -0.16, -2.45);
  boothStalker.rotation.y = Math.PI;
  boothStalker.visible = false;
  consoleScene.add(boothStalker);
  consoleRefs.boothStalker = boothStalker;

  const ductHatch = ductGLB.scene.clone(true);
  // Offset x = +0.16 so dangling 6.35mm brass phone plugs frame PATCHBAY_OPERATOR asymmetrically without occluding her sunken eyes!
  ductHatch.position.set(0.16, 2.22, -0.18);
  ductHatch.traverse((o) => {
    if (o.name === "HatchDoorHingeNode") consoleRefs.ductHinge = o;
    if (o.name === "DuctCordDropNode") {
      consoleRefs.ductCords = o;
      o.visible = false;
    }
  });
  consoleScene.add(ductHatch);
  consoleRefs.ductHatch = ductHatch;

  // 2. Build 6 Distinct 3D Surveillance Camera Sectors with CC0 PBR Concrete/Asphalt, Overhead Piping & Articulated Staff!
  const floorMat = new THREE.MeshStandardMaterial({
    map: asphAlb,
    normalMap: asphNrm,
    color: 0x5c6b7c,
    roughness: 0.76,
    metalness: 0.05,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: concAlb,
    normalMap: concNrm,
    roughnessMap: concRgh,
    color: 0x6a7b8e,
    roughness: 0.86,
  });
  const pipeGalvMat = new THREE.MeshStandardMaterial({ color: 0x748494, roughness: 0.34, metalness: 0.80 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x6a7e94, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2c3642, roughness: 0.88 });
  const skinClothMat = new THREE.MeshStandardMaterial({ color: 0xa2b0be, roughness: 0.78 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xd6e4f2, roughness: 0.32 });
  const matPirTubeOn = new THREE.MeshStandardMaterial({
    color: 0xf0f7ff,
    emissive: new THREE.Color(0xcce6ff),
    emissiveIntensity: 3.8,
    roughness: 0.15,
  });
  const matPirTubeOff = new THREE.MeshStandardMaterial({ color: 0x101620, roughness: 0.65 });

  const staffMatCache = new Map();
  function instantiateFacilityStaff(wearHelmet) {
    const root = facilityStaffGLB.scene.clone(true);
    const sNodes = {};
    root.traverse((o) => {
      if (
        o.name === "PelvisNode" ||
        o.name === "TorsoNode" ||
        o.name === "HeadNode" ||
        o.name === "SafetyHelmetNode" ||
        o.name === "ArmLNode" ||
        o.name === "ForeArmLNode" ||
        o.name === "ArmRNode" ||
        o.name === "ForeArmRNode" ||
        o.name === "LegLNode" ||
        o.name === "ShinLNode" ||
        o.name === "LegRNode" ||
        o.name === "ShinRNode"
      ) {
        sNodes[o.name] = o;
        o.userData.restRot = o.rotation.clone();
      }
      if (!o.isMesh || !o.material) return;
      const oldMat = o.material;
      const mName = oldMat.name || "";
      const hasVC = Boolean(o.geometry && o.geometry.attributes && o.geometry.attributes.color);
      const cKey = `${mName}|${hasVC ? 1 : 0}`;
      if (staffMatCache.has(cKey)) {
        o.material = staffMatCache.get(cKey);
        return;
      }
      const isRefl = mName.includes("Reflective");
      const isHelmet = mName.includes("Helmet");
      const isMetal = mName.includes("Metal");
      const isLens = mName.includes("Lens");
      const tuned = isLens
        ? matPirTubeOn
        : new THREE.MeshStandardMaterial({
            map: oldMat.map || null,
            normalMap: oldMat.normalMap || null,
            normalScale: new THREE.Vector2(0.55, 0.55),
            color: oldMat.map
              ? isRefl
                ? 0xdce8f6
                : 0xc8d6e6
              : oldMat.color
                ? oldMat.color.getHex()
                : 0x384656,
            roughness: isRefl ? 0.22 : isHelmet ? 0.32 : isMetal ? 0.34 : 0.92,
            metalness: isRefl ? 0.36 : isMetal ? 0.80 : 0.02,
            vertexColors: hasVC,
          });
      staffMatCache.set(cKey, tuned);
      o.material = tuned;
    });
    if (sNodes.SafetyHelmetNode) {
      sNodes.SafetyHelmetNode.visible = Boolean(wearHelmet);
    }
    root.userData.staffNodes = sNodes;
    return root;
  }

  for (let s = 0; s < 6; s++) {
    const baseX = s * 45.0;
    const group = new THREE.Group();
    group.position.set(baseX, 0, 0);
    const sideSign = s % 2 === 0 ? 1 : -1;

    const fl = new THREE.Mesh(new THREE.PlaneGeometry(11, 18).rotateX(-Math.PI / 2), floorMat);
    group.add(fl);
    const backW = new THREE.Mesh(new THREE.BoxGeometry(11, 3.4, 0.3), wallMat);
    backW.position.set(0, 1.7, -7.8);
    const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 16), wallMat);
    sideW.position.set(4.6 * sideSign, 1.7, -1.5);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(11, 0.22, 0.38), frameSteelMat);
    plinth.position.set(0, 0.11, -7.75);
    const overPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 11, 10).rotateZ(Math.PI * 0.5), pipeGalvMat);
    overPipe.position.set(0, 2.58, -4.4);
    group.add(backW, sideW, plinth, overPipe);

    const pil = pillarGLB.scene.clone(true);
    pil.position.set(-1.95 * sideSign, 0, -2.5 - (s % 3) * 0.45);
    group.add(pil);

    // Distinct Environmental 3D Props per Sector (CAM 01..06 instantly recognizable & calibrated for non-clipping CCTV CRT phosphor!)
    const tuneCctvPropMaterials = (propRoot, kind) => {
      propRoot.traverse((ch) => {
        if (!ch.isMesh || !ch.material) return;
        const old = ch.material;
        const tag = `${ch.name || ""}|${old.name || ""}`.toLowerCase();
        const m = old.clone();
        if (kind === "vending") {
          // Prevent high-emission jinkan vending display from blowing out CAM 03 into white monolith cubes!
          if (m.emissive && (m.emissiveIntensity > 0.05 || tag.includes("display") || tag.includes("lamp") || tag.includes("sign") || tag.includes("glow"))) {
            m.emissiveIntensity = Math.min(m.emissiveIntensity || 0.32, 0.32);
            if (!m.map) m.color.setHex(0x8ea4ba);
          } else {
            if (!m.map) m.color.multiplyScalar(0.72);
            m.roughness = Math.max(m.roughness || 0.5, 0.58);
          }
        } else if (kind === "vehicle") {
          if (tag.includes("glass") || tag.includes("window") || tag.includes("windshield")) {
            m.color.setHex(0x090e15);
            m.roughness = 0.12;
            m.metalness = 0.86;
            if (m.emissive) m.emissiveIntensity = 0.0;
          } else if ((tag.includes("tire") || tag.includes("rubber") || tag.includes("wheel")) && !tag.includes("rim") && !tag.includes("hub") && !tag.includes("cap")) {
            m.color.setHex(0x12161d);
            m.roughness = 0.82;
            m.metalness = 0.04;
          } else if (tag.includes("rim") || tag.includes("hub") || tag.includes("chrome") || tag.includes("bumper")) {
            m.roughness = 0.36;
            m.metalness = Math.max(m.metalness || 0.5, 0.62);
          } else if (m.emissive && m.emissiveIntensity > 0.25) {
            m.emissiveIntensity = 0.25;
          }
        }
        ch.material = m;
      });
    };

    if (s === 0) {
      const cone = coneGLB.scene.clone(true);
      cone.position.set(1.45, 0, -2.4);
      group.add(cone);
    } else if (s === 1) {
      const car = sedanGLB.scene.clone(true);
      tuneCctvPropMaterials(car, "vehicle");
      car.position.set(-1.95, 0, -3.45);
      car.rotation.y = 0.52; // 3/4 front-side profile so greenhouse pillars, dark windows & wheels read crisply in CAM 02!
      group.add(car);
    } else if (s === 2) {
      // CAM 03: Elevator Hall with Calibrated Cold-White 1994 Vending Kiosk & Recycling Bins facing CCTV camera!
      const vend = vendingGLB.scene.clone(true);
      tuneCctvPropMaterials(vend, "vending");
      vend.position.set(1.85, 0, -3.5);
      vend.rotation.y = Math.PI - 0.46; // Turn front 24-can display window, coin panel & bin labels toward CCTV camera!
      const vendGlow = new THREE.PointLight(0xb8d8f8, 1.15, 5.2, 1.6);
      vendGlow.position.set(1.35, 1.42, -2.65);
      group.add(vend, vendGlow);
    } else if (s === 3) {
      const van = vanGLB.scene.clone(true);
      tuneCctvPropMaterials(van, "vehicle");
      van.position.set(-2.15, 0, -3.7);
      van.rotation.y = 0.38;
      const barr = barricadeGLB.scene.clone(true);
      barr.position.set(1.35, 0, -2.6);
      barr.rotation.y = -0.3;
      group.add(van, barr);
    } else if (s === 4) {
      const pil2 = pillarGLB.scene.clone(true);
      pil2.position.set(2.05, 0, -3.6);
      const cone2 = coneGLB.scene.clone(true);
      cone2.position.set(1.25, 0, -2.5);
      group.add(pil2, cone2);
    } else if (s === 5) {
      const car2 = sedanGLB.scene.clone(true);
      tuneCctvPropMaterials(car2, "vehicle");
      car2.position.set(-2.05, 0, -3.45);
      car2.rotation.y = -0.46;
      group.add(car2);
    }

    const gate = shutterGLB.scene.clone(true);
    gate.position.set(0, 0, -6.2);
    let curtain = null;
    gate.traverse((gc) => {
      if (gc.name === "ShutterCurtain") curtain = gc;
    });
    group.add(gate);

    // Visible 3D Ceiling PIR Fluorescent Tube Fixture inside CCTV View (makes PIR ON vs OFF crystal-clear!)
    if (ceilingFixtureGLB && ceilingFixtureGLB.scene) {
      const secFix = ceilingFixtureGLB.scene.clone(true);
      secFix.position.set(0, 2.53, -3.1);
      group.add(secFix);
    } else {
      const pirHousing = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.08, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x1a222e, roughness: 0.6 })
      );
      pirHousing.position.set(0, 2.48, -3.1);
      group.add(pirHousing);
    }
    const pirBar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.036, 0.12), matPirTubeOff);
    pirBar.position.set(0, 2.46, -3.1);
    group.add(pirBar);

    // Continuous-Anatomy 3D Human Facility Maintenance Staff vs PATCHBAY_OPERATOR Anomaly Mesh (ZERO primitive Lego!)
    const humanGroup = instantiateFacilityStaff(s !== 2);
    humanGroup.position.set(0.25 * sideSign, 0, -3.2);
    humanGroup.visible = false;
    group.add(humanGroup);

    const watcher = operatorGLB.scene.clone(true);
    tuneOperatorMaterials(watcher, false);
    bindOperatorNodes(watcher);
    watcher.position.set(-0.20 * sideSign, 0, -3.25);
    watcher.visible = false;
    group.add(watcher);

    // CCTV Night-Vision Camera Illuminator + Far-Corridor Backlight Rim (silhouettes B2F_WATCHER sharply even when PIR is OFF!)
    const camPos = new THREE.Vector3(baseX + 1.45 * sideSign, 2.22, 1.85);
    const camLook = new THREE.Vector3(baseX - 0.10 * sideSign, 1.15, -3.4);
    const camIRLight = new THREE.PointLight(0xb8d4f4, 5.2, 15.0, 1.3);
    camIRLight.position.set(1.4 * sideSign, 2.25, 1.4);
    const backRimLight = new THREE.PointLight(0xc2dcf8, 6.8, 11.0, 1.3);
    backRimLight.position.set(0, 1.95, -5.3);
    group.add(camIRLight, backRimLight);

    // Sector PIR Overhead Fluorescent PointLight (bright when PIR triggers, off when PIR is dead!)
    const pirLight = new THREE.PointLight(0xe6f3ff, 0.0, 16.0, 1.3);
    pirLight.position.set(0, 2.36, -3.1);
    group.add(pirLight);

    facilityScene.add(group);
    sectorBays.push({
      baseX,
      camPos,
      camLook,
      curtain,
      humanGroup,
      watcher,
      pirLight,
      pirBar,
      matPirTubeOn,
      matPirTubeOff,
    });
  }
}

// --- Gameplay Actions ---
function syncWbHudBar() {
  if (wbCallBadge) wbCallBadge.textContent = `${state.incidentIdx + 1}/${INCIDENTS.length}`;
  if (wbPowerBadge) wbPowerBadge.textContent = `${state.powerPct}%`;
  const c0 = state.camBankOffset + 1;
  if (wbCamRange) wbCamRange.textContent = `${c0}-${c0 + 2}`;
  if (qaPhoneBtn) qaPhoneBtn.classList.toggle("ring-pulse", !state.handsetLifted);
  for (const pill of wbShutterPills) {
    const sec = parseInt(pill.dataset.sec || "0", 10);
    pill.classList.toggle("closed-active", Boolean(state.shutterClosed[sec]));
  }
}

function startShift() {
  state.mode = "playing";
  state.incidentIdx = 0;
  state.camBankOffset = 0;
  state.shutterClosed = [false, false, false, false, false, false];
  state.resolvingTimer = 0;
  state.resolveBanner = "";
  state.breachAnimTimer = 0;
  state.pendingBreachReason = "";
  state.shakeAmp = 0;
  state.savedHumans = 0;
  state.isolatedAnomalies = 0;
  state.powerPct = 100;
  state.lookYaw = 0;
  state.lookPitch = -0.26;
  deskSpot.intensity = 18.0;
  breachCorridorLight.intensity = 0.45;
  breachUnderBounce.intensity = 0.0;
  if (consoleRefs.boothStalker) consoleRefs.boothStalker.visible = false;
  if (consoleRefs.ductHinge) consoleRefs.ductHinge.rotation.x = 0.0;
  if (consoleRefs.ductCords) consoleRefs.ductCords.visible = false;
  titleOverlay.classList.add("hidden");
  breachOverlay.classList.add("hidden");
  clearOverlay.classList.add("hidden");
  if (wbTopBar) wbTopBar.classList.remove("hidden");
  if (quickActionsStrip) quickActionsStrip.classList.remove("hidden");
  if (wbHintsOpen) toggleWbHints(false);
  setupIncident(0);
}

function setupIncident(idx) {
  state.incidentIdx = idx;
  state.handsetLifted = false;
  state.ringPulseTimer = 0;
  state.resolvingTimer = 0;
  state.resolveBanner = "";
  phoneTranscript.classList.add("hidden");
  if (phoneToast) phoneToast.classList.add("hidden");
  syncShutterVisuals();
  syncWbHudBar();
  audio.playPhoneBellBurst();
}

function syncShutterVisuals() {
  for (let s = 0; s < 6; s++) {
    const closed = state.shutterClosed[s];
    const lev = consoleRefs.shutterLevers[s];
    if (lev) lev.rotation.x = THREE.MathUtils.degToRad(closed ? 26 : -26);
    if (consoleRefs.alarmLeds[s]) consoleRefs.alarmLeds[s].material = closed ? matLedAlarmOn : matLedOff;
    if (sectorBays[s] && sectorBays[s].curtain) {
      sectorBays[s].curtain.position.y = closed ? 0.15 : 1.72;
    }
  }
  syncWbHudBar();
}

function cycleCameras() {
  if (state.resolvingTimer > 0) return;
  state.camBankOffset = (state.camBankOffset + 1) % 4;
  state.staticBurst = 1.0;
  if (consoleRefs.rotaryKnob) {
    consoleRefs.rotaryKnob.rotation.z = -state.camBankOffset * 0.55;
  }
  syncWbHudBar();
  audio.playRotaryChannelClick();
}

function toggleSectorShutter(sectorIdx) {
  if (state.resolvingTimer > 0) return false;
  const willClose = !state.shutterClosed[sectorIdx];
  if (willClose) {
    const closedCount = state.shutterClosed.filter(Boolean).length;
    if (closedCount >= 2) {
      // Breaker capacity rule: Max 2 simultaneous shutters!
      audio.playBreakerTrip();
      state.powerPct = Math.max(10, state.powerPct - 12);
      focusLabel.textContent = "電力容量警告：同時に閉鎖できる防火シャッターは最大2区画まで！他のレバーを戻せ";
      focusLabel.classList.remove("hidden");
      return false;
    }
  }
  state.shutterClosed[sectorIdx] = willClose;
  state.powerPct = Math.max(12, state.powerPct - 3);
  audio.playShutterToggle(willClose);
  syncShutterVisuals();
  return true;
}

function pickupOrReplayPhone() {
  if (state.resolvingTimer > 0) return;
  const inc = INCIDENTS[state.incidentIdx];
  state.handsetLifted = true;
  audio.playTelephoneLineCue(inc.audioCue);
  // Keep `#phone-transcript` hidden off-screen so it never covers the 3D CRTs; log permanently into Lightbulb Drawer + brief 4.2s toast!
  phoneTranscript.textContent = `${inc.title}\n${inc.lineText}`;
  phoneTranscript.classList.add("hidden");
  pushWbHint(`【${inc.title}】\n${inc.lineText}`, true);
  if (phoneToast) {
    phoneToast.textContent = `${inc.title}：${inc.lineText}`;
    phoneToast.classList.remove("hidden");
    if (phoneToastTimer) clearTimeout(phoneToastTimer);
    phoneToastTimer = setTimeout(() => phoneToast.classList.add("hidden"), 4200);
  }
  syncWbHudBar();
}

function advanceAfterResolution() {
  state.resolvingTimer = 0;
  state.resolveBanner = "";
  state.shakeAmp = 0;
  if (state.incidentIdx + 1 >= INCIDENTS.length) {
    finishShiftCleared();
  } else {
    state.shutterClosed = [false, false, false, false, false, false];
    setupIncident(state.incidentIdx + 1);
  }
}

function confirmCurrentIncidentDecision(instant = false) {
  if (state.mode !== "playing" || state.resolvingTimer > 0) return;
  const inc = INCIDENTS[state.incidentIdx];
  if (!state.handsetLifted) {
    pickupOrReplayPhone();
    return;
  }

  if (!inc.isAnomaly) {
    // Human survivor: their sector MUST be OPEN!
    if (state.shutterClosed[inc.actualSector]) {
      triggerBreach(inc.failIfBlockedReason, instant);
      return;
    }
    state.savedHumans += 1;
    audio.playSurvivorPassChime();
    if (instant) {
      advanceAfterResolution();
    } else {
      state.resolvingTimer = 0.85;
      state.resolveBanner = `第${inc.actualSector + 1}区画（CAM 0${inc.actualSector + 1}）通過確認 — 作業員の安全退避を確認`;
    }
  } else {
    // Anomaly: its ACTUAL sector MUST be CLOSED!
    if (!state.shutterClosed[inc.actualSector]) {
      triggerBreach(inc.failIfPassedReason, instant);
      return;
    }
    state.isolatedAnomalies += 1;
    audio.playAnomalyShutterImpact();
    state.staticBurst = 0.9;
    if (instant) {
      advanceAfterResolution();
    } else {
      state.resolvingTimer = 1.1;
      state.shakeAmp = 0.016;
      state.resolveBanner = `第${inc.actualSector + 1}区画（CAM 0${inc.actualSector + 1}）隔壁閉鎖完了 — シャッター向こう側からの激しい衝突音を検知（異形隔離成功）`;
    }
  }
}

function finalizeBreachOverlay() {
  state.mode = "breach";
  state.breachAnimTimer = 0;
  state.shakeAmp = 0;
  breachReasonEl.textContent = state.pendingBreachReason;
  breachOverlay.classList.remove("hidden");
}

function triggerBreach(reason, instant = false) {
  state.resolvingTimer = 0;
  state.pendingBreachReason = reason;
  phoneTranscript.classList.add("hidden");
  if (phoneToast) phoneToast.classList.add("hidden");
  if (wbTopBar) wbTopBar.classList.add("hidden");
  focusLabel.classList.add("hidden");
  if (quickActionsStrip) quickActionsStrip.classList.add("hidden");
  if (instant) {
    audio.playBreakerTrip();
    finalizeBreachOverlay();
  } else {
    // Spatial Threat Climax: B2F_WATCHER rushes right up to the front security booth glass!
    state.mode = "breach_anim";
    state.breachAnimTimer = 1.35;
    state.shakeAmp = 0.026;
    state.staticBurst = 1.0;
    if (consoleRefs.boothStalker) {
      consoleRefs.boothStalker.visible = true;
      consoleRefs.boothStalker.position.set(0.0, -0.18, -2.35);
      consoleRefs.boothStalker.rotation.y = Math.PI;
    }
    audio.playBoothWindowBreachScare();
  }
}

function finishShiftCleared() {
  state.mode = "cleared";
  state.resolvingTimer = 0;
  state.shakeAmp = 0;
  phoneTranscript.classList.add("hidden");
  if (phoneToast) phoneToast.classList.add("hidden");
  if (wbTopBar) wbTopBar.classList.add("hidden");
  focusLabel.classList.add("hidden");
  if (quickActionsStrip) quickActionsStrip.classList.add("hidden");
  recSavedEl.textContent = `${state.savedHumans} 名`;
  recIsolatedEl.textContent = `${state.isolatedAnomalies} 体`;
  recPowerEl.textContent = `${state.powerPct} %`;

  const shareText = `B1F中央防災センターの夜勤を完遂（救出 ${state.savedHumans}名／異形隔離 ${state.isolatedAnomalies}体／電源残余 ${state.powerPct}%）。ブラウン管と黒電話の矛盾を見抜いた…！ #深夜守衛盤 #mujinowa`;
  const shareUrl = "https://mujinowa.github.io/watchboard/";
  shareXLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  clearOverlay.classList.remove("hidden");
}

// --- Raycast & Input Handling (Desktop + Mobile Portrait First-Tap Raycast + Focus-Loss Reset!) ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(0, 0);
let hoveredAction = null;
let touchLastX = null;

function dispatchConsoleAction(act) {
  if (!act) return;
  if (act.type === "cycle_cam") cycleCameras();
  else if (act.type === "toggle_shutter") toggleSectorShutter(act.sector);
  else if (act.type === "pickup_phone") pickupOrReplayPhone();
  else if (act.type === "confirm_decision") confirmCurrentIncidentDecision(false);
}

function setupInputs() {
  window.addEventListener("mousemove", (e) => {
    pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    if (state.mode === "playing") {
      state.lookYaw = -pointerNDC.x * 0.34;
      state.lookPitch = -0.25 + pointerNDC.y * 0.20;
    }
  });

  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 1) {
        touchLastX = e.touches[0].clientX;
      }
    },
    { passive: true }
  );

  canvas.addEventListener(
    "touchmove",
    (e) => {
      if (state.mode === "playing" && e.touches.length === 1 && touchLastX !== null) {
        const dx = e.touches[0].clientX - touchLastX;
        touchLastX = e.touches[0].clientX;
        state.lookYaw = THREE.MathUtils.clamp(state.lookYaw + dx * 0.0045, -0.48, 0.48);
      }
    },
    { passive: true }
  );

  canvas.addEventListener("click", (e) => {
    if (state.mode !== "playing") return;
    audio.unlock();
    // Compute exact tap/click coordinates immediately so mobile first-tap always hits the 3D switch!
    pointerNDC.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointerNDC.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    playerCam.updateMatrixWorld();
    raycaster.setFromCamera(pointerNDC, playerCam);
    const hits = raycaster.intersectObjects(consoleRefs.interactables, false);
    hoveredAction = hits.length > 0 ? hits[0].object.userData.action : null;
    dispatchConsoleAction(hoveredAction);
  });

  if (qaPhoneBtn) {
    qaPhoneBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.unlock();
      pickupOrReplayPhone();
    });
  }
  if (qaCamBtn) {
    qaCamBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.unlock();
      cycleCameras();
    });
  }
  if (qaConfirmBtn) {
    qaConfirmBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.unlock();
      confirmCurrentIncidentDecision(false);
    });
  }
  wbShutterPills.forEach((pill) => {
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.unlock();
      const sec = parseInt(pill.dataset.sec || "0", 10);
      toggleSectorShutter(sec);
    });
  });
  if (btnHintLog) {
    btnHintLog.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWbHints();
    });
  }
  if (btnCloseHints) {
    btnCloseHints.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleWbHints(false);
    });
  }
  if (wbHudStyleBtn) {
    wbHudStyleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
      updateStyleLabel();
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape") {
      if (wbHintsOpen) toggleWbHints(false);
      return;
    }
    if (e.code === "KeyH" && state.mode === "playing") {
      toggleWbHints();
      return;
    }
    if (e.code === "KeyV") {
      renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
      updateStyleLabel();
    } else if (state.mode === "playing") {
      if (e.code === "KeyR" || e.code === "Tab") {
        e.preventDefault();
        cycleCameras();
      } else if (e.code === "KeyP" || e.code === "KeyE") {
        pickupOrReplayPhone();
      } else if (e.code >= "Digit1" && e.code <= "Digit6") {
        toggleSectorShutter(parseInt(e.code.slice(5), 10) - 1);
      } else if (e.code === "Enter" || e.code === "Space") {
        e.preventDefault();
        confirmCurrentIncidentDecision();
      }
    } else if ((state.mode === "breach" || state.mode === "cleared") && (e.code === "Enter" || e.code === "Space")) {
      e.preventDefault();
      startShift();
    }
  });

  window.addEventListener("blur", () => {
    hoveredAction = null;
  });

  for (const id of ["start-btn", "retry-btn", "replay-btn"]) {
    document.getElementById(id).addEventListener("click", () => {
      audio.unlock();
      startShift();
    });
  }
  if (styleToggleBtn) {
    styleToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
      updateStyleLabel();
    });
  }

  window.addEventListener("resize", () => {
    updateCameraFraming();
    renderer.setSize(window.innerWidth, window.innerHeight);
    rebuildLowPolyTarget();
  });
}

// --- Per-Frame Simulation & Multi-Pass CRT Render ---
function updateWorld(dt, nowSec) {
  state.staticBurst = Math.max(0, state.staticBurst - dt * 2.8);
  if (state.resolvingTimer > 0) {
    state.resolvingTimer -= dt;
    state.shakeAmp = Math.max(0, state.shakeAmp - dt * 0.014);
    if (state.resolvingTimer <= 0) {
      advanceAfterResolution();
    }
  }
  if (state.mode === "breach_anim") {
    state.breachAnimTimer -= dt;
    state.shakeAmp = Math.max(0.008, state.shakeAmp - dt * 0.012);
    // Violent inverter desk lamp flicker + cold corridor strobe illuminating B2F_WATCHER right behind the wire glass!
    const flick = Math.sin(nowSec * 57.0) > -0.2 ? 1.0 : 0.12;
    deskSpot.intensity = 3.6 * flick;
    breachCorridorLight.intensity = 3.8 * (Math.sin(nowSec * 41.0) > -0.35 ? 1.0 : 0.22);
    breachUnderBounce.intensity = 0.78;
    const rushT = THREE.MathUtils.clamp(1.0 - state.breachAnimTimer / 1.35, 0, 1);
    // Stage 1: Overhead ceiling ventilation duct hatch bursts open and drops 4 tarnished brass phone plugs!
    if (consoleRefs.ductHinge) {
      consoleRefs.ductHinge.rotation.x = THREE.MathUtils.smoothstep(rushT, 0.0, 0.35) * 1.18;
    }
    if (consoleRefs.ductCords) {
      consoleRefs.ductCords.visible = rushT > 0.08;
      consoleRefs.ductCords.position.y = 0.35 - THREE.MathUtils.smoothstep(rushT, 0.08, 0.45) * 0.38;
    }
    // Stage 2: PATCHBAY_OPERATOR surges against front wired glass pressing Bakelite horn mouthpiece & cheek to glass!
    if (consoleRefs.boothStalker) {
      consoleRefs.boothStalker.visible = true;
      consoleRefs.boothStalker.position.set(0.0, -0.06, -2.35 + Math.min(1.0, rushT * 1.95) * 1.24);
      consoleRefs.boothStalker.rotation.y = 0.0;
      const opN = consoleRefs.boothStalker.userData.opNodes || {};
      if (opN.NeckTwistNode) {
        opN.NeckTwistNode.rotation.z = -0.28 + Math.sin(nowSec * 24.0) * 0.06;
      }
    }
    // Force guard's gaze slightly upward toward the booth observation window above the center CRT!
    state.lookYaw += (0.0 - state.lookYaw) * Math.min(1, dt * 9.0);
    state.lookPitch += (-0.03 - state.lookPitch) * Math.min(1, dt * 8.0);
    if (state.breachAnimTimer <= 0 && !FREEZE_FRAME) {
      finalizeBreachOverlay();
    }
  }

  const inc = INCIDENTS[state.incidentIdx] || INCIDENTS[0];
  for (let s = 0; s < 6; s++) {
    const bay = sectorBays[s];
    if (!bay) continue;
    const titlePreviewWatcher = state.mode === "title" && s === 1;
    const titlePreviewLit = (state.mode === "title" || state.mode === "cleared") && (s === 0 || s === 2);
    const hasActor = state.mode === "playing" && inc.actualSector === s;
    bay.humanGroup.visible = hasActor && !inc.isAnomaly;
    bay.watcher.visible = (hasActor && inc.isAnomaly) || titlePreviewWatcher;

    if (bay.humanGroup.visible) {
      const walkPh = nowSec * 2.6;
      bay.humanGroup.position.x = 0.22 + Math.sin(walkPh * 0.72) * 0.34;
      bay.humanGroup.rotation.y = Math.cos(walkPh * 0.72) * 0.42;
      const sn = bay.humanGroup.userData.staffNodes;
      if (sn) {
        const stride = Math.sin(walkPh) * 0.24;
        if (sn.LegLNode) sn.LegLNode.rotation.x = stride;
        if (sn.LegRNode) sn.LegRNode.rotation.x = -stride;
        if (sn.ShinLNode) sn.ShinLNode.rotation.x = Math.max(0, -stride) * 0.65;
        if (sn.ShinRNode) sn.ShinRNode.rotation.x = Math.max(0, stride) * 0.65;
        if (sn.HeadNode) sn.HeadNode.rotation.y = Math.sin(nowSec * 1.35) * 0.28;
        if (sn.ArmLNode && sn.ArmLNode.userData.restRot) {
          sn.ArmLNode.rotation.x = sn.ArmLNode.userData.restRot.x - stride * 0.35;
        }
        if (sn.ForeArmRNode && sn.ForeArmRNode.userData.restRot) {
          sn.ForeArmRNode.rotation.y = Math.sin(nowSec * 1.9) * 0.22;
        }
      }
    }
    if (bay.watcher.visible) {
      // Dedicated PS2 Silent Hill PATCHBAY_OPERATOR CCTV Poses (ZERO generic guard walk!)
      const opN = bay.watcher.userData.opNodes || {};
      const qSec = Math.floor(nowSec * 6.0) / 6.0; // 6fps frame-stuttered horror motion!
      if (s % 3 === 0) {
        // Pose A: Turned toward corridor phone junction box jabbing wrist phone-plugs at 9Hz + sudden 135-deg head snap!
        bay.watcher.position.set(-0.65, 0.0, -3.10);
        bay.watcher.rotation.set(0, -Math.PI * 0.35, 0);
        if (opN.ForeArmRNode) opN.ForeArmRNode.rotation.x = 0.65 + Math.sin(nowSec * 52.0) * 0.22;
        if (opN.NeckTwistNode) opN.NeckTwistNode.rotation.y = (Math.sin(qSec * 1.1) > 0.72) ? 2.15 : 0.25;
      } else if (s % 3 === 1 && state.mode === "playing") {
        // Pose B: Hanging upside-down from ceiling cable duct right in front of upper CCTV lens (PIR stays dead dark!)
        bay.watcher.position.set(0.18, 2.74, -0.65);
        bay.watcher.rotation.set(0, 0, Math.PI + Math.sin(qSec * 2.2) * 0.06);
      } else {
        // Pose C: 6fps frame-stuttered S-bent marionette sway facing CCTV lens with dangling wrist brass plugs
        bay.watcher.position.set(-0.15 + Math.sin(qSec * 0.9) * 0.20, 0.0, -3.15);
        bay.watcher.rotation.set(0, -0.16 + (Math.sin(qSec * 6.5) > 0.88 ? 0.34 : 0.0), 0);
        if (opN.CordBundleLNode) opN.CordBundleLNode.rotation.z = Math.sin(qSec * 4.2) * 0.18;
        if (opN.CordBundleRNode) opN.CordBundleRNode.rotation.z = -Math.cos(qSec * 3.8) * 0.18;
      }
    }

    const pirActive = (hasActor && inc.pirLightsUp) || titlePreviewLit;
    bay.pirLight.intensity = pirActive ? 17.5 : 0.0;
    if (bay.pirBar) {
      bay.pirBar.material = pirActive ? bay.matPirTubeOn : bay.matPirTubeOff;
    }
    if (consoleRefs.pirLeds[s]) {
      consoleRefs.pirLeds[s].material = pirActive ? matLedPirOn : matLedOff;
    }
  }

  // Handset lift animation & incoming call flasher
  if (consoleRefs.handset) {
    const targetY = state.handsetLifted ? consoleRefs.handsetRestPos.y + 0.16 : consoleRefs.handsetRestPos.y;
    const targetZ = state.handsetLifted ? consoleRefs.handsetRestPos.z + 0.12 : consoleRefs.handsetRestPos.z;
    consoleRefs.handset.position.y += (targetY - consoleRefs.handset.position.y) * Math.min(1, dt * 10);
    consoleRefs.handset.position.z += (targetZ - consoleRefs.handset.position.z) * Math.min(1, dt * 10);
  }
  if (consoleRefs.phoneRingLed) {
    const ringing = state.mode === "playing" && !state.handsetLifted;
    if (ringing) {
      state.ringPulseTimer += dt;
      if (state.ringPulseTimer > 2.8) {
        state.ringPulseTimer = 0;
        audio.playPhoneBellBurst();
      }
    }
    const blink = ringing && Math.sin(nowSec * 14.0) > 0;
    consoleRefs.phoneRingLed.material = blink ? matLedAlarmOn : matLedOff;
  }

  // Camera orientation (with subtle shutter-impact tremor) & 3D hover raycast
  const jx = state.shakeAmp > 0 ? Math.sin(nowSec * 62.0) * state.shakeAmp : 0;
  const jy = state.shakeAmp > 0 ? Math.cos(nowSec * 49.0) * state.shakeAmp : 0;
  playerCam.rotation.order = "YXZ";
  playerCam.rotation.set(state.lookPitch + jy, state.lookYaw + jx, 0);

  if (state.mode === "playing") {
    if (state.resolvingTimer > 0 && state.resolveBanner) {
      focusLabel.textContent = state.resolveBanner;
      focusLabel.classList.remove("hidden");
    } else {
      raycaster.setFromCamera(pointerNDC, playerCam);
      const hits = raycaster.intersectObjects(consoleRefs.interactables, false);
      hoveredAction = hits.length > 0 ? hits[0].object.userData.action : null;
      if (hoveredAction) {
        focusLabel.textContent = hoveredAction.label;
        focusLabel.classList.remove("hidden");
      } else {
        focusLabel.classList.add("hidden");
      }
    }
  }

  // Render 3 Live Surveillance Sub-Cameras into CRT RenderTargets!
  for (let i = 0; i < 3; i++) {
    const secIdx = (state.camBankOffset + i) % 6;
    const bay = sectorBays[secIdx];
    if (bay && consoleRefs.crtMaterials[i]) {
      subCam.position.copy(bay.camPos);
      subCam.lookAt(bay.camLook);
      renderer.setRenderTarget(crtRTs[i]);
      renderer.render(facilityScene, subCam);
      consoleRefs.crtMaterials[i].uniforms.uOSD.value = sectorOSDTexs[secIdx];
      consoleRefs.crtMaterials[i].uniforms.uTime.value = nowSec;
      consoleRefs.crtMaterials[i].uniforms.uStaticBurst.value = state.staticBurst;
    }
  }

  if (renderStyle === "lowpoly" && lowPolyRT) {
    renderer.setRenderTarget(lowPolyRT);
    renderer.render(consoleScene, playerCam);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  } else {
    renderer.setRenderTarget(null);
    renderer.render(consoleScene, playerCam);
  }
}

let lastMs = performance.now();
let framesRendered = 0;

function tick(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastMs) * 0.001);
  lastMs = nowMs;
  try {
    updateWorld(dt, nowMs * 0.001);
  } catch (err) {
    console.error("[watchboard tick guard]", err);
  }
  framesRendered += 1;
  if (framesRendered === 4 && FREEZE_FRAME) {
    document.body.dataset.ready = "1";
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
  requestAnimationFrame(tick);
}

(async function init() {
  setupInputs();
  const _vtKeepAlive = setInterval(() => {}, 16);
  try {
    await buildScenes();
  } finally {
    clearInterval(_vtKeepAlive);
  }

  // Automated Playtest & Debug Team E2E Verification Hook (`?e2e_watchboard=1`)
  if (PARAMS.get("e2e_watchboard") === "1") {
    // 1) Test Breaker Limit (cannot close 3 shutters simultaneously) — blocks "close all 6" cheese!
    startShift();
    const s0 = toggleSectorShutter(0);
    const s1 = toggleSectorShutter(1);
    const s2Blocked = !toggleSectorShutter(2); // 3rd shutter must be rejected by 2-breaker cap!

    // 2) Test False-Positive Human Block Failure (Incident 1: blocking Sector 0 must fail with specific hint)
    startShift();
    pickupOrReplayPhone();
    toggleSectorShutter(0);
    confirmCurrentIncidentDecision(true);
    const humanBlockFailed = state.mode === "breach" && breachReasonEl.textContent.includes("生存作業員");

    // 3) Test Reckless Pass Failure (Incident 2: Anomaly in Sector 1 left open -> must trigger BREACH)
    startShift();
    setupIncident(1);
    pickupOrReplayPhone();
    confirmCurrentIncidentDecision(true);
    const recklessBreached = state.mode === "breach" && breachReasonEl.textContent.includes("人感センサー");

    // 4) Test Spoofed-Voice Trap (Incident 4: claims CAM 04 [sector 3], actually in CAM 05 [sector 4])
    startShift();
    setupIncident(3);
    pickupOrReplayPhone();
    toggleSectorShutter(3); // Blindly trusting voice instead of checking CRT/PIR LED!
    confirmCurrentIncidentDecision(true);
    const spoofTrapCaughtBlindTrust = state.mode === "breach" && breachReasonEl.textContent.includes("第5区画");

    // 4b) Test Law #3 Vending-Machine Light Decoy Trap (Incident 5: CAM 03 has vending light while ceiling PIR is OFF)
    startShift();
    setupIncident(4);
    pickupOrReplayPhone();
    confirmCurrentIncidentDecision(true);
    const vendingDecoyCaught = state.mode === "breach" && breachReasonEl.textContent.includes("自販機");

    // 4c) Test Spatial Booth Window Breach Scare (`breach_anim` spawns `boothStalker` outside wire glass!)
    startShift();
    setupIncident(1);
    pickupOrReplayPhone();
    confirmCurrentIncidentDecision(false); // Non-instant breach triggers `breach_anim`!
    updateWorld(0.45, 2.2);
    const breachWindowScareOk =
      state.mode === "breach_anim" &&
      Boolean(consoleRefs.boothStalker && consoleRefs.boothStalker.visible && consoleRefs.boothStalker.position.z > -1.8);

    // 5) Full 6-Incident Tactical Deduction Clear Run + Shutter Impact Payoff Timer Test!
    startShift();
    setupIncident(1);
    pickupOrReplayPhone();
    toggleSectorShutter(1);
    confirmCurrentIncidentDecision(false); // Non-instant: must arm 1.1s shutter-slam payoff banner!
    const impactPayoffArmed = state.resolvingTimer > 0.9 && state.resolveBanner.includes("異形隔離成功");

    startShift();
    for (let k = 0; k < INCIDENTS.length; k++) {
      const inc = INCIDENTS[k];
      pickupOrReplayPhone();
      cycleCameras();
      if (inc.isAnomaly) {
        toggleSectorShutter(inc.actualSector);
      }
      confirmCurrentIncidentDecision(true);
    }
    const fullClearOk =
      state.mode === "cleared" &&
      state.savedHumans === 3 &&
      state.isolatedAnomalies === 3 &&
      impactPayoffArmed &&
      vendingDecoyCaught &&
      breachWindowScareOk;
    const hasShareUrl = shareXLink.href.includes(encodeURIComponent("https://mujinowa.github.io/watchboard/"));

    // 6) Debug Team: Warm up GPU scene uploads across all 6 camera sectors + both render styles once, then verify 0 leak across 12 retries + 20 toggles
    startShift();
    for (let bank = 0; bank < 4; bank++) {
      state.camBankOffset = bank;
      setupIncident(bank % INCIDENTS.length);
      updateWorld(0.016, 0.4 + bank * 0.05);
    }
    renderStyle = "lowpoly";
    updateWorld(0.016, 0.7);
    renderStyle = "midpoly";
    updateWorld(0.016, 0.8);

    const geomBefore = renderer.info.memory.geometries;
    const texBefore = renderer.info.memory.textures;
    for (let r = 0; r < 12; r++) {
      startShift();
      cycleCameras();
      toggleSectorShutter(r % 6);
      updateWorld(0.016, 1.0 + r * 0.1);
    }
    for (let v = 0; v < 20; v++) {
      renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
      updateStyleLabel();
      updateWorld(0.016, 2.5 + v * 0.05);
    }
    hoveredAction = { type: "cycle_cam", label: "test" };
    window.dispatchEvent(new Event("blur"));
    const blurClearedHover = hoveredAction === null;
    const geomDelta = renderer.info.memory.geometries - geomBefore;
    const texDelta = renderer.info.memory.textures - texBefore;

    // Leave final frame on cleared state for clean DOM audit
    startShift();
    for (let k = 0; k < INCIDENTS.length; k++) {
      const inc = INCIDENTS[k];
      pickupOrReplayPhone();
      if (inc.isAnomaly) toggleSectorShutter(inc.actualSector);
      confirmCurrentIncidentDecision(true);
    }
    updateWorld(0.016, 3.6);

    const crtCount = consoleRefs.crtMaterials.filter(Boolean).length;
    const leverCount = consoleRefs.shutterLevers.filter(Boolean).length;
    const pirLedCount = consoleRefs.pirLeds.filter(Boolean).length;
    const alarmLedCount = consoleRefs.alarmLeds.filter(Boolean).length;

    document.body.dataset.watchboardE2e = JSON.stringify({
      breaker_2_cap_enforced: s0 && s1 && s2Blocked,
      human_false_positive_caught: humanBlockFailed,
      reckless_anomaly_pass_breached: recklessBreached,
      spoof_voice_trap_enforced: spoofTrapCaughtBlindTrust,
      full_5_incident_deduction_cleared: fullClearOk,
      saved_humans: state.savedHumans,
      isolated_anomalies: state.isolatedAnomalies,
      share_url_ok: hasShareUrl,
      crt_screens_bound: crtCount,
      shutter_levers_bound: leverCount,
      pir_leds_bound: pirLedCount,
      alarm_leds_bound: alarmLedCount,
      handset_bound: Boolean(consoleRefs.handset),
      blur_reset_ok: blurClearedHover,
      geometries_delta: geomDelta,
      textures_delta: texDelta,
      passed:
        s0 &&
        s1 &&
        s2Blocked &&
        humanBlockFailed &&
        recklessBreached &&
        spoofTrapCaughtBlindTrust &&
        fullClearOk &&
        hasShareUrl &&
        crtCount === 3 &&
        leverCount === 6 &&
        pirLedCount === 6 &&
        alarmLedCount === 6 &&
        Boolean(consoleRefs.handset) &&
        blurClearedHover &&
        geomDelta === 0 &&
        texDelta === 0,
    });
  } else if (AUDIT_MODE === "playing") {
    startShift();
    setupIncident(1); // Incident 02: B2F_WATCHER visible inside center CRT (CAM 02) while PIR stays dead dark!
    state.camBankOffset = 0; // Left=CAM 01, Center=CAM 02 (with B2F_WATCHER & Sedan), Right=CAM 03 (with Vending Kiosk!)
    pickupOrReplayPhone();
    state.handsetLifted = false; // Show full 600-A2 rotary telephone silhouette with handset seated on cradle!
    toggleSectorShutter(0);
  } else if (AUDIT_MODE === "breach_scare") {
    startShift();
    setupIncident(1);
    pickupOrReplayPhone();
    confirmCurrentIncidentDecision(false); // Triggers `breach_anim`!
    // Advance `breach_anim` to climax for frozen stills, or full 2.65s corridor-to-glass rush for live video capture!
    state.breachAnimTimer = FREEZE_FRAME ? 0.35 : 2.65;
    state.shakeAmp = 0.0;
    state.lookYaw = 0.0;
    state.lookPitch = -0.02;
    if (consoleRefs.boothStalker) {
      consoleRefs.boothStalker.visible = true;
      consoleRefs.boothStalker.position.set(0.0, -0.18, -1.14);
      consoleRefs.boothStalker.rotation.y = 0.0;
    }
  } else if (AUDIT_MODE === "gif_seq") {
    const step = parseInt(PARAMS.get("step") || "0", 10);
    startShift();
    setupIncident(1);
    if (quickActionsStrip) quickActionsStrip.classList.add("hidden");
    phoneTranscript.classList.add("hidden");
    focusLabel.classList.add("hidden");
    // 14-frame dramatic narrative sequence for `watchboard_preview.gif`!
    if (step <= 2) {
      // Looking slightly left toward ringing black telephone; handset lifts on step 2
      state.lookYaw = 0.16 - step * 0.06;
      state.camBankOffset = 1; // CRTs initially on CAM 02/03/04
      if (step >= 2) state.handsetLifted = true;
    } else if (step <= 7) {
      // Channel switches with static burst to CAM 01/02/03; B2F_WATCHER twitches inside center CRT under dead PIR bar!
      state.handsetLifted = true;
      state.lookYaw = 0.0;
      state.camBankOffset = 0;
      if (step === 3) state.staticBurst = 0.65;
      if (sectorBays[1] && sectorBays[1].watcher) {
        sectorBays[1].watcher.position.z = -3.45 + (step - 3) * 0.22;
      }
    } else {
      // Guard flips down Red Lever #2 -> steel fire shutter slams down inside CAM 02 & isolates B2F_WATCHER!
      state.handsetLifted = true;
      state.lookYaw = 0.0;
      state.lookPitch = -0.29;
      state.camBankOffset = 0;
      state.shutterClosed[1] = true;
      syncShutterVisuals();
      const prog = Math.min(1.0, (step - 7) / 3.0);
      if (sectorBays[1] && sectorBays[1].curtain) {
        sectorBays[1].curtain.position.y = 1.72 - prog * (1.72 - 0.15);
      }
      if (step === 11) state.staticBurst = 0.55;
    }
  } else if (AUDIT_MODE === "cleared") {
    startShift();
    for (let k = 0; k < INCIDENTS.length; k++) {
      const inc = INCIDENTS[k];
      pickupOrReplayPhone();
      if (inc.isAnomaly) toggleSectorShutter(inc.actualSector);
      confirmCurrentIncidentDecision(true);
    }
  }

  // Instant Playable Boot (`ロード画面明けですぐ遊べる状態` unless `?title=1` is requested!)
  if (PARAMS.get("e2e_watchboard") !== "1" && !AUDIT_MODE && PARAMS.get("title") !== "1") {
    startShift();
  }
  window.addEventListener("pointerdown", () => { if (state.mode === "playing") audio.unlock(); }, { passive: true });
  window.addEventListener("keydown", () => { if (state.mode === "playing") audio.unlock(); }, { passive: true });

  await mjLoader.yieldFrame("監視モニター・シェーダを最適化中", 96);
  try {
    renderer.compile(facilityScene, subCam);
    renderer.compile(consoleScene, playerCam);
  } catch (_) {}
  updateWorld(0.016, 0.5);
  mjLoader.finish();
  requestAnimationFrame(tick);
})().catch((err) => {
  mjLoader.finish();
  document.body.dataset.wbErr = String(err && (err.stack || err));
});
