// JINKAN (人感センサー) v2.0 — Upgraded 3D WebGL Engine (Post-Critic Round 1 Overhaul)
// Studio: ムジノワ (mujinowa)
// Upgrades:
// 1. Procedural PMREM garage environment reflection map so car bodies, glass, rims & puddles catch crisp highlights.
// 2. Unobstructed 90m central driving aisle (parked vehicles in left/right stalls) + readable cool nocturnal dark bays.
// 3. Volumetric cold-white light cones & floor pools on all 30 PIR ceiling fixtures for unmistakable distant sensor-chaining.
// 4. Correct 1:1 poured-concrete wall UV aspect ratio, feathered wet puddles, & non-blown-out JIS emerald 非常口 sign.
// 5. Twin directional car-alarm headlamp beams illuminating the aisle & gaunt dark-suited stalker silhouette.

import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { GarageAudioEngine } from "./audio.js";

const PARAMS = new URLSearchParams(window.location.search);
const AUDIT_SCENE = PARAMS.get("audit") || "";
const FREEZE_AFTER_READY = PARAMS.get("freeze") === "1";
const FIXED_TIME = PARAMS.has("t") ? parseFloat(PARAMS.get("t")) : null;

// --- Spatial Constants (10 Bays: Bay 10 at +38.7m -> Bay 01 at -38.7m -> Exit Shutter at -45.6m) ---
const NUM_BAYS = 10;
const BAY_SPACING = 8.6;
const LANE_X = [-4.95, 0.0, 4.95]; // Left Parking Stall Lane, Center Driving Aisle, Right Parking Stall Lane
const PILLAR_X = [-2.42, 2.42];
const GARAGE_HALF_W = 7.85;
const GARAGE_HEIGHT = 3.22;
const START_Z = 42.2;
const EXIT_GATE_Z = -45.6;
const ESCAPE_Z = -46.3;

const EYE_STAND = 1.62;
const EYE_CROUCH = 0.94;
const PLAYER_RADIUS = 0.36;
const SHUTTER_DURATION = 108.0;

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
const contextPrompt = document.getElementById("context-prompt");
const touchCrouchBtn = document.getElementById("touch-crouch");

const recTimeEl = document.getElementById("rec-time");
const recGapEl = document.getElementById("rec-gap");
const recBaitEl = document.getElementById("rec-bait");
const shareXLink = document.getElementById("share-x-link");

// --- Renderer, Scene, Camera ---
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
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x06090f);
scene.fog = new THREE.FogExp2(0x070b12, 0.0175);

const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.08, 130);
scene.add(camera);

// Build Procedural PMREM Environment Reflection Map so metallic cars, glass, & wet puddles reflect cold garage strips!
function buildGarageEnvironment() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c111a);

  const stripMat = new THREE.MeshBasicMaterial({ color: 0xdceaff });
  for (const sx of [-4.5, 0, 4.5]) {
    for (const sz of [-8, 0, 8]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 2.6), stripMat);
      strip.position.set(sx, 3.2, sz);
      envScene.add(strip);
    }
  }
  const exitGlow = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.2, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x16c878 })
  );
  exitGlow.position.set(0, 1.4, -14);
  envScene.add(exitGlow);

  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 28),
    new THREE.MeshBasicMaterial({ color: 0x151c26 })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -1.6;
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();
}
buildGarageEnvironment();

const audio = new GarageAudioEngine();

// --- Balanced Nocturnal Lighting (Readable cool shadows in unlit bays + razor-sharp 6200K lit pools, ZERO yellow!) ---
const hemiLight = new THREE.HemisphereLight(0xc8dcfa, 0x141c28, 0.52);
scene.add(hemiLight);

const ambLight = new THREE.AmbientLight(0xbfd2ec, 0.28);
scene.add(ambLight);

// Subtle permanent B2F code-mandated dim emergency pilot night-lights every 3 bays so unlit bays never crush to #000000
for (const bi of [1, 4, 7]) {
  const nl = new THREE.PointLight(0xa8c6f0, 2.1, 20.0, 1.5);
  nl.position.set(0, GARAGE_HEIGHT - 0.25, bayIndexToZ(bi) + 4.3);
  scene.add(nl);
}

// Pooled 6200K Overhead Fluorescent Dynamic Lights (4 Shadow-Casting SpotLights + 5 Wide Bounce PointLights)
const NUM_SHADOW_LIGHTS = 4;
const NUM_FILL_LIGHTS = 5;
const shadowPool = [];
const fillPool = [];

for (let i = 0; i < NUM_SHADOW_LIGHTS; i++) {
  const sp = new THREE.SpotLight(0xf0f6ff, 0, 24.0, Math.PI * 0.46, 0.52, 1.25);
  sp.castShadow = true;
  sp.shadow.mapSize.width = 1024;
  sp.shadow.mapSize.height = 1024;
  sp.shadow.camera.near = 0.35;
  sp.shadow.camera.far = 22.0;
  sp.shadow.bias = -0.0005;
  scene.add(sp);
  scene.add(sp.target);
  shadowPool.push(sp);
}

for (let i = 0; i < NUM_FILL_LIGHTS; i++) {
  const pt = new THREE.PointLight(0xeef5ff, 0, 18.5, 1.35);
  scene.add(pt);
  fillPool.push(pt);
}

// Twin Directional Car Alarm Headlamp Beams!
const alarmSpotL = new THREE.SpotLight(0xf2f8ff, 0, 28.0, Math.PI * 0.30, 0.45, 1.2);
alarmSpotL.castShadow = true;
alarmSpotL.shadow.mapSize.set(512, 512);
scene.add(alarmSpotL);
scene.add(alarmSpotL.target);

const alarmFill = new THREE.PointLight(0xf0f7ff, 0, 14.0, 1.4);
scene.add(alarmFill);

// Emerald-Green Emergency Exit Sign & Stairwell Backlight
const exitSignLight = new THREE.PointLight(0x16db80, 2.2, 15.0, 1.5);
exitSignLight.position.set(0, 2.55, EXIT_GATE_Z + 0.85);
scene.add(exitSignLight);

const exitStairLight = new THREE.SpotLight(0x16e886, 18.0, 30.0, Math.PI * 0.42, 0.58, 1.2);
exitStairLight.position.set(0, 1.65, EXIT_GATE_Z - 2.6);
exitStairLight.target.position.set(0, 0.0, EXIT_GATE_Z + 7.5);
exitStairLight.castShadow = true;
exitStairLight.shadow.mapSize.set(512, 512);
scene.add(exitStairLight);
scene.add(exitStairLight.target);

