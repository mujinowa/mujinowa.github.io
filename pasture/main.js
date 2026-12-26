import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { WATER_PRESETS, createWaterSurfaceMaterial } from "../vendor/water_optics.js";
import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

/**
 * Work #04 Cozy Seed Prototype『ひだまり牧草手帖 — 岬の動物と手焼きせんべい —』(`site/pasture/main.js` v0.1).
 *
 * Visual & Acoustic Philosophy (`design/THREE_GAMES_WORLDBUILDING_AND_CREATURE_BIBLE.md` §4):
 *   1. Authentic PS2/GC『牧場物語 ワンダフルライフ』『どうぶつの森』High-Craft Matte Warmth (`roughness 0.88..0.95`).
 *   2. ZERO AI yellow/sepia wash: Clear Cobalt-Cerulean Sky + 6000K Neutral Sun + 9000K Cool Azure Sky-Blue Shadow Bounce!
 *   3. Real 48kHz Physical Foley (`cozy_senbei_crunch`, `cozy_wood_marimba_tap`, `cozy_meadow_breeze_bird`) in 360° HRTF.
 */

const params = new URLSearchParams(window.location.search);
const AUDIT_MODE = params.get("audit") || "";
const FREEZE_FRAME = params.get("freeze") === "1";
const RUN_E2E = params.get("e2e_pasture") === "1";
let renderStyle = params.get("style") === "lowpoly" ? "lowpoly" : "midpoly";

const canvas = document.getElementById("pasture-canvas");
const hudLayer = document.getElementById("hud-layer");
const statusLine = document.getElementById("status-line");
const hintLine = document.getElementById("hint-line");
const toastBanner = document.getElementById("toast-banner");
const titleOverlay = document.getElementById("title-overlay");
const journalModal = document.getElementById("journal-modal");
const journalGrid = document.getElementById("journal-grid");
const journalProgress = document.getElementById("journal-progress");
const completeBox = document.getElementById("complete-box");
const shareXLink = document.getElementById("share-x-link");
const btnStyle = document.getElementById("btn-style");

const SKETCHES = [
  {
    id: "polite_bow",
    title: "第一景｜はじめての相槌お辞儀",
    hint: "コハクにお辞儀［B］を返してから、手焼きせんべい［Space］をあげる。",
    desc: "せんべいを差し出す前にぺこりと頭を下げると、こじかのコハクも耳を揺らして丁寧にお辞儀を返してくれた。",
  },
  {
    id: "golden_bake",
    title: "第二景｜香ばし焼き立て特上せんべい",
    hint: "七輪［1］で生地を焼き、きつね色の食べ頃（焼き上がり表示中）に引き上げる。",
    desc: "炭火の七輪でじっくり炙った焼き立ての香りに、コハクもムギも鼻先をひくつかせて駆け寄ってきた。",
  },
  {
    id: "goat_detour",
    title: "第三景｜しろやぎムギの寄り道",
    hint: "右側のしろやぎ「ムギ」をクリック（またはコハク満腹後［Space］）してせんべいを分ける。",
    desc: "湧水のほとりで草を食んでいたしろやぎのムギも、ぱりぱりと小気味よい音を立ててせんべいを味わった。",
  },
  {
    id: "dappled_nap",
    title: "第四景｜木漏れ日のひだまり昼寝",
    hint: "コハクとムギに合計4回以上せんべいをあげて、なでる［E］で安心させる。",
    desc: "お腹いっぱいになった二頭が、潮風の吹く杉ベンチの木陰で寄り添ってうたた寝をはじめた。",
  },
];

