import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { initMujinowaLoader } from "../vendor/mujinowa_loader.js";
import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

const mjLoader = initMujinowaLoader(THREE, "ひだまりの高原牧草地と動物を読み込み中");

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
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x8ed1e4, 0.0032);

// Vibrant Stylized Painterly Sky + Sunlit Meadow PMREM IBL
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x5eb4da);
  const skyHem = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x8ad0ec, side: THREE.BackSide })
  );
  const groundDisc = new THREE.Mesh(
    new THREE.CircleGeometry(20, 16).rotateX(-Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x5ea23a })
  );
  groundDisc.position.y = -2.0;
  const sunPatch = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfffdf2 })
  );
  sunPatch.position.set(6.0, 10.8, 6.2);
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

    vec3 acesTone(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      if (uLowPoly > 0.5) {
        vec2 p = floor(vUv * uRes) / uRes;
        vec3 c = pow(acesTone(texture2D(tDiffuse, p).rgb * 1.04), vec3(1.0 / 2.2));
        float bayer = mod(floor(vUv.x * uRes.x) * 3.0 + floor(vUv.y * uRes.y) * 5.0, 8.0) / 8.0 - 0.5;
        c = floor((c + bayer * 0.032) * 24.0) / 24.0;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        return;
      }
      vec2 texel = 1.0 / max(uRes, vec2(1.0));
      // Convert WebGLRenderTarget linear HDR buffer through ACESFilmic + Linear-to-sRGB (1/2.2)!
      vec3 col = pow(acesTone(texture2D(tDiffuse, vUv).rgb * 1.04), vec3(1.0 / 2.2));

      // Crisp Painterly Pop / Anime-3D Color Vibrancy + Subtle Edge Contour & Water Sparkle Bloom
      vec3 b1 = pow(acesTone(texture2D(tDiffuse, vUv + vec2( 1.5,  0.0) * texel).rgb * 1.04), vec3(1.0 / 2.2));
      vec3 b2 = pow(acesTone(texture2D(tDiffuse, vUv + vec2(-1.5,  0.0) * texel).rgb * 1.04), vec3(1.0 / 2.2));
      vec3 b3 = pow(acesTone(texture2D(tDiffuse, vUv + vec2( 0.0,  1.5) * texel).rgb * 1.04), vec3(1.0 / 2.2));
      vec3 b4 = pow(acesTone(texture2D(tDiffuse, vUv + vec2( 0.0, -1.5) * texel).rgb * 1.04), vec3(1.0 / 2.2));
      vec3 avg = (b1 + b2 + b3 + b4) * 0.25;
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float avgLum = dot(avg, vec3(0.2126, 0.7152, 0.0722));

      // Delicate warm-umber anime pencil/ink contour strictly on strong silhouette contrasts (never harsh black!)
      float edge = clamp((length(b1 - b2) + length(b3 - b4)) * 0.68 - 0.16, 0.0, 0.20);
      col = mix(col, col * vec3(0.62, 0.66, 0.62), edge * 0.38);

      // Gentle warm sunbeam & brook sparkle bloom (sunlight warmth matching cover_pasture.jpg!)
      col += max(0.0, avgLum - 0.84) * avg * vec3(0.18, 0.17, 0.13);

      // Warm Ghibli spring color harmony: warm golden-chartreuse highlights + soft sky-jade shadows!
      float hiMask = smoothstep(0.42, 0.88, lum);
      col *= mix(vec3(0.98, 1.01, 1.02), vec3(1.03, 1.02, 0.97), hiMask);
      col = mix(vec3(lum), col, 1.06);
      float dEdge = length((vUv - 0.5) * vec2(1.04, 0.90));
      col *= 1.0 - smoothstep(0.58, 1.0, dEdge) * (0.04 + uWarmPeace * 0.025);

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

// --- 360° Painterly Anime Cerulean Sky Dome + Towering 3-Tone Cumulus Clouds (`06_stylized_pop_target_view.jpg` 1:1!) ---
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
      float s = 0.0, a = 0.52;
      for(int k=0; k<4; k++){ s += a * vnoise(p); p *= 2.06; a *= 0.5; }
      return s;
    }
    void main() {
      float h = clamp(vDir.y, 0.0, 1.0);
      // Exact measured cover_pasture.jpg sky gradient: horizon #a8dae4 -> mid #60b0ce -> upper #4397bd
      vec3 horizon = mix(vec3(0.66, 0.855, 0.895), vec3(0.70, 0.865, 0.90), uAfternoon);
      vec3 midSky  = vec3(0.38, 0.69, 0.81);
      vec3 zenith  = vec3(0.26, 0.59, 0.74);
      vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.26, h));
      col = mix(col, zenith, smoothstep(0.20, 0.78, h));

      // Plump 3-Tone Stylized Painterly Cumulus Clouds + Towering North-East Alpine Cloudhead!
      if (h > 0.02 && h < 0.62) {
        float az = atan(vDir.x, -vDir.z);
        vec2 p1 = vec2(az * 2.3 + uTime * 0.0030, h * 6.8);
        float b1 = 1.0 - abs(vnoise(p1 * 1.4) * 2.0 - 1.0);
        float b2 = 1.0 - abs(vnoise(p1 * 2.8 + 3.1) * 2.0 - 1.0);
        float detail = fbm(p1 * 4.0);
        float puff = b1 * 0.56 + b2 * 0.28 + detail * 0.24;

        // Towering cumulus head above the distant snow-capped alpine range (az ~ +0.34 rad)
        float towerMask = exp(-pow((az - 0.34) / 0.36, 2.0)) * smoothstep(0.04, 0.13, h) * (1.0 - smoothstep(0.26, 0.44, h));
        float leftPuff  = exp(-pow((az + 0.52) / 0.32, 2.0)) * smoothstep(0.18, 0.26, h) * (1.0 - smoothstep(0.36, 0.48, h));
        float midBand   = smoothstep(0.03, 0.09, h) * (1.0 - smoothstep(0.15, 0.28, h));
        float density = puff * (midBand * 0.88 + towerMask * 0.52 + leftPuff * 0.46);

        float cMask = smoothstep(0.66, 0.72, density);
        float lightGrad = clamp((h - 0.06) * 3.2 + (detail - 0.45) * 0.85 + (b1 - 0.5) * 0.6, 0.0, 1.0);
        float toneMid  = smoothstep(0.32, 0.40, lightGrad);
        float toneHigh = smoothstep(0.56, 0.64, lightGrad);

        // Airy pastel cloud shadows matching cover_pasture.jpg: #b6d6e2 -> #dcedf2 -> #f9fbf7
        vec3 cShadow = vec3(0.71, 0.84, 0.89);
        vec3 cMid    = vec3(0.86, 0.93, 0.955);
        vec3 cTop    = vec3(0.98, 0.99, 0.97);
        vec3 cloudCol = mix(cShadow, cMid, toneMid);
        cloudCol = mix(cloudCol, cTop, toneHigh);
        col = mix(col, cloudCol, cMask * 0.96);
      }
      // Output Linear-sRGB so ACESFilmic + sRGB display preserves deep Ghibli cerulean & crisp 3-tone clouds!
      gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), skyMat));

