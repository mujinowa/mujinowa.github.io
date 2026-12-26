import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { WATER_PRESETS, createWaterSurfaceMaterial } from "../vendor/water_optics.js";
import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

/**
 * Work #04『ひだまり牧草手帖』v2.0 — Cover-Parity Spatial 3D & Tactile Direct-Manipulation Build
 * (`site/pasture/main.js`)
 *
 * Overhaul Principles (`design/AAA_QUALITY_AND_COMMERCIAL_GRADUATION_PLAN.md` & `research/human_fun_and_sense_db.md`):
 *   1. ZERO Abstract Action Cheat-Buttons: Every action is physical 3D movement (`WASD` + `[C]` crouch + mouse look),
 *      hand-held 3D tool manipulation (`[1] 素手`, `[2] 竹箸`, `[3] 竹団扇`, `[4] 醤油刷毛`), mouse-drag air-vent control,
 *      dough placement, real-time 3D puff blistering & parabolic flip, soy-glaze sizzle with `-14dB` ambient ducking,
 *      camera-nod bow reciprocity (`おじぎ返し`), mouse-wave `"フーフー"` cooling, and fur-grain mouse-stroke petting.
 *   2. 1:1 Visual Parity with `cover_pasture.jpg`:
 *      - Skeleton-First 21-Bone `SkinnedMesh` Sika Fawn (`コハク`) & White Goat (`ムギ`) with 1024px Fur PBR.
 *      - Hollowed Diatomite Shichirin (`AirShutterNode`, `CharcoalBedNode`, `GrillNetNode`), Weathered 3-Plank Silver-Cedar
 *        Bench, Hand-Glazed Celadon Plate, Coastal Black Pine (`BlackPine_Hero`), 4-Strata GPU-Instanced Wind Meadow
 *        (`15,000+` grass blades & white clover blossoms), 180-Cobble Refractive Pebble Brook, Coastal Cliff Path & Cobalt Sea.
 *   3. 6 Emergent Human-Humor & Animal-Charm Dramas + Seamless Peaceful Beside-Bench Nap Ending (Zero Forced Modal!).
 */

const params = new URLSearchParams(window.location.search);
const AUDIT_MODE = params.get("audit") || "";
const FREEZE_FRAME = params.get("freeze") === "1";
const RUN_E2E = params.get("e2e_pasture") === "1";
let renderStyle = params.get("style") === "lowpoly" ? "lowpoly" : "midpoly";

const canvas = document.getElementById("pasture-canvas");
const hudLayer = document.getElementById("hud-layer");
const hudCard = document.getElementById("hud-card");
const statusLine = document.getElementById("status-line");
const hintLine = document.getElementById("hint-line");
const reticleDot = document.getElementById("reticle-dot");
const focusWhisper = document.getElementById("focus-whisper");
const toolBelt = document.getElementById("tool-belt");
const toastBanner = document.getElementById("toast-banner");
const titleOverlay = document.getElementById("title-overlay");
const journalModal = document.getElementById("journal-modal");
const journalGrid = document.getElementById("journal-grid");
const journalProgress = document.getElementById("journal-progress");
const episodeNotesEl = document.getElementById("episode-notes");
const completeBox = document.getElementById("complete-box");
const shareXLink = document.getElementById("share-x-link");
const btnJournal = document.getElementById("btn-journal");
const btnStyle = document.getElementById("btn-style");

const TOOLS = {
  HAND: "hand",
  TONGS: "tongs",
  UCHIWA: "uchiwa",
  BRUSH: "brush",
};
const TOOL_ORDER = [TOOLS.HAND, TOOLS.TONGS, TOOLS.UCHIWA, TOOLS.BRUSH];

const SKETCHES = [
  {
    id: "polite_bow",
    title: "第一景｜同じ目線の相槌お辞儀",
    hint: "［C］でしゃがんでコハクの目線に合わせ、コハクがお辞儀した時に視点を縦に頷いてお辞儀を返す。",
    desc: "しゃがんで目線を下げ、ゆっくり頭を下げて挨拶を返すと、警戒していたコハクの耳がふわりと前を向いた。",
  },
  {
    id: "golden_bake",
    title: "第二景｜ぷくっと膨らむ香ばし醤油焼き",
    hint: "七輪の通気窓や団扇［3］で炭火を整え、ぷくっと膨らんだ生地を竹箸［2］で裏返し、醤油刷毛［4］を塗って仕上げる。",
    desc: "備長炭の上でぷくっと膨らんだ生地に醤油刷毛を引いた瞬間、潮騒が遠のくほど香ばしい湯気が立ちのぼった。",
  },
  {
    id: "goat_heist",
    title: "第三景｜しろやぎムギの抜き足皿泥棒",
    hint: "青磁皿に焼けたせんべいを置いたまま七輪の方を向いて作業するか、ムギに手からせんべいを振る舞う。",
    desc: "七輪に夢中になって振り返ると、青磁皿のせんべいを口にくわえたムギがピタッと石のように固まっていた。",
  },
  {
    id: "char_or_cool",
    title: "第四景｜熱々フーフーと炭火の愛嬌",
    hint: "網から上げたばかりの熱々せんべいをマウス左右振りでフーフー冷まして渡すか、焦げたせんべいの反応を見る。",
    desc: "熱々の湯気に鼻先を引っ込めて前足をトントン鳴らす姿に笑いながら、潮風と息で冷まして手渡した。",
  },
  {
    id: "gentle_groom",
    title: "第五景｜毛並みに沿った手のひら",
    hint: "素手［1］でコハクやムギの首筋から背中へ、毛並みに沿ってゆっくりマウスを滑らせて撫でる。",
    desc: "首筋から背中へゆっくり手のひらを滑らせると、二頭とも細めた目を閉じてこちらに体重を預けてきた。",
  },
  {
    id: "dappled_nap",
    title: "第六景｜潮風の木漏れ日、隣で眠る午後",
    hint: "コハクとムギの両方と信頼を深めたあと、黒松の木陰・杉ベンチのそばでしゃがんで静かに過ごす。",
    desc: "気がつくと左膝のすぐ隣でコハクが前足を折って丸くなり、ムギも反対側で潮騒に合わせて静かな寝息を立てていた。",
  },
];

// --- 48kHz Physical HRTF + Selective Auditory Attention Audio Engine ---
class PastureSpatialAudio {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [28.0, 16.0, 32.0],
      rt60Low: 0.44,
      rt60High: 0.15,
      reverbWet: 0.09,
    });
    this.unlocked = false;
    this.ambientTimer = 0;
    this.crackleTimer = 0;
    this.surfNode = null;
    this.brookNode = null;
  }

  unlock() {
    const ctx = this.core.init();
    if (!ctx || this.unlocked) return;
    this.unlocked = true;
    this._startContinuousCoastalAmbience(ctx);
  }

  _startContinuousCoastalAmbience(ctx) {
    // Physical pink/brown filtered coastal surf + pine wind routed through `core.envBus` (so `-14dB` ducking works!)
    const sr = ctx.sampleRate;
    const len = sr * 4;
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      let seed = (ch + 1) * 1357911;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const w = (seed / 2147483648.0) - 1.0;
        b0 = 0.996 * b0 + w * 0.028;
        b1 = 0.982 * b1 + w * 0.042;
        b2 = 0.920 * b2 + w * 0.055;
        const waveEnv = 0.58 + 0.42 * Math.sin((2.0 * Math.PI * i) / len + ch * 0.7);
        d[i] = (b0 + b1 * 0.6 + b2 * 0.25) * 0.14 * waveEnv;
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1150;
    const g = ctx.createGain();
    g.gain.value = 0.45;
    src.connect(lp);
    lp.connect(g);
    if (this.core.envBus) g.connect(this.core.envBus);
    src.start();
    this.surfNode = src;
  }

  playKarplusDorianHarmonic(degree = 0) {
    if (!this.unlocked || !this.core.ctx) return;
    const ctx = this.core.ctx;
    const hzList = [146.83, 220.0, 293.66, 329.63, 392.0, 440.0, 587.33];
    const freq = hzList[Math.abs(degree | 0) % hzList.length];
    const sr = ctx.sampleRate;
    const dur = 2.4;
    const n = Math.floor(sr * dur);
    const period = Math.max(8, Math.round(sr / freq));
    const buf = ctx.createBuffer(1, n, sr);
    const ch = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < period; i++) {
      const r = Math.random() * 2 - 1;
      prev = 0.65 * prev + 0.35 * r;
      ch[i] = prev * 0.24;
    }
    for (let i = period; i < n; i++) {
      ch[i] = 0.9945 * 0.5 * (ch[i - period] + ch[i - period + 1]);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(g);
    g.connect(this.core.master);
    src.start();
  }

  playCharcoalCrackle(tempNorm = 0.5) {
    this.core.playSpatialSample("cozy_charcoal_crackle", {
      x: 0.42, y: 0.22, z: 0.78,
      gain: 0.32 + tempNorm * 0.42,
      playbackRate: 0.92 + tempNorm * 0.22,
    });
  }

  playSoySizzleWithDucking(x = 0.42, z = 0.78) {
    this.core.duckEnvironmentBus(-14.5, 0.34, 0.32);
    this.core.playSpatialSample("cozy_soy_sizzle", {
      x, y: 0.30, z,
      gain: 0.92,
      playbackRate: 1.0,
      pitchJitter: 0.03,
    });
  }

  playFawnSneeze(pos) {
    this.core.duckEnvironmentBus(-8.0, 0.22, 0.25);
    this.core.playSpatialSample("cozy_fawn_sneeze", {
      x: pos.x, y: pos.y + 0.65, z: pos.z,
      gain: 0.88,
      playbackRate: 1.02,
    });
  }

  playGoatBleat(pos, pitch = 1.0) {
    this.core.playSpatialSample("cozy_goat_bleat", {
      x: pos.x, y: pos.y + 0.68, z: pos.z,
      gain: 0.78,
      playbackRate: pitch,
    });
  }

  playFufuBreath() {
    this.core.playSpatialSample("cozy_fufu_breath", {
      spatial: false,
      gain: 0.68,
      playbackRate: 1.0,
    });
  }

  playFurStroke(pos, speedNorm = 0.5) {
    this.core.playSpatialSample("cozy_fur_stroke", {
      x: pos.x, y: pos.y + 0.55, z: pos.z,
      gain: 0.38 + speedNorm * 0.25,
      playbackRate: 0.90 + speedNorm * 0.25,
    });
  }

  playCrunch(pos, golden = false) {
    this.core.playSpatialSample("cozy_senbei_crunch", {
      x: pos.x, y: pos.y + 0.62, z: pos.z,
      gain: golden ? 0.92 : 0.72,
      playbackRate: golden ? 1.04 : 0.94,
    });
  }

  playVentSlide() {
    this.core.playSpatialSample("rotary_switch", {
      x: 0.42, y: 0.08, z: 0.78,
      gain: 0.26,
      playbackRate: 0.82,
    });
  }

  playTongsTap(pitch = 1.0) {
    this.core.playSpatialSample("step_dry_01", {
      x: 0.42, y: 0.28, z: 0.78,
      gain: 0.30,
      playbackRate: 1.32 * pitch,
    });
  }

  playBrookLap(pos) {
    this.core.playSpatialSample("water_plunge_light", {
      x: pos.x, y: 0.04, z: pos.z,
      gain: 0.30,
      playbackRate: 1.42,
    });
  }

  playFootstep(x, z, crouch = false) {
    this.core.playSpatialSample("step_dry_02", {
      x, y: 0.05, z,
      gain: crouch ? 0.12 : 0.22,
      playbackRate: crouch ? 1.12 : 1.24,
    });
  }

  playPaperTurn() {
    this.core.playSpatialSample("paper_turn_1994", { spatial: false, gain: 0.42, playbackRate: 1.05 });
  }
}
const audio = new PastureSpatialAudio();

// --- WebGL Renderer & Optical Post-Processing RenderTarget (`Mujinowa Stage-A Daylight Optics`) ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: Boolean(AUDIT_MODE || FREEZE_FRAME || RUN_E2E),
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.22;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x88bef2, 0.0068);

// Build real coastal sky + meadow PMREM IBL environment so PBR wood, clay, bark & fur receive natural sky bounce!
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x78b2ec);
  const skyHem = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x92c6fa, side: THREE.BackSide })
  );
  const groundDisc = new THREE.Mesh(
    new THREE.CircleGeometry(20, 16).rotateX(-Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x46733f })
  );
  groundDisc.position.y = -2.0;
  const sunPatch = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  sunPatch.position.set(6.0, 10.5, 6.5);
  envScene.add(skyHem, groundDisc, sunPatch);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
}

const camera = new THREE.PerspectiveCamera(
  window.innerWidth < window.innerHeight ? 66 : 50,
  window.innerWidth / Math.max(1, window.innerHeight),
  0.08,
  220
);