// --- World State & Collections ---
const colliders = [];
const puddles = [];
const fixtures = [];
const alarmCars = [];

let shutterCurtain = null;
let shutterHeight = 2.28;

const stalker = {
  root: new THREE.Group(),
  nodes: {},
  rest: {},
  x: LANE_X[0],
  z: bayIndexToZ(3),
  yaw: 0,
  state: "patrol",
  targetX: LANE_X[0],
  targetZ: bayIndexToZ(3),
  speed: 2.1,
  gaitPhase: 0,
  lastStepSin: 0,
  waitTimer: 0,
  macroIdleTimer: 0,
  sensorCooldown: 0,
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

// --- Input Handling ---
const keys = new Set();
let mouseForwardHold = false;
let mouseCrouchHold = false;
let touchCrouchToggle = false;
const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;

const touchMove = { id: null, startX: 0, startY: 0, dx: 0, dy: 0 };
const touchLook = { id: null, lastX: 0, lastY: 0 };

function setupInputs() {
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if ((game.mode === "caught" || game.mode === "escaped") && (e.code === "Space" || e.code === "Enter")) {
      e.preventDefault();
      startNewRun();
    }
    if (game.mode === "playing" && e.code === "KeyE") {
      tryTriggerNearbyAlarmCar();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener("mousedown", (e) => {
    if (game.mode !== "playing") return;
    audio.unlock();
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      canvas.requestPointerLock();
    }
    if (e.button === 0) {
      if (!tryTriggerNearbyAlarmCar()) {
        mouseForwardHold = true;
      }
    } else if (e.button === 2) {
      mouseCrouchHold = true;
    }
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) mouseForwardHold = false;
    if (e.button === 2) mouseCrouchHold = false;
  });

  window.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("mousemove", (e) => {
    if (game.mode !== "playing") return;
    if (document.pointerLockElement === canvas) {
      player.yaw -= e.movementX * 0.0022;
      player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0020, -1.05, 1.05);
    }
  });

  canvas.addEventListener("touchstart", (e) => {
    if (game.mode !== "playing") return;
    audio.unlock();
    for (const t of e.changedTouches) {
      const isLeftMoveZone = t.clientX < window.innerWidth * 0.46 && t.clientY > window.innerHeight * 0.38;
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
        canvas.requestPointerLock();
      }
    });
  }

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

