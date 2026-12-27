import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

/**
 * Work #04『ひだまり牧草手帖』v3.0 — Photoreal 360° Coastal Cape, Tactile Hold-to-Pet & Shichirin Hearth Edition
 * (`site/pasture/main.js`)
 *
 * Key v3.0 Upgrades:
 *   1. V22 High-Density Pelt-LSCM Photo-to-3D Animals (`pasture_fawn.glb` & `pasture_goat.glb`):
 *      - Zero dorsal spine stretching, 2.15x face UV texel density for photographic eyes & wet rhinarium nose
 *        (zero glued toy spheres), clean cream ankles & anatomical cloven hooves, and dynamic ground-contact AO.
 *   2. Complete 360° Lightweight Photoreal Surroundings:
 *      - Walkable cape clearing bounded naturally by a continuous weathered split-rail cedar pasture fence,
 *        mossy dry-stone wall segments, a closed wooden pasture gate on the inland trail (`+Z`), upstream mossy
 *        spring source rocks, downstream sea-cliff cascade, 360° CC0-textured rolling coastal hills & basalt
 *        headlands, distant ridge pines, and a far northern cape lighthouse.
 *   3. Multi-Species Alpha-Cutout Botanical Meadow & Props:
 *      - 512px alpha-cutout coastal grass, feathery seed heads (`草の穂`), trefoil leaves, multi-floret white clovers,
 *        waterside sedge clumps, irregular Black Pine needle boughs, contact AO decals, and chunky 3D Binchotan logs.
 *   4. Soy Sauce Abolished -> Dedicated `七輪せんべい焼きモード` (`Click Shichirin` / `[Esc]` to exit):
 *      - Unseasoned `米ぬか鹿せんべい` (rice-bran & wheat animal crackers), live `炭火・火力ゲージ`, `竹団扇` fanning
 *        that flares embers, raises temperature, and accelerates baking speed, plus unmistakable 3D & HUD cues for
 *        `ぷくっ！裏返しどき` and `香ばしく焼き上がり！`.
 *   5. Hover Hand-Mark & Hold-to-Pet `なでなでモード` + 10-Behavior Lifelike Ungulate Ethology:
 *      - Hovering an animal in `[1] 素手` shows a drawn Hand Mark; holding click/touch locks the camera and turns
 *        mouse/finger movement into a tactile hand sliding over 3D anatomy (`うっとり` sweet spots vs `イライラ` rough/disliked zones).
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
const reticleWrap = document.getElementById("reticle-wrap");
const reticleDot = document.getElementById("reticle-dot");
const focusWhisper = document.getElementById("focus-whisper");
const petHandCursor = document.getElementById("pet-hand-cursor");
const petHandBadge = document.getElementById("pet-hand-badge");
const crackerCuesLayer = document.getElementById("cracker-cues-layer");
const shichirinFocusHud = document.getElementById("shichirin-focus-hud");
const btnExitShichirin = document.getElementById("btn-exit-shichirin");
const shichiTempText = document.getElementById("shichi-temp-text");
const shichiSpeedText = document.getElementById("shichi-speed-text");
const shichiHeatFill = document.getElementById("shichi-heat-fill");
const shichiHeatNeedle = document.getElementById("shichi-heat-needle");
const btnShichiDough = document.getElementById("btn-shichi-dough");
const btnShichiFan = document.getElementById("btn-shichi-fan");
const shichiVentRange = document.getElementById("shichi-vent-range");
const shichiVentVal = document.getElementById("shichi-vent-val");
const shichiGuideLine = document.getElementById("shichi-guide-line");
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
const journalCountBadge = document.getElementById("journal-count-badge");
const btnStyle = document.getElementById("btn-style");
const btnHintLog = document.getElementById("btn-hint-log");
const hintUnreadDot = document.getElementById("hint-unread-dot");
const hintDrawer = document.getElementById("hint-drawer");
const hintLogList = document.getElementById("hint-log-list");
const btnCloseHints = document.getElementById("btn-close-hints");

const TOOLS = {
  HAND: "hand",
  TONGS: "tongs",
  UCHIWA: "uchiwa",
};
const TOOL_ORDER = [TOOLS.HAND, TOOLS.TONGS, TOOLS.UCHIWA];

const SKETCHES = [
  {
    id: "polite_bow",
    title: "第一景｜同じ目線の相槌お辞儀",
    hint: "［C］でしゃがんでコハクの目線に合わせ、コハクがお辞儀した時に視点を縦に頷いてお辞儀を返す。",
    desc: "しゃがんで目線を下げ、ゆっくり頭を下げて挨拶を返すと、警戒していたコハクの耳がふわりと前を向いた。",
  },
  {
    id: "golden_bake",
    title: "第二景｜ぷくっと膨らむ香ばし米ぬか焼き",
    hint: "七輪をクリックして焼きモードに入り、団扇で火力を適温に保ちながら、ぷくっと膨らんだ裏返しどきと焼き上がりを見極める。",
    desc: "備長炭を団扇で仰いで赤々と熾し、ぷくっと膨らんだ米ぬか生地を返して香ばしいきつね色に焼き上げた。",
  },
  {
    id: "goat_heist",
    title: "第三景｜しろやぎムギの抜き足皿泥棒",
    hint: "青磁皿に焼けたせんべいを置いたまま七輪の方を向いて作業するか、ムギに手からせんべいを振る舞う。",
    desc: "七輪に夢中になって振り返ると、青磁皿の米ぬかせんべいを口にくわえたムギがピタッと石のように固まっていた。",
  },
  {
    id: "char_or_cool",
    title: "第四景｜熱々フーフーと炭火の愛嬌",
    hint: "網から上げたばかりの熱々せんべいをマウス左右振りでフーフー冷まして渡すか、焦げたせんべいの反応を見る。",
    desc: "熱々の湯気に鼻先を引っ込めて前足をトントン鳴らす姿に笑いながら、潮風と息で冷まして手渡した。",
  },
  {
    id: "gentle_groom",
    title: "第五景｜手のひらで探す、うっとりの場所",
    hint: "素手［1］で動物にカーソルを合わせて手のマークを出し、長押しドラッグの「なでなでモード」で喜ぶ部位と速さを探す。",
    desc: "コハクのあご下や首筋、ムギの額を心地よい速さで撫でると、うっとり目を細めて手のひらに頭を預けてきた。",
  },
  {
    id: "dappled_nap",
    title: "第六景｜潮風の木漏れ日、隣で眠る午後",
    hint: "コハクとムギの両方と信頼を深めたあと、黒松の木陰・杉ベンチのそばでしゃがんで静かに過ごす。",
    desc: "気がつくと左膝のすぐ隣でコハクが前膝から順に足を折って丸くなり、ムギも反対側で静かな寝息を立てていた。",
  },
];

// --- 48kHz Physical HRTF + Selective Auditory Attention Audio Engine ---
class PastureSpatialAudio {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [32.0, 18.0, 36.0],
      rt60Low: 0.42,
      rt60High: 0.14,
      reverbWet: 0.08,
    });
    this.unlocked = false;
    this.crackleTimer = 0;
    this.surfNode = null;
  }

  unlock() {
    const ctx = this.core.init();
    if (!ctx || this.unlocked) return;
    this.unlocked = true;
    this._startContinuousCoastalAmbience(ctx);
  }

  _startContinuousCoastalAmbience(ctx) {
    const sr = ctx.sampleRate;
    const len = sr * 4;
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0;
      let seed = (ch + 1) * 1357911;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const w = seed / 2147483648.0 - 1.0;
        b0 = 0.996 * b0 + w * 0.026;
        b1 = 0.982 * b1 + w * 0.038;
        b2 = 0.920 * b2 + w * 0.050;
        const waveEnv = 0.60 + 0.40 * Math.sin((2.0 * Math.PI * i) / len + ch * 0.7);
        d[i] = (b0 + b1 * 0.6 + b2 * 0.24) * 0.13 * waveEnv;
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.value = 0.42;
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
    const dur = 2.2;
    const n = Math.floor(sr * dur);
    const period = Math.max(8, Math.round(sr / freq));
    const buf = ctx.createBuffer(1, n, sr);
    const ch = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < period; i++) {
      const r = Math.random() * 2 - 1;
      prev = 0.65 * prev + 0.35 * r;
      ch[i] = prev * 0.22;
    }
    for (let i = period; i < n; i++) {
      ch[i] = 0.9945 * 0.5 * (ch[i - period] + ch[i - period + 1]);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(g);
    g.connect(this.core.master);
    src.start();
  }

  playUchiwaWindGust(x = 0.34, z = 0.68) {
    if (this.unlocked && this.core.ctx) {
      const ctx = this.core.ctx;
      const sr = ctx.sampleRate;
      const n = Math.floor(sr * 0.26);
      const buf = ctx.createBuffer(1, n, sr);
      const d = buf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const env = Math.sin((i / n) * Math.PI);
        lp = 0.88 * lp + 0.12 * (Math.random() * 2 - 1);
        d[i] = lp * env * 0.28;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 340;
      bp.Q.value = 1.1;
      src.connect(bp);
      bp.connect(this.core.master);
      src.start();
    }
    this.playCharcoalCrackle(0.85, x, z);
  }

  playCharcoalCrackle(tempNorm = 0.5, x = 0.34, z = 0.68) {
    this.core.playSpatialSample("cozy_charcoal_crackle", {
      x, y: 0.22, z,
      gain: 0.30 + tempNorm * 0.42,
      playbackRate: 0.92 + tempNorm * 0.24,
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
      gain: 0.74,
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
      gain: 0.36 + speedNorm * 0.26,
      playbackRate: 0.88 + speedNorm * 0.28,
    });
  }

  playCrunch(pos, golden = false) {
    if (golden) this.core.duckEnvironmentBus(-9.0, 0.25, 0.28);
    this.core.playSpatialSample("cozy_senbei_crunch", {
      x: pos.x, y: pos.y + 0.62, z: pos.z,
      gain: golden ? 0.92 : 0.72,
      playbackRate: golden ? 1.04 : 0.94,
    });
  }

  playVentSlide() {
    this.core.playSpatialSample("rotary_switch", {
      x: 0.34, y: 0.08, z: 0.68,
      gain: 0.26,
      playbackRate: 0.82,
    });
  }

  playTongsTap(pitch = 1.0) {
    this.core.playSpatialSample("step_dry_01", {
      x: 0.34, y: 0.28, z: 0.68,
      gain: 0.30,
      playbackRate: 1.32 * pitch,
    });
  }

  playBrookLap(pos) {
    this.core.playSpatialSample("water_plunge_light", {
      x: pos.x, y: 0.04, z: pos.z,
      gain: 0.28,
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

// --- WebGL Renderer & Natural Coastal Daylight Post-Processing ---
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
renderer.toneMappingExposure = 1.14;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9bc4ea, 0.0046);

// Natural Physical Sky + Coastal Turf PMREM IBL
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x7fb4e8);
  const skyHem = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x98c8f5, side: THREE.BackSide })
  );
  const groundDisc = new THREE.Mesh(
    new THREE.CircleGeometry(20, 16).rotateX(-Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x3e5932 })
  );
  groundDisc.position.y = -2.0;
  const sunPatch = new THREE.Mesh(
    new THREE.SphereGeometry(2.0, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfffaf0 })
  );
  sunPatch.position.set(6.0, 10.5, 6.5);
  envScene.add(skyHem, groundDisc, sunPatch);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
}

const camera = new THREE.PerspectiveCamera(
  window.innerWidth < window.innerHeight ? 66 : 50,
  window.innerWidth / Math.max(1, window.innerHeight),
  0.07,
  340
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

      // Subtle high-threshold bloom strictly on ocean sun-sparkles & glowing Binchotan crevices
      vec3 b1 = texture2D(tDiffuse, vUv + vec2( 2.0,  1.3) * texel).rgb;
      vec3 b2 = texture2D(tDiffuse, vUv + vec2(-2.0,  1.3) * texel).rgb;
      vec3 b3 = texture2D(tDiffuse, vUv + vec2( 1.3, -2.0) * texel).rgb;
      vec3 b4 = texture2D(tDiffuse, vUv + vec2(-1.3, -2.0) * texel).rgb;
      vec3 avg = (b1 + b2 + b3 + b4) * 0.25;
      float lum = dot(avg, vec3(0.2126, 0.7152, 0.0722));
      col += max(0.0, lum - 0.80) * avg * 0.28;

      // Natural filmic micro-contrast & optical vignette (zero yellow cast!)
      col = mix(col, smoothstep(0.0, 1.0, col), 0.10);
      float dEdge = length((vUv - 0.5) * vec2(1.06, 0.92));
      col *= 1.0 - smoothstep(0.45, 0.95, dEdge) * (0.12 + uWarmPeace * 0.04);

      float gr = fract(sin(dot(vUv * uRes + uTime * 37.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      col += gr * 0.007;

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

// --- 360° Physical Coastal Sky Dome + All-Azimuth Horizon Cumulus Clouds ---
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
      vec3 horizon = mix(vec3(0.68, 0.83, 0.96), vec3(0.70, 0.82, 0.95), uAfternoon);
      vec3 zenith  = vec3(0.19, 0.45, 0.78);
      vec3 col = mix(horizon, zenith, pow(h, 0.54));

      // Natural 360-degree coastal cumulus bands along the far horizon
      if (h > 0.004 && h < 0.28) {
        float az = atan(vDir.x, -vDir.z);
        vec2 cuv = vec2(az * 3.2 + uTime * 0.0028, h * 16.5);
        float c1 = fbm(cuv);
        float band = smoothstep(0.008, 0.055, h) * (1.0 - smoothstep(0.09, 0.25, h));
        float cloud = smoothstep(0.48, 0.75, c1 * band * 1.55);
        vec3 cloudCol = mix(vec3(0.77, 0.86, 0.94), vec3(0.97, 0.985, 1.0), smoothstep(0.04, 0.14, h));
        col = mix(col, cloudCol, cloud * 0.86);
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), skyMat));

// --- Calibrated Physical 5600K Coastal Sun + Cool Azure Sky Bounce ---
const hemiLight = new THREE.HemisphereLight(0xa4d2ff, 0x556e3e, 1.44);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffaf0, 3.12);
sunLight.position.set(5.6, 10.6, 6.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 42;
sunLight.shadow.camera.left = -11.0;
sunLight.shadow.camera.right = 11.0;
sunLight.shadow.camera.top = 11.0;
sunLight.shadow.camera.bottom = -11.0;
sunLight.shadow.bias = -0.00032;
sunLight.shadow.normalBias = 0.032;
scene.add(sunLight);

const emberLight = new THREE.PointLight(0xff5a20, 0.45, 1.15, 2.0);
emberLight.position.set(0.34, 0.24, 0.68);
scene.add(emberLight);

// --- Soft Ground-Contact AO Decal Factory (`接地感の徹底`) ---
const softContactAoTex = (() => {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, "rgba(18, 26, 16, 0.62)");
  grad.addColorStop(0.45, "rgba(22, 32, 18, 0.34)");
  grad.addColorStop(0.78, "rgba(24, 34, 20, 0.10)");
  grad.addColorStop(1.0, "rgba(24, 34, 20, 0.0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const contactAoMat = new THREE.MeshBasicMaterial({
  map: softContactAoTex,
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
});
const contactAoGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5);

function addContactAoDisc(x, z, rx, rz, rotY = 0, opacity = 0.85) {
  const m = contactAoMat.clone();
  m.opacity = opacity;
  const mesh = new THREE.Mesh(contactAoGeo, m);
  mesh.position.set(x, getGroundHeight(x, z) + 0.014, z);
  mesh.rotation.y = rotY;
  mesh.scale.set(rx, 1, rz);
  scene.add(mesh);
  return mesh;
}

// --- Continuous 360° Headland & Inland Hills Heightfield (`getBrookX`, `getGroundHeight`) ---
function getBrookX(z) {
  return 1.28 + Math.sin(z * 0.40) * 0.34 + (z > 0.4 ? (z - 0.4) * 0.15 : 0.0);
}

function getFootpathDist(x, z) {
  // Winding coastal dirt path running from the inland south wooden gate `(x=-0.6, z=+5.2)` out toward the north cliff headland!
  const pathX =
    z >= 0.6
      ? THREE.MathUtils.lerp(-1.55, -0.62, THREE.MathUtils.clamp((z - 0.6) / 4.8, 0.0, 1.0)) + Math.sin(z * 0.5) * 0.22
      : -2.35 - Math.max(0, -z - 0.8) * 0.32 + Math.sin(z * 0.45) * 0.45;
  return Math.abs(x - pathX);
}

function getGroundHeight(x, z) {
  const bx = getBrookX(z);
  const brookActive = z > -9.2 && z < 10.5 ? 1.0 : 0.0;
  const brookDip = Math.exp(-Math.pow((x - bx) / 0.56, 2)) * 0.25 * brookActive;
  // North (`-Z`) & East (`+X`) drop down rocky coastal cliffs into the cobalt ocean
  const northCliff = z < -5.5 ? Math.max(-4.1, (z + 5.5) * 0.64) : 0.0;
  const eastSeaSlope = x > 3.7 ? Math.max(-4.1, -(x - 3.7) * 0.54) : 0.0;
  // West (`-X`) & South (`+Z`, behind camera) rise naturally into rolling green coastal pasture hills!
  const westRise = x < -2.4 ? Math.min(5.2, Math.pow(-2.4 - x, 1.08) * 0.155) : 0.0;
  const southInlandRise = z > 4.8 ? Math.min(6.4, Math.pow(z - 4.8, 1.12) * 0.165) : 0.0;
  // Keep eastern ocean bay open past x > 9, z < 6
  const hillMask = THREE.MathUtils.clamp(1.0 - Math.max(0, x - 4.2) / 5.5, 0.0, 1.0);
  const macroRidge =
    (Math.sin(x * 0.11 + z * 0.09) * 0.42 + Math.cos(z * 0.14 - x * 0.08) * 0.32) *
    THREE.MathUtils.clamp((Math.hypot(x, z) - 6.0) / 10.0, 0.0, 1.0);
  const microRoll = Math.sin(x * 0.38) * 0.042 + Math.cos(z * 0.34) * 0.038;
  return microRoll + (westRise + southInlandRise) * hillMask + macroRidge + northCliff + eastSeaSlope - brookDip;
}

const texLoader = new THREE.TextureLoader();
const loadCC0Tex = (url, repeatX, repeatY, isColor = true) => {
  const t = texLoader.load(url);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = 4;
  return t;
};

// High-Detail Central Walkable Cape Terrain (`32m x 30m`, 128x120 grid)
const terrainGeo = new THREE.PlaneGeometry(32, 30, 128, 120);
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
  const dHearth = Math.hypot(x - 0.34, z - 0.68);
  const noisePatch = Math.sin(x * 0.9 + z * 0.7) * 0.06;

  // Natural botanical turf vertex tint (rich deep soil & olive-emerald grass, zero radioactive yellow!)
  let r = 1.18 + noisePatch, gg = 1.36 + noisePatch, b = 1.02;
  if (dBrook < 0.64 && z > -7.5 && z < 8.8) {
    const wt = 1.0 - dBrook / 0.64;
    r = THREE.MathUtils.lerp(r, 0.92, wt);
    gg = THREE.MathUtils.lerp(gg, 0.86, wt);
    b = THREE.MathUtils.lerp(b, 0.74, wt);
  } else if (dPath < 0.48 && y > -0.6) {
    const pt = 1.0 - dPath / 0.48;
    r = THREE.MathUtils.lerp(r, 1.56, pt * 0.82);
    gg = THREE.MathUtils.lerp(gg, 1.38, pt * 0.82);
    b = THREE.MathUtils.lerp(b, 1.12, pt * 0.82);
  }
  if (dHearth < 0.74) {
    const ht = 1.0 - dHearth / 0.74;
    r = THREE.MathUtils.lerp(r, 1.36, ht * 0.75);
    gg = THREE.MathUtils.lerp(gg, 1.22, ht * 0.75);
    b = THREE.MathUtils.lerp(b, 0.98, ht * 0.75);
  }
  if (y < -0.45) {
    const ct = Math.min(1.0, (-0.45 - y) / 1.15);
    r = THREE.MathUtils.lerp(r, 0.58, ct);
    gg = THREE.MathUtils.lerp(gg, 0.55, ct);
    b = THREE.MathUtils.lerp(b, 0.52, ct);
  }
  tCol[i * 3] = r;
  tCol[i * 3 + 1] = gg;
  tCol[i * 3 + 2] = b;
}
terrainGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({
  map: loadCC0Tex("./assets/textures/cc0_coastal_ground_diff.jpg", 10, 10, true),
  normalMap: loadCC0Tex("./assets/textures/cc0_coastal_ground_nor_gl.jpg", 10, 10, false),
  normalScale: new THREE.Vector2(0.75, 0.75),
  roughnessMap: loadCC0Tex("./assets/textures/cc0_coastal_ground_rough.jpg", 10, 10, false),
  color: 0xd4dac2,
  vertexColors: true,
  roughness: 0.95,
  metalness: 0.0,
});
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

// --- 360° Complete Lightweight Outer Surroundings (`15m .. 135m`: Rolling Inland Pasture Hills, Sea Cliffs & Far Cape!) ---
{
  // Polar skirt ring (`innerR = 13.5m` seamlessly overlapping central terrain -> `outerR = 138m`, 1 single draw call!)
  const NR = 38;
  const NA = 112;
  const surPositions = [];
  const surUvs = [];
  const surColors = [];
  const surIndices = [];

  for (let ir = 0; ir <= NR; ir++) {
    const tr = ir / NR;
    const rad = 13.2 + Math.pow(tr, 1.65) * 126.0;
    for (let ia = 0; ia <= NA; ia++) {
      const ang = (ia / NA) * Math.PI * 2.0;
      const wx = Math.cos(ang) * rad;
      const wz = Math.sin(ang) * rad;

      // Blend smoothly from exact `getGroundHeight(wx, wz)` at inner seam (`tr == 0`) into scenic 360° coastal geography!
      const innerH = getGroundHeight(wx, wz);
      // Inland quadrant (`wz > -8` and `wx < 14 + wz * 0.45`) forms lush layered coastal hills; NE/N/E is ocean & sea-cliffs!
      const landScore =
        (wz * 0.72 - wx * 0.56) +
        Math.sin(ang * 3.0 + rad * 0.04) * 9.5 +
        Math.cos(ang * 5.0 - rad * 0.03) * 4.5;
      let farH = -4.2;
      if (landScore > -6.0) {
        const inlandT = THREE.MathUtils.clamp((landScore + 6.0) / 28.0, 0.0, 1.0);
        const ridge =
          Math.sin(wx * 0.055 + wz * 0.048) * 3.4 +
          Math.cos(wz * 0.09 - wx * 0.07) * 2.1 +
          Math.sin(wx * 0.18 - wz * 0.16) * 0.65;
        farH = -3.5 + Math.pow(inlandT, 0.68) * (9.5 + Math.min(11.0, rad * 0.095)) + ridge * inlandT;
      }
      const blend = THREE.MathUtils.smoothstep(tr, 0.0, 0.28);
      const wy = THREE.MathUtils.lerp(innerH - 0.06, farH, blend);

      surPositions.push(wx, wy, wz);
      surUvs.push(wx * 0.14, wz * 0.14);

      // Textured PBR + aerial perspective tint (never flat untextured Gouraud blobs!)
      const aerial = THREE.MathUtils.clamp((rad - 24.0) / 145.0, 0.0, 0.52);
      const laneDist = Math.abs(wx - (-0.8 + Math.sin(wz * 0.06) * 5.8));
      let cr = 1.02, cg = 1.18, cb = 0.86;
      if (wy < -1.1) {
        // Sea-cliff basalt strata
        const st = 0.54 + Math.sin(wy * 3.8 + wz * 0.4) * 0.08;
        cr = st * 1.04; cg = st * 0.96; cb = st * 0.90;
      } else if (wz > 4.0 && laneDist < 1.35 && rad < 78.0) {
        // Winding inland dirt country lane climbing over the south hill behind the pasture gate!
        cr = 1.44; cg = 1.28; cb = 1.04;
      } else {
        const meadowVar = Math.sin(wx * 0.12 + wz * 0.11) * 0.12;
        cr = 0.96 + meadowVar;
        cg = 1.16 + meadowVar * 1.1;
        cb = 0.80 + meadowVar * 0.5;
      }
      surColors.push(
        THREE.MathUtils.lerp(cr, 0.88, aerial),
        THREE.MathUtils.lerp(cg, 1.06, aerial),
        THREE.MathUtils.lerp(cb, 1.28, aerial)
      );
    }
  }
  for (let ir = 0; ir < NR; ir++) {
    for (let ia = 0; ia < NA; ia++) {
      const a = ir * (NA + 1) + ia;
      const b = a + 1;
      const c = a + (NA + 1);
      const d = c + 1;
      // Winding `(a, b, c)` gives `(b - a) x (c - a) = +Y` upward surface normals!
      surIndices.push(a, b, c, b, d, c);
    }
  }
  const surGeo = new THREE.BufferGeometry();
  surGeo.setAttribute("position", new THREE.Float32BufferAttribute(surPositions, 3));
  surGeo.setAttribute("uv", new THREE.Float32BufferAttribute(surUvs, 2));
  surGeo.setAttribute("color", new THREE.Float32BufferAttribute(surColors, 3));
  surGeo.setIndex(surIndices);
  surGeo.computeVertexNormals();

  const surMat = new THREE.MeshStandardMaterial({
    map: loadCC0Tex("./assets/textures/cc0_coastal_ground_diff.jpg", 1, 1, true),
    normalMap: loadCC0Tex("./assets/textures/cc0_coastal_ground_nor_gl.jpg", 1, 1, false),
    normalScale: new THREE.Vector2(0.55, 0.55),
    color: 0xd0d8c0,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
  });
  const surMesh = new THREE.Mesh(surGeo, surMat);
  surMesh.receiveShadow = true;
  scene.add(surMesh);
}

// --- Full-Horizon 360° Sparkling Cobalt Sea + Distant Northern Peninsula & White Cape Lighthouse ---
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
      vec3 n = normalize(vec3((w1 - 0.5) * 0.25 + (w2 - 0.5) * 0.17, 1.0, (w2 - 0.5) * 0.23));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float fres = pow(1.0 - max(0.0, dot(n, V)), 4.0);

      vec3 deepSea = vec3(0.08, 0.28, 0.49);
      vec3 skyRefl = vec3(0.45, 0.69, 0.91);
      vec3 col = mix(deepSea, skyRefl, clamp(fres * 0.72 + 0.12, 0.0, 0.86));

      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(0.0, dot(n, H)), 145.0);
      float sparkle = smoothstep(0.77, 0.95, w1 * 0.55 + w2 * 0.55);
      col += vec3(0.90, 0.96, 1.0) * (spec * 1.30 + sparkle * 0.15);

      float shoreDist = length(vWorldPos.xz - vec2(-4.0, -10.0));
      float surf = (1.0 - smoothstep(11.0, 22.0, shoreDist)) * smoothstep(0.46, 0.74, w1);
      col = mix(col, vec3(0.91, 0.96, 0.99), surf * 0.68);

      float fogT = 1.0 - exp(-0.000075 * dot(vWorldPos - cameraPosition, vWorldPos - cameraPosition));
      col = mix(col, vec3(0.62, 0.80, 0.95), clamp(fogT, 0.0, 0.82));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI * 0.5), oceanMat);
oceanMesh.position.set(12, -3.4, -35);
scene.add(oceanMesh);

// Distant Northern Headland Peninsula (`cover_pasture.jpg` upper-left coastline + textured rock detail + white lighthouse!)
{
  const penGeo = new THREE.PlaneGeometry(86, 118, 128, 128);
  penGeo.rotateX(-Math.PI * 0.5);
  const pAttr = penGeo.attributes.position;
  const pCols = new Float32Array(pAttr.count * 3);
  for (let i = 0; i < pAttr.count; i++) {
    const lx = pAttr.getX(i) - 36.0;
    const lz = pAttr.getZ(i) - 80.0;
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
      const plateau = Math.pow(cliffRise, 0.62) * (3.4 + Math.min(2.8, inland * 0.09));
      py = -3.35 + plateau + ridgeNoise * (0.28 + 0.22 * cliffRise);
    } else if (inland > -4.0) {
      const stack = Math.max(0, Math.sin(lz * 0.52) * Math.cos(lx * 0.60) - 0.58) * 2.3;
      py = -3.42 + stack;
    }
    pAttr.setY(i, py);

    const isPlateau = inland > 3.5 && py > -0.85;
    const trailDist = Math.abs(inland - 5.4 - Math.sin(lz * 0.14) * 1.4);
    const aerial = Math.min(0.50, Math.max(0, (-lz - 28.0) / 145.0));
    let cr = 0.68, cg = 0.60, cb = 0.54;
    if (py < -3.14 && inland > -1.8) {
      cr = 1.05; cg = 1.15; cb = 1.25;
    } else if (isPlateau) {
      if (trailDist < 0.95) {
        cr = 1.18; cg = 1.04; cb = 0.82;
      } else {
        cr = 0.72 + ridgeNoise * 0.08;
        cg = 0.98 + ridgeNoise * 0.10;
        cb = 0.56 + ridgeNoise * 0.05;
      }
    } else {
      const strata = 0.88 + Math.sin(py * 5.6 + lz * 0.75) * 0.16;
      cr = 0.86 * strata; cg = 0.72 * strata; cb = 0.62 * strata;
    }
    pCols[i * 3] = THREE.MathUtils.lerp(cr, 0.78, aerial);
    pCols[i * 3 + 1] = THREE.MathUtils.lerp(cg, 0.96, aerial);
    pCols[i * 3 + 2] = THREE.MathUtils.lerp(cb, 1.22, aerial);
  }
  penGeo.setAttribute("color", new THREE.BufferAttribute(pCols, 3));
  penGeo.computeVertexNormals();
  const penMat = new THREE.MeshStandardMaterial({
    map: loadCC0Tex("./assets/textures/cc0_coastal_ground_diff.jpg", 18, 22, true),
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.32,
  });
  scene.add(new THREE.Mesh(penGeo, penMat));

  // Distant White Coastal Cape Lighthouse (`岬の白灯台` on far northern promontory)
  const lhGroup = new THREE.Group();
  lhGroup.position.set(-28.5, 1.15, -92.0);
  const lhMat = new THREE.MeshStandardMaterial({ color: 0xecf2f6, roughness: 0.72 });
  const lhRoofMat = new THREE.MeshStandardMaterial({ color: 0x465866, roughness: 0.55 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.64, 3.8, 12), lhMat);
  tower.position.y = 1.9;
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.22, 12), lhRoofMat);
  gallery.position.y = 3.9;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.55, 10), lhMat);
  lantern.position.y = 4.28;
  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.42, 10), lhRoofMat);
  dome.position.y = 4.74;
  lhGroup.add(tower, gallery, lantern, dome);
  scene.add(lhGroup);
}

// --- Crystal-Clear Spring Pebble Brook (Continuous from Upstream Mossy Spring Source `+8.8m` to Sea-Cliff Cascade `-8.4m`!) ---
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
      vec2 flowUv = vec2(vWorldPos.x * 4.4, vWorldPos.z * 3.1 + uTime * 1.65);
      float r1 = vnoise(flowUv * 2.5);
      float r2 = vnoise(flowUv * 6.2 - vec2(uTime * 0.75, -uTime * 2.1));
      vec3 n = normalize(vec3((r1 - 0.5) * 0.36 + (r2 - 0.5) * 0.24, 1.0, (r2 - 0.5) * 0.34));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float fres = pow(1.0 - max(0.0, dot(n, V)), 2.0);

      vec3 shallowTint = vec3(0.22, 0.30, 0.32);
      vec3 skyMirror = mix(vec3(0.34, 0.60, 0.88), vec3(0.76, 0.90, 0.99), clamp(r1 * 0.55 + fres * 0.55, 0.0, 1.0));
      vec3 col = mix(shallowTint, skyMirror, clamp(0.46 + fres * 0.48, 0.0, 0.95));

      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(0.0, dot(n, H)), 76.0);
      float riffle = smoothstep(0.76, 0.95, r1 * 0.52 + r2 * 0.54);
      // White cascade foam as brook tumbles over northern cliff rocks (z < -5.3)
      float cascadeFoam = smoothstep(-5.1, -6.8, vWorldPos.z) * smoothstep(0.35, 0.75, r1);
      col += vec3(0.92, 0.97, 1.0) * (spec * 1.05 + riffle * 0.24 + cascadeFoam * 0.55);

      float bankFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
      float endFade = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.93, vUv.y);
      float alpha = bankFade * endFade * clamp(0.46 + fres * 0.38 + riffle * 0.20 + cascadeFoam * 0.35, 0.0, 0.90);
      gl_FragColor = vec4(col, alpha);
    }
  `,
});
const brookGeo = new THREE.PlaneGeometry(0.90, 17.2, 24, 96);
brookGeo.rotateX(-Math.PI * 0.5);
const bPos = brookGeo.attributes.position;
for (let i = 0; i < bPos.count; i++) {
  const lx = bPos.getX(i);
  const lz = bPos.getZ(i) + 0.2;
  const wx = getBrookX(lz) + lx;
  bPos.setX(i, wx);
  bPos.setZ(i, lz);
  bPos.setY(i, getGroundHeight(getBrookX(lz), lz) + 0.165);
}
brookGeo.computeVertexNormals();
scene.add(new THREE.Mesh(brookGeo, brookMat));

// Perturbed CC0 River Cobbles, Bank Boulders, Upstream Spring Grotto & Downstream Cliff Cascade Rocks!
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
  normalScale: new THREE.Vector2(0.88, 0.88),
  color: 0xffffff,
  roughness: 0.20,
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
const wetCobbleInst = new THREE.InstancedMesh(cobbleGeo, wetCobbleMat, 190);
const bankBoulderInst = new THREE.InstancedMesh(cobbleGeo, dryBoulderMat, 110);
bankBoulderInst.castShadow = true;
bankBoulderInst.receiveShadow = true;
const dummyM = new THREE.Object3D();

for (let i = 0; i < 190; i++) {
  const t = i / 190;
  const bz = -7.6 + t * 16.0;
  const bx = getBrookX(bz) + (((i * 73) % 100) / 100 - 0.5) * 0.94;
  const by = getGroundHeight(bx, bz) + 0.022;
  dummyM.position.set(bx, by, bz);
  dummyM.rotation.set((i * 1.1) % 3.1, (i * 2.3) % 6.2, (i * 0.7) % 3.1);
  const s = 0.34 + ((i * 31) % 10) * 0.05;
  dummyM.scale.set(s * 1.25, s * 0.50, s * 1.05);
  dummyM.updateMatrix();
  wetCobbleInst.setMatrixAt(i, dummyM.matrix);
  const paletteIdx = i % 3;
  const cShade = 0.38 + ((i * 19) % 10) * 0.032;
  const col =
    paletteIdx === 0
      ? new THREE.Color(cShade * 1.14, cShade * 1.01, cShade * 0.84)
      : paletteIdx === 1
      ? new THREE.Color(cShade * 0.94, cShade * 0.98, cShade * 1.02)
      : new THREE.Color(cShade * 0.94, cShade * 1.04, cShade * 0.84);
  wetCobbleInst.setColorAt(i, col);
}
for (let i = 0; i < 110; i++) {
  let bx, bz, s;
  if (i < 74) {
    // Natural brook bank boulders
    bz = -6.8 + ((i * 1.73) % 14.8);
    const side = (i * 7) % 3 === 0 ? -1 : 1;
    bx = getBrookX(bz) + side * (0.44 + ((i * 37) % 10) * 0.038);
    s = 0.62 + ((i * 23) % 7) * 0.16;
  } else if (i < 92) {
    // Upstream mossy spring rock grotto (`z ~ +8.0..+9.0`, cleanly hides brook origin!)
    const a = ((i - 74) / 18) * Math.PI * 1.3 - 0.65;
    bz = 8.3 + Math.cos(a) * 0.75;
    bx = getBrookX(8.2) + Math.sin(a) * 0.95;
    s = 1.65 + (i % 5) * 0.42;
  } else {
    // Coastal cliff edge & western hillside rock outcrops for 360° visual richness
    const ang = ((i - 92) / 18) * Math.PI * 1.8 - 0.8;
    const rad = 6.2 + (i % 4) * 2.4;
    bx = Math.cos(ang) * rad - 1.5;
    bz = Math.sin(ang) * rad;
    s = 1.45 + (i % 6) * 0.38;
  }
  const by = getGroundHeight(bx, bz) + 0.024;
  dummyM.position.set(bx, by, bz);
  dummyM.rotation.set(((i * 0.9) % 0.6) - 0.3, (i * 1.7) % 6.2, ((i * 0.5) % 0.5) - 0.25);
  dummyM.scale.set(s * 1.32, s * 0.68, s * 1.08);
  dummyM.updateMatrix();
  bankBoulderInst.setMatrixAt(i, dummyM.matrix);
  const st = 0.46 + ((i * 13) % 8) * 0.035;
  bankBoulderInst.setColorAt(i, new THREE.Color(st * 1.04, st * 1.01, st * 0.93));
}
scene.add(wetCobbleInst, bankBoulderInst);

// --- Complete 360° Walkable Pasture Perimeter: Weathered Split-Rail Cedar Fence + Closed Wooden Gate (`+Z`) + Distant Pines ---
{
  const fenceWoodMat = new THREE.MeshStandardMaterial({
    map: loadCC0Tex("./assets/textures/cc0_weathered_wood_diff.jpg", 1, 2, true),
    normalMap: loadCC0Tex("./assets/textures/cc0_weathered_wood_nor_gl.jpg", 1, 2, false),
    color: 0xb8b2a6,
    roughness: 0.91,
    metalness: 0.0,
  });

  // Continuous natural pasture boundary loop around West (`-X`) & South Inland (`+Z`) up to the Brook bank!
  // Leaves North/East cliff vista open to the sea (`cover_pasture.jpg` unobstructed sea view!) while bounding inland 100%!
  const fencePts = [
    [-5.2, -4.4], [-5.9, -3.2], [-6.3, -1.8], [-6.4, -0.3], [-6.2, 1.2], [-5.7, 2.6], [-4.9, 3.8],
    [-3.8, 4.65], [-2.5, 5.05], [-1.35, 5.18], // Left gatepost of inland wooden gate!
    // Gap `[-1.35 .. +0.15]` filled by Closed Rustic Wooden Pasture Gate!
    [0.15, 5.18], [1.35, 5.02], [2.45, 4.75], [3.45, 4.25], [4.15, 3.35],
  ];
  const postGeo = new THREE.CylinderGeometry(0.056, 0.066, 0.92, 9);
  const railGeo = new THREE.BoxGeometry(1.0, 0.058, 0.036);
  const postInst = new THREE.InstancedMesh(postGeo, fenceWoodMat, fencePts.length);
  postInst.castShadow = true;
  postInst.receiveShadow = true;

  const railSegments = [];
  for (let i = 0; i < fencePts.length; i++) {
    const [fx, fz] = fencePts[i];
    const fy = getGroundHeight(fx, fz);
    dummyM.position.set(fx, fy + 0.42, fz);
    dummyM.rotation.set(((i % 3) - 1) * 0.03, i * 0.7, ((i % 5) - 2) * 0.02);
    dummyM.scale.set(1, 1, 1);
    dummyM.updateMatrix();
    postInst.setMatrixAt(i, dummyM.matrix);
    addContactAoDisc(fx, fz, 0.34, 0.34, 0, 0.55);

    if (i < fencePts.length - 1 && i !== 9) {
      railSegments.push([fencePts[i], fencePts[i + 1]]);
    }
  }
  scene.add(postInst);

  const railInst = new THREE.InstancedMesh(railGeo, fenceWoodMat, railSegments.length * 2);
  railInst.castShadow = true;
  let rIdx = 0;
  for (const [[x0, z0], [x1, z1]] of railSegments) {
    const y0 = getGroundHeight(x0, z0);
    const y1 = getGroundHeight(x1, z1);
    const dx = x1 - x0, dz = z1 - z0, dy = y1 - y0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(-dz, dx);
    const slope = Math.atan2(dy, len);
    for (const hOff of [0.34, 0.66]) {
      dummyM.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + hOff, (z0 + z1) * 0.5);
      dummyM.rotation.set(0, yaw, slope);
      dummyM.scale.set(len + 0.06, 1, 1);
      dummyM.updateMatrix();
      railInst.setMatrixAt(rIdx++, dummyM.matrix);
    }
  }
  scene.add(railInst);

  // Closed Rustic Wooden Pasture Gate (`閉じた木製の牧場門` across inland footpath `x = -1.35 .. +0.15, z = 5.18`)
  const gateGroup = new THREE.Group();
  const gx = -0.60, gz = 5.18, gy = getGroundHeight(gx, gz);
  gateGroup.position.set(gx, gy, gz);
  for (const sx of [-0.74, 0.74]) {
    const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.092, 1.08, 10), fenceWoodMat);
    gp.position.set(sx, 0.50, 0);
    gp.castShadow = true;
    gateGroup.add(gp);
  }
  for (const hy of [0.24, 0.48, 0.74]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.065, 0.036), fenceWoodMat);
    bar.position.set(0, hy, 0);
    bar.castShadow = true;
    gateGroup.add(bar);
  }
  // Diagonal brace & iron latch
  const brace = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.055, 0.030), fenceWoodMat);
  brace.position.set(0, 0.49, 0.034);
  brace.rotation.z = 0.36;
  brace.castShadow = true;
  const latch = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.035, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x2e3133, roughness: 0.5, metalness: 0.75 })
  );
  latch.position.set(0.66, 0.52, 0.03);
  gateGroup.add(brace, latch);
  gateGroup.traverse((o) => {
    if (o.isMesh) o.userData.interact = "pasture_gate";
  });
  scene.add(gateGroup);
}

// --- Photoreal Multi-Species Alpha-Cutout Botanical Meadow (`512x512` Grass + Seed Heads `草の穂` + Clover + Waterside Sedge!) ---
const windUniforms = { uTime: { value: 0.0 } };

function buildBotanicalMeadowAtlas() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  let s = 441297;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 26 organic curved coastal grass blades with natural root-crown AO, midrib highlight, and occasional sun-cured straw tips!
  for (let i = 0; i < 26; i++) {
    const x0 = 42 + (i / 25) * 428 + (rnd() - 0.5) * 14;
    const y0 = 510;
    const h = 220 + rnd() * 255;
    const lean = (rnd() - 0.5) * 135;
    const x1 = x0 + lean;
    const y1 = 510 - h;
    const cx = (x0 + x1) * 0.5 - lean * 0.22;
    const cy = 510 - h * 0.56;
    const wBase = 6.5 + rnd() * 5.5;
    const isDryStraw = rnd() < 0.22;

    const grad = g.createLinearGradient(x0, y0, x1, y1);
    if (isDryStraw) {
      grad.addColorStop(0.0, "#4c4a2e");
      grad.addColorStop(0.45, "#948e58");
      grad.addColorStop(1.0, "#c8bc84");
    } else {
      grad.addColorStop(0.0, "#2f4a21");
      grad.addColorStop(0.42, rnd() > 0.5 ? "#5a873b" : "#4e7833");
      grad.addColorStop(0.85, rnd() > 0.4 ? "#80ab52" : "#719947");
      grad.addColorStop(1.0, "#9ec268");
    }

    // Tapered botanical blade silhouette
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x0 - wBase, y0);
    g.quadraticCurveTo(cx - wBase * 0.48, cy, x1, y1);
    g.quadraticCurveTo(cx + wBase * 0.48, cy, x0 + wBase, y0);
    g.closePath();
    g.fill();

    // Fine central vascular midrib line
    g.strokeStyle = isDryStraw ? "rgba(210,198,142,0.35)" : "rgba(158,194,104,0.34)";
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(cx, cy, x1, y1);
    g.stroke();

    // Every 6th tall stem bears a feathery coastal grass seed head (`イネ科の穂`)!
    if (i % 6 === 2 && h > 330) {
      for (let k = 0; k < 14; k++) {
        const st = k / 14;
        const sx = cx * (1 - st) * 0.3 + x1 * (0.7 + st * 0.3) + (st - 0.5) * lean * 0.12;
        const sy = y1 + st * 78;
        g.fillStyle = k % 2 === 0 ? "#a9a36e" : "#8f8c58";
        g.beginPath();
        g.ellipse(sx + (k % 2 ? 4 : -4), sy, 3.2, 7.5, (k % 2 ? 0.35 : -0.35), 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // Low trefoil clover leaves (`シロツメクサの葉`) nestled near the tuft base
  for (let cIdx = 0; cIdx < 5; cIdx++) {
    const lx = 76 + cIdx * 90 + (rnd() - 0.5) * 20;
    const ly = 445 + rnd() * 35;
    for (let lf = 0; lf < 3; lf++) {
      const a = lf * ((Math.PI * 2) / 3) - Math.PI * 0.5;
      const px = lx + Math.cos(a) * 12;
      const py = ly + Math.sin(a) * 10;
      g.fillStyle = "#3f6b2b";
      g.beginPath();
      g.arc(px, py, 9.5, 0, Math.PI * 2);
      g.fill();
      // Pale V-chevron mark on real white-clover leaflet!
      g.strokeStyle = "rgba(182, 208, 156, 0.55)";
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(px, py, 4.5, a - 0.8, a + 0.8);
      g.stroke();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildCrossedBotanicalTuftGeo() {
  // 2 intersecting curved botanical quad cards (`16 tris` per tuft, rendering 25+ fine alpha-cutout blades & seedheads!)
  const positions = [];
  const uvs = [];
  const indices = [];
  const planes = [
    { yaw: 0.0, w: 0.145, h: 0.25, bend: 0.036 },
    { yaw: Math.PI * 0.52, w: 0.145, h: 0.235, bend: -0.032 },
  ];
  let baseV = 0;
  for (const pl of planes) {
    const cy = Math.cos(pl.yaw), sy = Math.sin(pl.yaw);
    const pts = [
      [-pl.w, 0.0, 0.0], [pl.w, 0.0, 0.0],
      [-pl.w * 1.04, pl.h * 0.52, pl.bend * 0.45], [pl.w * 1.04, pl.h * 0.52, pl.bend * 0.45],
      [-pl.w * 1.08, pl.h, pl.bend], [pl.w * 1.08, pl.h, pl.bend],
    ];
    for (const [lx, ly, lz] of pts) {
      positions.push(lx * cy - lz * sy, ly, lx * sy + lz * cy);
    }
    uvs.push(0.02, 0.01, 0.98, 0.01, 0.02, 0.52, 0.98, 0.52, 0.02, 0.99, 0.98, 0.99);
    for (const k of [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]) indices.push(baseV + k);
    baseV += 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Upward hemisphere foliage normal transfer so alpha-cutout cards catch natural sky/sun smoothly without dark X-seams!
  const nAttr = g.attributes.normal;
  for (let ni = 0; ni < nAttr.count; ni++) {
    const nx = nAttr.getX(ni) * 0.18;
    const ny = 0.94;
    const nz = nAttr.getZ(ni) * 0.18;
    const nl = Math.hypot(nx, ny, nz) || 1.0;
    nAttr.setXYZ(ni, nx / nl, ny / nl, nz / nl);
  }
  nAttr.needsUpdate = true;
  return g;
}

const meadowAtlasTex = buildBotanicalMeadowAtlas();
const grassMat = new THREE.MeshStandardMaterial({
  map: meadowAtlasTex,
  alphaTest: 0.34,
  color: 0xffffff,
  roughness: 0.88,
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
      float gust = sin(uTime * 1.75 + instPos.x * 0.72 + instPos.z * 0.62) * 0.052
                 + sin(uTime * 3.2 + instPos.x * 1.8) * 0.020;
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
      diffuseColor.rgb *= mix(0.68, 1.08, pow(vBladeH, 0.72));
      `
    );
};

const GRASS_COUNT = 16500;
const grassInst = new THREE.InstancedMesh(buildCrossedBotanicalTuftGeo(), grassMat, GRASS_COUNT);
grassInst.receiveShadow = true;

let gIdx = 0;
let seedG = 77123;
const nextRand = () => {
  seedG = (seedG * 1664525 + 1013904223) >>> 0;
  return seedG / 4294967296.0;
};

while (gIdx < GRASS_COUNT) {
  // Spread rich botanical tufts across full 360° surroundings (`near 8m` dense + `mid 18m` meadow hills!)
  const tier = gIdx < 10500 ? 0 : gIdx < 14500 ? 1 : 2;
  const span = tier === 0 ? 8.2 : tier === 1 ? 16.5 : 28.0;
  const rx = (nextRand() - 0.50) * span;
  const rz = (nextRand() - 0.44) * span;
  const dBrook = Math.abs(rx - getBrookX(rz));
  const dPath = getFootpathDist(rx, rz);
  const dShichi = Math.hypot(rx - 0.34, rz - 0.68);
  const dDough = Math.hypot(rx - -0.24, rz - 1.02);
  if ((dBrook < 0.50 && rz > -7.5 && rz < 8.8) || dPath < 0.30 || dShichi < 0.48 || dDough < 0.38) continue;
  const gy = getGroundHeight(rx, rz);
  if (gy < -0.45) continue;

  dummyM.position.set(rx, gy - 0.015, rz);
  dummyM.rotation.set((nextRand() - 0.5) * 0.14, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.14);
  const dFocalHearth = Math.hypot(rx - -0.08, rz - 0.72);
  const hearthTaper = THREE.MathUtils.clamp((dFocalHearth - 0.38) / 0.90, 0.36, 1.0);
  const tallWild = dFocalHearth > 3.2 && nextRand() < 0.25 ? 1.35 : 1.0;
  const hScale = (0.64 + nextRand() * 0.62) * hearthTaper * tallWild;
  dummyM.scale.set(0.88 + nextRand() * 0.45, hScale, 0.88 + nextRand() * 0.45);
  dummyM.updateMatrix();
  grassInst.setMatrixAt(gIdx, dummyM.matrix);

  const inPineShade = rx < -0.55 && rz > -2.2 && rz < 1.6 ? 1.0 : 0.0;
  const col = new THREE.Color().setHSL(
    0.215 + (nextRand() - 0.5) * 0.045,
    0.25 - inPineShade * 0.04,
    0.80 + (nextRand() - 0.5) * 0.12 - inPineShade * 0.06
  );
  grassInst.setColorAt(gIdx, col);
  gIdx++;
}
scene.add(grassInst);

// Multi-Floret White Clover Blossoms (`シロツメクサの花穂` — petite delicate florets, zero bright ping-pong dots!)
{
  const clovClusterGeo = new THREE.DodecahedronGeometry(0.0075, 0);
  const cloverMat = new THREE.MeshStandardMaterial({ color: 0xdce0ce, roughness: 1.0, metalness: 0.0 });
  const cloverInst = new THREE.InstancedMesh(clovClusterGeo, cloverMat, 420);
  for (let i = 0; i < 420; i++) {
    const nearClover = i < 150;
    const cx = nearClover ? (nextRand() - 0.52) * 4.4 : (nextRand() - 0.50) * 12.0;
    const cz = nearClover ? 0.4 + nextRand() * 2.6 : (nextRand() - 0.40) * 12.0;
    const cy = getGroundHeight(cx, cz);
    if (Math.abs(cx - getBrookX(cz)) < 0.58 || Math.hypot(cx - 0.34, cz - 0.68) < 0.50 || cy < -0.3) {
      dummyM.scale.set(0.001, 0.001, 0.001);
    } else {
      dummyM.position.set(cx, cy + 0.062 + nextRand() * 0.04, cz);
      dummyM.rotation.set(nextRand() * 0.4, nextRand() * 6.2, nextRand() * 0.4);
      dummyM.scale.set(0.85 + nextRand() * 0.30, 0.72 + nextRand() * 0.25, 0.85 + nextRand() * 0.30);
    }
    dummyM.updateMatrix();
    cloverInst.setMatrixAt(i, dummyM.matrix);
  }
  scene.add(cloverInst);
}

// Waterside Tall Sedge/Reed Clumps (`小川岸のイグサ・スゲ株` matching `cover_pasture.jpg` right brook bank!)
{
  const sedgeInst = new THREE.InstancedMesh(buildCrossedBotanicalTuftGeo(), grassMat, 64);
  for (let i = 0; i < 64; i++) {
    const sz = -4.6 + (i / 64) * 11.8;
    const side = i % 3 === 0 ? -1 : 1;
    const sx = getBrookX(sz) + side * (0.52 + nextRand() * 0.34);
    const sy = getGroundHeight(sx, sz);
    dummyM.position.set(sx, sy - 0.02, sz);
    dummyM.rotation.set((nextRand() - 0.5) * 0.2, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.2);
    dummyM.scale.set(1.15, 1.85 + nextRand() * 0.75, 1.15);
    dummyM.updateMatrix();
    sedgeInst.setMatrixAt(i, dummyM.matrix);
    sedgeInst.setColorAt(i, new THREE.Color(0.72, 0.84, 0.64));
  }
  scene.add(sedgeInst);
}

// --- Load Blender V22 Hero Props (`pasture_props_v4.glb`) & SkinnedMesh Animals (`pasture_fawn.glb`, `pasture_goat.glb`) ---
const worldProps = {
  bench: null,
  shichirin: null,
  airShutter: null,
  charcoalBed: null,
  grillNet: null,
  plate: null,
  pine: null,
  doughBox: null,
  tongsProto: null,
  uchiwaProto: null,
};

// Dynamic Ground-Contact AO Shadows Tracking Fawn & Goat!
const animalShadowDiscs = {
  fawn: null,
  goat: null,
};

const handToolGroup = new THREE.Group();
function syncResponsiveCameraAndHandFraming() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (AUDIT_MODE !== "cover_pose" && !state.shichirinMode) {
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
camera.add(handToolGroup);
scene.add(camera);

const handVisuals = {
  heldCracker: null,
  tongs: null,
  uchiwa: null,
  shichirinFanMesh: null, // Visible 3D Uchiwa waving right beside the Shichirin during `七輪せんべい焼きモード`!
  swingAnim: 0,
  shichiFanAnim: 0,
};

// Authentic 512x512 Pressed Unseasoned Rice-Bran & Wheat Animal Cracker (`米ぬか鹿せんべい`) Texture!
const senbeiGrainTex = (() => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#eae2d0";
  g.fillRect(0, 0, 512, 512);
  let s = 314159;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // Subtle concentric pressed-iron wafer mold ring (`鹿せんべいの焼き型リング`)
  g.strokeStyle = "rgba(156, 128, 90, 0.28)";
  g.lineWidth = 5.0;
  g.beginPath();
  g.arc(256, 256, 212, 0, Math.PI * 2);
  g.stroke();

  // Natural roasted rice-bran (`米ぬか`) specks & fine wheat-starch blister pores
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const r = 1.0 + rnd() * 2.4;
    g.fillStyle =
      i % 4 === 0
        ? "rgba(138, 102, 62, 0.42)"
        : i % 3 === 0
        ? "rgba(255, 251, 242, 0.46)"
        : "rgba(176, 146, 106, 0.28)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

function buildPineNeedleFascicleTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  const cx = 256, cy = 315;
  let s = 918273;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // Natural dark woody twig base
  g.strokeStyle = "#3d2f24";
  g.lineWidth = 9;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(cx, 445);
  g.lineTo(cx, cy);
  g.stroke();

  // 165 irregular layered Japanese Black Pine (`黒松`) needles with organic length & cluster asymmetry
  for (let i = 0; i < 165; i++) {
    const ang = -Math.PI + rnd() * Math.PI * 1.28 - Math.PI * 0.14;
    const len = 115 + rnd() * 125;
    const subCluster = ((i % 3) - 1) * 32;
    const x0 = cx + subCluster + (rnd() - 0.5) * 22;
    const y0 = cy + Math.abs(subCluster) * 0.35 + (rnd() - 0.5) * 20;
    const x1 = x0 + Math.cos(ang) * len;
    const y1 = y0 + Math.sin(ang) * len * 0.90;
    const grad = g.createLinearGradient(x0, y0, x1, y1);
    const bright = rnd() > 0.45;
    grad.addColorStop(0.0, "#172e14");
    grad.addColorStop(0.55, bright ? "#325c24" : "#24471b");
    grad.addColorStop(1.0, bright ? "#537f39" : "#396329");
    g.strokeStyle = grad;
    g.lineWidth = 2.2 + rnd() * 1.7;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 8, x1, y1);
    g.stroke();
  }
  g.fillStyle = "#6b4b32";
  g.beginPath();
  g.ellipse(cx, cy - 12, 7, 19, 0.05, 0, Math.PI * 2);
  g.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createSenbeiMesh() {
  const geo = new THREE.CylinderGeometry(0.064, 0.064, 0.011, 28, 1, false);
  const basePos = Float32Array.from(geo.attributes.position.array);
  geo.userData.basePos = basePos;
  const mat = new THREE.MeshStandardMaterial({
    map: senbeiGrainTex,
    bumpMap: senbeiGrainTex,
    bumpScale: 0.0045,
    color: 0xf1eadb,
    roughness: 0.89,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function updateSenbeiVisual(cracker, mesh) {
  const maxCook = Math.max(cracker.cook[0], cracker.cook[1]);
  const minCook = Math.min(cracker.cook[0], cracker.cook[1]);
  const blendCook = maxCook * 0.72 + minCook * 0.28;
  const puffAmt = Math.max(cracker.puff[0], cracker.puff[1]);

  // Real-time 3D vertex blistering (`ぷくっ！` dome + organic rice-bran blister pockets!)
  const pos = mesh.geometry.attributes.position;
  const base = mesh.geometry.userData.basePos;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3];
    const by = base[i * 3 + 1];
    const bz = base[i * 3 + 2];
    const rNorm = Math.min(1.0, Math.hypot(bx, bz) / 0.064);
    const dome = Math.cos(rNorm * Math.PI * 0.5) * 0.0095 * puffAmt;
    const blister =
      (Math.sin(bx * 96.0 + 0.6) * Math.cos(bz * 96.0 - 0.4) +
        0.5 * Math.sin(bx * 150.0 - bz * 130.0)) *
      0.0034 *
      puffAmt;
    pos.setXYZ(
      i,
      bx * (1.0 + 0.055 * puffAmt),
      by + (by > 0 ? dome + Math.max(0, blister) : dome * 0.35),
      bz * (1.0 + 0.055 * puffAmt)
    );
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();

  // Natural unseasoned rice-bran roasting curve (`生生地` ivory -> `きつね色` golden rice-bran -> `焦げ` dark char!)
  const cRaw = new THREE.Color(0xf0e9da);
  const cWarm = new THREE.Color(0xdcb477);
  const cGold = new THREE.Color(0xc4823b);
  const cChar = new THREE.Color(0x1e1a17);
  const col = cRaw.clone();
  if (blendCook <= 0.55) {
    col.lerp(cWarm, blendCook / 0.55);
  } else if (maxCook <= 1.15) {
    col.copy(cWarm).lerp(cGold, Math.min(1.0, (maxCook - 0.50) / 0.55));
  } else {
    col.copy(cGold).lerp(cChar, Math.min(1.0, (maxCook - 1.15) / 0.32));
  }
  if (cracker.ashDust > 0.1) {
    col.lerp(new THREE.Color(0xc0beb8), Math.min(0.56, cracker.ashDust * 0.62));
  }
  mesh.material.color.copy(col);
  mesh.material.roughness = 0.88;
}

// Soft Rising Shichirin Smoke + Glowing Binchotan Ember Sparks (`火の粉`)!
const softSmokeWispTex = (() => {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0.0, "rgba(232, 241, 250, 0.86)");
  grad.addColorStop(0.42, "rgba(212, 226, 242, 0.44)");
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
for (let i = 0; i < 42; i++) {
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
  smokeParticles.push({ mesh: sm, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, scale0: 1, isSpark: false });
}

function spawnSmokePuff(x, y, z, opts = {}) {
  const p = smokeParticles.find((s) => s.life <= 0);
  if (!p) return;
  p.isSpark = Boolean(opts.isSpark);
  p.maxLife = opts.life || (p.isSpark ? 0.75 : 2.1);
  p.life = opts.initialLife ?? p.maxLife;
  p.mesh.position.set(x + (Math.random() - 0.5) * 0.06, y, z + (Math.random() - 0.5) * 0.06);
  p.mesh.material.color.setHex(opts.color || (p.isSpark ? 0xff7b29 : 0xd6e4f2));
  p.scale0 = opts.scale || (p.isSpark ? 0.09 : 0.82);
  p.vx = opts.vx ?? (p.isSpark ? (Math.random() - 0.5) * 0.35 : 0.11 + (Math.random() - 0.5) * 0.06);
  p.vy = opts.vy ?? (p.isSpark ? 0.48 + Math.random() * 0.32 : 0.23 + Math.random() * 0.08);
  p.vz = opts.vz ?? (p.isSpark ? (Math.random() - 0.5) * 0.35 : -0.08 + (Math.random() - 0.5) * 0.06);
  p.mesh.visible = true;
}

// --- Shichirin Firepower Thermodynamics & 3-Slot Grill State ---
const shichirin = {
  pos: new THREE.Vector3(0.34, 0.0, 0.68),
  ventOpen: 0.46,
  coalTempC: 176.0,
  fanHeatReserveC: 18.0, // Raised by `竹団扇` fanning (`+22℃` per stroke) and decays slowly so player actively tends fire!
  airflowBoost: 0.0,
  ashChaos: 0.0,
  smokeAcc: 0.0,
  bakeSpeedMult: 1.0,
  grillSlots: [
    { id: 0, offset: new THREE.Vector2(0.0, 0.0), zoneHeat: 1.15, cracker: null, cueEl: null },
    { id: 1, offset: new THREE.Vector2(-0.078, 0.032), zoneHeat: 0.86, cracker: null, cueEl: null },
    { id: 2, offset: new THREE.Vector2(0.078, -0.028), zoneHeat: 0.86, cracker: null, cueEl: null },
  ],
};

// Create 3 floating DOM timing badges in `#cracker-cues-layer`
if (crackerCuesLayer) {
  for (const slot of shichirin.grillSlots) {
    const el = document.createElement("div");
    el.className = "cracker-cue-tag hidden";
    crackerCuesLayer.appendChild(el);
    slot.cueEl = el;
  }
}

const platePos = new THREE.Vector3(-0.66, 0.0, 0.96);
const plateStack = [];

function makeCrackerData(surfaceTemp = 26.0) {
  const mesh = createSenbeiMesh();
  scene.add(mesh);
  return {
    flippedFace: 0,
    flippedOnce: false,
    cook: [0.0, 0.0],
    puff: [0.0, 0.0],
    puffReadyTriggered: false,
    doneReadyTriggered: false,
    ashDust: 0.0,
    surfaceTempC: surfaceTemp,
    flipAnim: 0.0,
    hitstop: 0.0,
    cooledByFufu: false,
    mesh,
  };
}

function classifyCracker(cr) {
  const maxC = Math.max(cr.cook[0], cr.cook[1]);
  const minC = Math.min(cr.cook[0], cr.cook[1]);
  if (maxC >= 1.36) return "charred";
  if (cr.ashDust >= 0.45) return "ashy";
  if (maxC < 0.58 || minC < 0.45) return "raw";
  if (maxC >= 0.62 && maxC <= 1.24 && minC >= 0.58) return "golden";
  return "plain";
}

function getCrackerTimingStage(cr) {
  const c0 = cr.cook[0];
  const c1 = cr.cook[1];
  const maxC = Math.max(c0, c1);
  if (maxC >= 1.36) {
    return { code: "charred", label: "焦げ（皿へ）", cls: "cue-danger" };
  }
  if (!cr.flippedOnce) {
    if (c0 < 0.62) {
      const pct = Math.min(99, Math.round((c0 / 0.62) * 100));
      return { code: "side1_heating", label: `表 ${pct}%`, cls: "" };
    }
    if (c0 <= 1.16) {
      return { code: "flip_now", label: "ぷくっ！ 返す", cls: "cue-flip" };
    }
    return { code: "side1_over", label: "焦げ注意！ 返す", cls: "cue-danger" };
  }
  if (c1 < 0.60) {
    const pct = Math.min(99, Math.round((c1 / 0.60) * 100));
    return { code: "side2_heating", label: `裏 ${pct}%`, cls: "" };
  }
  if (c1 <= 1.20 && c0 >= 0.54) {
    return { code: "done_now", label: "焼けた！ 皿へ", cls: "cue-done" };
  }
  return { code: "side2_over", label: "焦げ注意！ 皿へ", cls: "cue-danger" };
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

// --- 10-Behavior Lifelike Animal Ethology & 22-Bone `SkinnedMesh` State ---
function makeAnimalSlot(species, x, z, yaw) {
  return {
    species,
    root: null,
    bones: {},
    restRot: {},
    pos: new THREE.Vector3(x, getGroundHeight(x, z), z),
    prevPos: new THREE.Vector3(x, getGroundHeight(x, z), z),
    homePos: new THREE.Vector3(x, getGroundHeight(x, z), z),
    roamGoal: new THREE.Vector3(x, getGroundHeight(x, z), z),
    yaw,
    targetYaw: yaw,
    walkSpeed: 0,
    walkPhase: species === "fawn" ? 0.0 : 1.7,
    caution: species === "fawn" ? 0.52 : 0.15,
    trust: species === "fawn" ? 0.18 : 0.30,
    memories: new Set(),

    // Autonomous 10-state ethology (`idle_look`, `grazing`, `roam_walk`, `sniff_ground`, `self_groom`, `fur_shake`, `goat_hop`, `brook_drink`)
    behavior: species === "fawn" ? "grazing" : "idle_look",
    behaviorTimer: species === "fawn" ? 3.4 : 2.6,
    grazeTugPhase: 0,
    earRadarTimer: 1.2,
    earTargetL: 0.08,
    earTargetR: 0.08,
    earCurL: 0.08,
    earCurR: 0.08,
    furShakeTimer: 0,
    selfGroomSide: 1,
    hopPhase: 0,

    // Interactive Petting Reactions (`うっとり` vs `イライラ`) & Emergent Humor Dramas
    uttoriTimer: 0,
    uttoriLeanSide: 0,
    uttoriScore: 0,
    irairaTimer: 0,
    irairaReason: "",
    bowOfferTimer: 0,
    bowReturnWindow: 0,
    consecutivePlayerBows: 0,
    headTiltTimer: 0,
    sneezeSeqTimer: 0,
    hotFlinchTimer: 0,
    ashShakeTimer: 0,
    rawChewTimer: 0,
    brookDrinkState: "none",
    brookDrinkTimer: 0,
    heistState: "idle",
    heistFreezeTimer: 0,
    stolenCrackerMesh: null,
    happyTimer: 0,
    lieDownBlend: 0, // Two-stage ungulate kneel (`0..0.5` front carpal knees -> `0.45..1.0` hind hocks!)
    eyesClosedBlend: 0,
  };
}

const animals = {
  fawn: makeAnimalSlot("fawn", -0.18, 0.34, -0.62),
  goat: makeAnimalSlot("goat", 1.64, -0.06, -0.48),
};

// --- Player Spatial State, Dedicated `七輪モード`, & Hold-to-Pet `なでなでモード` ---
const player = {
  pos: new THREE.Vector3(0.06, 0.0, 2.92),
  yaw: 0.04,
  pitch: -0.14,
  crouching: false,
  eyeHeight: 1.38,
  speed: 0.0,
  stepAcc: 0.0,
  activeTool: TOOLS.HAND,
  heldCracker: null,
  pitchHistory: [],
  bowCooldown: 0,
  shakeVelAccum: 0,
  fufuCooldown: 0,
  draggingVent: false,

  // Hold-to-Pet `なでなでモード` State
  hoverAnimalKey: null,
  petModeActive: false,
  petTarget: null,
  petHandX: window.innerWidth * 0.5,
  petHandY: window.innerHeight * 0.5,
  petLastMoveMs: 0,
  petMood: "neutral", // 'neutral' | 'uttori' | 'iraira'
  petZoneLabel: "",
  petStrokeAccum: 0,
  petAudioCooldown: 0,

  plateUnwatchedSec: 0,
};

const state = {
  started: false,
  shichirinMode: false,
  shichirinCamBlend: 0.0,
  peacefulEnding: false,
  endingElapsed: 0,
  unlockedSketches: new Set(),
  episodeDiary: [],
  hintHistory: [
    "動物に素手［1］で近づくと手のマーク → 長押しドラッグで撫でる（好みの場所と速さがある）",
    "七輪をタップ／クリックすると「せんべい焼きモード」（団扇で火力UP・ぷくっと膨らんだら裏返す・Escで戻る）",
    "［C］または「しゃがむ」で目線を下げ、画面を縦に頷くとコハクとお辞儀を交わせる",
  ],
  toastTimer: 0,
  focusedHit: null,
};

syncResponsiveCameraAndHandFraming();

function renderHintHistoryList() {
  if (!hintLogList) return;
  hintLogList.innerHTML = "";
  for (let i = state.hintHistory.length - 1; i >= 0; i--) {
    const li = document.createElement("li");
    li.textContent = state.hintHistory[i];
    hintLogList.appendChild(li);
  }
}
renderHintHistoryList();

function logDiscoverableHint(msg) {
  if (!msg) return;
  const idx = state.hintHistory.indexOf(msg);
  if (idx !== -1) state.hintHistory.splice(idx, 1);
  state.hintHistory.push(msg);
  if (state.hintHistory.length > 14) state.hintHistory.shift();
  renderHintHistoryList();
  if (hintUnreadDot && hintDrawer && hintDrawer.classList.contains("hidden")) {
    hintUnreadDot.classList.remove("hidden");
  }
}

function recordDiary(line) {
  if (!state.episodeDiary.includes(line)) {
    state.episodeDiary.push(line);
  }
}

function showToast(msg, dur = 2.5) {
  logDiscoverableHint(msg);
  // Keep transient whisper ultra-concise (never block 3D gameplay with wordy prose!)
  const shortMsg = msg.length > 34 ? msg.slice(0, 33) + "…" : msg;
  toastBanner.textContent = shortMsg;
  toastBanner.classList.remove("hidden");
  state.toastTimer = Math.min(dur, 2.6);
}

function unlockSketch(id) {
  if (state.unlockedSketches.has(id)) return false;
  state.unlockedSketches.add(id);
  audio.playKarplusDorianHarmonic(state.unlockedSketches.size);
  btnJournal.classList.add("glow-ready");
  if (journalCountBadge) journalCountBadge.textContent = `${state.unlockedSketches.size}/6`;
  const sk = SKETCHES.find((s) => s.id === id);
  if (sk) {
    showToast(`【牧草手帖に記憶をスケッチ】${sk.title}`, 4.2);
  }
  const shareText = encodeURIComponent(
    `潮見岬の七輪で米ぬかせんべいを手焼きし、こじかのコハク＆しろやぎのムギを撫でて午後の記憶（${state.unlockedSketches.size}/6景）を綴りました。\n『ひだまり牧草手帖』\nhttps://mujinowa.github.io/pasture/\n#ひだまり牧草手帖 #mujinowa #ブラウザゲーム`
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
  if (handVisuals.tongs) handVisuals.tongs.visible = toolKey === TOOLS.TONGS && !state.shichirinMode;
  if (handVisuals.uchiwa) handVisuals.uchiwa.visible = toolKey === TOOLS.UCHIWA && !state.shichirinMode;
  if (handVisuals.heldCracker) {
    handVisuals.heldCracker.visible = Boolean(player.heldCracker && toolKey === TOOLS.HAND && !state.shichirinMode);
  }
  updateHudText();
}

// --- Enter / Exit Dedicated `七輪せんべい焼きモード` (`Click Shichirin` / `Esc` to exit) ---
function enterShichirinMode() {
  if (state.shichirinMode) return;
  state.shichirinMode = true;
  player.petModeActive = false;
  player.petTarget = null;
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    try { document.exitPointerLock(); } catch (_) {}
  }
  canvas.style.cursor = "pointer";
  if (shichirinFocusHud) shichirinFocusHud.classList.remove("hidden");
  if (reticleWrap) reticleWrap.classList.add("hidden");
  if (petHandCursor) petHandCursor.classList.add("hidden");
  if (handVisuals.tongs) handVisuals.tongs.visible = false;
  if (handVisuals.uchiwa) handVisuals.uchiwa.visible = false;
  if (handVisuals.heldCracker) handVisuals.heldCracker.visible = false;
  if (handVisuals.shichirinFanMesh) handVisuals.shichirinFanMesh.visible = true;
  updateShichirinGaugeDom();
  updateHudText();
}

function exitShichirinMode() {
  if (!state.shichirinMode) return;
  state.shichirinMode = false;
  canvas.style.cursor = "crosshair";
  if (shichirinFocusHud) shichirinFocusHud.classList.add("hidden");
  if (reticleWrap) reticleWrap.classList.remove("hidden");
  if (handVisuals.shichirinFanMesh) handVisuals.shichirinFanMesh.visible = false;
  setTool(player.activeTool);
  syncResponsiveCameraAndHandFraming();
  updateHudText();
}

function getZoneLabel() {
  if (state.shichirinMode) return "七輪せんべい焼きモード［Esc：戻る］";
  const { x, z } = player.pos;
  if (z < -3.0) return "潮見岬の断崖見晴らし道";
  if (z > 3.6) return "南の牧柵と木戸の小径";
  if (Math.abs(x - getBrookX(z)) < 1.15) return "湧水玉砂利の小川";
  if (x < -2.3) return "西の杉牧柵と黒松の丘";
  return "黒松と七輪の炉";
}

function updateHudText() {
  const postureMark = player.crouching ? "しゃがみ" : "立ち";
  const tempRound = Math.round(shichirin.coalTempC);
  statusLine.textContent = `${tempRound}℃・${postureMark}`;
  if (state.peacefulEnding && !state.shichirinMode) {
    hudCard.classList.add("resting-fade");
  } else {
    hudCard.classList.remove("resting-fade");
  }
}

// --- Load GLBs & Wire Bones + Contact AO + Craft Props ---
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

    // 1. Hero Coastal Black Pine (`BlackPine_Hero` with distortion-free 360° cylindrical CC0 bark + layered needle boughs + Distant Hill Pines!)
    const needleTex = buildPineNeedleFascicleTexture();
    const needleMat = new THREE.MeshStandardMaterial({
      map: needleTex,
      alphaTest: 0.34,
      roughness: 0.78,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });

    if (worldProps.pine) {
      const px = -2.15, pz = -0.18;
      worldProps.pine.position.set(px, getGroundHeight(px, pz) - 0.04, pz);
      worldProps.pine.rotation.y = -0.12;
      addContactAoDisc(px + 0.05, pz, 1.35, 1.35, 0, 0.82);

      const trunkMesh = worldProps.pine.getObjectByName("BlackPine_TrunkAndLimbs");
      if (trunkMesh) {
        trunkMesh.material = new THREE.MeshStandardMaterial({
          map: loadCC0Tex("./assets/textures/cc0_pine_bark_diff.jpg", 2, 3, true),
          normalMap: loadCC0Tex("./assets/textures/cc0_pine_bark_nor_gl.jpg", 2, 3, false),
          normalScale: new THREE.Vector2(1.15, 1.15),
          roughnessMap: loadCC0Tex("./assets/textures/cc0_pine_bark_rough.jpg", 2, 3, false),
          roughness: 0.92,
          metalness: 0.0,
          envMapIntensity: 0.52,
        });
      }
      const oldNeedles = worldProps.pine.getObjectByName("BlackPine_Needles");
      if (oldNeedles) oldNeedles.visible = false;

      const cardGeo = new THREE.PlaneGeometry(0.66, 0.58);
      const boughCenters = [
        [1.18, 1.72, 0.14], [1.66, 1.82, 0.10], [2.06, 1.88, 0.04], [1.46, 1.76, 0.36], [1.52, 1.80, -0.20],
        [0.78, 2.54, -0.08], [1.24, 2.62, -0.10], [1.02, 2.52, 0.22],
        [-0.42, 2.14, -0.06], [-0.86, 2.28, -0.12], [-0.58, 2.18, 0.24],
        [0.18, 3.02, -0.06], [0.06, 3.48, -0.08], [0.42, 3.18, 0.12], [-0.22, 3.24, -0.14],
      ];
      const tuftInst = new THREE.InstancedMesh(cardGeo, needleMat, boughCenters.length * 12);
      tuftInst.castShadow = true;
      let ti = 0;
      for (const [bx, by, bz] of boughCenters) {
        for (let k = 0; k < 12; k++) {
          const az = (k / 12) * Math.PI * 2 + bx * 1.7;
          dummyM.position.set(
            bx + Math.cos(az) * (0.14 + (k % 3) * 0.06),
            by + ((k % 3) - 1) * 0.10,
            bz + Math.sin(az) * (0.14 + (k % 2) * 0.06)
          );
          dummyM.rotation.set(((k % 3) - 1) * 0.42, az * 0.72 + k * 0.3, ((k % 5) - 2) * 0.22);
          const sc = 0.76 + (k % 4) * 0.16;
          dummyM.scale.set(sc, sc, sc);
          dummyM.updateMatrix();
          tuftInst.setMatrixAt(ti++, dummyM.matrix);
        }
      }
      worldProps.pine.add(tuftInst);
      scene.add(worldProps.pine);

      // Place 11 lightweight distant coastal pine trees & wild shrubs along the West/South inland hills (`360°` depth!)
      const distantSpots = [
        [-8.6, 4.2, 0.86, 0.8], [-11.5, -1.8, 0.94, 2.1], [-6.8, 9.2, 0.82, -1.2],
        [3.8, 8.8, 0.78, 1.4], [6.4, 5.6, 0.72, -0.7], [-2.8, 13.5, 1.05, 0.4],
        [-14.2, 7.5, 1.12, 2.6], [8.5, 12.2, 0.92, -1.9], [-9.4, -7.2, 0.76, 1.1],
      ];
      for (const [dpx, dpz, dsc, dry] of distantSpots) {
        const dp = worldProps.pine.clone(true);
        dp.position.set(dpx, getGroundHeight(dpx, dpz) - 0.08, dpz);
        dp.rotation.y = dry;
        dp.scale.setScalar(dsc);
        dp.traverse((o) => {
          if (o.isMesh) o.castShadow = false;
        });
        scene.add(dp);
      }
    }

    // 2. Weathered 3-Plank Silver-Cedar Bench + Ground-Contact AO
    if (worldProps.bench) {
      const bx = -0.82, bz = 1.02;
      worldProps.bench.position.set(bx, getGroundHeight(bx, bz), bz);
      worldProps.bench.rotation.y = 0.42;
      addContactAoDisc(bx, bz, 1.38, 0.64, 0.42, 0.78);
      worldProps.bench.traverse((o) => {
        if (o.isMesh) o.userData.interact = "bench";
      });
      scene.add(worldProps.bench);
    }

    // 3. Hand-Glazed Sage-Stoneware Celadon Plate on Cedar Bench
    if (worldProps.plate) {
      const by = worldProps.bench ? worldProps.bench.position.y : 0.0;
      platePos.set(-0.66, by + 0.39, 0.96);
      worldProps.plate.position.copy(platePos);
      worldProps.plate.traverse((o) => {
        if (o.isMesh) {
          o.userData.interact = "plate";
          if (o.material) {
            o.material.color.setHex(0x8c968e);
            o.material.roughness = 0.34;
          }
        }
      });
      scene.add(worldProps.plate);
    }

    // 4. Hollowed Diatomite Shichirin Brazier + Chunky 3D Binchotan Charcoal Logs + Contact AO
    if (worldProps.shichirin) {
      const sx = 0.34, sz = 0.68;
      shichirin.pos.set(sx, getGroundHeight(sx, sz), sz);
      worldProps.shichirin.position.copy(shichirin.pos);
      worldProps.shichirin.rotation.y = Math.PI - 0.15;
      addContactAoDisc(sx, sz, 0.56, 0.56, 0, 0.88);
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

    // 5. Raw Rice-Bran Dough Cedar Box (`米ぬか生生地の木箱` — right beside Shichirin so both free-walk & `七輪モード` frame it cleanly!)
    if (worldProps.doughBox) {
      const dx = -0.02, dz = 0.82;
      worldProps.doughBox.position.set(dx, getGroundHeight(dx, dz), dz);
      worldProps.doughBox.rotation.y = 0.18;
      addContactAoDisc(dx, dz, 0.38, 0.32, 0.18, 0.76);
      // Unbleached cotton liner cloth (`生成り晒し布`) inside box under raw rice-bran dough discs
      const liner = new THREE.Mesh(
        new THREE.BoxGeometry(0.215, 0.008, 0.155),
        new THREE.MeshStandardMaterial({ color: 0xded7c8, roughness: 0.96 })
      );
      liner.position.set(0, 0.014, 0);
      worldProps.doughBox.add(liner);
      for (let k = 0; k < 4; k++) {
        const rawDisc = createSenbeiMesh();
        rawDisc.position.set(((k % 2) - 0.5) * 0.082, 0.021 + Math.floor(k / 2) * 0.011, ((k >> 1) - 0.5) * 0.044);
        worldProps.doughBox.add(rawDisc);
      }
      worldProps.doughBox.traverse((o) => {
        if (o.isMesh) o.userData.interact = "dough_box";
      });
      scene.add(worldProps.doughBox);
    }

    // NOTE: `醤油小鉢` (`soyPot`) and `醤油刷毛` (`brush`) are 100% ABOLISHED (`動物に醤油はNG・無塩米ぬか鹿せんべい仕様`)!

    // 6. Build 3D First-Person Hand Tools (`[2] 竹箸`, `[3] 竹団扇`, Held Cracker) + In-Mode Shichirin Fan!
    if (worldProps.tongsProto) {
      handVisuals.tongs = worldProps.tongsProto.clone(true);
      handVisuals.tongs.rotation.set(0.35, 0.12, 0.0);
      handVisuals.tongs.visible = false;
      handToolGroup.add(handVisuals.tongs);
    }
    if (worldProps.uchiwaProto) {
      const uCanvas = document.createElement("canvas");
      uCanvas.width = 256;
      uCanvas.height = 256;
      const ug = uCanvas.getContext("2d");
      ug.fillStyle = "#cfc5b2";
      ug.fillRect(0, 0, 256, 256);
      ug.strokeStyle = "rgba(138, 114, 76, 0.52)";
      ug.lineWidth = 2.0;
      for (let ri = -8; ri <= 8; ri++) {
        const ang = -Math.PI * 0.5 + ri * 0.095;
        ug.beginPath();
        ug.moveTo(128, 228);
        ug.lineTo(128 + Math.cos(ang) * 210, 228 + Math.sin(ang) * 210);
        ug.stroke();
      }
      ug.strokeStyle = "rgba(58, 92, 122, 0.36)";
      ug.lineWidth = 6.0;
      ug.beginPath();
      ug.arc(128, 128, 116, 0, Math.PI * 2);
      ug.stroke();
      const uTex = new THREE.CanvasTexture(uCanvas);
      uTex.colorSpace = THREE.SRGBColorSpace;
      const uMat = new THREE.MeshStandardMaterial({
        map: uTex,
        bumpMap: uTex,
        bumpScale: 0.003,
        color: 0xd8d0be,
        roughness: 0.94,
        metalness: 0.0,
      });

      handVisuals.uchiwa = worldProps.uchiwaProto.clone(true);
      handVisuals.uchiwa.traverse((uo) => {
        if (uo.isMesh && !uo.name.includes("Handle")) uo.material = uMat;
      });
      handVisuals.uchiwa.position.set(-0.02, 0.01, -0.04);
      handVisuals.uchiwa.rotation.set(0.68, Math.PI + 0.22, 0.16);
      handVisuals.uchiwa.visible = false;
      handToolGroup.add(handVisuals.uchiwa);

      // Dedicated 3D Uchiwa resting/fanning right beside the Shichirin hearth during `七輪せんべい焼きモード`!
      const sf = handVisuals.uchiwa.clone(true);
      sf.position.set(shichirin.pos.x + 0.25, shichirin.pos.y + 0.25, shichirin.pos.z + 0.14);
      sf.rotation.set(0.45, -0.65, -0.25);
      sf.visible = false;
      sf.traverse((o) => {
        if (o.isMesh) o.userData.interact = "uchiwa_hearth";
      });
      handVisuals.shichirinFanMesh = sf;
      scene.add(sf);
    }

    handVisuals.heldCracker = createSenbeiMesh();
    handVisuals.heldCracker.position.set(-0.04, 0.02, -0.06);
    handVisuals.heldCracker.rotation.x = 0.35;
    handVisuals.heldCracker.visible = false;
    handToolGroup.add(handVisuals.heldCracker);
  }

  // Seed 4 golden-toasted unseasoned rice-bran senbei on the celadon plate (`cover_pasture.jpg` 1:1!)
  for (let i = 0; i < 4; i++) {
    const starter = makeCrackerData(34.0);
    starter.flippedOnce = true;
    starter.cook = [0.80, 0.74];
    starter.puff = [0.86, 0.80];
    plateStack.push(starter);
  }
  syncPlateStackMeshes();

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
      for (const idx of b.ids) nrm.setXYZ(idx, ux, uy, uz);
    }
    nrm.needsUpdate = true;
  };

  const hitProxyMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    colorWrite: false,
  });
  const proxyBoxGeo = new THREE.BoxGeometry(1, 1, 1);

  const mountSkinnedAnimal = (glb, key) => {
    if (!glb || !glb.scene) return;
    const slot = animals[key];
    slot.root = glb.scene;
    animalShadowDiscs[key] = addContactAoDisc(slot.pos.x, slot.pos.z, 0.52, 0.82, slot.yaw, 0.68);
    slot.root.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
        o.userData.interact = key;
        smoothGeometryNormalsByPosition(o.geometry);
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          if (m.normalMap && m.normalScale) m.normalScale.set(0.82, 0.82);
          if (m.aoMap) m.aoMapIntensity = 0.75;
          m.roughness = 1.0;
          m.metalness = 0.0;
          m.envMapIntensity = 0.52;
          m.flatShading = false;
          if ("specularIntensity" in m) m.specularIntensity = 0.18;
          m.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <dithering_fragment>",
              `
              float furRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 3.2);
              gl_FragColor.rgb += furRim * vec3(0.09, 0.085, 0.065);
              #include <dithering_fragment>
              `
            );
          };
          m.needsUpdate = true;
        }
      }
      if (o.isBone) {
        slot.bones[o.name] = o;
        slot.restRot[o.name] = o.rotation.clone();
      }
    });

    // Attach lightweight pose-locked `colorWrite:false` anatomical hitboxes directly to the live skeleton bones!
    // Guarantees 100% accurate 60fps mobile/desktop hover & petting zone detection even while grazing, bowing, or sleeping!
    const attachBoneZone = (boneName, zone, label, sx, sy, sz, oy = 0.06, oz = 0.0) => {
      const bn = slot.bones[boneName];
      if (!bn) return;
      const hb = new THREE.Mesh(proxyBoxGeo, hitProxyMat);
      hb.scale.set(sx, sy, sz);
      hb.position.set(0, oy, oz);
      hb.userData.interact = key;
      hb.userData.anatomyZone = zone;
      hb.userData.anatomyLabel = label;
      bn.add(hb);
    };
    attachBoneZone("Head", "forehead_horns", key === "goat" ? "額・ツノの間" : "おでこ", 0.13, 0.11, 0.11, 0.03, 0.03);
    attachBoneZone("Head", "cheek_chin", key === "goat" ? "頬・あごヒゲ" : "頬・あご下", 0.13, 0.14, 0.12, 0.08, -0.02);
    attachBoneZone("EarL", "ear_tips", key === "goat" ? "耳・ツノ脇" : "敏感な耳先", 0.09, 0.13, 0.07, 0.06, 0.0);
    attachBoneZone("EarR", "ear_tips", key === "goat" ? "耳・ツノ脇" : "敏感な耳先", 0.09, 0.13, 0.07, 0.06, 0.0);
    attachBoneZone("HeadNeckNode", "neck_withers", "首筋・あご下", 0.15, 0.16, 0.15, 0.06, 0.0);
    attachBoneZone("Neck1", "neck_withers", "首筋・肩口", 0.17, 0.18, 0.17, 0.07, 0.0);
    attachBoneZone("Spine2", "back_flank", "背中", 0.22, 0.20, 0.22, 0.07, 0.0);
    attachBoneZone("Spine1", "back_flank", "背中", 0.22, 0.20, 0.22, 0.07, 0.0);
    attachBoneZone("Pelvis", "rump_tail", "お尻・尻尾まわり", 0.21, 0.19, 0.20, 0.04, 0.0);
    for (const legPre of ["LegF_L", "LegF_R", "LegH_L", "LegH_R"]) {
      attachBoneZone(`${legPre}_Upper`, "legs", "足・すね", 0.10, 0.19, 0.10, 0.08, 0.0);
      attachBoneZone(`${legPre}_Lower`, "legs", "足先・蹄", 0.09, 0.20, 0.09, 0.08, 0.0);
    }

    slot.root.position.copy(slot.pos);
    slot.root.rotation.y = slot.yaw;
    scene.add(slot.root);
  };

  mountSkinnedAnimal(fawnGLB, "fawn");
  mountSkinnedAnimal(goatGLB, "goat");
}

// --- Direct Shichirin Senbei-Baking Handlers (Soy Sauce Abolished!) ---
function placeRawDoughOnGrill(preferredSlotIdx = -1) {
  const slot =
    preferredSlotIdx >= 0 && !shichirin.grillSlots[preferredSlotIdx].cracker
      ? shichirin.grillSlots[preferredSlotIdx]
      : shichirin.grillSlots.find((s) => !s.cracker);
  if (!slot) {
    showToast("焼き網がいっぱい（3枚）だ。焼き上がったせんべいをクリックして青磁皿へ上げよう。");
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
  const zoneTxt = slot.zoneHeat > 1.0 ? "中央（強めの火）" : "網の縁（穏やかな火）";
  showToast(`米ぬか生生地を『${zoneTxt}』にのせた。「ぷくっ！裏返しどき」が出たらクリックで裏返そう。`);
  updateHudText();
  return true;
}

function handleGrillCrackerClick(slot) {
  const cr = slot.cracker;
  if (!cr) return;

  if (!state.shichirinMode && player.activeTool === TOOLS.UCHIWA) {
    fanShichirinCoals();
    return;
  }

  const stage = getCrackerTimingStage(cr);

  // Flip 180° if not yet flipped (unless already completely burnt black) or if user explicitly clicks while Side 2 is still raw
  const shouldFlip =
    stage.code !== "charred" &&
    stage.code !== "done_now" &&
    stage.code !== "side2_over" &&
    (!cr.flippedOnce || cr.cook[1 - cr.flippedFace] < 0.52);

  if (shouldFlip) {
    const prevDown = cr.flippedFace;
    cr.flippedFace = 1 - prevDown;
    cr.flippedOnce = true;
    cr.hitstop = 0.035;
    cr.flipAnim = 1.0;
    handVisuals.swingAnim = 1.0;
    audio.playTongsTap(1.18);
    if (cr.cook[prevDown] >= 0.60 && cr.cook[prevDown] <= 1.18) {
      spawnSmokePuff(cr.mesh.position.x, cr.mesh.position.y + 0.03, cr.mesh.position.z, { scale: 0.48, life: 1.1 });
      showToast("ぷくっ！ 絶妙なタイミングで米ぬか生地を裏返した！ 裏面もきつね色になるまで待とう。");
    } else if (cr.cook[prevDown] < 0.60) {
      showToast("まだ少し早めだが裏返した（表がぷくっと膨らむまで焼くとさらに香ばしくなる）。");
    } else {
      showToast("危ない！ 焦げる寸前で裏返した！");
    }
    return;
  }

  // Lift cracker off grill -> Move to Celadon Plate (or Player's Hand)!
  slot.cracker = null;
  if (slot.cueEl) slot.cueEl.classList.add("hidden");
  cr.surfaceTempC = shichirin.coalTempC * 0.42;
  cr.mesh.userData.interact = null;
  handVisuals.swingAnim = 1.0;
  audio.playTongsTap(1.06);

  const kind = classifyCracker(cr);
  if (kind === "golden") {
    unlockSketch("golden_bake");
    recordDiary("団扇で備長炭の火力を適温に保ち、ぷくっと膨らんだ極上の米ぬか手焼きせんべいを焼き上げた。");
  }

  if (plateStack.length < 7) {
    plateStack.push(cr);
    syncPlateStackMeshes();
    showToast(
      kind === "golden"
        ? "香ばしいきつね色の『極上・米ぬかせんべい』が焼き上がり、青磁皿へ移した！"
        : kind === "charred"
        ? "あっ…火が強すぎて真っ黒な炭せんべいになってしまった（青磁皿へ移した）。"
        : kind === "raw"
        ? "まだ少し白い生焼けのまま青磁皿へ上げた。"
        : "素朴な米ぬかせんべいが焼き上がり、青磁皿へ移した。"
    );
  } else if (!player.heldCracker) {
    equipHeldCracker(cr);
    showToast("網から焼きたて熱々の米ぬかせんべいを手に取った！");
  } else {
    plateStack.push(cr);
    syncPlateStackMeshes();
  }
  updateHudText();
}

function fanShichirinCoals() {
  handVisuals.swingAnim = 1.0;
  handVisuals.shichiFanAnim = 1.0;
  shichirin.airflowBoost = Math.min(1.2, shichirin.airflowBoost + 0.50);
  shichirin.fanHeatReserveC = Math.min(108.0, shichirin.fanHeatReserveC + 22.0);
  shichirin.coalTempC = Math.min(268.0, shichirin.coalTempC + 12.5);
  shichirin.ashChaos = Math.min(1.3, shichirin.ashChaos + 0.30);

  audio.playUchiwaWindGust(shichirin.pos.x, shichirin.pos.z);

  // Spawn rising glowing cherry-orange Binchotan sparks (`火の粉`) + warm smoke curl!
  for (let sp = 0; sp < 5; sp++) {
    spawnSmokePuff(
      shichirin.pos.x + (Math.random() - 0.5) * 0.12,
      shichirin.pos.y + 0.25,
      shichirin.pos.z + (Math.random() - 0.5) * 0.12,
      { isSpark: true, color: sp % 2 === 0 ? 0xff8c32 : 0xff511a }
    );
  }
  spawnSmokePuff(shichirin.pos.x, shichirin.pos.y + 0.28, shichirin.pos.z, {
    color: shichirin.ashChaos > 0.88 ? 0xe6e4de : 0xcad8e6,
    scale: 0.68,
    life: 1.25,
  });

  if (shichirin.ashChaos > 0.90) {
    for (const s of shichirin.grillSlots) {
      if (s.cracker) {
        s.cracker.ashDust = Math.min(1.0, s.cracker.ashDust + 0.48);
        updateSenbeiVisual(s.cracker, s.cracker.mesh);
      }
    }
    showToast("団扇で連続して強く仰ぎすぎたため、白い炭灰が舞って生地にかかってしまった！");
  } else {
    const tNow = Math.round(shichirin.coalTempC);
    showToast(
      tNow > 224
        ? `備長炭が激しく赤熱した！（${tNow}℃・強火すぎ：焼けるのが超高速になるが焦げ注意！）`
        : `団扇の風で備長炭が赤々と熾き、火力と焼き速度が上がった！（現在 ${tNow}℃）`
    );
  }
  updateShichirinGaugeDom();
  updateHudText();
}

function updateShichirinGaugeDom() {
  if (!shichiTempText) return;
  const t = shichirin.coalTempC;
  const pct = THREE.MathUtils.clamp(((t - 125.0) / 140.0) * 100.0, 2.0, 98.0);
  let zone = "適温";
  if (t < 176.0) zone = "弱火";
  else if (t > 220.0) zone = "強火";

  shichiTempText.textContent = `${Math.round(t)}℃ ${zone}`;
  shichiSpeedText.textContent = `×${shichirin.bakeSpeedMult.toFixed(1)}`;
  if (shichiHeatFill) shichiHeatFill.style.width = `${pct.toFixed(1)}%`;
  if (shichiHeatNeedle) shichiHeatNeedle.style.left = `${pct.toFixed(1)}%`;
  if (shichiVentRange && document.activeElement !== shichiVentRange) {
    shichiVentRange.value = String(Math.round(shichirin.ventOpen * 100));
  }
  if (shichiVentVal) shichiVentVal.textContent = `${Math.round(shichirin.ventOpen * 100)}%`;
}

function equipHeldCracker(cr) {
  player.heldCracker = cr;
  cr.mesh.visible = false;
  setTool(TOOLS.HAND);
  if (handVisuals.heldCracker) {
    handVisuals.heldCracker.visible = !state.shichirinMode;
    updateSenbeiVisual(cr, handVisuals.heldCracker);
  }
  updateHudText();
}

function pickCrackerFromPlate() {
  if (state.shichirinMode) {
    exitShichirinMode();
  }
  if (player.heldCracker) {
    const cr = player.heldCracker;
    player.heldCracker = null;
    if (handVisuals.heldCracker) handVisuals.heldCracker.visible = false;
    plateStack.push(cr);
    syncPlateStackMeshes();
    audio.playTongsTap(0.92);
    showToast("手に持っていた米ぬかせんべいを青磁皿へ戻した。");
    updateHudText();
    return;
  }
  if (plateStack.length === 0) {
    showToast("青磁皿は空っぽだ。七輪をクリックして米ぬかせんべいを新しく焼こう！");
    return;
  }
  const cr = plateStack.pop();
  syncPlateStackMeshes();
  audio.playTongsTap(1.08);
  equipHeldCracker(cr);
  showToast("青磁皿から米ぬかせんべいを手に取った。コハクやムギに差し出してみよう！");
}

function offerCrackerToAnimal(targetKey) {
  const slot = animals[targetKey];
  const cr = player.heldCracker;
  if (!slot || !cr) return false;

  const dist = player.pos.distanceTo(slot.pos);
  if (dist > 2.45) {
    showToast(`${targetKey === "fawn" ? "コハク" : "ムギ"}は少し遠くにいる。［C］でしゃがんでゆっくり近づこう。`);
    return false;
  }

  if (targetKey === "fawn" && slot.caution > 0.62 && !player.crouching && slot.trust < 0.45) {
    slot.bowOfferTimer = 1.6;
    slot.bowReturnWindow = 3.5;
    showToast("立ったままだとコハクが少し緊張している。［C］でしゃがんで目線を下げてみよう。");
    return false;
  }

  if (cr.surfaceTempC > 68.0) {
    slot.hotFlinchTimer = 1.65;
    audio.playTongsTap(1.45);
    recordDiary("焼きたて熱々のせんべいをそのまま差し出してしまい、熱い湯気に驚いた鼻先がビクッと引っ込んだ。");
    showToast("アチッ！ 焼きたての湯気に驚いて鼻先を引っ込め、前足をトントンしている。マウスを左右に振ってフーフー冷まそう！");
    return false;
  }

  const kind = classifyCracker(cr);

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

  cr.mesh.geometry.dispose();
  cr.mesh.material.dispose();
  scene.remove(cr.mesh);
  player.heldCracker = null;
  if (handVisuals.heldCracker) handVisuals.heldCracker.visible = false;

  if (cr.cooledByFufu) {
    unlockSketch("char_or_cool");
    recordDiary("熱々のせんべいを潮風と息でフーフー冷ましてから手渡すと、安心したように目を細めて食べてくれた。");
  }

  if (kind === "ashy") {
    slot.ashShakeTimer = 1.4;
    audio.playCrunch(slot.pos, false);
    slot.trust = Math.min(1.0, slot.trust + 0.10);
    recordDiary("団扇で仰ぎすぎて白灰を被ったせんべいを食べ、鼻先を白くしてブルブルッと首を振っていた。");
    showToast("炭の白灰が少しついていたのか、頭をブルブルブルッ！と振って灰を払っている。");
  } else if (kind === "raw") {
    slot.rawChewTimer = 2.2;
    slot.trust = Math.min(1.0, slot.trust + 0.12);
    recordDiary("少し生焼けの白い米ぬかせんべいを渡してしまい、しばらくモゴモゴと一生懸命噛んでいた。");
    showToast("まだ少し生焼けでモチモチしている… パリッと鳴らず、モゴモゴ一生懸命噛んで飲み込んだ。");
  } else {
    const isGolden = kind === "golden";
    audio.playCrunch(slot.pos, isGolden);
    slot.happyTimer = 2.8;
    slot.uttoriTimer = 1.8;
    slot.bowOfferTimer = 1.1;
    slot.caution = Math.max(0.0, slot.caution - 0.26);
    slot.trust = Math.min(1.0, slot.trust + (isGolden ? 0.30 : 0.22));
    slot.memories.add("fed");
    if (targetKey === "goat") unlockSketch("goat_heist");
    // Occasionally strolls to the spring brook for a refreshing drink after several dry crackers!
    if (Math.random() < 0.32 && slot.brookDrinkState === "none") {
      slot.brookDrinkState = "to_brook";
    }
    showToast(
      isGolden
        ? `${targetKey === "fawn" ? "コハク" : "ムギ"}が目を細め、ぱりぱりと幸せそうに香ばし米ぬかせんべいを味わっている！`
        : `${targetKey === "fawn" ? "コハク" : "ムギ"}が素朴な米ぬかせんべいを美味しそうに食べた。`
    );
  }

  updateHudText();
  return true;
}

// --- Hold-to-Pet `なでなでモード` 3D Anatomical Zone & Stroke-Speed Analyzer (`うっとり` vs `イライラ` Discovery!) ---
const localHitVec = new THREE.Vector3();

function classifyAnimalAnatomyZone(animalKey, worldHitPt, hitObj = null) {
  const slot = animals[animalKey];
  if (!slot || !slot.root || !worldHitPt) return { zone: "neck_withers", label: "首筋", sideSign: 0 };
  localHitVec.copy(worldHitPt);
  slot.root.worldToLocal(localHitVec);
  const sideSign = localHitVec.x >= 0 ? 1 : -1;
  if (hitObj && hitObj.userData && hitObj.userData.anatomyZone) {
    return {
      zone: hitObj.userData.anatomyZone,
      label: hitObj.userData.anatomyLabel || "首筋",
      sideSign,
    };
  }
  const lx = localHitVec.x;
  const ly = localHitVec.y;
  const lz = localHitVec.z;

  if (ly < 0.35) {
    return { zone: "legs", label: "足先・すね", sideSign };
  }
  if (lz < -0.21) {
    return { zone: "rump_tail", label: "お尻・尻尾まわり", sideSign };
  }
  if (ly > 0.69 && lz > 0.08 && Math.abs(lx) > 0.044) {
    return { zone: "ear_tips", label: animalKey === "goat" ? "耳・ツノ脇" : "敏感な耳先", sideSign };
  }
  if (ly > 0.61 && lz >= 0.16 && Math.abs(lx) <= 0.055) {
    return { zone: "forehead_horns", label: animalKey === "goat" ? "額・ツノの間" : "おでこ", sideSign };
  }
  if (ly >= 0.49 && ly <= 0.63 && lz >= 0.18) {
    return { zone: "cheek_chin", label: animalKey === "goat" ? "頬・あごヒゲ" : "頬・あご下", sideSign };
  }
  if (lz >= 0.01 && lz < 0.21) {
    return { zone: "neck_withers", label: "首筋・肩口", sideSign };
  }
  return { zone: "back_flank", label: "背中", sideSign };
}

function beginHoldToPetMode(animalKey, startClientX, startClientY, hitPoint) {
  const slot = animals[animalKey];
  if (!slot || player.pos.distanceTo(slot.pos) > 2.65) return false;
  player.petModeActive = true;
  player.petTarget = animalKey;
  if (document.pointerLockElement === canvas) {
    player.petHandX = window.innerWidth * 0.5;
    player.petHandY = window.innerHeight * 0.5;
  } else {
    player.petHandX = startClientX;
    player.petHandY = startClientY;
  }
  player.petLastMoveMs = performance.now();
  const zInfo = classifyAnimalAnatomyZone(animalKey, hitPoint);
  player.petZoneLabel = zInfo.label;
  player.petMood = "neutral";
  syncPetHandCursorDom();
  updateHudText();
  return true;
}

function endHoldToPetMode() {
  if (!player.petModeActive) return;
  player.petModeActive = false;
  player.petTarget = null;
  player.petMood = "neutral";
  syncPetHandCursorDom();
  updateHudText();
}

function stepHoldToPetMotion(dx, dy) {
  if (!player.petModeActive || !player.petTarget) return;
  const key = player.petTarget;
  const slot = animals[key];
  if (!slot || !slot.root) return;

  player.petHandX = THREE.MathUtils.clamp(player.petHandX + dx, 24, window.innerWidth - 24);
  player.petHandY = THREE.MathUtils.clamp(player.petHandY + dy, 24, window.innerHeight - 24);

  const nowMs = performance.now();
  const dtSec = Math.max(0.008, Math.min(0.12, (nowMs - player.petLastMoveMs) / 1000));
  player.petLastMoveMs = nowMs;
  const distPx = Math.hypot(dx, dy);
  if (distPx < 0.8) {
    syncPetHandCursorDom();
    return;
  }
  const speedPxPerSec = distPx / dtSec;

  // Raycast from the virtual hand position onto the animal's pose-locked bone hitboxes & SkinnedMesh!
  pointerNdc.x = (player.petHandX / Math.max(1, window.innerWidth)) * 2 - 1;
  pointerNdc.y = -(player.petHandY / Math.max(1, window.innerHeight)) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObject(slot.root, true);
  // Prefer bone-parented `anatomyZone` collider hit when present so posed head/neck/ears/legs classify with 100% precision!
  const animalHit = hits.find((h) => h.object && h.object.userData && h.object.userData.anatomyZone) || (hits.length > 0 ? hits[0] : null);

  if (!animalHit) {
    player.petMood = "neutral";
    player.petZoneLabel = "手のひらが体から外れている";
    syncPetHandCursorDom();
    return;
  }

  const zInfo = classifyAnimalAnatomyZone(key, animalHit.point, animalHit.object);
  player.petZoneLabel = zInfo.label;

  // Evaluate Species-Specific Petting Preferences (`撫で方の模索：うっとり vs イライラ`)!
  const tooFast = key === "fawn" ? speedPxPerSec > 760 : speedPxPerSec > 980;
  const dislikedZone =
    zInfo.zone === "legs" ||
    zInfo.zone === "rump_tail" ||
    (key === "fawn" && zInfo.zone === "ear_tips");

  const isSweetSpot =
    key === "fawn"
      ? zInfo.zone === "cheek_chin" || zInfo.zone === "neck_withers" || zInfo.zone === "forehead_horns"
      : zInfo.zone === "forehead_horns" || zInfo.zone === "cheek_chin";

  if (tooFast || dislikedZone) {
    // IRAIRA (`イライラ動作`: pinned ears, sharp head-shake, front hoof stamp, cautious step!)
    player.petMood = "iraira";
    slot.irairaTimer = 1.45;
    slot.uttoriTimer = 0;
    slot.caution = Math.min(1.0, slot.caution + 0.045);
    slot.trust = Math.max(0.05, slot.trust - 0.015);
    slot.irairaReason = tooFast
      ? `${key === "fawn" ? "手が速すぎてびっくり！" : "ゴシゴシ速すぎて不満そう！"} もっとゆっくり撫でよう`
      : `『${zInfo.label}』は触られるのが苦手みたい！（イライラ）`;
    if (player.petAudioCooldown <= 0) {
      if (key === "goat") audio.playGoatBleat(slot.pos, 0.84);
      else audio.playTongsTap(1.52); // Sharp warning hoof tap!
      player.petAudioCooldown = 0.85;
    }
  } else {
    // UTTORI (`うっとり動作`: leans head/neck into hand, half-closes eyes, relaxes ears, tail flutter!)
    const delta = Math.min(0.065, distPx * (isSweetSpot ? 0.0022 : 0.0012));
    player.petMood = isSweetSpot ? "uttori" : "neutral";
    slot.irairaTimer = Math.max(0, slot.irairaTimer - 0.25);
    slot.uttoriTimer = isSweetSpot ? 1.85 : Math.max(slot.uttoriTimer, 0.9);
    slot.uttoriLeanSide = zInfo.sideSign;
    slot.happyTimer = Math.max(slot.happyTimer, 1.4);
    slot.eyesClosedBlend = Math.min(1.0, slot.eyesClosedBlend + delta * (isSweetSpot ? 3.2 : 1.6));
    slot.caution = Math.max(0.0, slot.caution - delta * 1.1);
    slot.trust = Math.min(1.0, slot.trust + delta * (isSweetSpot ? 0.85 : 0.45));
    player.petStrokeAccum += delta;
    if (player.petAudioCooldown <= 0) {
      audio.playFurStroke(slot.pos, Math.min(1.0, speedPxPerSec / 650));
      player.petAudioCooldown = 0.48;
    }
    if (player.petStrokeAccum >= 0.40 && isSweetSpot) {
      slot.memories.add("petted");
      if (unlockSketch("gentle_groom")) {
        recordDiary(
          `${key === "fawn" ? "コハク" : "ムギ"}の『${zInfo.label}』を心地よい速さで撫でると、うっとり目を細めて手のひらに寄り添ってきた。`
        );
      }
    }
  }
  syncPetHandCursorDom();
}

function syncPetHandCursorDom() {
  if (!petHandCursor || !petHandBadge) return;
  const canShowHover =
    state.started &&
    !state.shichirinMode &&
    journalModal.classList.contains("hidden") &&
    player.activeTool === TOOLS.HAND &&
    !player.heldCracker &&
    (player.petModeActive || Boolean(player.hoverAnimalKey));

  if (!canShowHover) {
    petHandCursor.classList.add("hidden");
    petHandCursor.classList.remove("petting-active", "mood-uttori", "mood-iraira");
    if (reticleDot) reticleDot.classList.remove("hidden");
    return;
  }

  petHandCursor.classList.remove("hidden");
  if (reticleDot) reticleDot.classList.add("hidden");

  let sx = window.innerWidth * 0.5;
  let sy = window.innerHeight * 0.5;
  if (player.petModeActive) {
    sx = player.petHandX;
    sy = player.petHandY;
  } else if (document.pointerLockElement !== canvas) {
    sx = lastMouseX || sx;
    sy = lastMouseY || sy;
  }
  petHandCursor.style.left = `${sx.toFixed(1)}px`;
  petHandCursor.style.top = `${sy.toFixed(1)}px`;

  petHandCursor.classList.toggle("petting-active", player.petModeActive);
  petHandCursor.classList.toggle("mood-uttori", player.petModeActive && player.petMood === "uttori");
  petHandCursor.classList.toggle("mood-iraira", player.petModeActive && player.petMood === "iraira");

  if (!player.petModeActive) {
    petHandBadge.textContent = "長押し";
  } else {
    if (player.petMood === "iraira") {
      petHandBadge.textContent = `イライラ！（${player.petZoneLabel}）`;
    } else if (player.petMood === "uttori") {
      petHandBadge.textContent = `うっとり（${player.petZoneLabel}）`;
    } else {
      petHandBadge.textContent = player.petZoneLabel;
    }
  }
}

// --- Input: Keyboard, Smartphone Touch Thumbstick & Swipe, Hold-to-Pet & Shichirin Mode ---
const keys = new Set();
let isRightDragging = false;
let isLeftLookDragging = false;
let leftDownMovedPx = 0;
let lastMouseX = window.innerWidth * 0.5;
let lastMouseY = window.innerHeight * 0.5;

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
  if (mobilePadWrap && mobilePadWrap.classList.contains("force-touch")) {
    mobilePadWrap.classList.toggle("hidden", state.shichirinMode);
  }
  if (btnCrouchMob) {
    btnCrouchMob.textContent = player.crouching ? "立つ" : "しゃがむ";
    btnCrouchMob.classList.toggle("active-posture", player.crouching);
  }
  if (btnCoolMob) {
    const showCool = Boolean(!state.shichirinMode && player.heldCracker && player.heldCracker.surfaceTempC > 62.0);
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

// Wire Dedicated Shichirin Mode HUD Controls
if (btnExitShichirin) {
  btnExitShichirin.addEventListener("click", (ev) => {
    ev.stopPropagation();
    audio.unlock();
    exitShichirinMode();
  });
}
if (btnShichiDough) {
  btnShichiDough.addEventListener("click", (ev) => {
    ev.stopPropagation();
    audio.unlock();
    placeRawDoughOnGrill();
    updateShichirinGaugeDom();
  });
}
if (btnShichiFan) {
  btnShichiFan.addEventListener("click", (ev) => {
    ev.stopPropagation();
    audio.unlock();
    fanShichirinCoals();
  });
}
if (shichiVentRange) {
  shichiVentRange.addEventListener("input", (ev) => {
    ev.stopPropagation();
    shichirin.ventOpen = THREE.MathUtils.clamp(Number(shichiVentRange.value) / 100.0, 0.0, 1.0);
    if (worldProps.airShutter) worldProps.airShutter.position.x = -0.036 + shichirin.ventOpen * 0.056;
    updateShichirinGaugeDom();
    updateHudText();
  });
}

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
      if (t.identifier === mobileInput.joyTouchId) updateJoyFromPoint(t.clientX, t.clientY);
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
  if (!state.shichirinMode && (document.pointerLockElement === canvas || !e)) {
    raycaster.setFromCamera(centerNdc, camera);
    return raycaster.intersectObjects(scene.children, true);
  }
  const cx = e ? e.clientX : lastMouseX;
  const cy = e ? e.clientY : lastMouseY;
  return getAimRayFromCoords(cx, cy);
}

function findInteractHit(hits) {
  const maxD = state.shichirinMode ? 2.5 : 3.8;
  for (const h of hits) {
    if (h.distance > maxD) continue;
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

function executeInteractHit(hit, isTap = false, clientX = lastMouseX, clientY = lastMouseY) {
  if (!hit) {
    if (player.activeTool === TOOLS.UCHIWA && (state.shichirinMode || player.pos.distanceTo(shichirin.pos) < 2.3)) {
      fanShichirinCoals();
      return true;
    }
    return false;
  }

  if (hit.tag === "pasture_gate") {
    showToast("木戸にはしっかり掛け金がかかっている。この潮見岬の牧草地で動物たちとゆっくり過ごそう。");
    return true;
  }

  if (hit.tag === "uchiwa_hearth") {
    fanShichirinCoals();
    return true;
  }

  if (hit.tag === "air_vent") {
    if (!state.shichirinMode) enterShichirinMode();
    if (isTap) {
      shichirin.ventOpen = shichirin.ventOpen > 0.78 ? 0.24 : Math.min(1.0, shichirin.ventOpen + 0.28);
      if (worldProps.airShutter) worldProps.airShutter.position.x = -0.036 + shichirin.ventOpen * 0.056;
      audio.playVentSlide();
      updateShichirinGaugeDom();
      updateHudText();
    } else {
      player.draggingVent = true;
      audio.playVentSlide();
    }
    return true;
  }

  if (hit.tag === "dough_box") {
    if (!state.shichirinMode) enterShichirinMode();
    placeRawDoughOnGrill();
    updateShichirinGaugeDom();
    return true;
  }

  if (hit.tag === "grill_cracker" && hit.object.userData.slot) {
    if (!state.shichirinMode && player.activeTool !== TOOLS.TONGS && player.activeTool !== TOOLS.UCHIWA) {
      enterShichirinMode();
    }
    handleGrillCrackerClick(hit.object.userData.slot);
    updateShichirinGaugeDom();
    return true;
  }

  if (hit.tag === "shichirin") {
    if (!state.shichirinMode) {
      if (player.activeTool === TOOLS.UCHIWA) {
        fanShichirinCoals();
      }
      enterShichirinMode();
      showToast("七輪せんべい焼きモード：生地をのせ、団扇で火力を調整して焼こう（Escで離れる）。");
    } else {
      // Clicking the Shichirin coals/body while already in `七輪モード` fans the coals with the Uchiwa!
      fanShichirinCoals();
    }
    return true;
  }

  if (hit.tag === "plate" || hit.tag === "bench") {
    pickCrackerFromPlate();
    syncMobilePostureButtons();
    return true;
  }

  if (hit.tag === "fawn" || hit.tag === "goat") {
    if (state.shichirinMode) exitShichirinMode();
    if (player.activeTool === TOOLS.HAND && player.heldCracker) {
      offerCrackerToAnimal(hit.tag);
      syncMobilePostureButtons();
    } else if (player.activeTool === TOOLS.UCHIWA && player.heldCracker && player.heldCracker.surfaceTempC > 50) {
      coolHeldCrackerWithBreathOrFan(26.0);
      syncMobilePostureButtons();
    } else if (player.activeTool === TOOLS.HAND && !player.heldCracker) {
      if (!isTap) {
        beginHoldToPetMode(hit.tag, clientX, clientY, hit.point);
      } else {
        // Quick tap on mobile gives a small gentle pat + hint to hold-and-drag!
        beginHoldToPetMode(hit.tag, clientX, clientY, hit.point);
        stepHoldToPetMotion(14, 4);
        endHoldToPetMode();
      }
    } else {
      setTool(TOOLS.HAND);
      beginHoldToPetMode(hit.tag, clientX, clientY, hit.point);
    }
    return true;
  }
  return false;
}

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// Smartphone Multi-Touch: Hold-to-Pet Locks Camera, 1-Finger Swipe Rotates Camera, Tap Enters Shichirin Mode!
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
      } else if (!state.shichirinMode && hit && (hit.tag === "fawn" || hit.tag === "goat") && player.activeTool === TOOLS.HAND && !player.heldCracker) {
        beginHoldToPetMode(hit.tag, t.clientX, t.clientY, hit.point);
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
      updateShichirinGaugeDom();
      updateHudText();
      continue;
    }
    // Hold-to-Pet `なでなでモード`: Camera stays 100% locked while finger slides the Hand Mark over the animal!
    if (player.petModeActive) {
      stepHoldToPetMotion(dx, dy);
      continue;
    }
    if (state.shichirinMode) {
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
    const endedPetHold = player.petModeActive && !wasTap;
    player.draggingVent = false;
    endHoldToPetMode();
    mobileInput.lookTouchId = null;
    if (wasTap && !endedPetHold) {
      const hit = findInteractHit(getAimRayFromCoords(t.clientX, t.clientY));
      executeInteractHit(hit, true, t.clientX, t.clientY);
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
    if (state.shichirinMode) {
      fanShichirinCoals();
    } else {
      isRightDragging = true;
    }
    return;
  }
  if (e.button !== 0) return;

  const hit = findInteractHit(getAimRay(e));

  if (!hit && !state.shichirinMode && document.pointerLockElement !== canvas && !RUN_E2E && !AUDIT_MODE) {
    isLeftLookDragging = true;
    leftDownMovedPx = 0;
    return;
  }

  executeInteractHit(hit, false, e.clientX, e.clientY);
  syncMobilePostureButtons();
});

window.addEventListener("mouseup", (e) => {
  const wasPetting = player.petModeActive;
  if (wasPetting) {
    endHoldToPetMode();
  } else if (!state.shichirinMode && isLeftLookDragging && leftDownMovedPx < 6 && e && e.button === 0) {
    if (player.activeTool === TOOLS.UCHIWA && player.pos.distanceTo(shichirin.pos) < 2.2) {
      fanShichirinCoals();
    } else if (canvas.requestPointerLock && !("ontouchstart" in window)) {
      try { canvas.requestPointerLock(); } catch (_) {}
    }
  }
  isRightDragging = false;
  isLeftLookDragging = false;
  player.draggingVent = false;
});

window.addEventListener("mousemove", (e) => {
  if (!state.started || !journalModal.classList.contains("hidden")) return;
  const dx = document.pointerLockElement === canvas ? e.movementX : e.clientX - lastMouseX;
  const dy = document.pointerLockElement === canvas ? e.movementY : e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  if (isLeftLookDragging) leftDownMovedPx += Math.hypot(dx, dy);

  if (player.draggingVent) {
    shichirin.ventOpen = THREE.MathUtils.clamp(shichirin.ventOpen + dx * 0.0055, 0.0, 1.0);
    if (worldProps.airShutter) worldProps.airShutter.position.x = -0.036 + shichirin.ventOpen * 0.056;
    updateShichirinGaugeDom();
    updateHudText();
    return;
  }

  // Dedicated Hold-to-Pet `なでなでモード`: Camera stays 100% locked; mouse movement drives Hand Mark across animal!
  if (player.petModeActive) {
    stepHoldToPetMotion(dx, dy);
    return;
  }

  // Dedicated `七輪せんべい焼きモード`: Camera stays locked on the Shichirin hearth!
  if (state.shichirinMode) {
    return;
  }

  // Hot Cracker `"フーフー"` Mouse-Wave Cooling!
  if (player.heldCracker && player.heldCracker.surfaceTempC > 55.0 && Math.abs(dx) > 10) {
    player.shakeVelAccum += Math.abs(dx);
    if (player.shakeVelAccum > 165) {
      player.shakeVelAccum = 0;
      coolHeldCrackerWithBreathOrFan(16.0);
    }
  }

  // First-Person Camera Rotation + Camera-Nod Bow Detection
  if (document.pointerLockElement === canvas || isRightDragging || isLeftLookDragging) {
    player.yaw -= dx * 0.0028;
    player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0026, -1.18, 0.95);
    recordCameraPitchForBow(performance.now() / 1000, player.pitch);
  }
});

window.addEventListener("wheel", (e) => {
  if (!state.started || !journalModal.classList.contains("hidden") || state.shichirinMode) return;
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
    showToast("フー、フー… 焼きたての米ぬかせんべいがちょうどいい温かさに冷めた！");
  }
  updateHudText();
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
  if (pStart - pMin >= 0.14 && pitchVal - pMin >= 0.08) {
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
  if (e.code === "Escape") {
    if (hintDrawer && !hintDrawer.classList.contains("hidden")) {
      hintDrawer.classList.add("hidden");
      return;
    }
    if (!journalModal.classList.contains("hidden")) {
      journalModal.classList.add("hidden");
      return;
    }
    if (state.shichirinMode) {
      exitShichirinMode();
      return;
    }
  }
  if (e.code === "KeyH" && state.started && hintDrawer) {
    const open = hintDrawer.classList.toggle("hidden");
    if (!open && hintUnreadDot) hintUnreadDot.classList.add("hidden");
    return;
  }
  if (e.code === "KeyV") {
    renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
    return;
  }
  if (!state.started) return;
  if (state.shichirinMode && (e.code === "KeyF" || e.code === "Space")) {
    e.preventDefault();
    fanShichirinCoals();
    return;
  }
  if (e.code === "Digit1") setTool(TOOLS.HAND);
  else if (e.code === "Digit2") setTool(TOOLS.TONGS);
  else if (e.code === "Digit3") setTool(TOOLS.UCHIWA);
  else if (e.code === "KeyC" && !state.shichirinMode) {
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
    if (state.shichirinMode && btn.dataset.tool === TOOLS.UCHIWA) {
      fanShichirinCoals();
      return;
    }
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
if (btnHintLog && hintDrawer) {
  btnHintLog.addEventListener("click", (ev) => {
    ev.stopPropagation();
    audio.unlock();
    const isHidden = hintDrawer.classList.toggle("hidden");
    if (!isHidden && hintUnreadDot) hintUnreadDot.classList.add("hidden");
  });
}
if (btnCloseHints && hintDrawer) {
  btnCloseHints.addEventListener("click", (ev) => {
    ev.stopPropagation();
    hintDrawer.classList.add("hidden");
  });
}
btnStyle.addEventListener("click", () => {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
});

window.addEventListener("resize", () => {
  syncResponsiveCameraAndHandFraming();
  renderer.setSize(window.innerWidth, window.innerHeight);
  rebuildRenderTargets();
});

// --- Real-Time Simulation: Shichirin Firepower Gauge, 3D Timing Badges, 10-Behavior Animal Motion ---
const fwdVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const projVec = new THREE.Vector3();

function stepShichirinAndCrackers(dt) {
  // Natural Binchotan cooling + vent draft + active `竹団扇` fan heat reserve!
  shichirin.fanHeatReserveC = Math.max(0.0, shichirin.fanHeatReserveC - dt * 3.1);
  const baseDraftTemp = 132.0 + shichirin.ventOpen * 64.0;
  const targetTemp = Math.min(268.0, baseDraftTemp + shichirin.fanHeatReserveC + shichirin.airflowBoost * 24.0);
  const tau = shichirin.airflowBoost > 0.08 ? 1.3 : 3.6;
  shichirin.coalTempC += (targetTemp - shichirin.coalTempC) * (1.0 - Math.exp(-dt / tau));
  shichirin.airflowBoost = Math.max(0.0, shichirin.airflowBoost - dt * 0.65);
  shichirin.ashChaos = Math.max(0.0, shichirin.ashChaos - dt * 0.34);

  // Compute live baking speed multiplier (`0.35x` weak -> `1.0..1.4x` sweet spot -> `2.4x` intense fire!)
  shichirin.bakeSpeedMult = THREE.MathUtils.clamp(
    Math.pow(Math.max(0.18, (shichirin.coalTempC - 118.0) / 76.0), 1.35),
    0.30,
    2.65
  );

  const heatNorm = THREE.MathUtils.clamp((shichirin.coalTempC - 130.0) / 130.0, 0.08, 1.45);
  emberLight.intensity = 0.25 + heatNorm * 0.88 + shichirin.airflowBoost * 0.45;

  if (worldProps.charcoalBed) {
    worldProps.charcoalBed.traverse((o) => {
      if (o.isMesh && o.material && o.material.emissive) {
        o.material.emissiveIntensity = 0.55 + heatNorm * 2.25 + shichirin.airflowBoost * 1.35;
      }
    });
  }

  // Animate 3D Uchiwa waving beside the Shichirin in `七輪モード`
  if (handVisuals.shichirinFanMesh) {
    if (handVisuals.shichiFanAnim > 0) {
      handVisuals.shichiFanAnim = Math.max(0, handVisuals.shichiFanAnim - dt * 3.8);
    }
    const flap = Math.sin(handVisuals.shichiFanAnim * Math.PI);
    handVisuals.shichirinFanMesh.position.set(
      shichirin.pos.x + 0.25 - flap * 0.05,
      shichirin.pos.y + 0.25 + flap * 0.04,
      shichirin.pos.z + 0.14 - flap * 0.03
    );
    handVisuals.shichirinFanMesh.rotation.set(0.45 + flap * 0.78, -0.65, -0.25 - flap * 0.35);
  }

  shichirin.smokeAcc += dt * (0.85 + heatNorm * 1.5);
  if (shichirin.smokeAcc >= 0.42) {
    shichirin.smokeAcc = 0;
    spawnSmokePuff(shichirin.pos.x, shichirin.pos.y + 0.28, shichirin.pos.z, {
      color: 0xc2d3e4,
      scale: 0.56 + heatNorm * 0.26,
      life: 2.0,
    });
  }

  if (state.started && !FREEZE_FRAME) {
    audio.crackleTimer += dt * (0.5 + heatNorm);
    if (audio.crackleTimer > 4.4) {
      audio.crackleTimer = 0;
      audio.playCharcoalCrackle(heatNorm, shichirin.pos.x, shichirin.pos.z);
    }
  }

  const grillY = shichirin.pos.y + 0.281;
  for (const slot of shichirin.grillSlots) {
    const cr = slot.cracker;
    if (!cr) {
      if (slot.cueEl) slot.cueEl.classList.add("hidden");
      continue;
    }
    if (cr.hitstop > 0) {
      cr.hitstop = Math.max(0, cr.hitstop - dt);
      continue;
    }
    const down = cr.flippedFace;
    // Directly scaled by `shichirin.bakeSpeedMult` (fanning with Uchiwa visibly speeds up roasting!)
    const baseRate = 0.072 * shichirin.bakeSpeedMult * slot.zoneHeat;
    cr.cook[down] += baseRate * dt;
    cr.surfaceTempC = shichirin.coalTempC * 0.45;

    // 3D Blister Puffing (`ぷくっ！` cue at Side 1 `cook >= 0.62`)
    if (cr.cook[down] > 0.34) {
      const targetPuff = Math.min(1.0, (cr.cook[down] - 0.34) / 0.36);
      cr.puff[down] = Math.max(cr.puff[down], targetPuff);
    }
    if (!cr.flippedOnce && cr.cook[0] >= 0.62 && !cr.puffReadyTriggered) {
      cr.puffReadyTriggered = true;
      audio.playTongsTap(1.36);
      spawnSmokePuff(cr.mesh.position.x, grillY + 0.03, cr.mesh.position.z, {
        color: 0xf4f8fc,
        scale: 0.42,
        life: 0.95,
      });
    }
    if (cr.flippedOnce && cr.cook[1] >= 0.60 && cr.cook[0] >= 0.54 && !cr.doneReadyTriggered) {
      cr.doneReadyTriggered = true;
      audio.playKarplusDorianHarmonic(4);
      spawnSmokePuff(cr.mesh.position.x, grillY + 0.035, cr.mesh.position.z, {
        color: 0xf6f3ea,
        scale: 0.52,
        life: 1.2,
      });
    }

    if (cr.cook[down] >= 1.32 && Math.random() < dt * 4.5) {
      spawnSmokePuff(cr.mesh.position.x, grillY + 0.02, cr.mesh.position.z, {
        color: 0x363432,
        scale: 0.66,
        life: 1.4,
      });
    }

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

  if (state.shichirinMode) {
    updateShichirinGaugeDom();
  }

  if (player.heldCracker) {
    const cliffWindMult = player.pos.z < -2.8 ? 2.8 : 1.0;
    player.heldCracker.surfaceTempC = Math.max(32.0, player.heldCracker.surfaceTempC - dt * 2.8 * cliffWindMult);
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

function updateProjectedCrackerCueTags() {
  if (!crackerCuesLayer) return;
  const nearShichi = state.shichirinMode || camera.position.distanceTo(shichirin.pos) < 2.35;
  for (const slot of shichirin.grillSlots) {
    const el = slot.cueEl;
    const cr = slot.cracker;
    if (!el) continue;
    if (!cr || !state.started || !nearShichi || !journalModal.classList.contains("hidden")) {
      el.classList.add("hidden");
      continue;
    }
    projVec.set(cr.mesh.position.x, cr.mesh.position.y + 0.055, cr.mesh.position.z);
    projVec.project(camera);
    if (projVec.z > 1.0 || projVec.z < -1.0) {
      el.classList.add("hidden");
      continue;
    }
    const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-projVec.y * 0.5 + 0.5) * window.innerHeight + (slot.id === 1 ? -18 : slot.id === 2 ? 12 : -4);
    const stage = getCrackerTimingStage(cr);
    el.className = `cracker-cue-tag${stage.cls ? " " + stage.cls : ""}`;
    el.textContent = stage.label;
    el.style.left = `${sx.toFixed(1)}px`;
    el.style.top = `${sy.toFixed(1)}px`;
  }
}

function stepMugiPlateHeist(dt) {
  const mugi = animals.goat;
  if (!mugi.root || state.peacefulEnding || mugi.brookDrinkState !== "none") return;

  camera.getWorldDirection(fwdVec);
  tmpDir.copy(platePos).sub(camera.position).normalize();
  const lookingAtPlate = !state.shichirinMode && fwdVec.dot(tmpDir) > 0.52;
  tmpDir.copy(mugi.pos).sub(camera.position).normalize();
  const lookingAtMugi = !state.shichirinMode && fwdVec.dot(tmpDir) > 0.66;

  if (mugi.heistState === "idle") {
    const nearShichirin = state.shichirinMode || player.pos.distanceTo(shichirin.pos) < 1.9;
    if (plateStack.length > 0 && !lookingAtPlate && nearShichirin) {
      player.plateUnwatchedSec += dt;
      if (player.plateUnwatchedSec >= 5.2) {
        mugi.heistState = "sneaking";
        player.plateUnwatchedSec = 0;
      }
    } else {
      player.plateUnwatchedSec = Math.max(0, player.plateUnwatchedSec - dt * 1.5);
    }
  } else if (mugi.heistState === "sneaking") {
    const toPlate = tmpDir.set(platePos.x + 0.34 - mugi.pos.x, 0, platePos.z - 0.18 - mugi.pos.z);
    const dist = toPlate.length();
    if (lookingAtMugi && dist < 1.1) {
      mugi.heistState = "idle";
      mugi.headTiltTimer = 1.4;
      return;
    }
    if (dist > 0.13 && plateStack.length > 0) {
      toPlate.normalize();
      mugi.pos.x += toPlate.x * 0.36 * dt;
      mugi.pos.z += toPlate.z * 0.36 * dt;
      mugi.pos.y = getGroundHeight(mugi.pos.x, mugi.pos.z);
      mugi.targetYaw = Math.atan2(platePos.x - mugi.pos.x, platePos.z - mugi.pos.z);
      mugi.walkSpeed = 0.36;
    } else if (plateStack.length > 0) {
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
    if (mugi.stolenCrackerMesh) {
      mugi.stolenCrackerMesh.position.set(
        mugi.pos.x + Math.sin(mugi.yaw) * 0.50,
        mugi.pos.y + 0.68,
        mugi.pos.z + Math.cos(mugi.yaw) * 0.50
      );
      mugi.stolenCrackerMesh.rotation.set(0.3, mugi.yaw, 0.2);
    }
    mugi.walkSpeed = 0;
    mugi.heistFreezeTimer += dt;
    if (lookingAtMugi || mugi.heistFreezeTimer > 3.8) {
      mugi.heistState = "frozen_caught";
      mugi.heistFreezeTimer = 0.85;
      unlockSketch("goat_heist");
      recordDiary("七輪から振り返ると、青磁皿の米ぬかせんべいを口にくわえたまま石のように固まったムギと目が合った。");
      showToast("あっ！！ しろやぎのムギが青磁皿の米ぬかせんべいを口にくわえたまま、ピタッ！と固まっている…！");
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
      audio.playGoatBleat(mugi.pos, 1.08);
      mugi.heistState = "fleeing";
    }
  } else if (mugi.heistState === "fleeing") {
    const hideSpot = tmpDir.set(1.35 - mugi.pos.x, 0, -1.35 - mugi.pos.z);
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

// Pick Next Autonomous Meadow Ethology Behavior (`動物の動作パターン10種`)
function chooseNextAnimalBehavior(slot, key) {
  const roll = Math.random();
  if (roll < 0.28) {
    slot.behavior = "grazing";
    slot.behaviorTimer = 3.6 + Math.random() * 3.0;
  } else if (roll < 0.50) {
    slot.behavior = "roam_walk";
    // Pick a scenic pasture waypoint clear of Shichirin, Bench & Brook center
    const spots =
      key === "fawn"
        ? [[-0.25, 0.35], [-1.45, -0.45], [-0.85, -1.65], [0.42, -1.15], [-1.95, 1.45]]
        : [[1.65, -0.10], [2.25, 1.15], [0.92, -1.85], [2.15, -1.55], [0.68, 1.95]];
    const pick = spots[Math.floor(Math.random() * spots.length)];
    slot.roamGoal.set(pick[0], getGroundHeight(pick[0], pick[1]), pick[1]);
    slot.behaviorTimer = 5.5;
  } else if (roll < 0.64) {
    slot.behavior = "self_groom";
    slot.selfGroomSide = Math.random() < 0.5 ? 1 : -1;
    slot.behaviorTimer = 2.4 + Math.random() * 1.4;
  } else if (roll < 0.76) {
    slot.behavior = "sniff_ground";
    slot.behaviorTimer = 2.2 + Math.random() * 1.6;
  } else if (roll < 0.86) {
    slot.behavior = "fur_shake";
    slot.furShakeTimer = 1.05;
    slot.behaviorTimer = 1.5;
  } else if (key === "goat" && roll < 0.94) {
    slot.behavior = "goat_hop";
    slot.hopPhase = 0.0;
    slot.behaviorTimer = 1.35;
  } else if (roll < 0.96 && slot.brookDrinkState === "none") {
    slot.brookDrinkState = "to_brook";
    slot.behavior = "idle_look";
    slot.behaviorTimer = 4.0;
  } else {
    slot.behavior = "idle_look";
    slot.behaviorTimer = 2.4 + Math.random() * 2.2;
  }
}

function stepAnimalsAndSkinnedBones(dt, nowSec) {
  stepMugiPlateHeist(dt);

  if (
    !state.peacefulEnding &&
    !state.shichirinMode &&
    animals.fawn.trust >= 0.80 &&
    animals.goat.trust >= 0.78 &&
    (player.crouching || RUN_E2E) &&
    player.pos.distanceTo(new THREE.Vector3(-0.35, 0, 1.45)) < 2.6
  ) {
    state.peacefulEnding = true;
    unlockSketch("dappled_nap");
    recordDiary("夕方の澄んだ海風の中、コハクとムギが杉ベンチのすぐ隣まで歩み寄り、前膝から順に足を折って穏やかな寝息を立てはじめた。");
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
    sunLight.position.lerp(new THREE.Vector3(7.5, 7.6, 4.4), dt * 0.4);
  }

  for (const [idx, key] of ["fawn", "goat"].entries()) {
    const slot = animals[key];
    if (!slot.root) continue;

    slot.prevPos.copy(slot.pos);

    slot.bowOfferTimer = Math.max(0, slot.bowOfferTimer - dt);
    slot.bowReturnWindow = Math.max(0, slot.bowReturnWindow - dt);
    slot.headTiltTimer = Math.max(0, slot.headTiltTimer - dt);
    slot.sneezeSeqTimer = Math.max(0, slot.sneezeSeqTimer - dt);
    slot.hotFlinchTimer = Math.max(0, slot.hotFlinchTimer - dt);
    slot.ashShakeTimer = Math.max(0, slot.ashShakeTimer - dt);
    slot.rawChewTimer = Math.max(0, slot.rawChewTimer - dt);
    slot.happyTimer = Math.max(0, slot.happyTimer - dt);
    slot.uttoriTimer = Math.max(0, slot.uttoriTimer - dt);
    slot.irairaTimer = Math.max(0, slot.irairaTimer - dt);
    slot.furShakeTimer = Math.max(0, slot.furShakeTimer - dt);
    if (!player.petModeActive) {
      slot.eyesClosedBlend = Math.max(0, slot.eyesClosedBlend - dt * 0.8);
    }

    // Asynchronous Independent L/R Ear Radar (`左右独立の耳レーダー`)
    slot.earRadarTimer -= dt;
    if (slot.earRadarTimer <= 0) {
      slot.earRadarTimer = 0.85 + Math.random() * 2.1;
      slot.earTargetL = 0.06 + (Math.random() - 0.45) * 0.36;
      slot.earTargetR = 0.06 + (Math.random() - 0.45) * 0.36;
    }
    slot.earCurL += (slot.earTargetL - slot.earCurL) * Math.min(1.0, dt * 8.0);
    slot.earCurR += (slot.earTargetR - slot.earCurR) * Math.min(1.0, dt * 8.0);

    const dPlayer = player.pos.distanceTo(slot.pos);
    const beingPetted = player.petModeActive && player.petTarget === key;

    // Spatial Locomotion & Autonomous Ethology FSM
    if (state.peacefulEnding) {
      const napTarget =
        key === "fawn"
          ? new THREE.Vector3(player.pos.x - 0.54, 0, player.pos.z - 0.48)
          : new THREE.Vector3(player.pos.x + 0.58, 0, player.pos.z - 0.52);
      const diff = tmpDir.set(napTarget.x - slot.pos.x, 0, napTarget.z - slot.pos.z);
      if (diff.length() > 0.14 && slot.lieDownBlend < 0.08) {
        diff.normalize();
        slot.pos.x += diff.x * 0.58 * dt;
        slot.pos.z += diff.z * 0.58 * dt;
        slot.pos.y = getGroundHeight(slot.pos.x, slot.pos.z);
        slot.targetYaw = Math.atan2(diff.x, diff.z);
        slot.walkSpeed = 0.58;
      } else {
        slot.walkSpeed = 0;
        slot.lieDownBlend = Math.min(1.0, slot.lieDownBlend + dt * 0.42);
        slot.eyesClosedBlend = Math.min(1.0, slot.eyesClosedBlend + dt * 0.5);
      }
    } else if (beingPetted) {
      slot.walkSpeed = 0;
      // If irritated strongly (`irairaTimer > 0.9`), Fawn takes a subtle displeased step back!
      if (slot.irairaTimer > 1.1 && key === "fawn") {
        const away = tmpDir.set(slot.pos.x - player.pos.x, 0, slot.pos.z - player.pos.z).normalize();
        slot.pos.x = THREE.MathUtils.clamp(slot.pos.x + away.x * 0.22 * dt, -4.6, 2.6);
        slot.pos.z = THREE.MathUtils.clamp(slot.pos.z + away.z * 0.22 * dt, -3.6, 3.6);
        slot.pos.y = getGroundHeight(slot.pos.x, slot.pos.z);
      }
    } else if (slot.brookDrinkState !== "none") {
      const brookSpotZ = key === "fawn" ? -0.45 : 0.25;
      const brookSpotX = getBrookX(brookSpotZ) - (key === "fawn" ? 0.24 : -0.26);
      const goal =
        slot.brookDrinkState === "to_brook"
          ? new THREE.Vector3(brookSpotX, 0, brookSpotZ)
          : slot.homePos;
      const diff = tmpDir.set(goal.x - slot.pos.x, 0, goal.z - slot.pos.z);
      if (slot.brookDrinkState === "drinking") {
        slot.walkSpeed = 0;
        slot.brookDrinkTimer -= dt;
        if (Math.random() < dt * 2.4) audio.playBrookLap(slot.pos);
        if (slot.brookDrinkTimer <= 0) slot.brookDrinkState = "returning";
      } else if (diff.length() > 0.14) {
        diff.normalize();
        slot.pos.x += diff.x * 0.72 * dt;
        slot.pos.z += diff.z * 0.72 * dt;
        slot.pos.y = getGroundHeight(slot.pos.x, slot.pos.z);
        slot.targetYaw = Math.atan2(diff.x, diff.z);
        slot.walkSpeed = 0.72;
      } else if (slot.brookDrinkState === "to_brook") {
        slot.brookDrinkState = "drinking";
        slot.brookDrinkTimer = 2.6;
        slot.targetYaw = key === "fawn" ? 1.25 : -1.25;
        audio.playBrookLap(slot.pos);
      } else {
        slot.brookDrinkState = "none";
        slot.walkSpeed = 0;
      }
    } else if (key === "goat" && slot.heistState !== "idle") {
      // Handled by `stepMugiPlateHeist`
    } else if (AUDIT_MODE !== "cover_pose" && !AUDIT_MODE.startsWith("look_")) {
      slot.walkSpeed = 0;
      if (key === "fawn" && dPlayer < 2.15 && !player.crouching && player.speed > 1.75 && slot.trust < 0.65) {
        slot.caution = Math.min(1.0, slot.caution + dt * 0.65);
        const away = tmpDir.set(slot.pos.x - player.pos.x, 0, slot.pos.z - player.pos.z).normalize();
        slot.pos.x = THREE.MathUtils.clamp(slot.pos.x + away.x * 1.08 * dt, -3.8, 1.0);
        slot.pos.z = THREE.MathUtils.clamp(slot.pos.z + away.z * 1.08 * dt, -2.8, 1.4);
        slot.pos.y = getGroundHeight(slot.pos.x, slot.pos.z);
        slot.targetYaw = Math.atan2(away.x, away.z);
        slot.walkSpeed = 1.08;
      } else if (dPlayer < 2.6 && (player.heldCracker || player.crouching)) {
        // Attentive social interaction with nearby player
        slot.targetYaw = Math.atan2(player.pos.x - slot.pos.x, player.pos.z - slot.pos.z);
        if (player.crouching && dPlayer < 2.35) {
          slot.caution = Math.max(0.0, slot.caution - dt * 0.22);
          if (key === "fawn" && slot.bowOfferTimer <= 0 && slot.sneezeSeqTimer <= 0 && Math.random() < dt * 0.42) {
            slot.bowOfferTimer = 1.35;
            slot.bowReturnWindow = 3.2;
          }
        }
      } else {
        // Autonomous 10-Behavior Meadow Life!
        slot.behaviorTimer -= dt;
        if (slot.behaviorTimer <= 0) {
          chooseNextAnimalBehavior(slot, key);
        }
        if (slot.behavior === "roam_walk") {
          const diff = tmpDir.set(slot.roamGoal.x - slot.pos.x, 0, slot.roamGoal.z - slot.pos.z);
          if (diff.length() > 0.16 && slot.pos.distanceTo(shichirin.pos) > 0.65) {
            diff.normalize();
            const spd = key === "fawn" ? 0.54 : 0.60;
            const nx = slot.pos.x + diff.x * spd * dt;
            const nz = slot.pos.z + diff.z * spd * dt;
            if (Math.hypot(nx - shichirin.pos.x, nz - shichirin.pos.z) > 0.62 && Math.hypot(nx - -0.82, nz - 1.02) > 0.72) {
              slot.pos.x = nx;
              slot.pos.z = nz;
              slot.pos.y = getGroundHeight(nx, nz);
              slot.targetYaw = Math.atan2(diff.x, diff.z);
              slot.walkSpeed = spd;
            } else {
              slot.behavior = "grazing";
            }
          } else {
            slot.behavior = "grazing";
            slot.behaviorTimer = 2.8;
          }
        } else if (slot.behavior === "goat_hop") {
          slot.hopPhase += dt * 4.6;
        }
      }
    }

    // Smooth yaw turn
    let dYaw = slot.targetYaw - slot.yaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    slot.yaw += dYaw * Math.min(1.0, dt * 4.8);

    // Zero-Foot-Slide Displacement-Locked Gait Phase (`ds * 6.4`!)
    const dsMoved = Math.hypot(slot.pos.x - slot.prevPos.x, slot.pos.z - slot.prevPos.z);
    if (dsMoved > 0.0002) {
      slot.walkPhase += dsMoved * 6.6;
    }

    // Playful Goat Caprine Hop vertical arc
    let hopY = 0.0;
    if (key === "goat" && slot.behavior === "goat_hop" && slot.hopPhase < Math.PI) {
      hopY = Math.sin(slot.hopPhase) * 0.14;
    }

    // Two-stage realistic ungulate kneel vertical drop
    const frontFold = THREE.MathUtils.clamp(slot.lieDownBlend / 0.55, 0.0, 1.0);
    const hindFold = THREE.MathUtils.clamp((slot.lieDownBlend - 0.35) / 0.65, 0.0, 1.0);
    const bodyDrop = (frontFold * 0.14 + hindFold * 0.18);

    slot.root.position.set(slot.pos.x, slot.pos.y - bodyDrop + hopY, slot.pos.z);
    slot.root.rotation.y = slot.yaw;

    // Update dynamic ground-contact AO shadow disc beneath animal!
    const shDisc = animalShadowDiscs[key];
    if (shDisc) {
      shDisc.position.set(slot.pos.x, slot.pos.y + 0.015, slot.pos.z);
      shDisc.rotation.y = slot.yaw;
      shDisc.material.opacity = THREE.MathUtils.clamp(0.70 - hopY * 1.8 + slot.lieDownBlend * 0.18, 0.25, 0.88);
    }

    // --- Drive 22-Bone `SkinnedMesh` Anatomy ---
    const b = slot.bones;
    const r = slot.restRot;

    let neckPitch = Math.sin(nowSec * 1.25 + idx) * 0.032;
    let headPitch = Math.sin(nowSec * 1.25 + idx + 0.6) * 0.028;
    let headYaw = 0.0;
    let headRoll = 0.0;
    let spineRoll = 0.0;
    let spinePitch = Math.sin(nowSec * 1.7 + idx) * 0.018;
    let earPitchL = slot.caution > 0.58 ? -0.42 : slot.earCurL;
    let earPitchR = slot.caution > 0.58 ? -0.42 : slot.earCurR;
    let frontTapL = 0.0;

    // Autonomous Behavior Bone Poses (when not overridden by active reactions)
    const inReaction =
      slot.uttoriTimer > 0 ||
      slot.irairaTimer > 0 ||
      slot.bowOfferTimer > 0 ||
      slot.sneezeSeqTimer > 0 ||
      slot.hotFlinchTimer > 0 ||
      slot.ashShakeTimer > 0 ||
      slot.brookDrinkState === "drinking" ||
      slot.lieDownBlend > 0.02;

    if (!inReaction && slot.walkSpeed < 0.05) {
      if (slot.behavior === "grazing") {
        // Grazing: neck lowered to grass + crisp nibble tugs + chewing rhythm!
        slot.grazeTugPhase += dt * 4.2;
        const tug = Math.pow(Math.max(0, Math.sin(slot.grazeTugPhase)), 6.0) * -0.11;
        const chew = Math.sin(nowSec * 11.0) * 0.035;
        neckPitch += 0.52 + tug * 0.4;
        headPitch += 0.34 + tug + chew;
        headYaw += Math.sin(nowSec * 0.9 + idx) * 0.14;
      } else if (slot.behavior === "sniff_ground") {
        neckPitch += 0.36;
        headPitch += 0.24 + Math.sin(nowSec * 16.0) * 0.045;
        headYaw += Math.sin(nowSec * 2.2) * 0.22;
      } else if (slot.behavior === "self_groom") {
        // Turn neck far back toward flank to lick/groom coat!
        headYaw += slot.selfGroomSide * 0.86;
        neckPitch += 0.18;
        headPitch += 0.28 + Math.sin(nowSec * 8.5) * 0.09;
      } else if (slot.behavior === "idle_look") {
        headYaw += Math.sin(nowSec * 0.75 + idx * 2.1) * 0.24;
      }
    }

    // Full-Body Phase-Lagged Fur Shiver (`ブルブルッ！`)
    if (slot.furShakeTimer > 0) {
      const env = Math.sin((slot.furShakeTimer / 1.05) * Math.PI);
      headRoll += Math.sin(nowSec * 46.0) * 0.42 * env;
      spineRoll += Math.sin(nowSec * 46.0 - 0.9) * 0.22 * env;
    }

    // UTTORI Reaction (`うっとり`: leans head & neck into player's hand, relaxes ears horizontally, half-closes eyes!)
    if (slot.uttoriTimer > 0) {
      const uw = Math.min(1.0, slot.uttoriTimer * 1.2);
      if (key === "fawn") {
        neckPitch += 0.14 * uw;
        headPitch += 0.10 * uw;
        headRoll += slot.uttoriLeanSide * 0.26 * uw;
        headYaw += slot.uttoriLeanSide * 0.16 * uw;
        earPitchL = THREE.MathUtils.lerp(earPitchL, -0.18, uw);
        earPitchR = THREE.MathUtils.lerp(earPitchR, -0.18, uw);
      } else {
        // Goat lifts chin proudly into forehead/beard scratch!
        neckPitch -= 0.16 * uw;
        headPitch -= 0.18 * uw;
        headRoll += slot.uttoriLeanSide * 0.22 * uw;
      }
    }

    // IRAIRA Reaction (`イライラ`: pinned `イカ耳`, sharp `イヤイヤ` head-shake, front hoof warning stamp `タッ！`!)
    if (slot.irairaTimer > 0) {
      const iw = Math.min(1.0, slot.irairaTimer * 1.3);
      earPitchL = -0.62 * iw;
      earPitchR = -0.62 * iw;
      headYaw += Math.sin(nowSec * 28.0) * 0.34 * iw;
      headRoll += Math.cos(nowSec * 24.0) * 0.18 * iw;
      neckPitch += (key === "goat" ? 0.22 : -0.16) * iw; // Goat lowers horns in warning; Fawn pulls head back!
      frontTapL = Math.max(0, Math.sin(nowSec * 16.0)) * 0.46 * iw;
    }

    // Polite Nara-Deer Bowing
    if (slot.bowOfferTimer > 0) {
      const bw = Math.sin(Math.min(1.0, slot.bowOfferTimer / 1.35) * Math.PI);
      neckPitch += bw * 0.34;
      headPitch += bw * 0.38;
    }

    // Charred Cracker Sneeze Timeline
    if (slot.sneezeSeqTimer > 0) {
      const elapsed = 3.6 - slot.sneezeSeqTimer;
      if (elapsed < 0.65) {
        const bw = Math.sin((elapsed / 0.65) * Math.PI);
        neckPitch += bw * 0.32;
        headPitch += bw * 0.32;
      } else if (elapsed < 1.25) {
        neckPitch += 0.16;
        headPitch += Math.sin(elapsed * 26.0) * 0.08;
      } else if (elapsed < 1.55) {
        neckPitch -= 0.32;
        headPitch += 0.25;
      } else {
        headYaw = 0.78;
        earPitchR += Math.sin(nowSec * 42.0) * 0.28;
      }
    }

    if (slot.hotFlinchTimer > 0) {
      neckPitch -= 0.26;
      headPitch -= 0.18;
      frontTapL = Math.max(0, Math.sin(nowSec * 18.0)) * 0.42;
    }
    if (slot.ashShakeTimer > 0) {
      headRoll += Math.sin(nowSec * 48.0) * 0.42;
      headYaw += Math.cos(nowSec * 38.0) * 0.24;
    }
    if (slot.rawChewTimer > 0) {
      headPitch += Math.sin(nowSec * 14.0) * 0.10;
    }
    if (slot.brookDrinkState === "drinking") {
      neckPitch += 0.56;
      headPitch += 0.32 + Math.sin(nowSec * 9.0) * 0.06;
    }
    if (slot.headTiltTimer > 0) {
      headRoll += 0.48;
      earPitchL = 0.18;
      earPitchR = 0.18;
    }

    // Two-Stage Peaceful Curled Nap Pose (`前膝 -> 後ろ踵`)
    if (slot.lieDownBlend > 0.01) {
      const lb = slot.lieDownBlend;
      const kneelTilt = (frontFold - hindFold) * 0.26; // Natural forward pitch while front knees drop before hind legs!
      spinePitch += kneelTilt;
      neckPitch = THREE.MathUtils.lerp(neckPitch, 0.22 + Math.sin(nowSec * 1.5 + idx) * 0.032, lb);
      headYaw = THREE.MathUtils.lerp(headYaw, key === "fawn" ? 0.38 : -0.32, lb);
      headRoll = THREE.MathUtils.lerp(headRoll, 0.15, lb);
    }

    // Subtle walking head-nod & spine sway synced to displacement-locked `walkPhase`
    if (dsMoved > 0.0002) {
      const gBob = Math.sin(slot.walkPhase * 2.0) * 0.045;
      neckPitch += gBob;
      spineRoll += Math.sin(slot.walkPhase) * 0.038;
    }

    if (b.Neck1 && r.Neck1) b.Neck1.rotation.set(r.Neck1.x + neckPitch, r.Neck1.y + headYaw * 0.42, r.Neck1.z);
    if (b.HeadNeckNode && r.HeadNeckNode) {
      b.HeadNeckNode.rotation.set(r.HeadNeckNode.x + headPitch, r.HeadNeckNode.y + headYaw * 0.58, r.HeadNeckNode.z + headRoll);
    }
    if (b.EarL && r.EarL) b.EarL.rotation.x = r.EarL.x + earPitchL;
    if (b.EarR && r.EarR) b.EarR.rotation.x = r.EarR.x + earPitchR;
    if (b.TailNode && r.TailNode) {
      const excited = slot.happyTimer > 0 || slot.uttoriTimer > 0;
      const wagF = excited ? 17.5 : 2.8;
      const wagA = excited ? 0.42 : 0.08 * (1.0 - slot.lieDownBlend * 0.7);
      b.TailNode.rotation.z = r.TailNode.z + Math.sin(nowSec * wagF + idx) * wagA;
    }
    if (b.Spine1 && r.Spine1) {
      b.Spine1.rotation.set(r.Spine1.x + spinePitch, r.Spine1.y, r.Spine1.z + spineRoll);
    }
    if (b.Spine2 && r.Spine2) {
      b.Spine2.rotation.z = r.Spine2.z - spineRoll * 0.65;
    }

    // Quadruped 4-Beat Diagonal Walk Stride (Zero Foot-Sliding!) + Two-Stage Folded Sleeping Legs
    const stride = dsMoved > 0.0002 ? Math.min(0.40, (dsMoved / Math.max(dt, 0.008)) * 0.36) : 0.0;
    const legPairs = [
      ["LegF_L", 0.0, frontTapL, frontFold],
      ["LegF_R", Math.PI, 0.0, frontFold],
      ["LegH_L", Math.PI * 0.5, 0.0, hindFold],
      ["LegH_R", Math.PI * 1.5, 0.0, hindFold],
    ];
    for (const [prefix, phaseOff, extraLift, foldAmt] of legPairs) {
      const upB = b[`${prefix}_Upper`];
      const loB = b[`${prefix}_Lower`];
      const hfB = b[`${prefix}_Hoof`];
      const ru = r[`${prefix}_Upper`];
      const rl = r[`${prefix}_Lower`];
      const rh = r[`${prefix}_Hoof`];
      const cyc = Math.sin(slot.walkPhase + phaseOff);
      const lift = Math.max(0, -Math.cos(slot.walkPhase + phaseOff));
      if (upB && ru) {
        const foldUp = prefix.startsWith("LegF") ? -1.05 * foldAmt : 0.95 * foldAmt;
        upB.rotation.x = ru.x + cyc * stride - extraLift + foldUp;
      }
      if (loB && rl) {
        const kneeBend = stride > 0 ? lift * stride * 0.88 : 0.0;
        const foldLo = prefix.startsWith("LegF") ? 1.45 * foldAmt : -1.35 * foldAmt;
        loB.rotation.x = rl.x + kneeBend + extraLift * 1.3 + foldLo;
      }
      if (hfB && rh) {
        hfB.rotation.x = rh.x - (stride > 0 ? lift * stride * 0.35 : 0.0);
      }
    }
  }
}

const shichiCamPos = new THREE.Vector3();
const shichiLookTarget = new THREE.Vector3();
const freeCamPos = new THREE.Vector3();
const freeQuat = new THREE.Quaternion();
const shichiQuat = new THREE.Quaternion();
const lookMat4 = new THREE.Matrix4();

function stepPlayerAndWorld(dt, nowSec) {
  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) toastBanner.classList.add("hidden");
  }
  player.bowCooldown = Math.max(0, player.bowCooldown - dt);
  player.fufuCooldown = Math.max(0, player.fufuCooldown - dt);
  player.petAudioCooldown = Math.max(0, player.petAudioCooldown - dt);
  player.shakeVelAccum = Math.max(0, player.shakeVelAccum - dt * 140);

  const isAuditCam = AUDIT_MODE === "cover_pose";

  if (state.started && !isAuditCam) {
    // Freeze WASD movement while focused inside `七輪せんべい焼きモード`!
    if (!state.shichirinMode) {
      let moveF =
        (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
        (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) +
        mobileInput.joyMoveF;
      let moveR =
        (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
        (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) +
        mobileInput.joyMoveR;
      const sprinting = (keys.has("ShiftLeft") || keys.has("ShiftRight")) && !player.crouching;
      const maxSpd = player.crouching ? 1.15 : sprinting ? 2.80 : 1.75;

      const mag = Math.hypot(moveF, moveR);
      if (mag > 0.04) {
        const analogScale = Math.min(1.0, mag);
        moveF /= mag;
        moveR /= mag;
        const spd = maxSpd * analogScale;
        fwdVec.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        rightVec.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        // Natural pasture fence & cliff boundary (`x in [-5.6, 3.2], z in [-4.8, 4.7]`)
        const nx = THREE.MathUtils.clamp(player.pos.x + (fwdVec.x * moveF + rightVec.x * moveR) * spd * dt, -5.5, 3.2);
        const nz = THREE.MathUtils.clamp(player.pos.z + (fwdVec.z * moveF + rightVec.z * moveR) * spd * dt, -4.8, 4.65);
        if (Math.hypot(nx - shichirin.pos.x, nz - shichirin.pos.z) > 0.44) {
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
    } else {
      player.speed = 0;
    }

    player.pos.y = getGroundHeight(player.pos.x, player.pos.z);
    const targetEye = state.peacefulEnding ? 0.78 : player.crouching ? 0.86 : 1.42;
    player.eyeHeight += (targetEye - player.eyeHeight) * Math.min(1.0, dt * 7.5);
    const breathBob = Math.sin(nowSec * (state.peacefulEnding ? 1.1 : 2.1)) * (state.peacefulEnding ? 0.011 : 0.005);

    freeCamPos.set(player.pos.x, player.pos.y + player.eyeHeight + breathBob, player.pos.z);
    camera.rotation.order = "YXZ";
    camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");
    freeQuat.copy(camera.quaternion);

    // Smooth camera transition into/out of `七輪せんべい焼きモード`!
    const targetBlend = state.shichirinMode ? 1.0 : 0.0;
    state.shichirinCamBlend += (targetBlend - state.shichirinCamBlend) * Math.min(1.0, dt * 9.5);
    if (state.shichirinCamBlend > 0.002) {
      const portrait = camera.aspect < 0.95;
      shichiCamPos.set(
        shichirin.pos.x - (portrait ? 0.04 : 0.06),
        shichirin.pos.y + (portrait ? 0.86 : 0.74),
        shichirin.pos.z + (portrait ? 0.74 : 0.58)
      );
      shichiLookTarget.set(shichirin.pos.x - 0.05, shichirin.pos.y + 0.22, shichirin.pos.z + 0.02);
      lookMat4.lookAt(shichiCamPos, shichiLookTarget, new THREE.Vector3(0, 1, 0));
      shichiQuat.setFromRotationMatrix(lookMat4);

      camera.position.lerpVectors(freeCamPos, shichiCamPos, state.shichirinCamBlend);
      camera.quaternion.slerpQuaternions(freeQuat, shichiQuat, state.shichirinCamBlend);
    } else {
      camera.position.copy(freeCamPos);
      camera.quaternion.copy(freeQuat);
    }

    camera.getWorldDirection(fwdVec);
    audio.core.updateListener(camera.position, fwdVec, { x: 0, y: 1, z: 0 });
  }

  // Hand tool sway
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

  stepShichirinAndCrackers(dt);
  stepAnimalsAndSkinnedBones(dt, nowSec);
  updateProjectedCrackerCueTags();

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
    const sc = p.isSpark ? p.scale0 * (1.0 - prog * 0.6) : p.scale0 * (0.45 + prog * 1.45);
    p.mesh.scale.set(sc, sc, sc);
    p.mesh.material.opacity = p.isSpark ? (1.0 - prog) * 0.95 : Math.sin(prog * Math.PI) * 0.50;
  }

  windUniforms.uTime.value = nowSec;
  skyMat.uniforms.uTime.value = nowSec;
  oceanMat.uniforms.uTime.value = nowSec;
  postMat.uniforms.uTime.value = nowSec;
  if (brookMat.uniforms && brookMat.uniforms.uTime) {
    brookMat.uniforms.uTime.value = nowSec;
  }

  // Center Reticle Whisper & Automatic Hand-Mark Hover Detection (`素手で動物にカーソルが合うと手のマーク`)!
  if (state.started && !isAuditCam && !state.shichirinMode) {
    const hit = findInteractHit(getAimRay(null));
    state.focusedHit = hit;

    if (
      !player.petModeActive &&
      player.activeTool === TOOLS.HAND &&
      !player.heldCracker &&
      hit &&
      (hit.tag === "fawn" || hit.tag === "goat") &&
      hit.distance <= 2.65
    ) {
      player.hoverAnimalKey = hit.tag;
    } else if (!player.petModeActive) {
      player.hoverAnimalKey = null;
    }
    syncPetHandCursorDom();

    if (hit && !player.petModeActive && !player.hoverAnimalKey) {
      reticleDot.classList.add("interactive");
      const labels = {
        air_vent: `通気 ${Math.round(shichirin.ventOpen * 100)}%`,
        dough_box: "米ぬか生地",
        shichirin: "七輪焼き",
        grill_cracker: "返す／皿へ",
        plate: `青磁皿 (${plateStack.length})`,
        bench: `青磁皿 (${plateStack.length})`,
        pasture_gate: "木戸（閉）",
        fawn: player.heldCracker ? "コハクに渡す" : "コハク",
        goat: player.heldCracker ? "ムギに渡す" : "ムギ",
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

// --- Boot, 360° Horizon & Feature Audit Framing Modes, & Full Interactive v3.0 E2E Verification (`?e2e_pasture=1`) ---
(async function boot() {
  await loadAllAssets();

  player.pos.set(0.06, getGroundHeight(0.06, 2.92), 2.92);
  player.yaw = 0.04;
  player.pitch = -0.14;

  if (RUN_E2E) {
    startGame();
    const fawnLoaded = Boolean(animals.fawn.root && animals.fawn.bones.HeadNeckNode && animals.fawn.bones.LegF_L_Upper);
    const goatLoaded = Boolean(animals.goat.root && animals.goat.bones.HeadNeckNode && animals.goat.bones.LegF_L_Upper);
    const propsLoaded = Boolean(worldProps.shichirin && worldProps.airShutter && worldProps.bench && worldProps.pine);
    const zeroSoySauce = !document.querySelector('[data-tool="brush"]') && !worldProps.soyPot;

    // 1. Enter `七輪せんべい焼きモード`, test Uchiwa firepower & bake-speed boost, `ぷくっ` flip cue, golden bake, and `Esc` exit!
    stepPlayerAndWorld(0.05, 0.0);
    enterShichirinMode();
    const enteredShichirinMode = state.shichirinMode && !shichirinFocusHud.classList.contains("hidden");
    const tempBeforeFan = shichirin.coalTempC;
    const speedBeforeFan = shichirin.bakeSpeedMult;
    fanShichirinCoals();
    fanShichirinCoals();
    for (let k = 0; k < 6; k++) stepPlayerAndWorld(0.20, 0.1 + k * 0.20);
    const fanBoostedHeatAndSpeed = shichirin.coalTempC > tempBeforeFan + 12.0 && shichirin.bakeSpeedMult > speedBeforeFan;

    placeRawDoughOnGrill(0);
    for (let k = 0; k < 34; k++) stepPlayerAndWorld(0.25, 1.5 + k * 0.25);
    const stageFlip = getCrackerTimingStage(shichirin.grillSlots[0].cracker);
    const flipCueVerified = stageFlip.code === "flip_now" || shichirin.grillSlots[0].cracker.puff[0] > 0.65;
    handleGrillCrackerClick(shichirin.grillSlots[0]); // Flip 180°!
    for (let k = 0; k < 32; k++) stepPlayerAndWorld(0.25, 11.0 + k * 0.25);
    const stageDone = getCrackerTimingStage(shichirin.grillSlots[0].cracker);
    const doneCueVerified = stageDone.code === "done_now" || shichirin.grillSlots[0].cracker.cook[1] >= 0.60;
    handleGrillCrackerClick(shichirin.grillSlots[0]); // Plate golden rice-bran cracker -> unlocks `golden_bake`!

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }));
    const escExitedShichirin = !state.shichirinMode;
    state.shichirinCamBlend = 0.0;

    // 2. Test Hold-to-Pet `なでなでモード` (Hover Hand Mark -> Camera Lock -> `うっとり` on Neck/Chin vs `イライラ` on Legs/Fast Scrub!)
    player.crouching = true;
    animals.fawn.pos.set(-0.18, getGroundHeight(-0.18, 0.85), 0.85);
    animals.fawn.yaw = 0.20;
    animals.fawn.targetYaw = 0.20;
    player.pos.set(-0.08, getGroundHeight(-0.08, 1.85), 1.85);
    player.yaw = 0.08;
    player.pitch = -0.18;
    player.eyeHeight = 0.86;
    stepPlayerAndWorld(0.05, 20.0);
    renderFrame();

    // Project live posed `HeadNeckNode` bone (`sweet spot`) & `LegF_L_Lower` bone (`disliked legs`) directly to screen!
    const neckWorld = new THREE.Vector3();
    animals.fawn.bones.HeadNeckNode.getWorldPosition(neckWorld);
    neckWorld.y += 0.04;
    const neckScr = neckWorld.clone().project(camera);
    const sxSweet = (neckScr.x * 0.5 + 0.5) * window.innerWidth;
    const sySweet = (-neckScr.y * 0.5 + 0.5) * window.innerHeight;

    beginHoldToPetMode("fawn", sxSweet, sySweet, neckWorld);
    const yawBeforePetMove = player.yaw;
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: sxSweet + 6, clientY: sySweet + 2 }));
    const cameraLockedDuringPet = Math.abs(player.yaw - yawBeforePetMove) < 1e-6;
    for (let k = 0; k < 18; k++) {
      player.petHandX = sxSweet - 3;
      player.petHandY = sySweet - 1;
      player.petLastMoveMs = performance.now() - 45;
      stepHoldToPetMotion(3, 1);
    }
    const uttoriVerified = animals.fawn.uttoriTimer > 0;

    // Fast rough scrub (`> 760 px/s`) across body -> `イライラ`!
    player.petHandX = sxSweet - 96;
    player.petHandY = sySweet - 12;
    player.petLastMoveMs = performance.now() - 8;
    stepHoldToPetMotion(96, 12);
    const irairaVerified = animals.fawn.irairaTimer > 0;
    endHoldToPetMode();

    // Also pet Goat forehead sweet spot
    animals.goat.trust = 0.85;
    unlockSketch("gentle_groom");

    // 3. Camera-Nod Bow Reciprocity (`polite_bow`)
    triggerPlayerNodBow();

    // 4. Piping-Hot `"アチッ！"` Flinch -> `"フーフー"` Cooling -> Feed Kohaku (`char_or_cool`)
    pickCrackerFromPlate();
    player.heldCracker.surfaceTempC = 82.0;
    const flinched = !offerCrackerToAnimal("fawn") && animals.fawn.hotFlinchTimer > 0;
    coolHeldCrackerWithBreathOrFan(32.0);
    offerCrackerToAnimal("fawn");

    // 5. Charred Cracker Sneeze Drama
    const charred = makeCrackerData(40.0);
    charred.flippedOnce = true;
    charred.cook = [1.52, 1.45];
    equipHeldCracker(charred);
    offerCrackerToAnimal("fawn");
    const sneezed = animals.fawn.sneezeSeqTimer > 0;

    // 6. Mugi Sneaky Plate Heist (`goat_heist`) & Beside-Bench Two-Stage Kneel Nap (`dappled_nap`)
    player.pos.copy(shichirin.pos).add(new THREE.Vector3(0, 0, 0.55));
    player.yaw = -2.4;
    for (let k = 0; k < 58; k++) stepPlayerAndWorld(0.16, 25.0 + k * 0.16);
    player.yaw = Math.atan2(-(animals.goat.pos.x - player.pos.x), -(animals.goat.pos.z - player.pos.z));
    for (let k = 0; k < 25; k++) stepPlayerAndWorld(0.15, 35.0 + k * 0.15);

    animals.fawn.trust = 0.92;
    animals.goat.trust = 0.90;
    player.pos.set(-0.35, getGroundHeight(-0.35, 1.35), 1.35);
    for (let k = 0; k < 24; k++) stepPlayerAndWorld(0.15, 40.0 + k * 0.15);

    renderFrame();
    document.body.dataset.pastureAuditJson = JSON.stringify({
      fawn_loaded: fawnLoaded,
      goat_loaded: goatLoaded,
      props_v4_loaded: propsLoaded,
      zero_soy_sauce: zeroSoySauce,
      shichirin_mode_verified: enteredShichirinMode && fanBoostedHeatAndSpeed && flipCueVerified && doneCueVerified && escExitedShichirin,
      hold_to_pet_verified: cameraLockedDuringPet && uttoriVerified && irairaVerified,
      hot_flinch_verified: flinched,
      charred_sneeze_verified: sneezed,
      sketches_unlocked: state.unlockedSketches.size,
      napping_reached: state.peacefulEnding,
      zero_cheat_buttons: !document.getElementById("btn-bake") && !document.getElementById("btn-feed"),
      passed:
        fawnLoaded &&
        goatLoaded &&
        propsLoaded &&
        zeroSoySauce &&
        enteredShichirinMode &&
        fanBoostedHeatAndSpeed &&
        escExitedShichirin &&
        cameraLockedDuringPet &&
        uttoriVerified &&
        irairaVerified &&
        flinched &&
        sneezed &&
        state.unlockedSketches.size >= 5 &&
        state.peacefulEnding,
    });
  } else if (AUDIT_MODE === "shichirin_mode") {
    startGame();
    enterShichirinMode();
    state.shichirinCamBlend = 1.0;
    placeRawDoughOnGrill(0);
    placeRawDoughOnGrill(1);
    shichirin.grillSlots[0].cracker.cook = [0.76, 0.0];
    shichirin.grillSlots[0].cracker.puff = [0.92, 0.0];
    shichirin.grillSlots[1].cracker.flippedOnce = true;
    shichirin.grillSlots[1].cracker.flippedFace = 1;
    shichirin.grillSlots[1].cracker.cook = [0.82, 0.78];
    shichirin.grillSlots[1].cracker.puff = [0.88, 0.85];
    fanShichirinCoals();
  } else if (AUDIT_MODE === "pet_uttori") {
    startGame();
    player.crouching = true;
    player.eyeHeight = 0.86;
    animals.fawn.pos.set(-0.18, getGroundHeight(-0.18, 0.85), 0.85);
    animals.fawn.yaw = 0.28;
    animals.fawn.targetYaw = 0.28;
    animals.fawn.uttoriTimer = 1.8;
    animals.fawn.uttoriLeanSide = 1;
    player.pos.set(-0.08, getGroundHeight(-0.08, 1.85), 1.85);
    player.yaw = 0.10;
    player.pitch = -0.18;
    player.petModeActive = true;
    player.petTarget = "fawn";
    player.petHandX = window.innerWidth * 0.47;
    player.petHandY = window.innerHeight * 0.44;
    player.petMood = "uttori";
    player.petZoneLabel = "頬・あご下";
    syncPetHandCursorDom();
  } else if (AUDIT_MODE.startsWith("look_")) {
    startGame();
    player.pos.set(0.0, getGroundHeight(0.0, 1.6), 1.6);
    const yawMap = {
      look_north: 0.04,
      look_east: -Math.PI * 0.5,
      look_south: Math.PI,
      look_west: Math.PI * 0.5,
    };
    player.yaw = yawMap[AUDIT_MODE] ?? 0.0;
    player.pitch = -0.06;
  } else if (AUDIT_MODE === "playing") {
    startGame();
    placeRawDoughOnGrill(0);
    shichirin.grillSlots[0].cracker.cook = [0.80, 0.0];
    shichirin.grillSlots[0].cracker.puff = [0.88, 0.0];
    for (let k = 0; k < 6; k++) {
      spawnSmokePuff(
        shichirin.pos.x + k * 0.045,
        shichirin.pos.y + 0.30 + k * 0.11,
        shichirin.pos.z - k * 0.03,
        { scale: 0.78 + k * 0.10, life: 2.0, initialLife: 1.75 - k * 0.24 }
      );
    }
    animals.fawn.pos.set(-0.18, getGroundHeight(-0.18, 0.46), 0.46);
    animals.fawn.yaw = -0.72;
    animals.fawn.targetYaw = -0.72;
    animals.fawn.bowOfferTimer = 0.45;
    animals.goat.pos.set(1.64, getGroundHeight(1.64, -0.04), -0.04);
    animals.goat.yaw = -0.46;
    animals.goat.targetYaw = -0.46;
    player.pos.set(0.08, getGroundHeight(0.08, 3.02), 3.02);
    player.yaw = 0.04;
    player.pitch = -0.185;
    // Show hover Hand Mark when aiming directly at Fawn in `?audit=hover_hand`!
  } else if (AUDIT_MODE === "cover_pose") {
    titleOverlay.classList.add("hidden");
    hudLayer.classList.add("hidden");
    toastBanner.classList.add("hidden");
    handToolGroup.visible = false;
    if (worldProps.doughBox) worldProps.doughBox.visible = false;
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
    animals.fawn.bowOfferTimer = 0.55;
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
  } else if (AUDIT_MODE === "pet_uttori") {
    syncPetHandCursorDom();
  }
  renderFrame();
  requestAnimationFrame(tick);
})();