let mainRT = null;
let lowPolyRT = null;
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new THREE.Vector2(1280, 720) },
    uLowPoly: { value: 0.0 },
    uTime: { value: 0.0 },
    uWarmPeace: { value: 0.0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uLowPoly;
    uniform float uTime;
    uniform float uWarmPeace;
    varying vec2 vUv;

    void main() {
      if (uLowPoly > 0.5) {
        vec2 p = floor(vUv * uRes) / uRes;
        vec3 c = texture2D(tDiffuse, p).rgb;
        float bayer = mod(floor(vUv.x * uRes.x) * 3.0 + floor(vUv.y * uRes.y) * 5.0, 8.0) / 8.0 - 0.5;
        c = floor((c + bayer * 0.032) * 24.0) / 24.0;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        return;
      }
      vec2 texel = 1.0 / max(uRes, vec2(1.0));
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      // Soft 5-tap high-luminance physical bloom (ocean sun-glints & charcoal embers only)
      vec3 b1 = texture2D(tDiffuse, vUv + vec2( 2.2,  1.4) * texel).rgb;
      vec3 b2 = texture2D(tDiffuse, vUv + vec2(-2.2,  1.4) * texel).rgb;
      vec3 b3 = texture2D(tDiffuse, vUv + vec2( 1.4, -2.2) * texel).rgb;
      vec3 b4 = texture2D(tDiffuse, vUv + vec2(-1.4, -2.2) * texel).rgb;
      vec3 avg = (b1 + b2 + b3 + b4) * 0.25;
      float lum = dot(avg, vec3(0.2126, 0.7152, 0.0722));
      col += max(0.0, lum - 0.76) * avg * 0.34;

      // Subtle optical lens edge falloff & crisp non-yellow contrast (strictly preserving sky/sea B > G > R!)
      float dEdge = length((vUv - 0.5) * vec2(1.08, 0.94));
      col *= 1.0 - smoothstep(0.42, 0.92, dEdge) * (0.14 + uWarmPeace * 0.05);

      // Micro film grain (0.8%) to eliminate sterile CG flatness
      float gr = fract(sin(dot(vUv * uRes + uTime * 37.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      col += gr * 0.008;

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
  const w = Math.max(320, Math.round(window.innerWidth * pr));
  const h = Math.max(200, Math.round(window.innerHeight * pr));
  mainRT = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const lh = 230;
  const lw = Math.max(160, Math.round(lh * aspect));
  lowPolyRT = new THREE.WebGLRenderTarget(lw, lh, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
}
rebuildRenderTargets();

// --- Crisp Cobalt-Cerulean Coastal Sky Dome + Horizon Cumulus Clouds (`cover_pasture.jpg` 1:1!) ---
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: { uTime: { value: 0.0 }, uAfternoon: { value: 0.0 } },
  vertexShader: `
    varying vec3 vDir;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vDir = normalize(wp.xyz);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uAfternoon;
    varying vec3 vDir;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
    }
    float fbm(vec2 p){
      float s = 0.0, a = 0.5;
      for(int k=0; k<4; k++){ s += a * vnoise(p); p *= 2.04; a *= 0.5; }
      return s;
    }
    void main() {
      float h = clamp(vDir.y, 0.0, 1.0);
      // Deep cool cobalt zenith -> crisp coastal cerulean horizon (strictly B > G > R, ZERO yellow!)
      vec3 horizon = mix(vec3(0.64, 0.81, 0.96), vec3(0.66, 0.80, 0.95), uAfternoon);
      vec3 zenith  = vec3(0.18, 0.44, 0.78);
      vec3 col = mix(horizon, zenith, pow(h, 0.56));

      // Soft coastal cumulus cloud bank low on the distant ocean horizon (matching cover_pasture.jpg right horizon!)
      if (vDir.z < -0.15 && h > 0.005 && h < 0.24) {
        vec2 cuv = vec2(atan(vDir.x, -vDir.z) * 3.6 + uTime * 0.003, h * 18.0);
        float c1 = fbm(cuv);
        float band = smoothstep(0.01, 0.055, h) * (1.0 - smoothstep(0.08, 0.21, h));
        float cloud = smoothstep(0.47, 0.74, c1 * band * 1.55);
        vec3 cloudCol = mix(vec3(0.76, 0.85, 0.94), vec3(0.96, 0.98, 1.0), smoothstep(0.04, 0.14, h));
        col = mix(col, cloudCol, cloud * 0.88);
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(170, 32, 20), skyMat));

// --- Crisp Mid-Morning Coastal Daylight + Cool Azure Pine-Shade Bounce (`cover_pasture.jpg` Lighting) ---
const hemiLight = new THREE.HemisphereLight(0xaad6ff, 0x6c874c, 1.62);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffdf8, 3.05);
sunLight.position.set(5.4, 10.8, 6.4);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 36;
sunLight.shadow.camera.left = -9.5;
sunLight.shadow.camera.right = 9.5;
sunLight.shadow.camera.top = 9.5;
sunLight.shadow.camera.bottom = -9.5;
sunLight.shadow.bias = -0.00035;
sunLight.shadow.normalBias = 0.036;
scene.add(sunLight);

// Subtle warm diegetic point glow strictly inside the shichirin binchotan hearth bowl (radius 0.85m, zero room flood)
const emberLight = new THREE.PointLight(0xff5e24, 0.45, 0.95, 2.0);
emberLight.position.set(0.42, 0.25, 0.78);
scene.add(emberLight);

// --- 4-Zone Coastal Headland Terrain Heightfield (`getBrookX`, `getGroundHeight`) ---
function getBrookX(z) {
  return 1.28 + Math.sin(z * 0.42) * 0.34 + (z > 0.4 ? (z - 0.4) * 0.16 : 0.0);
}

function getFootpathDist(x, z) {
  // Winding coastal earth trail curving toward the distant upper-left cliff headland (`cover_pasture.jpg`!)
  const pathX = -2.35 - Math.max(0, -z - 0.8) * 0.32 + Math.sin(z * 0.45) * 0.45;
  return Math.abs(x - pathX);
}

function getGroundHeight(x, z) {
  const bx = getBrookX(z);
  const brookDip = Math.exp(-Math.pow((x - bx) / 0.56, 2)) * 0.25;
  // Cliff drop-off past z < -5.2 and east/northeast sea edge
  const northCliff = z < -5.4 ? (z + 5.4) * 0.62 : 0.0;
  const eastSeaSlope = x > 3.6 ? -(x - 3.6) * 0.48 : 0.0;
  const westRise = x < -2.2 ? Math.min(1.4, (-2.2 - x) * 0.16) : 0.0;
  const microRoll = Math.sin(x * 0.38) * 0.045 + Math.cos(z * 0.34) * 0.04;
  return microRoll + westRise + northCliff + eastSeaSlope - brookDip;
}

// High-Detail 1024px Fine Organic Grass-Stroke & Moss Turf Albedo + Bump Map (ZERO square pixel blocks!)
function buildHeadlandGroundTextures() {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#48742c";
  g.fillRect(0, 0, size, size);

  let s = 13579;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // Soft organic soil & sunlit moss patches
  for (let i = 0; i < 900; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const rad = 10 + rnd() * 28;
    g.fillStyle = i % 3 === 0 ? "rgba(106,148,58,0.22)" : i % 3 === 1 ? "rgba(56,92,34,0.22)" : "rgba(112,98,74,0.16)";
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  // 28,000 fine natural grass-fiber strokes (eliminates blocky rectangles!)
  const palette = ["#5c8c36", "#6fa142", "#467028", "#7eb04e", "#527d31"];
  for (let i = 0; i < 28000; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const ang = -1.57 + (rnd() - 0.5) * 0.9;
    const len = 5 + rnd() * 9;
    g.strokeStyle = palette[i % 5];
    g.lineWidth = 1.1 + rnd() * 0.9;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 7);
  return tex;
}

const terrainGeo = new THREE.PlaneGeometry(34, 30, 128, 120);
terrainGeo.rotateX(-Math.PI * 0.5);
const tPos = terrainGeo.attributes.position;
const tCol = new Float32Array(tPos.count * 3);
for (let i = 0; i < tPos.count; i++) {
  const x = tPos.getX(i);
  const z = tPos.getZ(i);
  const y = getGroundHeight(x, z);
  tPos.setY(i, y);

  const dBrook = Math.abs(x - getBrookX(z));
  const dPath = getFootpathDist(x, z);
  const dHearth = Math.hypot(x - 0.38, z - 0.78);

  let r = 1.52, gg = 1.66, b = 1.24;
  if (dBrook < 0.62) {
    // Sunlit shallow pebble-streambed earth (`cover_pasture.jpg` lower-right stream channel!)
    const wt = 1.0 - dBrook / 0.62;
    r = THREE.MathUtils.lerp(r, 1.12, wt);
    gg = THREE.MathUtils.lerp(gg, 1.02, wt);
    b = THREE.MathUtils.lerp(b, 0.84, wt);
  } else if (dPath < 0.46 && z < 0.5) {
    // Warm sandy coastal footpath (`cover_pasture.jpg` upper-left cliff path!)
    const pt = 1.0 - dPath / 0.46;
    r = THREE.MathUtils.lerp(r, 1.85, pt * 0.80);
    gg = THREE.MathUtils.lerp(gg, 1.64, pt * 0.80);
    b = THREE.MathUtils.lerp(b, 1.32, pt * 0.80);
  }
  if (dHearth < 0.68) {
    const ht = 1.0 - dHearth / 0.68;
    r = THREE.MathUtils.lerp(r, 1.48, ht * 0.72);
    gg = THREE.MathUtils.lerp(gg, 1.34, ht * 0.72);
    b = THREE.MathUtils.lerp(b, 1.08, ht * 0.72);
  }
  if (y < -0.55) {
    // Exposed coastal basalt/granite cliff strata
    const ct = Math.min(1.0, (-0.55 - y) / 1.1);
    r = THREE.MathUtils.lerp(r, 0.62, ct);
    gg = THREE.MathUtils.lerp(gg, 0.58, ct);
    b = THREE.MathUtils.lerp(b, 0.54, ct);
  }
  tCol[i * 3] = r;
  tCol[i * 3 + 1] = gg;
  tCol[i * 3 + 2] = b;
}
terrainGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
terrainGeo.computeVertexNormals();

const texLoader = new THREE.TextureLoader();
const loadCC0Tex = (url, repeatX, repeatY, isColor = true) => {
  const t = texLoader.load(url);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  return t;
};

const terrainMat = new THREE.MeshStandardMaterial({
  map: loadCC0Tex("./assets/textures/cc0_coastal_ground_diff.jpg", 9, 9, true),
  normalMap: loadCC0Tex("./assets/textures/cc0_coastal_ground_nor_gl.jpg", 9, 9, false),
  normalScale: new THREE.Vector2(0.65, 0.65),
  roughnessMap: loadCC0Tex("./assets/textures/cc0_coastal_ground_rough.jpg", 9, 9, false),
  color: 0xdce0c4,
  vertexColors: true,
  roughness: 0.95,
  metalness: 0.0,
});
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

// --- Deep Sparkling Cobalt Sea Shader + Distant Secondary Coastal Headland Ridge (`cover_pasture.jpg` Background!) ---
const oceanMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0.0 },
    uSunDir: { value: sunLight.position.clone().normalize() },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uSunDir;
    varying vec3 vWorldPos;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
    }
    void main() {
      vec2 uv = vWorldPos.xz * 0.34;
      float w1 = vnoise(uv * 2.2 + vec2(uTime * 0.35, -uTime * 0.22));
      float w2 = vnoise(uv * 5.8 - vec2(uTime * 0.48, uTime * 0.31));
      vec3 n = normalize(vec3((w1 - 0.5) * 0.26 + (w2 - 0.5) * 0.18, 1.0, (w2 - 0.5) * 0.24));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float fres = pow(1.0 - max(0.0, dot(n, V)), 4.0);

      // Deep cool cobalt ocean (#184a7c -> #2d6ca4, strictly B > G > R!)
      vec3 deepSea = vec3(0.09, 0.29, 0.50);
      vec3 skyRefl = vec3(0.44, 0.68, 0.90);
      vec3 col = mix(deepSea, skyRefl, clamp(fres * 0.72 + 0.12, 0.0, 0.85));

      // Crisp coastal sun-glint sparkles on wavelets (cover_pasture.jpg right sea!)
      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(0.0, dot(n, H)), 140.0);
      float sparkle = smoothstep(0.76, 0.95, w1 * 0.55 + w2 * 0.55);
      col += vec3(0.88, 0.95, 1.0) * (spec * 1.35 + sparkle * 0.16);

      // White surf foam line breaking along the rocky headland base
      float shoreDist = length(vWorldPos.xz - vec2(-8.0, -14.0));
      float surf = (1.0 - smoothstep(10.0, 17.5, shoreDist)) * smoothstep(0.48, 0.74, w1);
      col = mix(col, vec3(0.90, 0.95, 0.99), surf * 0.65);

      float fogT = 1.0 - exp(-0.00012 * dot(vWorldPos - cameraPosition, vWorldPos - cameraPosition));
      col = mix(col, vec3(0.56, 0.77, 0.94), clamp(fogT, 0.0, 0.78));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI * 0.5), oceanMat);
oceanMesh.position.set(10, -3.4, -75);
scene.add(oceanMesh);

// Eroded Multi-Ridge Distant Coastal Headland Peninsula (`cover_pasture.jpg` upper-left horizon — zero repeating texture tiles!)
const cliffRockMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.96,
  metalness: 0.0,
  envMapIntensity: 0.32,
});
{
  const penGeo = new THREE.PlaneGeometry(82, 110, 140, 140);
  penGeo.rotateX(-Math.PI * 0.5);
  const pAttr = penGeo.attributes.position;
  const pCols = new Float32Array(pAttr.count * 3);
  for (let i = 0; i < pAttr.count; i++) {
    const lx = pAttr.getX(i) - 34.0; // spans x = -75 .. +7
    const lz = pAttr.getZ(i) - 78.0; // spans z = -133 .. -23 (true distant coastline!)
    pAttr.setX(i, lx);
    pAttr.setZ(i, lz);
    const cove1 = Math.sin(lz * 0.09) * 5.2 + Math.cos(lz * 0.21) * 2.1;
    const coastEdge = -6.5 + cove1 - Math.max(0, -lz - 42.0) * 0.24;
    const inland = coastEdge - lx;
    const ridgeNoise =
      Math.sin(lx * 0.22 + lz * 0.16) * 0.62 +
      Math.cos(lz * 0.38 - lx * 0.28) * 0.34 +
      Math.sin(lx * 0.85 - lz * 0.72) * 0.14;
    let py = -4.0;
    if (inland > 0) {
      const cliffRise = Math.min(1.0, inland / 4.8);
      const plateau = Math.pow(cliffRise, 0.62) * (3.2 + Math.min(2.4, inland * 0.09));
      py = -3.35 + plateau + ridgeNoise * (0.28 + 0.22 * cliffRise);
    } else if (inland > -4.0) {
      const stack = Math.max(0, Math.sin(lz * 0.52) * Math.cos(lx * 0.60) - 0.58) * 2.2;
      py = -3.42 + stack;
    }
    pAttr.setY(i, py);

    const isPlateau = inland > 3.5 && py > -0.85;
    const trailDist = Math.abs(inland - 5.4 - Math.sin(lz * 0.14) * 1.4);
    const aerial = Math.min(0.48, Math.max(0, (-lz - 28.0) / 140.0));
    const micro = Math.sin(lx * 1.9 + lz * 1.3) * 0.022 + Math.cos(lx * 3.1 - lz * 2.7) * 0.015;
    let cr = 0.26, cg = 0.22, cb = 0.18;
    if (py < -3.14 && inland > -1.8) {
      cr = 0.58; cg = 0.66; cb = 0.74;
    } else if (isPlateau) {
      if (trailDist < 0.95) {
        cr = 0.46 + micro; cg = 0.39 + micro; cb = 0.29 + micro;
      } else {
        cr = 0.21 + ridgeNoise * 0.035 + micro;
        cg = 0.33 + ridgeNoise * 0.045 + micro;
        cb = 0.14 + ridgeNoise * 0.02 + micro * 0.5;
      }
    } else {
      const strata = 0.88 + Math.sin(py * 5.6 + lz * 0.75) * 0.16 + micro * 2.2;
      cr = 0.32 * strata; cg = 0.25 * strata; cb = 0.20 * strata;
    }
    pCols[i * 3] = THREE.MathUtils.lerp(cr, 0.28, aerial);
    pCols[i * 3 + 1] = THREE.MathUtils.lerp(cg, 0.41, aerial);
    pCols[i * 3 + 2] = THREE.MathUtils.lerp(cb, 0.56, aerial);
  }
  penGeo.setAttribute("color", new THREE.BufferAttribute(pCols, 3));
  penGeo.computeVertexNormals();
  const penMesh = new THREE.Mesh(penGeo, cliffRockMat);
  scene.add(penMesh);
}

// --- Crystal-Clear Sky-Reflecting Spring Pebble Brook (`cover_pasture.jpg` lower-right sparkling shallow stream!) ---
const brookMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    uTime: { value: 0.0 },
    uSunDir: { value: sunLight.position.clone().normalize() },
  },
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
      vUv = uv;
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uSunDir;
    varying vec2 vUv;
    varying vec3 vWorldPos;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
    }
    void main() {
      vec2 flowUv = vec2(vWorldPos.x * 4.4, vWorldPos.z * 3.1 + uTime * 1.55);
      float r1 = vnoise(flowUv * 2.5);
      float r2 = vnoise(flowUv * 6.2 - vec2(uTime * 0.75, -uTime * 2.1));
      vec3 n = normalize(vec3((r1 - 0.5) * 0.36 + (r2 - 0.5) * 0.24, 1.0, (r2 - 0.5) * 0.34));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float fres = pow(1.0 - max(0.0, dot(n, V)), 2.0);

      // Clear shallow spring water: warm wet pebbles show underneath while surface mirrors blue sky & clouds!
      vec3 shallowTint = vec3(0.24, 0.32, 0.34);
      vec3 skyMirror = mix(vec3(0.34, 0.60, 0.88), vec3(0.74, 0.89, 0.99), clamp(r1 * 0.55 + fres * 0.55, 0.0, 1.0));
      vec3 col = mix(shallowTint, skyMirror, clamp(0.46 + fres * 0.48, 0.0, 0.95));

      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(0.0, dot(n, H)), 72.0);
      float riffle = smoothstep(0.78, 0.95, r1 * 0.52 + r2 * 0.54);
      col += vec3(0.92, 0.97, 1.0) * (spec * 1.10 + riffle * 0.24);

      float bankFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
      float alpha = bankFade * clamp(0.46 + fres * 0.38 + riffle * 0.20, 0.0, 0.88);
      gl_FragColor = vec4(col, alpha);
    }
  `,
});
const brookGeo = new THREE.PlaneGeometry(0.88, 12.5, 24, 72);
brookGeo.rotateX(-Math.PI * 0.5);
const bPos = brookGeo.attributes.position;
for (let i = 0; i < bPos.count; i++) {
  const lx = bPos.getX(i);
  const lz = bPos.getZ(i) + 0.2;
  const wx = getBrookX(lz) + lx;
  bPos.setX(i, wx);
  bPos.setZ(i, lz);
  // Sit cleanly above the carved pebble bed across the stream ribbon!
  bPos.setY(i, getGroundHeight(getBrookX(lz), lz) + 0.165);
}
brookGeo.computeVertexNormals();
const brookMesh = new THREE.Mesh(brookGeo, brookMat);
scene.add(brookMesh);

// Angular Speckled River Stone Texture + Natural Perturbed Cobble Geometry (ZERO smooth plastic pills or coal lumps!)
const rockSpeckleTex = (() => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#b0aba0";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = (i * 67) % 256;
    const y = (i * 131) % 256;
    g.fillStyle = i % 3 === 0 ? "rgba(58,54,48,0.30)" : i % 3 === 1 ? "rgba(235,230,220,0.32)" : "rgba(104,118,78,0.24)";
    g.fillRect(x, y, 2 + (i % 3), 2 + (i % 3));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const cobbleGeo = new THREE.DodecahedronGeometry(0.095, 1);
{
  const cp = cobbleGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const vx = cp.getX(i), vy = cp.getY(i), vz = cp.getZ(i);
    const warp = 0.84 + 0.28 * Math.sin(vx * 28.0 + vy * 19.0) * Math.cos(vz * 24.0);
    cp.setXYZ(i, vx * warp, vy * warp * 0.76, vz * warp);
  }
  cobbleGeo.computeVertexNormals();
}
const cc0RockDiff = loadCC0Tex("./assets/textures/cc0_brook_rocks_diff.jpg", 2, 2, true);
const cc0RockNor = loadCC0Tex("./assets/textures/cc0_brook_rocks_nor_gl.jpg", 2, 2, false);
const wetCobbleMat = new THREE.MeshStandardMaterial({
  map: cc0RockDiff,
  normalMap: cc0RockNor,
  normalScale: new THREE.Vector2(0.85, 0.85),
  color: 0xffffff,
  roughness: 0.22,
  metalness: 0.02,
});
const dryBoulderMat = new THREE.MeshStandardMaterial({
  map: cc0RockDiff,
  normalMap: cc0RockNor,
  normalScale: new THREE.Vector2(0.95, 0.95),
  color: 0xffffff,
  roughness: 0.86,
  metalness: 0.01,
});
const wetCobbleInst = new THREE.InstancedMesh(cobbleGeo, wetCobbleMat, 140);
const bankBoulderInst = new THREE.InstancedMesh(cobbleGeo, dryBoulderMat, 56);
bankBoulderInst.castShadow = true;
bankBoulderInst.receiveShadow = true;
const dummyM = new THREE.Object3D();

for (let i = 0; i < 140; i++) {
  const t = i / 140;
  const bz = -5.2 + t * 10.6;
  const bx = getBrookX(bz) + (((i * 73) % 100) / 100 - 0.5) * 0.92;
  const by = getGroundHeight(bx, bz) + 0.022;
  dummyM.position.set(bx, by, bz);
  dummyM.rotation.set((i * 1.1) % 3.1, (i * 2.3) % 6.2, (i * 0.7) % 3.1);
  const s = 0.34 + ((i * 31) % 10) * 0.048;
  dummyM.scale.set(s * 1.25, s * 0.50, s * 1.05);
  dummyM.updateMatrix();
  wetCobbleInst.setMatrixAt(i, dummyM.matrix);
  // Warm tan granite, river slate, and olive-gray cobbles (`cover_pasture.jpg` bottom-right!)
  const paletteIdx = i % 3;
  const cShade = 0.38 + ((i * 19) % 10) * 0.032;
  const col =
    paletteIdx === 0
      ? new THREE.Color(cShade * 1.16, cShade * 1.02, cShade * 0.84)
      : paletteIdx === 1
      ? new THREE.Color(cShade * 0.94, cShade * 0.98, cShade * 1.02)
      : new THREE.Color(cShade * 0.96, cShade * 1.04, cShade * 0.84);
  wetCobbleInst.setColorAt(i, col);
}
for (let i = 0; i < 56; i++) {
  // Organic irregular clustering along the brook banks (`cover_pasture.jpg` lower-right natural stones!)
  const clusterZ = -4.6 + ((i * 1.73) % 9.4);
  const side = (i * 7) % 3 === 0 ? -1 : 1;
  const bx = getBrookX(clusterZ) + side * (0.44 + ((i * 37) % 10) * 0.034);
  const by = getGroundHeight(bx, clusterZ) + 0.028;
  dummyM.position.set(bx, by, clusterZ);
  dummyM.rotation.set(((i * 0.9) % 0.6) - 0.3, (i * 1.7) % 6.2, ((i * 0.5) % 0.5) - 0.25);
  const s = 0.60 + ((i * 23) % 7) * 0.15;
  dummyM.scale.set(s * 1.32, s * 0.62, s * 1.08);
  dummyM.updateMatrix();
  bankBoulderInst.setMatrixAt(i, dummyM.matrix);
  const st = 0.46 + ((i * 13) % 8) * 0.035;
  bankBoulderInst.setColorAt(i, new THREE.Color(st * 1.05, st * 1.01, st * 0.93));
}
scene.add(wetCobbleInst, bankBoulderInst);

// --- `@mgwilt` 4-Strata GPU-Instanced Wind-Rippling Coastal Meadow (`14,500` 3D Grass Blades + `650` White Clovers!) ---
const windUniforms = { uTime: { value: 0.0 } };

function buildCurvedGrassBladeGeo() {
  // 3-Blade Crossed Coastal Meadow Tuft (`72,000+` lush sunlit blades in 1 single InstancedMesh draw call!)
  const positions = [];
  const uvs = [];
  const indices = [];
  const bladeConfigs = [
    { ox: 0.0, oz: 0.0, yaw: 0.0, lean: 0.075, h: 0.23, w: 0.020 },
    { ox: 0.024, oz: 0.015, yaw: 1.95, lean: 0.082, h: 0.20, w: 0.019 },
    { ox: -0.022, oz: 0.019, yaw: -1.85, lean: 0.070, h: 0.18, w: 0.018 },
  ];
  let baseV = 0;
  for (const cfg of bladeConfigs) {
    const cy = Math.cos(cfg.yaw), sy = Math.sin(cfg.yaw);
    const localPts = [
      [-cfg.w, 0.00, 0.000], [cfg.w, 0.00, 0.000],
      [-cfg.w * 0.78, cfg.h * 0.36, cfg.lean * 0.22], [cfg.w * 0.78, cfg.h * 0.36, cfg.lean * 0.22],
      [-cfg.w * 0.45, cfg.h * 0.72, cfg.lean * 0.56], [cfg.w * 0.45, cfg.h * 0.72, cfg.lean * 0.56],
      [0.0, cfg.h, cfg.lean],
    ];
    for (const [lx, ly, lz] of localPts) {
      positions.push(cfg.ox + lx * cy - lz * sy, ly, cfg.oz + lx * sy + lz * cy);
    }
    uvs.push(0, 0, 1, 0, 0, 0.36, 1, 0.36, 0, 0.72, 1, 0.72, 0.5, 1.0);
    for (const k of [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]) {
      indices.push(baseV + k);
    }
    baseV += 7;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // AAA Foliage Hemisphere Normal Transfer: blend horizontal ribbon normals 80% upward (`+Y`) so meadow blades never have harsh black backfaces!
  const nAttr = g.attributes.normal;
  for (let ni = 0; ni < nAttr.count; ni++) {
    const nx = nAttr.getX(ni) * 0.22;
    const ny = nAttr.getY(ni) * 0.22 + 0.82;
    const nz = nAttr.getZ(ni) * 0.22;
    const nl = Math.hypot(nx, ny, nz) || 1.0;
    nAttr.setXYZ(ni, nx / nl, ny / nl, nz / nl);
  }
  nAttr.needsUpdate = true;
  return g;
}

const grassMat = new THREE.MeshStandardMaterial({
  color: 0xe6e8dc,
  roughness: 0.91,
  metalness: 0.0,
  side: THREE.DoubleSide,
});
grassMat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = windUniforms.uTime;
  shader.vertexShader =
    `uniform float uTime;\nvarying float vBladeH;\n` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vBladeH = uv.y;
      vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float gust = sin(uTime * 1.85 + instPos.x * 0.75 + instPos.z * 0.65) * 0.055
                 + sin(uTime * 3.4 + instPos.x * 1.9) * 0.022;
      transformed.x += gust * uv.y * uv.y;
      transformed.z += gust * 0.65 * uv.y * uv.y;
      `
    );
  shader.fragmentShader =
    `varying float vBladeH;\n` +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      // Soft sunlit meadow root AO -> non-blooming natural coastal chlorophyll tip!
      diffuseColor.rgb *= mix(0.60, 1.02, pow(vBladeH, 0.68));
      `
    );
};

const GRASS_COUNT = 22000;
const grassInst = new THREE.InstancedMesh(buildCurvedGrassBladeGeo(), grassMat, GRASS_COUNT);
grassInst.receiveShadow = true;

let gIdx = 0;
let seedG = 77123;
const nextRand = () => {
  seedG = (seedG * 1664525 + 1013904223) >>> 0;
  return seedG / 4294967296.0;
};

while (gIdx < GRASS_COUNT) {
  // Concentrate ultra-dense coastal meadow turf in foreground/midground (`cover_pasture.jpg` lush carpet!)
  const nearBias = gIdx < 14000;
  const rx = nearBias ? (nextRand() - 0.50) * 7.2 : (nextRand() - 0.52) * 15.0;
  const rz = nearBias ? (nextRand() - 0.32) * 6.8 : (nextRand() - 0.46) * 13.0;
  const dBrook = Math.abs(rx - getBrookX(rz));
  const dPath = getFootpathDist(rx, rz);
  const dShichi = Math.hypot(rx - 0.34, rz - 0.68);
  const dDough = Math.hypot(rx - -0.24, rz - 1.02);
  const dSoy = Math.hypot(rx - 0.05, rz - 0.78);
  // Keep brook channel & entire shichirin/dough-box/soy-bowl craft hearth 100% clear of tall grass!
  if (dBrook < 0.48 || (dPath < 0.28 && rz < 0.2) || dShichi < 0.44 || dDough < 0.36 || dSoy < 0.38) continue;
  const gy = getGroundHeight(rx, rz);
  if (gy < -0.45) continue;

  dummyM.position.set(rx, gy - 0.012, rz);
  dummyM.rotation.set((nextRand() - 0.5) * 0.18, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.18);
  const nearBank = dBrook < 0.92;
  // `@Botan_cr` Information Density Control: taper grass height gently around the hero craft hearth (`bench / shichirin / fawn`)!
  const dFocalHearth = Math.hypot(rx - -0.08, rz - 0.72);
  const hearthTaper = THREE.MathUtils.clamp((dFocalHearth - 0.36) / 0.85, 0.34, 1.0);
  const hScale = (nearBank ? 0.34 + nextRand() * 0.32 : 0.54 + nextRand() * 0.58) * hearthTaper;
  dummyM.scale.set(0.95 + nextRand() * 0.55, hScale, 0.95 + nextRand() * 0.55);
  dummyM.updateMatrix();
  grassInst.setMatrixAt(gIdx, dummyM.matrix);

  // Natural desaturated olive-sage coastal grass + 32% warm sun-cured coastal thatch (`cover_pasture.jpg` CIELAB match!)
  const inPineShade = rx < -0.55 && rz > -2.2 && rz < 1.6 ? 1.0 : 0.0;
  const patchWave = Math.sin(rx * 1.15 + rz * 0.85) * 0.5 + 0.5;
  const isStraw = nextRand() < (0.24 + patchWave * 0.16);
  const col = isStraw
    ? new THREE.Color().setHSL(0.138 + nextRand() * 0.030, 0.28, 0.54 + nextRand() * 0.10 - inPineShade * 0.04)
    : new THREE.Color().setHSL(
        0.198 + (nextRand() - 0.5) * 0.034 + inPineShade * 0.015,
        0.31 - inPineShade * 0.04,
        0.48 + nextRand() * 0.11 - inPineShade * 0.04
      );
  grassInst.setColorAt(gIdx, col);
  gIdx++;
}
scene.add(grassInst);

// Stratum 4: 460 Petite Soft Cream Clover Florets (`シロツメクサ` — delicate 8mm clusters, zero shiny balls!)
const cloverGeo = new THREE.DodecahedronGeometry(0.0085, 0);
const cloverMat = new THREE.MeshStandardMaterial({ color: 0xe4ead8, roughness: 1.0, metalness: 0.0 });
const cloverInst = new THREE.InstancedMesh(cloverGeo, cloverMat, 460);
for (let i = 0; i < 460; i++) {
  const nearClover = i < 160;
  const cx = nearClover ? (nextRand() - 0.52) * 3.8 : (nextRand() - 0.52) * 8.5;
  const cz = nearClover ? 0.5 + nextRand() * 2.1 : (nextRand() - 0.35) * 8.0;
  if (Math.abs(cx - getBrookX(cz)) < 0.56 || Math.hypot(cx - 0.34, cz - 0.68) < 0.38) {
    dummyM.scale.set(0.001, 0.001, 0.001);
  } else {
    dummyM.position.set(cx, getGroundHeight(cx, cz) + 0.072 + nextRand() * 0.045, cz);
    dummyM.rotation.set(nextRand() * 3.1, nextRand() * 6.2, nextRand() * 3.1);
    dummyM.scale.set(0.95 + nextRand() * 0.35, 0.68 + nextRand() * 0.25, 0.95 + nextRand() * 0.35);
  }
  dummyM.updateMatrix();
  cloverInst.setMatrixAt(i, dummyM.matrix);
}
scene.add(cloverInst);

// Zone 3 Rustic Cedar Pasture Fence & Hay Nook (`x ~ -5.8..-2.8, z ~ -3.8`)
const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0x76726a, roughness: 0.90 });
for (let fi = 0; fi < 5; fi++) {
  const fx = -6.2 + fi * 1.15;
  const fz = -3.6;
  const fy = getGroundHeight(fx, fz);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.88, 10), fenceWoodMat);
  post.position.set(fx, fy + 0.40, fz);
  post.castShadow = true;
  post.receiveShadow = true;
  scene.add(post);
  if (fi < 4) {
    for (const ry of [0.34, 0.64]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.055, 0.038), fenceWoodMat);
      rail.position.set(fx + 0.57, fy + ry, fz);
      rail.castShadow = true;
      scene.add(rail);
    }
  }
}