// --- Asset Loading & B2F Architecture Construction ---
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
    pillarGLB,
    wheelStopGLB,
    fixtureGLB,
    vanGLB,
    sedanGLB,
    shutterGLB,
    stalkerGLB,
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
    loadGLB("./assets/models/pillar.glb"),
    loadGLB("./assets/models/wheel_stop.glb"),
    loadGLB("./assets/models/ceiling_fixture.glb"),
    loadGLB("./assets/models/parked_van.glb"),
    loadGLB("./assets/models/parked_sedan.glb"),
    loadGLB("./assets/models/exit_shutter_gate.glb"),
    loadGLB("./assets/models/stalker_entity.glb"),
  ]);

  const pillarBandTexs = await Promise.all(
    Array.from({ length: NUM_BAYS }, (_, i) => {
      const num = String(10 - i).padStart(2, "0");
      return loadTex(`./assets/tex/pillar_${num}.jpg`, true, 1, 1);
    })
  );

  // 1) Smooth Troweled Underground Concrete/Asphalt Floor with Wet Puddle Reflections
  const floorMat = new THREE.MeshStandardMaterial({
    map: asphaltAlb,
    normalMap: asphaltNrm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: asphaltRgh,
    roughness: 1.0,
    metalness: 0.08,
    envMapIntensity: 0.85,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, 106), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -1.0);
  floor.receiveShadow = true;
  scene.add(floor);

  // 2) Proportionally UV-Mapped Poured Concrete Perimeter Walls (1:1 aspect tie-rod holes, ZERO horizontal stretch!)
  const sideWallMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 33, 1),
    normalMap: cloneRepeat(concNrmBase, 33, 1),
    roughnessMap: cloneRepeat(concRghBase, 33, 1),
    roughness: 0.9,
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
    roughness: 0.9,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, GARAGE_HEIGHT), endWallMat);
  backWall.position.set(0, GARAGE_HEIGHT * 0.5, 45.8);
  backWall.rotation.y = Math.PI;
  scene.add(backWall);

  // Ceiling slab + Dense Reinforced Concrete Primary & Secondary Beams + Ribbed Spiral Ducts
  const ceilMat = new THREE.MeshStandardMaterial({
    color: 0x353b45,
    roughness: 0.88,
    metalness: 0.05,
  });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(GARAGE_HALF_W * 2, 106), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, GARAGE_HEIGHT, -1.0);
  scene.add(ceiling);

  const beamMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 5, 0.3),
    normalMap: cloneRepeat(concNrmBase, 5, 0.3),
    roughness: 0.86,
    color: 0x7a828e,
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

  // Longitudinal girder beams resting atop Left & Right pillar rows
  const longBeamMat = new THREE.MeshStandardMaterial({
    map: cloneRepeat(concAlbBase, 28, 0.3),
    roughness: 0.86,
    color: 0x727a86,
  });
  const longBeamGeo = new THREE.BoxGeometry(0.54, 0.34, 98);
  for (const px of PILLAR_X) {
    const lb = new THREE.Mesh(longBeamGeo, longBeamMat);
    lb.position.set(px, GARAGE_HEIGHT - 0.17, -1.0);
    scene.add(lb);
  }

  // Galvanized steel ceiling spiral ventilation ducts + support coupling rings every 4.3m
  const ductMat = new THREE.MeshStandardMaterial({
    color: 0x78828f,
    roughness: 0.30,
    metalness: 0.84,
    envMapIntensity: 0.9,
  });
  const ductGeo = new THREE.CylinderGeometry(0.22, 0.22, 96, 18);
  ductGeo.rotateX(Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(0.23, 0.015, 8, 20);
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

  // 3) Weathered Parking Stall Lines & Subtle Faded Directional Arrows
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xaab6c4,
    roughness: 0.78,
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
    opacity: 0.72,
    roughness: 0.75,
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

  // 4) Concrete Pillars (`pillar.glb`) with clean hole-free brushed concrete + Unobstructed Bay Number Sleeves (`10`..`01`)
  const pillarConcMat = new THREE.MeshStandardMaterial({
    map: pillarConcAlb,
    normalMap: pillarConcNrm,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.78,
    metalness: 0.04,
    color: 0xaeb7c4,
    envMapIntensity: 0.75,
  });

  for (let i = 0; i < NUM_BAYS; i++) {
    const pz = bayIndexToZ(i);
    const bandMat = new THREE.MeshStandardMaterial({
      map: pillarBandTexs[i],
      roughness: 0.68,
      metalness: 0.05,
    });
    const bandGeo = new THREE.BoxGeometry(0.795, 0.60, 0.795);

    for (const px of PILLAR_X) {
      const pClone = pillarGLB.scene.clone(true);
      pClone.position.set(px, 0, pz);
      if (px > 0) pClone.rotation.y = Math.PI;
      pClone.traverse((ch) => {
        if (ch.isMesh) {
          ch.castShadow = true;
          ch.receiveShadow = true;
          if (ch.name.includes("PillarShaft") || ch.name.includes("PillarCap")) {
            ch.material = pillarConcMat;
          }
        }
      });
      scene.add(pClone);

      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.set(px, 1.66, pz);
      band.receiveShadow = true;
      scene.add(band);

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

  // 5) 30 Overhead PIR Motion Sensor Fluorescent Fixtures + Soft Radial Mist Sprite & Floor Light Pool (ZERO sharp cone edge!)
  const mistCanvas = document.createElement("canvas");
  mistCanvas.width = 128;
  mistCanvas.height = 128;
  const mCtx = mistCanvas.getContext("2d");
  const grad = mCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, "rgba(226, 238, 255, 0.52)");
  grad.addColorStop(0.42, "rgba(205, 224, 252, 0.16)");
  grad.addColorStop(1.0, "rgba(190, 214, 248, 0.0)");
  mCtx.fillStyle = grad;
  mCtx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);

  const floorGlowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  floorGlowGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < NUM_BAYS; i++) {
    const fz = bayIndexToZ(i);
    const bayNum = bayNumberFromIndex(i);
    for (let l = 0; l < 3; l++) {
      const fx = LANE_X[l];
      const fClone = fixtureGLB.scene.clone(true);
      fClone.position.set(fx, GARAGE_HEIGHT - 0.05, fz);

      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x454d59,
        emissive: new THREE.Color(0xf0f7ff),
        emissiveIntensity: 0.0,
        roughness: 0.18,
      });
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x35080c,
        emissive: new THREE.Color(0xff1e2d),
        emissiveIntensity: 0.22,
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

      // Edge-free soft radial haze sprite beneath fixture (never shows geometric triangle edge!)
      const volMat = new THREE.SpriteMaterial({
        map: mistTex,
        color: 0xe6f0ff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const volSprite = new THREE.Sprite(volMat);
      volSprite.position.set(fx, 2.05, fz);
      volSprite.scale.set(4.8, 3.0, 1.0);
      scene.add(volSprite);

      // Soft feathered radial floor illumination disc
      const glowMat = new THREE.MeshBasicMaterial({
        map: mistTex,
        color: 0xd4e6ff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const floorGlow = new THREE.Mesh(floorGlowGeo, glowMat);
      floorGlow.position.set(fx, 0.012, fz);
      scene.add(floorGlow);

      const isHypersensitive = (bayNum === 6 && l === 1) || (bayNum === 4 && l === 2);
      const isFaultyStrobe = bayNum === 2 && l === 1;

      fixtures.push({
        bay: i,
        bayNum,
        lane: l,
        x: fx,
        y: GARAGE_HEIGHT - 0.12,
        z: fz,
        holdDuration: isHypersensitive ? 4.0 : 2.2,
        timer: 0,
        lit: isFaultyStrobe,
        isFaultyStrobe,
        tubeMat,
        ledMat,
        volMat,
        glowMat,
        strobePhase: Math.random() * 10,
      });
    }
  }

  // 6) Exit Concrete Bulkhead, Descending Shutter & Crisp Non-Blown-Out JIS 非常口 Sign
  const exitGroup = shutterGLB.scene;
  exitGroup.position.set(0, 0, EXIT_GATE_Z);
  exitGroup.traverse((ch) => {
    if (ch.isMesh) {
      ch.castShadow = true;
      ch.receiveShadow = true;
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
    roughness: 0.9,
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

  // Calibrated emissive intensity (0.58) so the green ground and white running-man pictogram stay razor-sharp!
  const signMat = new THREE.MeshStandardMaterial({
    map: exitSignTex,
    emissiveMap: exitSignTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.58,
    roughness: 0.3,
  });
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.54, 0.10), signMat);
  signBox.position.set(0, 2.74, EXIT_GATE_Z + 0.28);
  scene.add(signBox);

  const stairRoom = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.2, 5.0),
    new THREE.MeshStandardMaterial({ color: 0x3b464e, roughness: 0.85, side: THREE.BackSide })
  );
  stairRoom.position.set(0, 1.6, EXIT_GATE_Z - 2.5);
  scene.add(stairRoom);

  // 7) Parked Vehicles in Left (`lane 0`) & Right (`lane 2`) Stalls — Keeping 90m Center Aisle Sightline Open!
  const carPlacements = [
    { bay: 0, lane: 0, kind: "sedan", yaw: 0, alarm: false, tint: 0x5c6675 },
    { bay: 1, lane: 2, kind: "van", yaw: Math.PI, alarm: false, tint: 0x323b48 },
    { bay: 2, lane: 0, kind: "van", yaw: 0, alarm: false, tint: 0x46505e },
    { bay: 3, lane: 0, kind: "sedan", yaw: Math.PI, alarm: true, tint: 0x626d7d }, // Alarm Car #1 (Bay 07 Left)
    { bay: 3, lane: 2, kind: "van", yaw: Math.PI, alarm: false, tint: 0x2d3542 },
    { bay: 4, lane: 2, kind: "sedan", yaw: 0, alarm: false, tint: 0x535d6b },
    { bay: 5, lane: 0, kind: "van", yaw: 0, alarm: false, tint: 0x394352 },
    { bay: 6, lane: 2, kind: "sedan", yaw: Math.PI, alarm: false, tint: 0x677282 },
    { bay: 7, lane: 0, kind: "sedan", yaw: 0, alarm: false, tint: 0x4b5563 },
    { bay: 7, lane: 2, kind: "van", yaw: 0, alarm: true, tint: 0x495464 },         // Alarm Car #2 (Bay 03 Right)
    { bay: 8, lane: 0, kind: "van", yaw: Math.PI, alarm: false, tint: 0x313946 },
    { bay: 9, lane: 2, kind: "sedan", yaw: 0, alarm: false, tint: 0x586270 },
  ];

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
          ch.material = ch.material.clone();
          ch.material.envMapIntensity = 1.25;
          if (ch.material.name && ch.material.name.includes("BodyPaint")) {
            ch.material.color.setHex(cp.tint);
            ch.material.roughness = 0.20;
            ch.material.metalness = 0.75;
          } else if (ch.material.name && ch.material.name.includes("DarkGlass")) {
            ch.material.color.setHex(0x0c131d);
            ch.material.roughness = 0.04;
            ch.material.metalness = 0.35;
            ch.material.envMapIntensity = 1.75;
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
      const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), ledMat);
      const frontSign = cp.yaw === 0 ? -1 : 1;
      ledMesh.position.set(cx + 0.32, cp.kind === "van" ? 1.24 : 0.98, cz + frontSign * 0.92);
      scene.add(ledMesh);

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
    }
  }

  // 8) Gleaming Specular Water-Film Puddle Zones (clear reflective water film — ZERO black cow-print ink stains!)
  const puddleSpecs = [
    { bay: 1, lane: 1, rx: 1.45, rz: 2.0 },
    { bay: 3, lane: 1, rx: 1.55, rz: 2.2 },
    { bay: 5, lane: 1, rx: 1.40, rz: 2.0 },
    { bay: 7, lane: 0, rx: 1.35, rz: 1.9 },
    { bay: 8, lane: 1, rx: 1.65, rz: 2.3 },
  ];
  const puddleMat = new THREE.MeshStandardMaterial({
    map: puddleDecalTex,
    color: 0xb8d0ec,
    transparent: true,
    opacity: 0.46,
    roughness: 0.02,
    metalness: 0.82,
    envMapIntensity: 2.2,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (const ps of puddleSpecs) {
    const px = LANE_X[ps.lane];
    const pz = bayIndexToZ(ps.bay) + 1.0;
    const pGeo = new THREE.PlaneGeometry(ps.rx * 2, ps.rz * 2);
    pGeo.rotateX(-Math.PI / 2);
    const pMesh = new THREE.Mesh(pGeo, puddleMat);
    pMesh.position.set(px, 0.007, pz);
    pMesh.receiveShadow = true;
    scene.add(pMesh);
    puddles.push({ x: px, z: pz, rx: ps.rx * 0.85, rz: ps.rz * 0.85 });
  }

  // 9) Articulated Gaunt Matte-Suit Stalker Entity (`stalker_entity.glb`)
  const entityModel = stalkerGLB.scene;
  entityModel.traverse((ch) => {
    if (ch.isMesh) {
      ch.castShadow = true;
      ch.receiveShadow = true;
    }
    if (ch.name && ch.name.endsWith("Node")) {
      stalker.nodes[ch.name] = ch;
      stalker.rest[ch.name] = {
        pos: ch.position.clone(),
        rot: ch.rotation.clone(),
      };
    }
  });
  stalker.root.add(entityModel);
}

// --- Sensor Trigger & Lighting Pool Management ---
function triggerFixture(bay, lane, minHold = 0, playSound = true) {
  if (bay < 0 || bay >= NUM_BAYS || lane < 0 || lane >= 3) return;
  const fx = fixtures[bay * 3 + lane];
  if (!fx || fx.isFaultyStrobe) return;
  const wasLit = fx.lit;
  fx.lit = true;
  fx.timer = Math.max(fx.timer, minHold || fx.holdDuration);
  if (!wasLit && playSound) {
    const dist = Math.hypot(fx.x - player.x, fx.z - player.z);
    audio.playSensorOn(fx.x, fx.y, fx.z, dist < 5.5);
  }
}

function updateFixturesAndLightPool(dt, nowSec) {
  const activeList = [];

  for (const fx of fixtures) {
    if (fx.isFaultyStrobe) {
      const wave = Math.sin(nowSec * 19.0 + fx.strobePhase) + Math.sin(nowSec * 43.0);
      const on = wave > 0.15;
      fx.tubeMat.emissiveIntensity = on ? 2.6 : 0.08;
      fx.ledMat.emissiveIntensity = 0.8;
      fx.volMat.opacity = on ? 0.055 : 0.0;
      fx.glowMat.opacity = on ? 0.085 : 0.0;
      if (on) activeList.push({ fx, intensityFactor: 0.82 });
      continue;
    }

    if (fx.lit) {
      fx.timer -= dt;
      if (fx.timer <= 0) {
        fx.lit = false;
        fx.timer = 0;
        fx.tubeMat.emissiveIntensity = 0.0;
        fx.ledMat.emissiveIntensity = 0.22;
        fx.volMat.opacity = 0.0;
        fx.glowMat.opacity = 0.0;
        audio.playSensorOff(fx.x, fx.y, fx.z);
        continue;
      }

      const ratio = THREE.MathUtils.clamp(fx.timer / fx.holdDuration, 0, 1);
      const blinkHz = 1.2 + (1.0 - ratio) * 5.5;
      const ledOn = Math.sin(nowSec * Math.PI * 2 * blinkHz) > -0.1;
      fx.ledMat.emissiveIntensity = ledOn ? 2.6 : 0.15;

      let flicker = 1.0;
      if (fx.timer < 0.22) {
        flicker = Math.sin(fx.timer * 85.0) > 0 ? 0.88 : 0.25;
      }
      fx.tubeMat.emissiveIntensity = 3.0 * flicker;
      const camDist = Math.hypot(fx.x - camera.position.x, fx.z - camera.position.z);
      const distFade = THREE.MathUtils.clamp((camDist - 4.2) / 7.5, 0.18, 1.0);
      fx.volMat.opacity = 0.24 * flicker * distFade;
      fx.glowMat.opacity = 0.22 * flicker;
      activeList.push({ fx, intensityFactor: flicker });
    } else {
      fx.volMat.opacity = 0.0;
      fx.glowMat.opacity = 0.0;
    }
  }

  for (const item of activeList) {
    const { fx } = item;
    const dPlayer = Math.hypot(fx.x - player.x, fx.z - player.z);
    const dStalker = Math.hypot(fx.x - stalker.x, fx.z - stalker.z);
    let score = 120.0 - dPlayer;
    if (dPlayer < 5.0) score += 200;
    if (dStalker < 5.0) score += 185;
    item.score = score;
  }
  activeList.sort((a, b) => b.score - a.score);

  for (let i = 0; i < NUM_SHADOW_LIGHTS; i++) {
    const sp = shadowPool[i];
    if (i < activeList.length) {
      const { fx, intensityFactor } = activeList[i];
      const nearStalker = Math.hypot(fx.x - stalker.x, fx.z - stalker.z) < 4.8;
      // Offset backlight behind stalker relative to camera for dramatic silhouette & long shadow!
      const backZ = nearStalker ? fx.z - Math.sign(camera.position.z - stalker.z) * 0.85 : fx.z;
      sp.position.set(fx.x, GARAGE_HEIGHT - 0.14, backZ);
      sp.target.position.set(fx.x, 0.0, fx.z);
      sp.target.updateMatrixWorld();
      sp.intensity = 44.0 * intensityFactor;
    } else {
      sp.intensity = 0;
    }
  }

  for (let i = 0; i < NUM_FILL_LIGHTS; i++) {
    const pt = fillPool[i];
    if (i < activeList.length) {
      const { fx, intensityFactor } = activeList[i];
      // Slight forward/backward fill spread so all 4 sides of adjacent pillars receive realistic bounce light!
      const zSpread = camera.position.z >= fx.z ? 1.35 : -1.35;
      pt.position.set(fx.x, GARAGE_HEIGHT - 0.55, fx.z + zSpread);
      pt.intensity = 11.5 * intensityFactor;
    } else {
      pt.intensity = 0;
    }
  }
}

// --- Collision, Puddle Check & Line-of-Sight Occlusion Raycast ---
function resolvePlayerCollision(nx, nz) {
  let x = THREE.MathUtils.clamp(nx, -GARAGE_HALF_W + 0.45, GARAGE_HALF_W - 0.45);
  let z = Math.min(45.1, nz);

  const eyeNeeded = player.crouched ? 0.58 : 1.35;
  if (z < EXIT_GATE_Z + 0.42 && player.z >= EXIT_GATE_Z + 0.42 && shutterHeight < eyeNeeded) {
    z = EXIT_GATE_Z + 0.42;
  }

  for (const c of colliders) {
    const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
    const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const push = PLAYER_RADIUS - dist;
      x += (dx / dist) * push;
      z += (dz / dist) * push;
    }
  }
  return { x, z };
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

// --- Car Security Alarm Bait Mechanic ---
function findNearestReadyAlarmCar(maxDist = 2.75) {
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
  const ac = findNearestReadyAlarmCar(2.75);
  if (!ac) return false;
  ac.triggered = true;
  ac.activeTimer = 5.6;
  ac.hornTick = 0;
  game.baitCount += 1;
  audio.playCarAlarmHorn(ac.x, 0.85, ac.z);

  stalker.state = "alarm_lured";
  stalker.targetX = ac.x + (ac.x < 0 ? 1.55 : -1.55);
  stalker.targetZ = ac.z + (ac.yaw === 0 ? -2.8 : 2.8);
  stalker.waitTimer = 3.2;
  return true;
}

function updateAlarmCars(dt, nowSec) {
  let anyFlashing = false;
  for (const ac of alarmCars) {
    if (!ac.triggered) {
      ac.ledMesh.visible = Math.sin(nowSec * 5.0) > 0.2;
      continue;
    }
    ac.ledMesh.visible = false;
    if (ac.activeTimer > 0) {
      ac.activeTimer -= dt;
      ac.hornTick -= dt;
      const flashOn = Math.sin(nowSec * Math.PI * 2 * 2.4) > -0.15;
      for (const hl of ac.headlamps) {
        hl.material.emissiveIntensity = flashOn ? 6.5 : 0.15;
      }
      if (flashOn) {
        anyFlashing = true;
        const frontDir = ac.yaw === 0 ? -1 : 1;
        alarmSpotL.position.set(ac.x, 0.78, ac.z + frontDir * 2.32);
        alarmSpotL.target.position.set(ac.x * 0.25, 0.25, ac.z + frontDir * 11.5);
        alarmSpotL.target.updateMatrixWorld();
        alarmSpotL.intensity = 56.0;

        alarmFill.position.set(ac.x + (ac.x < 0 ? 1.2 : -1.2), 1.25, ac.z + frontDir * 3.1);
        alarmFill.intensity = 16.0;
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
    const nearCar = findNearestReadyAlarmCar(2.75);
    if (nearCar) {
      contextPrompt.textContent = isTouchDevice ? "防犯ブザーを鳴らす（タップ）" : "防犯ブザーを鳴らす（E / クリック）";
      contextPrompt.classList.remove("hidden");
    } else {
      contextPrompt.classList.add("hidden");
    }
  } else {
    contextPrompt.classList.add("hidden");
  }
}

// --- Two-Tier Stalker AI & Articulated Kinematics ---
function alertStalkerToStimulus(tx, tz, isUrgent = false) {
  if (stalker.state === "alarm_lured" || stalker.state === "onboarding") return;
  const distToPrev = Math.hypot(stalker.targetX - player.x, stalker.targetZ - player.z);
  const distNew = Math.hypot(tx - stalker.x, tz - stalker.z);
  if (distNew > 48 && !isUrgent) return;

  if (stalker.state === "patrol" || isUrgent || distToPrev > 3.0) {
    stalker.state = "investigate";
    stalker.targetX = tx;
    stalker.targetZ = tz;
    stalker.waitTimer = 1.6;
  }
}

function animateStalkerJoints(dt, nowSec, movingSpeed, isHunting) {
  const nd = stalker.nodes;
  const rs = stalker.rest;
  if (!nd.PelvisNode) return;

  if (movingSpeed > 0.15) {
    const rate = isHunting ? 9.2 : 4.3;
    stalker.gaitPhase += dt * rate;
    const s = Math.sin(stalker.gaitPhase);
    const c = Math.cos(stalker.gaitPhase);

    if ((stalker.lastStepSin <= 0 && s > 0) || (stalker.lastStepSin >= 0 && s < 0)) {
      const occ = isLineOccluded(player.x, player.z, stalker.x, stalker.z, true);
      audio.playEntityFootstep(stalker.x, 0.1, stalker.z, isHunting, occ);
    }
    stalker.lastStepSin = s;

    nd.PelvisNode.position.y = rs.PelvisNode.pos.y - Math.abs(s) * (isHunting ? 0.032 : 0.020);
    if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x + s * (isHunting ? 0.16 : 0.11);
    if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x - Math.max(0, c) * 0.14;
    if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x - s * (isHunting ? 0.15 : 0.11);
    if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x - Math.max(0, -c) * 0.14;

    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + s * 0.045;
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x + (isHunting ? 0.04 : 0.02);
    }
    if (nd.ArmLNode) nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x - s * 0.18;
    if (nd.ArmRNode) nd.ArmRNode.rotation.x = rs.ArmRNode.rot.x + s * (isHunting ? 0.36 : 0.18);
    if (nd.ForeArmRNode) nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + (isHunting ? 0.28 : 0.10);
    if (nd.NeckHeadNode) {
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + Math.sin(nowSec * 6.5) * 0.08;
    }
  } else {
    if (nd.PelvisNode) nd.PelvisNode.position.y = rs.PelvisNode.pos.y + Math.sin(nowSec * 2.1) * 0.012;
    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x + 0.08;
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + Math.sin(nowSec * 1.4) * 0.035;
    }
    if (nd.NeckHeadNode) {
      const twitch = Math.sin(nowSec * 17.0) > 0.94 ? 0.18 : 0.0;
      nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y + Math.sin(nowSec * 1.1) * 0.38;
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + twitch;
    }
  }
}

function updateStalkerAI(dt, nowSec) {
  if (stalker.state === "onboarding") {
    game.onboardingTimer += dt;
    if (game.onboardingTimer < 0.9) {
      triggerFixture(3, 1, 2.8, true); // Center aisle Bay 07 snaps ON clearly down the unobstructed corridor!
    }
    stalker.targetX = LANE_X[1];
    stalker.targetZ = bayIndexToZ(3);
    const dx = stalker.targetX - stalker.x;
    const dz = stalker.targetZ - stalker.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.35) {
      const spd = 4.6;
      stalker.x += (dx / dist) * spd * dt;
      stalker.z += (dz / dist) * spd * dt;
      stalker.yaw = Math.atan2(-dx, -dz);
      animateStalkerJoints(dt, nowSec, spd, true);
    } else {
      stalker.yaw = Math.PI;
      animateStalkerJoints(dt, nowSec, 0, false);
      if (game.onboardingTimer > 3.8) {
        stalker.state = "patrol";
        stalker.targetX = LANE_X[0];
        stalker.targetZ = bayIndexToZ(5);
        game.onboardingDone = true;
      }
    }
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;

    stalker.sensorCooldown -= dt;
    if (stalker.sensorCooldown <= 0) {
      const cell = nearestBayAndLane(stalker.x, stalker.z);
      if (cell.dz < 3.6 && cell.dx < 2.2) {
        triggerFixture(cell.bay, cell.lane, 2.2, true);
        stalker.sensorCooldown = 0.45;
      }
    }
    return;
  }

  const pCell = nearestBayAndLane(player.x, player.z);
  const playerFixture = fixtures[pCell.bay * 3 + pCell.lane];
  const playerIlluminated = Boolean(playerFixture && playerFixture.lit);
  const distToPlayer = Math.hypot(player.x - stalker.x, player.z - stalker.z);
  const occluded = isLineOccluded(stalker.x, stalker.z, player.x, player.z, player.crouched);

  const seesPlayer =
    stalker.state !== "alarm_lured" &&
    !occluded &&
    ((playerIlluminated && distToPlayer < 27.5) || distToPlayer < (player.crouched ? 1.75 : 2.55));

  if (seesPlayer) {
    stalker.state = "chase";
    stalker.targetX = player.x;
    stalker.targetZ = player.z;
    stalker.waitTimer = 1.4;
    stalker.macroIdleTimer = 0;
  } else if (stalker.state === "chase") {
    const dTarget = Math.hypot(stalker.targetX - stalker.x, stalker.targetZ - stalker.z);
    if (dTarget < 0.8) {
      stalker.waitTimer -= dt;
      if (stalker.waitTimer <= 0) {
        game.baitCount += 1;
        stalker.state = "patrol";
      }
    }
  }

  stalker.macroIdleTimer += dt;
  if (stalker.state === "patrol") {
    const dTarget = Math.hypot(stalker.targetX - stalker.x, stalker.targetZ - stalker.z);
    if (dTarget < 0.9 || stalker.macroIdleTimer > 8.5) {
      stalker.macroIdleTimer = 0;
      const aheadBay = THREE.MathUtils.clamp(pCell.bay + (Math.random() < 0.72 ? 2 : 1), 1, NUM_BAYS - 1);
      const otherLanes = [0, 1, 2].filter((l) => l !== pCell.lane);
      const pickLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
      stalker.targetX = LANE_X[pickLane];
      stalker.targetZ = bayIndexToZ(aheadBay);
    }
  } else if (stalker.state === "investigate" || stalker.state === "alarm_lured") {
    const dTarget = Math.hypot(stalker.targetX - stalker.x, stalker.targetZ - stalker.z);
    if (dTarget < 0.85) {
      stalker.waitTimer -= dt;
      if (stalker.waitTimer <= 0) {
        stalker.state = "patrol";
      }
    }
  }

  const dx = stalker.targetX - stalker.x;
  const dz = stalker.targetZ - stalker.z;
  const dist = Math.hypot(dx, dz);
  const isHunting = stalker.state === "chase" || stalker.state === "alarm_lured";
  const targetSpd =
    stalker.state === "chase"
      ? 5.05
      : stalker.state === "alarm_lured"
      ? 5.4
      : stalker.state === "investigate"
      ? 3.75
      : 2.15;

  let actualMoveSpd = 0;
  if (dist > 0.75) {
    let dirX = dx / dist;
    let dirZ = dz / dist;

    const probeX = stalker.x + dirX * 1.1;
    const probeZ = stalker.z + dirZ * 1.1;
    for (const c of colliders) {
      if (probeX > c.minX - 0.3 && probeX < c.maxX + 0.3 && probeZ > c.minZ - 0.3 && probeZ < c.maxZ + 0.3) {
        const centerX = (c.minX + c.maxX) * 0.5;
        dirX += stalker.x >= centerX ? 0.85 : -0.85;
        const len = Math.hypot(dirX, dirZ) || 1;
        dirX /= len;
        dirZ /= len;
        break;
      }
    }

    stalker.x = THREE.MathUtils.clamp(stalker.x + dirX * targetSpd * dt, -GARAGE_HALF_W + 0.6, GARAGE_HALF_W - 0.6);
    stalker.z = THREE.MathUtils.clamp(stalker.z + dirZ * targetSpd * dt, EXIT_GATE_Z + 1.2, 43.5);
    actualMoveSpd = targetSpd;

    const desiredYaw = Math.atan2(-dirX, -dirZ);
    let diff = desiredYaw - stalker.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    stalker.yaw += diff * Math.min(1, dt * 8.0);
  }

  stalker.root.position.set(stalker.x, 0, stalker.z);
  stalker.root.rotation.y = stalker.yaw;
  animateStalkerJoints(dt, nowSec, actualMoveSpd, isHunting);

  if (actualMoveSpd > 0.2) {
    stalker.sensorCooldown -= dt;
    if (stalker.sensorCooldown <= 0) {
      const sCell = nearestBayAndLane(stalker.x, stalker.z);
      if (sCell.dz < 3.8 && sCell.dx < 2.3) {
        triggerFixture(sCell.bay, sCell.lane, 2.1, true);
        stalker.sensorCooldown = 0.38;
      }
    }
  }

  if (distToPlayer < 1.12 && stalker.state !== "alarm_lured") {
    triggerPlayerCaught(pCell.bay);
  }
}

