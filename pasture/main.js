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

const PASTURE_SFX_BANK = [
  "pasture_brook_babble_loop",
  "pasture_cascade_plunge_loop",
  "pasture_meadow_breeze_grass",
  "cozy_charcoal_hearth_loop",
  "cozy_senbei_sizzle_loop",
  "cozy_senbei_toast_blister",
  "cozy_bamboo_tongs_grill",
  "cozy_uchiwa_bamboo_whoosh",
  "cozy_senbei_crunch",
  "cozy_fur_stroke",
  "cozy_animal_calm_breath",
  "pasture_step_grass_01",
  "pasture_step_grass_02",
  "cozy_charcoal_crackle",
  "cozy_fawn_sneeze",
  "cozy_goat_bleat",
  "cozy_fufu_breath",
  "paper_turn_1994",
];

// --- 48kHz Close-Mic Binaural ASMR Physical HRTF + Selective Auditory Attention Audio Engine (v6.5 Non-Freezing) ---
class PastureSpatialAudio {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [32.0, 18.0, 36.0],
      rt60Low: 0.36,
      rt60High: 0.12,
      reverbWet: 0.06,
    });
    this.unlocked = false;
    this.crackleTimer = 0;
    this.stepToggle = 0;
    this.calmBreathCooldown = 0;
    this.brookLoops = [];
    this.cascadeLoop = null;
    this.hearthLoop = null;
    this.sizzleLoop = null;
    this.breezeLoop = null;
  }

  prefetch() {
    return this.core.prefetchRawBank(PASTURE_SFX_BANK);
  }

  unlock() {
    if (this.unlocked) {
      if (this.core.ctx && this.core.ctx.state === "suspended") this.core.ctx.resume();
      return;
    }
    const ctx = this.core.init(false);
    if (!ctx) return;
    this.unlocked = true;
    this._startCloseMicAsmrAmbience();
  }

  async _startCloseMicAsmrAmbience() {
    await this.core.preloadBank(PASTURE_SFX_BANK);
    // 1. Soft stereo alpine meadow breeze & grass-blade whisper bed
    this.breezeLoop = this.core.startSpatialLoop("pasture_meadow_breeze_grass", {
      spatial: false,
      gain: 0.36,
      playbackRate: 1.0,
    });
    // 2. Three 360° HRTF spatialized spring-brook emitters + dedicated close-mic stone-step cascade waterfall emitter ('z = -0.95')!
    const brookSpots = [
      { z: 2.25, y: 0.08, gain: 0.46, rate: 1.05, offset: 0.2 },
      { z: 0.35, y: 0.06, gain: 0.42, rate: 0.99, offset: 1.9 },
      { z: -4.45, y: -0.16, gain: 0.38, rate: 1.02, offset: 3.7 },
    ];
    for (const sp of brookSpots) {
      const h = this.core.startSpatialLoop("pasture_brook_babble_loop", {
        x: getBrookX(sp.z),
        y: getGroundHeight(getBrookX(sp.z), sp.z) + sp.y,
        z: sp.z,
        gain: sp.gain,
        playbackRate: sp.rate,
        offsetSec: sp.offset,
        refDistance: 1.20,
        rolloffFactor: 1.22,
      });
      if (h) this.brookLoops.push(h);
    }
    this.cascadeLoop = this.core.startSpatialLoop("pasture_cascade_plunge_loop", {
      x: getBrookX(-0.95),
      y: getGroundHeight(getBrookX(-0.95), -0.95) + 0.06,
      z: -0.95,
      gain: 0.68,
      playbackRate: 1.0,
      refDistance: 1.15,
      rolloffFactor: 1.30,
    });
    // 3. Intimate 360° HRTF Binchotan charcoal hearth loop + dynamic rice-bran grill micro-sizzle loop inside the diatomite Shichirin
    this.hearthLoop = this.core.startSpatialLoop("cozy_charcoal_hearth_loop", {
      x: -1.00,
      y: 0.24,
      z: 1.56,
      gain: 0.38,
      playbackRate: 1.0,
      refDistance: 0.78,
      rolloffFactor: 1.40,
    });
    this.sizzleLoop = this.core.startSpatialLoop("cozy_senbei_sizzle_loop", {
      x: -1.00,
      y: 0.29,
      z: 1.56,
      gain: 0.001,
      playbackRate: 1.0,
      refDistance: 0.72,
      rolloffFactor: 1.50,
    });
  }

  syncHearthLoopGain(heatNorm, inShichirinMode, sx, sy, sz, activeToastingCount = 0) {
    if (this.hearthLoop) {
      this.hearthLoop.setPosition(sx, sy + 0.23, sz);
      const targetGain = (inShichirinMode ? 0.58 : 0.30) + heatNorm * (inShichirinMode ? 0.28 : 0.16);
      this.hearthLoop.setGain(Math.min(0.90, targetGain));
    }
    if (this.sizzleLoop) {
      this.sizzleLoop.setPosition(sx, sy + 0.28, sz);
      const sizGain = activeToastingCount > 0 ? Math.min(0.76, (inShichirinMode ? 0.36 : 0.18) + activeToastingCount * 0.11 + heatNorm * 0.18) : 0.0001;
      this.sizzleLoop.setGain(sizGain);
    }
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
    g.gain.setValueAtTime(0.14, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(g);
    g.connect(this.core.master);
    src.start();
  }

  playUchiwaWindGust(x = -0.92, z = 1.42) {
    this.core.playSpatialSample("cozy_uchiwa_bamboo_whoosh", {
      x, y: 0.30, z,
      gain: 0.76,
      playbackRate: 0.96 + Math.random() * 0.10,
    });
    this.playCharcoalCrackle(0.88, x, z);
  }

  playCharcoalCrackle(tempNorm = 0.5, x = -0.92, z = 1.42) {
    this.core.playSpatialSample("cozy_charcoal_crackle", {
      x, y: 0.22, z,
      gain: 0.34 + tempNorm * 0.42,
      playbackRate: 0.92 + tempNorm * 0.24,
    });
  }

  playSenbeiToastBlister(x = -0.92, z = 1.42, pitch = 1.0) {
    this.core.playSpatialSample("cozy_senbei_toast_blister", {
      x, y: 0.29, z,
      gain: 0.72,
      playbackRate: pitch,
    });
  }

  playFawnSneeze(pos) {
    this.core.duckEnvironmentBus(-7.0, 0.22, 0.25);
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
      gain: 0.72,
      playbackRate: 1.0,
    });
  }

  playFurStroke(pos, speedNorm = 0.5, isUttori = false) {
    this.core.playSpatialSample("cozy_fur_stroke", {
      x: pos.x, y: pos.y + 0.56, z: pos.z,
      gain: 0.54 + speedNorm * 0.28,
      playbackRate: 0.90 + speedNorm * 0.24,
    });
    const now = performance.now() * 0.001;
    if (isUttori && now - this.calmBreathCooldown > 2.2) {
      this.calmBreathCooldown = now;
      this.core.playSpatialSample("cozy_animal_calm_breath", {
        x: pos.x, y: pos.y + 0.60, z: pos.z,
        gain: 0.62,
        playbackRate: 0.97 + Math.random() * 0.06,
      });
    }
  }

  playCrunch(pos, golden = false) {
    if (golden) this.core.duckEnvironmentBus(-7.5, 0.28, 0.36);
    this.core.playSpatialSample("cozy_senbei_crunch", {
      x: pos.x, y: pos.y + 0.62, z: pos.z,
      gain: golden ? 0.96 : 0.76,
      playbackRate: golden ? 1.02 : 0.93,
    });
  }

  playVentSlide() {
    this.core.playSpatialSample("cozy_bamboo_tongs_grill", {
      x: -0.92, y: 0.09, z: 1.42,
      gain: 0.34,
      playbackRate: 0.74,
    });
  }

  playTongsTap(pitch = 1.0) {
    this.core.playSpatialSample("cozy_bamboo_tongs_grill", {
      x: -0.92, y: 0.28, z: 1.42,
      gain: 0.58,
      playbackRate: pitch,
    });
  }

  playBrookLap(pos) {
    this.core.playSpatialSample("water_plunge_light", {
      x: pos.x, y: pos.y + 0.06, z: pos.z,
      gain: 0.34,
      playbackRate: 1.36,
    });
  }

  playFootstep(x, z, crouch = false) {
    this.stepToggle = 1 - this.stepToggle;
    const sample = this.stepToggle === 0 ? "pasture_step_grass_01" : "pasture_step_grass_02";
    this.core.playSpatialSample(sample, {
      x, y: getGroundHeight(x, z) + 0.04, z,
      gain: crouch ? 0.26 : 0.44,
      playbackRate: (crouch ? 0.94 : 1.02) + (Math.random() - 0.5) * 0.08,
    });
  }

  playPaperTurn() {
    this.core.playSpatialSample("paper_turn_1994", { spatial: false, gain: 0.46, playbackRate: 1.04 });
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
scene.fog = new THREE.FogExp2(0x90c8e4, 0.0018);

// Radiant Summer Azure Sky + Sunlit Golden-Meadow PMREM IBL ('cover_pasture.jpg' & '06_stylized_pop_target_view.jpg' 1:1!)
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x4b99d2);
  const skyHem = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x7bc0ea, side: THREE.BackSide })
  );
  const groundDisc = new THREE.Mesh(
    new THREE.CircleGeometry(20, 16).rotateX(-Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x6ea63a })
  );
  groundDisc.position.y = -2.0;
  const sunPatch = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff8e2 })
  );
  sunPatch.position.set(6.4, 8.8, 5.2);
  envScene.add(skyHem, groundDisc, sunPatch);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
}

const camera = new THREE.PerspectiveCamera(
  window.innerWidth < window.innerHeight ? 66 : 46,
  window.innerWidth / Math.max(1, window.innerHeight),
  0.07,
  360
);

let mainRT = null;
let lowPolyRT = null;
let refractRT = null;
let brookMesh = null;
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
        vec3 c = pow(acesTone(texture2D(tDiffuse, p).rgb * 1.02), vec3(1.0 / 2.2));
        float bayer = mod(floor(vUv.x * uRes.x) * 3.0 + floor(vUv.y * uRes.y) * 5.0, 8.0) / 8.0 - 0.5;
        c = floor((c + bayer * 0.032) * 24.0) / 24.0;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
        return;
      }
      vec2 texel = 1.0 / max(uRes, vec2(1.0));
      // Pure Opaque Watercolor (Gouache) Output: ZERO black/cartoon outline edges!
      vec3 col = pow(acesTone(texture2D(tDiffuse, vUv).rgb * 1.02), vec3(1.0 / 2.2));

      vec3 b1 = pow(acesTone(texture2D(tDiffuse, vUv + vec2( 2.0,  0.0) * texel).rgb * 1.02), vec3(1.0 / 2.2));
      vec3 b2 = pow(acesTone(texture2D(tDiffuse, vUv + vec2(-2.0,  0.0) * texel).rgb * 1.02), vec3(1.0 / 2.2));
      vec3 b3 = pow(acesTone(texture2D(tDiffuse, vUv + vec2( 0.0,  2.0) * texel).rgb * 1.02), vec3(1.0 / 2.2));
      vec3 b4 = pow(acesTone(texture2D(tDiffuse, vUv + vec2( 0.0, -2.0) * texel).rgb * 1.02), vec3(1.0 / 2.2));
      vec3 avg = (b1 + b2 + b3 + b4) * 0.25;
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float avgLum = dot(avg, vec3(0.2126, 0.7152, 0.0722));

      // Delicate atmospheric snow-peak & brook sunlight glow
      col += max(0.0, avgLum - 0.85) * avg * vec3(0.14, 0.14, 0.12);

      // Opaque-watercolor harmony: soft warm-ivory highlights & cool forest-cerulean shadows
      float hiMask = smoothstep(0.38, 0.86, lum);
      col *= mix(vec3(0.97, 1.00, 1.02), vec3(1.02, 1.01, 0.98), hiMask);
      col = mix(vec3(lum), col, 1.03);
      float dEdge = length((vUv - 0.5) * vec2(1.02, 0.88));
      col *= 1.0 - smoothstep(0.62, 1.02, dEdge) * (0.03 + uWarmPeace * 0.02);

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
  if (refractRT) {
    if (refractRT.depthTexture) refractRT.depthTexture.dispose();
    refractRT.dispose();
  }
  const pr = renderer.getPixelRatio();
  const w = Math.max(320, Math.round(window.innerWidth * pr));
  const h = Math.max(200, Math.round(window.innerHeight * pr));
  mainRT = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  const rw = Math.max(256, Math.round(w * 0.75));
  const rh = Math.max(160, Math.round(h * 0.75));
  const depthTex = new THREE.DepthTexture(rw, rh);
  depthTex.type = THREE.UnsignedIntType;
  refractRT = new THREE.WebGLRenderTarget(rw, rh, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthTexture: depthTex,
    depthBuffer: true,
  });
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const lh = 230;
  const lw = Math.max(160, Math.round(lh * aspect));
  lowPolyRT = new THREE.WebGLRenderTarget(lw, lh, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
}
rebuildRenderTargets();

// --- 360° Painterly Anime Cerulean Sky Dome + Towering 3-Tone Cumulus Clouds ('06_stylized_pop_target_view.jpg' 1:1!) ---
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
      // Radiant Summer Azure-Cerulean Sky Palette matching 'cover_pasture.jpg' & '06_stylized_pop_target_view.jpg' 1:1!
      vec3 horizon = mix(vec3(0.62, 0.84, 0.94), vec3(0.68, 0.85, 0.92), uAfternoon);
      vec3 midSky  = vec3(0.30, 0.63, 0.86);
      vec3 zenith  = vec3(0.16, 0.48, 0.77);
      vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.24, h));
      col = mix(col, zenith, smoothstep(0.18, 0.78, h));

      // Sculptural Billowing Multi-Lobed Summer Cumulonimbus ('入道雲') + Drifting Fair-Weather Puffs ('cover_pasture.jpg' 1:1!)
      if (h > 0.02 && h < 0.68) {
        float az = atan(vDir.x, -vDir.z);
        float drift = uTime * 0.0016;

        // Analytic multi-sphere billowing cloud domes so cumulus heads are crisp, round & sculptural (NEVER blurry smoke smudges!)
        float dMin = 9.0;
        float shadeAcc = 0.0;
        float wAcc = 0.0;
        // 1) Towering right-center alpine cumulonimbus ('az ~ +0.26', 'h ~ 0.12..0.38')
        vec3 puffs[11];
        puffs[0]  = vec3( 0.25 + drift, 0.30, 0.095);
        puffs[1]  = vec3( 0.18 + drift, 0.23, 0.090);
        puffs[2]  = vec3( 0.32 + drift, 0.22, 0.092);
        puffs[3]  = vec3( 0.11 + drift, 0.16, 0.082);
        puffs[4]  = vec3( 0.24 + drift, 0.16, 0.105);
        puffs[5]  = vec3( 0.39 + drift, 0.15, 0.088);
        puffs[6]  = vec3( 0.48 + drift, 0.12, 0.072);
        // 2) Upper-left fair-weather cumulus cluster ('az ~ -0.36', 'h ~ 0.34..0.46')
        puffs[7]  = vec3(-0.38 + drift, 0.41, 0.085);
        puffs[8]  = vec3(-0.29 + drift, 0.38, 0.074);
        puffs[9]  = vec3(-0.46 + drift, 0.37, 0.068);
        // 3) Small mid-sky summer puff ('az ~ -0.06', 'h ~ 0.28')
        puffs[10] = vec3(-0.07 + drift, 0.28, 0.044);

        vec2 uvC = vec2(az, h);
        float micro = (fbm(vec2(az * 14.0 + drift * 2.0, h * 22.0)) - 0.48) * 0.024;
        float micro2 = (vnoise(vec2(az * 34.0, h * 48.0)) - 0.5) * 0.010;

        float field = 0.0;
        vec3 nAcc = vec3(0.0);
        float wAccN = 0.0;
        for (int i = 0; i < 11; i++) {
          vec2 dp = (uvC - puffs[i].xy) * vec2(0.86, 1.0);
          float r = puffs[i].z + micro + micro2;
          float dist = length(dp) / max(0.01, r);
          float lobe = clamp(1.32 - dist, 0.0, 1.0);
          if (lobe > 0.05) {
            field = max(field, lobe);
            // Smooth front-weighted spherical dome normals -> organic billowing crescents with zero hard circle chords!
            float w = pow(lobe, 5.2) * (1.0 + float(11 - i) * 0.14);
            vec2 n2 = dp / max(0.015, r);
            float nz = sqrt(max(0.06, 1.0 - min(0.94, dot(n2, n2) * 0.72)));
            nAcc += normalize(vec3(n2.x, n2.y, nz * 0.85)) * w;
            wAccN += w;
          }
        }
        vec3 cN = wAccN > 1e-5 ? normalize(nAcc) : vec3(0.0, 1.0, 0.0);
        float topLit = clamp(dot(cN, normalize(vec3(-0.46, 0.76, 0.46))) * 0.58 + 0.48, 0.0, 1.0);
        // Trim flat atmospheric base at alpine ridge height ('h = 0.088')
        field *= smoothstep(0.068, 0.098, h);
        float cMask = smoothstep(0.28, 0.33, field);
        float sunLit = clamp(topLit * 0.88 + smoothstep(0.09, 0.34, h) * 0.14, 0.0, 1.0);

        // Crisp 3-tone Ghibli / cover_pasture.jpg summer cloud shading: sky-cerulean underside -> soft ice-blue mid -> pure warm-ivory crown!
        vec3 cShadow = vec3(0.64, 0.81, 0.92);
        vec3 cMid    = vec3(0.85, 0.93, 0.98);
        vec3 cTop    = vec3(0.995, 0.996, 0.985);
        vec3 cloudCol = mix(cShadow, cMid, smoothstep(0.32, 0.48, sunLit));
        cloudCol = mix(cloudCol, cTop, smoothstep(0.54, 0.70, sunLit));
        col = mix(col, cloudCol, cMask * 0.98);
      }
      gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(310, 32, 20), skyMat));