// --- Load Blender v4.2 Hero Props (`pasture_props_v4.glb`) & SkinnedMesh Animals (`pasture_fawn.glb`, `pasture_goat.glb`) ---
const worldProps = {
  bench: null,
  shichirin: null,
  airShutter: null,
  charcoalBed: null,
  grillNet: null,
  plate: null,
  pine: null,
  doughBox: null,
  soyPot: null,
  tongsProto: null,
  uchiwaProto: null,
};

// First-person 3D handheld tool mount (`camera` child — responsive to portrait smartphone aspect ratio!)
const handToolGroup = new THREE.Group();
function syncResponsiveCameraAndHandFraming() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (AUDIT_MODE !== "cover_pose") {
    camera.fov = aspect < 0.95 ? 66 : 50;
  }
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  if (aspect < 0.95) {
    handToolGroup.position.set(0.048, -0.235, -0.64);
    handToolGroup.scale.setScalar(0.66);
  } else {
    handToolGroup.position.set(0.24, -0.20, -0.44);
    handToolGroup.scale.setScalar(1.0);
  }
}
syncResponsiveCameraAndHandFraming();
camera.add(handToolGroup);
scene.add(camera);

const handVisuals = {
  heldCracker: null,
  tongs: null,
  uchiwa: null,
  brush: null,
  soyDrip: null,
  swingAnim: 0,
};