// --- Calibrated Warm Spring Sunlight (`ひだまり`) + Airy Sky-Jade Bounce (Exact `cover_pasture.jpg` Color Script!) ---
// Crisp Sun-vs-Shadow Ratio: cool sky-jade cast shadows (`#4c8456`) vs warm golden-chartreuse sunlit grass (`#b8d86a`)!
const hemiLight = new THREE.HemisphereLight(0xaadcf2, 0x568c4e, 0.66);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff3d1, 2.52);
sunLight.position.set(5.4, 9.6, 5.6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 42;
sunLight.shadow.camera.left = -11.0;
sunLight.shadow.camera.right = 11.0;
sunLight.shadow.camera.top = 11.0;
sunLight.shadow.camera.bottom = -11.0;
sunLight.shadow.bias = -0.00028;
sunLight.shadow.normalBias = 0.026;
scene.add(sunLight);

const emberLight = new THREE.PointLight(0xff6424, 0.22, 0.34, 2.0);
emberLight.position.set(-0.92, 0.23, 1.42);
scene.add(emberLight);

// --- Ultra-Subtle Micro-Foot Contact Shadow (Real 2048px PCFSoftShadowMap handles all tree/bench/animal cast shadows!) ---
const softContactAoTex = (() => {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 60);
  grad.addColorStop(0.0, "rgba(38, 72, 48, 0.38)");
  grad.addColorStop(0.45, "rgba(44, 82, 54, 0.16)");
  grad.addColorStop(1.0, "rgba(44, 82, 54, 0.0)");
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
  m.opacity = opacity * 0.32;
  const mesh = new THREE.Mesh(contactAoGeo, m);
  mesh.position.set(x, getGroundHeight(x, z) + 0.012, z);
  mesh.rotation.y = rotY;
  mesh.scale.set(rx * 0.72, 1, rz * 0.72);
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
  const brookActive = z > -13.5 && z < 12.5 ? 1.0 : 0.0;
  // Gentle step-cascade drop of 14cm downstream past z = -1.35m (`06_stylized_pop_target_view.jpg` mini waterfall riffle!)
  const cascadeDrop = THREE.MathUtils.smoothstep(-0.95, -1.75, z) * -0.14;
  const brookDip = Math.exp(-Math.pow((x - bx) / 0.68, 2)) * 0.28 * brookActive;

  // Gentle rolling Ghibli/@inomjlj1119 highland valley hills rising softly to Left (-X) and Right (+X) of the brook!
  const leftMeadowSlope = x < -0.8 ? Math.min(4.2, Math.pow(-0.8 - x, 1.12) * 0.095) : 0.0;
  const rightBankSlope = x > bx + 0.65 ? Math.min(3.8, Math.pow(x - (bx + 0.65), 1.10) * 0.085) : 0.0;
  const southRise = z > 4.6 ? Math.min(4.5, Math.pow(z - 4.6, 1.10) * 0.115) : 0.0;
  const valleyRoll =
    (Math.sin(x * 0.12 + z * 0.09) * 0.34 + Math.cos(z * 0.13 - x * 0.08) * 0.26) *
    THREE.MathUtils.clamp((Math.hypot(x, z) - 4.2) / 9.5, 0.0, 1.0);
  const microRoll = Math.sin(x * 0.34) * 0.032 + Math.cos(z * 0.30) * 0.028;
  return microRoll + leftMeadowSlope + rightBankSlope + southRise + valleyRoll + cascadeDrop - brookDip;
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

// Shared Real-Time Drifting Cloud-Shadow Uniform (`@DemiInsight` wind & cloud-shadow meadow benchmark!)
const windUniforms = { uTime: { value: 0.0 } };

// High-Detail Central Walkable Highland Meadow Terrain (`34m x 34m`, 136x136 grid)
const terrainGeo = new THREE.PlaneGeometry(34, 34, 136, 136);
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
  const dHearth = Math.hypot(x - -0.92, z - 1.42);
  const meadowWave = Math.sin(x * 0.55 + z * 0.45) * 0.045;

  // Warm sunlit yellow-green spring meadow matching cover_pasture.jpg (`RGB 148..194, 182..214, 96..114`!)
  let r = 0.56 + meadowWave * 0.7, gg = 0.73 + meadowWave * 0.7, b = 0.35 + meadowWave * 0.25;
  if (dBrook < 0.76 && z > -11.5 && z < 10.5) {
    const wt = Math.pow(1.0 - dBrook / 0.76, 0.75);
    r = THREE.MathUtils.lerp(r, 0.48, wt);
    gg = THREE.MathUtils.lerp(gg, 0.54, wt);
    b = THREE.MathUtils.lerp(b, 0.44, wt);
  } else if (dPath < 0.40) {
    const pt = (1.0 - dPath / 0.40) * 0.45;
    r = THREE.MathUtils.lerp(r, 0.62, pt);
    gg = THREE.MathUtils.lerp(gg, 0.68, pt);
    b = THREE.MathUtils.lerp(b, 0.38, pt);
  }
  if (dHearth < 0.42) {
    const ht = (1.0 - dHearth / 0.42) * 0.35;
    r = THREE.MathUtils.lerp(r, 0.58, ht);
    gg = THREE.MathUtils.lerp(gg, 0.66, ht);
    b = THREE.MathUtils.lerp(b, 0.36, ht);
  }
  tCol[i * 3] = Math.pow(Math.max(0, r), 2.2);
  tCol[i * 3 + 1] = Math.pow(Math.max(0, gg), 2.2);
  tCol[i * 3 + 2] = Math.pow(Math.max(0, b), 2.2);
}
terrainGeo.setAttribute("color", new THREE.BufferAttribute(tCol, 3));
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  vertexColors: true,
  roughness: 0.94,
  metalness: 0.0,
});
terrainMat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = windUniforms.uTime;
  shader.vertexShader =
    `varying vec3 vMeadowWPos;\n` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\nvMeadowWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
    );
  shader.fragmentShader =
    `uniform float uTime;\nvarying vec3 vMeadowWPos;\n` +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      // Soft painterly brushstroke mottling + real-time drifting cloud shadows + submerged riverbed sunlight caustics!
      float cWave = sin(vMeadowWPos.x * 0.085 + vMeadowWPos.z * 0.065 + uTime * 0.16)
                  * cos(vMeadowWPos.z * 0.075 - vMeadowWPos.x * 0.055 + uTime * 0.11);
      float cloudSun = smoothstep(-0.28, 0.32, cWave);
      diffuseColor.rgb *= mix(vec3(0.72, 0.86, 0.96), vec3(1.10, 1.12, 0.96), cloudSun);

      // Crystal riverbed sunlight caustic web strictly inside the brook channel!
      float bxHere = 1.28 + sin(vMeadowWPos.z * 0.40) * 0.34 + (vMeadowWPos.z > 0.4 ? (vMeadowWPos.z - 0.4) * 0.15 : 0.0);
      float inStream = 1.0 - smoothstep(0.32, 0.68, abs(vMeadowWPos.x - bxHere));
      if (inStream > 0.01) {
        vec2 cp = vMeadowWPos.xz * 5.6 + vec2(0.0, uTime * 0.95);
        float cw1 = abs(sin(cp.x + sin(cp.y * 1.3 + uTime * 0.8)) * cos(cp.y - cos(cp.x * 1.2 - uTime * 0.7)));
        float causticNet = pow(1.0 - clamp(cw1, 0.0, 1.0), 4.5);
        diffuseColor.rgb += vec3(0.42, 0.56, 0.48) * causticNet * inStream;
      }
      `
    );
};
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

// --- 360° Rolling Painterly Highland Valley Hills (`14m .. 108m`) + Majestic Snow-Capped Cobalt Alpine Mountains (`98m .. 155m`) ---
const oceanMat = { uniforms: { uTime: windUniforms.uTime } };
{
  const NR = 36;
  const NA = 120;
  const surPositions = [];
  const surUvs = [];
  const surColors = [];
  const surIndices = [];

  for (let ir = 0; ir <= NR; ir++) {
    const tr = ir / NR;
    const rad = 14.2 + Math.pow(tr, 1.55) * 96.0;
    for (let ia = 0; ia <= NA; ia++) {
      const ang = (ia / NA) * Math.PI * 2.0;
      const wx = Math.cos(ang) * rad;
      const wz = Math.sin(ang) * rad;

      const innerH = getGroundHeight(wx, wz);
      // Open scenic valley corridor toward North (`wz < 0, |wx| < 22`), flanked by lush rolling green hills on East, West, and South!
      const valleyCorridor = Math.exp(-Math.pow((wx - 2.0) / (16.0 + rad * 0.18), 2)) * (wz < 4.0 ? 1.0 : 0.0);
      const hillSwirl =
        Math.sin(wx * 0.055 + wz * 0.045) * 2.8 +
        Math.cos(wz * 0.08 - wx * 0.06) * 1.9 +
        Math.sin(ang * 4.0 + rad * 0.03) * 1.6;
      const baseRise = Math.pow(tr, 0.88) * (12.5 - valleyCorridor * 7.2) + hillSwirl * tr;
      const blend = THREE.MathUtils.smoothstep(tr, 0.0, 0.24);
      const wy = THREE.MathUtils.lerp(innerH - 0.04, baseRise, blend);

      surPositions.push(wx, wy, wz);
      surUvs.push(wx * 0.08, wz * 0.08);

      const aerial = THREE.MathUtils.clamp((rad - 22.0) / 96.0, 0.0, 0.65);
      const sunSlope = 0.5 + 0.5 * Math.sin(wx * 0.07 - wz * 0.05);
      const cr = THREE.MathUtils.lerp(0.49, 0.64, sunSlope);
      const cg = THREE.MathUtils.lerp(0.67, 0.79, sunSlope);
      const cb = THREE.MathUtils.lerp(0.32, 0.40, sunSlope);
      // Warm sunlit chartreuse hills melting smoothly into soft sage-sky valley distance (`cover_pasture.jpg` 1:1!)
      const sr = THREE.MathUtils.lerp(cr, 0.48, aerial);
      const sg = THREE.MathUtils.lerp(cg, 0.70, aerial);
      const sb = THREE.MathUtils.lerp(cb, 0.64, aerial);
      surColors.push(Math.pow(sr, 2.2), Math.pow(sg, 2.2), Math.pow(sb, 2.2));
    }
  }
  for (let ir = 0; ir < NR; ir++) {
    for (let ia = 0; ia < NA; ia++) {
      const a = ir * (NA + 1) + ia;
      const b = a + 1;
      const c = a + (NA + 1);
      const d = c + 1;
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
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
  });
  surMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader =
      `varying vec3 vSurWPos;\n` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvSurWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader =
      `uniform float uTime;\nvarying vec3 vSurWPos;\n` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
        #include <color_fragment>
        // Cohesive drifting cloud shadows + painterly hillside grass brushstrokes & distant white wildflower drifts!
        float cWave = sin(vSurWPos.x * 0.085 + vSurWPos.z * 0.065 + uTime * 0.16)
                    * cos(vSurWPos.z * 0.075 - vSurWPos.x * 0.055 + uTime * 0.11);
        float cloudSun = smoothstep(-0.28, 0.32, cWave);
        float stroke = sin(vSurWPos.x * 1.35 + sin(vSurWPos.z * 0.8)) * cos(vSurWPos.z * 1.15 - cos(vSurWPos.x * 0.7));
        diffuseColor.rgb *= (0.91 + 0.11 * stroke);
        float flowerDrift = smoothstep(0.66, 0.92, sin(vSurWPos.x * 0.32 + vSurWPos.z * 0.24) * cos(vSurWPos.z * 0.38 - vSurWPos.x * 0.19));
        float flowerDots = smoothstep(0.86, 0.96, sin(vSurWPos.x * 3.8) * cos(vSurWPos.z * 3.6));
        float nearHill = 1.0 - smoothstep(18.0, 56.0, length(vSurWPos.xz));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.80), flowerDrift * flowerDots * nearHill * 0.55);
        diffuseColor.rgb *= mix(vec3(0.72, 0.86, 0.96), vec3(1.06, 1.08, 0.95), cloudSun);
        `
      );
  };
  const surMesh = new THREE.Mesh(surGeo, surMat);
  scene.add(surMesh);

  // 360° Stylized Painterly Snow-Capped Cobalt-Blue Alpine Mountain Crown (Horizon-Proportioned for Wide Cerulean Sky!)
  const MR = 18;
  const MA = 160;
  const mPos = [];
  const mIdx = [];
  for (let ir = 0; ir <= MR; ir++) {
    const tr = ir / MR;
    const rad = 112.0 + tr * 54.0;
    const ridgeProfile = Math.sin(tr * Math.PI);
    for (let ia = 0; ia <= MA; ia++) {
      const ang = (ia / MA) * Math.PI * 2.0;
      const wx = Math.cos(ang) * rad;
      const wz = Math.sin(ang) * rad;
      const northFocus = 0.60 + 0.56 * Math.exp(-Math.pow(Math.sin(ang * 0.5 + Math.PI * 0.25), 2) * 2.4);
      // Sharp jagged alpine ridges (`1 - abs(sin(...))` gives triangular rocky alpine peaks instead of round domes!)
      const p1 = 1.0 - Math.abs(Math.sin(ang * 5.5 + 0.55));
      const p2 = (1.0 - Math.abs(Math.cos(ang * 13.0 - 0.8))) * 0.55;
      const p3 = (1.0 - Math.abs(Math.sin(ang * 27.0 + tr * 3.5))) * 0.28;
      const peakH = (7.5 + (Math.pow(p1, 1.35) * 14.5 + p2 * 6.8 + p3 * 3.2) * northFocus) * Math.pow(ridgeProfile, 0.82);
      mPos.push(wx, -0.6 + peakH, wz);
    }
  }
  for (let ir = 0; ir < MR; ir++) {
    for (let ia = 0; ia < MA; ia++) {
      const a = ir * (MA + 1) + ia;
      const b = a + 1;
      const c = a + (MA + 1);
      const d = c + 1;
      mIdx.push(a, b, c, b, d, c);
    }
  }
  const mtnGeo = new THREE.BufferGeometry();
  mtnGeo.setAttribute("position", new THREE.Float32BufferAttribute(mPos, 3));
  mtnGeo.setIndex(mIdx);
  mtnGeo.computeVertexNormals();

  const alpineMat = new THREE.ShaderMaterial({
    uniforms: { uSunDir: { value: sunLight.position.clone().normalize() } },
    vertexShader: `
      varying vec3 vWPos;
      varying vec3 vWNrm;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        vWNrm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      varying vec3 vWPos;
      varying vec3 vWNrm;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec3 N = normalize(vWNrm);
        float ndotl = dot(N, normalize(vec3(0.55, 0.52, 0.45)));
        float litBand = smoothstep(-0.06, 0.08, ndotl);

        // Soft atmospheric slate-cobalt mountain rock matching cover_pasture.jpg (#6e9eba .. #8ab6cc)
        vec3 rockShadow = vec3(0.41, 0.60, 0.73);
        vec3 rockLit    = vec3(0.52, 0.70, 0.80);
        vec3 col = mix(rockShadow, rockLit, litBand);

        // Crisp stylized snow-caps & diagonal snow gullies strictly on upper alpine ridges (60% slate-blue rock + 40% snow ridges!)
        float gully = vnoise(vec2(atan(vWPos.x, -vWPos.z) * 34.0 + vWPos.y * 0.22, vWPos.y * 0.30));
        float snowLine = 18.2 - gully * 5.8 - max(0.0, N.y - 0.42) * 3.2;
        float isSnow = smoothstep(snowLine, snowLine + 1.0, vWPos.y);
        vec3 snowShadow = vec3(0.76, 0.87, 0.93);
        vec3 snowLit    = vec3(0.95, 0.98, 0.99);
        col = mix(col, mix(snowShadow, snowLit, litBand), isSnow);

        // Atmospheric horizon mist at mountain base
        float baseMist = 1.0 - smoothstep(2.0, 10.5, vWPos.y);
        col = mix(col, vec3(0.64, 0.84, 0.89), baseMist * 0.62);
        gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(mtnGeo, alpineMat));
}

// --- Crystal-Clear Transparent Aquamarine Pebble Brook (`透き通る水の表現` + Bright Caustic Webs + Mini Step-Cascade!) ---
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
      vec2 flowUv = vec2(vWorldPos.x * 4.0, vWorldPos.z * 2.8 + uTime * 1.55);
      float r1 = vnoise(flowUv * 2.2);
      float r2 = vnoise(flowUv * 5.4 - vec2(uTime * 0.65, -uTime * 1.9));
      vec3 n = normalize(vec3((r1 - 0.5) * 0.28 + (r2 - 0.5) * 0.18, 1.0, (r2 - 0.5) * 0.26));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float fres = pow(1.0 - max(0.0, dot(n, V)), 3.4);

      // Pure crystal-clear aquamarine tint (80%+ transparent vertically so submerged colorful pebbles shine right through!)
      vec3 aquaTint  = vec3(0.18, 0.64, 0.68);
      vec3 skyRefl   = vec3(0.58, 0.88, 0.96);
      vec3 col = mix(aquaTint, skyRefl, clamp(fres * 0.82 + 0.14, 0.0, 0.92));

      // Painterly bright white-gold water surface caustic & ripple ribbons!
      vec2 cp = vWorldPos.xz * 4.8 + vec2(0.0, uTime * 1.15);
      float web = abs(sin(cp.x + sin(cp.y * 1.2 + uTime * 0.9)) * cos(cp.y - cos(cp.x * 1.1 - uTime * 0.8)));
      float surfaceWeb = smoothstep(0.84, 0.98, 1.0 - web);

      vec3 H = normalize(uSunDir + V);
      float spec = pow(max(0.0, dot(n, H)), 96.0);

      // Bubbling white foam at the mini stone step-cascade (z ~ -1.35m) and along mossy bank edges!
      float stepCascade = exp(-pow((vWorldPos.z - (-1.38)) / 0.36, 2.0)) * smoothstep(0.28, 0.68, r1 * 0.6 + r2 * 0.5);
      float bankMeniscus = (1.0 - smoothstep(0.03, 0.14, vUv.x) + smoothstep(0.86, 0.97, vUv.x)) * smoothstep(0.38, 0.72, r2);

      float whiteHighlight = clamp(spec * 1.2 + surfaceWeb * 0.58 + stepCascade * 0.88 + bankMeniscus * 0.42, 0.0, 1.0);
      col = mix(col, vec3(0.97, 0.995, 1.0), whiteHighlight);

      float bankFade = smoothstep(0.0, 0.09, vUv.x) * smoothstep(1.0, 0.91, vUv.x);
      float endFade  = smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
      float rawAlpha = 0.22 + fres * 0.38 + whiteHighlight * 0.64;
      gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), bankFade * endFade * clamp(rawAlpha, 0.0, 0.94));
    }
  `,
});
const brookGeo = new THREE.PlaneGeometry(1.18, 21.0, 32, 128);
brookGeo.rotateX(-Math.PI * 0.5);
const bPos = brookGeo.attributes.position;
for (let i = 0; i < bPos.count; i++) {
  const lx = bPos.getX(i);
  const lz = bPos.getZ(i) - 0.5;
  const wx = getBrookX(lz) + lx;
  bPos.setX(i, wx);
  bPos.setZ(i, lz);
  bPos.setY(i, getGroundHeight(getBrookX(lz), lz) + 0.185);
}
brookGeo.computeVertexNormals();
scene.add(new THREE.Mesh(brookGeo, brookMat));