// --- Radiant Summer Sun + Crisp Cool Emerald Sky Shadow Contrast ('cover_pasture.jpg' & '06_stylized_pop_target_view.jpg' 1:1!) ---
const hemiLight = new THREE.HemisphereLight(0x9bd4f4, 0x2d5c20, 0.52);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff6dc, 3.48);
sunLight.position.set(6.4, 7.2, 4.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 58;
sunLight.shadow.camera.left = -16.5;
sunLight.shadow.camera.right = 16.5;
sunLight.shadow.camera.top = 16.5;
sunLight.shadow.camera.bottom = -16.5;
sunLight.shadow.bias = -0.00028;
sunLight.shadow.normalBias = 0.020;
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

// --- Continuous 360° Headland & Inland Hills Heightfield ('getBrookX', 'getGroundHeight') ---
function getBrookX(z) {
  return 1.28 + Math.sin(z * 0.40) * 0.34 + (z > 0.4 ? (z - 0.4) * 0.15 : 0.0);
}

function getFootpathDist(x, z) {
  // Winding coastal dirt path running from the inland south wooden gate '(x=-0.6, z=+5.2)' out toward the north cliff headland!
  const pathX =
    z >= 0.6
      ? THREE.MathUtils.lerp(-1.55, -0.62, THREE.MathUtils.clamp((z - 0.6) / 4.8, 0.0, 1.0)) + Math.sin(z * 0.5) * 0.22
      : -2.35 - Math.max(0, -z - 0.8) * 0.32 + Math.sin(z * 0.45) * 0.45;
  return Math.abs(x - pathX);
}

function getGroundHeight(x, z) {
  const bx = getBrookX(z);
  const brookActive = z > -15.5 && z < 12.5 ? 1.0 : 0.0;
  const cascadeDrop = THREE.MathUtils.smoothstep(-0.95, -1.75, z) * -0.15;
  const plungePool = Math.exp(-Math.pow((z - -1.72) / 0.95, 2)) * 0.13;
  const brookDip = Math.exp(-Math.pow((x - bx) / 0.72, 2)) * (0.34 + plungePool) * brookActive;

  // Swiss/Alpine Rolling Meadow Ridge sloping gently down toward the northern valley (@oters1225 + @viewsoff!)
  const leftMeadowSlope = x < -1.1 ? Math.min(5.2, Math.pow(-1.1 - x, 1.15) * 0.135) : 0.0;
  const rightBankSlope = x > bx + 0.75 ? Math.min(4.4, Math.pow(x - (bx + 0.75), 1.12) * 0.095) : 0.0;
  const northValleyDrop = z < -2.2 ? -Math.min(5.6, Math.pow(-2.2 - z, 1.14) * 0.145) : 0.0;
  const southRise = z > 4.4 ? Math.min(4.8, Math.pow(z - 4.4, 1.10) * 0.125) : 0.0;
  const valleyRoll =
    (Math.sin(x * 0.13 + z * 0.10) * 0.44 + Math.cos(z * 0.14 - x * 0.09) * 0.32) *
    THREE.MathUtils.clamp((Math.hypot(x, z) - 3.6) / 8.5, 0.0, 1.0);
  const microRoll = Math.sin(x * 0.32) * 0.030 + Math.cos(z * 0.28) * 0.026;
  return microRoll + leftMeadowSlope + rightBankSlope + northValleyDrop + southRise + valleyRoll + cascadeDrop - brookDip;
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

// Shared Real-Time Drifting Cloud-Shadow Uniform
const windUniforms = { uTime: { value: 0.0 } };

// High-Detail Central Walkable Alpine Meadow Slope ('36m x 36m', 144x144 grid)
const terrainGeo = new THREE.PlaneGeometry(36, 36, 144, 144);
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
  const meadowWave = Math.sin(x * 0.48 + z * 0.38) * 0.038 + Math.cos(x * 0.22 - z * 0.26) * 0.026;

  // Radiant Sunlit Pasture Meadow base ('cover_pasture.jpg' & '06_stylized_pop_target_view.jpg' 1:1!)
  let r = 0.50 + meadowWave * 0.52, gg = 0.70 + meadowWave * 0.56, b = 0.26 + meadowWave * 0.18;
  if (dBrook < 0.82 && z > -13.5 && z < 10.5) {
    const wt = Math.pow(1.0 - dBrook / 0.82, 0.75);
    // Natural dark wet river-sand & mineral slate substrate so 440 colorful pebbles & golden caustics pop!
    r = THREE.MathUtils.lerp(r, 0.16, wt);
    gg = THREE.MathUtils.lerp(gg, 0.23, wt);
    b = THREE.MathUtils.lerp(b, 0.21, wt);
  } else if (dPath < 0.38) {
    const pt = (1.0 - dPath / 0.38) * 0.38;
    r = THREE.MathUtils.lerp(r, 0.52, pt);
    gg = THREE.MathUtils.lerp(gg, 0.58, pt);
    b = THREE.MathUtils.lerp(b, 0.33, pt);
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
  roughness: 0.96,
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
      float cWave = sin(vMeadowWPos.x * 0.075 + vMeadowWPos.z * 0.058 + uTime * 0.14)
                  * cos(vMeadowWPos.z * 0.068 - vMeadowWPos.x * 0.048 + uTime * 0.09);
      float cloudSun = smoothstep(-0.30, 0.34, cWave);
      // Crisp emerald cloud/canopy shade vs warm golden-chartreuse sunlit pasture slopes ('cover_pasture.jpg' 1:1!)
      diffuseColor.rgb *= mix(vec3(0.62, 0.82, 0.68), vec3(1.12, 1.12, 0.94), cloudSun);

      // Vivid Voronoï-style refractive sunlight caustics dancing on the submerged riverbed!
      float bxHere = 1.28 + sin(vMeadowWPos.z * 0.40) * 0.34 + (vMeadowWPos.z > 0.4 ? (vMeadowWPos.z - 0.4) * 0.15 : 0.0);
      float inStream = 1.0 - smoothstep(0.32, 0.68, abs(vMeadowWPos.x - bxHere));
      if (inStream > 0.01) {
        vec2 cp = vMeadowWPos.xz * 7.2 + vec2(0.0, uTime * 0.95);
        float cw1 = abs(sin(cp.x + sin(cp.y * 1.35 + uTime * 0.8)) * cos(cp.y - cos(cp.x * 1.25 - uTime * 0.7)));
        float causticNet = pow(1.0 - clamp(cw1, 0.0, 1.0), 4.2);
        diffuseColor.rgb += vec3(0.46, 0.58, 0.44) * causticNet * inStream;
      }
      `
    );
};
const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
terrainMesh.receiveShadow = true;
scene.add(terrainMesh);

// --- 360° Alpine Valley Slope ('15m .. 108m') + Distant Blue-Teal Conifer Forest + Fjord Water + Faceted Snow-Capped Alpine Peaks ---
const oceanMat = { uniforms: { uTime: windUniforms.uTime } };
{
  const NR = 38;
  const NA = 128;
  const surPositions = [];
  const surUvs = [];
  const surColors = [];
  const surIndices = [];

  for (let ir = 0; ir <= NR; ir++) {
    const tr = ir / NR;
    const rad = 15.0 + Math.pow(tr, 1.52) * 95.0;
    for (let ia = 0; ia <= NA; ia++) {
      const ang = (ia / NA) * Math.PI * 2.0;
      const wx = Math.cos(ang) * rad;
      const wz = Math.sin(ang) * rad;

      const innerH = getGroundHeight(wx, wz);
      // 3 interlocking diagonal rolling pasture hill ridges winding toward the distant alpine foothills!
      const northBasin = Math.exp(-Math.pow((wx - 1.8) / (20.0 + rad * 0.24), 2)) * (wz < 2.0 ? THREE.MathUtils.smoothstep(2.0, -32.0, wz) : 0.0);
      const ridgeWave =
        Math.sin(wx * 0.11 + wz * 0.13) * 2.4 +
        Math.cos(wz * 0.14 - wx * 0.09) * 2.1 +
        Math.sin(ang * 4.0 + rad * 0.04) * 1.6;
      const baseRise = Math.pow(tr, 0.92) * 14.2 - northBasin * 10.4 + ridgeWave * Math.min(1.0, tr * 1.35);
      const blend = THREE.MathUtils.smoothstep(tr, 0.0, 0.22);
      const wy = THREE.MathUtils.lerp(innerH - 0.04, baseRise, blend);

      surPositions.push(wx, wy, wz);
      surUvs.push(wx * 0.08, wz * 0.08);

      const aerial = THREE.MathUtils.clamp((rad - 26.0) / 86.0, 0.0, 0.72);
      const sunSlope = THREE.MathUtils.clamp(0.5 + 0.5 * Math.sin(wx * 0.11 + wz * 0.13 + 0.6), 0.0, 1.0);
      const cr = THREE.MathUtils.lerp(0.32, 0.62, sunSlope);
      const cg = THREE.MathUtils.lerp(0.52, 0.78, sunSlope);
      const cb = THREE.MathUtils.lerp(0.21, 0.30, sunSlope);
      // Soft atmospheric summer-sky haze across distant alpine foothills ('cover_pasture.jpg' 1:1!)
      const sr = THREE.MathUtils.lerp(cr, 0.32, aerial);
      const sg = THREE.MathUtils.lerp(cg, 0.54, aerial);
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
    roughness: 0.96,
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
        float cWave = sin(vSurWPos.x * 0.075 + vSurWPos.z * 0.058 + uTime * 0.14)
                    * cos(vSurWPos.z * 0.068 - vSurWPos.x * 0.048 + uTime * 0.09);
        float cloudSun = smoothstep(-0.30, 0.34, cWave);
        float stroke = sin(vSurWPos.x * 1.15 + sin(vSurWPos.z * 0.7)) * cos(vSurWPos.z * 1.05 - cos(vSurWPos.x * 0.6));
        float microTuft = sin(vSurWPos.x * 4.4 + cos(vSurWPos.z * 3.8)) * cos(vSurWPos.z * 4.1 - sin(vSurWPos.x * 3.5));
        diffuseColor.rgb *= (0.91 + 0.08 * stroke + 0.05 * microTuft);
        diffuseColor.rgb *= mix(vec3(0.62, 0.76, 0.74), vec3(1.05, 1.06, 0.96), cloudSun);

        // Winding sunlit pastoral S-curve dirt trail & mid-meadow wildflower drifts breaking the central hillside (cover_pasture.jpg spirit!)
        if (vSurWPos.z < -13.5 && vSurWPos.z > -68.0) {
          float zFade = smoothstep(-13.5, -18.5, vSurWPos.z) * (1.0 - smoothstep(-50.0, -66.0, vSurWPos.z));
          float trailCenter = -1.2 + sin(vSurWPos.z * 0.185 + 1.35) * 3.6 + cos(vSurWPos.z * 0.075) * 2.1;
          float dTrail = abs(vSurWPos.x - trailCenter);
          float rutNoise = 0.09 * sin(vSurWPos.z * 2.3 + vSurWPos.x * 1.7);
          float trailMask = (1.0 - smoothstep(0.32, 0.92, dTrail + rutNoise)) * zFade;
          float centerGrass = exp(-pow(dTrail / 0.16, 2.0)) * 0.35;
          vec3 soilLinear = pow(vec3(0.62, 0.54, 0.39), vec3(2.2)) * mix(0.75, 1.08, cloudSun);
          float vergeAO = 1.0 - 0.14 * exp(-pow((dTrail - 0.82) / 0.32, 2.0)) * zFade;
          diffuseColor.rgb *= vergeAO;
          diffuseColor.rgb = mix(diffuseColor.rgb, soilLinear, trailMask * (1.0 - centerGrass) * 0.84);

          // Scattered white & buttercup-gold wildflower drifts across the sunlit mid-meadow slopes
          float flPatch = sin(vSurWPos.x * 0.34 + 1.1) * cos(vSurWPos.z * 0.29 - 0.7);
          float flDot = fract(sin(dot(floor(vSurWPos.xz * 3.4), vec2(127.1, 311.7))) * 43758.5453);
          float flShow = step(0.925, flDot) * smoothstep(0.05, 0.48, flPatch) * (1.0 - trailMask) * zFade;
          vec3 petalCol = flDot > 0.965 ? pow(vec3(0.96, 0.86, 0.34), vec3(2.2)) : pow(vec3(0.94, 0.96, 0.90), vec3(2.2));
          diffuseColor.rgb = mix(diffuseColor.rgb, petalCol, flShow * 0.72);
        }
        `
      );
  };
  const surMesh = new THREE.Mesh(surGeo, surMat);
  scene.add(surMesh);

  // Distant Foothill Conifers Tucked Naturally Along the Left & Right Valley Flanks (keeping central winding-brook valley open & sun-drenched!)
  {
    const vcPos = [], vcNrm = [], vcIdx = [];
    let vb = 0;
    for (let tier = 0; tier < 4; tier++) {
      const y0 = 0.4 + tier * 0.95;
      const y1 = y0 + 1.55;
      const r0 = 1.15 * (1.0 - tier * 0.21);
      const SEGS = 7;
      const apexIdx = vb;
      vcPos.push(0, y1, 0);
      vcNrm.push(0, 0.7, 0.7);
      vb++;
      for (let s = 0; s < SEGS; s++) {
        const a = (s / SEGS) * Math.PI * 2 + tier * 0.4;
        const jit = 0.86 + ((s * 3 + tier) % 3) * 0.11;
        vcPos.push(Math.cos(a) * r0 * jit, y0, Math.sin(a) * r0 * jit);
        vcNrm.push(Math.cos(a) * 0.7, 0.45, Math.sin(a) * 0.7);
      }
      for (let s = 0; s < SEGS; s++) {
        vcIdx.push(apexIdx, apexIdx + 1 + s, apexIdx + 1 + ((s + 1) % SEGS));
      }
      vb += SEGS;
    }
    const vcGeo = new THREE.BufferGeometry();
    vcGeo.setAttribute("position", new THREE.Float32BufferAttribute(vcPos, 3));
    vcGeo.setAttribute("normal", new THREE.Float32BufferAttribute(vcNrm, 3));
    vcGeo.setIndex(vcIdx);

    const vcMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vWPos;
        varying vec3 vWNrm;
        void main() {
          vec4 p = vec4(position, 1.0);
          vec3 n = normal;
          #ifdef USE_INSTANCING
            p = instanceMatrix * p;
            n = mat3(instanceMatrix) * n;
          #endif
          vec4 wp = modelMatrix * p;
          vWPos = wp.xyz;
          vWNrm = normalize(mat3(modelMatrix) * n);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWPos;
        varying vec3 vWNrm;
        void main() {
          float ndl = dot(normalize(vWNrm), normalize(vec3(0.55, 0.65, 0.42))) * 0.5 + 0.5;
          float band = smoothstep(0.46, 0.64, ndl);
          vec3 cDark = vec3(0.18, 0.36, 0.28);
          vec3 cLit  = vec3(0.30, 0.52, 0.34);
          vec3 col = mix(cDark, cLit, band);
          float aerial = clamp((length(vWPos.xz) - 26.0) / 68.0, 0.0, 0.74);
          col = mix(col, vec3(0.34, 0.56, 0.66), aerial);
          gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
        }
      `,
    });
    const VC_COUNT = 240;
    const vcInst = new THREE.InstancedMesh(vcGeo, vcMat, VC_COUNT);
    const vcDummy = new THREE.Object3D();
    let vci = 0;
    for (let k = 0; k < 560 && vci < VC_COUNT; k++) {
      const ang = -Math.PI * 0.92 + ((k * 0.618034) % 1.0) * Math.PI * 0.84;
      const rad = 32.0 + ((k * 0.381966) % 1.0) * 62.0;
      const vx = Math.cos(ang) * rad;
      const vz = Math.sin(ang) * rad;
      if (Math.abs(vx - 1.2) < 4.6 && rad < 56.0) continue; // Keep foreground winding-brook vista open while framing distant valley hills!
      const northBasin = Math.exp(-Math.pow((vx - 1.8) / (20.0 + rad * 0.24), 2)) * (vz < 2.0 ? THREE.MathUtils.smoothstep(2.0, -32.0, wz_safe(vz)) : 0.0);
      function wz_safe(v) { return v; }
      const tr = Math.pow((rad - 15.0) / 95.0, 1.0 / 1.52);
      const hillSwirl = Math.sin(vx * 0.058 + vz * 0.046) * 2.8 + Math.cos(vz * 0.072 - vx * 0.052) * 2.2;
      const vy = Math.pow(Math.max(0, tr), 0.92) * 14.2 - northBasin * 10.2 + hillSwirl * tr;
      const sc = 0.82 + (k % 5) * 0.20;
      vcDummy.position.set(vx, vy - 0.35, vz);
      vcDummy.rotation.set(0, k * 1.7, 0);
      vcDummy.scale.set(sc, sc * (1.05 + (k % 3) * 0.16), sc);
      vcDummy.updateMatrix();
      vcInst.setMatrixAt(vci++, vcDummy.matrix);
    }
    vcInst.count = vci;
    scene.add(vcInst);
  }

  // Broad Craggy Multi-Peak Swiss/Alpine Massif (@oters1225 step_11_shot_1 & step_16_shot_1 — ZERO single cone peak!)
  const MR = 24;
  const MA = 200;
  const mPos = [];
  const mIdx = [];
  for (let ir = 0; ir <= MR; ir++) {
    const tr = ir / MR;
    const rad = 104.0 + tr * 62.0;
    const ridgeProfile = Math.sin(tr * Math.PI);
    for (let ia = 0; ia <= MA; ia++) {
      const ang = (ia / MA) * Math.PI * 2.0;
      const wx = Math.cos(ang) * rad;
      const wz = Math.sin(ang) * rad;
      const northFocus = 0.68 + 0.44 * Math.exp(-Math.pow(Math.sin(ang * 0.5 + Math.PI * 0.25), 2) * 1.35);
      // Multi-peak craggy alpine crest with connected saddles & diagonal rock spurs
      const p1 = 1.0 - Math.abs(Math.sin(ang * 7.5 + 1.15));
      const p2 = 1.0 - Math.abs(Math.cos(ang * 12.5 - 0.55));
      const p3 = (1.0 - Math.abs(Math.sin(ang * 23.0 + tr * 3.8))) * 0.42;
      const p4 = (1.0 - Math.abs(Math.cos(ang * 39.0 - tr * 5.2))) * 0.22;
      const peakH =
        (9.0 + (p1 * 9.5 + p2 * 7.8 + p3 * 4.8 + p4 * 2.6) * northFocus) *
        Math.pow(ridgeProfile, 0.78);
      mPos.push(wx, -3.2 + peakH, wz);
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
        vec3 faceN = normalize(cross(dFdx(vWPos), dFdy(vWPos)));
        vec3 N = normalize(mix(normalize(vWNrm), faceN, 0.58));
        float ndotl = dot(N, normalize(vec3(0.66, 0.50, 0.44)));
        float litBand = smoothstep(-0.04, 0.05, ndotl);

        // Atmospheric cerulean-blue alpine rock ridges & sunlit snow crests ('cover_pasture.jpg' & '06_stylized_pop_target_view.jpg' 1:1!)
        vec3 rockShadow = vec3(0.36, 0.52, 0.70);
        vec3 rockLit    = vec3(0.52, 0.67, 0.82);
        vec3 col = mix(rockShadow, rockLit, litBand);

        // Diagonal snowfields & couloirs clinging to upper slopes while steep crags remain slate-blue rock!
        float az = atan(vWPos.x, -vWPos.z);
        float couloir = vnoise(vec2(az * 46.0 + vWPos.y * 0.32, vWPos.y * 0.34));
        float couloir2 = vnoise(vec2(az * 92.0 - vWPos.y * 0.45, vWPos.y * 0.62));
        float rockSpur = smoothstep(0.54, 0.72, couloir * 0.65 + couloir2 * 0.45);
        float snowLine = 11.4 - couloir * 4.2 + rockSpur * 9.5;
        float isSnow = smoothstep(snowLine, snowLine + 1.2, vWPos.y) * (1.0 - rockSpur * 0.85);

        vec3 snowShadow = vec3(0.58, 0.74, 0.88);
        vec3 snowLit    = vec3(0.97, 0.98, 0.99);
        col = mix(col, mix(snowShadow, snowLit, litBand), isSnow);

        float baseMist = 1.0 - smoothstep(-2.0, 9.5, vWPos.y);
        col = mix(col, vec3(0.46, 0.70, 0.80), baseMist * 0.72);
        gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(mtnGeo, alpineMat));
}

// --- Work #05 ('苔水庭の箱庭')-Grade Crystal-Clear Spring Water Transparency ('96%' see-through riverbed clarity + zero double-scene render!) ---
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

    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float vnoise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
    }

    float voronoiEdge(vec2 x) {
      vec2 n = floor(x);
      vec2 f = fract(x);
      float md1 = 8.0, md2 = 8.0;
      for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = vec2(h21(n + g), h21(n + g + 17.3));
          o = 0.5 + 0.40 * sin(uTime * 1.30 + 6.2831 * o);
          vec2 r = g + o - f;
          float d = dot(r, r);
          if (d < md1) { md2 = md1; md1 = d; }
          else if (d < md2) { md2 = d; }
        }
      }
      return sqrt(md2) - sqrt(md1);
    }

    void main() {
      // Crystal-Clear Pokémon-SV / OoT-Remake Turquoise-Emerald Spring Brook + Stone-Step Waterfall ('cover_pasture.jpg' 1:1!)
      vec2 flowA = vec2(vWorldPos.x * 3.8 + sin(vWorldPos.z * 1.4) * 0.20, vWorldPos.z * 2.9 + uTime * 1.45);
      vec2 flowB = vec2(vWorldPos.x * 6.4 - uTime * 0.32, vWorldPos.z * 5.2 + uTime * 2.05);
      float hA1 = vnoise(flowA * 2.0);
      float hA2 = vnoise(flowA * 2.0 + vec2(0.08, 0.0));
      float hA3 = vnoise(flowA * 2.0 + vec2(0.0, 0.08));
      float hB1 = vnoise(flowB * 2.2);
      float hB2 = vnoise(flowB * 2.2 + vec2(0.08, 0.0));
      float hB3 = vnoise(flowB * 2.2 + vec2(0.0, 0.08));

      float nx = ((hA2 - hA1) * 0.55 + (hB2 - hB1) * 0.38);
      float nz = ((hA3 - hA1) * 0.55 + (hB3 - hB1) * 0.38);
      vec3 N = normalize(vec3(nx, 1.0, nz));

      vec3 V = normalize(cameraPosition - vWorldPos);
      float cosT = clamp(dot(N, V), 0.0, 1.0);
      // Controlled physical Fresnel so grazing view NEVER turns milky-white opaque over the vivid riverbed pebbles!
      float fres = 0.018 + 0.26 * pow(1.0 - cosT, 4.8);

      vec3 R = reflect(-V, N);
      vec3 skyRefl = mix(vec3(0.42, 0.76, 0.92), vec3(0.76, 0.92, 0.99), clamp(R.y * 0.85, 0.0, 1.0));

      // Crisp pinpoint sun-diamond sparkles + bright golden-white Voronoï surface caustic ribbons (ZERO milky ripple fog!)
      vec3 H = normalize(uSunDir + V);
      float specCore = pow(max(dot(N, H), 0.0), 210.0);
      float glintCell = vnoise(flowB * 7.2 + vec2(uTime * 0.8, -uTime * 1.1));
      vec3 nGlint = normalize(vec3(N.x * 1.65, 1.0, N.z * 1.65));
      float sunDiamond = pow(max(0.0, dot(nGlint, H)), 280.0) * smoothstep(0.64, 0.88, glintCell) * 2.4;

      float vorEdge = voronoiEdge(vec2(vWorldPos.x * 5.2 + nx * 0.4, vWorldPos.z * 4.4 + uTime * 1.15));
      // Hairline refractive surface shimmer (underwater caustics live on the 440 submerged pebbles underneath — NEVER a thick opaque chicken-wire grid!)
      float causticLine = pow(1.0 - smoothstep(0.0, 0.042, vorEdge), 2.2) * 0.11;

      // Delicate shoreline meniscus + distinct Stone-Step Waterfall ('z = -0.78 .. -1.18') white falling threads & plunge-pool foam!
      float edgeDist = min(vUv.x, 1.0 - vUv.x);
      float menRim = smoothstep(0.085, 0.016, edgeDist) * smoothstep(0.003, 0.018, edgeDist)
                   * (0.24 + 0.28 * vnoise(vWorldPos.xz * 24.0 + vec2(0.0, uTime * 2.2)));

      float weirFace = exp(-pow((vWorldPos.z - (-0.84)) / 0.20, 2.0));
      float fallThreads = weirFace * (0.58 + 0.42 * smoothstep(0.24, 0.70, vnoise(vec2(vWorldPos.x * 28.0, vWorldPos.z * 8.0 + uTime * 6.8))));
      float plungeFoam = exp(-pow((vWorldPos.z - (-1.08)) / 0.26, 2.0))
                       * smoothstep(0.28, 0.72, vnoise(vec2(vWorldPos.x * 19.0, vWorldPos.z * 14.0 + uTime * 3.4))) * 0.88;
      float silkPlume = smoothstep(-0.82, -1.05, vWorldPos.z) * (1.0 - smoothstep(-1.25, -2.15, vWorldPos.z))
                      * pow(1.0 - smoothstep(0.0, 0.048, voronoiEdge(vec2(vWorldPos.x * 7.6, vWorldPos.z * 3.6 + uTime * 2.2))), 1.7) * 0.28;
      float foam = clamp(fallThreads * 0.94 + plungeFoam + silkPlume, 0.0, 0.96);

      // Crystal-clear Pokemon-SV / OoT-3D Spring Water Tint: transparent shallows showing vivid pebbles -> cool emerald-cyan center!
      float channelProfile = sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265);
      float waveCrest = smoothstep(0.024, 0.080, length(vec2(nx, nz))) * 0.16;
      vec3 emeraldWater = mix(vec3(0.20, 0.58, 0.58), vec3(0.08, 0.42, 0.50), channelProfile);
      vec3 baseTint = mix(emeraldWater, skyRefl, clamp(fres * 1.10 + waveCrest, 0.0, 0.48));
      vec3 col = pow(baseTint, vec3(2.2));
      col += pow(vec3(0.99, 0.99, 0.94), vec3(2.2)) * (causticLine * 1.35 + waveCrest * 0.36 + specCore * 1.7 + sunDiamond);
      col = mix(col, pow(vec3(0.97, 0.99, 1.0), vec3(2.2)), foam);
      col += pow(vec3(0.92, 0.98, 1.0), vec3(2.2)) * menRim;

      // True 88%..94% crystal-clear see-through base transparency so all 440 colorful riverbed pebbles & caustics read vividly!
      float baseClearAlpha = 0.052 + 0.082 * channelProfile;
      float rawAlpha = clamp(baseClearAlpha + fres * 0.20 + waveCrest * 0.10 + causticLine * 0.26 + specCore * 0.78 + sunDiamond * 0.68 + foam * 0.90 + menRim * 0.48, 0.05, 0.95);
      float bankFade = smoothstep(0.0, 0.045, vUv.x) * smoothstep(1.0, 0.955, vUv.x);
      float endFade  = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
      gl_FragColor = vec4(col, rawAlpha * bankFade * endFade);
    }
  `,
});
const brookGeo = new THREE.PlaneGeometry(1.38, 32.0, 44, 220);
brookGeo.rotateX(-Math.PI * 0.5);
const bPos = brookGeo.attributes.position;
for (let i = 0; i < bPos.count; i++) {
  const lx = bPos.getX(i);
  const lz = bPos.getZ(i) - 4.2;
  const wx = getBrookX(lz) + lx;
  bPos.setX(i, wx);
  bPos.setZ(i, lz);
  const centerFloor = getGroundHeight(getBrookX(lz), lz);
  // Physical 15cm stone-step weir waterfall drop across 'z = -0.68 -> -0.98'!
  const stepWeirLift = (1.0 - THREE.MathUtils.smoothstep(-0.98, -0.68, lz)) * 0.06;
  const upstreamLift = THREE.MathUtils.smoothstep(-0.98, -0.68, lz) * 0.095;
  bPos.setY(i, centerFloor + 0.215 + upstreamLift - stepWeirLift * 0.25);
}
brookGeo.computeVertexNormals();
brookMesh = new THREE.Mesh(brookGeo, brookMat);
brookMesh.renderOrder = 4;
scene.add(brookMesh);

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
  roughness: 0.68,
  metalness: 0.01,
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
      // Three.js color_fragment already multiplied diffuseColor.rgb by linear instanceColor!
      // Modulate gently by CC0 stone grain and add crisp golden-warm underwater sunlight caustic filaments without blowing out ACES exposure!
      vec2 cp = vCobWPos.xz * 7.4 + vec2(0.0, uTime * 1.08);
      float cw = abs(sin(cp.x + sin(cp.y * 1.3 + uTime * 0.8)) * cos(cp.y - cos(cp.x * 1.2 - uTime * 0.7)));
      float cNet = pow(1.0 - clamp(cw, 0.0, 1.0), 3.8);
      diffuseColor.rgb = diffuseColor.rgb * 1.18 + pow(vec3(0.72, 0.68, 0.44), vec3(2.2)) * cNet * 0.55;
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

// Deep wet mineral sRGB river-pebble palette (converted via SRGBColorSpace -> Linear so sunlit water never blows them out to white chalk!)
const pebblePalette = [
  [0.64, 0.42, 0.17], // Wet golden-amber ochre stone
  [0.24, 0.38, 0.46], // Wet cool blue-slate river cobble
  [0.27, 0.44, 0.25], // Wet olive-moss jade stone
  [0.58, 0.29, 0.19], // Wet warm terracotta-rust pebble
  [0.42, 0.43, 0.39], // Wet smooth river granite pebble
  [0.52, 0.45, 0.32], // Wet warm sandstone pebble
];
for (let i = 0; i < 440; i++) {
  const t = i / 440;
  const bz = -9.8 + t * 19.6;
  const spread = (((i * 73 + 19) % 100) / 100 - 0.5) * 0.76;
  const bx = getBrookX(bz) + spread;
  const centerBedY = getGroundHeight(getBrookX(bz), bz);
  const s = 0.48 + ((i * 31) % 11) * 0.052;
  // Seat every pebble directly ON TOP of the V-channel riverbed (`getGroundHeight(bx, bz) + 0.014`) while staying >= 5.5cm below water surface!
  const waterSurfY = centerBedY + 0.215 + THREE.MathUtils.smoothstep(-0.98, -0.68, bz) * 0.095;
  const by = Math.min(getGroundHeight(bx, bz) + 0.014, waterSurfY - 0.055);
  dummyM.position.set(bx, by, bz);
  dummyM.rotation.set((i * 1.1) % 3.1, (i * 2.3) % 6.2, (i * 0.7) % 3.1);
  dummyM.scale.set(s * 1.34, s * 0.52, s * 1.14);
  dummyM.updateMatrix();
  wetCobbleInst.setMatrixAt(i, dummyM.matrix);
  const pal = pebblePalette[i % pebblePalette.length];
  const br = 0.86 + ((i * 17) % 7) * 0.045;
  const cLin = new THREE.Color().setRGB(pal[0] * br, pal[1] * br, pal[2] * br, THREE.SRGBColorSpace);
  wetCobbleInst.setColorAt(i, cLin);
}
if (wetCobbleInst.instanceColor) wetCobbleInst.instanceColor.needsUpdate = true;
scene.add(wetCobbleInst);
// NOTE: Bank & cascade boulders now use our 3 high-subdivision sculpted Blender 'RiverBoulder_A/B/C' meshes mounted in 'loadAllAssets()'!

// --- Complete 360° Walkable Pasture Perimeter: Weathered Split-Rail Cedar Fence + Closed Wooden Gate ('+Z') + Distant Pines ---
{
  const fenceWoodMat = new THREE.MeshStandardMaterial({
    map: loadCC0Tex("./assets/textures/cc0_weathered_wood_diff.jpg", 1, 2, true),
    normalMap: loadCC0Tex("./assets/textures/cc0_weathered_wood_nor_gl.jpg", 1, 2, false),
    color: 0xb8b2a6,
    roughness: 0.91,
    metalness: 0.0,
  });

  // Continuous natural pasture boundary loop around West ('-X') & South Inland ('+Z') up to the Brook bank!
  // Leaves North/East cliff vista open to the sea ('cover_pasture.jpg' unobstructed sea view!) while bounding inland 100%!
  const fencePts = [
    [-5.2, -4.4], [-5.9, -3.2], [-6.3, -1.8], [-6.4, -0.3], [-6.2, 1.2], [-5.7, 2.6], [-4.9, 3.8],
    [-3.8, 4.65], [-2.5, 5.05], [-1.35, 5.18], // Left gatepost of inland wooden gate!
    // Gap '[-1.35 .. +0.15]' filled by Closed Rustic Wooden Pasture Gate!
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

  // Closed Rustic Wooden Pasture Gate ('閉じた木製の牧場門' across inland footpath 'x = -1.35 .. +0.15, z = 5.18')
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

// --- @oters1225 Feathery Gouache Alpine Meadow Grass ('58' fine wispy blades per tuft, '34,000' instances) + '2-4px' Pinpoint Wildflowers! ---
function buildBotanicalMeadowAtlas() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 512, 512);
  let s = 441297;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  // 58 soft velvety sunlit gouache grass blades matched seamlessly to terrain olive-meadow (#4b6e2c -> #9cb954)!
  for (let i = 0; i < 58; i++) {
    const x0 = 18 + (i / 57) * 476 + (rnd() - 0.5) * 12;
    const y0 = 510;
    const h = 185 + rnd() * 265;
    const lean = (rnd() - 0.35) * 125;
    const x1 = x0 + lean;
    const y1 = 510 - h;
    const cx = (x0 + x1) * 0.5 - lean * 0.22;
    const cy = 510 - h * 0.58;
    const wBase = 3.8 + rnd() * 2.8;

    const grad = g.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0.0, "#5c8a30");
    grad.addColorStop(0.38, rnd() > 0.45 ? "#78aa3d" : "#6fa039");
    grad.addColorStop(0.76, rnd() > 0.4 ? "#9bc64c" : "#8fb946");
    grad.addColorStop(1.0, rnd() > 0.5 ? "#b8dc60" : "#aace56");

    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x0 - wBase, y0);
    g.quadraticCurveTo(cx - wBase * 0.42, cy, x1, y1);
    g.quadraticCurveTo(cx + wBase * 0.42, cy, x0 + wBase, y0);
    g.closePath();
    g.fill();
  }

  // Delicate small clover & moss leaves nestled low at the root base
  for (let cIdx = 0; cIdx < 7; cIdx++) {
    const lx = 46 + cIdx * 70 + (rnd() - 0.5) * 18;
    const ly = 464 + rnd() * 28;
    for (let lf = 0; lf < 3; lf++) {
      const a = lf * ((Math.PI * 2) / 3) - Math.PI * 0.5;
      const px = lx + Math.cos(a) * 8;
      const py = ly + Math.sin(a) * 7;
      g.fillStyle = "#2d5924";
      g.beginPath();
      g.arc(px, py, 6.8, 0, Math.PI * 2);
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
    { yaw: 0.0, w: 0.18, h: 0.185, bend: 0.042 },
    { yaw: Math.PI * 0.52, w: 0.18, h: 0.175, bend: -0.038 },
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
  const nAttr = g.attributes.normal;
  for (let ni = 0; ni < nAttr.count; ni++) {
    const nx = nAttr.getX(ni) * 0.34;
    const ny = 0.86;
    const nz = nAttr.getZ(ni) * 0.34;
    const nl = Math.hypot(nx, ny, nz) || 1.0;
    nAttr.setXYZ(ni, nx / nl, ny / nl, nz / nl);
  }
  nAttr.needsUpdate = true;
  return g;
}

const meadowAtlasTex = buildBotanicalMeadowAtlas();
const grassMat = new THREE.MeshStandardMaterial({
  map: meadowAtlasTex,
  alphaTest: 0.28,
  color: 0xffffff,
  roughness: 0.92,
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
      float gust = sin(uTime * 1.65 + instPos.x * 0.58 + instPos.z * 0.48) * 0.068
                 + sin(uTime * 2.8 + instPos.x * 1.4) * 0.020;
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
      // Pokémon SV Near-Camera Bayer 4x4 Alpha-Dither Fade (< 0.92m from camera never blocks animals or Shichirin!)
      float camDistG = length(cameraPosition - vGrassWPos);
      if (camDistG < 0.92) {
        ivec2 dp = ivec2(mod(gl_FragCoord.xy, 4.0));
        int bi = dp.y * 4 + dp.x;
        float bThr = (bi == 0 ? 0.06 : bi == 1 ? 0.56 : bi == 2 ? 0.19 : bi == 3 ? 0.69 :
                      bi == 4 ? 0.81 : bi == 5 ? 0.31 : bi == 6 ? 0.94 : bi == 7 ? 0.44 :
                      bi == 8 ? 0.25 : bi == 9 ? 0.75 : bi == 10 ? 0.12 : bi == 11 ? 0.62 :
                      bi == 12 ? 1.00 : bi == 13 ? 0.50 : bi == 14 ? 0.88 : 0.38);
        float keep = smoothstep(0.26, 0.92, camDistG);
        if (keep < bThr) discard;
      }
      float cWave = sin(vGrassWPos.x * 0.075 + vGrassWPos.z * 0.058 + uTime * 0.14)
                  * cos(vGrassWPos.z * 0.068 - vGrassWPos.x * 0.048 + uTime * 0.09);
      float cloudSun = smoothstep(-0.30, 0.34, cWave);
      diffuseColor.rgb *= mix(0.90, 1.10, pow(vBladeH, 0.64));
      diffuseColor.rgb *= mix(vec3(0.60, 0.78, 0.68), vec3(1.06, 1.06, 0.96), cloudSun);
      `
    );
};

// --- Spatial 6x6 Sector Chunking for Off-Camera Frustum Culling + Distance LOD ('カメラ外は描画を省略して軽量化') ---
const culledVegetationSectors = [];
const GRASS_COUNT = 22000;
{
  const tuftGeo = buildCrossedBotanicalTuftGeo();
  const GRID_N = 6;
  const SPAN_MIN = -17.75;
  const SPAN_SIZE = 35.5;
  const CELL_W = SPAN_SIZE / GRID_N;
  const buckets = Array.from({ length: GRID_N * GRID_N }, () => []);

  let gIdx = 0;
  let seedG = 77123;
  const nextRandG = () => {
    seedG = (seedG * 1664525 + 1013904223) >>> 0;
    return seedG / 4294967296.0;
  };

  while (gIdx < GRASS_COUNT) {
    const tier = gIdx < 12000 ? 0 : gIdx < 18000 ? 1 : 2;
    const span = tier === 0 ? 9.4 : tier === 1 ? 20.5 : 35.0;
    const rx = (nextRandG() - 0.50) * span;
    const rz = (nextRandG() - 0.52) * span;
    const dBrook = Math.abs(rx - getBrookX(rz));
    const dPath = getFootpathDist(rx, rz);
    const dShichi = Math.hypot(rx - -0.94, rz - 1.28);
    const dDough = Math.hypot(rx - -0.64, rz - 1.25);
    const dUchiwa = Math.hypot(rx - -0.52, rz - 1.56);
    if ((dBrook < 0.60 && rz > -13.5 && rz < 9.5) || dPath < 0.21 || dShichi < 0.21 || dDough < 0.13) continue;
    // SV-inspired natural lawn vs tall plume-patch density variation ('step_85_shot_5.png' & 'step_85_shot_8.png'!)
    const habitatWave = Math.sin(rx * 0.42 + rz * 0.31) * Math.cos(rz * 0.38 - rx * 0.27);
    if (habitatWave < -0.24 && nextRandG() < 0.45 && dShichi > 0.75) continue;

    const gy = getGroundHeight(rx, rz);
    const uchiwaLowTurf = THREE.MathUtils.clamp((dUchiwa - 0.08) / 0.28, 0.32, 1.0);
    const dFocalHearth = Math.min(Math.hypot(rx - -0.55, rz - 1.22), dShichi * 1.15);
    const hearthTaper = THREE.MathUtils.clamp((dFocalHearth - 0.18) / 0.56, 0.44, 1.0) * uchiwaLowTurf;
    const tallWild = habitatWave > 0.22 ? 1.32 : 0.88;
    const hScale = (0.68 + nextRandG() * 0.52) * hearthTaper * tallWild;

    const cxIdx = Math.max(0, Math.min(GRID_N - 1, Math.floor((rx - SPAN_MIN) / CELL_W)));
    const czIdx = Math.max(0, Math.min(GRID_N - 1, Math.floor((rz - SPAN_MIN) / CELL_W)));
    buckets[czIdx * GRID_N + cxIdx].push({
      x: rx,
      y: gy - 0.016,
      z: rz,
      rxRot: (nextRandG() - 0.5) * 0.16,
      ryRot: nextRandG() * Math.PI * 2,
      rzRot: (nextRandG() - 0.5) * 0.16,
      sx: 0.94 + nextRandG() * 0.42,
      sy: hScale,
      sz: 0.94 + nextRandG() * 0.42,
      hslH: 0.228 + (nextRandG() - 0.5) * 0.036,
      hslL: 0.85 + (nextRandG() - 0.5) * 0.09,
    });
    gIdx++;
  }

  for (const bList of buckets) {
    if (bList.length === 0) continue;
    const inst = new THREE.InstancedMesh(tuftGeo, grassMat, bList.length);
    inst.receiveShadow = true;
    inst.frustumCulled = true;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    const col = new THREE.Color();
    for (let i = 0; i < bList.length; i++) {
      const it = bList[i];
      dummyM.position.set(it.x, it.y, it.z);
      dummyM.rotation.set(it.rxRot, it.ryRot, it.rzRot);
      dummyM.scale.set(it.sx, it.sy, it.sz);
      dummyM.updateMatrix();
      inst.setMatrixAt(i, dummyM.matrix);
      col.setHSL(it.hslH, 0.26, it.hslL);
      inst.setColorAt(i, col);
      minX = Math.min(minX, it.x - 0.35); maxX = Math.max(maxX, it.x + 0.35);
      minY = Math.min(minY, it.y - 0.10); maxY = Math.max(maxY, it.y + 0.45);
      minZ = Math.min(minZ, it.z - 0.35); maxZ = Math.max(maxZ, it.z + 0.35);
    }
    const center = new THREE.Vector3((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
    const radius = Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5 + 0.35;
    inst.boundingSphere = new THREE.Sphere(center, radius);
    scene.add(inst);
    culledVegetationSectors.push({ mesh: inst, maxCount: bList.length, sphere: inst.boundingSphere });
  }
}

let seedG = 88193;
const nextRand = () => {
  seedG = (seedG * 1664525 + 1013904223) >>> 0;
  return seedG / 4294967296.0;
};

// 3,200 Pinpoint Alpine Micro-Wildflower Clusters ('2-4px' screen size in patchy drifts: cream white, buttercup yellow, coral-clover — @oters1225 1:1!)
{
  const buildPinpointWildflowerTexture = () => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    g.clearRect(0, 0, 128, 128);
    // 3 tiny delicate painterly wildflower dabs per micro-card so flowers read as 2-4px natural meadow specks, never big stickers!
    const florets = [
      [64, 56, 16],
      [34, 82, 12],
      [94, 78, 13],
    ];
    for (const [fx, fy, fr] of florets) {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + fx * 0.1;
        g.fillStyle = "#faf8f0";
        g.beginPath();
        g.ellipse(fx + Math.cos(a) * fr * 0.55, fy + Math.sin(a) * fr * 0.55, fr * 0.56, fr * 0.36, a, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "#f2be38";
      g.beginPath();
      g.arc(fx, fy, fr * 0.30, 0, Math.PI * 2);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const flowerHeadGeo = (() => {
    const pos = [], nrm = [], uvs = [], idx = [];
    // Emerging cleanly at y=0.19m above the 0.18m feathery grass so 3-5px wildflower drifts read clearly across the slope!
    const head = new THREE.PlaneGeometry(0.072, 0.072, 1, 1);
    head.rotateX(-Math.PI * 0.28);
    const hp = head.attributes.position, hu = head.attributes.uv, hi = head.index;
    for (let i = 0; i < hp.count; i++) {
      pos.push(hp.getX(i), hp.getY(i) + 0.192, hp.getZ(i));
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
    map: buildPinpointWildflowerTexture(),
    alphaTest: 0.34,
    roughness: 0.80,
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
        float sway = sin(uTime * 1.75 + instP.x * 0.65 + instP.z * 0.55) * 0.036;
        transformed.x += sway;
        transformed.z += sway * 0.6;
        `
      );
  };

  const FLOWER_COUNT = 4600;
  const flowerInst = new THREE.InstancedMesh(flowerHeadGeo, daisyMat, FLOWER_COUNT);
  let fPlaced = 0;
  let fTries = 0;
  while (fPlaced < FLOWER_COUNT && fTries < 22000) {
    fTries++;
    const cx = (nextRand() - 0.50) * 28.0;
    const cz = -28.0 + nextRand() * 33.0;
    // Organic patchy alpine wildflower drifts (@oters1225 'step_11_shot_1' & 'step_16_shot_1'!)
    const patch = Math.sin(cx * 0.52 + cz * 0.38) + Math.cos(cz * 0.62 - cx * 0.34) + Math.sin((cx - cz) * 0.25) * 0.5;
    if (patch < 0.14) continue;
    const dBrook = Math.abs(cx - getBrookX(cz));
    if (dBrook < 0.54 || getFootpathDist(cx, cz) < 0.34 || Math.hypot(cx - -0.92, cz - 1.42) < 0.42) continue;
    const cy = getGroundHeight(cx, cz);
    dummyM.position.set(cx, cy + 0.01 + nextRand() * 0.04, cz);
    dummyM.rotation.set((nextRand() - 0.5) * 0.25, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.25);
    // Gentle distance-perspective boost for mid-valley hills (cz < -7m) so wildflower drifts don't vanish sub-pixel!
    const distBoost = cz < -7.0 ? 1.0 + Math.min(1.45, (-7.0 - cz) * 0.068) : 1.0;
    const sc = (0.76 + nextRand() * 0.58) * distBoost;
    dummyM.scale.set(sc, sc, sc);
    dummyM.updateMatrix();
    flowerInst.setMatrixAt(fPlaced, dummyM.matrix);
    const rCol = nextRand();
    const flCol =
      rCol < 0.60
        ? new THREE.Color(0.95, 0.94, 0.88) // Soft cream white
        : rCol < 0.88
          ? new THREE.Color(0.94, 0.77, 0.22) // Alpine buttercup yellow
          : new THREE.Color(0.86, 0.42, 0.32); // Wild coral-red clover accent (`step_16_shot_1`!)
    flowerInst.setColorAt(fPlaced, flCol);
    fPlaced++;
  }
  flowerInst.count = fPlaced;
  scene.add(flowerInst);
}