// --- Session Flow ---
function startNewRun() {
  game.mode = "playing";
  game.elapsed = 0;
  game.baitCount = 0;
  game.onboardingDone = false;
  game.onboardingStarted = false;
  game.onboardingTimer = 0;
  shutterHeight = 2.28;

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
      fx.ledMat.emissiveIntensity = 0.22;
      fx.volMat.opacity = 0;
      fx.glowMat.opacity = 0;
    }
  }

  for (const ac of alarmCars) {
    ac.triggered = false;
    ac.activeTimer = 0;
    for (const hl of ac.headlamps) hl.material.emissiveIntensity = 0;
  }

  stalker.x = LANE_X[0] + 1.2;
  stalker.z = bayIndexToZ(3);
  stalker.yaw = -Math.PI * 0.5;
  stalker.state = "patrol";
  stalker.targetX = LANE_X[1];
  stalker.targetZ = bayIndexToZ(3);
  stalker.macroIdleTimer = 0;
  stalker.root.position.set(stalker.x, 0, stalker.z);
  stalker.root.rotation.y = stalker.yaw;

  titleOverlay.classList.add("hidden");
  caughtOverlay.classList.add("hidden");
  escapedOverlay.classList.add("hidden");
  if (isTouchDevice) {
    touchCrouchBtn.classList.remove("hidden");
  }
  audio.setShutterActive(true, 0);
}

