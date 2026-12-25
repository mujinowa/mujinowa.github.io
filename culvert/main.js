// CULVERT SPECIMEN (暗渠検体 — B3F湧水処理槽 —) v1.0 Staging Build
// Studio: ムジノワ (mujinowa)
// Central Subterranean Facility Trilogy Part 3 (B1F Watchboard -> B2F Jinkan -> B3F Culvert Sump).
// Uses shared `water_optics.js` (Beer-Lambert absorption, Schlick Fresnel, Voronoise caustics) & `water_audio.js`
// (Minnaert bubble resonance + U-NEXT『にんげんこわい』Rakugo line-stop acoustic vacuum) + `B2F_WATCHER v5.3`.

import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import {
  WATER_PRESETS,
  createSubmergedBasinMaterial,
  createWaterSurfaceMaterial,
  createTravelingWaveSpecimenMaterial,
  buildSegmentedSpecimenGeometry,
  EthologicalSpecimenController,
} from "../vendor/water_optics.js";
import { HydroAcousticEngine } from "../vendor/water_audio.js";

const PARAMS = new URLSearchParams(window.location.search);
const AUDIT_MODE = PARAMS.get("audit") || "";
const FREEZE_FRAME = PARAMS.get("freeze") === "1";
const RUN_E2E = PARAMS.get("e2e_culvert") === "1";

const canvas = document.getElementById("stage");
const focusLabel = document.getElementById("focus-label");
const ledgerEl = document.getElementById("specimen-ledger");
const quickStrip = document.getElementById("pit-quick-actions");
const qaDropBtn = document.getElementById("qa-drop-btn");
const qaPullBtn = document.getElementById("qa-pull-btn");
const qaReagentBtn = document.getElementById("qa-reagent-btn");
const qaV1Btn = document.getElementById("qa-v1-btn");
const qaV2Btn = document.getElementById("qa-v2-btn");
const qaV3Btn = document.getElementById("qa-v3-btn");
const qaConfirmBtn = document.getElementById("qa-confirm-btn");
const titleOverlay = document.getElementById("title-overlay");
const breachOverlay = document.getElementById("breach-overlay");
const clearOverlay = document.getElementById("clear-overlay");
const breachReasonEl = document.getElementById("breach-reason");
const styleToggleBtn = document.getElementById("style-toggle-btn");
const recNormalEl = document.getElementById("rec-normal");
const recSealedEl = document.getElementById("rec-sealed");
const recLevelEl = document.getElementById("rec-level");
const shareXLink = document.getElementById("share-x-link");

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
renderer.toneMappingExposure = 1.22;

const hydroAudio = new HydroAcousticEngine();
hydroAudio.mode = "sump";
let renderStyle = PARAMS.get("style") === "lowpoly" ? "lowpoly" : "midpoly";

// --- Team A Low-Poly Bayer 4x4 Ordered Dithering Post-Process ---
let lowPolyRT = null;
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const lowPolyMat = new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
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
  styleToggleBtn.textContent = renderStyle === "midpoly" ? "点検映像：標準 [V]" : "点検映像：粗粒子 [V]";
}
updateStyleLabel();

// --- 5 Water Deduction Cases (Zero timing bars! Pure sound + pH/H2S reagent + 1994 blueprint contradiction!) ---
const SAMPLES = [
  {
    id: "検体 01 / 05",
    targetDepth: 0.44,
    isAnomaly: false,
    correctClosedValve: -1, // -1 = keep all open (normal discharge)
    specimenName: "河川砂礫・湿潤落葉片（水温 14.2℃）",
    reagentReport: "BTB試薬：冷緑青（中性 pH 7.1） ／ 酢酸鉛試験紙：変化なし（H2S 陰性）",
    deductionHint: "図面 V-01 北東雨水幹線（pH6.8-7.4 / H2S陰性 / 14℃）の正常流入と一致",
    failOpenMsg: "",
    failWrongValveMsg: "正常な北東雨水幹線を誤閉鎖し、処理槽が溢水した",
    trayColor: 0x3b4a59,
    reagentColor: 0x2f5f68,
  },
  {
    id: "検体 02 / 05",
    targetDepth: 0.78,
    isAnomaly: true,
    correctClosedValve: 2, // Valve index 2 = V-03 北壁旧暗渠 (1994コンクリート閉塞済のはず!)
    specimenName: "無眼の白化洞窟ヨコエビ個体（水温 9.3℃・氷冷）",
    reagentReport: "BTB試薬：強酸変色（pH 4.1） ／ 酢酸鉛試験紙：黒変（硫化水素 H2S 陽性）",
    deductionHint: "矛盾検知：1994年閉塞済のはずの V-03 旧地下水脈（9℃・pH4帯）から洞窟生物が逆流",
    failOpenMsg: "1994年閉塞暗渠（V-03）の強酸逆流を見逃し、槽底から異形が侵入した",
    failWrongValveMsg: "逆流元ではない系統を閉鎖したため、V-03 旧暗渠の水圧が突破した",
    trayColor: 0x8ea0b2,
    reagentColor: 0x4b4258,
  },
  {
    id: "検体 03 / 05",
    targetDepth: 0.50,
    isAnomaly: false,
    correctClosedValve: -1,
    specimenName: "アスファルト微粒・タイヤ摩耗粉（水温 17.4℃）",
    reagentReport: "BTB試薬：冷青色（弱アルカリ pH 8.1・床洗浄剤） ／ 酢酸鉛試験紙：変化なし（H2S 陰性）",
    deductionHint: "図面 V-02 B2F駐車場排水管（pH7.8-8.5 / H2S陰性 / 17℃）の通常洗浄水と一致",
    failOpenMsg: "",
    failWrongValveMsg: "正常なB2F洗浄排水を誤閉鎖し、上層グリストラップが逆流破断した",
    trayColor: 0x242c35,
    reagentColor: 0x264e73,
  },
  {
    id: "検体 04 / 05",
    targetDepth: 0.94,
    isAnomaly: true,
    correctClosedValve: 1, // Valve index 1 = V-02 B2F駐車場排水連絡管 (anomaly crawling down from B2F!)
    specimenName: "黒油と洗浄泡が付着した千切れた冷銀反射テープ（水温 17.6℃）",
    reagentReport: "BTB試薬：冷青色（弱アルカリ pH 8.2） ／ 酢酸鉛試験紙：即時黒変（腐敗 H2S 陽性！）",
    deductionHint: "矛盾検知：水温17.6℃・pH8.2は V-02 B2F連絡管だが、H2S陽性と巡回服反射帯が混入",
    failOpenMsg: "B2F駐車場連絡管（V-02）を伝って降下してきた巡回異形の侵入を許した",
    failWrongValveMsg: "V-02 B2F連絡管を開放したまま別弁を閉め、排水竪管から異形が到達した",
    trayColor: 0x627080,
    reagentColor: 0x1e2631,
  },
  {
    id: "検体 05 / 05",
    targetDepth: 1.16,
    isAnomaly: true,
    correctClosedValve: 2, // V-03 北壁旧暗渠 最終決壊
    specimenName: "水没腐食した警備課巡回証『NO.04-B2』付着石灰塊（水温 9.1℃）",
    reagentReport: "BTB試薬：強酸反応（pH 3.9） ／ 酢酸鉛試験紙：全面黒変（高濃度 H2S 陽性）",
    deductionHint: "図面自己矛盾：左図面の1994閉塞立会人『NO.04』本人の巡回証が、V-03閉塞壁の内側から浮上中",
    failOpenMsg: "V-03 北壁旧暗渠の止水弁を閉鎖せず、水面下から『それ』に引きずり込まれた",
    failWrongValveMsg: "V-03 旧暗渠を閉鎖し損ね、800mm暗渠口から『それ』が浮上突破した",
    trayColor: 0x738496,
    reagentColor: 0x161b24,
  },
];