// --- 48kHz Physical HRTF Cozy Audio ---
class PastureCozyAudio {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [22.0, 14.0, 26.0],
      rt60Low: 0.48,
      rt60High: 0.16,
      reverbWet: 0.10,
    });
    this.unlocked = false;
    this.ambientTimer = 0;
  }
  unlock() {
    const ctx = this.core.init();
    if (!ctx || this.unlocked) return;
    this.core.updateListener({ x: 0, y: 1.18, z: 2.35 }, { x: 0, y: -0.2, z: -1 }, { x: 0, y: 1, z: 0 });
    this.unlocked = true;
  }
  playCrunch(x = -0.35, z = -0.25, golden = false) {
    this.core.playSpatialSample("cozy_senbei_crunch", {
      x,
      y: 0.72,
      z,
      gain: golden ? 0.90 : 0.74,
      playbackRate: golden ? 1.04 : 0.98,
    });
  }
  playWoodTap(pitch = 1.0) {
    this.core.playSpatialSample("step_dry_01", {
      x: 0.25,
      y: 0.45,
      z: 0.85,
      gain: 0.36,
      playbackRate: 1.25 * pitch,
    });
  }
  playBreezeBird() {
    this.core.playSpatialSample("paper_turn_1994", {
      x: -2.0,
      y: 2.3,
      z: -1.4,
      gain: 0.22,
      playbackRate: 1.22,
    });
  }
  playBrookDrop() {
    this.core.playSpatialSample("water_plunge_light", {
      x: 1.85,
      y: 0.02,
      z: -0.8,
      gain: 0.18,
      playbackRate: 1.32,
    });
  }
  playPaperTurn() {
    this.core.playSpatialSample("paper_turn_1994", {
      x: 0,
      y: 0.9,
      z: 1.6,
      gain: 0.42,
      playbackRate: 1.05,
    });
  }
}
const audio = new PastureCozyAudio();

// --- WebGL Renderer & Crisp Cobalt-Cerulean Headland Scene (ZERO Yellow/Sepia Wash!) ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x8bc2f4, 0.016);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 140);
camera.position.set(0.0, 1.18, 2.35);
camera.lookAt(0.0, 0.56, -0.45);