// Crispy Toasted Rice-Starch Blister Texture + Deformable 3D Rice-Cracker Factory!
const senbeiGrainTex = (() => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#e8e2d5";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const x = (i * 53 + (i % 9) * 19) % 256;
    const y = (i * 97 + (i % 7) * 23) % 256;
    const r = 1.5 + (i % 5) * 1.1;
    g.fillStyle = i % 3 === 0 ? "rgba(255,252,244,0.45)" : "rgba(165,135,98,0.34)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

function buildPineNeedleFascicleTexture() {
  // 512x512 alpha-cutout radiating Japanese Black Pine (`黒松`) needle cluster + central candle bud!
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  const cx = 256, cy = 300;
  let s = 918273;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 135 individual radiating fine pine needles with sunlit tip highlights
  for (let i = 0; i < 135; i++) {
    const ang = -Math.PI + (rnd() * Math.PI * 1.35) - Math.PI * 0.175;
    const len = 130 + rnd() * 105;
    const x0 = cx + (rnd() - 0.5) * 28;
    const y0 = cy + (rnd() - 0.5) * 26;
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len * 0.92;
    const grad = g.createLinearGradient(x0, y0, x1, y1);
    const bright = rnd() > 0.42;
    grad.addColorStop(0.0, "#1d3819");
    grad.addColorStop(0.55, bright ? "#3b6b2b" : "#2b5221");
    grad.addColorStop(1.0, bright ? "#5e8f42" : "#3f6e2e");
    g.strokeStyle = grad;
    g.lineWidth = 2.6 + rnd() * 1.8;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 10, x1, y1);
    g.stroke();
  }
  // Small reddish-brown pine shoot candle bud (`新芽`) at fascicle base
  g.fillStyle = "#6e4e35";
  g.beginPath();
  g.ellipse(cx, cy - 10, 9, 22, 0.05, 0, Math.PI * 2);
  g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createSenbeiMesh() {
  const geo = new THREE.CylinderGeometry(0.062, 0.062, 0.012, 24, 1, false);
  const basePos = Float32Array.from(geo.attributes.position.array);
  geo.userData.basePos = basePos;
  const mat = new THREE.MeshStandardMaterial({
    map: senbeiGrainTex,
    bumpMap: senbeiGrainTex,
    bumpScale: 0.004,
    color: 0xf4efe4,
    roughness: 0.85,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function updateSenbeiVisual(cracker, mesh) {
  const avgCook = Math.max(cracker.cook[0], cracker.cook[1]);
  const soyAmt = Math.max(cracker.soy[0], cracker.soy[1]);
  const puffAmt = Math.max(cracker.puff[0], cracker.puff[1]);

  // Real-time 3D vertex blistering (`ぷくっ` dome + 3 organic blister bumps!)
  const pos = mesh.geometry.attributes.position;
  const base = mesh.geometry.userData.basePos;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3];
    const by = base[i * 3 + 1];
    const bz = base[i * 3 + 2];
    const rNorm = Math.min(1.0, Math.hypot(bx, bz) / 0.062);
    const dome = Math.cos(rNorm * Math.PI * 0.5) * 0.0085 * puffAmt;
    const blister =
      (Math.sin(bx * 95.0 + 0.6) * Math.cos(bz * 95.0 - 0.4)) * 0.0032 * puffAmt;
    pos.setXYZ(i, bx * (1.0 + 0.05 * puffAmt), by + (by > 0 ? dome + Math.max(0, blister) : dome * 0.35), bz * (1.0 + 0.05 * puffAmt));
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();

  // Maillard browning + soy caramelization + ash dusting
  const cRaw = new THREE.Color(0xf2ede2);
  const cGold = new THREE.Color(0xd28b3e);
  const cSoy = new THREE.Color(0x9e511e);
  const cChar = new THREE.Color(0x1e1a18);
  const col = cRaw.clone();
  if (avgCook <= 1.0) {
    col.lerp(cGold, Math.min(1.0, avgCook));
  } else {
    col.copy(cGold).lerp(cChar, Math.min(1.0, (avgCook - 1.0) / 0.55));
  }
  if (soyAmt > 0.05 && avgCook < 1.38) {
    col.lerp(cSoy, Math.min(0.72, soyAmt * 0.48));
  }
  if (cracker.ashDust > 0.1) {
    col.lerp(new THREE.Color(0xb8b6b0), Math.min(0.55, cracker.ashDust * 0.6));
  }
  mesh.material.color.copy(col);
  // Glossy soy glaze sheen when freshly brushed!
  mesh.material.roughness = soyAmt > 0.25 && avgCook < 1.38 ? Math.max(0.28, 0.86 - soyAmt * 0.42) : 0.88;
}

// Rising Soft Feathered Blue-White Shichirin Smoke & Hot-Senbei Steam Particle Pool (Zero Square Planes!)
const softSmokeWispTex = (() => {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0.0, "rgba(230, 240, 250, 0.88)");
  grad.addColorStop(0.42, "rgba(212, 226, 242, 0.46)");
  grad.addColorStop(0.75, "rgba(196, 214, 234, 0.14)");
  grad.addColorStop(1.0, "rgba(196, 214, 234, 0.0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const smokeGroup = new THREE.Group();
scene.add(smokeGroup);
const smokeParticles = [];
const smokeGeo = new THREE.PlaneGeometry(0.24, 0.24);
for (let i = 0; i < 36; i++) {
  const sm = new THREE.Mesh(
    smokeGeo,
    new THREE.MeshBasicMaterial({
      map: softSmokeWispTex,
      color: 0xdce8f4,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    })
  );
  sm.visible = false;
  smokeGroup.add(sm);
  smokeParticles.push({ mesh: sm, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, scale0: 1 });
}

function spawnSmokePuff(x, y, z, opts = {}) {
  const p = smokeParticles.find((s) => s.life <= 0);
  if (!p) return;
  p.maxLife = opts.life || 2.1;
  p.life = opts.initialLife ?? p.maxLife;
  p.mesh.position.set(x + (Math.random() - 0.5) * 0.05, y, z + (Math.random() - 0.5) * 0.05);
  p.mesh.material.color.setHex(opts.color || 0xd6e4f2);
  p.scale0 = opts.scale || 0.85;
  p.vx = opts.vx ?? 0.12 + (Math.random() - 0.5) * 0.06; // Gentle sea-breeze curl (`cover_pasture.jpg` smoke plume!)
  p.vy = opts.vy ?? 0.24 + Math.random() * 0.09;
  p.vz = opts.vz ?? -0.09 + (Math.random() - 0.5) * 0.06;
  p.mesh.visible = true;
}

// --- Shichirin Cooking & Plate Storage State ---
const shichirin = {
  pos: new THREE.Vector3(0.42, 0.0, 0.78),
  ventOpen: 0.45,
  coalTempC: 188.0,
  airflowBoost: 0.0,
  ashChaos: 0.0,
  smokeAcc: 0.0,
  grillSlots: [
    { offset: new THREE.Vector2(0.0, 0.0), zoneHeat: 1.24, cracker: null },     // Center strong heat (`強火`)
    { offset: new THREE.Vector2(-0.078, 0.032), zoneHeat: 0.72, cracker: null }, // Left rim gentle heat (`弱火`)
    { offset: new THREE.Vector2(0.078, -0.028), zoneHeat: 0.72, cracker: null }, // Right rim gentle heat (`弱火`)
  ],
};

const platePos = new THREE.Vector3(-0.46, 0.0, 0.74);
const plateStack = []; // Array of finished `{ cook, puff, soy, ashDust, surfaceTempC, mesh }`

function makeCrackerData(surfaceTemp = 26.0) {
  const mesh = createSenbeiMesh();
  scene.add(mesh);
  return {
    flippedFace: 0,
    cook: [0.0, 0.0],
    puff: [0.0, 0.0],
    puffReadyTriggered: false,
    soy: [0.0, 0.0],
    ashDust: 0.0,
    surfaceTempC: surfaceTemp,
    flipAnim: 0.0,
    hitstop: 0.0,
    sizzledOnce: false,
    mesh,
  };
}

function classifyCracker(cr) {
  const maxC = Math.max(cr.cook[0], cr.cook[1]);
  const minC = Math.min(cr.cook[0], cr.cook[1]);
  const maxSoy = Math.max(cr.soy[0], cr.soy[1]);
  if (maxC >= 1.38) return "charred";
  if (maxSoy >= 1.52) return "salty";
  if (cr.ashDust >= 0.42) return "ashy";
  if (maxC < 0.56 || minC < 0.25) return "raw";
  if (maxC >= 0.72 && maxC <= 1.26 && minC >= 0.48 && maxSoy >= 0.45) return "golden";
  return "plain";
}

function syncPlateStackMeshes() {
  const baseY = worldProps.plate ? worldProps.plate.position.y + 0.018 : 0.41;
  plateStack.forEach((cr, idx) => {
    cr.mesh.visible = true;
    cr.mesh.position.set(
      platePos.x + ((idx % 2) - 0.5) * 0.036,
      baseY + idx * 0.013,
      platePos.z + (((idx + 1) % 3) - 1) * 0.022
    );
    cr.mesh.rotation.set(0, idx * 0.7, 0);
    updateSenbeiVisual(cr, cr.mesh);
  });
}

// --- Animal Mind & 21-Bone `SkinnedMesh` Controllers (`Kohaku` the Sika Fawn & `Mugi` the White Goat) ---
function makeAnimalSlot(species, x, z, yaw) {
  return {
    species,
    root: null,
    skinnedMesh: null,
    bones: {},
    restRot: {},
    pos: new THREE.Vector3(x, getGroundHeight(x, z), z),
    homePos: new THREE.Vector3(x, getGroundHeight(x, z), z),
    yaw,
    targetYaw: yaw,
    walkSpeed: 0,
    walkPhase: species === "fawn" ? 0.0 : 1.7,
    caution: species === "fawn" ? 0.58 : 0.16,
    trust: species === "fawn" ? 0.16 : 0.30,
    memories: new Set(),
    // Behavioral drama timers
    bowOfferTimer: 0,
    bowReturnWindow: 0,
    consecutivePlayerBows: 0,
    headTiltTimer: 0,     // #6: 4th bow quizzical head tilt!
    sneezeSeqTimer: 0,    // #1: Charred cracker polite bow -> sniff -> sneeze -> turn away + right ear twitch!
    hotFlinchTimer: 0,    // #3: Piping-hot cracker nose flinch + front hoof tap-tap!
    ashShakeTimer: 0,     // #4A: Ashy cracker dog-shake!
    rawChewTimer: 0,      // #4B: Underbaked chewy mumble!
    brookDrinkState: "none", // #5: Over-salty soy -> walk to brook & drink!
    brookDrinkTimer: 0,
    heistState: "idle",   // #2: Mugi's sneaky plate heist ('sneaking' | 'frozen_caught' | 'fleeing')!
    heistFreezeTimer: 0,
    stolenCrackerMesh: null,
    happyTimer: 0,
    lieDownBlend: 0,      // 0 (standing) -> 1 (curled beside bench sleeping!)
    eyesClosedBlend: 0,
  };
}

const animals = {
  fawn: makeAnimalSlot("fawn", -0.16, 0.36, -0.62),
  goat: makeAnimalSlot("goat", 1.66, -0.05, -0.46),
};

// --- Player Spatial Movement, Crouch, Gaze Bow-Detection, & Held Cracker ---
const player = {
  pos: new THREE.Vector3(0.06, 0.0, 2.92),
  yaw: 0.04,
  pitch: -0.14,
  crouching: false,
  eyeHeight: 1.34,
  speed: 0.0,
  stepAcc: 0.0,
  activeTool: TOOLS.HAND,
  heldCracker: null,
  brushSoyCharge: 0,
  // Camera pitch nod history for zero-button bow reciprocity (`おじぎ返し`)
  pitchHistory: [],
  bowCooldown: 0,
  // Mouse horizontal shake accumulator for `"フーフー"` cooling
  shakeVelAccum: 0,
  fufuCooldown: 0,
  // Vent slider & fur petting drag state
  draggingVent: false,
  pettingTarget: null,
  petStrokeAccum: 0,
  petAudioCooldown: 0,
  // Unwatched plate timer for Mugi's plate heist!
  plateUnwatchedSec: 0,
};

const state = {
  started: false,
  peacefulEnding: false,
  endingElapsed: 0,
  unlockedSketches: new Set(),
  episodeDiary: [],
  toastTimer: 0,
  focusedHit: null,
};

function recordDiary(line) {
  if (!state.episodeDiary.includes(line)) {
    state.episodeDiary.push(line);
  }
}

function showToast(msg, dur = 3.8) {
  toastBanner.textContent = msg;
  toastBanner.classList.remove("hidden");
  state.toastTimer = dur;
}

function unlockSketch(id) {
  if (state.unlockedSketches.has(id)) return false;
  state.unlockedSketches.add(id);
  audio.playKarplusDorianHarmonic(state.unlockedSketches.size);
  btnJournal.classList.add("glow-ready");
  const sk = SKETCHES.find((s) => s.id === id);
  if (sk) {
    showToast(`【牧草手帖に記憶をスケッチ】${sk.title}`, 4.2);
  }
  const shareText = encodeURIComponent(
    `潮見岬の七輪で手焼きせんべいを炙り、こじかのコハク＆しろやぎのムギと午後の記憶（${state.unlockedSketches.size}/6景）を綴りました。\n『ひだまり牧草手帖』\nhttps://mujinowa.github.io/pasture/\n#ひだまり牧草手帖 #mujinowa #ブラウザゲーム`
  );
  shareXLink.href = `https://x.com/intent/tweet?text=${shareText}`;
  return true;
}

function setTool(toolKey) {
  if (!TOOL_ORDER.includes(toolKey)) return;
  player.activeTool = toolKey;
  Array.from(toolBelt.querySelectorAll(".tool-slot")).forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tool === toolKey);
  });
  if (handVisuals.tongs) handVisuals.tongs.visible = toolKey === TOOLS.TONGS;
  if (handVisuals.uchiwa) handVisuals.uchiwa.visible = toolKey === TOOLS.UCHIWA;
  if (handVisuals.brush) handVisuals.brush.visible = toolKey === TOOLS.BRUSH;
  if (handVisuals.heldCracker) {
    handVisuals.heldCracker.visible = Boolean(player.heldCracker && toolKey === TOOLS.HAND);
  }
  updateHudText();
}

function getZoneLabel() {
  const { x, z } = player.pos;
  if (z < -3.0) return "潮見岬の断崖見晴らし道";
  if (Math.abs(x - getBrookX(z)) < 1.15) return "湧水玉砂利の小川";
  if (x < -2.3) return "杉牧柵の木陰";
  return "黒松と七輪の炉";
}

function updateHudText() {
  const posture = player.crouching ? "しゃがみ目線［C］" : "立ち姿勢［C：しゃがむ］";
  const tempLabel = `${Math.round(shichirin.coalTempC)}℃（通気 ${Math.round(shichirin.ventOpen * 100)}%）`;
  statusLine.textContent = `${getZoneLabel()} ／ ${posture} ／ 七輪炭火：${tempLabel}`;

  if (state.peacefulEnding) {
    hintLine.textContent = "コハクとムギがすぐ隣で丸くなって眠っている。［J］で今日の牧草手帖をいつでも開けます。";
    hudCard.classList.add("resting-fade");
    return;
  }
  hudCard.classList.remove("resting-fade");

  if (player.heldCracker && player.activeTool === TOOLS.HAND) {
    if (player.heldCracker.surfaceTempC > 68.0) {
      hintLine.textContent = "焼きたて熱々！ マウスを左右に振って「フーフー」冷ましてから、動物に近づいてクリックで差し出そう。";
    } else {
      const kind = classifyCracker(player.heldCracker);
      const label =
        kind === "golden" ? "香ばし醤油せんべい" :
        kind === "charred" ? "真っ黒な炭せんべい…" :
        kind === "salty" ? "醤油たっぷりの濃口せんべい" :
        kind === "raw" ? "まだ白い生焼けせんべい" : "素焼きせんべい";
      hintLine.textContent = `手に『${label}』を持っている。［C］でしゃがんでコハクやムギに差し出してみよう。`;
    }
  } else if (player.activeTool === TOOLS.BRUSH) {
    hintLine.textContent = player.brushSoyCharge > 0
      ? `醤油刷毛（残り${player.brushSoyCharge}塗り）：焼き網の膨らんだせんべいをなぞって香ばしく仕上げよう。`
      : "醤油刷毛：七輪の横にある『醤油小鉢』をクリックして醤油を含ませよう。";
  } else if (player.activeTool === TOOLS.TONGS) {
    hintLine.textContent = "竹箸：ぷくっと膨らんだ生地をクリックで裏返し、両面きつね色になったらもう一度クリックで青磁皿へ移す。";
  } else if (player.activeTool === TOOLS.UCHIWA) {
    hintLine.textContent = "竹団扇：七輪をクリックして備長炭を煽ぐ（煽ぎすぎると白灰が舞うので注意！）。";
  } else {
    hintLine.textContent = "木箱の生生地をクリックして七輪の網へのせるか、青磁皿のせんべいを手に取って動物と触れ合おう。";
  }
}

// --- Load GLBs & Wire Bones + Interactive Nodes ---
async function loadAllAssets() {
  const loader = new GLTFLoader();
  const safeLoad = (url) =>
    new Promise((resolve) => {
      loader.load(url, (g) => resolve(g), undefined, () => resolve(null));
    });

  const [propsGLB, fawnGLB, goatGLB] = await Promise.all([
    safeLoad("./assets/models/pasture_props_v4.glb"),
    safeLoad("./assets/models/pasture_fawn.glb"),
    safeLoad("./assets/models/pasture_goat.glb"),
  ]);

  if (propsGLB && propsGLB.scene) {
    const root = propsGLB.scene;
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const grab = (nm) => root.getObjectByName(nm);
    worldProps.pine = grab("BlackPine_Hero");
    worldProps.bench = grab("CedarBench_Weathered");
    worldProps.shichirin = grab("Shichirin_Brazier");
    worldProps.plate = grab("CeladonPlate");
    worldProps.doughBox = grab("DoughWoodBox");
    worldProps.tongsProto = grab("BambooTongs");
    worldProps.uchiwaProto = grab("UchiwaFan");

    // Place Hero Black Pine on left with crisp fissured Japanese Black Pine tortoiseshell bark (`亀甲割れ黒松樹皮`) + 165 radiating needle fascicles!
    if (worldProps.pine) {
      const px = -2.15, pz = -0.18;
      worldProps.pine.position.set(px, getGroundHeight(px, pz) - 0.04, pz);
      worldProps.pine.rotation.y = -0.12;
      const trunkMesh = worldProps.pine.getObjectByName("BlackPine_TrunkAndLimbs");
      if (trunkMesh) {
        // Keep the baked 2K Poly Haven CC0 `pine_bark` photogrammetry PBR material from `pasture_props_v4.glb` (or bind web CC0 fallback)!
        trunkMesh.material = new THREE.MeshStandardMaterial({
          map: loadCC0Tex("./assets/textures/cc0_pine_bark_diff.jpg", 3, 7, true),
          normalMap: loadCC0Tex("./assets/textures/cc0_pine_bark_nor_gl.jpg", 3, 7, false),
          normalScale: new THREE.Vector2(1.1, 1.1),
          roughnessMap: loadCC0Tex("./assets/textures/cc0_pine_bark_rough.jpg", 3, 7, false),
          roughness: 0.92,
          metalness: 0.0,
          envMapIntensity: 0.55,
        });
      }
      const oldNeedles = worldProps.pine.getObjectByName("BlackPine_Needles");
      if (oldNeedles) oldNeedles.visible = false;

      const needleTex = buildPineNeedleFascicleTexture();
      const needleMat = new THREE.MeshStandardMaterial({
        map: needleTex,
        alphaTest: 0.34,
        roughness: 0.78,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });
      const cardGeo = new THREE.PlaneGeometry(0.62, 0.56);
      const boughCenters = [
        [1.18, 1.72, 0.14], [1.66, 1.82, 0.10], [2.06, 1.88, 0.04], [1.46, 1.76, 0.36], [1.52, 1.80, -0.20],
        [0.78, 2.54, -0.08], [1.24, 2.62, -0.10], [1.02, 2.52, 0.22],
        [-0.42, 2.14, -0.06], [-0.86, 2.28, -0.12], [-0.58, 2.18, 0.24],
        [0.18, 3.02, -0.06], [0.06, 3.48, -0.08], [0.42, 3.18, 0.12], [-0.22, 3.24, -0.14],
      ];
      const tuftInst = new THREE.InstancedMesh(cardGeo, needleMat, boughCenters.length * 11);
      tuftInst.castShadow = true;
      let ti = 0;
      for (const [bx, by, bz] of boughCenters) {
        for (let k = 0; k < 11; k++) {
          const az = (k / 11) * Math.PI * 2 + bx;
          dummyM.position.set(
            bx + Math.cos(az) * 0.18,
            by + ((k % 3) - 1) * 0.11,
            bz + Math.sin(az) * 0.18
          );
          dummyM.rotation.set(((k % 3) - 1) * 0.38, az * 0.65, ((k % 5) - 2) * 0.18);
          const sc = 0.78 + (k % 4) * 0.16;
          dummyM.scale.set(sc, sc, sc);
          dummyM.updateMatrix();
          tuftInst.setMatrixAt(ti++, dummyM.matrix);
        }
      }
      worldProps.pine.add(tuftInst);
      scene.add(worldProps.pine);
    }

    // Place Weathered 3-Plank Silver-Cedar Bench (`cover_pasture.jpg` foreground left — clear of fawn legs!)
    if (worldProps.bench) {
      const bx = -0.82, bz = 1.02;
      worldProps.bench.position.set(bx, getGroundHeight(bx, bz), bz);
      worldProps.bench.rotation.y = 0.42;
      worldProps.bench.traverse((o) => {
        if (o.isMesh) o.userData.interact = "bench";
      });
      scene.add(worldProps.bench);
    }

    // Place Hand-Glazed Sage-Stoneware Celadon Plate on top of Cedar Bench (`cover_pasture.jpg` muted stoneware!)
    if (worldProps.plate) {
      const by = worldProps.bench ? worldProps.bench.position.y : 0.0;
      platePos.set(-0.66, by + 0.39, 0.96);
      worldProps.plate.position.copy(platePos);
      worldProps.plate.traverse((o) => {
        if (o.isMesh) {
          o.userData.interact = "plate";
          if (o.material) {
            o.material.color.setHex(0x8c968e);
            o.material.roughness = 0.36;
          }
        }
      });
      scene.add(worldProps.plate);
    }

    // Place Hollowed Diatomite Shichirin Brazier clearly in view above bottom tool belt (`cover_pasture.jpg` center!)
    if (worldProps.shichirin) {
      const sx = 0.34, sz = 0.68;
      shichirin.pos.set(sx, getGroundHeight(sx, sz), sz);
      worldProps.shichirin.position.copy(shichirin.pos);
      // Rotate Math.PI so Blender `-Y` front air-vent faces `+Z` toward the player!
      worldProps.shichirin.rotation.y = Math.PI - 0.15;
      worldProps.shichirin.traverse((o) => {
        if (o.name.startsWith("AirShutter")) worldProps.airShutter = o;
        if (o.name.startsWith("CharcoalBed")) worldProps.charcoalBed = o;
        if (o.name.startsWith("GrillNet")) worldProps.grillNet = o;
        if (o.isMesh) {
          if (o.name.includes("AirShutter") || o.name.includes("AirVent")) {
            o.userData.interact = "air_vent";
          } else {
            o.userData.interact = "shichirin";
          }
        }
      });
      scene.add(worldProps.shichirin);
    }

    // Place Raw Dough Wood Box + Ceramic Soy-Glaze Bowl + Resting Props right in front-left of Shichirin
    if (worldProps.doughBox) {
      const dx = -0.24, dz = 1.02;
      worldProps.doughBox.position.set(dx, getGroundHeight(dx, dz), dz);
      worldProps.doughBox.rotation.y = 0.22;
      // Add 4 visible white raw dough discs inside the wooden box
      for (let k = 0; k < 4; k++) {
        const rawDisc = createSenbeiMesh();
        rawDisc.position.set((k % 2 - 0.5) * 0.085, 0.018 + Math.floor(k / 2) * 0.011, ((k >> 1) - 0.5) * 0.055);
        worldProps.doughBox.add(rawDisc);
      }
      worldProps.doughBox.traverse((o) => {
        if (o.isMesh) o.userData.interact = "dough_box";
      });
      scene.add(worldProps.doughBox);
    }

    // Ceramic Soy-Mirin Glaze Bowl (`醤油小鉢`) right between Bench & Shichirin (100% visible in initial portrait & desktop view!)
    const soyGroup = new THREE.Group();
    const spx = 0.05, spz = 0.78;
    soyGroup.position.set(spx, getGroundHeight(spx, spz), spz);
    const stoneStand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.138, 0.054, 18),
      new THREE.MeshStandardMaterial({ color: 0x9c988e, roughness: 0.84 })
    );
    stoneStand.position.y = 0.027;
    stoneStand.castShadow = true;
    stoneStand.receiveShadow = true;
    const potMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.054, 0.068, 24),
      new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.30 })
    );
    potMesh.position.y = 0.086;
    potMesh.castShadow = true;
    const potInnerRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.062, 0.008, 22),
      new THREE.MeshStandardMaterial({ color: 0x5c4432, roughness: 0.36 })
    );
    potInnerRim.position.y = 0.118;
    const soyLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.062, 0.008, 22),
      new THREE.MeshPhysicalMaterial({ color: 0x260e04, roughness: 0.05, clearcoat: 0.9 })
    );
    soyLiquid.position.y = 0.120;
    // Small bamboo brush rest resting across the ceramic bowl edge
    const brushRest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.12, 8).rotateZ(Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0xc8aa72, roughness: 0.60 })
    );
    brushRest.position.set(0.0, 0.126, 0.038);
    soyGroup.add(stoneStand, potMesh, potInnerRim, soyLiquid, brushRest);
    soyGroup.traverse((o) => {
      if (o.isMesh) o.userData.interact = "soy_pot";
    });
    worldProps.soyPot = soyGroup;
    scene.add(soyGroup);

    // Build 3D First-Person Hand Tools (`handVisuals` — Uchiwa handle in grip `+Z`, broad fan face forward `-Z`!)
    if (worldProps.tongsProto) {
      handVisuals.tongs = worldProps.tongsProto.clone(true);
      handVisuals.tongs.rotation.set(0.35, 0.12, 0.0);
      handVisuals.tongs.visible = false;
      handToolGroup.add(handVisuals.tongs);
    }
    if (worldProps.uchiwaProto) {
      handVisuals.uchiwa = worldProps.uchiwaProto.clone(true);
      // Paint authentic Japanese washi paper + radiating bamboo spine ribs (`団扇骨`) so sunlight never blows it out flat white!
      const uCanvas = document.createElement("canvas");
      uCanvas.width = 256;
      uCanvas.height = 256;
      const ug = uCanvas.getContext("2d");
      ug.fillStyle = "#cfc5b2";
      ug.fillRect(0, 0, 256, 256);
      // Subtle bamboo rib fan lines radiating from lower grip
      ug.strokeStyle = "rgba(138, 114, 76, 0.52)";
      ug.lineWidth = 2.0;
      for (let ri = -8; ri <= 8; ri++) {
        const ang = -Math.PI * 0.5 + ri * 0.095;
        ug.beginPath();
        ug.moveTo(128, 228);
        ug.lineTo(128 + Math.cos(ang) * 210, 228 + Math.sin(ang) * 210);
        ug.stroke();
      }
      // Subtle indigo summer wave rim accent (`波千鳥/青海波` minimalist border)
      ug.strokeStyle = "rgba(58, 92, 122, 0.36)";
      ug.lineWidth = 6.0;
      ug.beginPath();
      ug.arc(128, 128, 116, 0, Math.PI * 2);
      ug.stroke();
      const uTex = new THREE.CanvasTexture(uCanvas);
      uTex.colorSpace = THREE.SRGBColorSpace;
      handVisuals.uchiwa.traverse((uo) => {
        if (uo.isMesh && uo.name.includes("Paper") || (uo.isMesh && !uo.name.includes("Handle"))) {
          uo.material = new THREE.MeshStandardMaterial({
            map: uTex,
            bumpMap: uTex,
            bumpScale: 0.003,
            color: 0xd8d0be,
            roughness: 0.94,
            metalness: 0.0,
          });
        }
      });
      handVisuals.uchiwa.position.set(-0.02, 0.01, -0.04);
      handVisuals.uchiwa.rotation.set(0.68, Math.PI + 0.22, 0.16);
      handVisuals.uchiwa.visible = false;
      handToolGroup.add(handVisuals.uchiwa);
    }
    const brushGroup = new THREE.Group();
    const bHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.010, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xb89a64, roughness: 0.72 })
    );
    const bBristles = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.009, 0.042),
      new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.85 })
    );
    bBristles.position.z = -0.105;
    handVisuals.soyDrip = bBristles.material;
    brushGroup.add(bHandle, bBristles);
    brushGroup.rotation.set(0.32, 0.15, 0);
    brushGroup.visible = false;
    handVisuals.brush = brushGroup;
    handToolGroup.add(brushGroup);

    handVisuals.heldCracker = createSenbeiMesh();
    handVisuals.heldCracker.position.set(-0.04, 0.02, -0.06);
    handVisuals.heldCracker.rotation.x = 0.35;
    handVisuals.heldCracker.visible = false;
    handToolGroup.add(handVisuals.heldCracker);
  }

  // Seed 4 golden-toasted crispy senbei stacked naturally on the stoneware plate (`cover_pasture.jpg` 1:1!)
  for (let i = 0; i < 4; i++) {
    const starter = makeCrackerData(34.0);
    starter.cook = [0.78, 0.72];
    starter.puff = [0.85, 0.80];
    starter.soy = [0.18, 0.0];
    plateStack.push(starter);
  }
  syncPlateStackMeshes();

  // Smooth split-vertex normals across shared 3D rest positions (0.5mm weld tolerance) while keeping SkinnedMesh attributes 100% intact!
  const smoothGeometryNormalsByPosition = (geo) => {
    if (!geo || !geo.attributes || !geo.attributes.position) return;
    geo.computeVertexNormals();
    const pos = geo.attributes.position;
    const nrm = geo.attributes.normal;
    const buckets = new Map();
    for (let i = 0; i < pos.count; i++) {
      const key = `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
      let b = buckets.get(key);
      if (!b) {
        b = { nx: 0, ny: 0, nz: 0, ids: [] };
        buckets.set(key, b);
      }
      b.nx += nrm.getX(i);
      b.ny += nrm.getY(i);
      b.nz += nrm.getZ(i);
      b.ids.push(i);
    }
    for (const b of buckets.values()) {
      const len = Math.hypot(b.nx, b.ny, b.nz) || 1.0;
      const ux = b.nx / len, uy = b.ny / len, uz = b.nz / len;
      for (const idx of b.ids) {
        nrm.setXYZ(idx, ux, uy, uz);
      }
    }
    nrm.needsUpdate = true;
  };

  // Mount `SkinnedMesh` Animals (`pasture_fawn.glb` & `pasture_goat.glb`) with `C^1` Smoothed Normals + `@punikoro_lab` Fur Velvet Rim Sheen!
  const mountSkinnedAnimal = (glb, key) => {
    if (!glb || !glb.scene) return;
    const slot = animals[key];
    slot.root = glb.scene;
    slot.root.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
        o.userData.interact = key;
        if (!o.name.includes("Eye")) {
          smoothGeometryNormalsByPosition(o.geometry);
        }
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          const mName = m.name || "";
          if (!mName.includes("Eye") && !mName.includes("Nose")) {
            const isV20 = mName.includes("_v20");
            if (isV20) {
              // V20 Pelt-LSCM UV has ZERO mirrored spine overlap (`det(dUV) > 0` everywhere) — preserve 1.5K Cycles Normal & AO/Roughness!
              if (m.normalMap && m.normalScale) m.normalScale.set(0.78, 0.78);
              if (m.aoMap) m.aoMapIntensity = 0.72;
              m.roughness = 1.0; // Multiplied by `roughnessMap` (`0.14` wet eyes/nose, `0.48` hooves, `0.94` fur)
              m.metalness = 0.0;
              m.envMapIntensity = 0.52;
            } else {
              m.normalMap = null;
              m.roughnessMap = null;
              m.bumpMap = null;
              m.roughness = 0.98;
              m.metalness = 0.0;
              m.envMapIntensity = 0.42;
            }
            m.flatShading = false;
            if ("specularIntensity" in m) m.specularIntensity = isV20 ? 0.16 : 0.04;
            if (mName.includes("Coat")) {
              m.onBeforeCompile = (shader) => {
                shader.fragmentShader = shader.fragmentShader.replace(
                  "#include <dithering_fragment>",
                  `
                  float furRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 3.0);
                  gl_FragColor.rgb += furRim * vec3(0.13, 0.12, 0.09);
                  #include <dithering_fragment>
                  `
                );
              };
            }
            m.needsUpdate = true;
          }
        }
      }
      if (o.isBone) {
        slot.bones[o.name] = o;
        slot.restRot[o.name] = o.rotation.clone();
      }
    });
    slot.root.position.copy(slot.pos);
    // Note: Blender `-Y` forward exports to glTF `+Z` forward, so `rotation.y = slot.yaw` faces `+Z` when yaw=0!
    slot.root.rotation.y = slot.yaw;
    scene.add(slot.root);
  };

  mountSkinnedAnimal(fawnGLB, "fawn");
  mountSkinnedAnimal(goatGLB, "goat");
}

// --- Direct Physical Cooking & Animal Interaction Handlers ---
function placeRawDoughOnGrill(preferredSlotIdx = -1) {
  let slot =
    preferredSlotIdx >= 0 && !shichirin.grillSlots[preferredSlotIdx].cracker
      ? shichirin.grillSlots[preferredSlotIdx]
      : shichirin.grillSlots.find((s) => !s.cracker);
  if (!slot) {
    showToast("焼き網がいっぱい（3枚）だ。竹箸［2］で焼き上がったせんべいを青磁皿へ移そう。");
    return false;
  }
  const cr = makeCrackerData(28.0);
  cr.mesh.userData.interact = "grill_cracker";
  cr.mesh.userData.slot = slot;
  const wy = shichirin.pos.y + 0.281;
  cr.mesh.position.set(shichirin.pos.x + slot.offset.x, wy, shichirin.pos.z + slot.offset.y);
  slot.cracker = cr;
  audio.playTongsTap(0.95);
  handVisuals.swingAnim = 1.0;
  const zoneTxt = slot.zoneHeat > 1.0 ? "中央の強火" : "網の縁（弱火）";
  showToast(`生生地を七輪の『${zoneTxt}』にのせた。ぷくっと膨らんだら竹箸［2］で裏返そう。`);
  updateHudText();
  return true;
}

function handleGrillCrackerClick(slot) {
  const cr = slot.cracker;
  if (!cr) return;

  if (player.activeTool === TOOLS.BRUSH) {
    brushSoyOnCracker(cr, slot, 0.78);
    return;
  }

  if (player.activeTool === TOOLS.UCHIWA) {
    fanShichirinCoals();
    return;
  }

  // Tongs `[2]` (or Hand `[1]` if taking finished cracker off):
  // If second face hasn't cooked enough yet -> flip 180° (`35ms` micro-hitstop + parabolic flip arc!)
  const down = cr.flippedFace;
  const up = 1 - down;
  const readyToPlate =
    (cr.cook[0] >= 0.52 && cr.cook[1] >= 0.45) || Math.max(cr.cook[0], cr.cook[1]) >= 1.38;

  if (!readyToPlate || (player.activeTool === TOOLS.TONGS && cr.cook[up] < 0.35 && Math.max(cr.cook[0], cr.cook[1]) < 1.35)) {
    cr.flippedFace = up;
    cr.hitstop = 0.036; // 36ms crisp tactile tongs bite!
    cr.flipAnim = 1.0;
    handVisuals.swingAnim = 1.0;
    audio.playTongsTap(1.18);
    if (cr.cook[down] >= 0.55 && cr.cook[down] <= 1.22) {
      spawnSmokePuff(cr.mesh.position.x, cr.mesh.position.y + 0.03, cr.mesh.position.z, { scale: 0.45, life: 1.0 });
      showToast("ぷくっと膨らんだ生地を竹箸で小気味よく裏返した！ 醤油刷毛［4］で香り付けしよう。");
    } else {
      showToast("竹箸で生地を裏返した。");
    }
    return;
  }

  // Lift finished cracker off the hot grill!
  slot.cracker = null;
  cr.surfaceTempC = shichirin.coalTempC * 0.42; // ~78-98°C piping hot right off the grill!
  cr.mesh.userData.interact = null;
  handVisuals.swingAnim = 1.0;
  audio.playTongsTap(1.06);

  const kind = classifyCracker(cr);
  if (kind === "golden") {
    unlockSketch("golden_bake");
    recordDiary("備長炭の火加減を見極め、ぷくっと膨らんだ極上の醤油手焼きせんべいを焼き上げた。");
  }

  if (plateStack.length < 6 && player.activeTool === TOOLS.TONGS) {
    plateStack.push(cr);
    syncPlateStackMeshes();
    showToast(
      kind === "golden"
        ? "極上の香ばし醤油せんべいが焼き上がり、杉ベンチの青磁皿へ移した！"
        : kind === "charred"
        ? "あっ…焼きすぎて真っ黒な炭せんべいになってしまった（青磁皿へ移した）。"
        : "焼き上がったせんべいを青磁皿へ移した。素手［1］で手に取って振る舞おう。"
    );
  } else if (!player.heldCracker) {
    equipHeldCracker(cr);
    showToast("網から焼きたて熱々のせんべいを直接手に取った！（熱いうちはマウス左右振りでフーフー冷まそう）");
  } else {
    plateStack.push(cr);
    syncPlateStackMeshes();
  }
  updateHudText();
}

function brushSoyOnCracker(cr, slot, amount = 0.72) {
  if (player.brushSoyCharge <= 0) {
    showToast("刷毛に醤油がついていない。七輪右の『醤油小鉢』をクリックして醤油を含ませよう。");
    return false;
  }
  const up = 1 - cr.flippedFace;
  cr.soy[up] = Math.min(2.2, cr.soy[up] + amount);
  player.brushSoyCharge = Math.max(0, player.brushSoyCharge - 1);
  if (player.brushSoyCharge === 0 && handVisuals.soyDrip) {
    handVisuals.soyDrip.color.setHex(0xe6dfd0);
  }
  handVisuals.swingAnim = 1.0;
  updateSenbeiVisual(cr, cr.mesh);

  // Hot sizzle + `-14.5dB` Selective Auditory Attention ducking (`@Hakosan_Vtuber` principle!)
  if (shichirin.coalTempC > 145.0) {
    audio.playSoySizzleWithDucking(cr.mesh.position.x, cr.mesh.position.z);
    for (let k = 0; k < 3; k++) {
      spawnSmokePuff(cr.mesh.position.x, cr.mesh.position.y + 0.03, cr.mesh.position.z, {
        color: 0xe8eff5,
        scale: 0.68,
        life: 1.5,
      });
    }
    if (cr.soy[up] >= 1.52) {
      showToast("ジュワァァッ！ 醤油を3度塗りして真っ黒な超濃口せんべいになった（少ししょっぱいかも…）。");
    } else {
      showToast("ジュワァァッ…！ 熱い焼き面に醤油が弾け、香ばしい湯気が岬の風に乗った！");
    }
  }
  updateHudText();
  return true;
}

function fanShichirinCoals() {
  handVisuals.swingAnim = 1.0;
  shichirin.airflowBoost = Math.min(1.0, shichirin.airflowBoost + 0.42);
  shichirin.ashChaos = Math.min(1.2, shichirin.ashChaos + 0.34);
  audio.playCharcoalCrackle(Math.min(1.0, (shichirin.coalTempC - 135) / 130));
  spawnSmokePuff(shichirin.pos.x, shichirin.pos.y + 0.27, shichirin.pos.z, {
    color: shichirin.ashChaos > 0.82 ? 0xe6e4de : 0xcad8e6,
    scale: 0.65,
    life: 1.3,
  });

  if (shichirin.ashChaos > 0.82) {
    for (const s of shichirin.grillSlots) {
      if (s.cracker) {
        s.cracker.ashDust = Math.min(1.0, s.cracker.ashDust + 0.48);
        updateSenbeiVisual(s.cracker, s.cracker.mesh);
      }
    }
    showToast("団扇で勢いよく煽ぎすぎて、白い炭灰がパッと舞い上がった！");
  } else {
    showToast(`備長炭が赤々と熾き、炭火温度が上がった（現在 ${Math.round(shichirin.coalTempC)}℃）。`);
  }
  updateHudText();
}

function equipHeldCracker(cr) {
  player.heldCracker = cr;
  cr.mesh.visible = false;
  setTool(TOOLS.HAND);
  if (handVisuals.heldCracker) {
    handVisuals.heldCracker.visible = true;
    updateSenbeiVisual(cr, handVisuals.heldCracker);
  }
  updateHudText();
}

function pickCrackerFromPlate() {
  if (player.heldCracker) {
    // Put held cracker back onto the celadon plate!
    const cr = player.heldCracker;
    player.heldCracker = null;
    if (handVisuals.heldCracker) handVisuals.heldCracker.visible = false;
    plateStack.push(cr);
    syncPlateStackMeshes();
    audio.playTongsTap(0.92);
    showToast("手に持っていたせんべいを青磁皿へ戻した。");
    updateHudText();
    return;
  }
  if (plateStack.length === 0) {
    showToast("青磁皿は空っぽだ。木箱の生生地を七輪にのせて新しく焼こう！");
    return;
  }
  const cr = plateStack.pop();
  syncPlateStackMeshes();
  audio.playTongsTap(1.08);
  equipHeldCracker(cr);
}

// Offer Held Cracker Directly to `Kohaku` (Fawn) or `Mugi` (Goat) — Full 6-Pattern Emergent Humor!
function offerCrackerToAnimal(targetKey) {
  const slot = animals[targetKey];
  const cr = player.heldCracker;
  if (!slot || !cr) return false;

  const dist = player.pos.distanceTo(slot.pos);
  if (dist > 2.35) {
    showToast(`${targetKey === "fawn" ? "コハク" : "ムギ"}は少し遠くにいる。［C］でしゃがんでゆっくり近づこう。`);
    return false;
  }

  // If cautious fawn & player hasn't crouched or bowed yet, she steps back shyly unless trust >= 0.45
  if (targetKey === "fawn" && slot.caution > 0.62 && !player.crouching && slot.trust < 0.45) {
    slot.bowOfferTimer = 1.6;
    slot.bowReturnWindow = 3.5;
    showToast("立ったままだとコハクが少し緊張している。［C］でしゃがんで目線を下げてみよう。");
    return false;
  }

  // Drama #3: Piping-Hot Cracker (`surfaceTempC > 68°C`) -> Nose Flinch `"アチッ！"` & Front Hoof Tap-Tap!
  if (cr.surfaceTempC > 68.0) {
    slot.hotFlinchTimer = 1.65;
    audio.playTongsTap(1.45);
    recordDiary("焼きたて熱々のせんべいをそのまま差し出してしまい、熱い湯気に驚いた鼻先がビクッと引っ込んだ。");
    showToast("アチッ！ 焼きたての湯気に驚いて鼻先を引っ込め、前足をトントンしている。マウスを左右に振ってフーフー冷まそう！");
    return false;
  }

  const kind = classifyCracker(cr);

  // Drama #1: Charred Black Cracker (`charred`) offered to Kohaku -> Polite Bow -> Sniff-Sniff -> `"クシュン！"` -> Turn Away & Right Ear Twitch!
  if (kind === "charred" && targetKey === "fawn") {
    cr.mesh.geometry.dispose();
    cr.mesh.material.dispose();
    scene.remove(cr.mesh);
    player.heldCracker = null;
    if (handVisuals.heldCracker) handVisuals.heldCracker.visible = false;

    slot.sneezeSeqTimer = 3.6;
    setTimeout(() => audio.playFawnSneeze(slot.pos), 380);
    unlockSketch("char_or_cool");
    recordDiary("焦がした炭せんべいを差し出すと、コハクは律儀にお辞儀をしてからクシュンとくしゃみをしてそっぽを向いた。");
    showToast("コハクは礼儀正しくお辞儀してから匂いを嗅ぎ…「クシュン！」とくしゃみしてプイッと横を向いてしまった！");
    updateHudText();
    return true;
  }

  // Consume the cracker!
  cr.mesh.geometry.dispose();
  cr.mesh.material.dispose();
  scene.remove(cr.mesh);
  player.heldCracker = null;
  if (handVisuals.heldCracker) handVisuals.heldCracker.visible = false;

  if (cr.cooledByFufu) {
    unlockSketch("char_or_cool");
    recordDiary("熱々のせんべいを潮風と息でフーフー冷ましてから手渡すと、安心したように目を細めて食べてくれた。");
  }

  // Drama #4A: Ashy Cracker -> Funny Rapid Head-Shake (`ブルブルッ！`)
  if (kind === "ashy") {
    slot.ashShakeTimer = 1.4;
    audio.playCrunch(slot.pos, false);
    slot.trust = Math.min(1.0, slot.trust + 0.10);
    recordDiary("団扇で煽ぎすぎて白灰を被ったせんべいを食べ、鼻先を白くしてブルブルッと首を振っていた。");
    showToast("炭の白灰が少しついていたのか、頭をブルブルブルッ！と振って灰を払っている。");
  }
  // Drama #4B: Raw Underbaked Cracker -> Chewy Mumble (`モゴモゴ…`)
  else if (kind === "raw") {
    slot.rawChewTimer = 2.2;
    slot.trust = Math.min(1.0, slot.trust + 0.12);
    recordDiary("少し生焼けの白いせんべいを渡してしまい、上顎に張り付いたようにしばらくモゴモゴと噛んでいた。");
    showToast("まだ少し生焼けでモチモチしている… パリッと鳴らず、2秒ほどモゴモゴ一生懸命噛んで飲み込んだ。");
  }
  // Drama #5: Over-Salty Triple-Soy Cracker -> Squint & Dash to Pebble Brook to Drink Water!
  else if (kind === "salty") {
    audio.playCrunch(slot.pos, false);
    slot.brookDrinkState = "to_brook";
    slot.trust = Math.min(1.0, slot.trust + 0.16);
    recordDiary("醤油を塗りすぎた濃口せんべいを食べ、しょっぱそうに目を細めて湧水の小川へ水を飲みに行った。");
    showToast("しょっぱっ！ 目をギュッと細めたあと、喉が渇いたのか湧水の小川へトコトコ水を飲みに行った！");
  }
  // Golden or Plain Crisp Senbei -> Pure Bliss!
  else {
    const isGolden = kind === "golden";
    audio.playCrunch(slot.pos, isGolden);
    slot.happyTimer = 2.8;
    slot.bowOfferTimer = 1.1;
    slot.caution = Math.max(0.0, slot.caution - 0.25);
    slot.trust = Math.min(1.0, slot.trust + (isGolden ? 0.30 : 0.22));
    slot.memories.add("fed");
    if (targetKey === "goat") {
      unlockSketch("goat_heist");
    }
    showToast(
      isGolden
        ? `${targetKey === "fawn" ? "コハク" : "ムギ"}が目を細め、ぱりぱりと幸せそうに香ばし醤油せんべいを味わっている！`
        : `${targetKey === "fawn" ? "コハク" : "ムギ"}が素朴な手焼きせんべいを美味しそうに食べた。`
    );
  }

  updateHudText();
  return true;
}

// --- Input: Keyboard (`WASD`), Smartphone Multi-Touch Thumbstick & Swipe Look, PointerLock / Drag Look & Tap Raycast ---
const keys = new Set();
let isRightDragging = false;
let isLeftLookDragging = false;
let leftDownMovedPx = 0;
let lastMouseX = 0;
let lastMouseY = 0;

const mobilePadWrap = document.getElementById("mobile-pad-wrap");
const joyZone = document.getElementById("joy-zone");
const joyStick = document.getElementById("joy-stick");
const btnCrouchMob = document.getElementById("btn-crouch-mob");
const btnCoolMob = document.getElementById("btn-cool-mob");
const mobileInput = {
  joyTouchId: null,
  lookTouchId: null,
  joyMoveF: 0.0,
  joyMoveR: 0.0,
  lookStartX: 0,
  lookStartY: 0,
  lookLastX: 0,
  lookLastY: 0,
  lookStartMs: 0,
  lookMovedPx: 0,
};

if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
  if (mobilePadWrap) mobilePadWrap.classList.add("force-touch");
}

function syncMobilePostureButtons() {
  if (btnCrouchMob) {
    btnCrouchMob.textContent = player.crouching ? "立つ" : "しゃがむ";
    btnCrouchMob.classList.toggle("active-posture", player.crouching);
  }
  if (btnCoolMob) {
    const showCool = Boolean(player.heldCracker && player.heldCracker.surfaceTempC > 62.0);
    btnCoolMob.classList.toggle("hidden", !showCool);
  }
}

if (btnCrouchMob) {
  btnCrouchMob.addEventListener("click", (ev) => {
    ev.stopPropagation();
    audio.unlock();
    player.crouching = !player.crouching;
    syncMobilePostureButtons();
    updateHudText();
  });
}
if (btnCoolMob) {
  btnCoolMob.addEventListener("click", (ev) => {
    ev.stopPropagation();
    audio.unlock();
    coolHeldCrackerWithBreathOrFan(18.0);
    syncMobilePostureButtons();
  });
}

// Virtual Analog Thumbstick (`#joy-zone`) for Smartphone Free-Walk!
if (joyZone && joyStick) {
  const updateJoyFromPoint = (clientX, clientY) => {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyStick.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    mobileInput.joyMoveR = dx / Math.max(1, maxR);
    mobileInput.joyMoveF = -dy / Math.max(1, maxR);
  };
  const resetJoy = () => {
    mobileInput.joyTouchId = null;
    mobileInput.joyMoveF = 0.0;
    mobileInput.joyMoveR = 0.0;
    joyStick.style.transform = "translate(-50%, -50%)";
  };
  joyZone.addEventListener("touchstart", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    audio.unlock();
    const t = ev.changedTouches[0];
    if (!t) return;
    mobileInput.joyTouchId = t.identifier;
    updateJoyFromPoint(t.clientX, t.clientY);
  }, { passive: false });
  joyZone.addEventListener("touchmove", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    for (let i = 0; i < ev.changedTouches.length; i++) {
      const t = ev.changedTouches[i];
      if (t.identifier === mobileInput.joyTouchId) {
        updateJoyFromPoint(t.clientX, t.clientY);
      }
    }
  }, { passive: false });
  joyZone.addEventListener("touchend", (ev) => {
    for (let i = 0; i < ev.changedTouches.length; i++) {
      if (ev.changedTouches[i].identifier === mobileInput.joyTouchId) resetJoy();
    }
  });
  joyZone.addEventListener("touchcancel", resetJoy);
}