// --- 3D World Setup: B3F Sump Vault & Parapet Desk ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070b);
scene.fog = new THREE.FogExp2(0x04070b, 0.085);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.05, 28);
function updateCameraFraming() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.aspect = aspect;
  if (aspect < 1.2) {
    const narrow = THREE.MathUtils.clamp((1.2 - aspect) / 0.74, 0, 1);
    camera.fov = 53 + narrow * 24;
    camera.position.set(0, 1.26 + narrow * 0.28, 1.84 + narrow * 0.68);
  } else {
    // Frame both the flooded B3F sump pit AND the front parapet (1994 blueprint + 3 valve wheels + reagent dish)!
    camera.fov = 53;
    camera.position.set(0, 1.24, 1.82);
  }
  camera.updateProjectionMatrix();
}
updateCameraFraming();

const hemi = new THREE.HemisphereLight(0xb2cef0, 0x090e15, 0.46);
scene.add(hemi);

// T2 Greenberg 6200K + Shutter Island Ward-C Inverse-Square Single-Point Inspection Rig (ZERO yellow!)
const pitSpot = new THREE.SpotLight(0xdceeff, 18.5, 8.2, Math.PI * 0.44, 0.56, 1.75);
pitSpot.position.set(0.38, 2.18, 1.05);
pitSpot.target.position.set(0.0, -0.10, 0.28);
scene.add(pitSpot, pitSpot.target);

const lateralRim = new THREE.DirectionalLight(0x9bc4ee, 0.72);
lateralRim.position.set(-1.4, 1.8, 0.6);
scene.add(lateralRim);

const culvertMouthRim = new THREE.PointLight(0x8db8e4, 0.45, 3.2, 1.8);
culvertMouthRim.position.set(0.28, 0.35, -0.52);
scene.add(culvertMouthRim);

const BASIN_W = 2.4;
const BASIN_D = 1.65;
const DEPTH_M = WATER_PRESETS.sump.depthMeters;
const sumpPreset = WATER_PRESETS.sump;

const basinMat = createSubmergedBasinMaterial(sumpPreset);
basinMat.uniforms.uIsSump.value = 1.0;
const waterMat = createWaterSurfaceMaterial(sumpPreset);
waterMat.uniforms.uIsSump.value = 1.0;

function colorGeometry(geom, r, g, b) {
  const gNonIdx = geom.index ? geom.toNonIndexed() : geom.clone();
  const cnt = gNonIdx.attributes.position.count;
  const cols = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) {
    cols[i * 3] = r;
    cols[i * 3 + 1] = g;
    cols[i * 3 + 2] = b;
  }
  gNonIdx.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  geom.dispose();
  return gNonIdx;
}