// 440 Vivid Multi-Colored Submerged Riverbed Pebbles (with Underwater Caustic Shader!) + 130 Moss-Capped Bank Boulders!
const cobbleGeo = new THREE.IcosahedronGeometry(0.095, 2);
{
  const cp = cobbleGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {
    const vx = cp.getX(i), vy = cp.getY(i), vz = cp.getZ(i);
    const warp = 0.88 + 0.18 * Math.sin(vx * 22.0 + vy * 15.0) * Math.cos(vz * 20.0);
    cp.setXYZ(i, vx * warp, vy * warp * 0.68, vz * warp);
  }
  cobbleGeo.computeVertexNormals();
}
const cc0RockDiff = loadCC0Tex("./assets/textures/cc0_brook_rocks_diff.jpg", 2, 2, true);
const cc0RockNor = loadCC0Tex("./assets/textures/cc0_brook_rocks_nor_gl.jpg", 2, 2, false);
const wetCobbleMat = new THREE.MeshStandardMaterial({
  map: cc0RockDiff,
  normalMap: cc0RockNor,
  normalScale: new THREE.Vector2(0.55, 0.55),
  color: 0xffffff,
  roughness: 0.18,
  metalness: 0.02,
});
wetCobbleMat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = windUniforms.uTime;
  shader.vertexShader =
    `varying vec3 vCobWPos;\n` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vec4 cobLocal = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        cobLocal = instanceMatrix * cobLocal;
      #endif
      vCobWPos = (modelMatrix * cobLocal).xyz;
      `
    );
  shader.fragmentShader =
    `uniform float uTime;\nvarying vec3 vCobWPos;\n` +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec2 cp = vCobWPos.xz * 5.6 + vec2(0.0, uTime * 0.95);
      float cw = abs(sin(cp.x + sin(cp.y * 1.3 + uTime * 0.8)) * cos(cp.y - cos(cp.x * 1.2 - uTime * 0.7)));
      float cNet = pow(1.0 - clamp(cw, 0.0, 1.0), 4.0);
      diffuseColor.rgb = diffuseColor.rgb * vec3(0.88, 1.02, 1.04) + vec3(0.45, 0.58, 0.52) * cNet;
      `
    );
};

const dryBoulderMat = new THREE.MeshStandardMaterial({
  map: cc0RockDiff,
  normalMap: cc0RockNor,
  normalScale: new THREE.Vector2(0.65, 0.65),
  color: 0xffffff,
  roughness: 0.82,
  metalness: 0.01,
});
dryBoulderMat.onBeforeCompile = (shader) => {
  shader.vertexShader =
    `varying vec3 vRockWNrm;\nvarying vec3 vRockWPos;\n` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vec4 rkPos = vec4(transformed, 1.0);
      vec3 rkNrm = objectNormal;
      #ifdef USE_INSTANCING
        rkPos = instanceMatrix * rkPos;
        rkNrm = mat3(instanceMatrix) * rkNrm;
      #endif
      vRockWPos = (modelMatrix * rkPos).xyz;
      vRockWNrm = normalize(mat3(modelMatrix) * rkNrm);
      `
    );
  shader.fragmentShader =
    `varying vec3 vRockWNrm;\nvarying vec3 vRockWPos;\n` +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      // Lush painterly green moss caps on upward-facing bank boulders!
      float mossMask = smoothstep(0.48, 0.74, vRockWNrm.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.58, 0.24), mossMask * 0.68);
      `
    );
};

const wetCobbleInst = new THREE.InstancedMesh(cobbleGeo, wetCobbleMat, 440);
const dummyM = new THREE.Object3D();

const pebblePalette = [
  [0.74, 0.58, 0.40], // Warm golden-ochre river stone
  [0.44, 0.60, 0.65], // Cool slate-blue river cobble
  [0.48, 0.65, 0.45], // Jade-moss green stone
  [0.74, 0.52, 0.42], // Warm terracotta pebble
  [0.72, 0.75, 0.72], // Pale smooth granite pebble
];
for (let i = 0; i < 440; i++) {
  const t = i / 440;
  const bz = -9.8 + t * 19.6;
  const spread = (((i * 73 + 19) % 100) / 100 - 0.5) * 1.06;
  const bx = getBrookX(bz) + spread;
  const by = getGroundHeight(bx, bz) + 0.018;
  dummyM.position.set(bx, by, bz);
  dummyM.rotation.set((i * 1.1) % 3.1, (i * 2.3) % 6.2, (i * 0.7) % 3.1);
  const s = 0.42 + ((i * 31) % 11) * 0.055;
  dummyM.scale.set(s * 1.32, s * 0.48, s * 1.12);
  dummyM.updateMatrix();
  wetCobbleInst.setMatrixAt(i, dummyM.matrix);
  const pal = pebblePalette[i % pebblePalette.length];
  const br = 0.88 + ((i * 17) % 7) * 0.05;
  wetCobbleInst.setColorAt(i, new THREE.Color(pal[0] * br, pal[1] * br, pal[2] * br));
}
scene.add(wetCobbleInst);
// NOTE: Bank & cascade boulders now use our 3 high-subdivision sculpted Blender `RiverBoulder_A/B/C` meshes mounted in `loadAllAssets()`!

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