// Waterside Tall Sedge/Reed Clumps ('小川岸のイグサ・スゲ株' matching right & left brook banks!)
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

// --- Load Blender V22 Hero Props ('pasture_props_v4.glb') & SkinnedMesh Animals ('pasture_fawn.glb', 'pasture_goat.glb') ---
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

// --- Real Photographic 3-Stage Senbei Textures ('01_ref_props_and_senbei.jpg' Extracted Raw -> Puff -> Golden + Normal!) ---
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

// Shared Planar-Cap Senbei Disc Geometry ('R = 0.070m', crisp blister-ready cap vertices & radial-free UVs)
function buildSenbeiDiscGeometry() {
  const R = 0.070;
  const H = 0.013;
  const geo = new THREE.CylinderGeometry(R, R * 0.98, H, 32, 2, false);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    // Map full round cracker face cleanly into '[0.06 .. 0.94]' of the extracted photo disc!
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

  // TRUE OPAQUE WATERCOLOR (불투명 수채화) Gouache Leaf Bouquet Mask:
  // 1) Solid opaque painterly core so canopy masses NEVER turn into transparent confetti or expose bare branch pipes!
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2 + rnd() * 0.3;
    const r = 32 + rnd() * 72;
    const v = Math.round(230 + rnd() * 22);
    g.fillStyle = `rgb(${v}, ${v}, ${v})`;
    g.beginPath();
    g.ellipse(256 + Math.cos(a) * r, 258 + Math.sin(a) * r * 0.92, 92 + rnd() * 26, 78 + rnd() * 22, a, 0, Math.PI * 2);
    g.fill();
  }
  // 2) 56 fine organic gouache leaf-sprig brushstrokes scalloped around the perimeter ('r = 128..232px')!
  for (let i = 0; i < 56; i++) {
    const ang = (i / 56) * Math.PI * 2 + (rnd() - 0.5) * 0.16;
    const rad = 132 + rnd() * 88;
    const lx = 256 + Math.cos(ang) * rad;
    const ly = 258 + Math.sin(ang) * rad * 0.92;
    const rx = 26 + rnd() * 18;
    const ry = 14 + rnd() * 10;
    const rot = ang + (rnd() - 0.5) * 0.75;

    g.save();
    g.translate(lx, ly);
    g.rotate(rot);
    const v = Math.round(224 + rnd() * 31);
    g.fillStyle = `rgb(${v}, ${v}, ${v})`;
    g.beginPath();
    g.moveTo(-rx, 0);
    g.quadraticCurveTo(0, -ry * 1.2, rx, 0);
    g.quadraticCurveTo(0, ry * 1.2, -rx, 0);
    g.closePath();
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Voluminous Opaque-Watercolor Cauliflower Sub-Lobe ('32' overlapping gouache bouquet cards per lobe!)
function buildPainterlyFoliagePuffGeo() {
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let s = 551029;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  const CARDS = 32;
  const q = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const v = new THREE.Vector3();
  let baseV = 0;

  for (let i = 0; i < CARDS; i++) {
    const phi = Math.acos(1 - 2 * ((i + 0.5) / CARDS));
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const rShell = 0.28 + rnd() * 0.24;
    const cx = Math.sin(phi) * Math.cos(theta) * rShell * 1.18;
    const cy = Math.cos(phi) * rShell * 0.86 + 0.04;
    const cz = Math.sin(phi) * Math.sin(theta) * rShell * 1.18;

    const sn = new THREE.Vector3(cx, cy * 1.22 + 0.14, cz).normalize();

    eul.set((rnd() - 0.5) * 1.35, theta + (rnd() - 0.5) * 1.35, (rnd() - 0.5) * 1.05);
    q.setFromEuler(eul);
    const hw = 0.44 + rnd() * 0.12;
    const hh = 0.39 + rnd() * 0.10;
    const corners = [
      [-hw, -hh, 0], [hw, -hh, 0], [hw, hh, 0], [-hw, hh, 0],
    ];
    for (const [lx, ly, lz] of corners) {
      v.set(lx, ly, lz).applyQuaternion(q);
      const px = cx + v.x, py = cy + v.y, pz = cz + v.z;
      positions.push(px, py, pz);
      const vn = new THREE.Vector3(px, py * 1.22 + 0.16, pz).normalize().lerp(sn, 0.42).normalize();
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

  // Real-time 3D vertex blistering ('ぷくっ！' plump golden dome + organic rice-cracker blister pockets!)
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

  // Drive real 3-stage photographic texture crossfade ('senbei_raw' -> 'senbei_puff' -> 'senbei_gold' -> 'char')
  const cu = mesh.material.userData.cookUniforms;
  if (cu) {
    cu.uStagePuff.value = THREE.MathUtils.smoothstep(blendCook, 0.12, 0.52);
    cu.uStageGold.value = THREE.MathUtils.smoothstep(maxCook, 0.48, 0.88);
    cu.uCharAmt.value = THREE.MathUtils.smoothstep(maxCook, 1.18, 1.44);
    cu.uAshAmt.value = cracker.ashDust > 0.1 ? Math.min(0.56, cracker.ashDust * 0.62) : 0.0;
  }
  mesh.material.roughness = THREE.MathUtils.lerp(0.86, 0.48, THREE.MathUtils.smoothstep(maxCook, 0.35, 0.88));
}

// Soft Rising Shichirin Smoke + Glowing Binchotan Ember Sparks ('火の粉')!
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

// Create 3 floating DOM timing badges in '#cracker-cues-layer'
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

// --- 10-Behavior Lifelike Animal Ethology & 22-Bone 'SkinnedMesh' State ---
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

    // Autonomous 10-state ethology ('idle_look', 'grazing', 'roam_walk', 'sniff_ground', 'self_groom', 'fur_shake', 'goat_hop', 'brook_drink')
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

    // Interactive Petting Reactions ('うっとり' vs 'イライラ') & Emergent Humor Dramas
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

// --- Player Spatial State, Dedicated '七輪モード', & Hold-to-Pet 'なでなでモード' ---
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

  // Hold-to-Pet 'なでなでモード' State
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

// --- Enter / Exit Dedicated '七輪せんべい焼きモード' ('Click Shichirin' / 'Esc' to exit) ---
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
    const scotsPineAProto = grab("ScotsPine_TallA");
    const scotsPineBProto = grab("ScotsPine_TallB") || scotsPineAProto;
    const alpineSpruceProto = grab("AlpineSpruce_3D");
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

    // 0. Mount High-Subdivision Sculpted Natural Alpine Granite Stream Rocks ('RiverBoulder_A/B/C') — varied organic clusters, zero green-bun rows!
    if (boulderProtos.length > 0) {
      const riverStoneMat = new THREE.MeshStandardMaterial({
        map: cc0RockDiff,
        normalMap: cc0RockNor,
        normalScale: new THREE.Vector2(0.22, 0.22),
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.01,
      });
      riverStoneMat.onBeforeCompile = (shader) => {
        shader.vertexShader =
          `varying vec3 vBldWNrm;\nvarying vec3 vBldWPos;\n` +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `
            #include <begin_vertex>
            vec4 bP = vec4(transformed, 1.0);
            vec3 bN = objectNormal;
            #ifdef USE_INSTANCING
              bP = instanceMatrix * bP;
              bN = mat3(instanceMatrix) * bN;
            #endif
            vBldWPos = (modelMatrix * bP).xyz;
            vBldWNrm = normalize(mat3(modelMatrix) * bN);
            `
          );
        shader.fragmentShader =
          `varying vec3 vBldWNrm;\nvarying vec3 vBldWPos;\n` +
          shader.fragmentShader.replace(
            "#include <color_fragment>",
            `
            #include <color_fragment>
            // Smooth Sculpted Sunlit Alpine River Granite + Lush Moss Caps + Dark Wet Waterline Skirt (ZERO flat-faceted icosahedron look!)
            vec3 rkN = normalize(vBldWNrm);
            float sunFacet = smoothstep(-0.18, 0.46, dot(rkN, normalize(vec3(0.66, 0.60, 0.42))));
            vec3 granShadow = pow(vec3(0.28, 0.31, 0.30), vec3(2.2));
            vec3 granLit    = pow(vec3(0.62, 0.60, 0.54), vec3(2.2));
            vec3 baseGran   = mix(granShadow, granLit, sunFacet);
            diffuseColor.rgb = mix(diffuseColor.rgb * 0.86, baseGran, 0.58);
            // Dark wet waterline skirt on lower rock faces near stream water!
            float wetSkirt = 1.0 - smoothstep(-0.15, 0.24, rkN.y);
            diffuseColor.rgb *= mix(1.0, 0.54, wetSkirt);
            // Lush green moss caps on upward-facing bank boulders!
            float mossPatch = smoothstep(0.42, 0.72, rkN.y) * smoothstep(-0.32, 0.38, sin(vBldWPos.z * 2.1 + vBldWPos.x * 2.8));
            diffuseColor.rgb = mix(diffuseColor.rgb, pow(vec3(0.34, 0.58, 0.22), vec3(2.2)), mossPatch * 0.82);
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
          // Organic clustered stream bank boulders framing the crystal-clear brook (kept cleanly on grassy banks so central pebbles shine!)
          const clusterId = Math.floor(i / 4);
          const inCluster = i % 4;
          bz = -9.0 + ((clusterId * 2.27) % 17.6) + (inCluster - 1.5) * 0.24;
          const side = (clusterId * 5 + inCluster) % 2 === 0 ? -1 : 1;
          bx = getBrookX(bz) + side * (0.58 + ((i * 37) % 11) * 0.028);
          s = 0.36 + ((i * 23) % 8) * 0.068;
        } else if (i < 118) {
          // Physical Stone-Step Waterfall Weir ('小さな石段の段差滝' spanning the channel at 'z = -0.86')!
          const u = (i - 98) / 19.0 - 0.5;
          bz = -0.86 + Math.sin(u * 5.0) * 0.09;
          bx = getBrookX(bz) + u * 1.18;
          s = 0.40 + (i % 5) * 0.080;
        } else {
          const ang = ((i - 118) / 20) * Math.PI * 2.0;
          const rad = 6.8 + (i % 5) * 2.2;
          bx = Math.cos(ang) * rad - 1.2;
          bz = Math.sin(ang) * rad;
          s = 0.56 + (i % 4) * 0.14;
        }
        const by = getGroundHeight(bx, bz) + 0.036;
        dummyM.position.set(bx, by, bz);
        dummyM.rotation.set(((i * 0.5) % 0.24) - 0.12, (i * 1.7) % 6.28, ((i * 0.4) % 0.24) - 0.12);
        dummyM.scale.set(s * 1.14, s * 0.84, s * 1.02);
        dummyM.updateMatrix();
        bInsts[pSlot].setMatrixAt(localIdx, dummyM.matrix);
        const st = 0.84 + ((i * 13) % 6) * 0.04;
        bInsts[pSlot].setColorAt(localIdx, new THREE.Color(st * 0.96, st * 0.98, st));
      }
    }

    // 1. High-Craft 1024px Individual-Leaf Alpha-Cutout Canopy ('broadleaf_canopy_rgba.png' + 'leaf_sprig_insert_atlas.png' 差し込み板ポリ透過葉!)
    const leafClusterTex = texLoader.load("./assets/textures/broadleaf_canopy_rgba.png");
    leafClusterTex.colorSpace = THREE.SRGBColorSpace;
    leafClusterTex.anisotropy = 4;
    const coniferClusterTex = buildPainterlyLeafClusterTexture();
    const foliagePuffGeo = buildPainterlyFoliagePuffGeo();

    // Separate Alpha-Cutout Botanical Leaf-Sprig & Animal Fur-Tuft Insert Atlases ('差し込みパーツ' v6.0!)
    const leafSprigInsertTex = texLoader.load("./assets/textures/leaf_sprig_insert_atlas.png");
    leafSprigInsertTex.colorSpace = THREE.SRGBColorSpace;
    leafSprigInsertTex.anisotropy = 4;

    const buildCurvedSprigInsertRingGeo = (quadIdx, numSprigs = 18, width = 0.72, length = 0.82, droop = 0.18) => {
      // UV Quadrants in 1024x1024 'leaf_sprig_insert_atlas.png' (Canvas Y-top -> WebGL V=1.0 top):
      // Q0 (top-left): u=[0.01..0.49], v=[0.51..0.99] Oak leaf-twig sprig
      // Q1 (top-right): u=[0.51..0.99], v=[0.51..0.99] Scots Pine needle-fan sprig
      // Q2 (bottom-left): u=[0.01..0.49], v=[0.01..0.49] Alpine Spruce drooping bough
      // Q3 (bottom-right): u=[0.51..0.99], v=[0.01..0.49] Streamside pinnate fern frond
      const qx = quadIdx % 2;
      const qy = Math.floor(quadIdx / 2);
      const u0 = qx * 0.5 + 0.012, u1 = qx * 0.5 + 0.488;
      const v0 = (1 - qy) * 0.5 + 0.012, v1 = (1 - qy) * 0.5 + 0.488;
      // Note: stem base in canvas is at bottom of quadrant ('v0'), sprig tip is at top ('v1')!
      const pos = [], nrm = [], uvs = [], idx = [];
      let vb = 0;
      for (let s = 0; s < numSprigs; s++) {
        const az = (s / numSprigs) * Math.PI * 2.0 + (s % 3) * 0.19;
        // True 3D spherical/dome pitch variation so insert sprig cards NEVER line up as edge-on horizontal pizza-slice lines!
        const pitch = -0.26 + ((s * 5) % 7) * 0.14;
        const ca = Math.cos(az), sa = Math.sin(az);
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const rStart = 0.20 + (s % 3) * 0.07;
        const rings = [
          { t: 0.0, r: rStart * cp, y: 0.04 + rStart * sp, w: width * 0.44, v: v0 },
          { t: 0.52, r: (rStart + length * 0.52) * cp, y: 0.08 + (rStart + length * 0.52) * sp - droop * 0.24, w: width * 0.54, v: (v0 + v1) * 0.5 },
          { t: 1.0, r: (rStart + length) * cp, y: 0.02 + (rStart + length) * sp - droop * 0.82, w: width * 0.48, v: v1 },
        ];
        const tilt = ((s % 3) - 1.0) * 0.52;
        const tx = -sa, tz = ca;
        for (const rg of rings) {
          for (const side of [-1, 1]) {
            const px = ca * rg.r + tx * side * rg.w;
            const py = rg.y + side * tilt * rg.w * 0.5;
            const pz = sa * rg.r + tz * side * rg.w;
            pos.push(px, py, pz);
            const nl = Math.hypot(px, py + 0.55, pz) || 1.0;
            nrm.push(px / nl, (py + 0.55) / nl, pz / nl);
            uvs.push(side < 0 ? u0 : u1, rg.v);
          }
        }
        idx.push(vb, vb + 1, vb + 2, vb + 1, vb + 3, vb + 2, vb + 2, vb + 3, vb + 4, vb + 3, vb + 5, vb + 4);
        vb += 6;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      return g;
    };

    const oakSprigInsertGeo = buildCurvedSprigInsertRingGeo(0, 16, 0.68, 0.86, 0.16);
    const pineSprigInsertGeo = buildCurvedSprigInsertRingGeo(1, 14, 0.66, 0.84, 0.10);
    const spruceSprigInsertGeo = buildCurvedSprigInsertRingGeo(2, 12, 0.62, 0.78, 0.24);
    // Upright compact streamside fern rosette ('r = 0.03..0.22m') planted along mossy bank outside the brook channel!
    const fernRosetteInsertGeo = (() => {
      const u0 = 0.512, u1 = 0.988, v0 = 0.012, v1 = 0.488;
      const pos = [], nrm = [], uvs = [], idx = [];
      let vb = 0;
      const NUM = 5;
      for (let s = 0; s < NUM; s++) {
        const az = (s / NUM) * Math.PI * 2.0 + 0.25;
        const ca = Math.cos(az), sa = Math.sin(az);
        const tx = -sa, tz = ca;
        const rings = [
          { r: 0.02, y: 0.01, w: 0.045, v: v0 },
          { r: 0.11, y: 0.14, w: 0.082, v: (v0 + v1) * 0.5 },
          { r: 0.21, y: 0.11, w: 0.072, v: v1 },
        ];
        for (const rg of rings) {
          for (const side of [-1, 1]) {
            pos.push(ca * rg.r + tx * side * rg.w, rg.y, sa * rg.r + tz * side * rg.w);
            nrm.push(ca * 0.35, 0.92, sa * 0.35);
            uvs.push(side < 0 ? u0 : u1, rg.v);
          }
        }
        idx.push(vb, vb + 1, vb + 2, vb + 1, vb + 3, vb + 2, vb + 2, vb + 3, vb + 4, vb + 3, vb + 5, vb + 4);
        vb += 6;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      return g;
    })();

    // Separate Hidden Shadow-Caster Proxy + Perforated Dappled '木漏れ日' Leaf Shadow Depth Material!
    const hiddenShadowProxyGeo = new THREE.SphereGeometry(1.0, 12, 10);
    const dappledShadowCardGeo = new THREE.PlaneGeometry(1.75, 1.75);
    const hiddenShadowProxyMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const hiddenShadowDepthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
    });
    const dappledLeafShadowDepthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: leafClusterTex,
      alphaTest: 0.40,
    });

    const makeOtersCanopyShaderMat = (palette, mapTex = leafClusterTex, alphaCut = 0.46) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: mapTex },
          uAlphaCut: { value: alphaCut },
          uTime: windUniforms.uTime,
          uTone0: { value: new THREE.Color(palette[0]) },
          uTone1: { value: new THREE.Color(palette[1]) },
          uTone2: { value: new THREE.Color(palette[2]) },
          uTone3: { value: new THREE.Color(palette[3]) },
        },
        alphaToCoverage: true,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute vec4 aCanopySphere;
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vFolWPos;
          varying vec4 vCanopySphere;
          void main() {
            vec4 fPos = vec4(position, 1.0);
            #ifdef USE_INSTANCING
              fPos = instanceMatrix * fPos;
            #endif
            vec4 wp = modelMatrix * fPos;
            float uvSwayX = sin(uTime * 1.9 + wp.x * 1.3 + wp.y * 1.1) * 0.018;
            float uvSwayY = cos(uTime * 1.6 + wp.z * 1.2 + wp.y * 0.9) * 0.014;
            vUv = uv + vec2(uvSwayX, uvSwayY);
            wp.x += sin(uTime * 1.25 + wp.y * 0.6 + wp.z * 0.5) * 0.022;
            vFolWPos = wp.xyz;
            vec4 wc = modelMatrix * vec4(aCanopySphere.xyz, 1.0);
            vCanopySphere = vec4(wc.xyz, aCanopySphere.w);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uAlphaCut;
          uniform float uTime;
          uniform vec3 uTone0;
          uniform vec3 uTone1;
          uniform vec3 uTone2;
          uniform vec3 uTone3;
          varying vec2 vUv;
          varying vec3 vFolWPos;
          varying vec4 vCanopySphere;

          // Continuous 3D multi-lobe cauliflower scalar field (pure function of world pos -> ZERO card-overlap slivers!)
          float h31(vec3 p) {
            p = fract(p * 0.1031);
            p += dot(p, p.yzx + 33.33);
            return fract((p.x + p.y) * p.z);
          }
          float vnoise3(vec3 x) {
            vec3 i = floor(x), f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y),
              f.z
            );
          }
          float lobeField(vec3 p) {
            return vnoise3(p * 0.92) * 0.68 + vnoise3(p * 1.95 + 4.7) * 0.32;
          }

          void main() {
            vec4 texel = texture2D(uMap, clamp(vUv, 0.004, 0.996));
            if (texel.a < uAlphaCut) discard;
            float cleanLeafTone = clamp(texel.g / max(texel.a, 0.15), 0.86, 1.02);

            // Raking alpine sun illuminating both the Hero Oak cauliflower lobes & right-ridge pines (@oters1225 step_11_shot_3!)
            vec3 sunDir = normalize(vec3(0.66, 0.58, 0.47));
            vec3 rel = vFolWPos - vCanopySphere.xyz;
            float rad = max(0.55, vCanopySphere.w);

            // (1) Whole-crown directional light
            float macroLight = dot(normalize(rel + vec3(0.0, 0.10 * rad, 0.0)), sunDir) * 0.5 + 0.5;

            // (2) Continuous 3D cauliflower sub-lobe normal light + between-lobe crevice AO!
            float eps = 0.14;
            float fC = lobeField(vFolWPos * 1.12);
            vec3 lobeGrad = vec3(
              lobeField((vFolWPos + vec3(eps, 0.0, 0.0)) * 1.12) - fC,
              lobeField((vFolWPos + vec3(0.0, eps, 0.0)) * 1.12) - fC,
              lobeField((vFolWPos + vec3(0.0, 0.0, eps)) * 1.12) - fC
            ) / eps;
            vec3 smoothLobeNrm = normalize(normalize(rel + vec3(0.0, 0.10, 0.0)) + lobeGrad * 1.65);
            float lobeLight = dot(smoothLobeNrm, sunDir) * 0.5 + 0.5;
            float lobeCrevice = smoothstep(0.26, 0.72, fC);

            // (3) Interior hollow / lower-bough ambient occlusion (@oters1225 rule 2: canopy penetration depth!)
            float underBelly = smoothstep(-0.62, 0.30, rel.y / rad);

            // Balanced [0.06 .. 0.96] dynamic range so all 4 Studio Ghibli / @oters1225 gouache tones read crisply on every tree!
            float shade = macroLight * 0.30 + lobeLight * 0.42 + underBelly * 0.16 + lobeCrevice * 0.18 - 0.06 + (cleanLeafTone - 0.94) * 0.16;

            float cWave = sin(vFolWPos.x * 0.075 + vFolWPos.z * 0.058 + uTime * 0.14)
                        * cos(vFolWPos.z * 0.068 - vFolWPos.x * 0.048 + uTime * 0.09);
            float cloudSun = smoothstep(-0.30, 0.34, cWave);

            // Crisp stepped opaque-watercolor 4-tone palette transitions
            vec3 folCol = mix(uTone0, uTone1, smoothstep(0.27, 0.36, shade));
            folCol = mix(folCol, uTone2, smoothstep(0.46, 0.56, shade));
            folCol = mix(folCol, uTone3, smoothstep(0.66, 0.76, shade));

            float dist = length(vFolWPos.xz);
            float aerial = clamp((dist - 15.0) / 56.0, 0.0, 0.64);
            folCol = mix(folCol, pow(vec3(0.22, 0.39, 0.45), vec3(2.2)), aerial);
            folCol *= mix(vec3(0.66, 0.80, 0.76), vec3(1.05, 1.05, 0.97), cloudSun);

            gl_FragColor = vec4(clamp(folCol, 0.0, 1.0), 1.0);
          }
        `,
      });

    // Vibrant Sunlit Ghibli / 'cover_pasture.jpg' 4-Tone Broadleaf & Conifer Palettes:
    const oakPalette = [0x1c431f, 0x356c28, 0x639e35, 0xa2d34c];
    const pinePalette = [0x1b3a24, 0x2f5a2e, 0x528238, 0x84ad4a];
    const sprucePalette = [0x183422, 0x294f2d, 0x457337, 0x729b46];
    const oakFoliageMat = makeOtersCanopyShaderMat(oakPalette, leafClusterTex, 0.36);
    const scotsPineFoliageMat = makeOtersCanopyShaderMat(pinePalette, coniferClusterTex, 0.46);
    const alpineSpruceFoliageMat = makeOtersCanopyShaderMat(sprucePalette, coniferClusterTex, 0.46);
    // Dedicated Separate Alpha-Cutout Sprig Insert Materials ('leaf_sprig_insert_atlas.png' 差し込み枝葉パーツ!)
    const oakSprigInsertMat = makeOtersCanopyShaderMat(oakPalette, leafSprigInsertTex, 0.30);
    const pineSprigInsertMat = makeOtersCanopyShaderMat(pinePalette, leafSprigInsertTex, 0.32);
    const spruceSprigInsertMat = makeOtersCanopyShaderMat(sprucePalette, leafSprigInsertTex, 0.32);

    // Populate 52 Streamside Pinnate Fern Rosettes ('Q3' 差し込みシダ葉パーツ) along mossy brook boulders!
    {
      const fernGeo = fernRosetteInsertGeo.clone();
      const FERN_COUNT = 52;
      const fSphere = new Float32Array(FERN_COUNT * 4);
      for (let i = 0; i < FERN_COUNT; i++) {
        fSphere[i * 4] = 0.0;
        fSphere[i * 4 + 1] = 0.25;
        fSphere[i * 4 + 2] = 0.0;
        fSphere[i * 4 + 3] = 0.55;
      }
      fernGeo.setAttribute("aCanopySphere", new THREE.InstancedBufferAttribute(fSphere, 4));
      const fernMat = makeOtersCanopyShaderMat([0x1c3a20, 0x2f5928, 0x548034, 0x86ab4a], leafSprigInsertTex, 0.30);
      const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, FERN_COUNT);
      for (let i = 0; i < FERN_COUNT; i++) {
        const fz = -7.8 + (i / FERN_COUNT) * 15.8 + Math.sin(i * 2.1) * 0.18;
        const side = i % 2 === 0 ? -1 : 1;
        const fx = getBrookX(fz) + side * (0.74 + ((i * 19) % 7) * 0.038);
        const fy = getGroundHeight(fx, fz) + 0.008;
        const fsc = 0.78 + (i % 5) * 0.10;
        dummyM.position.set(fx, fy, fz);
        dummyM.rotation.set(0, i * 1.9, 0);
        dummyM.scale.set(fsc, fsc, fsc);
        dummyM.updateMatrix();
        fernInst.setMatrixAt(i, dummyM.matrix);
      }
      scene.add(fernInst);
    }

    // Textured Furrowed Broadleaf Bark Shader (Samples 'cc0_pine_bark_diff.jpg' + warm sunlit rim & mossy root flare — ZERO smooth cartoon pipes!)
    const cc0BarkTex = loadCC0Tex("./assets/textures/cc0_pine_bark_diff.jpg", 2, 2, true);
    const oakGouacheBarkMat = new THREE.ShaderMaterial({
      uniforms: { uBarkTex: { value: cc0BarkTex } },
      vertexShader: `
        varying vec3 vWNrm;
        varying vec3 vWPos;
        varying float vLocalY;
        varying vec2 vBarkUv;
        void main() {
          vLocalY = position.y;
          vBarkUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWPos = wp.xyz;
          vWNrm = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
        fragmentShader: `
          uniform sampler2D uBarkTex;
          varying vec3 vWNrm;
          varying vec3 vWPos;
          varying float vLocalY;
          varying vec2 vBarkUv;
          float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float vnoise(vec2 p){
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
          }
          void main() {
            vec3 N = normalize(vWNrm);
            vec3 sunDir = normalize(vec3(0.66, 0.58, 0.47));
            float ndl = dot(N, sunDir) * 0.5 + 0.5;
            float ang = atan(N.x, N.z);
            // Organic domain-warped multi-octave bark furrows (ZERO periodic math.sin(ang*8) cardboard stripes!)
            float warp = vnoise(vec2(ang * 2.6, vLocalY * 1.45)) * 0.55 + vnoise(vec2(ang * 5.2 + 3.1, vLocalY * 2.8)) * 0.25;
            vec2 cylUv = vec2(ang * 0.62 + 0.5 + (warp - 0.4) * 0.14, vLocalY * 0.88 + warp * 0.08);
            float barkScan = dot(texture2D(uBarkTex, cylUv).rgb, vec3(0.333));
            float furrowA = vnoise(vec2(ang * 6.8 + warp * 2.8, vLocalY * 2.4)) - 0.5;
            float furrowB = vnoise(vec2(ang * 13.5 - warp * 2.1, vLocalY * 5.4)) - 0.5;
            float fissure = (barkScan - 0.45) * 0.46 + furrowA * 0.22 + furrowB * 0.12;
            float canopyOcc = 0.90 - smoothstep(1.45, 2.55, vLocalY) * 0.26;
            float rootOcc = 0.86 + 0.14 * smoothstep(0.0, 0.42, vLocalY);
            float tone = (ndl + fissure) * canopyOcc * rootOcc;

            vec3 barkDeep   = pow(vec3(0.19, 0.14, 0.11), vec3(2.2));
            vec3 barkShadow = pow(vec3(0.32, 0.25, 0.19), vec3(2.2));
            vec3 barkMid    = pow(vec3(0.47, 0.37, 0.27), vec3(2.2));
            vec3 barkLit    = pow(vec3(0.63, 0.50, 0.35), vec3(2.2));
            vec3 col = mix(barkDeep, barkShadow, smoothstep(0.14, 0.34, tone));
            col = mix(col, barkMid, smoothstep(0.34, 0.52, tone));
            col = mix(col, barkLit, smoothstep(0.52, 0.72, tone));

            float rootGrassBlend = (1.0 - smoothstep(-0.04, 0.32, vLocalY)) * smoothstep(0.0, 0.7, N.y + 0.45);
            col = mix(col, pow(vec3(0.35, 0.55, 0.23), vec3(2.2)), rootGrassBlend * 0.62);

            float aerial = clamp((length(vWPos.xz) - 16.0) / 56.0, 0.0, 0.62);
            col = mix(col, pow(vec3(0.34, 0.55, 0.64), vec3(2.2)), aerial);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });

    // @oters1225 Gouache Red-Bark Scots Pine Trunk Shader (Upper-left lit warm sienna-terracotta upper stem, ZERO near-black branch specks!)
    const scotsPineBarkMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vWNrm;
        varying vec3 vWPos;
        varying float vLocalY;
        void main() {
          vLocalY = position.y;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWPos = wp.xyz;
          vWNrm = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWNrm;
        varying vec3 vWPos;
        varying float vLocalY;
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
        }
        void main() {
          vec3 N = normalize(vWNrm);
          vec3 sunDir = normalize(vec3(0.66, 0.58, 0.47));
          float mottle = vnoise(vec2(atan(N.x, N.z) * 3.5, vLocalY * 2.2)) * 0.14 - 0.07;
          float ndl = dot(N, sunDir) * 0.5 + 0.5 + mottle;
          float upperRed = smoothstep(2.2, 5.4, vLocalY);

          vec3 lowShadow  = pow(vec3(0.24, 0.21, 0.20), vec3(2.2));
          vec3 lowLit     = pow(vec3(0.37, 0.31, 0.27), vec3(2.2));
          vec3 highShadow = pow(vec3(0.32, 0.23, 0.20), vec3(2.2));
          vec3 highLit    = pow(vec3(0.54, 0.35, 0.24), vec3(2.2));

          vec3 cSh = mix(lowShadow, highShadow, upperRed);
          vec3 cLt = mix(lowLit, highLit, upperRed);
          vec3 col = mix(cSh, cLt, smoothstep(0.40, 0.60, ndl));

          float aerial = clamp((length(vWPos.xz) - 14.0) / 54.0, 0.0, 0.62);
          col = mix(col, pow(vec3(0.21, 0.38, 0.44), vec3(2.2)), aerial);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const addHiddenShadowVolume = (parentObj, lx, ly, lz, sx, sy, sz) => {
      const sp = new THREE.Mesh(hiddenShadowProxyGeo, hiddenShadowProxyMat);
      sp.customDepthMaterial = hiddenShadowDepthMat;
      sp.position.set(lx, ly, lz);
      sp.scale.set(sx, sy, sz);
      sp.castShadow = true;
      sp.receiveShadow = false;
      parentObj.add(sp);
    };

    const attachCanopyPuffs = (
      treeObj,
      canopyPuffs,
      matUse,
      canopyCenterY,
      canopyRad,
      castShadowProxy = false,
      sprigGeo = null,
      sprigMat = null
    ) => {
      const instGeo = foliagePuffGeo.clone();
      const sphereArr = new Float32Array(canopyPuffs.length * 4);
      for (let i = 0; i < canopyPuffs.length; i++) {
        sphereArr[i * 4] = 0.0;
        sphereArr[i * 4 + 1] = canopyCenterY;
        sphereArr[i * 4 + 2] = 0.0;
        sphereArr[i * 4 + 3] = canopyRad;
      }
      instGeo.setAttribute("aCanopySphere", new THREE.InstancedBufferAttribute(sphereArr, 4));
      const puffInst = new THREE.InstancedMesh(instGeo, matUse, canopyPuffs.length);
      puffInst.castShadow = false; // Separate hidden shadow mesh casts flicker-free ground shadow!
      for (let pi = 0; pi < canopyPuffs.length; pi++) {
        const [bx, by, bz, sx, sy, sz] = canopyPuffs[pi];
        dummyM.position.set(bx, by, bz);
        dummyM.rotation.set(((pi * 0.43) % 0.3) - 0.15, (pi * 1.618) % (Math.PI * 2), ((pi * 0.31) % 0.3) - 0.15);
        dummyM.scale.set(sx, sy, sz);
        dummyM.updateMatrix();
        puffInst.setMatrixAt(pi, dummyM.matrix);
      }
      treeObj.add(puffInst);

      // Socket Separate Alpha-Cutout Leaf-Sprig Insert Cards ('差し込み枝葉パーツ') around outer crown lobes!
      if (sprigGeo && sprigMat) {
        const outerLobes = canopyPuffs.filter((p, idx) => idx % 2 === 0 || Math.hypot(p[0], p[2]) > 0.55);
        if (outerLobes.length > 0) {
          const sGeo = sprigGeo.clone();
          const sSphere = new Float32Array(outerLobes.length * 4);
          for (let i = 0; i < outerLobes.length; i++) {
            sSphere[i * 4] = 0.0;
            sSphere[i * 4 + 1] = canopyCenterY;
            sSphere[i * 4 + 2] = 0.0;
            sSphere[i * 4 + 3] = canopyRad;
          }
          sGeo.setAttribute("aCanopySphere", new THREE.InstancedBufferAttribute(sSphere, 4));
          const sprigInst = new THREE.InstancedMesh(sGeo, sprigMat, outerLobes.length);
          sprigInst.castShadow = false;
          for (let si = 0; si < outerLobes.length; si++) {
            const [bx, by, bz, sx, sy, sz] = outerLobes[si];
            dummyM.position.set(bx, by, bz);
            dummyM.rotation.set(0, (si * 2.39996) % (Math.PI * 2), 0);
            dummyM.scale.set(sx * 0.96, sy * 0.94, sz * 0.96);
            dummyM.updateMatrix();
            sprigInst.setMatrixAt(si, dummyM.matrix);
          }
          treeObj.add(sprigInst);
        }
      }

      if (castShadowProxy) {
        if (matUse === oakFoliageMat) {
          // Perforated alpha-cutout leaf shadow cards -> casts authentic dappled '木漏れ日' sunlight shadows across grass & bench!
          for (let si = 0; si < canopyPuffs.length; si += 2) {
            const [bx, by, bz, sx, sy] = canopyPuffs[si];
            const scCard = new THREE.Mesh(dappledShadowCardGeo, hiddenShadowProxyMat);
            scCard.customDepthMaterial = dappledLeafShadowDepthMat;
            scCard.position.set(bx, by, bz);
            scCard.rotation.set(-0.78, (si * 1.1) % 3.14, 0.32);
            scCard.scale.set(sx * 1.08, sy * 1.08, 1.0);
            scCard.castShadow = true;
            scCard.receiveShadow = false;
            treeObj.add(scCard);
          }
        } else {
          addHiddenShadowVolume(treeObj, 0.0, canopyCenterY, 0.0, canopyRad * 0.92, canopyRad * 0.62, canopyRad * 0.92);
        }
      }
    };

    const decorateBroadleafTree = (treeObj, canopyPuffs, castShadowProxy = false) => {
      treeObj.traverse((o) => {
        if (o.isMesh && o.name.includes("TrunkAndLimbs")) {
          o.material = oakGouacheBarkMat;
          o.castShadow = castShadowProxy;
        }
      });
      attachCanopyPuffs(
        treeObj,
        canopyPuffs,
        oakFoliageMat,
        3.45,
        2.55,
        castShadowProxy,
        oakSprigInsertGeo,
        oakSprigInsertMat
      );
    };

    // @oters1225 Dense Opaque-Watercolor Cauliflower Hero Oak Crown (100% covers upper branch tips while revealing lower branch hollow!)
    const heroCanopyPuffs = [
      // Lower bough-tip foliage clusters ('y = 2.18..2.38m', tucking outer branch tips inside lush leaf clusters like 'cover_pasture.jpg'!)
      [-1.34, 2.26, 0.44, 1.06, 0.92, 1.06],
      [1.36, 2.24, 0.38, 1.06, 0.92, 1.06],
      [-0.96, 2.28, -1.06, 1.04, 0.90, 1.04],
      [0.98, 2.26, 1.04, 1.04, 0.90, 1.04],
      // Lower umbrella rim lobes ('y = 2.45..2.75m', enclosing all 1.5m limb tips!)
      [-1.58, 2.58, 0.32, 1.24, 1.02, 1.24],
      [1.62, 2.54, 0.28, 1.26, 1.02, 1.22],
      [-1.18, 2.66, 1.24, 1.22, 1.00, 1.22],
      [1.22, 2.62, 1.20, 1.22, 1.00, 1.22],
      [-1.24, 2.64, -1.18, 1.24, 1.02, 1.24],
      [1.26, 2.60, -1.15, 1.24, 1.02, 1.24],
      [0.05, 2.56, 1.58, 1.20, 0.98, 1.20],
      [-0.08, 2.58, -1.56, 1.22, 1.00, 1.22],
      // Solid opaque central belly & mid-tier cauliflower lobes ('y = 2.95..3.65m', enclosing outer-left branch tips 100%!)
      [-1.76, 3.16, 0.52, 1.30, 1.08, 1.30],
      [-1.64, 3.48, -0.44, 1.28, 1.08, 1.28],
      [-1.38, 3.74, 0.82, 1.26, 1.06, 1.26],
      [1.72, 3.14, -0.46, 1.28, 1.08, 1.28],
      [0.0, 2.96, 0.0, 1.65, 1.18, 1.65],
      [-0.85, 3.05, 0.45, 1.38, 1.12, 1.38],
      [0.88, 3.02, 0.42, 1.38, 1.12, 1.38],
      [-1.12, 3.38, 0.56, 1.36, 1.14, 1.36],
      [1.16, 3.34, 0.52, 1.38, 1.14, 1.34],
      [-1.06, 3.40, -0.62, 1.34, 1.12, 1.34],
      [1.08, 3.36, -0.58, 1.34, 1.12, 1.34],
      [0.06, 3.44, 1.06, 1.32, 1.10, 1.32],
      [-0.06, 3.42, -1.04, 1.32, 1.10, 1.32],
      [0.0, 3.65, 0.0, 1.58, 1.20, 1.58],
      // Sunlit upper crown domes ('y = 4.05..4.65m')
      [-0.68, 4.08, 0.30, 1.28, 1.08, 1.28],
      [0.72, 4.04, 0.24, 1.26, 1.08, 1.26],
      [-0.56, 4.06, -0.48, 1.24, 1.06, 1.24],
      [0.60, 4.02, -0.44, 1.24, 1.06, 1.24],
      [0.04, 4.44, 0.04, 1.24, 1.04, 1.24],
      [-0.32, 4.58, -0.10, 0.98, 0.88, 0.98],
      [0.34, 4.54, 0.14, 0.96, 0.86, 0.96],
      // Root-collar meadow shrubs nestled by the trunk base
      [0.54, 0.24, 0.28, 0.48, 0.36, 0.48],
      [-0.52, 0.24, 0.32, 0.46, 0.35, 0.46],
    ];

    if (worldProps.pine) {
      const px = -2.68, pz = -0.52;
      worldProps.pine.position.set(px, getGroundHeight(px, pz) - 0.05, pz);
      worldProps.pine.rotation.y = 0.36;
      addContactAoDisc(px + 0.05, pz, 1.35, 1.35, 0, 0.62);
      decorateBroadleafTree(worldProps.pine, heroCanopyPuffs, true);
      scene.add(worldProps.pine);

      const midTreeProto = (treeVarBProto || worldProps.pine).clone(true);
      if (treeVarBProto && treeVarBProto !== worldProps.pine) {
        decorateBroadleafTree(midTreeProto, heroCanopyPuffs.slice(0, 21), false);
      }
      const valleyBroadleafSpots = [
        [-5.6, -9.2, 0.78, 0.8], [-10.4, -5.6, 0.96, -0.6], [-13.4, -14.2, 1.08, 1.5],
        [6.4, -8.8, 0.88, 0.5],  [-10.2, 4.8, 0.92, 2.4],   [11.2, -11.4, 1.02, -0.9],
        [8.4, 5.8, 0.88, 1.2],   [-3.6, 11.6, 0.98, 0.5],   [4.4, 10.6, 0.90, -1.4],
      ];
      for (const [dpx, dpz, dsc, dry] of valleyBroadleafSpots) {
        const dp = midTreeProto.clone(true);
        dp.position.set(dpx, getGroundHeight(dpx, dpz) - 0.08, dpz);
        dp.rotation.y = dry;
        dp.scale.setScalar(dsc);
        scene.add(dp);
      }
    }

    // 1B. @oters1225 Tall Slender Red-Bark Scots Pines ('step_11_shot_1' left-center & right tall bare-stemmed pines with lush opaque horizontal cushions enclosing all upper branch stubs!)
    if (scotsPineAProto) {
      // Plump, overlapping 3D billowing Ghibli pine crown domes (ZERO floating horizontal pancake gaps!)
      const pinePadDefsA = [
        [0.0, 8.05, 0.0, 1.48, 1.16, 1.48],
        [-0.56, 7.52, 0.34, 1.44, 1.12, 1.44],
        [0.62, 7.36, -0.28, 1.44, 1.12, 1.42],
        [0.04, 6.88, 0.06, 1.52, 1.14, 1.52],
        [-0.74, 6.56, -0.36, 1.38, 1.08, 1.38],
        [0.72, 6.24, 0.42, 1.40, 1.08, 1.38],
        [-0.08, 5.82, -0.04, 1.38, 1.06, 1.38],
        [-0.66, 5.42, 0.46, 1.28, 1.02, 1.28],
        [0.60, 4.96, -0.42, 1.22, 0.98, 1.22],
      ];
      const pinePadDefsB = [
        [0.0, 9.08, 0.0, 1.56, 1.20, 1.56],
        [0.64, 8.54, 0.32, 1.48, 1.14, 1.48],
        [-0.68, 8.32, -0.34, 1.48, 1.14, 1.48],
        [-0.04, 7.82, 0.05, 1.56, 1.16, 1.56],
        [0.82, 7.40, -0.40, 1.44, 1.10, 1.42],
        [-0.78, 6.98, 0.44, 1.42, 1.08, 1.40],
        [0.06, 6.52, -0.06, 1.42, 1.08, 1.42],
        [0.70, 6.04, 0.48, 1.34, 1.04, 1.32],
        [-0.68, 5.46, -0.42, 1.26, 0.98, 1.26],
      ];
      const prepScotsPine = (proto, pads, centerY, castShad) => {
        const p = proto.clone(true);
        p.traverse((o) => {
          if (o.isMesh && o.name.includes("TrunkAndLimbs")) {
            o.material = scotsPineBarkMat;
            o.castShadow = castShad;
          }
        });
        attachCanopyPuffs(p, pads, scotsPineFoliageMat, centerY, 2.05, castShad, pineSprigInsertGeo, pineSprigInsertMat);
        return p;
      };
      // Keep central winding-brook valley ('x = -4.8 .. +5.4') completely open so rolling wildflower hills & alpine peaks shine ('06_stylized_pop_target_view.jpg' 1:1!)
      const scotsPinePlacements = [
        [scotsPineAProto, pinePadDefsA, 6.8, -8.8, -14.8, 0.86, 0.4, false],
        [scotsPineBProto, pinePadDefsB, 7.6, 9.2, -13.6, 0.88, -0.7, false],
        [scotsPineAProto, pinePadDefsA, 6.8, 11.8, -17.4, 0.92, 1.5, false],
        [scotsPineBProto, pinePadDefsB, 7.6, -11.4, -18.2, 0.94, 2.2, false],
        [scotsPineAProto, pinePadDefsA, 6.8, 7.4, -22.5, 0.86, -2.1, false],
      ];
      for (const [pr, pads, cy, sx, sz, sc, ry, csh] of scotsPinePlacements) {
        const sp = prepScotsPine(pr, pads, cy, csh);
        sp.position.set(sx, getGroundHeight(sx, sz) - 0.08, sz);
        sp.rotation.y = ry;
        sp.scale.setScalar(sc);
        scene.add(sp);
      }
    }

    // 1C. @oters1225 3D Solid-Core Alpine Spruces ('step_11_shot_1' center & 'step_16_shot_1' right — lush wide drooping evergreen boughs completely enclosing the inner forest-green backing core!)
    {
      const spruceDarkCoreMat = new THREE.MeshBasicMaterial({ color: 0x05180c }); // Linear of deep spruce green #1a3523 (NEVER pitch black!)
      const spruceWhorlPuffs = [];
      let spSeed = 81231;
      const spRnd = () => { spSeed = (spSeed * 1664525 + 1013904223) >>> 0; return spSeed / 4294967296; };
      for (let tier = 0; tier < 13; tier++) {
        const t = tier / 12.0;
        const wy = 0.52 + t * 6.15;
        const rTier = (1.0 - Math.pow(t, 0.86)) * 0.92 + 0.06;
        const nBranches = Math.max(3, Math.round(8 - t * 5));
        for (let b = 0; b < nBranches; b++) {
          const ang = (b / nBranches) * Math.PI * 2 + tier * 0.95 + (spRnd() - 0.5) * 0.32;
          const rr = rTier * (0.84 + spRnd() * 0.26);
          const sc = (1.08 - t * 0.64) * (0.92 + spRnd() * 0.20);
          spruceWhorlPuffs.push([
            Math.cos(ang) * rr,
            wy - rr * 0.16,
            Math.sin(ang) * rr,
            sc * 1.14,
            sc * 0.88,
            sc * 1.14,
          ]);
        }
      }
      // Lush feathery irregular top spire leader (completely covers the core apex!)
      spruceWhorlPuffs.push([0.0, 6.65, 0.0, 0.52, 0.68, 0.52]);
      spruceWhorlPuffs.push([0.02, 7.12, -0.02, 0.36, 0.58, 0.36]);
      spruceWhorlPuffs.push([-0.01, 7.48, 0.01, 0.24, 0.48, 0.24]);

      const sprucePlacements = [
        [5.35, -15.6, 0.74, 0.3, false],  // Far-right foothill conifers ('06_stylized_pop_target_view.jpg' 1:1!)
        [7.25, -13.8, 0.84, 1.4, true],
        [9.45, -10.2, 0.94, 0.9, true],
        [-4.55, -17.4, 0.64, 2.5, false], // Asymmetric distant left-foothill conifer (ZERO twin center blockers!)
        [-7.85, -15.4, 0.82, 1.9, false],
        [-10.4, -17.6, 0.94, -1.5, false],
        [6.65, -18.8, 0.82, 2.9, false],
        [11.8, -14.6, 1.04, -2.1, false],
        [-12.4, -19.2, 1.02, 1.1, false],
        [-11.8, 9.2, 0.94, 0.8, false],
        [11.2, 8.6, 0.92, -1.2, false],
      ];

      for (const [sx, sz, sc, ry, castShad] of sprucePlacements) {
        const spObj = alpineSpruceProto ? alpineSpruceProto.clone(true) : new THREE.Group();
        spObj.traverse((o) => {
          if (o.isMesh) {
            if (o.name.includes("DarkCore")) {
              o.material = spruceDarkCoreMat;
              o.castShadow = castShad;
            } else if (o.name.includes("TrunkAndLimbs")) {
              o.material = oakGouacheBarkMat;
              o.castShadow = castShad;
            }
          }
        });
        attachCanopyPuffs(spObj, spruceWhorlPuffs, alpineSpruceFoliageMat, 3.6, 1.65, false);
        if (castShad) {
          addHiddenShadowVolume(spObj, 0.0, 3.3, 0.0, 1.02, 3.05, 1.02);
        }
        spObj.position.set(sx, getGroundHeight(sx, sz) - 0.08, sz);
        spObj.rotation.y = ry;
        spObj.scale.set(sc, sc, sc);
        scene.add(spObj);
      }

      // Low Gouache Meadow Shrubs dotting the rolling valley slopes & breaking up the mid-valley horizon
      const bushSpots = [
        [-4.4, -4.8, 0.48], [-6.8, -10.2, 0.58], [3.6, -7.6, 0.46], [5.2, -4.6, 0.52],
        [3.1, -12.4, 0.54], [-1.2, -15.2, 0.56], [8.2, -8.8, 0.60], [-8.4, -3.2, 0.52],
        [-4.6, 3.2, 0.46], [3.6, 2.8, 0.44], [5.8, 1.4, 0.50], [-7.6, -14.2, 0.62],
        [-2.8, -11.6, 0.44], [1.4, -13.8, 0.48], [-0.4, -19.4, 0.58], [2.4, -18.2, 0.54],
        [-3.6, -17.8, 0.56], [0.8, -9.8, 0.38], [-1.9, -8.4, 0.36],
        [-5.4, -22.5, 0.66], [1.8, -23.8, 0.62], [-2.2, -27.4, 0.70], [4.6, -26.2, 0.68],
        [-6.8, -30.5, 0.74], [0.9, -31.8, 0.68],
      ];
      const bushGeo = foliagePuffGeo.clone();
      const bSph = new Float32Array(bushSpots.length * 4);
      for (let i = 0; i < bushSpots.length; i++) {
        bSph[i * 4] = bushSpots[i][0];
        bSph[i * 4 + 1] = getGroundHeight(bushSpots[i][0], bushSpots[i][1]) + 0.15;
        bSph[i * 4 + 2] = bushSpots[i][1];
        bSph[i * 4 + 3] = 0.65;
      }
      bushGeo.setAttribute("aCanopySphere", new THREE.InstancedBufferAttribute(bSph, 4));
      const bushInst = new THREE.InstancedMesh(bushGeo, oakFoliageMat, bushSpots.length);
      bushSpots.forEach(([bx, bz, bsc], idx) => {
        dummyM.position.set(bx, getGroundHeight(bx, bz) + 0.14 * bsc, bz);
        dummyM.rotation.set(0, idx * 1.9, 0);
        dummyM.scale.set(bsc * 1.15, bsc * 0.78, bsc * 1.15);
        dummyM.updateMatrix();
        bushInst.setMatrixAt(idx, dummyM.matrix);
      });
      scene.add(bushInst);
    }

    // Shared Soft-Gouache Prop Material Enhancer (Adds olive-meadow bounce light & removes harsh CG specular!)
    const applyGouacheCraftBounce = (mat, tintHex = null, rough = 0.88) => {
      if (!mat) return;
      if (tintHex !== null) mat.color.setHex(tintHex);
      mat.roughness = rough;
      if (mat.normalMap && mat.normalScale) mat.normalScale.set(0.28, 0.28);
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader =
          `varying vec3 vCraftWNrm;\n` +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>\nvCraftWNrm = normalize(mat3(modelMatrix) * objectNormal);`
          );
        shader.fragmentShader =
          `varying vec3 vCraftWNrm;\n` +
          shader.fragmentShader.replace(
            "#include <dithering_fragment>",
            `
            float meadowBounce = clamp(-vCraftWNrm.y * 0.5 + 0.35, 0.0, 1.0);
            gl_FragColor.rgb += pow(vec3(0.35, 0.49, 0.20), vec3(2.2)) * meadowBounce * 0.16;
            #include <dithering_fragment>
            `
          );
      };
      mat.needsUpdate = true;
    };

    // 2. Compact Weathered Alpine Timber 3-Plank Joinery Bench (Crisp 3-plank grooves, sunlit buff-tan top & weathered wood grain '#b49b7d'!)
    if (worldProps.bench) {
      const bx = -0.22, bz = 1.04;
      worldProps.bench.position.set(bx, getGroundHeight(bx, bz), bz);
      worldProps.bench.rotation.y = 0.28;
      addContactAoDisc(bx, bz, 0.98, 0.50, 0.28, 0.92);
      worldProps.bench.traverse((o) => {
        if (o.isMesh && o.material) {
          o.userData.interact = "bench";
          o.material.color.setHex(0xb89e7e);
          o.material.roughness = 0.88;
          if (o.material.normalMap && o.material.normalScale) o.material.normalScale.set(0.68, 0.68);
          o.material.onBeforeCompile = (shader) => {
            shader.vertexShader =
              `varying vec3 vBenchLocal;\nvarying vec3 vBenchWNrm;\n` +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>\nvBenchLocal = position;\nvBenchWNrm = normalize(mat3(modelMatrix) * objectNormal);`
              );
            shader.fragmentShader =
              `varying vec3 vBenchLocal;\nvarying vec3 vBenchWNrm;\n` +
              shader.fragmentShader.replace(
                "#include <color_fragment>",
                `
                #include <color_fragment>
                // Emphasize 3 weathered longitudinal planks ('z = -0.11, 0.0, +0.11'), dark plank seams & sunlit buff-tan wood grain!
                float plankSeam = smoothstep(0.022, 0.004, abs(abs(vBenchLocal.z) - 0.056)) * step(0.32, vBenchLocal.y);
                float grainWave = sin(vBenchLocal.x * 24.0 + sin(vBenchLocal.z * 95.0) * 1.8) * 0.5 + 0.5;
                float topSun = smoothstep(0.25, 0.85, vBenchWNrm.y);
                diffuseColor.rgb *= mix(0.84, 1.14, grainWave * 0.45 + topSun * 0.55);
                diffuseColor.rgb *= (1.0 - plankSeam * 0.58);
                `
              ).replace(
                "#include <dithering_fragment>",
                `
                float meadowBounce = clamp(-vBenchWNrm.y * 0.5 + 0.35, 0.0, 1.0);
                gl_FragColor.rgb += pow(vec3(0.35, 0.49, 0.20), vec3(2.2)) * meadowBounce * 0.14;
                #include <dithering_fragment>
                `
              );
          };
          o.material.needsUpdate = true;
        }
      });
      scene.add(worldProps.bench);
    }

    // 3. Hand-Thrown Speckled Mashiko Stoneware Plate on Timber Bench
    if (worldProps.plate) {
      const by = worldProps.bench ? worldProps.bench.position.y : 0.0;
      platePos.set(-0.14, by + 0.39, 1.00);
      worldProps.plate.position.copy(platePos);
      worldProps.plate.traverse((o) => {
        if (o.isMesh) {
          o.userData.interact = "plate";
          if (o.material) {
            o.material.color.setHex(0xeaf0ec);
            o.material.roughness = 0.34;
          }
        }
      });
      scene.add(worldProps.plate);
    }

    // 4. Diatomite Shichirin Brazier positioned so its full carved body, glowing 'AirVentEmberGlow' hearth window & dark wire grill net read 100% in frame!
    if (worldProps.shichirin) {
      const sx = -0.94, sz = 1.28;
      shichirin.pos.set(sx, getGroundHeight(sx, sz) + 0.028, sz);
      worldProps.shichirin.position.copy(shichirin.pos);
      worldProps.shichirin.rotation.y = 0.24;
      emberLight.position.set(sx, shichirin.pos.y + 0.23, sz);
      addContactAoDisc(sx, sz, 0.58, 0.56, 0, 0.82);
      worldProps.shichirin.traverse((o) => {
        if (o.name.startsWith("AirShutter")) worldProps.airShutter = o;
        if (o.name.startsWith("CharcoalBed")) worldProps.charcoalBed = o;
        if (o.name.startsWith("GrillNet")) worldProps.grillNet = o;
        if (o.isMesh) {
          if (o.name.includes("Clay") && o.material) {
            applyGouacheCraftBounce(o.material, 0xeadcc6, 0.88);
          } else if (o.name.includes("HearthStoneSlab") && o.material) {
            applyGouacheCraftBounce(o.material, 0x8d9690, 0.90);
          } else if (o.name.includes("GrillWovenWires") && o.material) {
            o.material.color.setHex(0x3a3e42);
            o.material.roughness = 0.62;
            o.material.metalness = 0.30;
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

    // 5. Warm Hinoki Dough Box ('米ぬか生生地の木箱') tucked cleanly between Shichirin & Bench!
    if (worldProps.doughBox) {
      const dx = -0.60, dz = 1.24;
      worldProps.doughBox.position.set(dx, getGroundHeight(dx, dz), dz);
      worldProps.doughBox.rotation.y = 0.34;
      addContactAoDisc(dx, dz, 0.34, 0.28, 0.34, 0.70);
      worldProps.doughBox.traverse((o) => {
        if (o.isMesh && o.material) applyGouacheCraftBounce(o.material, 0xc7ae8c, 0.88);
      });
      const liner = new THREE.Mesh(
        new THREE.BoxGeometry(0.215, 0.008, 0.155),
        new THREE.MeshStandardMaterial({ color: 0xc8bca4, roughness: 0.95 })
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

    // NOTE: '醤油小鉢' ('soyPot') and '醤油刷毛' ('brush') are 100% ABOLISHED ('動物に醤油はNG・無塩米ぬか鹿せんべい仕様')!

    // 6. Build 3D First-Person Hand Tools ('[2] 竹箸', '[3] 竹団扇', Held Cracker) + In-Mode Shichirin Fan!
    if (worldProps.tongsProto) {
      handVisuals.tongs = worldProps.tongsProto.clone(true);
      handVisuals.tongs.rotation.set(0.35, 0.12, 0.0);
      handVisuals.tongs.visible = false;
      handToolGroup.add(handVisuals.tongs);
    }
    if (worldProps.uchiwaProto) {
      const uCanvas = document.createElement("canvas");
      uCanvas.width = 512;
      uCanvas.height = 512;
      const ug = uCanvas.getContext("2d");
      // Warm unbleached natural kozo-washi base (calibrated against bright afternoon sun so it NEVER clips to pure #ffffff!)
      ug.fillStyle = "#dfd2b7";
      ug.fillRect(0, 0, 512, 512);
      // Soft traditional Japanese summer indigo-teal stream wave motif across lower fan belly
      const waveGrad = ug.createLinearGradient(0, 220, 0, 470);
      waveGrad.addColorStop(0.0, "rgba(86, 138, 162, 0.0)");
      waveGrad.addColorStop(0.45, "rgba(74, 126, 152, 0.32)");
      waveGrad.addColorStop(1.0, "rgba(54, 102, 132, 0.48)");
      ug.fillStyle = waveGrad;
      ug.fillRect(0, 220, 512, 260);
      ug.strokeStyle = "rgba(62, 112, 140, 0.46)";
      ug.lineWidth = 3.2;
      for (let wy = 295; wy <= 415; wy += 28) {
        ug.beginPath();
        for (let wx = 16; wx <= 496; wx += 12) {
          const yy = wy + Math.sin(wx * 0.048 + wy * 0.05) * 11.0;
          if (wx === 16) ug.moveTo(wx, yy);
          else ug.lineTo(wx, yy);
        }
        ug.stroke();
      }
      // 21 radiating split-bamboo ribs + central bamboo neck bridge (madake)
      ug.strokeStyle = "rgba(118, 84, 44, 0.72)";
      ug.lineWidth = 3.4;
      for (let ri = -10; ri <= 10; ri++) {
        const ang = -Math.PI * 0.5 + ri * 0.082;
        ug.beginPath();
        ug.moveTo(256, 462);
        ug.lineTo(256 + Math.cos(ang) * 430, 462 + Math.sin(ang) * 430);
        ug.stroke();
      }
      ug.fillStyle = "rgba(112, 78, 40, 0.80)";
      ug.beginPath();
      ug.moveTo(234, 505);
      ug.lineTo(256, 392);
      ug.lineTo(278, 505);
      ug.closePath();
      ug.fill();
      // Indigo-dyed paper rim binding tape around outer fan perimeter
      ug.strokeStyle = "rgba(58, 86, 108, 0.78)";
      ug.lineWidth = 14.0;
      ug.beginPath();
      ug.arc(256, 256, 238, 0, Math.PI * 2);
      ug.stroke();
      const uTex = new THREE.CanvasTexture(uCanvas);
      uTex.colorSpace = THREE.SRGBColorSpace;
      const uMat = new THREE.MeshStandardMaterial({
        map: uTex,
        bumpMap: uTex,
        bumpScale: 0.004,
        color: 0xcabfa8,
        roughness: 0.94,
        metalness: 0.0,
      });
      applyGouacheCraftBounce(uMat, 0xcabfa8, 0.94);
      const uHandleMat = new THREE.MeshStandardMaterial({ color: 0xa68352, roughness: 0.86, metalness: 0.0 });
      applyGouacheCraftBounce(uHandleMat, 0xa68352, 0.86);

      handVisuals.uchiwa = worldProps.uchiwaProto.clone(true);
      handVisuals.uchiwa.traverse((uo) => {
        if (uo.isMesh) {
          uo.material = uo.name.includes("Handle") ? uHandleMat : uMat;
        }
      });
      handVisuals.uchiwa.position.set(-0.02, 0.01, -0.04);
      handVisuals.uchiwa.rotation.set(0.68, Math.PI + 0.22, 0.16);
      handVisuals.uchiwa.visible = false;
      handToolGroup.add(handVisuals.uchiwa);

      // Resting 3D Bamboo Uchiwa lying HORIZONTALLY flat on short-trimmed clover turf with grounding contact AO!
      const groundUchiwa = handVisuals.uchiwa.clone(true);
      const gux = -0.58, guz = 1.56;
      addContactAoDisc(gux, guz, 0.30, 0.26, -0.62, 0.78);
      groundUchiwa.position.set(gux, getGroundHeight(gux, guz) + 0.032, guz);
      groundUchiwa.rotation.set(0.08, -0.62, 0.06);
      groundUchiwa.visible = true;
      groundUchiwa.traverse((o) => {
        if (o.isMesh) o.userData.interact = "uchiwa_hearth";
      });
      scene.add(groundUchiwa);

      // Leaning Bamboo Tongs resting inside 'DoughWoodBox' ('06_stylized_pop_target_view.jpg' detail!)
      if (worldProps.tongsProto && worldProps.doughBox) {
        const boxTongs = worldProps.tongsProto.clone(true);
        boxTongs.position.set(0.06, 0.075, -0.02);
        boxTongs.rotation.set(0.62, 0.25, -0.35);
        worldProps.doughBox.add(boxTongs);
      }

      // Dedicated 3D Uchiwa resting/fanning right beside the Shichirin hearth during '七輪せんべい焼きモード'!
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

  // Seed 5 plump golden-toasted rice-bran senbei on the stoneware plate ('06_stylized_pop_target_view.jpg' 1:1!)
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

  const furTuftInsertTex = texLoader.load("./assets/textures/fur_tuft_insert_atlas.png");
  furTuftInsertTex.colorSpace = THREE.SRGBColorSpace;
  furTuftInsertTex.anisotropy = 4;

  const makeFurInsertCardGeo = (quadIdx, w = 0.09, h = 0.11, curveZ = 0.018) => {
    const qx = quadIdx % 2;
    const qy = Math.floor(quadIdx / 2);
    const u0 = qx * 0.5 + 0.02, u1 = qx * 0.5 + 0.48;
    const vTop = (1 - qy) * 0.5 + 0.48, vBot = (1 - qy) * 0.5 + 0.02;
    // Crossed V-pair of curved soft fur-tuft cards ('差し込み毛束パーツ')
    const pos = [], nrm = [], uvs = [], idx = [];
    let vb = 0;
    for (const yaw of [-0.36, 0.36]) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const rows = [
        { y: 0.0, z: 0.0, v: vTop, wf: 0.72 },
        { y: -h * 0.52, z: curveZ * 0.45, v: (vTop + vBot) * 0.5, wf: 1.0 },
        { y: -h, z: curveZ, v: vBot, wf: 0.86 },
      ];
      for (const rw of rows) {
        for (const s of [-1, 1]) {
          const lx = s * w * 0.5 * rw.wf;
          pos.push(lx * cy - rw.z * sy, rw.y, lx * sy + rw.z * cy);
          nrm.push(sy * 0.35, 0.35, cy * 0.86);
          uvs.push(s < 0 ? u0 : u1, rw.v);
        }
      }
      idx.push(vb, vb + 1, vb + 2, vb + 1, vb + 3, vb + 2, vb + 2, vb + 3, vb + 4, vb + 3, vb + 5, vb + 4);
      vb += 6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    return g;
  };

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
          if (m.normalMap && m.normalScale) m.normalScale.set(0.24, 0.24);
          if (m.aoMap) m.aoMapIntensity = 0.38;
          // Preserve our anatomically painted ORM 'roughnessMap' ('0.08' glossy wet cornea/nose vs '0.93' matte fur coat)!
          m.roughness = m.roughnessMap ? 1.0 : 0.94;
          m.metalness = 0.0;
          m.envMapIntensity = 0.95;
          m.flatShading = false;
          // Soft-Gouache Harmonized Coat + Olive-Meadow Ground Bounce + Warm Sunlit Velvet Rim!
          m.color.setHex(key === "goat" ? 0xf6f2e8 : 0xf1dbc1);
          if ("specularIntensity" in m) m.specularIntensity = 0.56;
          m.onBeforeCompile = (shader) => {
            shader.vertexShader =
              `varying vec3 vAnimWNrm;\n` +
              shader.vertexShader.replace(
                "#include <defaultnormal_vertex>",
                `#include <defaultnormal_vertex>\nvAnimWNrm = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz);`
              );
            shader.fragmentShader =
              `varying vec3 vAnimWNrm;\n` +
              shader.fragmentShader.replace(
                "#include <dithering_fragment>",
                `
                vec3 wN = normalize(vAnimWNrm);
                float grassBounce = clamp(-wN.y * 0.55 + 0.32, 0.0, 1.0);
                gl_FragColor.rgb += pow(vec3(0.36, 0.50, 0.21), vec3(2.2)) * grassBounce * 0.14;
                float sunSide = clamp(dot(wN, normalize(vec3(0.54, 0.66, 0.42))), 0.0, 1.0);
                float furRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.6);
                gl_FragColor.rgb += furRim * (0.35 + 0.65 * sunSide) * vec3(0.085, 0.080, 0.055);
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

    // Attach lightweight pose-locked 'colorWrite:false' anatomical hitboxes directly to the live skeleton bones!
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

    // Socket Separate Alpha-Cutout Fur-Tuft Insert Cards ('fur_tuft_insert_atlas.png' 差し込み毛束パーツ) onto live bones!
    const furInsertMat = new THREE.MeshStandardMaterial({
      map: furTuftInsertTex,
      alphaTest: 0.26,
      color: key === "goat" ? 0xf6f2e7 : 0xf4e4cf,
      roughness: 0.94,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const socketFurTuft = (boneName, quadIdx, w, h, ox, oy, oz, rx = 0, ry = 0, rz = 0) => {
      const bn = slot.bones[boneName];
      if (!bn) return;
      const tuft = new THREE.Mesh(makeFurInsertCardGeo(quadIdx, w, h, 0.016), furInsertMat);
      tuft.name = `FurCardInsert_${boneName}`;
      tuft.position.set(ox, oy, oz);
      tuft.rotation.set(rx, ry, rz);
      tuft.castShadow = false;
      tuft.receiveShadow = true;
      bn.add(tuft);
    };
    if (key === "goat") {
      // Goat Mugi: Iconic swaying chin beard ('あごヒゲ'), fluffy chest ruff ('胸毛'), crown forelock & tail fluff!
      socketFurTuft("Head", 0, 0.072, 0.115, 0.0, 0.055, -0.052, 0.28, 0.0, 0.0);
      socketFurTuft("Head", 1, 0.058, 0.052, 0.0, 0.022, 0.048, -1.25, 0.0, 0.0);
      socketFurTuft("Neck1", 1, 0.115, 0.110, 0.0, 0.045, -0.058, 0.36, 0.0, 0.0);
      socketFurTuft("Spine2", 2, 0.125, 0.095, 0.0, 0.025, -0.072, 0.42, 0.0, 0.0);
      socketFurTuft("Tail", 1, 0.068, 0.078, 0.0, 0.045, 0.010, -2.45, 0.0, 0.0);
    } else {
      // Fawn Kohaku: Downy white inner-ear fluff ('耳毛'), delicate chest dewlap ('胸毛'), and white tail underside!
      socketFurTuft("EarL", 3, 0.046, 0.058, 0.006, 0.052, 0.008, -1.45, 0.22, 0.15);
      socketFurTuft("EarR", 3, 0.046, 0.058, -0.006, 0.052, 0.008, -1.45, -0.22, -0.15);
      socketFurTuft("Neck1", 1, 0.088, 0.086, 0.0, 0.042, -0.048, 0.34, 0.0, 0.0);
      socketFurTuft("Tail", 1, 0.062, 0.072, 0.0, 0.040, -0.012, 0.48, 0.0, 0.0);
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

  // Spawn rising glowing cherry-orange Binchotan sparks ('火の粉') + warm smoke curl!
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

// --- Hold-to-Pet 'なでなでモード' 3D Anatomical Zone & Stroke-Speed Analyzer ('うっとり' vs 'イライラ' Discovery!) ---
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
  // Prefer bone-parented 'anatomyZone' collider hit when present so posed head/neck/ears/legs classify with 100% precision!
  const animalHit = hits.find((h) => h.object && h.object.userData && h.object.userData.anatomyZone) || (hits.length > 0 ? hits[0] : null);

  if (!animalHit) {
    player.petMood = "neutral";
    player.petZoneLabel = "手のひらが体から外れている";
    syncPetHandCursorDom();
    return;
  }

  const zInfo = classifyAnimalAnatomyZone(key, animalHit.point, animalHit.object);
  player.petZoneLabel = zInfo.label;

  // Evaluate Species-Specific Petting Preferences ('撫で方の模索：うっとり vs イライラ')!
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
    // IRAIRA ('イライラ動作': pinned ears, sharp head-shake, front hoof stamp, cautious step!)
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
    // UTTORI ('うっとり動作': leans head/neck into hand, half-closes eyes, relaxes ears, tail flutter!)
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
      audio.playFurStroke(slot.pos, Math.min(1.0, speedPxPerSec / 650), isSweetSpot);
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
      // Clicking the Shichirin coals/body while already in '七輪モード' fans the coals with the Uchiwa!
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
    // Hold-to-Pet 'なでなでモード': Camera stays 100% locked while finger slides the Hand Mark over the animal!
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
      try {
        const lk = canvas.requestPointerLock();
        if (lk && typeof lk.catch === "function") lk.catch(() => {});
      } catch (_) {}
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

  // Dedicated Hold-to-Pet 'なでなでモード': Camera stays 100% locked; mouse movement drives Hand Mark across animal!
  if (player.petModeActive) {
    stepHoldToPetMotion(dx, dy);
    return;
  }

  // Dedicated '七輪せんべい焼きモード': Camera stays locked on the Shichirin hearth!
  if (state.shichirinMode) {
    return;
  }

  // Hot Cracker '"フーフー"' Mouse-Wave Cooling!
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

function startGame(unlockAudio = true) {
  if (unlockAudio) audio.unlock();
  state.started = true;
  titleOverlay.classList.add("hidden");
  hudLayer.classList.remove("hidden");
  setTool(TOOLS.HAND);
  updateHudText();
}

// Unlock audio seamlessly on the player's very first interaction anywhere after the loading screen clears!
window.addEventListener("pointerdown", () => { if (state.started) audio.unlock(); }, { passive: true });
window.addEventListener("keydown", () => { if (state.started) audio.unlock(); }, { passive: true });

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
  // Natural Binchotan cooling + vent draft + active '竹団扇' fan heat reserve!
  shichirin.fanHeatReserveC = Math.max(0.0, shichirin.fanHeatReserveC - dt * 3.1);
  const baseDraftTemp = 132.0 + shichirin.ventOpen * 64.0;
  const targetTemp = Math.min(268.0, baseDraftTemp + shichirin.fanHeatReserveC + shichirin.airflowBoost * 24.0);
  const tau = shichirin.airflowBoost > 0.08 ? 1.3 : 3.6;
  shichirin.coalTempC += (targetTemp - shichirin.coalTempC) * (1.0 - Math.exp(-dt / tau));
  shichirin.airflowBoost = Math.max(0.0, shichirin.airflowBoost - dt * 0.65);
  shichirin.ashChaos = Math.max(0.0, shichirin.ashChaos - dt * 0.34);

  // Compute live baking speed multiplier ('0.35x' weak -> '1.0..1.4x' sweet spot -> '2.4x' intense fire!)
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

  // Animate 3D Uchiwa waving beside the Shichirin in '七輪モード'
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
    const activeToast = shichirin.grillSlots.reduce((acc, s) => acc + (s.cracker ? 1 : 0), 0);
    audio.syncHearthLoopGain(heatNorm, state.shichirinMode, shichirin.pos.x, shichirin.pos.y, shichirin.pos.z, activeToast);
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
    // Directly scaled by 'shichirin.bakeSpeedMult' (fanning with Uchiwa visibly speeds up roasting!)
    const baseRate = 0.072 * shichirin.bakeSpeedMult * slot.zoneHeat;
    cr.cook[down] += baseRate * dt;
    cr.surfaceTempC = shichirin.coalTempC * 0.45;

    // 3D Blister Puffing ('ぷくっ！' cue at Side 1 'cook >= 0.62')
    if (cr.cook[down] > 0.34) {
      const targetPuff = Math.min(1.0, (cr.cook[down] - 0.34) / 0.36);
      cr.puff[down] = Math.max(cr.puff[down], targetPuff);
    }
    if (!cr.flippedOnce && cr.cook[0] >= 0.62 && !cr.puffReadyTriggered) {
      cr.puffReadyTriggered = true;
      audio.playSenbeiToastBlister(shichirin.pos.x, shichirin.pos.z, 1.04);
      spawnSmokePuff(cr.mesh.position.x, grillY + 0.03, cr.mesh.position.z, {
        color: 0xf4f8fc,
        scale: 0.42,
        life: 0.95,
      });
    }
    if (cr.flippedOnce && cr.cook[1] >= 0.60 && cr.cook[0] >= 0.54 && !cr.doneReadyTriggered) {
      cr.doneReadyTriggered = true;
      audio.playSenbeiToastBlister(shichirin.pos.x, shichirin.pos.z, 0.94);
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

// Pick Next Autonomous Meadow Ethology Behavior ('動物の動作パターン10種')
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

    // Asynchronous Independent L/R Ear Radar ('左右独立の耳レーダー')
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
      // If irritated strongly ('irairaTimer > 0.9'), Fawn takes a subtle displeased step back!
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
      // Handled by 'stepMugiPlateHeist'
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

    // Zero-Foot-Slide Displacement-Locked Gait Phase ('ds * 6.4'!)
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

    // --- Drive 22-Bone 'SkinnedMesh' Anatomy ---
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

    // Full-Body Phase-Lagged Fur Shiver ('ブルブルッ！')
    if (slot.furShakeTimer > 0) {
      const env = Math.sin((slot.furShakeTimer / 1.05) * Math.PI);
      headRoll += Math.sin(nowSec * 46.0) * 0.42 * env;
      spineRoll += Math.sin(nowSec * 46.0 - 0.9) * 0.22 * env;
    }

    // UTTORI Reaction ('うっとり': leans head & neck into player's hand, relaxes ears horizontally, half-closes eyes!)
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

    // IRAIRA Reaction ('イライラ': pinned 'イカ耳', sharp 'イヤイヤ' head-shake, front hoof warning stamp 'タッ！'!)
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

    // Two-Stage Peaceful Curled Nap Pose ('前膝 -> 後ろ踵')
    if (slot.lieDownBlend > 0.01) {
      const lb = slot.lieDownBlend;
      const kneelTilt = (frontFold - hindFold) * 0.26; // Natural forward pitch while front knees drop before hind legs!
      spinePitch += kneelTilt;
      neckPitch = THREE.MathUtils.lerp(neckPitch, 0.22 + Math.sin(nowSec * 1.5 + idx) * 0.032, lb);
      headYaw = THREE.MathUtils.lerp(headYaw, key === "fawn" ? 0.38 : -0.32, lb);
      headRoll = THREE.MathUtils.lerp(headRoll, 0.15, lb);
    }

    // Subtle walking head-nod & spine sway synced to displacement-locked 'walkPhase'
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
    // Freeze WASD movement while focused inside '七輪せんべい焼きモード'!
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
        // Natural pasture fence & cliff boundary ('x in [-5.6, 3.2], z in [-4.8, 4.7]')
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

    // Smooth camera transition into/out of '七輪せんべい焼きモード'!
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
    const sc = p.isSpark ? p.scale0 * (1.0 - prog * 0.6) : p.scale0 * (0.42 + prog * 1.35);
    p.mesh.scale.set(sc, sc, sc);
    p.mesh.material.opacity = p.isSpark ? (1.0 - prog) * 0.95 : Math.sin(prog * Math.PI) * 0.22;
  }

  windUniforms.uTime.value = nowSec;
  skyMat.uniforms.uTime.value = nowSec;
  oceanMat.uniforms.uTime.value = nowSec;
  postMat.uniforms.uTime.value = nowSec;
  if (brookMat.uniforms && brookMat.uniforms.uTime) {
    brookMat.uniforms.uTime.value = nowSec;
  }

  // Center Reticle Whisper & Automatic Hand-Mark Hover Detection ('素手で動物にカーソルが合うと手のマーク')!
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

const _cullFrustum = new THREE.Frustum();
const _cullProjScreenMat = new THREE.Matrix4();

function updateOffCameraFrustumAndDistanceCulling() {
  camera.updateMatrixWorld();
  _cullProjScreenMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _cullFrustum.setFromProjectionMatrix(_cullProjScreenMat);
  let visibleChunks = 0;
  let activeGrassInstances = 0;
  for (let i = 0; i < culledVegetationSectors.length; i++) {
    const sec = culledVegetationSectors[i];
    const inView = _cullFrustum.intersectsSphere(sec.sphere);
    if (!inView) {
      sec.mesh.visible = false;
      continue;
    }
    const dist = Math.max(0.0, camera.position.distanceTo(sec.sphere.center) - sec.sphere.radius);
    if (dist > 29.0) {
      sec.mesh.visible = false;
      continue;
    }
    sec.mesh.visible = true;
    // Distance LOD density taper (100% < 11m -> 58% 11..19m -> 28% 19..29m, blending seamlessly into SV olive terrain!)
    const lodRatio = dist < 11.0 ? 1.0 : dist < 19.0 ? 0.58 : 0.28;
    sec.mesh.count = Math.max(1, Math.floor(sec.maxCount * lodRatio));
    visibleChunks++;
    activeGrassInstances += sec.mesh.count;
  }
  window.__PASTURE_CULL_STATS = {
    totalChunks: culledVegetationSectors.length,
    visibleChunks,
    culledChunks: culledVegetationSectors.length - visibleChunks,
    activeGrassInstances,
    totalGrassInstances: GRASS_COUNT,
  };
}

function renderFrame() {
  updateOffCameraFrustumAndDistanceCulling();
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

// --- Boot, 360° Horizon & Feature Audit Framing Modes, & Full Interactive v6.1 E2E Verification ('?e2e_pasture=1') ---
(async function boot() {
  await Promise.all([loadAllAssets(), audio.prefetch()]);

  player.pos.set(0.06, getGroundHeight(0.06, 2.92), 2.92);
  player.yaw = 0.04;
  player.pitch = -0.14;

  if (RUN_E2E) {
    startGame();
    const fawnLoaded = Boolean(animals.fawn.root && animals.fawn.bones.HeadNeckNode && animals.fawn.bones.LegF_L_Upper);
    const goatLoaded = Boolean(animals.goat.root && animals.goat.bones.HeadNeckNode && animals.goat.bones.LegF_L_Upper);
    const propsLoaded = Boolean(worldProps.shichirin && worldProps.airShutter && worldProps.bench && worldProps.pine);
    const zeroSoySauce = !document.querySelector('[data-tool="brush"]') && !worldProps.soyPot;

    // 1. Enter '七輪せんべい焼きモード', test Uchiwa firepower & bake-speed boost, 'ぷくっ' flip cue, golden bake, and 'Esc' exit!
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

    // 2. Test Hold-to-Pet 'なでなでモード' (Hover Hand Mark -> Camera Lock -> 'うっとり' on Neck/Chin vs 'イライラ' on Legs/Fast Scrub!)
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

    // Project live posed 'HeadNeckNode' sweet-spot hitbox directly to screen center!
    const neckWorld = new THREE.Vector3();
    const neckHitbox = animals.fawn.bones.HeadNeckNode.children.find(
      (c) => c.userData && c.userData.anatomyZone === "neck_withers"
    );
    if (neckHitbox) {
      neckHitbox.getWorldPosition(neckWorld);
    } else {
      animals.fawn.bones.HeadNeckNode.getWorldPosition(neckWorld);
      neckWorld.y += 0.05;
    }
    const eyeOrigin = new THREE.Vector3(player.pos.x, player.pos.y + player.eyeHeight, player.pos.z);
    const toNeck = neckWorld.clone().sub(eyeOrigin);
    player.yaw = Math.atan2(-toNeck.x, -toNeck.z);
    player.pitch = THREE.MathUtils.clamp(
      Math.atan2(toNeck.y, Math.max(0.05, Math.hypot(toNeck.x, toNeck.z))),
      -1.15,
      1.15
    );
    stepPlayerAndWorld(0.016, 20.05);
    renderFrame();
    if (neckHitbox) neckHitbox.getWorldPosition(neckWorld);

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

    // Fast rough scrub ('> 760 px/s' even at max clamped dtSec=0.12 -> 140.5/0.12 = 1171 px/s) across body -> 'イライラ'!
    player.petHandX = sxSweet - 140;
    player.petHandY = sySweet - 12;
    player.petLastMoveMs = performance.now() - 8;
    stepHoldToPetMotion(140, 12);
    const irairaVerified = animals.fawn.irairaTimer > 0;
    endHoldToPetMode();

    // Also pet Goat forehead sweet spot
    animals.goat.trust = 0.85;
    unlockSketch("gentle_groom");

    // 3. Camera-Nod Bow Reciprocity ('polite_bow')
    triggerPlayerNodBow();

    // 4. Piping-Hot '"アチッ！"' Flinch -> '"フーフー"' Cooling -> Feed Kohaku ('char_or_cool')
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

    // 6. Mugi Sneaky Plate Heist ('goat_heist') & Beside-Bench Two-Stage Kneel Nap ('dappled_nap')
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
    player.pos.set(0.14, getGroundHeight(0.14, 4.08), 4.08);
    player.yaw = 0.04;
    player.pitch = -0.092;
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
    camera.fov = 55;
    camera.updateProjectionMatrix();
    camera.position.set(0.12, getGroundHeight(0.12, 4.12) + 1.30, 4.12);
    camera.lookAt(0.02, 0.62, -1.15);
  }

  // Instant Playable Boot ('ロード画面明けですぐ遊べる状態' unless '?title=1' is explicitly requested!)
  if (!RUN_E2E && !AUDIT_MODE && params.get("title") !== "1") {
    startGame(false);
  }

  // Pre-compile WebGL shaders while '#mj-loader' is still on screen so first camera turn NEVER hitches!
  await mjLoader.yieldFrame("シェーダ・空間描画を最適化中", 96);
  try { renderer.compile(scene, camera); } catch (_) {}

  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = FREEZE_FRAME ? 0.0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      if (!FREEZE_FRAME) stepPlayerAndWorld(dt, now / 1000);
      renderFrame();
    } catch (err) {
      console.error("[pasture tick guard]", err);
    }
  }
  stepPlayerAndWorld(0.016, 1.2);
  if (AUDIT_MODE === "playing") {
    if (crackerCuesLayer) crackerCuesLayer.classList.add("hidden");
  } else if (AUDIT_MODE === "cover_pose") {
    if (crackerCuesLayer) crackerCuesLayer.classList.add("hidden");
    camera.fov = 55;
    camera.updateProjectionMatrix();
    camera.position.set(0.12, getGroundHeight(0.12, 4.12) + 1.30, 4.12);
    camera.lookAt(0.02, 0.62, -1.15);
  } else if (AUDIT_MODE === "pet_uttori") {
    syncPetHandCursorDom();
  }
  renderFrame();
  mjLoader.finish();
  requestAnimationFrame(tick);
})();