function buildSumpBasinGeometry() {
  const parts = [];
  const wallThick = 0.16;
  const wallH = DEPTH_M + 0.24;

  const floor = new THREE.BoxGeometry(BASIN_W, 0.08, BASIN_D, 12, 1, 10);
  floor.translate(0, -DEPTH_M - 0.04, 0);
  parts.push(colorGeometry(floor, 0.18, 0.22, 0.27));

  const wN = new THREE.BoxGeometry(BASIN_W + wallThick * 2, wallH, wallThick);
  wN.translate(0, -DEPTH_M + wallH * 0.5, -BASIN_D * 0.5 - wallThick * 0.5);
  const wS = new THREE.BoxGeometry(BASIN_W + wallThick * 2, wallH, 0.34);
  wS.translate(0, -DEPTH_M + wallH * 0.5, BASIN_D * 0.5 + 0.17);
  const wW = new THREE.BoxGeometry(wallThick, wallH, BASIN_D);
  wW.translate(-BASIN_W * 0.5 - wallThick * 0.5, -DEPTH_M + wallH * 0.5, 0);
  const wE = new THREE.BoxGeometry(wallThick, wallH, BASIN_D);
  wE.translate(BASIN_W * 0.5 + wallThick * 0.5, -DEPTH_M + wallH * 0.5, 0);
  for (const wg of [wN, wS, wW, wE]) parts.push(colorGeometry(wg, 0.16, 0.20, 0.25));

  for (let s = 0; s < 3; s++) {
    const step = new THREE.BoxGeometry(0.62, 0.18, 0.32);
    step.translate(-BASIN_W * 0.5 + 0.34, -0.22 - s * 0.24, 0.38 - s * 0.22);
    parts.push(colorGeometry(step, 0.21, 0.26, 0.32));
  }

  // V-03 North Wall 800mm Half-Submerged Culvert Arch & Dark Tunnel Mouth (matching Gate-1 Key Visual!)
  const flange = new THREE.TorusGeometry(0.40, 0.044, 14, 32);
  flange.translate(0.14, 0.06, -BASIN_D * 0.5 + 0.03);
  parts.push(colorGeometry(flange, 0.16, 0.20, 0.25));

  const pipe = new THREE.CylinderGeometry(0.38, 0.38, 0.52, 28, 1, false);
  pipe.rotateX(Math.PI * 0.5);
  pipe.translate(0.14, 0.06, -BASIN_D * 0.5 - 0.16);
  parts.push(colorGeometry(pipe, 0.015, 0.022, 0.032));

  // Dark Cast-Iron Corner Drainage Risers (V-01 East & V-02 West) with Pipe-Clamp Flanges
  for (const [px, cr, cg, cb] of [[-1.04, 0.11, 0.14, 0.18], [1.04, 0.11, 0.14, 0.18]]) {
    const riser = new THREE.CylinderGeometry(0.052, 0.052, wallH + 0.45, 18);
    riser.translate(px, -DEPTH_M + (wallH + 0.45) * 0.5, -BASIN_D * 0.5 + 0.09);
    parts.push(colorGeometry(riser, cr, cg, cb));
    const clamp = new THREE.CylinderGeometry(0.072, 0.072, 0.035, 16);
    clamp.translate(px, 0.24, -BASIN_D * 0.5 + 0.09);
    parts.push(colorGeometry(clamp, 0.15, 0.19, 0.24));
  }

  let total = 0;
  for (const p of parts) total += p.attributes.position.count;
  const posArr = new Float32Array(total * 3);
  const nrmArr = new Float32Array(total * 3);
  const colArr = new Float32Array(total * 3);
  let off = 0;
  for (const p of parts) {
    posArr.set(p.attributes.position.array, off);
    nrmArr.set(p.attributes.normal.array, off);
    colArr.set(p.attributes.color.array, off);
    off += p.attributes.position.count * 3;
    p.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(nrmArr, 3));
  merged.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
  return merged;
}

const basinMesh = new THREE.Mesh(buildSumpBasinGeometry(), basinMat);
scene.add(basinMesh);

const waterGeom = new THREE.PlaneGeometry(BASIN_W, BASIN_D, 72, 48);
waterGeom.rotateX(-Math.PI * 0.5);
const waterMesh = new THREE.Mesh(waterGeom, waterMat);
waterMesh.name = "SumpWaterSurface";
scene.add(waterMesh);

// Enclosing B3F Form-Tie Poured Concrete Vault Walls & Wet Front Parapet Slab (matching Gate-1 Key Visual `kv_subterranean_culvert_01.png`!)
function makeFormTieConcreteTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#2b323a";
  g.fillRect(0, 0, 512, 512);

  // Subtle cold concrete aggregate noise & vertical damp water seepage streaks (ZERO warm yellow!)
  let seed = 199409;
  const rnd = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 2400; i++) {
    const x = Math.floor(rnd() * 512);
    const y = Math.floor(rnd() * 512);
    const v = 34 + Math.floor(rnd() * 24);
    g.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
    g.fillRect(x, y, 3, 3);
  }
  for (let s = 0; s < 28; s++) {
    const sx = Math.floor(rnd() * 500);
    const sw = 4 + Math.floor(rnd() * 14);
    const sh = 120 + Math.floor(rnd() * 380);
    const grad = g.createLinearGradient(0, 0, 0, sh);
    grad.addColorStop(0, "rgba(14, 19, 25, 0.42)");
    grad.addColorStop(1, "rgba(14, 19, 25, 0.0)");
    g.fillStyle = grad;
    g.fillRect(sx, 0, sw, sh);
  }

  // Japanese architectural form-board seam lines (`型枠パネル目地`) & P-con tie-rod holes (`セパレータ穴`)
  g.strokeStyle = "rgba(16, 20, 26, 0.65)";
  g.lineWidth = 2;
  for (const x of [128, 256, 384]) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke();
  }
  for (const y of [170, 340]) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
  }
  for (const y of [85, 255, 425]) {
    for (const x of [64, 192, 320, 448]) {
      g.fillStyle = "#12161c";
      g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(120, 136, 152, 0.25)";
      g.lineWidth = 1;
      g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const concreteTex = makeFormTieConcreteTexture();
const vaultMat = new THREE.MeshStandardMaterial({ map: concreteTex, color: 0x8ea0b2, roughness: 0.86, metalness: 0.04 });
const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.4, 0.2), vaultMat);
backWall.position.set(0, 0.9, -1.02);
const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 4.2), vaultMat);
leftWall.position.set(-1.38, 0.9, 0.4);
const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 4.2), vaultMat);
rightWall.position.set(1.38, 0.9, 0.4);
// Wet foreground concrete parapet curb (matching Gate-1 Key Visual foreground!)
const parapetSlab = new THREE.Mesh(
  new THREE.BoxGeometry(2.96, 0.26, 0.42),
  new THREE.MeshStandardMaterial({ map: concreteTex, color: 0x7c8e9f, roughness: 0.36, metalness: 0.08 })
);
parapetSlab.position.set(0, 0.12, 0.98);
scene.add(backWall, leftWall, rightWall, parapetSlab);

// Ethological Submerged Culvert Specimens (Traveling-Wave Spine + Pause-Dart FSM)
const specimenGeom = buildSegmentedSpecimenGeometry(0.24, 0.036, 0.044);
const specimens = [];
for (let i = 0; i < 3; i++) {
  const spMat = createTravelingWaveSpecimenMaterial(0x6e8296);
  spMat.uniforms.uDepthDarken.value = 0.54;
  const m = new THREE.Mesh(specimenGeom, spMat);
  const yD = -0.38 - i * 0.24;
  m.position.set((i - 1) * 0.45, yD, -0.25 + i * 0.18);
  scene.add(m);
  specimens.push(new EthologicalSpecimenController(m, spMat, { x: 0.95, z: 0.65 }, yD, 31 + i));
}