function triggerPlayerCaught(bayIdx) {
  if (game.mode !== "playing") return;
  game.mode = "caught_anim";
  game.caughtTimer = 0.82;
  game.caughtBayNum = bayNumberFromIndex(bayIdx);

  const cell = nearestBayAndLane(player.x, player.z);
  triggerFixture(cell.bay, cell.lane, 1.5, true);
  audio.playCaughtBreakerSnap();
  audio.setShutterActive(false, 0);
  if (document.pointerLockElement) document.exitPointerLock();
}

function finishPlayerEscaped() {
  game.mode = "escaped";
  audio.setShutterActive(false, 0);
  touchCrouchBtn.classList.add("hidden");
  if (document.pointerLockElement) document.exitPointerLock();

  const mins = Math.floor(game.elapsed / 60);
  const secs = (game.elapsed % 60).toFixed(1).padStart(4, "0");
  const timeStr = `${String(mins).padStart(2, "0")}:${secs}`;
  const gapCm = Math.max(1, Math.round(shutterHeight * 100));

  recTimeEl.textContent = timeStr;
  recGapEl.textContent = `${gapCm} cm`;
  recBaitEl.textContent = `${game.baitCount} 回`;

  const shareText = `地下2階駐車場から脱出｜経過 ${timeStr}／シャッター残隙 ${gapCm}cm\n一人称3Dホラー『人感センサー』 #人感センサー #mujinowa`;
  shareXLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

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
  if (keys.has("KeyW") || keys.has("ArrowUp") || mouseForwardHold) moveFwd += 1;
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

  const maxSpeed = player.crouched ? 2.15 : 4.45;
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
  const targetRoll = -moveStrafe * 0.032;
  player.roll += (targetRoll - player.roll) * Math.min(1, 10.0 * dt);

  let bobY = 0;
  if (movedDist > 0.002) {
    player.stepAccum += movedDist;
    player.distSinceSensor += movedDist;
    const stride = player.crouched ? 1.15 : 1.55;
    bobY = Math.sin((player.stepAccum / stride) * Math.PI * 2) * (player.crouched ? 0.018 : 0.036);

    if (player.stepAccum >= stride) {
      player.stepAccum -= stride;
      const inPuddle = isPointInPuddle(player.x, player.z);
      audio.playPlayerFootstep(inPuddle, player.crouched);
      if (inPuddle && !player.crouched) {
        alertStalkerToStimulus(player.x, player.z, true);
      }
    }

    if (player.distSinceSensor > 0.22) {
      player.distSinceSensor = 0;
      const cell = nearestBayAndLane(player.x, player.z);
      if (cell.dz < 4.35) {
        const wasLit = fixtures[cell.bay * 3 + cell.lane].lit;
        triggerFixture(cell.bay, cell.lane, 0, true);
        if (!wasLit) {
          alertStalkerToStimulus(LANE_X[cell.lane], bayIndexToZ(cell.bay), false);
        }
        if (!game.onboardingStarted && !game.onboardingDone) {
          game.onboardingStarted = true;
          stalker.state = "onboarding";
          game.onboardingTimer = 0;
        }
      }
    }
  } else {
    bobY = Math.sin(nowSec * 1.7) * 0.006;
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
  titleOverlay.classList.add("hidden");
  caughtOverlay.classList.add("hidden");
  escapedOverlay.classList.add("hidden");

  if (sceneName === "title") {
    game.mode = "title";
    titleOverlay.classList.remove("hidden");
    // Light Bay 08 Right & Bay 06 Center so title background visibly showcases wet floor, pillar 09, & crooked silhouette!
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
    shutterHeight = 1.95;
  } else if (sceneName === "dark_bay") {
    // Player crouched in an unlit bay (Bay 08) peering past pillar 08 & parked sedan toward lit Bay 06 & green EXIT!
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
    shutterHeight = 1.65;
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
    shutterHeight = 1.9;
  } else if (sceneName === "stalker_chain") {
    // Unobstructed center-aisle horror shot & GIF sequence:
    // Stalker advances from Bay 06 -> Bay 08 down the wet central aisle chaining overhead 6200K lights ON!
    game.mode = "playing";
    player.x = -0.35;
    player.y = EYE_STAND;
    player.z = bayIndexToZ(1) + 2.8; // z = 32.9m
    player.yaw = -0.02;
    player.pitch = -0.015;

    const startWalkZ = bayIndexToZ(3) + 1.0; // z = 13.9m (19m ahead) -> approaches to z = 25.4m (7.5m ahead!)
    const walkZ = startWalkZ + t * 2.35;
    stalker.x = 0.12;
    stalker.z = walkZ;
    stalker.yaw = Math.PI; // Facing +Z straight toward camera!
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    stalker.gaitPhase = t * 7.4;
    animateStalkerJoints(0.016, t, 4.4, true);

    const sCell = nearestBayAndLane(stalker.x, stalker.z);
    triggerFixture(sCell.bay, 1, 2.2, false);
    if (sCell.bay + 1 < NUM_BAYS) {
      // Previous bay still lingering before snapping off!
      triggerFixture(sCell.bay + 1, 1, 0.85, false);
    }

    camera.position.set(player.x, player.y, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(player.pitch, player.yaw, 0);
    shutterHeight = 1.45;
  } else if (sceneName === "car_alarm") {
    // Player crouched beside Pillar 07 right while Left Sedan (yaw=PI, facing +Z/aisle) blasts bright hazard headlamps onto the lurching stalker!
    game.mode = "playing";
    const ac = alarmCars[0];
    if (ac) {
      ac.triggered = true;
      ac.activeTimer = 4.5;
    }
    player.x = 1.85;
    player.y = EYE_CROUCH;
    player.z = bayIndexToZ(3) + 5.8;
    player.yaw = 0.54;
    player.pitch = 0.01;

    stalker.x = -2.15;
    stalker.z = bayIndexToZ(3) + 2.8; // Caught directly inside the bright flashing headlamp cone!
    stalker.yaw = -Math.PI * 0.35;
    stalker.root.position.set(stalker.x, 0, stalker.z);
    stalker.root.rotation.y = stalker.yaw;
    stalker.gaitPhase = 1.1;
    animateStalkerJoints(0.016, t, 4.8, true);

    triggerFixture(3, 0, 2.2, false);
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
  } else if (sceneName === "escaped") {
    game.elapsed = 84.6;
    game.baitCount = 3;
    shutterHeight = 0.22;
    finishPlayerEscaped();
    camera.position.set(0.75, 1.38, EXIT_GATE_Z + 4.4);
    camera.lookAt(0.0, 1.25, EXIT_GATE_Z);
  }

  if (shutterCurtain) shutterCurtain.position.y = shutterHeight;
  updateAlarmCars(0.016, 0.08); // sin(0.08 * 2pi * 2.4) > 0 => headlamps ON!
  updateFixturesAndLightPool(0.016, t);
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

      // Periodic sensor light pulse in Bay 08 revealing the wet aisle & distant silhouette
      if (Math.sin(nowSec * 0.85) > -0.25) {
        triggerFixture(2, 1, 1.4, false);
      }
      stalker.x = 0.25;
      stalker.z = bayIndexToZ(2) - 0.6;
      stalker.yaw = Math.PI;
      stalker.root.position.set(stalker.x, 0, stalker.z);
      stalker.root.rotation.y = stalker.yaw;
      animateStalkerJoints(dt, nowSec, 0, false);
      if (shutterCurtain) shutterCurtain.position.y = 1.95;
      updateFixturesAndLightPool(dt, nowSec);
    } else if (game.mode === "playing") {
      game.elapsed += dt;
      shutterHeight = Math.max(0.18, 2.28 - (game.elapsed / SHUTTER_DURATION) * 2.10);
      if (shutterCurtain) shutterCurtain.position.y = shutterHeight;

      const urgency = THREE.MathUtils.clamp(1.0 - shutterHeight / 2.28, 0, 1);
      audio.setShutterActive(shutterHeight > 0.20, urgency);

      if (shutterHeight <= 0.30 && player.z > EXIT_GATE_Z) {
        triggerPlayerCaught(nearestBayAndLane(player.x, player.z).bay);
      }

      updatePlayer(dt, nowSec);
      updateAlarmCars(dt, nowSec);
      updateStalkerAI(dt, nowSec);
      updateFixturesAndLightPool(dt, nowSec);
    } else if (game.mode === "caught_anim") {
      game.caughtTimer -= dt;
      const lookDirX = -Math.sin(player.yaw);
      const lookDirZ = -Math.cos(player.yaw);
      stalker.x = player.x + lookDirX * 1.05;
      stalker.z = player.z + lookDirZ * 1.05;
      stalker.yaw = Math.atan2(lookDirX, lookDirZ);
      stalker.root.position.set(stalker.x, 0, stalker.z);
      stalker.root.rotation.y = stalker.yaw;
      animateStalkerJoints(dt, nowSec * 3.0, 5.0, true);

      camera.position.set(
        player.x + (Math.random() - 0.5) * 0.05,
        1.48 + (Math.random() - 0.5) * 0.05,
        player.z
      );
      camera.rotation.order = "YXZ";
      camera.rotation.set(0.18, player.yaw, (Math.random() - 0.5) * 0.08);
      updateFixturesAndLightPool(dt, nowSec * 4.0);

      if (game.caughtTimer <= 0) {
        game.mode = "caught";
        touchCrouchBtn.classList.add("hidden");
        caughtBayCode.textContent =
          shutterHeight <= 0.31
            ? "地下2階　非常口シャッター閉鎖"
            : `地下2階　区画 ${String(game.caughtBayNum).padStart(2, "0")}`;
        caughtOverlay.classList.remove("hidden");
      }
    }
  }

  renderer.render(scene, camera);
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
  await buildGarageWorld();
  if (PARAMS.get("test_audio") === "1") {
    try {
      audio.unlock();
      audio.updateListener(new THREE.Vector3(0, 1.6, 40), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));
      audio.playSensorOn(0, 3.1, 30, true);
      audio.playSensorOff(0, 3.1, 30);
      audio.playPlayerFootstep(false, false);
      audio.playPlayerFootstep(true, false);
      audio.playEntityFootstep(-2.0, 0.1, 20.0, true, true);
      // Also exercise real alarm-car trigger path with audio unlocked!
      player.x = alarmCars[0].x;
      player.z = alarmCars[0].z;
      const triggeredOk = tryTriggerNearbyAlarmCar();
      updateAlarmCars(0.5, 0.2);
      audio.playCaughtBreakerSnap();
      document.body.dataset.audioTest = triggeredOk ? "PASS_ALL_METHODS" : "FAIL_ALARM_NOT_TRIGGERED";
    } catch (err) {
      document.body.dataset.audioTest = "ERROR:" + String(err);
    }
  }
  if (AUDIT_SCENE) {
    applyAuditScene(AUDIT_SCENE, FIXED_TIME);
  }
  requestAnimationFrame(tick);
})();