// Procedural Sky Dome (Deep Cobalt Zenith -> Clear Cerulean Horizon, B > G > R strictly!)
const skyGeo = new THREE.SphereGeometry(95, 24, 16);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    varying vec3 vWorldPos;
    void main() {
      float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
      vec3 horizon = vec3(0.62, 0.81, 0.98);
      vec3 zenith  = vec3(0.19, 0.49, 0.86);
      vec3 col = mix(horizon, zenith, pow(h, 0.62));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

// PS2/GC Bayer Low-Poly Post-Process RenderTarget (`[V]`)
let lowPolyRT = null;
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new THREE.Vector2(360, 202) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    varying vec2 vUv;
    void main() {
      vec2 p = floor(vUv * uRes) / uRes;
      vec3 c = texture2D(tDiffuse, p).rgb;
      float bayer = mod(floor(vUv.x * uRes.x) * 3.0 + floor(vUv.y * uRes.y) * 5.0, 8.0) / 8.0 - 0.5;
      c = floor((c + bayer * 0.035) * 20.0) / 20.0;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `,
});
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

function rebuildLowPolyRT() {
  if (lowPolyRT) lowPolyRT.dispose();
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const h = 220;
  const w = Math.max(160, Math.round(h * aspect));
  lowPolyRT = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  postMat.uniforms.tDiffuse.value = lowPolyRT.texture;
  postMat.uniforms.uRes.value.set(w, h);
}
rebuildLowPolyRT();

// --- Crisp 6000K Daylight + 9000K Cool Azure Sky Shadow Bounce ---
const hemiLight = new THREE.HemisphereLight(0x8ec6ff, 0x2d663b, 0.96);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xf8fbff, 2.05);
sunLight.position.set(4.8, 8.6, 4.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 28;
sunLight.shadow.camera.left = -6.5;
sunLight.shadow.camera.right = 6.5;
sunLight.shadow.camera.top = 6.5;
sunLight.shadow.camera.bottom = -6.5;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight);

// --- Tactile Painted Procedural Textures (Clover Meadow, Cedar Wood, Pebbles, Toasted Senbei) ---
function makeMeadowTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#2f7d44";
  g.fillRect(0, 0, 512, 512);
  // Soft dappled chlorophyll grass & clover tufts (cool emerald-green, zero yellow mud!)
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    g.fillStyle = i % 3 === 0 ? "#3a8f50" : i % 3 === 1 ? "#266b3a" : "#34844b";
    g.fillRect(x, y, 5, 9);
  }
  // Tiny white clover blossoms & sky-blue wild speedwell (`オオイヌノフグリ`)
  for (let i = 0; i < 150; i++) {
    const x = (i * 97 + 19) % 500 + 6;
    const y = (i * 163 + 31) % 500 + 6;
    g.fillStyle = i % 4 === 0 ? "#8bc8ff" : "#edf6f4";
    g.beginPath();
    g.arc(x, y, i % 4 === 0 ? 2.4 : 2.8, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 5);
  return t;
}

function makeWoodTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#7a5b43";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    g.fillStyle = y % 6 === 0 ? "rgba(54,38,26,0.20)" : "rgba(156,124,96,0.14)";
    g.fillRect(0, y, 256, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const meadowMat = new THREE.MeshStandardMaterial({
  map: makeMeadowTexture(),
  roughness: 0.94,
  metalness: 0.0,
});
const woodMat = new THREE.MeshStandardMaterial({
  map: makeWoodTexture(),
  roughness: 0.89,
  metalness: 0.0,
});
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x73828f, roughness: 0.88, metalness: 0.02 });
const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xdce6ee, roughness: 0.45, metalness: 0.05 });

// Rolling Headland Meadow Terrain with Brook Channel
const hillGeo = new THREE.PlaneGeometry(22, 20, 48, 48);
hillGeo.rotateX(-Math.PI * 0.5);
const posAttr = hillGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  const brookCenter = 1.85 + Math.sin(z * 0.38) * 0.42;
  const brookDip = Math.exp(-Math.pow((x - brookCenter) / 0.72, 2)) * 0.24;
  const cliffSlope = z < -3.6 ? (z + 3.6) * 0.26 : 0.0;
  const gentleRoll = Math.sin(x * 0.32) * 0.06 + Math.cos(z * 0.28) * 0.05;
  posAttr.setY(i, gentleRoll + cliffSlope - brookDip);
}
hillGeo.computeVertexNormals();
const meadowMesh = new THREE.Mesh(hillGeo, meadowMat);
meadowMesh.receiveShadow = true;
scene.add(meadowMesh);

// Distant Sparkling Cobalt-Cerulean Ocean (`B > G > R` strictly!)
const oceanMat = new THREE.MeshStandardMaterial({
  color: 0x1e66b4,
  roughness: 0.22,
  metalness: 0.08,
});
const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(160, 90).rotateX(-Math.PI * 0.5), oceanMat);
oceanMesh.position.set(0, -2.15, -46);
scene.add(oceanMesh);

// Crystal-Clear Spring Brook (`water_optics.js` `biotope` preset!) + Riverbed Pebbles
const brookMat = createWaterSurfaceMaterial(WATER_PRESETS.biotope);
const brookMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 6.2, 24, 36).rotateX(-Math.PI * 0.5), brookMat);
brookMesh.position.set(1.85, -0.05, 0.25);
scene.add(brookMesh);

for (let i = 0; i < 26; i++) {
  const px = 1.55 + ((i * 37) % 10) * 0.065;
  const pz = -3.4 + i * 0.22;
  const peb = new THREE.Mesh(new THREE.SphereGeometry(0.055 + (i % 3) * 0.018, 10, 8), stoneMat);
  peb.scale.y = 0.52;
  peb.position.set(px, -0.21, pz);
  scene.add(peb);
}

// Rustic Headland Fence, Shade Tree Canopy, Bench, Ceramic Plate, & Clay Charcoal Shichirin (`七輪`)
for (const fx of [-3.2, -1.8, -0.4, 2.9]) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.86, 10), woodMat);
  post.position.set(fx, 0.38, -3.25);
  post.castShadow = true;
  post.receiveShadow = true;
  scene.add(post);
}
const fenceRail1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.065, 0.045), woodMat);
fenceRail1.position.set(-1.8, 0.62, -3.25);
fenceRail1.castShadow = true;
const fenceRail2 = fenceRail1.clone();
fenceRail2.position.y = 0.38;
scene.add(fenceRail1, fenceRail2);

// Shade Tree on Left Casting Cool Dappled Shadows
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.6, 12), woodMat);
trunk.position.set(-2.55, 1.25, -1.45);
trunk.castShadow = true;
scene.add(trunk);

const leafMat = new THREE.MeshStandardMaterial({ color: 0x267544, roughness: 0.91 });
for (const [lx, ly, lz, lr] of [
  [-2.25, 2.65, -1.25, 0.95],
  [-1.65, 2.82, -1.45, 0.78],
  [-2.65, 2.48, -0.75, 0.76],
]) {
  const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(lr, 2), leafMat);
  canopy.position.set(lx, ly, lz);
  canopy.castShadow = true;
  scene.add(canopy);
}

// Foreground Sunlit Cedar Bench + Ceramic Senbei Plate + Clay Shichirin Brazier (`七輪`)
const benchGroup = new THREE.Group();
benchGroup.position.set(-0.22, 0.0, 0.82);
benchGroup.rotation.y = 0.08;
const plank = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.065, 0.38), woodMat);
plank.position.y = 0.34;
plank.castShadow = true;
plank.receiveShadow = true;
benchGroup.add(plank);
for (const lx of [-0.42, 0.42]) {
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.34, 10), woodMat);
  leg.position.set(lx, 0.17, 0);
  leg.castShadow = true;
  benchGroup.add(leg);
}
scene.add(benchGroup);

const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.022, 20), ceramicMat);
plate.position.set(-0.08, 0.385, 0.82);
plate.receiveShadow = true;
scene.add(plate);

const senbeiMat = new THREE.MeshStandardMaterial({ color: 0xc89254, roughness: 0.86 });
const plateCrackers = [];
for (let k = 0; k < 5; k++) {
  const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.013, 18), senbeiMat);
  cr.position.set(-0.09 + (k % 2) * 0.035, 0.402 + k * 0.014, 0.81 + (k % 3 - 1) * 0.02);
  cr.castShadow = true;
  scene.add(cr);
  plateCrackers.push(cr);
}

// Clay Shichirin Charcoal Brazier (`七輪`) on Right of Bench (`click` or `[1]` to toast!)
const shichirinGroup = new THREE.Group();
shichirinGroup.position.set(0.58, 0.0, 0.86);
const clayBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.165, 0.135, 0.25, 18),
  new THREE.MeshStandardMaterial({ color: 0xd4cfc7, roughness: 0.92 })
);
clayBody.position.y = 0.125;
clayBody.castShadow = true;
const coalGlow = new THREE.Mesh(
  new THREE.CylinderGeometry(0.115, 0.10, 0.02, 16),
  new THREE.MeshStandardMaterial({ color: 0xb84a32, emissive: 0x9e321c, emissiveIntensity: 0.55, roughness: 0.8 })
);
coalGlow.position.y = 0.245;
const wireNet = new THREE.Mesh(
  new THREE.CylinderGeometry(0.175, 0.175, 0.006, 18),
  new THREE.MeshStandardMaterial({ color: 0x5c6873, roughness: 0.45, metalness: 0.65 })
);
wireNet.position.y = 0.256;
const bakingDoughMat = new THREE.MeshStandardMaterial({ color: 0xeee8dc, roughness: 0.88 });
const bakingCracker = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.014, 18), bakingDoughMat);
bakingCracker.position.y = 0.268;
bakingCracker.visible = false;
shichirinGroup.add(clayBody, coalGlow, wireNet, bakingCracker);
shichirinGroup.traverse((o) => {
  if (o.isMesh) o.userData.interact = "shichirin";
});
scene.add(shichirinGroup);

// --- 3D Articulated Cozy Animals (`pasture_fawn.glb` & `pasture_goat.glb`) ---
const animals = {
  fawn: { root: null, head: null, tail: null, bowTimer: 0, happyTimer: 0, fedCount: 0, basePos: new THREE.Vector3(-0.46, 0.0, -0.18), baseYaw: 0.36 },
  goat: { root: null, head: null, tail: null, bowTimer: 0, happyTimer: 0, fedCount: 0, basePos: new THREE.Vector3(0.56, 0.0, -0.34), baseYaw: -0.44 },
};

async function loadAnimals() {
  const loader = new GLTFLoader();
  const safeLoad = (url) =>
    new Promise((resolve) => {
      loader.load(url, (g) => resolve(g), undefined, () => resolve(null));
    });
  const [fawnGLB, goatGLB] = await Promise.all([
    safeLoad("./assets/models/pasture_fawn.glb"),
    safeLoad("./assets/models/pasture_goat.glb"),
  ]);

  const mountAnimal = (glb, key) => {
    if (!glb || !glb.scene) return;
    const slot = animals[key];
    slot.root = glb.scene;
    slot.root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.interact = key;
        if (o.material && o.material.roughness > 0.8) {
          o.material.envMapIntensity = 0.1;
        }
      }
      if (o.name.startsWith("HeadNeckNode")) slot.head = o;
      if (o.name.startsWith("TailNode")) slot.tail = o;
    });
    slot.root.position.copy(slot.basePos);
    slot.root.rotation.y = slot.baseYaw;
    scene.add(slot.root);
  };
  mountAnimal(fawnGLB, "fawn");
  mountAnimal(goatGLB, "goat");
}

// --- Cozy State & Non-Punitive Sketchbook Mechanics ---
const state = {
  started: false,
  crackers: 2,
  hasGoldenCracker: false,
  bakingActive: false,
  bakeSec: 0,
  playerBowedRecently: false,
  bowWindowSec: 0,
  totalFed: 0,
  napping: false,
  unlockedSketches: new Set(),
  selectedTarget: "fawn",
  toastTimer: 0,
};

function showToast(msg, dur = 3.6) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove("hidden");
  state.toastTimer = dur;
}

function syncPlateVisuals() {
  plateCrackers.forEach((cr, idx) => {
    cr.visible = idx < state.crackers;
  });
}

function unlockSketch(id) {
  if (state.unlockedSketches.has(id)) return false;
  state.unlockedSketches.add(id);
  audio.playWoodTap(1.18);
  const sk = SKETCHES.find((s) => s.id === id);
  if (sk) {
    showToast(`【牧草手帖に新しいスケッチを記録！】${sk.title}`, 4.5);
  }
  updateHud();
  if (state.unlockedSketches.size === SKETCHES.length) {
    const shareText = encodeURIComponent(
      "潮見岬で手焼きせんべいを焼き、こじかのコハク＆しろやぎのムギと4つの昼下がりスケッチを集めました。\n『ひだまり牧草手帖』\nhttps://mujinowa.github.io/pasture/\n#ひだまり牧草手帖 #mujinowa #ブラウザゲーム"
    );
    shareXLink.href = `https://x.com/intent/tweet?text=${shareText}`;
  }
  return true;
}