// Brass Plumb-Bob Wire Gauge (`sumpBobberGroup`)
const bobberGroup = new THREE.Group();
const wireMat = new THREE.MeshStandardMaterial({ color: 0x8da4bc, roughness: 0.32, metalness: 0.78 });
const floatMat = new THREE.MeshStandardMaterial({ color: 0xb8cee4, roughness: 0.28, metalness: 0.35 });
const wireMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 1.45, 8), wireMat);
wireMesh.position.y = 0.68;
const floatMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.013, 0.082, 16), floatMat);
floatMesh.name = "GaugeBobber";
bobberGroup.add(wireMesh, floatMesh);
bobberGroup.position.set(0.08, 0.02, 0.05);
scene.add(bobberGroup);

// --- Diegetic Prop 1: Left Parapet 1994 Brushed-Aluminum Clipboard & Damp Cyanotype (`blueprint_clipboard_1994.glb`) ---
const blueprintGroup = new THREE.Group();
blueprintGroup.position.set(-0.46, 0.253, 0.96);
blueprintGroup.rotation.set(0.14, 0.10, -0.02);
scene.add(blueprintGroup);

function loadBlueprintClipboardGLB() {
  return new Promise((resolve) => {
    const loader = new GLTFLoader();
    loader.load(
      "./assets/blueprint_clipboard_1994.glb",
      (gltf) => {
        const model = gltf.scene;
        model.scale.setScalar(1.06);
        // Orient clipboard so stamped metal spring-clip sits at top (-Z) and CAD text faces player (+Z) upright!
        model.rotation.y = Math.PI;
        model.traverse((o) => {
          if (o.isMesh) {
            o.name = "Blueprint1994";
            o.userData.isBlueprint = true;
          }
        });
        blueprintGroup.add(model);
        resolve();
      },
      undefined,
      () => resolve()
    );
  });
}

// --- Diegetic Prop 2: Right Parapet 18-8 Stainless Tray, Borosilicate Dropper Bottles & 90mm Petri Dish (`culvert_lab_kit.glb`) ---
const trayGroup = new THREE.Group();
trayGroup.position.set(0.43, 0.252, 0.96);
trayGroup.rotation.set(0.12, -0.10, 0.02);
scene.add(trayGroup);

const dishLiquidMat = new THREE.MeshStandardMaterial({ color: 0x16222e, roughness: 0.12, metalness: 0.08 });
const specimenChunkMat = new THREE.MeshStandardMaterial({ color: 0x627486, roughness: 0.42, metalness: 0.16 });
const specimenChunk = new THREE.Mesh(new THREE.SphereGeometry(0.024, 20, 16), specimenChunkMat);
specimenChunk.scale.set(1.35, 0.55, 0.95);
specimenChunk.position.set(0.082, 0.015, -0.010);
specimenChunk.visible = false;
specimenChunk.name = "RetrievedSpecimenMesh";
specimenChunk.userData.isReagentKit = true;
trayGroup.add(specimenChunk);

function loadCulvertLabKitGLB() {
  return new Promise((resolve) => {
    const loader = new GLTFLoader();
    loader.load(
      "./assets/culvert_lab_kit.glb",
      (gltf) => {
        const model = gltf.scene;
        model.scale.setScalar(1.04);
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.userData.isReagentKit = true;
          if (o.name === "ReagentDish") {
            o.material = dishLiquidMat;
            specimenChunk.position.set(o.position.x * 1.04, o.position.y * 1.04 + 0.012, o.position.z * 1.04);
          } else if (
            o.name.includes("Glass") ||
            o.name.includes("Liquid") ||
            o.name.includes("Pipette")
          ) {
            const isInnerLiq = o.name.includes("Liquid");
            o.material = new THREE.MeshStandardMaterial({
              color: isInnerLiq ? 0x2b4156 : 0x9ec0de,
              roughness: 0.04,
              metalness: 0.18,
              transparent: true,
              opacity: isInnerLiq ? 0.54 : 0.34,
              depthWrite: false,
            });
          }
        });
        trayGroup.add(model);
        resolve();
      },
      undefined,
      () => resolve()
    );
  });
}

// --- Diegetic Prop 3: Front Parapet 3 Cast-Iron Rising-Stem Sluice Gate Pedestals (`sluice_valve_pedestal.glb` from Gate-2 Turnaround Ref!) ---
const VALVE_META = [
  { code: "V-01", label: "止水弁 V-01（北東雨水幹線）[キー1]", x: -0.82 },
  { code: "V-02", label: "止水弁 V-02（B2F洗浄排水管）[キー2]", x: -0.10 },
  { code: "V-03", label: "止水弁 V-03（北壁1994閉塞暗渠）[キー3]", x: 0.86 },
];

const valveObjs = [];
const castIronMat = new THREE.MeshStandardMaterial({ color: 0x263240, roughness: 0.48, metalness: 0.68 });

for (let idx = 0; idx < VALVE_META.length; idx++) {
  const vm = VALVE_META[idx];
  const root = new THREE.Group();
  root.position.set(vm.x, 0.25, 0.94);

  // Fallback procedural wheel replaced seamlessly once `sluice_valve_pedestal.glb` loads in `boot()`
  const wheel = new THREE.Group();
  wheel.position.y = 0.26;
  const hitDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.36, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitDisc.userData.valveIndex = idx;

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0x243444,
    emissive: 0x1a3852,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.028), lampMat);
  lamp.position.set(0, 0.008, 0.10);

  root.add(wheel, hitDisc, lamp);
  scene.add(root);
  valveObjs.push({ idx, meta: vm, root, wheel, lampMat, closed: false, targetRotY: 0 });
}

function loadSluiceValvePedestalGLB() {
  return new Promise((resolve) => {
    const loader = new GLTFLoader();
    loader.load(
      "./assets/sluice_valve_pedestal.glb",
      (gltf) => {
        for (const vo of valveObjs) {
          const clone = gltf.scene.clone(true);
          clone.scale.setScalar(0.56);
          clone.traverse((o) => {
            if (o.isMesh) o.userData.valveIndex = vo.idx;
            if (o.name === "HandwheelSpinNode") vo.wheel = o;
          });
          vo.root.add(clone);
        }
        resolve();
      },
      undefined,
      () => resolve()
    );
  });
}