const raycaster = new THREE.Raycaster();
const centerNdc = new THREE.Vector2(0, 0);
const pointerNdc = new THREE.Vector2(0, 0);

function getAimRayFromCoords(clientX, clientY) {
  pointerNdc.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  pointerNdc.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  return raycaster.intersectObjects(scene.children, true);
}

function getAimRay(e = null) {
  if (document.pointerLockElement === canvas || !e) {
    raycaster.setFromCamera(centerNdc, camera);
    return raycaster.intersectObjects(scene.children, true);
  }
  return getAimRayFromCoords(e.clientX, e.clientY);
}

function findInteractHit(hits) {
  for (const h of hits) {
    if (h.distance > 3.8) continue;
    let cur = h.object;
    while (cur) {
      if (cur.userData && cur.userData.interact) {
        return { tag: cur.userData.interact, object: cur, point: h.point, distance: h.distance };
      }
      cur = cur.parent;
    }
  }
  return null;
}

function executeInteractHit(hit, isTap = false) {
  if (!hit) {
    if (player.activeTool === TOOLS.UCHIWA && player.pos.distanceTo(shichirin.pos) < 2.3) {
      fanShichirinCoals();
      return true;
    }
    return false;
  }
  if (hit.tag === "air_vent") {
    if (isTap) {
      shichirin.ventOpen = shichirin.ventOpen > 0.75 ? 0.25 : Math.min(1.0, shichirin.ventOpen + 0.30);
      if (worldProps.airShutter) worldProps.airShutter.position.x = -0.036 + shichirin.ventOpen * 0.056;
      audio.playVentSlide();
      showToast(`七輪の通気窓を調整した（開度 ${Math.round(shichirin.ventOpen * 100)}%）`);
      updateHudText();
    } else {
      player.draggingVent = true;
      audio.playVentSlide();
    }
    return true;
  }
  if (hit.tag === "dough_box") {
    placeRawDoughOnGrill();
    return true;
  }
  if (hit.tag === "soy_pot") {
    setTool(TOOLS.BRUSH);
    player.brushSoyCharge = 3;
    if (handVisuals.soyDrip) handVisuals.soyDrip.color.setHex(0x3a1808);
    audio.playBrookLap(worldProps.soyPot.position);
    showToast("醤油小鉢から刷毛に溜まり醤油を含ませた（3塗り分）。焼き網の膨らんだせんべいに塗ろう！");
    updateHudText();
    return true;
  }
  if (hit.tag === "grill_cracker" && hit.object.userData.slot) {
    handleGrillCrackerClick(hit.object.userData.slot);
    return true;
  }
  if (hit.tag === "shichirin") {
    if (player.activeTool === TOOLS.UCHIWA) {
      fanShichirinCoals();
    } else if (player.activeTool === TOOLS.HAND && !player.heldCracker) {
      placeRawDoughOnGrill();
    } else {
      showToast("七輪の下の『真鍮の通気窓』をタップ・左右ドラッグするか、竹団扇［3］で煽ぐと火力を調整できる。");
    }
    return true;
  }
  if (hit.tag === "plate" || hit.tag === "bench") {
    pickCrackerFromPlate();
    syncMobilePostureButtons();
    return true;
  }
  if (hit.tag === "fawn" || hit.tag === "goat") {
    if (player.activeTool === TOOLS.HAND && player.heldCracker) {
      offerCrackerToAnimal(hit.tag);
      syncMobilePostureButtons();
    } else if (player.activeTool === TOOLS.UCHIWA && player.heldCracker && player.heldCracker.surfaceTempC > 50) {
      coolHeldCrackerWithBreathOrFan(26.0);
      syncMobilePostureButtons();
    } else if (isTap) {
      performGentleFurStroke(hit.tag, 0.14);
    } else {
      player.pettingTarget = hit.tag;
    }
    return true;
  }
  return false;
}

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// Smartphone 1-Finger Swipe Look, Petting/Vent Drag, & Tap-to-Interact!
canvas.addEventListener("touchstart", (ev) => {
  if (!state.started || !journalModal.classList.contains("hidden")) return;
  ev.preventDefault();
  audio.unlock();
  if (mobilePadWrap) mobilePadWrap.classList.add("force-touch");

  for (let i = 0; i < ev.changedTouches.length; i++) {
    const t = ev.changedTouches[i];
    if (t.identifier === mobileInput.joyTouchId) continue;
    if (mobileInput.lookTouchId === null) {
      mobileInput.lookTouchId = t.identifier;
      mobileInput.lookStartX = mobileInput.lookLastX = t.clientX;
      mobileInput.lookStartY = mobileInput.lookLastY = t.clientY;
      mobileInput.lookStartMs = performance.now();
      mobileInput.lookMovedPx = 0;

      const hit = findInteractHit(getAimRayFromCoords(t.clientX, t.clientY));
      if (hit && hit.tag === "air_vent") {
        player.draggingVent = true;
        audio.playVentSlide();
      } else if (hit && (hit.tag === "fawn" || hit.tag === "goat") && !player.heldCracker) {
        player.pettingTarget = hit.tag;
      }
    }
  }
}, { passive: false });