// --- Stylized Painterly Spring Meadow (`512x512` Lush Grass + 1,850 Swaying 3D White Daisies & Wildflowers!) ---
function buildBotanicalMeadowAtlas() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  let s = 441297;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 24 soft painterly warm-sunlit spring grass blades (`cover_pasture.jpg` measured `#568e4a -> #8bbd4e -> #c8de6e`!)
  for (let i = 0; i < 24; i++) {
    const x0 = 38 + (i / 23) * 436 + (rnd() - 0.5) * 14;
    const y0 = 510;
    const h = 235 + rnd() * 245;
    const lean = (rnd() - 0.5) * 125;
    const x1 = x0 + lean;
    const y1 = 510 - h;
    const cx = (x0 + x1) * 0.5 - lean * 0.20;
    const cy = 510 - h * 0.56;
    const wBase = 9.0 + rnd() * 6.5;

    const grad = g.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0.0, "#508a48");
    grad.addColorStop(0.38, rnd() > 0.45 ? "#7db748" : "#71ac44");
    grad.addColorStop(0.78, rnd() > 0.4 ? "#aed45e" : "#a1ca54");
    grad.addColorStop(1.0, "#d2e678");

    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x0 - wBase, y0);
    g.quadraticCurveTo(cx - wBase * 0.52, cy, x1, y1);
    g.quadraticCurveTo(cx + wBase * 0.52, cy, x0 + wBase, y0);
    g.closePath();
    g.fill();

    g.strokeStyle = "rgba(186, 232, 112, 0.32)";
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(cx, cy, x1, y1);
    g.stroke();
  }

  // Soft clover trefoil leaves nestled near the tuft base
  for (let cIdx = 0; cIdx < 5; cIdx++) {
    const lx = 76 + cIdx * 90 + (rnd() - 0.5) * 20;
    const ly = 448 + rnd() * 32;
    for (let lf = 0; lf < 3; lf++) {
      const a = lf * ((Math.PI * 2) / 3) - Math.PI * 0.5;
      const px = lx + Math.cos(a) * 12;
      const py = ly + Math.sin(a) * 10;
      g.fillStyle = "#3d7f2c";
      g.beginPath();
      g.arc(px, py, 10.0, 0, Math.PI * 2);
      g.fill();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildCrossedBotanicalTuftGeo() {
  const positions = [];
  const uvs = [];
  const indices = [];
  const planes = [
    { yaw: 0.0, w: 0.155, h: 0.255, bend: 0.036 },
    { yaw: Math.PI * 0.52, w: 0.155, h: 0.24, bend: -0.032 },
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
  // Upward hemisphere foliage normal transfer so grass melts smoothly into the painted meadow terrain!
  const nAttr = g.attributes.normal;
  for (let ni = 0; ni < nAttr.count; ni++) {
    const nx = nAttr.getX(ni) * 0.14;
    const ny = 0.96;
    const nz = nAttr.getZ(ni) * 0.14;
    const nl = Math.hypot(nx, ny, nz) || 1.0;
    nAttr.setXYZ(ni, nx / nl, ny / nl, nz / nl);
  }
  nAttr.needsUpdate = true;
  return g;
}

const meadowAtlasTex = buildBotanicalMeadowAtlas();
const grassMat = new THREE.MeshStandardMaterial({
  map: meadowAtlasTex,
  alphaTest: 0.32,
  color: 0xffffff,
  roughness: 0.88,
  metalness: 0.0,
  side: THREE.DoubleSide,
});
grassMat.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = windUniforms.uTime;
  shader.vertexShader =
    `uniform float uTime;\nvarying float vBladeH;\nvarying vec3 vGrassWPos;\n` +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vBladeH = uv.y;
      vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float gust = sin(uTime * 1.85 + instPos.x * 0.65 + instPos.z * 0.55) * 0.062
                 + sin(uTime * 3.1 + instPos.x * 1.6) * 0.022;
      transformed.x += gust * uv.y * uv.y;
      transformed.z += gust * 0.65 * uv.y * uv.y;
      vGrassWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      `
    );
  shader.fragmentShader =
    `uniform float uTime;\nvarying float vBladeH;\nvarying vec3 vGrassWPos;\n` +
    shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      float cWave = sin(vGrassWPos.x * 0.085 + vGrassWPos.z * 0.065 + uTime * 0.16)
                  * cos(vGrassWPos.z * 0.075 - vGrassWPos.x * 0.055 + uTime * 0.11);
      float cloudSun = smoothstep(-0.28, 0.32, cWave);
      diffuseColor.rgb *= mix(0.76, 1.06, pow(vBladeH, 0.70));
      diffuseColor.rgb *= mix(vec3(0.76, 0.89, 0.96), vec3(1.04, 1.05, 0.96), cloudSun);
      `
    );
};

const GRASS_COUNT = 21500;
const grassInst = new THREE.InstancedMesh(buildCrossedBotanicalTuftGeo(), grassMat, GRASS_COUNT);
grassInst.receiveShadow = true;

let gIdx = 0;
let seedG = 77123;
const nextRand = () => {
  seedG = (seedG * 1664525 + 1013904223) >>> 0;
  return seedG / 4294967296.0;
};

while (gIdx < GRASS_COUNT) {
  const tier = gIdx < 12000 ? 0 : gIdx < 17500 ? 1 : 2;
  const span = tier === 0 ? 8.6 : tier === 1 ? 19.0 : 34.0;
  const rx = (nextRand() - 0.50) * span;
  const rz = (nextRand() - 0.52) * span;
  const dBrook = Math.abs(rx - getBrookX(rz));
  const dPath = getFootpathDist(rx, rz);
  // Keep lush grass around bench, while clearing a neat front hearth apron around Shichirin, DoughBox & Uchiwa so the glowing front fire window & tools show clearly!
  const dShichi = Math.hypot(rx - -0.92, (rz - 1.50) * 0.82);
  const dDough = Math.hypot(rx - -0.54, (rz - 1.52) * 0.82);
  if ((dBrook < 0.50 && rz > -11.5 && rz < 9.5) || dPath < 0.24 || dShichi < 0.36 || dDough < 0.28) continue;
  const gy = getGroundHeight(rx, rz);

  dummyM.position.set(rx, gy - 0.015, rz);
  dummyM.rotation.set((nextRand() - 0.5) * 0.14, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.14);
  const dFocalHearth = Math.hypot(rx - -0.45, rz - 1.25);
  const hearthTaper = THREE.MathUtils.clamp((dFocalHearth - 0.20) / 0.65, 0.52, 1.0);
  const tallWild = dFocalHearth > 2.6 && nextRand() < 0.30 ? 1.32 : 1.0;
  const hScale = (0.68 + nextRand() * 0.58) * hearthTaper * tallWild;
  dummyM.scale.set(0.92 + nextRand() * 0.44, hScale, 0.92 + nextRand() * 0.44);
  dummyM.updateMatrix();
  grassInst.setMatrixAt(gIdx, dummyM.matrix);

  // Warm golden-chartreuse variation (`cover_pasture.jpg` warm sunlit spring grass!)
  const col = new THREE.Color().setHSL(
    0.222 + (nextRand() - 0.5) * 0.032,
    0.34,
    0.86 + (nextRand() - 0.5) * 0.08
  );
  grassInst.setColorAt(gIdx, col);
  gIdx++;
}
scene.add(grassInst);

// 1,850 Swaying Painterly 5-Petal White Daisies & Sunny Yellow Wildflowers (`06_stylized_pop_target_view.jpg` 1:1!)
{
  const buildDaisyWildflowerTexture = () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 256, 256);
    const cx = 128, cy = 128;
    // 7 plump painterly petals with cool-cerulean base shadow & creamy white tips
    const nPetals = 7;
    for (let p = 0; p < nPetals; p++) {
      const a = (p / nPetals) * Math.PI * 2 + 0.15;
      g.save();
      g.translate(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
      g.rotate(a);
      const pg = g.createRadialGradient(-16, 0, 4, 8, 0, 56);
      pg.addColorStop(0.0, "#d8eaf2");
      pg.addColorStop(0.35, "#ffffff");
      pg.addColorStop(1.0, "#fdfcf4");
      g.fillStyle = pg;
      g.beginPath();
      g.ellipse(0, 0, 52, 28, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(130, 168, 184, 0.35)";
      g.lineWidth = 2.0;
      g.stroke();
      g.restore();
    }
    // Warm golden-amber pollen disc center
    const cg = g.createRadialGradient(cx - 4, cy - 4, 3, cx, cy, 32);
    cg.addColorStop(0.0, "#ffe46b");
    cg.addColorStop(0.65, "#f5ab24");
    cg.addColorStop(1.0, "#c87816");
    g.fillStyle = cg;
    g.beginPath();
    g.arc(cx, cy, 30, 0, Math.PI * 2);
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // 3D Stemmed Wildflower Geometry: Cupped upward blossom + slender leafy green stalk underneath (`cover_pasture.jpg`!)
  const flowerHeadGeo = (() => {
    const pos = [], nrm = [], uvs = [], idx = [];
    // Part A: Cupped blossom head (UV y in [0.5 .. 1.0] or full [0..1] on blossom)
    const head = new THREE.PlaneGeometry(0.088, 0.088, 2, 2);
    head.rotateX(-Math.PI * 0.36);
    const hp = head.attributes.position, hu = head.attributes.uv, hi = head.index;
    for (let i = 0; i < hp.count; i++) {
      const vx = hp.getX(i), vz = hp.getZ(i);
      pos.push(vx, hp.getY(i) + 0.175 + (vx * vx + vz * vz) * 1.3, vz);
      nrm.push(0.0, 1.0, 0.0);
      uvs.push(hu.getX(i), hu.getY(i));
    }
    for (let i = 0; i < hi.count; i++) idx.push(hi.getX(i));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  })();

  const daisyMat = new THREE.MeshStandardMaterial({
    map: buildDaisyWildflowerTexture(),
    alphaTest: 0.36,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  daisyMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader =
      `uniform float uTime;\n` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        vec3 instP = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float sway = sin(uTime * 2.0 + instP.x * 0.8 + instP.z * 0.7) * 0.038;
        transformed.x += sway;
        transformed.z += sway * 0.6;
        `
      );
  };

  const FLOWER_COUNT = 1850;
  const flowerInst = new THREE.InstancedMesh(flowerHeadGeo, daisyMat, FLOWER_COUNT);
  let fPlaced = 0;
  let fTries = 0;
  while (fPlaced < FLOWER_COUNT && fTries < 9000) {
    fTries++;
    let cx, cz;
    if (fPlaced < 560) {
      // Rich floral drifts lining both banks of the crystal-clear brook (`06_stylized_pop_target_view.jpg`!)
      cz = -9.5 + nextRand() * 14.5;
      const side = fPlaced % 2 === 0 ? 1 : -1;
      cx = getBrookX(cz) + side * (0.58 + Math.pow(nextRand(), 1.4) * 1.35);
    } else if (fPlaced < 1020) {
      // Foreground & tree-root wildflower clusters
      cx = (nextRand() - 0.54) * 7.8;
      cz = -2.8 + nextRand() * 6.4;
    } else {
      // Sunlit mid-ground hillside wildflower ribbons (`z = -3 .. -20m`)
      cx = (nextRand() - 0.48) * 24.0;
      cz = -20.5 + nextRand() * 23.0;
      // Cluster in organic meadow patches
      if (Math.sin(cx * 0.55 + cz * 0.42) + Math.cos(cz * 0.65 - cx * 0.35) < -0.15) continue;
    }
    const dBrook = Math.abs(cx - getBrookX(cz));
    if (dBrook < 0.56 || getFootpathDist(cx, cz) < 0.36 || Math.hypot(cx - 0.34, cz - 0.68) < 0.56) continue;
    const cy = getGroundHeight(cx, cz);
    dummyM.position.set(cx, cy + 0.015 + nextRand() * 0.045, cz);
    dummyM.rotation.set((nextRand() - 0.5) * 0.28, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.28);
    const sc = 0.72 + nextRand() * 0.58;
    dummyM.scale.set(sc, sc, sc);
    dummyM.updateMatrix();
    flowerInst.setMatrixAt(fPlaced, dummyM.matrix);
    // 84% creamy white daisies, 16% sunny golden buttercups
    const isYellow = nextRand() < 0.16;
    flowerInst.setColorAt(
      fPlaced,
      isYellow ? new THREE.Color(1.0, 0.88, 0.28) : new THREE.Color(1.0, 0.995, 0.97)
    );
    fPlaced++;
  }
  flowerInst.count = fPlaced;
  scene.add(flowerInst);
}

// Waterside Tall Sedge/Reed Clumps (`小川岸のイグサ・スゲ株` matching right & left brook banks!)
{
  const sedgeInst = new THREE.InstancedMesh(buildCrossedBotanicalTuftGeo(), grassMat, 76);
  for (let i = 0; i < 76; i++) {
    const sz = -6.2 + (i / 76) * 13.6;
    const side = i % 3 === 0 ? -1 : 1;
    const sx = getBrookX(sz) + side * (0.50 + nextRand() * 0.32);
    const sy = getGroundHeight(sx, sz);
    dummyM.position.set(sx, sy - 0.02, sz);
    dummyM.rotation.set((nextRand() - 0.5) * 0.2, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.2);
    dummyM.scale.set(1.18, 1.85 + nextRand() * 0.75, 1.18);
    dummyM.updateMatrix();
    sedgeInst.setMatrixAt(i, dummyM.matrix);
    sedgeInst.setColorAt(i, new THREE.Color(0.66, 0.88, 0.54));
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

// --- Real Photographic 3-Stage Senbei Textures (`01_ref_props_and_senbei.jpg` Extracted Raw -> Puff -> Golden + Normal!) ---
const senbeiTexRaw = (() => {
  const t = texLoader.load("./assets/textures/senbei_raw_diff.jpg");
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const senbeiTexPuff = (() => {
  const t = texLoader.load("./assets/textures/senbei_puff_diff.jpg");
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const senbeiTexGold = (() => {
  const t = texLoader.load("./assets/textures/senbei_gold_diff.jpg");
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const senbeiTexGoldNor = texLoader.load("./assets/textures/senbei_gold_nor.jpg");

// Shared Planar-Cap Senbei Disc Geometry (`R = 0.070m`, crisp blister-ready cap vertices & radial-free UVs)
function buildSenbeiDiscGeometry() {
  const R = 0.070;
  const H = 0.013;
  const geo = new THREE.CylinderGeometry(R, R * 0.98, H, 32, 2, false);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    // Map full round cracker face cleanly into `[0.06 .. 0.94]` of the extracted photo disc!
    const u = (px / (R * 2.0)) * 0.88 + 0.50;
    const v = (-pz / (R * 2.0)) * 0.88 + 0.50;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  geo.userData.basePos = Float32Array.from(pos.array);
  return geo;
}

function buildPainterlyLeafClusterTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  let s = 918273;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 5 airy painterly leaf sub-bouquets with natural sky-gaps & subtle internal AO depth (`06_stylized_pop_target_view.jpg`!)
  const hubs = [
    [256, 210], [168, 258], [344, 256], [202, 336], [312, 332],
  ];
  for (let hi = 0; hi < hubs.length; hi++) {
    const [hx, hy] = hubs[hi];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + rnd() * 0.55;
      const rad = 18 + rnd() * 54;
      const lx = hx + Math.cos(ang) * rad;
      const ly = hy + Math.sin(ang) * rad * 0.88;
      const rx = 28 + rnd() * 19;
      const ry = 17 + rnd() * 11;
      const rot = ang + (rnd() - 0.5) * 0.65;

      g.save();
      g.translate(lx, ly);
      g.rotate(rot);
      // Darker inner leaf AO toward bottom of sub-bouquet, brighter toward top tips!
      const tipLift = Math.max(0, Math.min(1, (380 - ly) / 240));
      const shade = Math.round(168 + tipLift * 72 + rnd() * 15);
      g.fillStyle = `rgb(${shade - 8}, ${shade}, ${shade - 14})`;
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(45, 88, 42, 0.28)";
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// `@HakimiHamizi` / `@jarvinart` Spherical-Normal-Transferred 3D Fluffy Foliage Puff Cluster!
function buildPainterlyFoliagePuffGeo() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let s = 551029;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  const CARDS = 26;
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const v = new THREE.Vector3();
  let baseV = 0;

  for (let i = 0; i < CARDS; i++) {
    // Fibonacci hemisphere/oblate-sphere distribution for plump rounded tree bough puffs
    const phi = Math.acos(1 - 2 * ((i + 0.5) / CARDS));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rShell = 0.34 + rnd() * 0.22;
    const cx = Math.sin(phi) * Math.cos(theta) * rShell * 1.18;
    const cy = Math.cos(phi) * rShell * 0.88 + 0.06;
    const cz = Math.sin(phi) * Math.sin(theta) * rShell * 1.18;

    // Outward spherical normal for this puff card (`Spherical Normal Transfer`!)
    const sn = new THREE.Vector3(cx, cy * 1.25 + 0.16, cz).normalize();

    // Varied card orientations so puff reads 3D and fluffy from every 360° camera angle
    eul.set((rnd() - 0.5) * 1.5, theta + (rnd() - 0.5) * 1.4, (rnd() - 0.5) * 1.2);
    q.setFromEuler(eul);
    const hw = 0.34 + rnd() * 0.10;
    const hh = 0.30 + rnd() * 0.09;
    const corners = [
      [-hw, -hh, 0], [hw, -hh, 0], [hw, hh, 0], [-hw, hh, 0],
    ];
    for (const [lx, ly, lz] of corners) {
      v.set(lx, ly, lz).applyQuaternion(q);
      const px = cx + v.x, py = cy + v.y, pz = cz + v.z;
      positions.push(px, py, pz);
      const vn = new THREE.Vector3(px, py * 1.25 + 0.18, pz).normalize().lerp(sn, 0.35).normalize();
      normals.push(vn.x, vn.y, vn.z);
    }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3);
    baseV += 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  return g;
}

function createSenbeiMesh() {
  const geo = buildSenbeiDiscGeometry();
  const cookUniforms = {
    tRaw: { value: senbeiTexRaw },
    tPuff: { value: senbeiTexPuff },
    tGold: { value: senbeiTexGold },
    uStagePuff: { value: 0.0 },
    uStageGold: { value: 0.0 },
    uCharAmt: { value: 0.0 },
    uAshAmt: { value: 0.0 },
  };
  const mat = new THREE.MeshStandardMaterial({
    map: senbeiTexGold,
    normalMap: senbeiTexGoldNor,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xffffff,
    roughness: 0.56,
    metalness: 0.0,
  });
  mat.userData.cookUniforms = cookUniforms;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, cookUniforms);
    shader.fragmentShader =
      `uniform sampler2D tRaw;\nuniform sampler2D tPuff;\nuniform sampler2D tGold;\nuniform float uStagePuff;\nuniform float uStageGold;\nuniform float uCharAmt;\nuniform float uAshAmt;\n` +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
        vec4 cRawS  = texture2D(tRaw, vMapUv);
        vec4 cPuffS = texture2D(tPuff, vMapUv);
        vec4 cGoldS = texture2D(tGold, vMapUv);
        vec3 senCol = mix(cRawS.rgb, cPuffS.rgb, uStagePuff);
        senCol = mix(senCol, cGoldS.rgb * vec3(1.06, 1.00, 0.92), uStageGold);
        senCol = mix(senCol, vec3(0.11, 0.085, 0.07), uCharAmt);
        senCol = mix(senCol, vec3(0.74, 0.73, 0.70), uAshAmt);
        diffuseColor.rgb *= senCol;
        `
      );
  };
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

  // Real-time 3D vertex blistering (`ぷくっ！` plump golden dome + organic rice-cracker blister pockets!)
  const pos = mesh.geometry.attributes.position;
  const base = mesh.geometry.userData.basePos;
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3];
    const by = base[i * 3 + 1];
    const bz = base[i * 3 + 2];
    const rNorm = Math.min(1.0, Math.hypot(bx, bz) / 0.070);
    const dome = Math.cos(rNorm * Math.PI * 0.5) * 0.011 * puffAmt;
    const blister =
      (Math.sin(bx * 92.0 + 0.6) * Math.cos(bz * 92.0 - 0.4) +
        0.5 * Math.sin(bx * 145.0 - bz * 128.0)) *
      0.0038 *
      puffAmt;
    pos.setXYZ(
      i,
      bx * (1.0 + 0.065 * puffAmt),
      by + (by > 0 ? dome + Math.max(0, blister) : -dome * 0.25),
      bz * (1.0 + 0.065 * puffAmt)
    );
  }
  pos.needsUpdate = true;
  mesh.geometry.computeVertexNormals();

  // Drive real 3-stage photographic texture crossfade (`senbei_raw` -> `senbei_puff` -> `senbei_gold` -> `char`)
  const cu = mesh.material.userData.cookUniforms;
  if (cu) {
    cu.uStagePuff.value = THREE.MathUtils.smoothstep(blendCook, 0.12, 0.52);
    cu.uStageGold.value = THREE.MathUtils.smoothstep(maxCook, 0.48, 0.88);
    cu.uCharAmt.value = THREE.MathUtils.smoothstep(maxCook, 1.18, 1.44);
    cu.uAshAmt.value = cracker.ashDust > 0.1 ? Math.min(0.56, cracker.ashDust * 0.62) : 0.0;
  }
  mesh.material.roughness = THREE.MathUtils.lerp(0.86, 0.48, THREE.MathUtils.smoothstep(maxCook, 0.35, 0.88));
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
  pos: new THREE.Vector3(-0.92, 0.0, 1.42),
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

const platePos = new THREE.Vector3(-0.14, 0.0, 1.00);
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
    // Artfully fanned/shingled golden senbei presentation matching cover_pasture.jpg (3 stacked left + 2 leaning at 24° right!)
    if (idx < 3) {
      cr.mesh.position.set(
        platePos.x - 0.028 + (idx % 2) * 0.014,
        baseY + idx * 0.014,
        platePos.z + (idx - 1) * 0.012
      );
      cr.mesh.rotation.set(0.04, idx * 0.6, -0.05);
    } else {
      const k = idx - 3;
      cr.mesh.position.set(
        platePos.x + 0.036 + k * 0.018,
        baseY + 0.022 + k * 0.008,
        platePos.z + 0.014 + k * 0.010
      );
      cr.mesh.rotation.set(0.28 + k * 0.06, 0.35 + k * 0.4, -0.34);
    }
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
    `高原の七輪で米ぬかせんべいを手焼きし、こじかのコハク＆しろやぎのムギを撫でて午後の記憶（${state.unlockedSketches.size}/6景）を綴りました。\n『ひだまり牧草手帖』\nhttps://mujinowa.github.io/pasture/\n#ひだまり牧草手帖 #mujinowa #ブラウザゲーム`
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
  if (z < -3.0) return "雪嶺を望む野花の見晴らし原";
  if (z > 3.6) return "南の牧柵と木戸の小径";
  if (Math.abs(x - getBrookX(z)) < 1.15) return "湧水玉砂利の透き通る小川";
  if (x < -2.3) return "西の広葉樹と杉牧柵の丘";
  return "木漏れ日と七輪の炉";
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
    worldProps.pine = grab("BroadleafTree_Hero") || grab("BlackPine_Hero");
    const treeVarBProto = grab("BroadleafTree_VarB") || worldProps.pine;
    worldProps.bench = grab("CedarBench_Weathered");
    worldProps.shichirin = grab("Shichirin_Brazier");
    worldProps.plate = grab("CeladonPlate");
    worldProps.doughBox = grab("DoughWoodBox");
    worldProps.tongsProto = grab("BambooTongs");
    worldProps.uchiwaProto = grab("UchiwaFan");
    const boulderProtos = [
      grab("RiverBoulder_A"),
      grab("RiverBoulder_B"),
      grab("RiverBoulder_C"),
    ].filter(Boolean);

    // 0. Mount High-Subdivision Sculpted Natural River Boulders (`RiverBoulder_A/B/C`) along Brook Banks & Waterfall Weir!
    if (boulderProtos.length > 0) {
      const riverStoneMat = new THREE.MeshStandardMaterial({
        map: cc0RockDiff,
        normalMap: cc0RockNor,
        normalScale: new THREE.Vector2(0.45, 0.45),
        color: 0xd0d6d2,
        roughness: 0.78,
        metalness: 0.01,
      });
      riverStoneMat.onBeforeCompile = (shader) => {
        shader.vertexShader =
          `varying vec3 vBldWNrm;\n` +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `
            #include <begin_vertex>
            vec3 bN = objectNormal;
            #ifdef USE_INSTANCING
              bN = mat3(instanceMatrix) * bN;
            #endif
            vBldWNrm = normalize(mat3(modelMatrix) * bN);
            `
          );
        shader.fragmentShader =
          `varying vec3 vBldWNrm;\n` +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
            #include <color_fragment>
            // Soft painterly moss kiss on upper rock crevices (cover_pasture.jpg smooth river boulders!)
            float moss = smoothstep(0.58, 0.88, vBldWNrm.y);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.64, 0.30), moss * 0.48);
            `
          );
      };

      const perProtoCounts = [46, 46, 46];
      const bInsts = boulderProtos.map((bp, bi) => {
        let bGeo = null;
        bp.traverse((m) => { if (m.isMesh && !bGeo) bGeo = m.geometry; });
        const inst = new THREE.InstancedMesh(bGeo, riverStoneMat, perProtoCounts[bi]);
        inst.castShadow = true;
        inst.receiveShadow = true;
        scene.add(inst);
        return inst;
      });
      const bIdxArr = [0, 0, 0];
      for (let i = 0; i < 138; i++) {
        const pSlot = i % bInsts.length;
        const localIdx = bIdxArr[pSlot]++;
        let bx, bz, s;
        if (i < 98) {
          bz = -9.0 + ((i * 1.43) % 18.0);
          const side = (i * 7) % 2 === 0 ? -1 : 1;
          bx = getBrookX(bz) + side * (0.45 + ((i * 37) % 10) * 0.032);
          s = 0.72 + ((i * 23) % 7) * 0.12;
        } else if (i < 118) {
          // Stepped natural river-stone weir across `z = -1.35m` (`cover_pasture.jpg` mini waterfall!)
          const u = (i - 98) / 19.0 - 0.5;
          bz = -1.35 + Math.sin(u * 5.0) * 0.10;
          bx = getBrookX(bz) + u * 1.14;
          s = 0.64 + (i % 4) * 0.12;
        } else {
          const ang = ((i - 118) / 20) * Math.PI * 2.0;
          const rad = 6.8 + (i % 5) * 2.2;
          bx = Math.cos(ang) * rad - 1.2;
          bz = Math.sin(ang) * rad;
          s = 0.85 + (i % 4) * 0.18;
        }
        const by = getGroundHeight(bx, bz) + 0.055;
        dummyM.position.set(bx, by, bz);
        dummyM.rotation.set(((i * 0.5) % 0.22) - 0.11, (i * 1.7) % 6.28, ((i * 0.4) % 0.22) - 0.11);
        dummyM.scale.set(s * 1.05, s * 0.86, s);
        dummyM.updateMatrix();
        bInsts[pSlot].setMatrixAt(localIdx, dummyM.matrix);
        const st = 0.88 + ((i * 13) % 6) * 0.035;
        bInsts[pSlot].setColorAt(localIdx, new THREE.Color(st * 0.98, st * 1.0, st * 0.99));
      }
    }

    // 1. Stylized Painterly 3-Tone Broadleaf Trees (Real Alpha-Cutout `木漏れ日` Dappled Shadows + Warm Spring Crown!)
    const leafClusterTex = buildPainterlyLeafClusterTexture();
    const foliagePuffGeo = buildPainterlyFoliagePuffGeo();
    const foliageDepthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: leafClusterTex,
      alphaTest: 0.44,
    });
    const foliageMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: leafClusterTex },
        uTime: windUniforms.uTime,
      },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vSphereNrm;
        varying vec3 vFolWPos;
        varying float vLocalPuffY;
        void main() {
          vUv = uv;
          vLocalPuffY = position.y;
          vec4 fPos = vec4(position, 1.0);
          vec3 fNrm = normal;
          #ifdef USE_INSTANCING
            fPos = instanceMatrix * fPos;
            fNrm = mat3(instanceMatrix) * fNrm;
          #endif
          vec4 wp = modelMatrix * fPos;
          float rustle = sin(uTime * 2.1 + wp.x * 1.1 + wp.y * 0.9 + wp.z * 0.8) * 0.032;
          wp.x += rustle;
          wp.y += rustle * 0.4;
          vFolWPos = wp.xyz;
          vSphereNrm = normalize(mat3(modelMatrix) * fNrm);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vSphereNrm;
        varying vec3 vFolWPos;
        varying float vLocalPuffY;
        void main() {
          vec4 texel = texture2D(uMap, vUv);
          if (texel.a < 0.44) discard;

          vec3 sunDir = normalize(vec3(0.48, 0.78, 0.42));
          float ndl = dot(normalize(vSphereNrm), sunDir) * 0.5 + 0.5;
          float crownGrad = clamp((vLocalPuffY + 0.45) / 0.95, 0.0, 1.0);
          float leafTone = ndl * 0.58 + crownGrad * 0.28 + (texel.g - 0.65) * 0.46;

          float cWave = sin(vFolWPos.x * 0.085 + vFolWPos.z * 0.065 + uTime * 0.16)
                      * cos(vFolWPos.z * 0.075 - vFolWPos.x * 0.055 + uTime * 0.11);
          float cloudSun = smoothstep(-0.28, 0.32, cWave);

          // Exact measured cover_pasture.jpg warm sunlit spring foliage: #377946 -> #6bb340 -> #b6de58!
          vec3 cDeepShadow = vec3(0.22, 0.47, 0.28);
          vec3 cMidGreen   = vec3(0.43, 0.70, 0.26);
          vec3 cSunCrown   = vec3(0.72, 0.87, 0.35);

          float band1 = smoothstep(0.40, 0.52, leafTone);
          float band2 = smoothstep(0.62, 0.74, leafTone);
          vec3 folCol = mix(cDeepShadow, cMidGreen, band1);
          folCol = mix(folCol, cSunCrown, band2);

          float dist = length(vFolWPos.xz);
          float aerial = clamp((dist - 10.0) / 38.0, 0.0, 0.46);
          folCol = mix(folCol, vec3(0.46, 0.69, 0.56), aerial);
          folCol *= mix(vec3(0.86, 0.93, 0.98), vec3(1.04, 1.04, 0.98), cloudSun);

          gl_FragColor = vec4(pow(clamp(folCol, 0.0, 1.0), vec3(2.2)), 1.0);
        }
      `,
    });

    // Warm Sunlit Ghibli Oak Bark Shader (`#4b382c` cool shadow -> `#755742` mid -> `#a88363` sunlit warm bark!)
    const warmBarkMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vWNrm;
        varying vec3 vWPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWPos = wp.xyz;
          vWNrm = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWNrm;
        varying vec3 vWPos;
        void main() {
          vec3 N = normalize(vWNrm);
          vec3 sunDir = normalize(vec3(0.52, 0.62, 0.48));
          float ndl = dot(N, sunDir) * 0.5 + 0.5;
          float ang = atan(N.x, N.z);
          float streak = sin(ang * 14.0 + vWPos.y * 5.5) * 0.5 + sin(ang * 29.0 - vWPos.y * 9.0) * 0.25;
          float tone = ndl + streak * 0.11 - smoothstep(2.0, 3.1, vWPos.y) * 0.15;

          vec3 barkShadow = vec3(0.24, 0.19, 0.16);
          vec3 barkMid    = vec3(0.39, 0.30, 0.23);
          vec3 barkSun    = vec3(0.55, 0.43, 0.32);
          vec3 col = mix(barkShadow, barkMid, smoothstep(0.30, 0.46, tone));
          col = mix(col, barkSun, smoothstep(0.60, 0.75, tone));

          float rootMoss = (1.0 - smoothstep(0.05, 0.35, vWPos.y)) * smoothstep(0.2, 0.7, N.y + 0.4);
          col = mix(col, vec3(0.42, 0.62, 0.28), rootMoss * 0.40);

          float aerial = clamp((length(vWPos.xz) - 10.0) / 38.0, 0.0, 0.46);
          col = mix(col, vec3(0.42, 0.60, 0.54), aerial);
          gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);
        }
      `,
    });

    const decorateBroadleafTree = (treeObj, canopyPuffs, castDappledShadow = false) => {
      treeObj.traverse((o) => {
        if (o.isMesh && o.name.includes("TrunkAndLimbs")) {
          o.material = warmBarkMat;
          o.castShadow = castDappledShadow;
        }
      });
      const puffInst = new THREE.InstancedMesh(foliagePuffGeo, foliageMat, canopyPuffs.length);
      puffInst.customDepthMaterial = foliageDepthMat;
      puffInst.castShadow = castDappledShadow;
      let pi = 0;
      for (const [bx, by, bz, sx, sy, sz] of canopyPuffs) {
        dummyM.position.set(bx, by, bz);
        dummyM.rotation.set(0, (pi * 1.37) % (Math.PI * 2), 0);
        dummyM.scale.set(sx, sy, sz);
        dummyM.updateMatrix();
        puffInst.setMatrixAt(pi++, dummyM.matrix);
      }
      treeObj.add(puffInst);
    };

    // Voluminous Billowing Cumulus-Style Ghibli Broadleaf Crown (`cover_pasture.jpg` left hero oak — fully encloses branch tips!)
    const heroCanopyPuffs = [
      [0.05, 3.85, 0.0, 1.62, 1.42, 1.62],
      [-0.88, 3.18, 0.38, 1.38, 1.22, 1.38],
      [0.95, 3.12, 0.32, 1.42, 1.24, 1.38],
      [0.78, 3.42, -0.68, 1.35, 1.20, 1.35],
      [-0.80, 3.35, -0.66, 1.36, 1.20, 1.34],
      [0.12, 3.48, 0.96, 1.32, 1.18, 1.32],
      [-0.12, 3.42, -0.98, 1.32, 1.18, 1.32],
      [1.36, 2.72, 0.16, 1.18, 1.04, 1.18],
      [-1.32, 2.76, 0.10, 1.18, 1.04, 1.18],
      [0.45, 2.68, 1.18, 1.15, 1.02, 1.15],
      [-0.38, 4.38, 0.16, 1.26, 1.14, 1.26],
      [0.48, 4.30, -0.14, 1.24, 1.12, 1.24],
      [0.04, 4.72, 0.02, 1.08, 0.98, 1.08],
      // Soft rounded root-collar bushes framing the trunk base (`cover_pasture.jpg`!)
      [0.54, 0.28, 0.24, 0.56, 0.45, 0.54],
      [-0.52, 0.28, 0.34, 0.54, 0.44, 0.52],
      [0.32, 0.24, -0.46, 0.50, 0.40, 0.50],
    ];

    if (worldProps.pine) {
      const px = -2.36, pz = -0.32;
      worldProps.pine.position.set(px, getGroundHeight(px, pz) - 0.04, pz);
      worldProps.pine.rotation.y = 0.32;
      addContactAoDisc(px + 0.06, pz, 1.15, 1.15, 0, 0.55);
      decorateBroadleafTree(worldProps.pine, heroCanopyPuffs, true);
      scene.add(worldProps.pine);

      const midTreeProto = (treeVarBProto || worldProps.pine).clone(true);
      if (treeVarBProto && treeVarBProto !== worldProps.pine) {
        decorateBroadleafTree(midTreeProto, heroCanopyPuffs.slice(0, 13), false);
      }
      const valleyBroadleafSpots = [
        [-5.6, -7.8, 0.92, 0.8], [-2.4, -12.6, 0.88, 2.1], [-10.0, -5.6, 1.05, -0.6],
        [-13.0, -15.0, 1.14, 1.5], [-7.0, -20.5, 1.02, 0.3], [-10.5, 4.4, 0.92, 2.4],
        [6.4, -5.8, 1.04, -1.1], [10.8, -10.2, 1.12, 0.6], [5.0, -17.2, 0.92, 1.9],
        [13.6, -3.4, 1.02, -2.0], [8.2, 5.8, 0.88, 1.2], [-3.4, 11.8, 0.98, 0.5],
        [4.2, 10.6, 0.90, -1.4], [-14.2, 1.2, 1.10, 2.8],
      ];
      for (const [dpx, dpz, dsc, dry] of valleyBroadleafSpots) {
        const dp = midTreeProto.clone(true);
        dp.position.set(dpx, getGroundHeight(dpx, dpz) - 0.08, dpz);
        dp.rotation.y = dry;
        dp.scale.setScalar(dsc);
        dp.traverse((o) => {
          if (o.isMesh) o.castShadow = false;
        });
        scene.add(dp);
      }
    }

    // Feathered Hand-Painted Stylized Conifer Spruces (`buildPainterlyConiferTexture` — ZERO Playmobil geometric cones!)
    {
      const buildPainterlyConiferTexture = () => {
        const c = document.createElement("canvas");
        c.width = 256;
        c.height = 512;
        const g = c.getContext("2d");
        g.clearRect(0, 0, 256, 512);
        let s = 339911;
        const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

        // Slender warm-brown spruce trunk core
        g.fillStyle = "#5b4636";
        g.fillRect(123, 86, 10, 418);

        // 9 irregular, feathery, horizontal anime conifer bough tiers from bottom to tip (`cover_pasture.jpg` valley pines!)
        for (let tier = 0; tier < 9; tier++) {
          const t = tier / 8.0; // 0 = bottom, 1 = spire tip
          const cy = 445 - t * 375;
          const halfW = (1.0 - Math.pow(t, 0.85)) * 96 + 14;
          const nPuffs = Math.max(3, Math.round(9 - t * 6));
          for (let k = 0; k < nPuffs; k++) {
            const u = nPuffs === 1 ? 0.0 : (k / (nPuffs - 1)) * 2.0 - 1.0;
            const px = 128 + u * halfW + (rnd() - 0.5) * 12;
            const py = cy + Math.abs(u) * 16 + (rnd() - 0.5) * 9;
            const rx = 20 + (1.0 - t) * 14 + rnd() * 8;
            const ry = 13 + (1.0 - t) * 8 + rnd() * 6;
            // Lit upper-right needle tufts vs cool sage-pine lower-left shadow!
            const isLit = u > -0.15 && rnd() > 0.25;
            g.fillStyle = isLit
              ? (t > 0.55 ? "#78b458" : "#62a052")
              : (t < 0.35 ? "#356c4a" : "#447e52");
            g.beginPath();
            g.ellipse(px, py, rx, ry, u * 0.32, 0, Math.PI * 2);
            g.fill();
          }
        }
        // Tapered feathery top leader spire
        g.fillStyle = "#76b256";
        g.beginPath();
        g.moveTo(128, 22);
        g.lineTo(116, 78);
        g.lineTo(140, 78);
        g.closePath();
        g.fill();
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };

      // Crossed 3-plane feathery conifer card geometry (`zero flat cone edges, natural painterly silhouette from every angle!`)
      const coniferPlanes = [];
      const cPos = [], cUv = [], cIdx = [];
      let cb = 0;
      for (let p = 0; p < 3; p++) {
        const yaw = (p / 3) * Math.PI;
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const hw = 1.25, h = 4.6;
        const pts = [[-hw, 0, 0], [hw, 0, 0], [hw, h, 0], [-hw, h, 0]];
        for (const [lx, ly, lz] of pts) {
          cPos.push(lx * cy - lz * sy, ly, lx * sy + lz * cy);
        }
        cUv.push(0, 0, 1, 0, 1, 1, 0, 1);
        cIdx.push(cb, cb + 1, cb + 2, cb, cb + 2, cb + 3);
        cb += 4;
      }
      const spruceGeo = new THREE.BufferGeometry();
      spruceGeo.setAttribute("position", new THREE.Float32BufferAttribute(cPos, 3));
      spruceGeo.setAttribute("uv", new THREE.Float32BufferAttribute(cUv, 2));
      spruceGeo.setIndex(cIdx);

      const spruceTex = buildPainterlyConiferTexture();
      const spruceMat = new THREE.ShaderMaterial({
        uniforms: { uMap: { value: spruceTex } },
        side: THREE.DoubleSide,
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vSWPos;
          void main() {
            vUv = uv;
            vec4 p = vec4(position, 1.0);
            #ifdef USE_INSTANCING
              p = instanceMatrix * p;
            #endif
            vec4 wp = modelMatrix * p;
            vSWPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          varying vec2 vUv;
          varying vec3 vSWPos;
          void main() {
            vec4 tx = texture2D(uMap, vUv);
            if (tx.a < 0.44) discard;
            float aerial = clamp((length(vSWPos.xz) - 12.0) / 36.0, 0.0, 0.54);
            vec3 col = mix(tx.rgb, vec3(0.50, 0.72, 0.64), aerial);
            gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);
          }
        `,
      });
      const spruceSpots = [
        [4.8, -15.2, 0.96], [6.4, -16.8, 0.84], [9.4, -16.5, 1.12], [11.0, -18.8, 1.02],
        [-3.6, -18.6, 0.88], [-5.4, -20.0, 1.06], [-11.2, -20.2, 1.16], [-13.8, -12.6, 1.04],
        [2.6, -24.5, 1.10], [7.2, -25.8, 1.22], [12.8, -22.5, 1.18], [-8.2, -26.0, 1.20],
        [-15.6, -18.0, 1.24], [15.4, -14.2, 1.14], [-12.2, 9.8, 0.98], [11.5, 8.8, 0.96],
      ];
      const spruceInst = new THREE.InstancedMesh(spruceGeo, spruceMat, spruceSpots.length);
      spruceSpots.forEach(([sx, sz, sc], idx) => {
        dummyM.position.set(sx, getGroundHeight(sx, sz) - 0.08, sz);
        dummyM.rotation.set(0, idx * 0.85, 0);
        dummyM.scale.set(sc, sc * (0.95 + (idx % 3) * 0.12), sc);
        dummyM.updateMatrix();
        spruceInst.setMatrixAt(idx, dummyM.matrix);
      });
      scene.add(spruceInst);

      // Compact Fluffy Rounded Hillside Bushes (`16` painterly green meadow shrubs dotting the valley slopes)
      const bushSpots = [
        [-4.2, -4.6, 0.52], [-6.5, -10.2, 0.64], [3.8, -7.8, 0.50], [5.4, -4.8, 0.56],
        [3.0, -12.2, 0.60], [-1.0, -15.4, 0.62], [8.0, -8.6, 0.66], [-8.4, -3.0, 0.58],
        [-4.6, 3.2, 0.52], [3.6, 2.8, 0.48], [5.8, 1.4, 0.56], [-7.6, -14.0, 0.68],
        [0.8, -11.8, 0.54], [-3.2, -11.2, 0.58], [6.2, -13.5, 0.62], [-9.6, -8.8, 0.60],
      ];
      const bushInst = new THREE.InstancedMesh(foliagePuffGeo, foliageMat, bushSpots.length);
      bushSpots.forEach(([bx, bz, bsc], idx) => {
        dummyM.position.set(bx, getGroundHeight(bx, bz) + 0.16 * bsc, bz);
        dummyM.rotation.set(0, idx * 1.9, 0);
        dummyM.scale.set(bsc * 1.15, bsc * 0.82, bsc * 1.15);
        dummyM.updateMatrix();
        bushInst.setMatrixAt(idx, dummyM.matrix);
      });
      scene.add(bushInst);
    }

    // 2. Compact Warm-Honey 3-Plank Joinery Cedar Bench (`cover_pasture.jpg` center-left!)
    if (worldProps.bench) {
      const bx = -0.22, bz = 1.04;
      worldProps.bench.position.set(bx, getGroundHeight(bx, bz), bz);
      worldProps.bench.rotation.y = 0.28;
      addContactAoDisc(bx, bz, 0.92, 0.44, 0.28, 0.55);
      worldProps.bench.traverse((o) => {
        if (o.isMesh) {
          o.userData.interact = "bench";
          if (o.material) {
            o.material.color.setHex(0xe8c49a);
            o.material.roughness = 0.80;
          }
        }
      });
      scene.add(worldProps.bench);
    }

    // 3. Hand-Thrown Speckled Mashiko Stoneware Plate on Cedar Bench
    if (worldProps.plate) {
      const by = worldProps.bench ? worldProps.bench.position.y : 0.0;
      platePos.set(-0.14, by + 0.39, 1.00);
      worldProps.plate.position.copy(platePos);
      worldProps.plate.traverse((o) => {
        if (o.isMesh) {
          o.userData.interact = "plate";
          if (o.material) {
            o.material.color.setHex(0xffffff);
            o.material.roughness = 0.26;
          }
        }
      });
      scene.add(worldProps.plate);
    }

    // 4. Diatomite Shichirin Brazier (`cover_pasture.jpg` foreground-left with Front Fire-Vent Window facing camera + Overhanging Rectangular Grill!)
    if (worldProps.shichirin) {
      const sx = -0.92, sz = 1.42;
      shichirin.pos.set(sx, getGroundHeight(sx, sz) + 0.032, sz);
      worldProps.shichirin.position.copy(shichirin.pos);
      // Face the glowing rectangular fire-vent window (`+Z` in glTF) right toward the camera (`cover_pasture.jpg` 1:1!)
      worldProps.shichirin.rotation.y = 0.22;
      emberLight.position.set(sx, shichirin.pos.y + 0.23, sz);
      addContactAoDisc(sx, sz, 0.44, 0.44, 0, 0.65);
      worldProps.shichirin.traverse((o) => {
        if (o.name.startsWith("AirShutter")) worldProps.airShutter = o;
        if (o.name.startsWith("CharcoalBed")) worldProps.charcoalBed = o;
        if (o.name.startsWith("GrillNet")) worldProps.grillNet = o;
        if (o.isMesh) {
          if (o.name.includes("Clay") && o.material) {
            // Warm sunlit cream-beige diatomite clay (`#e6d7bc` matching cover_pasture.jpg!)
            o.material.color.setHex(0xf6ead4);
            o.material.roughness = 0.84;
          }
          if (o.name.includes("AirShutter") || o.name.includes("AirVent")) {
            o.userData.interact = "air_vent";
          } else {
            o.userData.interact = "shichirin";
          }
        }
      });
      scene.add(worldProps.shichirin);
    }

    // 5. Warm Hinoki Dough Box (`米ぬか生生地の木箱`) nestled right between Shichirin & Bench (`cover_pasture.jpg` 1:1!)
    if (worldProps.doughBox) {
      const dx = -0.58, dz = 1.38;
      worldProps.doughBox.position.set(dx, getGroundHeight(dx, dz), dz);
      worldProps.doughBox.rotation.y = 0.34;
      addContactAoDisc(dx, dz, 0.30, 0.24, 0.34, 0.55);
      const liner = new THREE.Mesh(
        new THREE.BoxGeometry(0.215, 0.008, 0.155),
        new THREE.MeshStandardMaterial({ color: 0xece4d4, roughness: 0.94 })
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

      // Resting 3D Bamboo Uchiwa on the sunlit grass in front of DoughBox & Shichirin (`cover_pasture.jpg` 1:1!)
      const groundUchiwa = handVisuals.uchiwa.clone(true);
      const gux = -0.48, guz = 1.66;
      groundUchiwa.position.set(gux, getGroundHeight(gux, guz) + 0.024, guz);
      groundUchiwa.rotation.set(-Math.PI * 0.46, 0.25, -0.62);
      groundUchiwa.visible = true;
      groundUchiwa.traverse((o) => {
        if (o.isMesh) o.userData.interact = "uchiwa_hearth";
      });
      scene.add(groundUchiwa);

      // Leaning Bamboo Tongs resting inside `DoughWoodBox` (`06_stylized_pop_target_view.jpg` detail!)
      if (worldProps.tongsProto && worldProps.doughBox) {
        const boxTongs = worldProps.tongsProto.clone(true);
        boxTongs.position.set(0.06, 0.075, -0.02);
        boxTongs.rotation.set(0.62, 0.25, -0.35);
        worldProps.doughBox.add(boxTongs);
      }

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

  // Seed 5 plump golden-toasted rice-bran senbei on the stoneware plate (`06_stylized_pop_target_view.jpg` 1:1!)
  for (let i = 0; i < 5; i++) {
    const starter = makeCrackerData(34.0);
    starter.flippedOnce = true;
    starter.cook = [0.88, 0.82];
    starter.puff = [0.95, 0.90];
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
          if (m.normalMap && m.normalScale) m.normalScale.set(0.68, 0.68);
          if (m.aoMap) m.aoMapIntensity = 0.42;
          m.roughness = 0.92;
          m.metalness = 0.0;
          m.envMapIntensity = 0.98;
          m.flatShading = false;
          // Balanced warm sunlit coat with natural shading (postMat now applies true sRGB 1/2.2 output!)
          m.color.setHex(key === "goat" ? 0xfaf7ee : 0xf5e2ca);
          if ("specularIntensity" in m) m.specularIntensity = 0.14;
          m.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              "#include <dithering_fragment>",
              `
              float furRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.8);
              gl_FragColor.rgb += furRim * vec3(0.08, 0.075, 0.055);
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
  emberLight.intensity = 0.12 + heatNorm * 0.28 + shichirin.airflowBoost * 0.18;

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
      shDisc.position.set(slot.pos.x, slot.pos.y + 0.012, slot.pos.z);
      shDisc.rotation.y = slot.yaw;
      shDisc.material.opacity = THREE.MathUtils.clamp(0.22 - hopY * 0.5 + slot.lieDownBlend * 0.08, 0.08, 0.30);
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
    animals.fawn.behavior = "idle_look";
    animals.fawn.behaviorTimer = 12.0;
    animals.fawn.furShakeTimer = 0.0;
    animals.fawn.pos.set(-0.18, getGroundHeight(-0.18, 0.85), 0.85);
    animals.fawn.yaw = 0.20;
    animals.fawn.targetYaw = 0.20;
    player.pos.set(-0.08, getGroundHeight(-0.08, 1.85), 1.85);
    player.yaw = 0.08;
    player.pitch = -0.18;
    player.eyeHeight = 0.86;
    stepPlayerAndWorld(0.05, 20.0);
    renderFrame();

    // Project live posed `HeadNeckNode` bone (`sweet spot`) directly to screen!
    const neckWorld = new THREE.Vector3();
    animals.fawn.bones.HeadNeckNode.getWorldPosition(neckWorld);
    neckWorld.y += 0.04;
    const neckScr = neckWorld.clone().project(camera);
    const sxSweet = (neckScr.x * 0.5 + 0.5) * window.innerWidth;
    const sySweet = (-neckScr.y * 0.5 + 0.5) * window.innerHeight;
    lastMouseX = sxSweet;
    lastMouseY = sySweet;

    beginHoldToPetMode("fawn", sxSweet, sySweet, neckWorld);
    const yawBeforePetMove = player.yaw;
    player.petLastMoveMs = performance.now() - 45;
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: sxSweet + 3, clientY: sySweet + 1 }));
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
    toastBanner.classList.add("hidden");
    state.toastTimer = 0.0;
    if (crackerCuesLayer) crackerCuesLayer.classList.add("hidden");
    shichirin.grillSlots[0].cracker.cook = [0.86, 0.72];
    shichirin.grillSlots[0].cracker.puff = [0.95, 0.85];
    updateSenbeiVisual(shichirin.grillSlots[0].cracker, shichirin.grillSlots[0].cracker.mesh);
    for (let k = 0; k < 5; k++) {
      spawnSmokePuff(
        shichirin.pos.x + k * 0.04,
        shichirin.pos.y + 0.30 + k * 0.10,
        shichirin.pos.z - k * 0.03,
        { scale: 0.72 + k * 0.08, life: 2.0, initialLife: 1.72 - k * 0.24 }
      );
    }
    animals.fawn.pos.set(0.36, getGroundHeight(0.36, 0.86), 0.86);
    animals.fawn.yaw = -1.24;
    animals.fawn.targetYaw = -1.24;
    animals.fawn.bowOfferTimer = 0.42;
    animals.goat.pos.set(2.08, getGroundHeight(2.08, 0.04), 0.04);
    animals.goat.yaw = -0.72;
    animals.goat.targetYaw = -0.72;
    player.pos.set(0.18, getGroundHeight(0.18, 3.82), 3.82);
    player.yaw = 0.04;
    player.pitch = -0.065;
  } else if (AUDIT_MODE === "cover_pose") {
    titleOverlay.classList.add("hidden");
    hudLayer.classList.add("hidden");
    handToolGroup.visible = false;
    placeRawDoughOnGrill(0);
    toastBanner.classList.add("hidden");
    state.toastTimer = 0.0;
    shichirin.grillSlots[0].cracker.cook = [0.86, 0.72];
    shichirin.grillSlots[0].cracker.puff = [0.95, 0.85];
    updateSenbeiVisual(shichirin.grillSlots[0].cracker, shichirin.grillSlots[0].cracker.mesh);
    if (crackerCuesLayer) crackerCuesLayer.classList.add("hidden");
    if (worldProps.pine) worldProps.pine.position.set(-2.12, getGroundHeight(-2.12, -0.22) - 0.04, -0.22);
    if (worldProps.bench) worldProps.bench.position.set(-0.22, getGroundHeight(-0.22, 1.04), 1.04);
    if (worldProps.plate) {
      const by = worldProps.bench ? worldProps.bench.position.y : 0.0;
      platePos.set(-0.14, by + 0.39, 1.00);
      worldProps.plate.position.copy(platePos);
      syncPlateStackMeshes();
    }
    for (let k = 0; k < 5; k++) {
      spawnSmokePuff(
        shichirin.pos.x + k * 0.04,
        shichirin.pos.y + 0.30 + k * 0.11,
        shichirin.pos.z - k * 0.03,
        { scale: 0.72 + k * 0.09, life: 2.0, initialLife: 1.72 - k * 0.24 }
      );
    }
    animals.fawn.pos.set(0.34, getGroundHeight(0.34, 0.88), 0.88);
    animals.fawn.yaw = -1.26;
    animals.fawn.targetYaw = -1.26;
    animals.fawn.bowOfferTimer = 0.45;
    animals.goat.pos.set(2.04, getGroundHeight(2.04, 0.10), 0.10);
    animals.goat.yaw = -0.74;
    animals.goat.targetYaw = -0.74;
    camera.fov = 54;
    camera.updateProjectionMatrix();
    camera.position.set(0.16, getGroundHeight(0.16, 3.85) + 1.26, 3.85);
    camera.lookAt(0.04, 0.68, -1.20);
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
  if (AUDIT_MODE === "playing") {
    if (crackerCuesLayer) crackerCuesLayer.classList.add("hidden");
  } else if (AUDIT_MODE === "cover_pose") {
    if (crackerCuesLayer) crackerCuesLayer.classList.add("hidden");
    camera.fov = 54;
    camera.updateProjectionMatrix();
    camera.position.set(0.16, getGroundHeight(0.16, 3.85) + 1.26, 3.85);
    camera.lookAt(0.04, 0.68, -1.20);
  } else if (AUDIT_MODE === "pet_uttori") {
    syncPetHandCursorDom();
  }
  renderFrame();
  mjLoader.finish();
  requestAnimationFrame(tick);
})();