// --- Load B2F_WATCHER v5.3 Entity (`stalker_entity.glb`) Submerged Inside the 800mm North Culvert! ---
let culvertEntity = null;
function loadCulvertStalker() {
  return new Promise((resolve) => {
    const loader = new GLTFLoader();
    loader.load(
      "../jinkan/assets/models/stalker_entity.glb",
      (gltf) => {
        culvertEntity = gltf.scene;
        culvertEntity.visible = false;
        culvertEntity.position.set(0.0, -1.65, -0.45);
        scene.add(culvertEntity);
        resolve();
      },
      undefined,
      () => resolve()
    );
  });
}

// --- Procedural Valve & Reagent Foley Helpers (Zero external audio files!) ---
function playValveTurnFoley(closing) {
  if (!hydroAudio.unlocked || !hydroAudio.ctx) return;
  const ctx = hydroAudio.ctx;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(closing ? 190 : 145, now);
  osc.frequency.exponentialRampToValueAtTime(closing ? 92 : 210, now + 0.18);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 540;
  bp.Q.value = 3.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.12, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0005, now + 0.20);
  osc.connect(bp);
  bp.connect(g);
  g.connect(hydroAudio.master);
  osc.start(now);
  osc.stop(now + 0.21);
}

function playReagentFizzFoley(isAcidOrH2S) {
  if (!hydroAudio.unlocked || !hydroAudio.ctx) return;
  hydroAudio.playMinnaertDroplet(1.5, 0.35);
  if (isAcidOrH2S && hydroAudio.noiseBuf) {
    const ctx = hydroAudio.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = hydroAudio.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 2600;
    hp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now + 0.04);
    g.gain.linearRampToValueAtTime(0.08, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 0.42);
    src.connect(hp);
    hp.connect(g);
    g.connect(hydroAudio.master);
    src.start(now + 0.04);
    src.stop(now + 0.45);
  }
}

// --- Gameplay State Machine ---
const state = {
  mode: "title", // title | playing | breach_anim | breached | cleared
  sampleIdx: 0,
  bobberDepth: 0.0,
  dwellSec: 0.0,
  biteReady: false,
  rakugoFired: false,
  specimenPulled: false,
  reagentTested: false,
  normalCount: 0,
  sealedCount: 0,
  breachTimer: 0.0,
  breachReason: "",
  lookYaw: 0.0,
  lookPitch: -0.44,
};

function setValveClosed(vIdx, closed) {
  if (closed) {
    // Enforce 1-Valve Hydraulic Backpressure Cap: cannot close 2 valves simultaneously!
    const otherClosed = valveObjs.find((v) => v.idx !== vIdx && v.closed);
    if (otherClosed) {
      focusLabel.textContent = `排水許容量上限：同時閉鎖は一系統まで（先に ${otherClosed.meta.code} を開栓せよ）`;
      focusLabel.classList.remove("hidden");
      playValveTurnFoley(false);
      return false;
    }
  }
  const vo = valveObjs[vIdx];
  if (!vo) return false;
  vo.closed = closed;
  vo.targetRotY = closed ? Math.PI * 1.5 : 0.0;
  vo.lampMat.color.setHex(closed ? 0x9bc4ee : 0x243444);
  vo.lampMat.emissive.setHex(closed ? 0x7ab4ec : 0x1a3852);
  vo.lampMat.emissiveIntensity = closed ? 1.15 : 0.35;
  playValveTurnFoley(closed);
  updateLedgerUI();
  return true;
}

function toggleValve(vIdx) {
  if (state.mode !== "playing") return false;
  const vo = valveObjs[vIdx];
  if (!vo) return false;
  return setValveClosed(vIdx, !vo.closed);
}

function setupSample(idx) {
  state.sampleIdx = idx;
  state.bobberDepth = 0.0;
  state.dwellSec = 0.0;
  state.biteReady = false;
  state.rakugoFired = false;
  state.specimenPulled = false;
  state.reagentTested = false;
  bobberGroup.position.set(0.08, 0.02, 0.05);
  specimenChunk.visible = false;
  dishLiquidMat.color.setHex(0x16222e);
  hydroAudio.setWardCDreadState(false);
  for (const vo of valveObjs) {
    vo.closed = false;
    vo.targetRotY = 0.0;
    vo.lampMat.color.setHex(0x243444);
    vo.lampMat.emissive.setHex(0x1a3852);
    vo.lampMat.emissiveIntensity = 0.35;
  }
  if (culvertEntity) {
    // Blender +Y front exports to glTF -Z -> rotation.y = Math.PI faces the player at +Z!
    culvertEntity.visible = idx === SAMPLES.length - 1;
    culvertEntity.position.set(0.0, -1.62, -0.36);
    culvertEntity.rotation.set(-0.18, Math.PI, 0.0);
  }
  updateLedgerUI();
}

function updateLedgerUI() {
  if (state.mode !== "playing") return;
  const smp = SAMPLES[state.sampleIdx];
  const closedVo = valveObjs.find((v) => v.closed);
  const valveStatus = closedVo ? `閉鎖中：${closedVo.meta.code}` : "全止水弁：開放（通常放流）";
  const lines = [`【${smp.id}】 止水状態：${valveStatus}`];

  if (!state.specimenPulled) {
    if (state.bobberDepth < smp.targetDepth) {
      lines.push(`測深ウキ深度：${(state.bobberDepth * 100).toFixed(0)} cm（目標採水層 ${(smp.targetDepth * 100).toFixed(0)} cm まで Space / 水面クリックで降下）`);
    } else if (!state.biteReady) {
      lines.push(`測深ウキ深度：${(state.bobberDepth * 100).toFixed(0)} cm 待機中... 波紋と水音の途切れ（糸止まり）を待て`);
    } else {
      lines.push(
        smp.isAnomaly
          ? "【異常検知】水音が完全に消失し、針金ウキが静止した！ 今すぐ［引き揚げ（F）］を実行せよ"
          : "【採水完了】ウキに微細振動を確認。［引き揚げ（F）］で検体をバットへ回収せよ"
      );
    }
  } else {
    lines.push(`回収検体：${smp.specimenName}`);
    if (!state.reagentTested) {
      lines.push("未鑑定：右バットの［試薬滴下（E）］で pH・硫化水素反応を測定せよ");
    } else {
      lines.push(smp.reagentReport);
      lines.push(`図面照合：${smp.deductionHint}`);
      lines.push("左の青焼き図面と照合し、止水弁［1〜3］を選んで確定せよ");
    }
  }
  const qaBtns = [qaV1Btn, qaV2Btn, qaV3Btn];
  for (let i = 0; i < valveObjs.length; i++) {
    if (qaBtns[i]) qaBtns[i].classList.toggle("valve-active", Boolean(valveObjs[i].closed));
  }
  ledgerEl.textContent = lines.join("\n");
  ledgerEl.classList.remove("hidden");
}