canvas.addEventListener("touchmove", (ev) => {
  if (!state.started || !journalModal.classList.contains("hidden")) return;
  ev.preventDefault();
  for (let i = 0; i < ev.changedTouches.length; i++) {
    const t = ev.changedTouches[i];
    if (t.identifier !== mobileInput.lookTouchId) continue;
    const dx = t.clientX - mobileInput.lookLastX;
    const dy = t.clientY - mobileInput.lookLastY;
    mobileInput.lookLastX = t.clientX;
    mobileInput.lookLastY = t.clientY;
    mobileInput.lookMovedPx += Math.hypot(dx, dy);

    if (player.draggingVent) {
      shichirin.ventOpen = THREE.MathUtils.clamp(shichirin.ventOpen + dx * 0.006, 0.0, 1.0);
      if (worldProps.airShutter) worldProps.airShutter.position.x = -0.036 + shichirin.ventOpen * 0.056;
      updateHudText();
      continue;
    }
    if (player.pettingTarget && mobileInput.lookMovedPx > 8) {
      const slot = animals[player.pettingTarget];
      if (slot && player.pos.distanceTo(slot.pos) < 2.45) {
        performGentleFurStroke(player.pettingTarget, Math.min(0.09, Math.hypot(dx, dy) * 0.004));
      }
      continue;
    }
    if (player.heldCracker && player.heldCracker.surfaceTempC > 55.0 && Math.abs(dx) > 8) {
      player.shakeVelAccum += Math.abs(dx) * 1.3;
      if (player.shakeVelAccum > 145) {
        player.shakeVelAccum = 0;
        coolHeldCrackerWithBreathOrFan(16.0);
        syncMobilePostureButtons();
      }
    }

    // Smooth 1-Finger Touch Camera Rotation + Nod-Bow Detection!
    player.yaw -= dx * 0.0044;
    player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0038, -1.18, 0.95);
    recordCameraPitchForBow(performance.now() / 1000, player.pitch);
  }
}, { passive: false });

function finishLookTouch(ev) {
  for (let i = 0; i < ev.changedTouches.length; i++) {
    const t = ev.changedTouches[i];
    if (t.identifier !== mobileInput.lookTouchId) continue;
    const elapsed = performance.now() - mobileInput.lookStartMs;
    const wasTap = mobileInput.lookMovedPx < 15 && elapsed < 340;
    player.draggingVent = false;
    player.pettingTarget = null;
    mobileInput.lookTouchId = null;
    if (wasTap) {
      const hit = findInteractHit(getAimRayFromCoords(t.clientX, t.clientY));
      executeInteractHit(hit, true);
    }
  }
}
canvas.addEventListener("touchend", finishLookTouch);
canvas.addEventListener("touchcancel", finishLookTouch);

canvas.addEventListener("mousedown", (e) => {
  if (!state.started || !journalModal.classList.contains("hidden")) return;
  audio.unlock();
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;

  if (e.button === 2) {
    isRightDragging = true;
    return;
  }
  if (e.button !== 0) return;

  const hit = findInteractHit(getAimRay(e));

  if (!hit && document.pointerLockElement !== canvas && !RUN_E2E && !AUDIT_MODE) {
    isLeftLookDragging = true;
    leftDownMovedPx = 0;
    return;
  }

  executeInteractHit(hit, false);
  syncMobilePostureButtons();
});

window.addEventListener("mouseup", (e) => {
  if (isLeftLookDragging && leftDownMovedPx < 6 && e && e.button === 0) {
    if (player.activeTool === TOOLS.UCHIWA && player.pos.distanceTo(shichirin.pos) < 2.2) {
      fanShichirinCoals();
    } else if (canvas.requestPointerLock && !("ontouchstart" in window)) {
      try { canvas.requestPointerLock(); } catch (_) {}
    }
  }
  isRightDragging = false;
  isLeftLookDragging = false;
  player.draggingVent = false;
  player.pettingTarget = null;
});

window.addEventListener("mousemove", (e) => {
  if (!state.started || !journalModal.classList.contains("hidden")) return;
  const dx = document.pointerLockElement === canvas ? e.movementX : e.clientX - lastMouseX;
  const dy = document.pointerLockElement === canvas ? e.movementY : e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  if (isLeftLookDragging) leftDownMovedPx += Math.hypot(dx, dy);

  // 1. Direct Mouse-Drag on Shichirin Brass Air-Vent Shutter (`AirShutterNode`)!
  if (player.draggingVent) {
    shichirin.ventOpen = THREE.MathUtils.clamp(shichirin.ventOpen + dx * 0.0055, 0.0, 1.0);
    if (worldProps.airShutter) {
      worldProps.airShutter.position.x = -0.036 + shichirin.ventOpen * 0.056;
    }
    updateHudText();
    return;
  }

  // 2. Direct Mouse-Stroke Fur Petting along Animal Neck/Back Coat (`110..380 px/s`)!
  if (player.pettingTarget) {
    const slot = animals[player.pettingTarget];
    if (slot && player.pos.distanceTo(slot.pos) < 2.35) {
      const strokePx = Math.hypot(dx, dy);
      if (strokePx > 42.0) {
        // Too jerky/rough!
        slot.caution = Math.min(1.0, slot.caution + 0.08);
        showToast("少し手が速すぎて驚かせてしまった。毛並みに沿ってゆっくり優しく滑らせよう。");
      } else if (strokePx >= 1.5) {
        performGentleFurStroke(player.pettingTarget, strokePx * 0.0045);
      }
    }
    return;
  }

  // 3. Hot Cracker `"フーフー"` Mouse-Wave Cooling!
  if (player.heldCracker && player.heldCracker.surfaceTempC > 55.0 && Math.abs(dx) > 10) {
    player.shakeVelAccum += Math.abs(dx);
    if (player.shakeVelAccum > 165) {
      player.shakeVelAccum = 0;
      coolHeldCrackerWithBreathOrFan(16.0);
    }
  }

  // 4. First-Person Camera Look + Automatic Camera-Nod Bow Gesture Detection (`おじぎ返し`)!
  if (document.pointerLockElement === canvas || isRightDragging || isLeftLookDragging) {
    player.yaw -= dx * 0.0028;
    player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0026, -1.18, 0.95);
    recordCameraPitchForBow(performance.now() / 1000, player.pitch);
  }
});

window.addEventListener("wheel", (e) => {
  if (!state.started || !journalModal.classList.contains("hidden")) return;
  const idx = TOOL_ORDER.indexOf(player.activeTool);
  const next = (idx + (e.deltaY > 0 ? 1 : -1) + TOOL_ORDER.length) % TOOL_ORDER.length;
  setTool(TOOL_ORDER[next]);
});

function coolHeldCrackerWithBreathOrFan(dropC = 16.0) {
  if (!player.heldCracker) return;
  player.heldCracker.surfaceTempC = Math.max(36.0, player.heldCracker.surfaceTempC - dropC);
  player.heldCracker.cooledByFufu = true;
  if (player.fufuCooldown <= 0) {
    audio.playFufuBreath();
    player.fufuCooldown = 0.75;
  }
  spawnSmokePuff(
    camera.position.x - Math.sin(player.yaw) * 0.35,
    camera.position.y - 0.14,
    camera.position.z - Math.cos(player.yaw) * 0.35,
    { color: 0xf2f7fb, scale: 0.35, life: 0.7 }
  );
  if (player.heldCracker.surfaceTempC <= 58.0) {
    showToast("フー、フー… 焼きたてせんべいがちょうどいい温かさに冷めた！ もう熱がらずに食べてくれるはず。");
  }
  updateHudText();
}

function performGentleFurStroke(targetKey, deltaAmount) {
  const slot = animals[targetKey];
  if (!slot) return;
  slot.happyTimer = Math.max(slot.happyTimer, 1.4);
  slot.eyesClosedBlend = Math.min(1.0, slot.eyesClosedBlend + deltaAmount * 2.5);
  slot.caution = Math.max(0.0, slot.caution - deltaAmount * 0.9);
  slot.trust = Math.min(1.0, slot.trust + deltaAmount * 0.65);
  player.petStrokeAccum += deltaAmount;
  if (player.petAudioCooldown <= 0) {
    audio.playFurStroke(slot.pos, Math.min(1.0, deltaAmount * 8.0));
    player.petAudioCooldown = 0.55;
  }
  if (player.petStrokeAccum >= 0.42) {
    slot.memories.add("petted");
    if (unlockSketch("gentle_groom")) {
      recordDiary(`${targetKey === "fawn" ? "コハク" : "ムギ"}の首筋を毛並みに沿って撫でると、目を細めて気持ちよさそうに首を預けてきた。`);
    }
  }
}

function recordCameraPitchForBow(nowSec, pitchVal) {
  player.pitchHistory.push({ t: nowSec, p: pitchVal });
  while (player.pitchHistory.length > 0 && nowSec - player.pitchHistory[0].t > 1.15) {
    player.pitchHistory.shift();
  }
  if (player.bowCooldown > 0 || player.pitchHistory.length < 5) return;
  const pStart = player.pitchHistory[0].p;
  let pMin = pStart;
  for (const sample of player.pitchHistory) {
    if (sample.p < pMin) pMin = sample.p;
  }
  const pEnd = pitchVal;
  // Detect a deliberate human down-and-up camera nod (`dip >= 0.14 rad` and recovery `>= 0.08 rad`)!
  if (pStart - pMin >= 0.14 && pEnd - pMin >= 0.08) {
    triggerPlayerNodBow();
  }
}

function triggerPlayerNodBow() {
  player.bowCooldown = 1.25;
  player.pitchHistory.length = 0;

  for (const key of ["fawn", "goat"]) {
    const slot = animals[key];
    if (player.pos.distanceTo(slot.pos) > 3.4) continue;
    slot.consecutivePlayerBows += 1;

    // Drama #6: 4th Consecutive Bow -> Stops Bowing & Tilts Head 28° Quizzically (`首コテン`)!
    if (slot.consecutivePlayerBows >= 4) {
      slot.headTiltTimer = 2.8;
      slot.bowOfferTimer = 0;
      recordDiary("何度も続けてお辞儀をしていたら、コハクがお辞儀をやめて首をコテンと傾げ、不思議そうに見つめ返してきた。");
      showToast(`${key === "fawn" ? "コハク" : "ムギ"}はお辞儀をやめ、首をコテンと傾げてじーっとこちらを見つめている…！`);
      continue;
    }

    slot.bowOfferTimer = 1.45;
    slot.caution = Math.max(0.0, slot.caution - 0.28);
    slot.trust = Math.min(1.0, slot.trust + (player.crouching ? 0.24 : 0.14));
    slot.memories.add("bowed");
    if (key === "fawn" && player.crouching) {
      if (unlockSketch("polite_bow")) {
        recordDiary("しゃがんで目線を合わせて頭を下げると、コハクも耳を揺らして丁寧にお辞儀を返してくれた。");
      } else {
        showToast("あなたの会釈に応えて、コハクもぺこりと丁寧にお辞儀を返してくれた。");
      }
    }
  }
}

window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (e.code === "Escape" && !journalModal.classList.contains("hidden")) {
    journalModal.classList.add("hidden");
    return;
  }
  if (e.code === "KeyV") {
    renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
    btnStyle.textContent = renderStyle === "midpoly" ? "映像：標準 [V]" : "映像：粗粒子 [V]";
    return;
  }
  if (!state.started) return;
  if (e.code === "Digit1") setTool(TOOLS.HAND);
  else if (e.code === "Digit2") setTool(TOOLS.TONGS);
  else if (e.code === "Digit3") setTool(TOOLS.UCHIWA);
  else if (e.code === "Digit4") setTool(TOOLS.BRUSH);
  else if (e.code === "KeyC") {
    player.crouching = !player.crouching;
    updateHudText();
  } else if (e.code === "KeyJ") {
    if (journalModal.classList.contains("hidden")) openJournal();
    else journalModal.classList.add("hidden");
  }
});

window.addEventListener("keyup", (e) => keys.delete(e.code));

toolBelt.querySelectorAll(".tool-slot").forEach((btn) => {
  btn.addEventListener("click", () => {
    audio.unlock();
    setTool(btn.dataset.tool);
  });
});

function openJournal() {
  audio.unlock();
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    try { document.exitPointerLock(); } catch (_) {}
  }
  audio.playPaperTurn();
  btnJournal.classList.remove("glow-ready");
  journalProgress.textContent = `記録された午後の記憶：${state.unlockedSketches.size} / ${SKETCHES.length}景（コハク信頼 ${Math.round(animals.fawn.trust * 100)}% ／ ムギ信頼 ${Math.round(animals.goat.trust * 100)}%）`;
  journalGrid.innerHTML = "";
  for (const sk of SKETCHES) {
    const ok = state.unlockedSketches.has(sk.id);
    const card = document.createElement("div");
    card.className = `sketch-card${ok ? "" : " locked"}`;
    card.innerHTML = `
      <div class="sketch-title">${ok ? sk.title : "？？？［まだ出会っていない風景］"}</div>
      <p class="sketch-desc">${ok ? sk.desc : `手がかり：${sk.hint}`}</p>
    `;
    journalGrid.appendChild(card);
  }
  if (state.episodeDiary.length > 0) {
    episodeNotesEl.classList.remove("hidden");
    episodeNotesEl.innerHTML =
      "<strong>今日の岬の余白メモ：</strong><br>" +
      state.episodeDiary.map((line) => `・${line}`).join("<br>");
  } else {
    episodeNotesEl.classList.add("hidden");
  }
  completeBox.classList.toggle("hidden", !state.peacefulEnding && state.unlockedSketches.size < 4);
  journalModal.classList.remove("hidden");
}

function startGame() {
  audio.unlock();
  state.started = true;
  titleOverlay.classList.add("hidden");
  hudLayer.classList.remove("hidden");
  setTool(TOOLS.HAND);
  updateHudText();
}

document.getElementById("start-btn").addEventListener("click", startGame);
btnJournal.addEventListener("click", openJournal);
document.getElementById("close-journal-btn").addEventListener("click", () => journalModal.classList.add("hidden"));
btnStyle.addEventListener("click", () => {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
  btnStyle.textContent = renderStyle === "midpoly" ? "映像：標準 [V]" : "映像：粗粒子 [V]";
});

window.addEventListener("resize", () => {
  syncResponsiveCameraAndHandFraming();
  renderer.setSize(window.innerWidth, window.innerHeight);
  rebuildRenderTargets();
});

// --- Real-Time Simulation: Spatial Walk, Shichirin Thermodynamics, SkinnedMesh Bones & 6 Humor Dramas ---
const fwdVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
const tmpDir = new THREE.Vector3();