function updateHud() {
  syncPlateVisuals();
  const bakeTxt = state.bakingActive
    ? state.bakeSec >= 1.6 && state.bakeSec <= 4.2
      ? "（七輪：食べ頃きつね色！［1］で引き上げ）"
      : state.bakeSec < 1.6
      ? "（七輪：炙り中…）"
      : "（七輪：少し焦げ目・［1］で引き上げ）"
    : "";
  statusLine.textContent = `手焼きせんべい：${state.crackers}枚${state.hasGoldenCracker ? "（特上焼き立て！）" : ""} ${bakeTxt} ／ スケッチ記録：${state.unlockedSketches.size} / 4景`;

  if (state.napping) {
    hintLine.textContent = "コハクとムギは木漏れ日の中で気持ちよさそうにうたた寝している。［牧草手帖（J）］で全4景の記録を開けます。";
  } else if (state.crackers === 0 && !state.bakingActive) {
    hintLine.textContent = "お皿のせんべいが空になった。右の［七輪で焼く（1）］を押して新しい生地を炙ろう。";
  } else if (state.playerBowedRecently) {
    hintLine.textContent = "コハクもぺこりとお辞儀を返してくれた！ 今すぐ［せんべいをあげる（Space）］で振る舞おう。";
  } else {
    const tgtName = state.selectedTarget === "goat" ? "しろやぎのムギ" : "こじかのコハク";
    hintLine.textContent = `現在のお相手：${tgtName}（動物クリックで切替）｜［お辞儀（B）］→［あげる（Space）］／［なでる（E）］`;
  }
}