function startShift() {
  hydroAudio.unlock();
  hydroAudio.setMode("sump");
  state.mode = "playing";
  state.normalCount = 0;
  state.sealedCount = 0;
  state.lookYaw = 0.0;
  state.lookPitch = -0.44;
  titleOverlay.classList.add("hidden");
  breachOverlay.classList.add("hidden");
  clearOverlay.classList.add("hidden");
  quickStrip.classList.remove("hidden");
  focusLabel.textContent = "左：1994年青焼き図面 ／ 中央：測深ウキ（Space/F） ／ 前面：止水弁1〜3 ／ 右：試薬（E）";
  focusLabel.classList.remove("hidden");
  setupSample(0);
}

function dropBobberStep() {
  if (state.mode !== "playing" || state.specimenPulled) return false;
  const smp = SAMPLES[state.sampleIdx];
  state.bobberDepth = Math.min(1.22, state.bobberDepth + 0.32);
  bobberGroup.position.y = 0.02 - state.bobberDepth * 0.45;
  hydroAudio.playMinnaertDroplet(2.8, 0.05);
  if (state.bobberDepth >= smp.targetDepth && state.dwellSec < 0.05) {
    state.dwellSec = 0.05;
  }
  updateLedgerUI();
  return true;
}

function pullBobberSpecimen() {
  if (state.mode !== "playing" || state.specimenPulled) return false;
  const smp = SAMPLES[state.sampleIdx];
  if (!state.biteReady) {
    focusLabel.textContent = "まだ採水層で検体が掛かっていない。目標深度までウキを降ろし反応を待て。";
    focusLabel.classList.remove("hidden");
    return false;
  }
  state.specimenPulled = true;
  bobberGroup.position.set(0.08, 0.02, 0.05);
  specimenChunk.visible = true;
  specimenChunkMat.color.setHex(smp.trayColor);
  hydroAudio.playMinnaertDroplet(2.1, 0.25);
  updateLedgerUI();
  return true;
}

function applyReagentTest() {
  if (state.mode !== "playing" || !state.specimenPulled || state.reagentTested) return false;
  const smp = SAMPLES[state.sampleIdx];
  state.reagentTested = true;
  dishLiquidMat.color.setHex(smp.reagentColor);
  playReagentFizzFoley(smp.isAnomaly);
  hydroAudio.setWardCDreadState(Boolean(smp.isAnomaly));
  updateLedgerUI();
  return true;
}

function triggerBreachFailure(reason, instantForTest = false) {
  state.breachReason = reason;
  breachReasonEl.textContent = reason;
  quickStrip.classList.add("hidden");
  ledgerEl.classList.add("hidden");
  focusLabel.classList.add("hidden");
  hydroAudio.triggerRakugoLineStopVacuum(0.34);

  if (culvertEntity) {
    // Surge chest-deep out of the dark sump water facing the player (+Z) and looking UP from beneath his wet visor!
    culvertEntity.visible = true;
    culvertEntity.position.set(0.0, -1.32, 0.48);
    culvertEntity.rotation.set(-0.26, Math.PI, 0.0);
  }
  state.lookPitch = -0.38;

  if (instantForTest) {
    state.mode = "breached";
    breachOverlay.classList.remove("hidden");
  } else {
    state.mode = "breach_anim";
    state.breachTimer = 1.15;
  }
}