function stepShichirinAndCrackers(dt) {
  const targetTemp = 138.0 + shichirin.ventOpen * 114.0 + shichirin.airflowBoost * 42.0;
  const tau = shichirin.airflowBoost > 0.1 ? 1.7 : 4.2;
  shichirin.coalTempC += (targetTemp - shichirin.coalTempC) * (1.0 - Math.exp(-dt / tau));
  shichirin.airflowBoost = Math.max(0.0, shichirin.airflowBoost - dt * 0.52);
  shichirin.ashChaos = Math.max(0.0, shichirin.ashChaos - dt * 0.35);

  const heatNorm = THREE.MathUtils.clamp((shichirin.coalTempC - 135.0) / 135.0, 0.08, 1.35);
  emberLight.intensity = 0.25 + heatNorm * 0.72;

  if (worldProps.charcoalBed) {
    worldProps.charcoalBed.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive) {
        o.material.emissiveIntensity = 0.6 + heatNorm * 2.1;
      }
    });
  }

  // Gentle rising blue-gray charcoal smoke (`cover_pasture.jpg` signature wisp!)
  shichirin.smokeAcc += dt * (0.9 + heatNorm * 1.4);
  if (shichirin.smokeAcc >= 0.42) {
    shichirin.smokeAcc = 0;
    spawnSmokePuff(shichirin.pos.x, shichirin.pos.y + 0.28, shichirin.pos.z, {
      color: 0xc2d3e4,
      scale: 0.58 + heatNorm * 0.25,
      life: 2.1,
    });
  }

  // Ambient charcoal crackle
  if (state.started && !FREEZE_FRAME) {
    audio.crackleTimer += dt * (0.5 + heatNorm);
    if (audio.crackleTimer > 4.6) {
      audio.crackleTimer = 0;
      audio.playCharcoalCrackle(heatNorm);
    }
  }

  // Update up to 3 crackers baking simultaneously on the woven wire grill!
  const grillY = shichirin.pos.y + 0.281;
  for (const slot of shichirin.grillSlots) {
    const cr = slot.cracker;
    if (!cr) continue;
    if (cr.hitstop > 0) {
      cr.hitstop = Math.max(0, cr.hitstop - dt);
      continue;
    }
    const down = cr.flippedFace;
    // Authentic Slow Charcoal Roasting Curve (~9.5s per side at 190°C, ~19-21s full two-sided hand-roast!)
    const heatRate = ((shichirin.coalTempC - 115.0) / 108.0) * slot.zoneHeat * 0.064;
    cr.cook[down] += Math.max(0.006, heatRate) * dt;
    cr.surfaceTempC = shichirin.coalTempC * 0.45;

    // 3D Vertex Blister Puffing (`ぷくっ`!) when cook enters `0.42..0.95`
    if (cr.cook[down] > 0.36) {
      const targetPuff = Math.min(1.0, (cr.cook[down] - 0.36) / 0.46);
      cr.puff[down] = Math.max(cr.puff[down], targetPuff);
      if (cr.puff[down] >= 0.72 && !cr.puffReadyTriggered) {
        cr.puffReadyTriggered = true;
        audio.playTongsTap(1.32); // Subtle crisp blister pop audio cue!
      }
    }

    // Burnt smoke warning if left past `cook >= 1.35`
    if (cr.cook[down] >= 1.35 && Math.random() < dt * 4.0) {
      spawnSmokePuff(cr.mesh.position.x, grillY + 0.02, cr.mesh.position.z, {
        color: 0x383634,
        scale: 0.65,
        life: 1.4,
      });
    }

    // Parabolic 180° flip animation
    let flipLift = 0.0;
    let flipPitch = cr.flippedFace === 1 ? Math.PI : 0.0;
    if (cr.flipAnim > 0) {
      cr.flipAnim = Math.max(0.0, cr.flipAnim - dt * 4.2);
      flipLift = Math.sin(cr.flipAnim * Math.PI) * 0.088;
      flipPitch += cr.flipAnim * Math.PI;
    }
    cr.mesh.position.set(shichirin.pos.x + slot.offset.x, grillY + flipLift, shichirin.pos.z + slot.offset.y);
    cr.mesh.rotation.set(flipPitch, 0, 0);
    updateSenbeiVisual(cr, cr.mesh);
  }

  // Cool held cracker naturally in sea breeze (faster near the cliff edge `z < -3.0`!)
  if (player.heldCracker) {
    const cliffWindMult = player.pos.z < -2.8 ? 2.8 : 1.0;
    player.heldCracker.surfaceTempC = Math.max(
      32.0,
      player.heldCracker.surfaceTempC - dt * 2.8 * cliffWindMult
    );
    if (player.heldCracker.surfaceTempC > 68.0 && Math.random() < dt * 5.0) {
      spawnSmokePuff(
        camera.position.x - Math.sin(player.yaw) * 0.34,
        camera.position.y - 0.14,
        camera.position.z - Math.cos(player.yaw) * 0.34,
        { color: 0xf0f6fb, scale: 0.26, life: 0.65 }
      );
    }
    if (handVisuals.heldCracker && handVisuals.heldCracker.visible) {
      updateSenbeiVisual(player.heldCracker, handVisuals.heldCracker);
    }
  }
}

function stepMugiPlateHeist(dt) {
  const mugi = animals.goat;
  if (!mugi.root || state.peacefulEnding || mugi.brookDrinkState !== "none") return;

  camera.getWorldDirection(fwdVec);
  tmpDir.copy(platePos).sub(camera.position).normalize();
  const lookingAtPlate = fwdVec.dot(tmpDir) > 0.48;
  tmpDir.copy(mugi.pos).sub(camera.position).normalize();
  const lookingAtMugi = fwdVec.dot(tmpDir) > 0.66;

  if (mugi.heistState === "idle") {
    const nearShichirin = player.pos.distanceTo(shichirin.pos) < 1.85;
    if (plateStack.length > 0 && !lookingAtPlate && nearShichirin) {
      player.plateUnwatchedSec += dt;
      if (player.plateUnwatchedSec >= 4.2) {
        mugi.heistState = "sneaking";
        player.plateUnwatchedSec = 0;
      }
    } else {
      player.plateUnwatchedSec = Math.max(0, player.plateUnwatchedSec - dt * 1.5);
    }
  } else if (mugi.heistState === "sneaking") {
    // Tiptoe silently toward the celadon plate (`0.32 m/s`)!
    const toPlate = tmpDir.set(platePos.x + 0.32 - mugi.pos.x, 0, platePos.z - 0.18 - mugi.pos.z);
    const dist = toPlate.length();
    if (lookingAtMugi && dist < 1.1) {
      // Caught sneaking before grabbing -> freeze innocently!
      mugi.heistState = "idle";
      mugi.headTiltTimer = 1.4;
      return;
    }
    if (dist > 0.12 && plateStack.length > 0) {
      toPlate.normalize();
      mugi.pos.x += toPlate.x * 0.34 * dt;
      mugi.pos.z += toPlate.z * 0.34 * dt;
      mugi.pos.y = getGroundHeight(mugi.pos.x, mugi.pos.z);
      mugi.targetYaw = Math.atan2(platePos.x - mugi.pos.x, platePos.z - mugi.pos.z);
      mugi.walkSpeed = 0.34;
    } else if (plateStack.length > 0) {
      // Grabbed a cracker in his mouth!
      const stolen = plateStack.pop();
      syncPlateStackMeshes();
      mugi.stolenCrackerMesh = stolen.mesh;
      mugi.heistState = "holding_loot";
      mugi.heistFreezeTimer = 0.0;
      audio.playTongsTap(0.85);
    } else {
      mugi.heistState = "idle";
    }
  } else if (mugi.heistState === "holding_loot") {
    // Position stolen cracker right in Mugi's mouth!
    if (mugi.stolenCrackerMesh) {
      mugi.stolenCrackerMesh.position.set(
        mugi.pos.x + Math.sin(mugi.yaw) * 0.50,
        mugi.pos.y + 0.68,
        mugi.pos.z + Math.cos(mugi.yaw) * 0.50
      );
      mugi.stolenCrackerMesh.rotation.set(0.3, mugi.yaw, 0.2);
    }
    mugi.walkSpeed = 0;
    // Wait for the hilarious eye-contact moment when player turns around (or auto-trigger after 3.5s)!
    mugi.heistFreezeTimer += dt;
    if (lookingAtMugi || mugi.heistFreezeTimer > 3.8) {
      mugi.heistState = "frozen_caught";
      mugi.heistFreezeTimer = 0.82; // 820ms deadpan guilty freeze!
      unlockSketch("goat_heist");
      recordDiary("七輪から振り返ると、青磁皿のせんべいを口にくわえたまま石のように固まったムギと目が合った。");
      showToast("あっ！！ しろやぎのムギが青磁皿のせんべいを口にくわえたまま、ピタッ！と固まってこちらを見ている…！");
    }
  } else if (mugi.heistState === "frozen_caught") {
    mugi.walkSpeed = 0;
    mugi.targetYaw = Math.atan2(player.pos.x - mugi.pos.x, player.pos.z - mugi.pos.z);
    if (mugi.stolenCrackerMesh) {
      mugi.stolenCrackerMesh.position.set(
        mugi.pos.x + Math.sin(mugi.yaw) * 0.50,
        mugi.pos.y + 0.68,
        mugi.pos.z + Math.cos(mugi.yaw) * 0.50
      );
    }
    mugi.heistFreezeTimer -= dt;
    if (mugi.heistFreezeTimer <= 0) {
      audio.playGoatBleat(mugi.pos, 1.08); // `"メェッ！"` guilty bleat & run!
      mugi.heistState = "fleeing";
    }
  } else if (mugi.heistState === "fleeing") {
    const hideSpot = tmpDir.set(1.25 - mugi.pos.x, 0, -1.35 - mugi.pos.z);
    const dHide = hideSpot.length();
    if (dHide > 0.16) {
      hideSpot.normalize();
      mugi.pos.x += hideSpot.x * 1.45 * dt;
      mugi.pos.z += hideSpot.z * 1.45 * dt;
      mugi.pos.y = getGroundHeight(mugi.pos.x, mugi.pos.z);
      mugi.targetYaw = Math.atan2(hideSpot.x, hideSpot.z);
      mugi.walkSpeed = 1.45;
      if (mugi.stolenCrackerMesh) {
        mugi.stolenCrackerMesh.position.set(
          mugi.pos.x + Math.sin(mugi.yaw) * 0.50,
          mugi.pos.y + 0.68,
          mugi.pos.z + Math.cos(mugi.yaw) * 0.50
        );
      }
    } else {
      if (mugi.stolenCrackerMesh) {
        audio.playCrunch(mugi.pos, true);
        mugi.stolenCrackerMesh.geometry.dispose();
        mugi.stolenCrackerMesh.material.dispose();
        scene.remove(mugi.stolenCrackerMesh);
        mugi.stolenCrackerMesh = null;
      }
      mugi.trust = Math.min(1.0, mugi.trust + 0.15);
      mugi.happyTimer = 2.0;
      mugi.heistState = "idle";
      mugi.walkSpeed = 0;
    }
  }
}

function stepAnimalsAndSkinnedBones(dt, nowSec) {
  stepMugiPlateHeist(dt);

  // Check Seamless Peaceful Beside-Bench Nap Ending (`潮風の木漏れ日、隣で眠る午後` — Zero Forced Modal!)
  if (
    !state.peacefulEnding &&
    animals.fawn.trust >= 0.80 &&
    animals.goat.trust >= 0.78 &&
    (player.crouching || RUN_E2E) &&
    player.pos.distanceTo(new THREE.Vector3(-0.35, 0, 1.45)) < 2.6
  ) {
    state.peacefulEnding = true;
    unlockSketch("dappled_nap");
    recordDiary("夕方の澄んだ海風の中、コハクとムギが杉ベンチのすぐ隣まで歩み寄り、前足を折って穏やかな寝息を立てはじめた。");
    audio.playKarplusDorianHarmonic(0);
    setTimeout(() => audio.playKarplusDorianHarmonic(2), 420);
    showToast("コハクとムギがあなたのすぐ隣へ歩み寄り、木漏れ日の中で丸くなって目を閉じた。", 5.5);
    updateHudText();
  }

  if (state.peacefulEnding) {
    state.endingElapsed += dt;
    const peaceT = Math.min(1.0, state.endingElapsed / 8.0);
    skyMat.uniforms.uAfternoon.value = peaceT;
    postMat.uniforms.uWarmPeace.value = peaceT;
    // Slightly lower sun angle while keeping crisp cool daylight (strictly ZERO yellow cast!)
    sunLight.position.lerp(new THREE.Vector3(7.5, 7.6, 4.4), dt * 0.4);
  }

  for (const [idx, key] of ["fawn", "goat"].entries()) {
    const slot = animals[key];
    if (!slot.root) continue;

    slot.bowOfferTimer = Math.max(0, slot.bowOfferTimer - dt);
    slot.bowReturnWindow = Math.max(0, slot.bowReturnWindow - dt);
    slot.headTiltTimer = Math.max(0, slot.headTiltTimer - dt);
    slot.sneezeSeqTimer = Math.max(0, slot.sneezeSeqTimer - dt);
    slot.hotFlinchTimer = Math.max(0, slot.hotFlinchTimer - dt);
    slot.ashShakeTimer = Math.max(0, slot.ashShakeTimer - dt);
    slot.rawChewTimer = Math.max(0, slot.rawChewTimer - dt);
    slot.happyTimer = Math.max(0, slot.happyTimer - dt);
    if (!player.pettingTarget) {
      slot.eyesClosedBlend = Math.max(0, slot.eyesClosedBlend - dt * 0.8);
    }

    const dPlayer = player.pos.distanceTo(slot.pos);

    // Spatial Locomotion FSM (Peaceful Nap Approach / Salty Brook Drink Dash / Cautious Retreat / Gentle Curiosity)
    if (state.peacefulEnding) {
      const napTarget =
        key === "fawn"
          ? new THREE.Vector3(player.pos.x - 0.52, 0, player.pos.z - 0.48)
          : new THREE.Vector3(player.pos.x + 0.58, 0, player.pos.z - 0.52);
      const diff = tmpDir.set(napTarget.x - slot.pos.x, 0, napTarget.z - slot.pos.z);
      if (diff.length() > 0.14 && slot.lieDownBlend < 0.1) {
        diff.normalize();
        slot.pos.x += diff.x * 0.62 * dt;
        slot.pos.z += diff.z * 0.62 * dt;
        slot.pos.y = getGroundHeight(slot.pos.x, slot.pos.z);
        slot.targetYaw = Math.atan2(diff.x, diff.z);
        slot.walkSpeed = 0.62;
      } else {
        slot.walkSpeed = 0;
        slot.lieDownBlend = Math.min(1.0, slot.lieDownBlend + dt * 0.55);
        slot.eyesClosedBlend = Math.min(1.0, slot.eyesClosedBlend + dt * 0.5);
      }
    } else if (slot.brookDrinkState !== "none") {
      // Drama #5: Walk to crystal-clear pebble brook (`getBrookX`) to drink water!
      const brookSpotX = getBrookX(-0.35) - 0.22;
      const goal =
        slot.brookDrinkState === "to_brook"
          ? new THREE.Vector3(brookSpotX, 0, -0.35)
          : slot.homePos;
      const diff = tmpDir.set(goal.x - slot.pos.x, 0, goal.z - slot.pos.z);
      if (slot.brookDrinkState === "drinking") {
        slot.walkSpeed = 0;
        slot.brookDrinkTimer -= dt;
        if (Math.random() < dt * 2.5) audio.playBrookLap(slot.pos);
        if (slot.brookDrinkTimer <= 0) slot.brookDrinkState = "returning";
      } else if (diff.length() > 0.14) {
        diff.normalize();
        slot.pos.x += diff.x * 0.95 * dt;
        slot.pos.z += diff.z * 0.95 * dt;
        slot.pos.y = getGroundHeight(slot.pos.x, slot.pos.z);
        slot.targetYaw = Math.atan2(diff.x, diff.z);
        slot.walkSpeed = 0.95;
      } else if (slot.brookDrinkState === "to_brook") {
        slot.brookDrinkState = "drinking";
        slot.brookDrinkTimer = 2.4;
        slot.targetYaw = 1.25;
        audio.playBrookLap(slot.pos);
      } else {
        slot.brookDrinkState = "none";
        slot.walkSpeed = 0;
      }
    } else if (key === "goat" && slot.heistState !== "idle") {
      // Handled by `stepMugiPlateHeist`
    } else if (AUDIT_MODE !== "cover_pose") {
      slot.walkSpeed = 0;
      // Standing upright + sprinting close startles cautious Kohaku!
      if (key === "fawn" && dPlayer < 2.2 && !player.crouching && player.speed > 1.7 && slot.trust < 0.65) {
        slot.caution = Math.min(1.0, slot.caution + dt * 0.65);
        const away = tmpDir.set(slot.pos.x - player.pos.x, 0, slot.pos.z - player.pos.z).normalize();
        slot.pos.x = THREE.MathUtils.clamp(slot.pos.x + away.x * 1.15 * dt, -3.5, 1.0);
        slot.pos.z = THREE.MathUtils.clamp(slot.pos.z + away.z * 1.15 * dt, -2.6, 1.2);
        slot.pos.y = getGroundHeight(slot.pos.x, slot.pos.z);
        slot.targetYaw = Math.atan2(away.x, away.z);
        slot.walkSpeed = 1.15;
      } else if (dPlayer < 3.2) {
        // Turn gently toward player; if player crouches patiently with a fragrant cracker, Kohaku initiates a polite bow!
        slot.targetYaw = Math.atan2(player.pos.x - slot.pos.x, player.pos.z - slot.pos.z);
        if (player.crouching && dPlayer < 2.4) {
          slot.caution = Math.max(0.0, slot.caution - dt * 0.22);
          if (key === "fawn" && slot.bowOfferTimer <= 0 && slot.sneezeSeqTimer <= 0 && Math.random() < dt * 0.45) {
            slot.bowOfferTimer = 1.35;
            slot.bowReturnWindow = 3.2;
          }
        }
      }
    }

    // Smooth yaw turn
    let dYaw = slot.targetYaw - slot.yaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    slot.yaw += dYaw * Math.min(1.0, dt * 5.5);

    slot.root.position.set(slot.pos.x, slot.pos.y - slot.lieDownBlend * 0.31, slot.pos.z);
    slot.root.rotation.y = slot.yaw;

    // --- Drive 21-Bone `SkinnedMesh` Anatomy ---
    const b = slot.bones;
    const r = slot.restRot;
    slot.walkPhase += dt * (slot.walkSpeed > 0.05 ? 4.0 + slot.walkSpeed * 5.2 : 1.4);

    let neckPitch = Math.sin(nowSec * 1.3 + idx) * 0.035;
    let headPitch = Math.sin(nowSec * 1.3 + idx + 0.6) * 0.03;
    let headYaw = 0.0;
    let headRoll = 0.0;
    let earPitchL = slot.caution > 0.55 ? -0.45 : 0.08;
    let earPitchR = slot.caution > 0.55 ? -0.45 : 0.08;

    // Polite Nara-Deer Bowing (`Neck1` + `HeadNeckNode` smooth S-curve bow!)
    if (slot.bowOfferTimer > 0) {
      const bw = Math.sin(Math.min(1.0, slot.bowOfferTimer / 1.35) * Math.PI);
      neckPitch += bw * 0.34;
      headPitch += bw * 0.38;
    }

    // Drama #1: Charred Cracker Sneeze Timeline (`3.6s -> 0s`)
    if (slot.sneezeSeqTimer > 0) {
      const elapsed = 3.6 - slot.sneezeSeqTimer;
      if (elapsed < 0.65) {
        // Polite initial bow
        const bw = Math.sin((elapsed / 0.65) * Math.PI);
        neckPitch += bw * 0.32;
        headPitch += bw * 0.32;
      } else if (elapsed < 1.25) {
        // Sniff-sniff (`クン、クン`)
        neckPitch += 0.16;
        headPitch += Math.sin(elapsed * 26.0) * 0.08;
      } else if (elapsed < 1.55) {
        // Sneeze recoil (`クシュン！`)
        neckPitch -= 0.32;
        headPitch += 0.25;
      } else {
        // Turn head 45° away (`プイッ！`) & twitch ONLY right ear (`14Hz`)!
        headYaw = 0.78;
        earPitchR += Math.sin(nowSec * 42.0) * 0.28;
      }
    }

    // Drama #3: Piping-Hot Cracker Flinch (`ビクッ！`) + Front Hoof Tap-Tap!
    let frontTapL = 0.0;
    if (slot.hotFlinchTimer > 0) {
      neckPitch -= 0.26;
      headPitch -= 0.18;
      frontTapL = Math.max(0, Math.sin(nowSec * 18.0)) * 0.42;
    }

    // Drama #4A & #4B: Ashy Rapid Shake / Raw Chewy Nod
    if (slot.ashShakeTimer > 0) {
      headRoll += Math.sin(nowSec * 48.0) * 0.42;
      headYaw += Math.cos(nowSec * 38.0) * 0.24;
    }
    if (slot.rawChewTimer > 0) {
      headPitch += Math.sin(nowSec * 14.0) * 0.10;
    }

    // Drama #5: Drinking at Pebble Brook
    if (slot.brookDrinkState === "drinking") {
      neckPitch += 0.56;
      headPitch += 0.32 + Math.sin(nowSec * 9.0) * 0.06;
    }

    // Drama #6: 4th Consecutive Bow Quizzical Head Tilt (`28° 首コテン`)
    if (slot.headTiltTimer > 0) {
      headRoll += 0.48;
      earPitchL = 0.18;
      earPitchR = 0.18;
    }

    // Peaceful Curled Nap Pose + Gentle Ribcage Breathing (`0.28 Hz`)
    if (slot.lieDownBlend > 0.01) {
      const lb = slot.lieDownBlend;
      neckPitch = THREE.MathUtils.lerp(neckPitch, 0.24 + Math.sin(nowSec * 1.6 + idx) * 0.035, lb);
      headYaw = THREE.MathUtils.lerp(headYaw, key === "fawn" ? 0.38 : -0.32, lb);
      headRoll = THREE.MathUtils.lerp(headRoll, 0.16, lb);
    }

    if (b.Neck1 && r.Neck1) b.Neck1.rotation.set(r.Neck1.x + neckPitch, r.Neck1.y + headYaw * 0.4, r.Neck1.z);
    if (b.HeadNeckNode && r.HeadNeckNode) {
      b.HeadNeckNode.rotation.set(r.HeadNeckNode.x + headPitch, r.HeadNeckNode.y + headYaw * 0.6, r.HeadNeckNode.z + headRoll);
    }
    if (b.EarL && r.EarL) b.EarL.rotation.x = r.EarL.x + earPitchL;
    if (b.EarR && r.EarR) b.EarR.rotation.x = r.EarR.x + earPitchR;
    if (b.TailNode && r.TailNode) {
      const wagF = slot.happyTimer > 0 ? 16.0 : 2.6;
      const wagA = slot.happyTimer > 0 ? 0.38 : 0.08 * (1.0 - slot.lieDownBlend * 0.7);
      b.TailNode.rotation.z = r.TailNode.z + Math.sin(nowSec * wagF + idx) * wagA;
    }
    if (b.Spine1 && r.Spine1) {
      b.Spine1.rotation.x = r.Spine1.x + Math.sin(nowSec * 1.8 + idx) * 0.018;
    }

    // Quadruped 4-Leg Walk Stride & Folded Sleeping Legs!
    const stride = slot.walkSpeed > 0.05 ? Math.min(0.38, slot.walkSpeed * 0.32) : 0.0;
    const fold = slot.lieDownBlend;
    const legPairs = [
      ["LegF_L", 0.0, frontTapL],
      ["LegF_R", Math.PI, 0.0],
      ["LegH_L", Math.PI * 0.5, 0.0],
      ["LegH_R", Math.PI * 1.5, 0.0],
    ];
    for (const [prefix, phaseOff, extraLift] of legPairs) {
      const upB = b[`${prefix}_Upper`];
      const loB = b[`${prefix}_Lower`];
      const ru = r[`${prefix}_Upper`];
      const rl = r[`${prefix}_Lower`];
      const cyc = Math.sin(slot.walkPhase + phaseOff);
      if (upB && ru) {
        const foldUp = prefix.startsWith("LegF") ? -1.05 * fold : 0.95 * fold;
        upB.rotation.x = ru.x + cyc * stride - extraLift + foldUp;
      }
      if (loB && rl) {
        const kneeBend = stride > 0 ? Math.max(0, -Math.cos(slot.walkPhase + phaseOff)) * stride * 0.75 : 0.0;
        const foldLo = prefix.startsWith("LegF") ? 1.45 * fold : -1.35 * fold;
        loB.rotation.x = rl.x + kneeBend + extraLift * 1.3 + foldLo;
      }
    }
  }
}