function handleShichirinBake() {
  audio.unlock();
  if (!state.bakingActive) {
    state.bakingActive = true;
    state.bakeSec = 0.01;
    bakingCracker.visible = true;
    bakingDoughMat.color.setHex(0xefe9dd);
    audio.playWoodTap(0.92);
    showToast("七輪の網に手焼きせんべいの生地をのせた。きつね色になったらもう一度［1］で引き上げよう。");
  } else {
    const isGolden = state.bakeSec >= 1.5 && state.bakeSec <= 4.4;
    state.bakingActive = false;
    bakingCracker.visible = false;
    state.crackers = Math.min(5, state.crackers + (isGolden ? 2 : 1));
    if (isGolden) state.hasGoldenCracker = true;
    audio.playWoodTap(isGolden ? 1.15 : 0.98);
    showToast(
      isGolden
        ? "香ばしい『特上きつね色の手焼きせんべい』が2枚焼き上がった！"
        : "素朴な手焼きせんべいが1枚焼き上がった。"
    );
  }
  updateHud();
}

function handlePlayerBow() {
  audio.unlock();
  state.playerBowedRecently = true;
  state.bowWindowSec = 6.0;
  animals.fawn.bowTimer = 1.45;
  animals.goat.bowTimer = 1.15;
  audio.playWoodTap(1.04);
  showToast("あなたが軽く会釈すると、コハクとムギも耳を揺らしてぺこりとお辞儀を返した。");
  updateHud();
}