function confirmValveDecision(instantForTest = false) {
  if (state.mode !== "playing") return false;
  const smp = SAMPLES[state.sampleIdx];
  if (!state.specimenPulled) {
    focusLabel.textContent = "検体未回収のままでは判定できない。先にウキを降下・引き揚げせよ。";
    focusLabel.classList.remove("hidden");
    return false;
  }
  const closedVo = valveObjs.find((v) => v.closed);
  const chosenIdx = closedVo ? closedVo.idx : -1;

  if (chosenIdx !== smp.correctClosedValve) {
    const msg = chosenIdx === -1 ? smp.failOpenMsg : smp.failWrongValveMsg;
    triggerBreachFailure(msg || "止水系統の判断を誤り、暗渠逆流が処理槽を突破した", instantForTest);
    return false;
  }

  if (smp.isAnomaly) state.sealedCount += 1;
  else state.normalCount += 1;

  if (state.sampleIdx + 1 >= SAMPLES.length) {
    state.mode = "cleared";
    quickStrip.classList.add("hidden");
    ledgerEl.classList.add("hidden");
    focusLabel.classList.add("hidden");
    recNormalEl.textContent = `${state.normalCount} 件`;
    recSealedEl.textContent = `${state.sealedCount} 件`;
    recLevelEl.textContent = "-1.35 m（安定）";
    const shareText = `B3F湧水処理槽にて全5検体の試薬・1994年青焼き図面照合を完了し、逆流暗渠を全て遮断した。\n『暗渠検体 — B3F湧水処理槽 —』 #暗渠検体 #mujinowa`;
    shareXLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent("https://mujinowa.github.io/culvert/")}`;
    clearOverlay.classList.remove("hidden");
  } else {
    setupSample(state.sampleIdx + 1);
  }
  return true;
}

// --- Raycast & Keyboard Controls (+ Window Blur Reset) ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const heldKeys = new Set();

window.addEventListener("blur", () => {
  heldKeys.clear();
});

window.addEventListener("keydown", (e) => {
  heldKeys.add(e.code);
  if (e.code === "KeyV") {
    renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
    updateStyleLabel();
    return;
  }
  if (state.mode !== "playing") return;
  if (e.code === "Space") {
    e.preventDefault();
    dropBobberStep();
  } else if (e.code === "KeyF") {
    pullBobberSpecimen();
  } else if (e.code === "KeyE") {
    applyReagentTest();
  } else if (e.code === "Digit1") {
    toggleValve(0);
  } else if (e.code === "Digit2") {
    toggleValve(1);
  } else if (e.code === "Digit3") {
    toggleValve(2);
  } else if (e.code === "Enter") {
    confirmValveDecision(false);
  }
});

window.addEventListener("keyup", (e) => {
  heldKeys.delete(e.code);
});

canvas.addEventListener("pointermove", (ev) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  if (state.mode !== "playing") return;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (typeof h.object.userData.valveIndex === "number") {
      const vo = valveObjs[h.object.userData.valveIndex];
      focusLabel.textContent = `${vo.meta.label}（現在：${vo.closed ? "閉鎖" : "開放"}）`;
      return;
    }
    if (h.object.name === "Blueprint1994" || h.object.userData.isBlueprint) {
      focusLabel.textContent = "1994年竣工 B3F配管図（立会NO.04）｜V-01:中性14℃ ／ V-02:弱アルカリ17℃ ／ V-03:1994閉塞済(旧9℃強酸)";
      return;
    }
    if (h.object.userData.isReagentKit || (h.object.name && h.object.name.startsWith("Reagent"))) {
      focusLabel.textContent = "18-8試薬バット・硼珪酸スポイト瓶｜検体回収後にクリック（または E）で pH・硫化水素を鑑定";
      return;
    }
    if (h.object.name === "SumpWaterSurface" || h.object.name === "GaugeBobber") {
      focusLabel.textContent = state.biteReady ? "クリック（または F）で検体を引き揚げ" : "クリック（または Space）で測深ウキを降下";
      return;
    }
  }
});

canvas.addEventListener("pointerdown", (ev) => {
  if (state.mode !== "playing") return;
  hydroAudio.unlock();
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (typeof h.object.userData.valveIndex === "number") {
      toggleValve(h.object.userData.valveIndex);
      return;
    }
    if (h.object.userData.isReagentKit || (h.object.name && (h.object.name.startsWith("Reagent") || h.object.name === "SpecimenTray" || h.object.name === "RetrievedSpecimenMesh"))) {
      applyReagentTest();
      return;
    }
    if (h.object.name === "SumpWaterSurface" || h.object.name === "GaugeBobber") {
      if (state.biteReady && !state.specimenPulled) pullBobberSpecimen();
      else dropBobberStep();
      return;
    }
  }
});

document.getElementById("start-btn").addEventListener("click", startShift);
document.getElementById("retry-btn").addEventListener("click", startShift);
document.getElementById("replay-btn").addEventListener("click", startShift);
styleToggleBtn.addEventListener("click", () => {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
  updateStyleLabel();
});
qaDropBtn.addEventListener("click", dropBobberStep);
qaPullBtn.addEventListener("click", pullBobberSpecimen);
qaReagentBtn.addEventListener("click", applyReagentTest);
if (qaV1Btn) qaV1Btn.addEventListener("click", () => toggleValve(0));
if (qaV2Btn) qaV2Btn.addEventListener("click", () => toggleValve(1));
if (qaV3Btn) qaV3Btn.addEventListener("click", () => toggleValve(2));
qaConfirmBtn.addEventListener("click", () => confirmValveDecision(false));

window.addEventListener("resize", () => {
  updateCameraFraming();
  renderer.setSize(window.innerWidth, window.innerHeight);
  rebuildLowPolyTarget();
});

function stepWorld(dt, nowSec) {
  basinMat.uniforms.uTime.value = nowSec;
  waterMat.uniforms.uTime.value = nowSec;
  hydroAudio.update(dt);

  for (const sp of specimens) sp.update(dt, sumpPreset);
  for (const vo of valveObjs) {
    vo.wheel.rotation.y += ((vo.targetRotY || 0) - vo.wheel.rotation.y) * Math.min(1.0, dt * 10.0);
  }

  // Shutter Island Ward-C single-point inspection light contraction & subtle ballast tremor on H2S anomaly!
  const curSmp = SAMPLES[state.sampleIdx];
  const dreadLit = (state.mode === "playing" && state.reagentTested && curSmp && curSmp.isAnomaly) || state.mode === "breach_anim" || state.mode === "breached";
  const targetIntensity = dreadLit ? (13.4 + Math.sin(nowSec * 37.0) * 0.65 + Math.cos(nowSec * 19.0) * 0.45) : 18.5;
  pitSpot.intensity += (targetIntensity - pitSpot.intensity) * Math.min(1.0, dt * 8.0);
  culvertMouthRim.intensity = dreadLit ? 0.85 : 0.38;

  if (state.mode === "playing" && !state.specimenPulled) {
    const smp = SAMPLES[state.sampleIdx];
    if (state.bobberDepth >= smp.targetDepth) {
      state.dwellSec += dt;
      if (!state.biteReady && state.dwellSec >= 0.95) {
        state.biteReady = true;
        if (smp.isAnomaly && !state.rakugoFired) {
          state.rakugoFired = true;
          hydroAudio.triggerRakugoLineStopVacuum(0.42);
        } else {
          hydroAudio.playMinnaertDroplet(1.8, 0.0);
        }
        updateLedgerUI();
      }
    }
    if (state.biteReady) {
      bobberGroup.position.x = 0.08 + (smp.isAnomaly ? Math.sin(nowSec * 48.0) * 0.003 : Math.sin(nowSec * 14.0) * 0.011);
    }
  } else if (state.mode === "breach_anim") {
    state.breachTimer -= dt;
    if (culvertEntity) {
      culvertEntity.position.y = THREE.MathUtils.lerp(culvertEntity.position.y, -1.24, Math.min(1, dt * 6.5));
      culvertEntity.position.z = THREE.MathUtils.lerp(culvertEntity.position.z, 0.56, Math.min(1, dt * 6.5));
    }
    if (state.breachTimer <= 0) {
      state.mode = "breached";
      breachOverlay.classList.remove("hidden");
    }
  }

  camera.rotation.order = "YXZ";
  camera.rotation.set(state.lookPitch, state.lookYaw, 0);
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

(async function boot() {
  await Promise.all([
    loadCulvertStalker(),
    loadSluiceValvePedestalGLB(),
    loadBlueprintClipboardGLB(),
    loadCulvertLabKitGLB(),
  ]);

  if (RUN_E2E) {
    // Force full scene shader/geometry/texture GPU upload across all children (including frustum-culled submeshes) before baseline
    if (culvertEntity) {
      culvertEntity.visible = true;
      culvertEntity.position.set(0.0, -1.24, 0.56);
      culvertEntity.traverse((o) => { o.frustumCulled = false; });
    }
    specimenChunk.visible = true;
    camera.rotation.order = "YXZ";
    camera.rotation.set(-0.36, 0, 0);
    renderStyle = "lowpoly";
    renderFrame();
    renderStyle = "midpoly";
    renderFrame();
    startShift();
    stepWorld(0.016, 0.1);
    renderFrame();
    const geomBase = renderer.info.memory.geometries;
    const texBase = renderer.info.memory.textures;

    // 1. Verify 1-Valve Hydraulic Backpressure Cap
    setValveClosed(0, true);
    const secondBlocked = !setValveClosed(1, true) && valveObjs[0].closed && !valveObjs[1].closed;
    setValveClosed(0, false);

    // 2. Verify Premature Pull-Up Blocked & Normal Inflow False-Positive Caught
    const prematurePullBlocked = !pullBobberSpecimen();
    while (state.bobberDepth < SAMPLES[0].targetDepth) dropBobberStep();
    for (let k = 0; k < 25; k++) stepWorld(0.05, k * 0.05);
    pullBobberSpecimen();
    applyReagentTest();
    setValveClosed(0, true); // Wrongly closing V-01 on normal rainwater Sample 01!
    confirmValveDecision(true);
    const falseCloseCaught = state.mode === "breached";

    // 3. Verify Anomaly Ignored (Reckless Open Valve on Sample 02) Triggers Breach
    startShift();
    setupSample(1); // Sample 02: V-03 1994 unsealed strong-acid cave anomaly
    while (state.bobberDepth < SAMPLES[1].targetDepth) dropBobberStep();
    for (let k = 0; k < 25; k++) stepWorld(0.05, 1.0 + k * 0.05);
    const rakugoTriggered = state.rakugoFired;
    pullBobberSpecimen();
    applyReagentTest();
    confirmValveDecision(true); // Leaving all open on anomaly!
    const recklessPassBreached = state.mode === "breached";

    // 4. Verify Full 5-Sample Logical Deduction Clear + Blur Key Reset + 20x Style Toggle Memory Stability
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    window.dispatchEvent(new Event("blur"));
    const blurResetOk = heldKeys.size === 0;

    startShift();
    for (let s = 0; s < SAMPLES.length; s++) {
      const smp = SAMPLES[s];
      while (state.bobberDepth < smp.targetDepth) dropBobberStep();
      for (let k = 0; k < 25; k++) stepWorld(0.05, 2.0 + s + k * 0.05);
      pullBobberSpecimen();
      applyReagentTest();
      if (smp.correctClosedValve >= 0) setValveClosed(smp.correctClosedValve, true);
      confirmValveDecision(true);
    }
    const fullClearOk = state.mode === "cleared" && state.normalCount === 2 && state.sealedCount === 3;

    for (let t = 0; t < 20; t++) {
      renderStyle = t % 2 === 0 ? "lowpoly" : "midpoly";
      renderFrame();
    }
    renderStyle = "midpoly";
    renderFrame();

    const geomDelta = renderer.info.memory.geometries - geomBase;
    const texDelta = renderer.info.memory.textures - texBase;
    document.body.dataset.culvertAuditJson = JSON.stringify({
      one_valve_cap_enforced: secondBlocked,
      premature_pull_blocked: prematurePullBlocked,
      false_valve_close_caught: falseCloseCaught,
      rakugo_silence_triggered: rakugoTriggered,
      reckless_anomaly_pass_breached: recklessPassBreached,
      full_5_sample_deduction_cleared: fullClearOk,
      normal_discharged: state.normalCount,
      anomalies_sealed: state.sealedCount,
      stalker_entity_loaded: Boolean(culvertEntity),
      blur_reset_ok: blurResetOk,
      geometries_delta: geomDelta,
      textures_delta: texDelta,
      shader_errors: shaderErrors,
      passed:
        secondBlocked &&
        prematurePullBlocked &&
        falseCloseCaught &&
        rakugoTriggered &&
        recklessPassBreached &&
        fullClearOk &&
        Boolean(culvertEntity) &&
        blurResetOk &&
        geomDelta === 0 &&
        texDelta === 0 &&
        shaderErrors.length === 0,
    });
  } else if (AUDIT_MODE === "playing") {
    startShift();
    setupSample(1);
    while (state.bobberDepth < SAMPLES[1].targetDepth) dropBobberStep();
    for (let k = 0; k < 25; k++) stepWorld(0.05, k * 0.05);
    pullBobberSpecimen();
    applyReagentTest();
    setValveClosed(2, true);
  } else if (AUDIT_MODE === "breach_scare") {
    startShift();
    setupSample(4);
    triggerBreachFailure(SAMPLES[4].failOpenMsg, false);
    state.breachTimer = 0.25;
    state.lookPitch = -0.36;
    if (culvertEntity) {
      culvertEntity.visible = true;
      culvertEntity.position.set(0.0, -1.24, 0.56);
      culvertEntity.rotation.set(-0.26, Math.PI, 0.0);
    }
    titleOverlay.classList.add("hidden");
    breachOverlay.classList.add("hidden");
  } else if (AUDIT_MODE === "cleared") {
    startShift();
    for (let s = 0; s < SAMPLES.length; s++) {
      const smp = SAMPLES[s];
      while (state.bobberDepth < smp.targetDepth) dropBobberStep();
      for (let k = 0; k < 25; k++) stepWorld(0.05, k * 0.05);
      pullBobberSpecimen();
      applyReagentTest();
      if (smp.correctClosedValve >= 0) setValveClosed(smp.correctClosedValve, true);
      confirmValveDecision(true);
    }
  }

  let last = performance.now();
  function tick(now) {
    const dt = FREEZE_FRAME ? 0.0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!FREEZE_FRAME) stepWorld(dt, now / 1000);
    renderFrame();
    requestAnimationFrame(tick);
  }
  stepWorld(0.016, 1.2);
  renderFrame();
  requestAnimationFrame(tick);
})();