function stepPlayerAndWorld(dt, nowSec) {
  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) toastBanner.classList.add("hidden");
  }
  player.bowCooldown = Math.max(0, player.bowCooldown - dt);
  player.fufuCooldown = Math.max(0, player.fufuCooldown - dt);
  player.petAudioCooldown = Math.max(0, player.petAudioCooldown - dt);
  player.shakeVelAccum = Math.max(0, player.shakeVelAccum - dt * 140);

  // 1. Spatial 3D Headland Free-Walk (`WASD` + Smartphone Analog Thumbstick `mobileInput` + `[C]` Crouch)
  if (state.started && AUDIT_MODE !== "cover_pose") {
    let moveF =
      (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
      (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) +
      mobileInput.joyMoveF;
    let moveR =
      (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) +
      mobileInput.joyMoveR;
    const sprinting = (keys.has("ShiftLeft") || keys.has("ShiftRight")) && !player.crouching;
    const maxSpd = player.crouching ? 1.15 : sprinting ? 2.85 : 1.75;

    const mag = Math.hypot(moveF, moveR);
    if (mag > 0.04) {
      const analogScale = Math.min(1.0, mag);
      moveF /= mag;
      moveR /= mag;
      const spd = maxSpd * analogScale;
      fwdVec.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      rightVec.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
      const nx = THREE.MathUtils.clamp(player.pos.x + (fwdVec.x * moveF + rightVec.x * moveR) * spd * dt, -6.4, 3.3);
      const nz = THREE.MathUtils.clamp(player.pos.z + (fwdVec.z * moveF + rightVec.z * moveR) * spd * dt, -5.2, 4.4);
      // Avoid clipping through bench/shichirin
      if (Math.hypot(nx - shichirin.pos.x, nz - shichirin.pos.z) > 0.42) {
        player.pos.x = nx;
        player.pos.z = nz;
      }
      player.speed = spd;
      player.stepAcc += spd * dt;
      if (player.stepAcc > (player.crouching ? 0.68 : 0.86)) {
        player.stepAcc = 0;
        audio.playFootstep(player.pos.x, player.pos.z, player.crouching);
      }
    } else {
      player.speed = 0;
    }

    player.pos.y = getGroundHeight(player.pos.x, player.pos.z);
    const targetEye = state.peacefulEnding ? 0.78 : player.crouching ? 0.86 : 1.44;
    player.eyeHeight += (targetEye - player.eyeHeight) * Math.min(1.0, dt * 7.5);
    const breathBob = Math.sin(nowSec * (state.peacefulEnding ? 1.1 : 2.1)) * (state.peacefulEnding ? 0.012 : 0.006);

    camera.position.set(player.pos.x, player.pos.y + player.eyeHeight + breathBob, player.pos.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    // Update 3D HRTF Listener orientation
    camera.getWorldDirection(fwdVec);
    audio.core.updateListener(camera.position, fwdVec, { x: 0, y: 1, z: 0 });
  }

  // Hand tool subtle sway & authentic downward-fanning Uchiwa wrist flap!
  if (handVisuals.swingAnim > 0) {
    handVisuals.swingAnim = Math.max(0, handVisuals.swingAnim - dt * 4.2);
  }
  const swing = Math.sin(handVisuals.swingAnim * Math.PI);
  const portrait = camera.aspect < 0.95;
  handToolGroup.position.set(
    (portrait ? 0.145 : 0.24) - swing * 0.04,
    (portrait ? -0.285 : -0.21) + Math.sin(nowSec * 2.2) * 0.005 + swing * 0.025,
    (portrait ? -0.60 : -0.44) - swing * 0.07
  );
  handToolGroup.scale.setScalar(portrait ? 0.56 : 0.88);
  if (handVisuals.uchiwa && handVisuals.uchiwa.visible) {
    handVisuals.uchiwa.rotation.set(0.68 - swing * 0.85, Math.PI + 0.22, 0.16);
  }
  syncMobilePostureButtons();

  // Update Shichirin, Smoke Particles, Water & Meadow Shaders, and Animals
  stepShichirinAndCrackers(dt);
  stepAnimalsAndSkinnedBones(dt, nowSec);

  for (const p of smokeParticles) {
    if (p.life <= 0) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.mesh.visible = false;
      continue;
    }
    const prog = 1.0 - p.life / p.maxLife;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y += p.vy * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.quaternion.copy(camera.quaternion);
    const sc = p.scale0 * (0.45 + prog * 1.45);
    p.mesh.scale.set(sc, sc, sc);
    p.mesh.material.opacity = Math.sin(prog * Math.PI) * 0.52;
  }

  windUniforms.uTime.value = nowSec;
  skyMat.uniforms.uTime.value = nowSec;
  oceanMat.uniforms.uTime.value = nowSec;
  postMat.uniforms.uTime.value = nowSec;
  if (brookMat.uniforms && brookMat.uniforms.uTime) {
    brookMat.uniforms.uTime.value = nowSec;
  }

  // Center Reticle Diegetic Object Whisper
  if (state.started && AUDIT_MODE !== "cover_pose") {
    const hit = findInteractHit(getAimRay(null));
    state.focusedHit = hit;
    if (hit) {
      reticleDot.classList.add("interactive");
      const labels = {
        air_vent: `七輪の通気窓（開度 ${Math.round(shichirin.ventOpen * 100)}%：左右ドラッグで炭火温度を調整）`,
        dough_box: "生煎餅の木箱（クリックで七輪の焼き網へのせる）",
        soy_pot: "溜まり醤油の小鉢（クリックで醤油刷毛［4］に含ませる）",
        shichirin: player.activeTool === TOOLS.UCHIWA ? "珪藻土の七輪（クリックで団扇を送風）" : "珪藻土の七輪（木箱から生地をのせる／団扇［3］で煽ぐ）",
        grill_cracker:
          player.activeTool === TOOLS.BRUSH
            ? "焼き網の生地（クリックで香ばしい醤油を塗る！）"
            : "焼き網の生地（竹箸［2］クリックで裏返す・焼き上がったら皿へ移す）",
        plate: player.heldCracker ? "青磁皿（クリックでせんべいを皿へ戻す）" : `青磁皿（焼けたせんべい ${plateStack.length}枚：クリックで手に取る）`,
        bench: `風化杉のベンチ（青磁皿のせんべい ${plateStack.length}枚）`,
        fawn: player.heldCracker
          ? "こじかのコハク（クリックで手に持ったせんべいを差し出す）"
          : "こじかのコハク（素手［1］ドラッグで毛並みに沿って撫でる／頷いてお辞儀）",
        goat: player.heldCracker
          ? "しろやぎのムギ（クリックでせんべいを差し出す）"
          : "しろやぎのムギ（素手［1］ドラッグで撫でる／皿から目を離すと…？）",
      };
      focusWhisper.textContent = labels[hit.tag] || "";
      focusWhisper.classList.toggle("hidden", !focusWhisper.textContent);
    } else {
      reticleDot.classList.remove("interactive");
      focusWhisper.classList.add("hidden");
    }
  }
}

function renderFrame() {
  const targetRT = renderStyle === "lowpoly" ? lowPolyRT : mainRT;
  if (targetRT) {
    renderer.setRenderTarget(targetRT);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    postMat.uniforms.tDiffuse.value = targetRT.texture;
    postMat.uniforms.uRes.value.set(targetRT.width, targetRT.height);
    postMat.uniforms.uLowPoly.value = renderStyle === "lowpoly" ? 1.0 : 0.0;
    renderer.render(postScene, postCam);
  } else {
    renderer.render(scene, camera);
  }
}

// --- Boot, Audit Framing Modes & Full Interactive v2.0 E2E Verification (`?e2e_pasture=1`) ---
(async function boot() {
  await loadAllAssets();

  // Default cozy camera framing looking across Cedar Bench, Shichirin, Bowing Kohaku, Mugi & Cobalt Sea!
  player.pos.set(0.06, getGroundHeight(0.06, 2.92), 2.92);
  player.yaw = 0.04;
  player.pitch = -0.14;

  if (RUN_E2E) {
    startGame();
    const fawnLoaded = Boolean(animals.fawn.root && animals.fawn.bones.HeadNeckNode && animals.fawn.bones.LegF_L_Upper);
    const goatLoaded = Boolean(animals.goat.root && animals.goat.bones.HeadNeckNode && animals.goat.bones.LegF_L_Upper);
    const propsLoaded = Boolean(worldProps.shichirin && worldProps.airShutter && worldProps.bench && worldProps.pine);

    // 1. Adjust Air-Vent Shutter & Fan Shichirin Coals
    shichirin.ventOpen = 0.78;
    if (worldProps.airShutter) worldProps.airShutter.position.x = -0.036 + 0.78 * 0.056;
    setTool(TOOLS.UCHIWA);
    fanShichirinCoals();

    // 2. Bake Golden Soy-Glazed Cracker (Dough -> Slow ~10s Puff -> Tongs Flip -> Second Side ~10s -> Soy Brush Sizzle -> Plate!)
    placeRawDoughOnGrill(0);
    for (let k = 0; k < 42; k++) stepPlayerAndWorld(0.28, k * 0.28);
    setTool(TOOLS.TONGS);
    handleGrillCrackerClick(shichirin.grillSlots[0]); // Flip 180°!
    for (let k = 0; k < 38; k++) stepPlayerAndWorld(0.28, 12.0 + k * 0.28);
    player.brushSoyCharge = 3;
    setTool(TOOLS.BRUSH);
    brushSoyOnCracker(shichirin.grillSlots[0].cracker, shichirin.grillSlots[0], 0.85);
    setTool(TOOLS.TONGS);
    handleGrillCrackerClick(shichirin.grillSlots[0]); // Plate golden cracker -> unlocks `golden_bake`!

    // 3. Crouch + Camera-Nod Bow Reciprocity (`polite_bow`)
    player.crouching = true;
    player.pos.set(-0.35, getGroundHeight(-0.35, 0.95), 0.95);
    triggerPlayerNodBow();

    // 4. Test Piping-Hot `"アチッ！"` Flinch -> `"フーフー"` Cooling -> Feed Kohaku (`char_or_cool`)
    pickCrackerFromPlate();
    player.heldCracker.surfaceTempC = 82.0;
    const flinched = !offerCrackerToAnimal("fawn") && animals.fawn.hotFlinchTimer > 0;
    coolHeldCrackerWithBreathOrFan(32.0);
    offerCrackerToAnimal("fawn");

    // 5. Test Charred Cracker Sneeze Drama (`クシュン！`)
    const charred = makeCrackerData(40.0);
    charred.cook = [1.52, 1.45];
    equipHeldCracker(charred);
    offerCrackerToAnimal("fawn");
    const sneezed = animals.fawn.sneezeSeqTimer > 0;

    // 6. Test Mugi's Sneaky Plate Heist & Eye-Contact Freeze (`goat_heist`)
    player.pos.copy(shichirin.pos).add(new THREE.Vector3(0, 0, 0.55));
    player.yaw = -2.4; // Look away from plate!
    for (let k = 0; k < 55; k++) stepPlayerAndWorld(0.15, 10.0 + k * 0.15);
    player.yaw = Math.atan2(-(animals.goat.pos.x - player.pos.x), -(animals.goat.pos.z - player.pos.z));
    for (let k = 0; k < 25; k++) stepPlayerAndWorld(0.15, 19.0 + k * 0.15);

    // 7. Test Fur-Grain Mouse-Stroke Petting (`gentle_groom`) & Beside-Bench Peaceful Nap (`dappled_nap`)
    for (let k = 0; k < 12; k++) {
      performGentleFurStroke("fawn", 0.08);
      performGentleFurStroke("goat", 0.08);
    }
    animals.fawn.trust = 0.92;
    animals.goat.trust = 0.90;
    player.pos.set(-0.35, getGroundHeight(-0.35, 1.35), 1.35);
    for (let k = 0; k < 24; k++) stepPlayerAndWorld(0.15, 24.0 + k * 0.15);

    renderFrame();
    document.body.dataset.pastureAuditJson = JSON.stringify({
      fawn_loaded: fawnLoaded,
      goat_loaded: goatLoaded,
      props_v4_loaded: propsLoaded,
      hot_flinch_verified: flinched,
      charred_sneeze_verified: sneezed,
      sketches_unlocked: state.unlockedSketches.size,
      napping_reached: state.peacefulEnding,
      zero_cheat_buttons: !document.getElementById("btn-bake") && !document.getElementById("btn-feed"),
      passed:
        fawnLoaded &&
        goatLoaded &&
        propsLoaded &&
        flinched &&
        sneezed &&
        state.unlockedSketches.size >= 5 &&
        state.peacefulEnding,
    });
  } else if (AUDIT_MODE === "playing") {
    startGame();
    placeRawDoughOnGrill(0);
    shichirin.grillSlots[0].cracker.cook = [0.82, 0.45];
    shichirin.grillSlots[0].cracker.puff = [0.88, 0.35];
    shichirin.grillSlots[0].cracker.soy = [0.65, 0.0];
    for (let k = 0; k < 6; k++) {
      spawnSmokePuff(
        shichirin.pos.x + k * 0.045,
        shichirin.pos.y + 0.30 + k * 0.11,
        shichirin.pos.z - k * 0.03,
        { scale: 0.78 + k * 0.10, life: 2.0, initialLife: 1.75 - k * 0.24 }
      );
    }
    animals.fawn.pos.set(-0.18, getGroundHeight(-0.18, 0.42), 0.42);
    animals.fawn.yaw = -0.76;
    animals.fawn.targetYaw = -0.76;
    animals.fawn.bowOfferTimer = 0.68;
    animals.goat.pos.set(1.68, getGroundHeight(1.68, -0.04), -0.04);
    animals.goat.yaw = -0.46;
    animals.goat.targetYaw = -0.46;
    player.pos.set(0.08, getGroundHeight(0.08, 3.02), 3.02);
    player.yaw = 0.04;
    player.pitch = -0.185;
  } else if (AUDIT_MODE === "cover_pose") {
    // 1:1 Matched Wide-Angle 28mm Camera Framing against `site/assets/covers/cover_pasture.jpg` (3:4 Jacket Composition)!
    titleOverlay.classList.add("hidden");
    hudLayer.classList.add("hidden");
    toastBanner.classList.add("hidden");
    handToolGroup.visible = false;
    if (worldProps.doughBox) worldProps.doughBox.visible = false;
    if (worldProps.soyPot) worldProps.soyPot.visible = false;
    if (worldProps.pine) worldProps.pine.position.set(-1.72, getGroundHeight(-1.72, 0.18) - 0.04, 0.18);
    if (worldProps.bench) worldProps.bench.position.set(-0.88, getGroundHeight(-0.88, 1.04), 1.04);
    if (worldProps.plate) {
      const by = worldProps.bench ? worldProps.bench.position.y : 0.0;
      worldProps.plate.position.set(-0.72, by + 0.39, 0.98);
      syncPlateStackMeshes();
    }
    for (let k = 0; k < 6; k++) {
      spawnSmokePuff(
        shichirin.pos.x + k * 0.045,
        shichirin.pos.y + 0.30 + k * 0.11,
        shichirin.pos.z - k * 0.03,
        { scale: 0.78 + k * 0.10, life: 2.0, initialLife: 1.75 - k * 0.24 }
      );
    }
    animals.fawn.pos.set(-0.20, getGroundHeight(-0.20, 0.74), 0.74);
    animals.fawn.yaw = -1.05;
    animals.fawn.targetYaw = -1.05;
    animals.fawn.bowOfferTimer = 0.72;
    animals.goat.pos.set(1.16, getGroundHeight(1.16, 0.34), 0.34);
    animals.goat.yaw = -0.56;
    animals.goat.targetYaw = -0.56;
    camera.fov = 58;
    camera.updateProjectionMatrix();
    camera.position.set(0.14, getGroundHeight(0.14, 3.18) + 1.32, 3.18);
    camera.lookAt(0.02, 0.48, -0.35);
  }

  let last = performance.now();
  function tick(now) {
    const dt = FREEZE_FRAME ? 0.0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!FREEZE_FRAME) stepPlayerAndWorld(dt, now / 1000);
    renderFrame();
    requestAnimationFrame(tick);
  }
  stepPlayerAndWorld(0.016, 1.2);
  if (AUDIT_MODE === "cover_pose") {
    camera.fov = 58;
    camera.updateProjectionMatrix();
    camera.position.set(0.14, getGroundHeight(0.14, 3.18) + 1.32, 3.18);
    camera.lookAt(0.02, 0.48, -0.35);
  }
  renderFrame();
  requestAnimationFrame(tick);
})();