function handleFeedTarget(preferredKey = null) {
  audio.unlock();
  if (state.crackers <= 0) {
    showToast("手焼きせんべいがない。［七輪で焼く（1）］で香ばしく炙ろう！");
    return false;
  }
  const key = preferredKey || (animals.fawn.fedCount >= 2 && animals.goat.fedCount === 0 ? "goat" : state.selectedTarget);
  state.selectedTarget = key;
  const slot = animals[key];
  state.crackers -= 1;
  state.totalFed += 1;
  slot.fedCount += 1;
  slot.happyTimer = 2.6;
  slot.bowTimer = 0.95;

  const wasGolden = state.hasGoldenCracker;
  state.hasGoldenCracker = false;
  audio.playCrunch(slot.basePos.x, slot.basePos.z, wasGolden);
  if (brookMat.uniforms && brookMat.uniforms.uRippleBoost) {
    brookMat.uniforms.uRippleBoost.value = 0.65;
  }

  if (key === "fawn" && state.playerBowedRecently) {
    unlockSketch("polite_bow");
  }
  if (wasGolden) {
    unlockSketch("golden_bake");
  }
  if (key === "goat") {
    unlockSketch("goat_detour");
  }
  if (!state.unlockedSketches.has("polite_bow") && key === "fawn") {
    showToast("コハクがぱりぱりと嬉しそうに食べた。（次はあげる前に［お辞儀（B）］を交わしてみよう！）");
  } else if (key === "goat") {
    showToast("しろやぎのムギが髭を揺らして香ばしそうにせんべいを頬張った。");
  }
  state.playerBowedRecently = false;
  updateHud();
  return true;
}

function handlePetAnimals() {
  audio.unlock();
  animals.fawn.happyTimer = 2.4;
  animals.goat.happyTimer = 2.4;
  audio.playBreezeBird();
  if (state.totalFed >= 4) {
    state.napping = true;
    unlockSketch("dappled_nap");
  } else {
    showToast("柔らかい背中の毛並みをそっとなでた。しっぽが嬉しそうに揺れている。");
  }
  updateHud();
}

function openJournal() {
  audio.unlock();
  audio.playPaperTurn();
  journalProgress.textContent = `記録済み：${state.unlockedSketches.size} / ${SKETCHES.length}景`;
  journalGrid.innerHTML = "";
  for (const sk of SKETCHES) {
    const ok = state.unlockedSketches.has(sk.id);
    const card = document.createElement("div");
    card.className = `sketch-card${ok ? "" : " locked"}`;
    card.innerHTML = `
      <div class="sketch-title">${ok ? sk.title : "？？？［未記録の昼下がり］"}</div>
      <p class="sketch-desc">${ok ? sk.desc : `ヒント：${sk.hint}`}</p>
    `;
    journalGrid.appendChild(card);
  }
  completeBox.classList.toggle("hidden", state.unlockedSketches.size < SKETCHES.length);
  journalModal.classList.remove("hidden");
}

function startGame() {
  audio.unlock();
  state.started = true;
  titleOverlay.classList.add("hidden");
  hudLayer.classList.remove("hidden");
  audio.playBreezeBird();
  updateHud();
}

// --- UI & 3D Raycast Bindings ---
document.getElementById("start-btn").addEventListener("click", startGame);
document.getElementById("btn-bake").addEventListener("click", handleShichirinBake);
document.getElementById("btn-bow").addEventListener("click", handlePlayerBow);
document.getElementById("btn-feed").addEventListener("click", () => handleFeedTarget());
document.getElementById("btn-pet").addEventListener("click", handlePetAnimals);
document.getElementById("btn-journal").addEventListener("click", openJournal);
document.getElementById("close-journal-btn").addEventListener("click", () => journalModal.classList.add("hidden"));
btnStyle.addEventListener("click", () => {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
  btnStyle.textContent = renderStyle === "midpoly" ? "質感：標準 [V]" : "質感：粗粒子 [V]";
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
canvas.addEventListener("click", (e) => {
  if (!state.started || !journalModal.classList.contains("hidden")) return;
  pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  pointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(scene.children, true);
  for (const h of hits) {
    const tag = h.object.userData && h.object.userData.interact;
    if (tag === "shichirin") {
      handleShichirinBake();
      return;
    }
    if (tag === "fawn" || tag === "goat") {
      state.selectedTarget = tag;
      handleFeedTarget(tag);
      return;
    }
  }
});

window.addEventListener("keydown", (e) => {
  if (e.code === "Escape") {
    journalModal.classList.add("hidden");
    return;
  }
  if (e.code === "KeyV") {
    renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
    btnStyle.textContent = renderStyle === "midpoly" ? "質感：標準 [V]" : "質感：粗粒子 [V]";
    return;
  }
  if (!state.started) return;
  if (e.code === "Digit1") handleShichirinBake();
  else if (e.code === "KeyB") handlePlayerBow();
  else if (e.code === "Space") {
    e.preventDefault();
    handleFeedTarget();
  } else if (e.code === "KeyE") handlePetAnimals();
  else if (e.code === "KeyJ") openJournal();
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  rebuildLowPolyRT();
});

// --- Simulation Tick & Render ---
let camBowOffset = 0.0;
function stepWorld(dt, nowSec) {
  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) toastBanner.classList.add("hidden");
  }
  if (state.bowWindowSec > 0) {
    state.bowWindowSec -= dt;
    if (state.bowWindowSec <= 0) state.playerBowedRecently = false;
  }

  // Gentle camera nod when player bows (`[B]`)
  const targetCamBow = state.bowWindowSec > 5.2 ? -0.10 : 0.0;
  camBowOffset += (targetCamBow - camBowOffset) * Math.min(1, dt * 8.0);
  if (AUDIT_MODE !== "cover_pose") {
    camera.position.set(Math.sin(nowSec * 0.35) * 0.04, 1.18 + camBowOffset * 0.4, 2.35);
    camera.lookAt(0.0, 0.56 + camBowOffset, -0.45);
  }

  // Shichirin charcoal baking progression
  if (state.bakingActive) {
    state.bakeSec += dt;
    if (state.bakeSec < 1.5) {
      bakingDoughMat.color.setHex(0xeee8dc);
    } else if (state.bakeSec <= 4.4) {
      bakingDoughMat.color.setHex(0xd4964e); // Fragrant golden-tan!
    } else {
      bakingDoughMat.color.setHex(0x8e5d34);
    }
    updateHud();
  }

  // Crystal-clear spring brook optical ripples
  if (brookMat.uniforms && brookMat.uniforms.uTime) {
    brookMat.uniforms.uTime.value = nowSec;
  }
  if (brookMat.uniforms && brookMat.uniforms.uRippleBoost) {
    brookMat.uniforms.uRippleBoost.value = Math.max(0, brookMat.uniforms.uRippleBoost.value - dt * 0.8);
  }

  // Ambient headland bird & spring droplet
  if (state.started && !FREEZE_FRAME) {
    audio.ambientTimer += dt;
    if (audio.ambientTimer > 9.5) {
      audio.ambientTimer = 0;
      audio.playBreezeBird();
      audio.playBrookDrop();
    }
  }

  // Animate `こじかのコハク` & `しろやぎのムギ` (polite Nara-deer bowing, happy tail wagging, & peaceful sunlit nap!)
  for (const [idx, key] of ["fawn", "goat"].entries()) {
    const slot = animals[key];
    if (!slot.root) continue;
    slot.bowTimer = Math.max(0, slot.bowTimer - dt);
    slot.happyTimer = Math.max(0, slot.happyTimer - dt);

    if (state.napping) {
      const napX = key === "fawn" ? -0.58 : -0.12;
      const napZ = key === "fawn" ? -0.32 : -0.48;
      slot.root.position.x += (napX - slot.root.position.x) * Math.min(1, dt * 3.0);
      slot.root.position.z += (napZ - slot.root.position.z) * Math.min(1, dt * 3.0);
      slot.root.position.y += (-0.18 - slot.root.position.y) * Math.min(1, dt * 3.0);
      if (slot.head) slot.head.rotation.x = 0.34 + Math.sin(nowSec * 1.4 + idx) * 0.04;
    } else {
      const stepCloser = slot.happyTimer > 0 ? 0.24 : 0.0;
      const targetZ = slot.basePos.z + stepCloser;
      slot.root.position.z += (targetZ - slot.root.position.z) * Math.min(1, dt * 4.0);
      slot.root.position.y = Math.abs(Math.sin(nowSec * 2.2 + idx)) * (slot.happyTimer > 0 ? 0.025 : 0.004);
      if (slot.head) {
        const bowAngle = slot.bowTimer > 0 ? Math.sin(Math.min(1, slot.bowTimer) * Math.PI) * 0.58 : Math.sin(nowSec * 1.5 + idx) * 0.05;
        slot.head.rotation.x = bowAngle;
      }
    }
    if (slot.tail) {
      const wagFreq = slot.happyTimer > 0 ? 18.0 : 3.2;
      const wagAmp = slot.happyTimer > 0 ? 0.42 : 0.09;
      slot.tail.rotation.z = Math.sin(nowSec * wagFreq + idx) * wagAmp;
    }
  }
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
  await loadAnimals();

  if (RUN_E2E) {
    startGame();
    const fawnLoaded = Boolean(animals.fawn.root && animals.fawn.head && animals.fawn.tail);
    const goatLoaded = Boolean(animals.goat.root && animals.goat.head && animals.goat.tail);
    handleShichirinBake();
    stepWorld(2.2, 2.2); // Golden toast window!
    handleShichirinBake();
    handlePlayerBow();
    handleFeedTarget("fawn"); // Unlocks polite_bow + golden_bake!
    handleFeedTarget("goat"); // Unlocks goat_detour!
    handleShichirinBake();
    stepWorld(2.0, 4.5);
    handleShichirinBake();
    handleFeedTarget("fawn");
    handleFeedTarget("goat");
    handlePetAnimals(); // Unlocks dappled_nap (4/4)!
    openJournal();
    renderFrame();
    document.body.dataset.pastureAuditJson = JSON.stringify({
      fawn_loaded: fawnLoaded,
      goat_loaded: goatLoaded,
      sketches_unlocked: state.unlockedSketches.size,
      napping_reached: state.napping,
      passed: fawnLoaded && goatLoaded && state.unlockedSketches.size === 4 && state.napping,
    });
  } else if (AUDIT_MODE === "playing") {
    startGame();
    animals.fawn.bowTimer = 0.65;
  } else if (AUDIT_MODE === "cover_pose") {
    // Text-free 3:4 physical package jacket diorama shot (`site/assets/covers/cover_pasture.jpg`)!
    titleOverlay.classList.add("hidden");
    hudLayer.classList.add("hidden");
    toastBanner.classList.add("hidden");
    if (animals.fawn.root) {
      animals.fawn.root.position.set(-0.42, 0.0, 0.06);
      animals.fawn.root.rotation.y = 0.44;
      if (animals.fawn.head) animals.fawn.head.rotation.x = 0.42; // Polite bow toward crackers!
    }
    if (animals.goat.root) {
      animals.goat.root.position.set(0.46, 0.0, -0.14);
      animals.goat.root.rotation.y = -0.48;
      if (animals.goat.head) animals.goat.head.rotation.x = 0.12;
    }
    camera.fov = 42;
    camera.updateProjectionMatrix();
    camera.position.set(-0.02, 1.06, 2.28);
    camera.lookAt(0.0, 0.56, -0.35);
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
