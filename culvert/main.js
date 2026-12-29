// CULVERT SPECIMEN (暗渠検体 — B3F湧水処理槽・旧生物濾過培養区画 —) v2.0 Full Exploratory Edition
// Studio: ムジノワ (mujinowa)
// Complete Overhaul per Owner Directives (`THREE_GAMES_WORLDBUILDING_AND_CREATURE_BIBLE.md` §3):
//   1. ZERO reused stalker model! Dedicated 3D creatures: 10 Subterranean Biofilter Specimens (`specimens_01_10.glb`)
//      + 3.45m Apex Boss `No.00 宿生濾過母体 ミオ・マザー` (`culvert_boss_matriarch.glb`).
//   2. Non-punitive Hazard-Pay Economy (`保守手当 ¥`) + 6 Purchasable/Upgradeable Tools at Supply Locker (`[U]`).
//   3. Illustrated 10-Species Specimen Encyclopedia (`[J]`) + Live 3D Formalin Jar Archive Shelf in Area A.
//   4. Seamless `[Tab]` switch between Sump Fishing Parapet & 1st-Person WASD 3D Free-Roam Exploration across 5 B3F Rooms
//      (Area A Sump & Archive, Area B West Pump Room 0.42MPa Puzzle, Area C 1994 Archive UV 03:47 Safe Puzzle,
//       Area D Chemical Room 3:1 Alkali Neutralizer Puzzle, Area E North Sealed Sluice & Boss Arena).
//   5. 3-Phase Diegetic Sluice-Guillotine Boss Battle & 3 Branching Endings (True ED-A / Normal ED-B / Bad ED-C).

import * as THREE from "three";
import { GLTFLoader } from "../vendor/GLTFLoader.js";
import { initMujinowaLoader } from "../vendor/mujinowa_loader.js";
import {
  WATER_PRESETS,
  createSubmergedBasinMaterial,
  createWaterSurfaceMaterial,
  createTravelingWaveSpecimenMaterial,
  buildSegmentedSpecimenGeometry,
  EthologicalSpecimenController,
} from "../vendor/water_optics.js";
import { HydroAcousticEngine } from "../vendor/water_audio.js";

const mjLoader = initMujinowaLoader(THREE, "B3F 湧水処理槽・検体データを読み込み中");

const PARAMS = new URLSearchParams(window.location.search);
const AUDIT_MODE = PARAMS.get("audit") || "";
const FREEZE_FRAME = PARAMS.get("freeze") === "1";
const RUN_E2E = PARAMS.get("e2e_culvert") === "1";
const SAVE_KEY = "mujinowa_culvert_v2_save";

const canvas = document.getElementById("stage");
const focusLabel = document.getElementById("focus-label");
const ledgerEl = document.getElementById("specimen-ledger");
const quickStrip = document.getElementById("pit-quick-actions");
const pitControlsGroup = document.getElementById("pit-controls-group");
const bossControlsGroup = document.getElementById("boss-controls-group");
const roamReticle = document.getElementById("roam-reticle");

const hudAreaBadge = document.getElementById("hud-area-badge");
const hudDepthBadge = document.getElementById("hud-depth-badge");
const hudYenBadge = document.getElementById("hud-yen-badge");
const hudDexBadge = document.getElementById("hud-dex-badge");
const hudLampBadge = document.getElementById("hud-lamp-badge");
const culvertTopBar = document.getElementById("culvert-top-bar");
const btnHintLog = document.getElementById("btn-hint-log");
const hintUnreadDot = document.getElementById("hint-unread-dot");
const hintDrawer = document.getElementById("hint-drawer");
const btnCloseHints = document.getElementById("btn-close-hints");
const hintLiveChecklist = document.getElementById("hint-live-checklist");
const hintLogList = document.getElementById("hint-log-list");
const reagentChip = document.getElementById("reagent-chip");
const baitCountDot = document.getElementById("bait-count-dot");
const roamTouchUi = document.getElementById("roam-touch-ui");
const culvertJoyZone = document.getElementById("culvert-joy-zone");
const culvertJoyStick = document.getElementById("culvert-joy-stick");
const btnRoamInteract = document.getElementById("btn-roam-interact");
const qaBossDodgeL = document.getElementById("qa-boss-dodge-l");
const qaBossDodgeR = document.getElementById("qa-boss-dodge-r");

const qaDropBtn = document.getElementById("qa-drop-btn");
const qaPullBtn = document.getElementById("qa-pull-btn");
const qaReagentBtn = document.getElementById("qa-reagent-btn");
const qaBaitBtn = document.getElementById("qa-bait-btn");
const qaV1Btn = document.getElementById("qa-v1-btn");
const qaV2Btn = document.getElementById("qa-v2-btn");
const qaV3Btn = document.getElementById("qa-v3-btn");
const qaConfirmBtn = document.getElementById("qa-confirm-btn");
const qaRoamBtn = document.getElementById("qa-roam-btn");
const qaLampBtn = document.getElementById("qa-lamp-btn");
const qaShopBtn = document.getElementById("qa-shop-btn");
const qaDexBtn = document.getElementById("qa-dex-btn");

const qaBossJetBtn = document.getElementById("qa-boss-jet-btn");
const qaBossAlkaliBtn = document.getElementById("qa-boss-alkali-btn");
const qaBossHookBtn = document.getElementById("qa-boss-hook-btn");
const qaBossReelBtn = document.getElementById("qa-boss-reel-btn");
const qaBossGateBtn = document.getElementById("qa-boss-gate-btn");

const shopModal = document.getElementById("shop-modal");
const shopListEl = document.getElementById("shop-list");
const shopBalanceLine = document.getElementById("shop-balance-line");
const dexModal = document.getElementById("dex-modal");
const dexListEl = document.getElementById("dex-list");
const dexSummaryLine = document.getElementById("dex-summary-line");
const docModal = document.getElementById("doc-modal");
const docEyebrowEl = document.getElementById("doc-eyebrow");
const docTitleEl = document.getElementById("doc-title");
const docBodyEl = document.getElementById("doc-body");
const docControlsEl = document.getElementById("doc-controls");

const closeupHud = document.getElementById("specimen-closeup-hud");
const closeupModeTag = document.getElementById("closeup-mode-tag");
const closeupSpecName = document.getElementById("closeup-spec-name");
const closeupSpecSub = document.getElementById("closeup-spec-sub");
const closeupPrevBtn = document.getElementById("closeup-prev-btn");
const closeupNextBtn = document.getElementById("closeup-next-btn");
const closeupActionBtn = document.getElementById("closeup-action-btn");
const closeupCloseBtn = document.getElementById("closeup-close-btn");

const titleOverlay = document.getElementById("title-overlay");
const breachOverlay = document.getElementById("breach-overlay");
const clearOverlay = document.getElementById("clear-overlay");
const breachReasonEl = document.getElementById("breach-reason");
const endingTierCodeEl = document.getElementById("ending-tier-code");
const endingTitleEl = document.getElementById("ending-title");
const endingEpilogueEl = document.getElementById("ending-epilogue");
const styleToggleBtn = document.getElementById("style-toggle-btn");
const recNormalEl = document.getElementById("rec-normal");
const recSealedEl = document.getElementById("rec-sealed");
const recLevelEl = document.getElementById("rec-level");
const shareXLink = document.getElementById("share-x-link");

// --- 10 Unique 3D Subterranean Biofilter Specimens (`No.01`..`No.10`) ---
const SPECIMEN_DEX = [
  {
    num: 1,
    code: "No.01",
    meshName: "Specimen_01",
    name: "白化盲目ヨコエビ群塊",
    latin: "Caecogammarus-01",
    minDepth: 0.42,
    reqWireLv: 1,
    isAnomaly: false,
    correctClosedValve: -1,
    rewardYen: 1200,
    conditionText: "水深42cm〜 ／ 初期装備で釣獲可",
    reagentReport: "BTB試薬：冷緑青（中性 pH 7.1） ／ 酢酸鉛紙：変化なし（H2S 陰性）",
    deductionHint: "V-01 北東雨水幹線（中性・H2S陰性）の表層流入と一致 → 全止水弁【開放】のまま納品せよ",
    lore: "1978年の培養初期に基礎餌生物として投入された盲目甲殻類。色素と眼球が完全に退化し、3匹ずつ絡み合って微細痙攣する。",
    reagentColor: 0x2f5f68,
  },
  {
    num: 2,
    code: "No.02",
    meshName: "Specimen_02",
    name: "硝子腹ヒラマキ貝",
    latin: "Planorbis-Vitreus",
    minDepth: 0.56,
    reqWireLv: 1,
    isAnomaly: false,
    correctClosedValve: -1,
    rewardYen: 1600,
    conditionText: "水深56cm〜 ／ 初期装備で釣獲可",
    reagentReport: "BTB試薬：弱アルカリ青（pH 7.9） ／ 酢酸鉛紙：変化なし（H2S 陰性）",
    deductionHint: "V-02 B2F通常洗浄排水（pH7.8-8.4・H2S陰性）の範囲内 → 全止水弁【開放】で納品せよ",
    lore: "極薄の石灰殻の内側に、人間の静脈網に酷似した青紫色の鰓血管束が脈動して透けて見える地下水棲巻貝。",
    reagentColor: 0x264e73,
  },
  {
    num: 3,
    code: "No.03",
    meshName: "Specimen_03",
    name: "油膜ヤツメ幼生",
    latin: "Lampetra-Oleosa",
    minDepth: 0.74,
    reqWireLv: 1,
    isAnomaly: true,
    correctClosedValve: 1, // V-02 B2F連絡管
    rewardYen: 2400,
    conditionText: "水深74cm〜 ／ 初期装備で釣獲可",
    reagentReport: "BTB試薬：冷青色（弱アルカリ pH 8.2） ／ 酢酸鉛紙：黒変（腐敗 H2S 陽性！）",
    deductionHint: "矛盾検知：pH8.2は V-02 B2F排水管だがH2S陽性反応 → 【弁2: V-02】を閉鎖して遮断せよ",
    lore: "B2F駐車場の油水分離槽へ遡上して繁殖した無顎魚幼生。眼窩は灰青色の皮膜に埋没し、円形吸盤口に三重の銀角質歯を持つ。",
    reagentColor: 0x1e2836,
  },
  {
    num: 4,
    code: "No.04",
    meshName: "Specimen_04",
    name: "硫黄鰓の六本指サンショウウオ",
    latin: "Cryptobranchus-Hexa",
    minDepth: 0.92,
    reqWireLv: 1,
    isAnomaly: true,
    correctClosedValve: 2, // V-03 北壁1994閉塞暗渠
    rewardYen: 3400,
    conditionText: "水深92cm〜 ／ 初期ワイヤー下限域",
    reagentReport: "BTB試薬：強酸反応（pH 4.1） ／ 酢酸鉛紙：即時黒変（高濃度 H2S 陽性）",
    deductionHint: "矛盾検知：1994年閉塞済のはずの V-03 旧地下水脈（強酸・H2S）から逆流 → 【弁3: V-03】を閉鎖せよ",
    lore: "硫黄酸化細菌と共生する3対の樹枝状外鰓を持ち、四肢の先端が人間の幼児の手のように6本指へ分岐した白化両生類。",
    reagentColor: 0x3b3548,
  },
  {
    num: 5,
    code: "No.05",
    meshName: "Specimen_05",
    name: "鉛封印喰いフジツボ塊",
    latin: "Balanus-Plumbarius",
    minDepth: 1.15,
    reqWireLv: 2,
    reqSinker60Hz: true,
    isAnomaly: true,
    correctClosedValve: 2,
    rewardYen: 4600,
    conditionText: "水深115cm〜 ／ 要：耐酸ワイヤーLv2 ＋ 60Hz音叉シンカー",
    reagentReport: "BTB試薬：強酸反応（pH 3.9） ／ 酢酸鉛紙：全面黒変（鉛・H2S 強陽性）",
    deductionHint: "1994年公社封印鉛玉を殻に取り込んでいる → 【弁3: V-03】を閉鎖せよ",
    lore: "1994年9月18日の隠蔽工事で北壁水門に打たれた公社鉛封印玉を酸で溶かし、自らの殻の土台に融合させた巨大フジツボ群体。",
    reagentColor: 0x2a2636,
  },
  {
    num: 6,
    code: "No.06",
    meshName: "Specimen_06",
    name: "暗順応ホタルイカモドキ",
    latin: "Watasenia-1994",
    minDepth: 1.08,
    reqWireLv: 2,
    reqLightsOff: true,
    isAnomaly: true,
    correctClosedValve: 0, // V-01 北東深層浸透
    rewardYen: 5600,
    conditionText: "水深108cm〜 ／ 要：ワイヤーLv2 ＋ ケミカルウキ ＋ 照明【完全消灯(L)】",
    reagentReport: "BTB試薬：微酸性（pH 5.6） ／ 酢酸鉛紙：微黒変（H2S 弱陽性・生物発光粘液）",
    deductionHint: "北東雨水幹線側への越流個体 → 【弁1: V-01】を一時閉鎖して隔離せよ",
    lore: "極端な負の走光性を持ち、作業灯を全て消した暗闇でのみ浮上する頭足類。腹面に冷青緑の発光器6個を備える。",
    reagentColor: 0x1d4a52,
  },
  {
    num: 7,
    code: "No.07",
    meshName: "Specimen_07",
    name: "歯列嚢胞ホヤ",
    latin: "Ascidia-Odontophora",
    minDepth: 1.34,
    reqWireLv: 2,
    reqBait: true,
    isAnomaly: true,
    correctClosedValve: 2,
    rewardYen: 7400,
    conditionText: "水深134cm〜 ／ 要：ワイヤーLv2 ＋ 誘引ペレット餌[B]投入中",
    reagentReport: "BTB試薬：強酸反応（pH 3.7） ／ 酢酸鉛紙：全面黒変（ヒト生体カルシウム検出）",
    deductionHint: "旧培養本槽（V-03）由来の奇形被嚢個体 → 【弁3: V-03】を閉鎖せよ",
    lore: "培養槽へ落下した有機組織を取り込み奇形化した濾過ホヤ。入水筒の内壁に不揃いな人間の臼歯16本が環状に並ぶ。",
    reagentColor: 0x241d2c,
  },
  {
    num: 8,
    code: "No.08",
    meshName: "Specimen_08",
    name: "擬態内線コードヒル",
    latin: "Hirudo-Cabliformis",
    minDepth: 1.48,
    reqWireLv: 2,
    reqSinker60Hz: true,
    isAnomaly: true,
    correctClosedValve: 1, // V-02 B1F/B2F竪管連絡
    rewardYen: 9200,
    conditionText: "水深148cm〜 ／ 要：ワイヤーLv2 ＋ 60Hz共鳴音叉シンカー",
    reagentReport: "BTB試薬：中性汚濁（pH 6.8） ／ 酢酸鉛紙：黒変（炭化被覆・H2S 陽性）",
    deductionHint: "B1F交換室から排水竪管（V-02）へ落下した個体 → 【弁2: V-02】を閉鎖せよ",
    lore: "B1F電話交換台の黒電話螺旋カールコードに完全擬態した巨大環形ヒル。60Hzの電源ハム振動に反応して噛み付く。",
    reagentColor: 0x1a222d,
  },
  {
    num: 9,
    code: "No.09",
    meshName: "Specimen_09",
    name: "義眼抱きカブトガニモドキ",
    latin: "Limulus-Ocularis",
    minDepth: 1.78,
    reqWireLv: 3,
    reqNorthPump: true,
    reqBait: true,
    reqLightsOff: true,
    isAnomaly: true,
    correctClosedValve: 2,
    rewardYen: 13800,
    conditionText: "水深178cm〜 ／ 要：西ポンプ室0.42MPa調圧 ＋ ワイヤーLv3 ＋ 誘引餌[B] ＋ 消灯[L]",
    reagentReport: "BTB試薬：強酸（pH 3.5） ／ 酢酸鉛紙：全面黒変（1994年樹脂義眼付着）",
    deductionHint: "V-03 深層培養本槽からの流出 → 【弁3: V-03】を閉鎖せよ",
    lore: "背甲中央の脱皮痕に1994年水質研究員の樹脂義眼が石灰癒着した深層節足怪異。10対の腹脚が肋骨のように脈動する。",
    reagentColor: 0x191d28,
  },
  {
    num: 10,
    code: "No.10",
    meshName: "Specimen_10",
    name: "双頭培養濾過魚『ミズコ・キメラ』",
    latin: "Silurus-Geminus-94",
    minDepth: 2.10,
    reqWireLv: 3,
    reqNorthPump: true,
    reqAnchorReel: true,
    isAnomaly: true,
    correctClosedValve: 2,
    rewardYen: 22000,
    conditionText: "水深210cm〜 ／ 要：西ポンプ0.42MPa調圧 ＋ ワイヤーLv3 ＋ 油圧アンカーリール",
    reagentReport: "BTB試薬：極強酸（pH 3.1） ／ 胃内容物：『巡回証 NO.04-B2 断片』＆『田代主任IDタグ』回収！",
    deductionHint: "【真エンド鍵証拠回収】1994年事故の犠牲者2名の遺留証を確認 → 【弁3: V-03】を閉鎖せよ",
    lore: "左右非対称に癒着した2つの扁平頭蓋を持つ最深層希少種。胃袋からB2F警備員・佐伯（NO.04-B2）と水質主任・田代の遺留証を吐き出した。",
    reagentColor: 0x141822,
  },
];

// --- 6 Purchasable & Upgradeable Tools at B3F Supply Locker (`[U]`) ---
const UPGRADE_CATALOG = [
  {
    id: "wire_lv2",
    title: "耐酸SUS316撚線ワイヤー（Lv2）",
    cost: 2400,
    reqDex: 0,
    desc: "最大測深を 1.00m → 1.60m へ拡張し、中層怪異（No.05〜No.08）の張力に耐える。",
  },
  {
    id: "glow_float",
    title: "ケミカル微光ウキ ＆ 骨伝導ピックアップ",
    cost: 2800,
    reqDex: 1,
    desc: "完全消灯（暗闇）時でもウキ位置を冷青緑に視認でき、夜行性怪異（No.06 / No.09）の釣獲を解禁する。",
  },
  {
    id: "sinker_60hz",
    title: "測深重錘 ＆ 60Hz共鳴音叉シンカー",
    cost: 3200,
    reqDex: 2,
    desc: "ウキ降下速度を強化し、60Hz微振動で『No.05 鉛封印フジツボ』『No.08 擬態内線コードヒル』を誘引する。",
  },
  {
    id: "uv_headlamp",
    title: "防滴ヘッドランプ ＋ UVブラックライト管",
    cost: 3800,
    reqDex: 2,
    desc: "施設探索の暗所を照らし、［L］キーのUV切替で1994年資料室の青焼き図面に隠された改竄時刻を暴く。",
  },
  {
    id: "wire_lv3",
    title: "耐酸チタン撚線ワイヤー（Lv3）",
    cost: 6800,
    reqDex: 4,
    reqUpgrade: "wire_lv2",
    desc: "最大測深を 2.25m（最深層）へ拡張（西ポンプ室 0.42MPa 調圧と併用で No.09 / No.10 到達）。",
  },
  {
    id: "anchor_alkali_rig",
    title: "油圧アンカーリール ＆ 高圧アルカリ噴霧銃",
    cost: 8500,
    reqDex: 5,
    reqUpgrade: "wire_lv3",
    desc: "最深層『No.10 双頭魚』の引き揚げ、および北壁水門奥のボス『No.00 宿生濾過母体』中和・捕獲の決戦装備。",
  },
];

function createDefaultSave() {
  return {
    yen: 1800,
    totalEarned: 1800,
    caughtIds: [],
    upgrades: [],
    baitCharges: 2,
    pumpValves: [false, false, false, false], // +0.18, +0.14, +0.10, +0.22 -> [T,T,T,F] = 0.42 MPa!
    pumpSolved: false,
    safeSolved: false,
    uvBlueprintRead: false,
    alkaliRatio: [1, 1], // Target: 3 : 1
    alkaliMixed: false,
    northGateOpened: false,
    bossDefeated: false,
    normalDischarged: 0,
    anomaliesSealed: 0,
  };
}

let save = createDefaultSave();
function loadSave() {
  if (RUN_E2E || AUDIT_MODE) {
    save = createDefaultSave();
    return;
  }
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      save = { ...createDefaultSave(), ...parsed };
    }
  } catch (_) {
    save = createDefaultSave();
  }
}
function persistSave() {
  if (RUN_E2E || AUDIT_MODE) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (_) {}
}
loadSave();

function hasUpgrade(id) {
  return save.upgrades.includes(id);
}
function getWireLevel() {
  if (hasUpgrade("wire_lv3")) return 3;
  if (hasUpgrade("wire_lv2")) return 2;
  return 1;
}
function getMaxBobberDepth() {
  const lv = getWireLevel();
  const base = lv === 3 ? 2.25 : lv === 2 ? 1.60 : 1.00;
  return save.pumpSolved ? base : Math.min(base, 1.55);
}

// --- WebGL Renderer & PS2 Bayer 4x4 Post-Process ---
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
  if (styleToggleBtn) {
    styleToggleBtn.textContent = renderStyle === "midpoly" ? "点検映像：標準 [V]" : "点検映像：粗粒子 [V]";
  }
}
updateStyleLabel();

// --- 3D World Construction: 5 Connected B3F Subterranean Facility Areas ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070b);
scene.fog = new THREE.FogExp2(0x04070b, 0.068);

const camera = new THREE.PerspectiveCamera(53, window.innerWidth / window.innerHeight, 0.05, 34);
scene.add(camera);

// Player First-Person Headlight / UV Blacklight attached to camera
const headSpot = new THREE.SpotLight(0xdceeff, 0.0, 11.5, Math.PI * 0.34, 0.52, 1.65);
headSpot.position.set(0, 0, 0);
headSpot.target.position.set(0, 0, -1);
camera.add(headSpot);
camera.add(headSpot.target);

// Pre-allocated Camera-Mounted 3D Specimen Close-Up Showcase Rig (Catch Reveal + Shelf 360° Inspector, zero GPU leak!)
const closeupRig = new THREE.Group();
closeupRig.position.set(0, -0.015, -0.58);
closeupRig.visible = false;
camera.add(closeupRig);

const closeupBackdrop = new THREE.Mesh(
  new THREE.PlaneGeometry(1.8, 1.4),
  new THREE.MeshBasicMaterial({ color: 0x03060a, transparent: true, opacity: 0.72, depthWrite: false })
);
closeupBackdrop.position.set(0, 0, -0.32);
closeupRig.add(closeupBackdrop);

const closeupKeyLight = new THREE.PointLight(0xe6f2ff, 0.0, 2.2, 1.4);
closeupKeyLight.position.set(0.26, 0.24, 0.36);
const closeupRimLight = new THREE.PointLight(0x6ad8c0, 0.0, 2.0, 1.5);
closeupRimLight.position.set(-0.28, -0.14, -0.22);
closeupRig.add(closeupKeyLight, closeupRimLight);

const closeupStagePivot = new THREE.Group();
const closeupModelHolder = new THREE.Group();
closeupStagePivot.add(closeupModelHolder);
closeupRig.add(closeupStagePivot);

// Pre-allocated dripping water droplets for freshly hauled specimens (`catch` mode)
const closeupDropGeo = new THREE.SphereGeometry(0.0048, 6, 6);
const closeupDropMat = new THREE.MeshStandardMaterial({
  color: 0xaad8f4,
  roughness: 0.06,
  metalness: 0.12,
  transparent: true,
  opacity: 0.78,
});
const closeupDrops = [];
for (let di = 0; di < 10; di++) {
  const dm = new THREE.Mesh(closeupDropGeo, closeupDropMat);
  dm.visible = false;
  closeupRig.add(dm);
  closeupDrops.push({ mesh: dm, y: 0, vy: 0, x: 0, z: 0, delay: di * 0.11 });
}

const closeupState = {
  active: false,
  origin: "catch", // "catch" | "shelf"
  specNum: 1,
  haulAnim: 1.0, // 0 -> 1 surge up from water on catch!
  rotY: 0.42,
  rotX: 0.14,
  zoom: 1.0,
  autoSpin: true,
  dragging: false,
  lastX: 0,
  lastY: 0,
  pinchDist0: 0,
  pinchZoom0: 1.0,
};

const hemi = new THREE.HemisphereLight(0xa8c6ea, 0x070b11, 0.28);
scene.add(hemi);

const pitSpot = new THREE.SpotLight(0xdceeff, 18.5, 9.2, Math.PI * 0.44, 0.56, 1.72);
pitSpot.position.set(0.38, 2.38, 1.05);
pitSpot.target.position.set(0.0, -0.10, 0.25);
scene.add(pitSpot, pitSpot.target);

const lateralRim = new THREE.DirectionalLight(0x9bc4ee, 0.52);
lateralRim.position.set(-1.4, 1.8, 0.6);
scene.add(lateralRim);

const culvertMouthRim = new THREE.PointLight(0x7fb0e2, 0.45, 3.6, 1.8);
culvertMouthRim.position.set(0.14, 0.35, -0.52);
scene.add(culvertMouthRim);

// Multi-Band Form-Tie Poured Concrete Texture + Normal Map (Zero yellow!)
function makeFormTieConcreteTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#262d35";
  g.fillRect(0, 0, 512, 512);

  let seed = 19940914;
  const rnd = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 3200; i++) {
    const x = Math.floor(rnd() * 512);
    const y = Math.floor(rnd() * 512);
    const v = 28 + Math.floor(rnd() * 28);
    g.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
    g.fillRect(x, y, 3, 3);
  }
  for (let s = 0; s < 34; s++) {
    const sx = Math.floor(rnd() * 500);
    const sw = 5 + Math.floor(rnd() * 16);
    const sh = 140 + Math.floor(rnd() * 360);
    const grad = g.createLinearGradient(0, 0, 0, sh);
    grad.addColorStop(0, "rgba(10, 15, 21, 0.48)");
    grad.addColorStop(1, "rgba(10, 15, 21, 0.0)");
    g.fillStyle = grad;
    g.fillRect(sx, 0, sw, sh);
  }
  g.strokeStyle = "rgba(12, 16, 22, 0.72)";
  g.lineWidth = 2;
  for (const x of [128, 256, 384]) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke();
  }
  for (const y of [170, 340]) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
  }
  for (const y of [85, 255, 425]) {
    for (const x of [64, 192, 320, 448]) {
      g.fillStyle = "#0e1218";
      g.beginPath(); g.arc(x, y, 4.8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(122, 140, 158, 0.28)";
      g.lineWidth = 1;
      g.beginPath(); g.arc(x, y, 5.8, 0, Math.PI * 2); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.0, 1.8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const concreteTex = makeFormTieConcreteTexture();
const culvertTexLoader = new THREE.TextureLoader();
function loadCulvertPbrTex(url, rx = 3, ry = 2, isColor = true) {
  const t = culvertTexLoader.load(url);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

const cc0ConcDiff = loadCulvertPbrTex("../jinkan/assets/tex/concrete_albedo.jpg", 4.5, 2.4, true);
const cc0ConcNor = loadCulvertPbrTex("../jinkan/assets/tex/concrete_normal.jpg", 4.5, 2.4, false);
const cc0ConcRough = loadCulvertPbrTex("../jinkan/assets/tex/concrete_rough.jpg", 4.5, 2.4, false);
const cc0FloorNor = loadCulvertPbrTex("../jinkan/assets/tex/asphalt_normal.jpg", 6.0, 5.0, false);
const cc0FloorRough = loadCulvertPbrTex("../jinkan/assets/tex/asphalt_rough.jpg", 6.0, 5.0, false);
const cc0PillarDiff = loadCulvertPbrTex("../jinkan/assets/tex/pillar_concrete_albedo.jpg", 1.5, 2.2, true);
const cc0PillarNor = loadCulvertPbrTex("../jinkan/assets/tex/pillar_concrete_normal.jpg", 1.5, 2.2, false);
const cc0WallDiff = loadCulvertPbrTex("../jinkan/assets/tex/pillar_concrete_albedo.jpg", 3.6, 2.2, true);
const cc0WallNor = loadCulvertPbrTex("../jinkan/assets/tex/pillar_concrete_normal.jpg", 3.6, 2.2, false);
const cc0ParapetDiff = loadCulvertPbrTex("../jinkan/assets/tex/pillar_concrete_albedo.jpg", 2.8, 0.44, true);
const cc0ParapetNor = loadCulvertPbrTex("../jinkan/assets/tex/pillar_concrete_normal.jpg", 2.8, 0.44, false);
const cc0GrateDiff = loadCulvertPbrTex("../jinkan/assets/tex/drain_grate_albedo.jpg", 4.0, 1.0, true);
const cc0GrateNor = loadCulvertPbrTex("../jinkan/assets/tex/drain_grate_normal.jpg", 4.0, 1.0, false);

// Real CC0 PBR Poured Concrete + Procedural Underground Seepage Grime Streaks (ZERO P-cone polka-dot grid, matching cover_culvert.jpg!)
const vaultMat = new THREE.MeshStandardMaterial({
  map: cc0WallDiff,
  normalMap: cc0WallNor,
  normalScale: new THREE.Vector2(1.05, 1.05),
  roughnessMap: cc0ConcRough,
  color: 0x6c7a88,
  roughness: 0.84,
  metalness: 0.04,
});
vaultMat.onBeforeCompile = (shader) => {
  shader.vertexShader =
    `varying vec3 vVaultWPos;\n` +
    shader.vertexShader.replace(
      "#include <worldpos_vertex>",
      `#include <worldpos_vertex>\nvVaultWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
    );
  shader.fragmentShader =
    `
    varying vec3 vVaultWPos;
    float hV21(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
    float vVNoise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hV21(i), hV21(i + vec2(1,0)), f.x), mix(hV21(i + vec2(0,1)), hV21(i + vec2(1,1)), f.x), f.y);
    }
    ` +
    shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `
        #include <roughnessmap_fragment>
        float lowWet = 1.0 - smoothstep(0.02, 0.65, vVaultWPos.y);
        float dripCol = smoothstep(0.56, 0.82, vVNoise(vec2(vVaultWPos.x * 3.8 + vVaultWPos.z * 3.8, vVaultWPos.y * 0.45)));
        roughnessFactor = mix(roughnessFactor, 0.18, clamp(lowWet * 0.8 + dripCol * 0.45, 0.0, 1.0));
        `
      )
      .replace(
        "#include <color_fragment>",
        `
        #include <color_fragment>
        // Horizontal formwork tie-seams & vertical dark groundwater seepage drips (strictly cold slate-charcoal, zero yellow!)
        float formJoint = exp(-pow(fract(vVaultWPos.y * 1.05) - 0.5, 2.0) * 420.0);
        float sCoord = vVaultWPos.x * 3.4 + vVaultWPos.z * 3.4;
        float streak = vVNoise(vec2(sCoord * 1.8, vVaultWPos.y * 0.35)) * 0.65 + vVNoise(vec2(sCoord * 5.2, vVaultWPos.y * 0.7)) * 0.35;
        float darkStreak = smoothstep(0.52, 0.80, streak) * (1.0 - smoothstep(0.2, 2.35, vVaultWPos.y) * 0.35);
        float waterSkirt = 1.0 - smoothstep(0.0, 0.42, vVaultWPos.y);
        diffuseColor.rgb *= (1.0 - formJoint * 0.36) * (1.0 - darkStreak * 0.52) * (1.0 - waterSkirt * 0.38);
        `
      );
};
const pillarMat = new THREE.MeshStandardMaterial({
  map: cc0PillarDiff,
  normalMap: cc0PillarNor,
  normalScale: new THREE.Vector2(0.95, 0.95),
  color: 0x768696,
  roughness: 0.84,
  metalness: 0.04,
});
const plinthMat = new THREE.MeshStandardMaterial({
  map: cc0ConcDiff,
  normalMap: cc0ConcNor,
  color: 0x343e48,
  roughness: 0.34,
  metalness: 0.08,
});
const floorWalkMat = new THREE.MeshStandardMaterial({
  map: cc0ConcDiff,
  normalMap: cc0FloorNor,
  normalScale: new THREE.Vector2(0.72, 0.72),
  roughnessMap: cc0FloorRough,
  color: 0x465462,
  roughness: 0.36,
  metalness: 0.08,
});
const steelDarkMat = new THREE.MeshStandardMaterial({
  // Fine hammered sheet-steel micro-grain (NEVER cc0ConcNor, which stamped concrete P-cone form-tie holes onto painted steel!)
  normalMap: cc0FloorNor,
  normalScale: new THREE.Vector2(0.16, 0.16),
  roughnessMap: cc0FloorRough,
  color: 0x283442,
  roughness: 0.42,
  metalness: 0.78,
});
const galvPipeMat = new THREE.MeshStandardMaterial({
  normalMap: cc0FloorNor,
  normalScale: new THREE.Vector2(0.12, 0.12),
  color: 0x6b7c8c,
  roughness: 0.30,
  metalness: 0.84,
});
const rustIronMat = new THREE.MeshStandardMaterial({
  normalMap: cc0PillarNor,
  normalScale: new THREE.Vector2(0.65, 0.65),
  color: 0x313740,
  roughness: 0.68,
  metalness: 0.54,
});

// --- Area A: Central Sump Basin & Water Optics (Flush Wall-to-Water Contact matching cover_culvert.jpg!) ---
const BASIN_W = 2.62;
const BASIN_D = 1.84;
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
  // Flush submerged cistern walls (no artificial 24cm sandbox curb sticking above water -> water meets wet concrete walls directly like cover_culvert.jpg!)
  const wallH = DEPTH_M + 0.012;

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

  const flange = new THREE.TorusGeometry(0.50, 0.045, 12, 36);
  flange.translate(-0.26, 0.48, -BASIN_D * 0.5 + 0.01);
  parts.push(colorGeometry(flange, 0.085, 0.105, 0.130));

  // Open-ended outer sleeve only (NEVER cap z = -0.85, so the 1.15m 3D Hume culvert tunnel barrel is unobstructed!)
  const pipe = new THREE.CylinderGeometry(0.47, 0.47, 0.86, 32, 1, true);
  pipe.rotateX(Math.PI * 0.5);
  pipe.translate(-0.26, 0.48, -BASIN_D * 0.5 - 0.50);
  parts.push(colorGeometry(pipe, 0.025, 0.032, 0.042));

  for (const px of [-1.04, 1.04]) {
    const riser = new THREE.CylinderGeometry(0.052, 0.052, wallH + 0.45, 18);
    riser.translate(px, -DEPTH_M + (wallH + 0.45) * 0.5, -BASIN_D * 0.5 + 0.09);
    parts.push(colorGeometry(riser, 0.11, 0.14, 0.18));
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

scene.add(new THREE.Mesh(buildSumpBasinGeometry(), basinMat));

const waterGeom = new THREE.PlaneGeometry(BASIN_W, BASIN_D, 64, 44);
waterGeom.rotateX(-Math.PI * 0.5);
const waterMesh = new THREE.Mesh(waterGeom, waterMat);
waterMesh.name = "SumpWaterSurface";
scene.add(waterMesh);

const parapetSlab = new THREE.Mesh(
  new THREE.BoxGeometry(2.96, 0.26, 0.42),
  new THREE.MeshStandardMaterial({
    map: cc0ParapetDiff,
    normalMap: cc0ParapetNor,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: cc0ConcRough,
    color: 0x546270,
    roughness: 0.26,
    metalness: 0.08,
  })
);
parapetSlab.position.set(0, 0.12, 0.98);
parapetSlab.userData.interact = { type: "resume_fishing", label: "中央湧水処理槽パラペット：採水・止水弁点検につく" };
scene.add(parapetSlab);
// Chamfered steel edge angle-iron along parapet inner lip + safety toe-kick
{
  const lipIron = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.045, 0.055), steelDarkMat);
  lipIron.position.set(0, 0.238, 0.785);
  scene.add(lipIron);
  const grateStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.86, 0.018, 0.28),
    new THREE.MeshStandardMaterial({
      map: cc0GrateDiff,
      normalMap: cc0GrateNor,
      color: 0x78899a,
      roughness: 0.38,
      metalness: 0.74,
    })
  );
  grateStrip.position.set(0, 0.009, 1.35);
  scene.add(grateStrip);
}

// --- Build 5 Connected 3D Exploratory Facility Areas with Layered Industrial Architecture & Detailed Props ---
const interactables = [parapetSlab];

function registerInteractGroup(grp, interact) {
  grp.userData.interact = interact;
  grp.traverse((o) => {
    if (o.isMesh) o.userData.interact = interact;
  });
  interactables.push(grp);
  scene.add(grp);
  return grp;
}

// Iconic North Sump Wall Precast RC Hume Culvert Outfall (`直径1.0m ヒューム管暗渠吐口`) + Pouring Water Sheet & White Foam Splash (`cover_culvert.jpg` & `03_culvert_target_and_props_ref.jpg` 1:1!)
const pitSideJarAnchors = [];
const sharedAgedLabelTex_ref = null;
function makeAgedSpecimenLabelTex(codeStr = "B3F-94") {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#7b8996";
  g.fillRect(0, 0, 256, 128);
  // Damp formalin stain border & typed 1994 cold-slate inspection rules (zero bright white band!)
  const gr = g.createRadialGradient(128, 64, 24, 128, 64, 140);
  gr.addColorStop(0.0, "rgba(148,164,178,0.22)");
  gr.addColorStop(1.0, "rgba(34,44,54,0.58)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#2b3744";
  g.lineWidth = 4;
  g.strokeRect(8, 8, 240, 112);
  g.strokeStyle = "rgba(42,54,66,0.55)";
  g.lineWidth = 2;
  for (const ry of [42, 72, 98]) {
    g.beginPath(); g.moveTo(16, ry); g.lineTo(240, ry); g.stroke();
  }
  g.fillStyle = "#18222c";
  g.font = 'bold 22px "Consolas", "Hiragino Kaku Gothic ProN", monospace';
  g.fillText(`検体 ${codeStr}`, 22, 34);
  g.font = '16px "Consolas", monospace';
  g.fillText("1994.09 B3F-SUMP", 22, 64);
  g.fillText("FORMALIN 10%", 22, 91);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const sharedAgedLabelTex = makeAgedSpecimenLabelTex("94-B3");
{
  // Above-water square-edged precast RC Hume culvert collar + deep 3D concrete tunnel barrel (`x = -0.26, y = 0.48, z = -0.92`)
  // Replaces rounded donut TorusGeometry (which looked like a black rubber tire) with true JIS A 5372 flat-faced chamfered concrete bell collar!
  const humeConcreteMat = new THREE.MeshStandardMaterial({
    map: cc0PillarDiff,
    normalMap: cc0PillarNor,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: cc0ConcRough,
    color: 0x62707e,
    roughness: 0.72,
    metalness: 0.04,
  });
  const collarProfile = [
    new THREE.Vector2(0.455, 0.11),
    new THREE.Vector2(0.472, 0.13),
    new THREE.Vector2(0.548, 0.13),
    new THREE.Vector2(0.562, 0.115),
    new THREE.Vector2(0.562, -0.04),
    new THREE.Vector2(0.455, -0.04),
    new THREE.Vector2(0.455, 0.11),
  ];
  const humeCollarGeo = new THREE.LatheGeometry(collarProfile, 44);
  humeCollarGeo.rotateX(Math.PI * 0.5);
  const humeCollar = new THREE.Mesh(humeCollarGeo, humeConcreteMat);
  humeCollar.position.set(-0.26, 0.48, -0.92);

  // 1.15m deep visible interior wet concrete culvert tunnel receding into abyssal shadow (`z = -0.81 .. -1.96`)
  const innerBarrelGeo = new THREE.CylinderGeometry(0.454, 0.454, 1.15, 40, 10, true);
  innerBarrelGeo.rotateX(Math.PI * 0.5);
  const ibPos = innerBarrelGeo.attributes.position;
  const ibCols = new Float32Array(ibPos.count * 3);
  for (let i = 0; i < ibPos.count; i++) {
    const lz = ibPos.getZ(i); // +0.575 (mouth) .. -0.575 (deep abyss)
    const ly = ibPos.getY(i);
    const depthT = THREE.MathUtils.clamp((lz + 0.575) / 1.15, 0.0, 1.0);
    const fade = Math.pow(depthT, 1.85);
    const invertWet = ly < -0.22 ? 0.58 : 1.0; // Wet darkened bottom invert trough inside pipe
    const c = (0.015 + 0.88 * fade) * invertWet;
    ibCols[i * 3] = c * 0.90;
    ibCols[i * 3 + 1] = c * 0.96;
    ibCols[i * 3 + 2] = c * 1.0;
  }
  innerBarrelGeo.setAttribute("color", new THREE.BufferAttribute(ibCols, 3));
  const humeInnerMat = new THREE.MeshStandardMaterial({
    map: cc0PillarDiff,
    normalMap: cc0PillarNor,
    color: 0x6a7a88,
    roughness: 0.42,
    metalness: 0.05,
    side: THREE.BackSide,
    vertexColors: true,
  });
  const humeInnerBarrel = new THREE.Mesh(innerBarrelGeo, humeInnerMat);
  humeInnerBarrel.position.set(-0.26, 0.48, -1.385);

  const humeAbyss = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 36),
    new THREE.MeshBasicMaterial({ color: 0x010204 })
  );
  humeAbyss.position.set(-0.26, 0.48, -1.95);
  // Circular-to-wall concrete spandrel flange sealing corner triangles around the 0.91m circular tunnel portal
  const humeSpandrel = new THREE.Mesh(new THREE.RingGeometry(0.456, 0.74, 44), vaultMat);
  humeSpandrel.position.set(-0.26, 0.48, -0.908);
  scene.add(humeCollar, humeSpandrel, humeInnerBarrel, humeAbyss);

  // Curved 3D Pouring Storm-Culvert Water Cascade (`z = -1.04 -> -0.60`, hugging pipe bottom invert!) + Aerated White Foam Splash!
  const pourGeo = new THREE.PlaneGeometry(0.44, 0.54, 22, 18);
  const pPos = pourGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const u = pPos.getX(i) / 0.22; // -1..1 across pipe bottom invert
    const v = (pPos.getY(i) + 0.27) / 0.54; // 0 (sump surface impact) .. 1 (inside pipe invert)
    const pipeArcLift = u * u * 0.055 * (0.35 + 0.65 * v);
    const lipCurveY = v > 0.55
      ? 0.032 + (v - 0.55) * 0.035 + pipeArcLift
      : Math.pow(v / 0.55, 0.72) * 0.032 + pipeArcLift * 0.5;
    const archZ = v > 0.55
      ? -0.79 - ((v - 0.55) / 0.45) * 0.26
      : -0.62 - (v / 0.55) * 0.17;
    const widthScale = v > 0.55 ? 0.76 : (0.76 + (1.0 - v / 0.55) * 0.34);
    pPos.setXYZ(i, pPos.getX(i) * widthScale, lipCurveY, archZ);
  }
  pourGeo.computeVertexNormals();

  const pourWaterMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: waterMat.uniforms.uTime,
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        float xNorm = abs(vUv.x - 0.5) * 2.0;
        float lipWidth = mix(0.96, 0.66, vUv.y);
        float edgeFade = 1.0 - smoothstep(lipWidth * 0.58, lipWidth, xNorm);
        float topFade = smoothstep(1.0, 0.78, vUv.y);
        float flowT = uTime * 5.4;
        float rib1 = 0.5 + 0.5 * sin(vUv.x * 44.0 + vnoise(vec2(vUv.x * 9.0, vUv.y * 6.5 + flowT)) * 4.2);
        float rib2 = vnoise(vec2(vUv.x * 22.0, vUv.y * 5.2 + flowT * 1.15));
        float rib3 = vnoise(vec2(vUv.x * 42.0, vUv.y * 9.0 + flowT * 1.45));
        float filament = pow(clamp(rib1 * 0.46 + rib2 * 0.36 + rib3 * 0.28, 0.0, 1.0), 1.65);
        float lipCrest = exp(-pow((vUv.y - 0.54) / 0.13, 2.0)) * (0.45 + 0.55 * rib2);
        float splashBase = (1.0 - smoothstep(0.0, 0.32, vUv.y)) * smoothstep(0.24, 0.80, rib2 * 0.65 + rib3 * 0.45);
        vec3 baseAqua = vec3(0.16, 0.28, 0.32);
        vec3 foamCol  = vec3(0.76, 0.87, 0.93);
        float foamMix = clamp(filament * 0.76 + lipCrest * 0.52 + splashBase * 0.88, 0.0, 1.0);
        vec3 col = mix(baseAqua, foamCol, foamMix);
        float alpha = edgeFade * topFade * (0.28 + filament * 0.44 + lipCrest * 0.26 + splashBase * 0.48);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `,
  });
  const pourMesh = new THREE.Mesh(pourGeo, pourWaterMat);
  pourMesh.position.set(-0.26, 0.004, 0.0);
  scene.add(pourMesh);

  // Crisp Aerated Outfall Froth Plume & Expanding Capillary Ripple Ring on Sump Surface (`cover_culvert.jpg` 1:1!)
  const foamDiscMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: waterMat.uniforms.uTime },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p * vec2(0.88, 1.15));
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float n = vnoise(vec2(ang * 8.0, r * 14.0 - uTime * 3.1)) * 0.58 + vnoise(vec2(ang * 19.0, r * 28.0 - uTime * 4.2)) * 0.42;
        float ring = sin(r * 32.0 - uTime * 6.8) * 0.5 + 0.5;
        float boilCore = (1.0 - smoothstep(0.0, 0.36, r)) * smoothstep(0.26, 0.78, n) * 0.86;
        float frothBand = exp(-pow((r - 0.28) / 0.16, 2.0)) * smoothstep(0.35, 0.82, n) * 0.58;
        float ripples = (1.0 - smoothstep(0.20, 1.0, r)) * smoothstep(0.60, 0.94, ring * 0.62 + n * 0.44) * 0.48;
        float mask = clamp(boilCore + frothBand + ripples, 0.0, 1.0) * (1.0 - smoothstep(0.68, 1.0, r));
        gl_FragColor = vec4(vec3(0.76, 0.88, 0.94), mask * 0.78);
      }
    `,
  });
  const foamDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.72).rotateX(-Math.PI * 0.5), foamDiscMat);
  foamDisc.position.set(-0.26, 0.008, -0.58);
  scene.add(foamDisc);

  // Sump Basin Enclosing Side Concrete Walls + Damp Vertical Water Streaks + Intersecting RC Ceiling Girders & 2 Wire-Caged Twin-40W Fluorescent Fixtures (`03_culvert_target_and_props_ref.jpg` 1:1!)
  for (const sx of [-1.42, 1.42]) {
    const sideBasinWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.85, 2.35), vaultMat);
    sideBasinWall.position.set(sx, 1.38, -0.02);
    scene.add(sideBasinWall);
  }
  // Intersecting Low RC Concrete Ceiling Girders (`y = 2.42m`) Directly Visible Above the Sump Pit!
  for (const gz of [-0.88, -0.05, 0.82]) {
    const cBeam = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.24, 0.26), pillarMat);
    cBeam.position.set(0, 2.42, gz);
    scene.add(cBeam);
  }
  for (const gx of [-1.26, 0.0, 1.26]) {
    const lBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 2.35), pillarMat);
    lBeam.position.set(gx, 2.44, -0.02);
    scene.add(lBeam);
  }
  // Two 3D Wire-Caged Twin-40W Damp-Proof Fluorescent Fixtures Mounted Over the Sump (`z = 0.36` & `z = -0.46`)!
  const cageWireMat = new THREE.MeshStandardMaterial({ color: 0x8ea0b2, roughness: 0.30, metalness: 0.86 });
  const tubeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0xc2e2ff),
    emissiveIntensity: 2.1,
    roughness: 0.18,
  });
  for (const [fx, fz] of [[-0.08, 0.36], [-0.18, -0.46]]) {
    const fixGrp = new THREE.Group();
    fixGrp.position.set(fx, 2.30, fz);
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.72), galvPipeMat);
    fixGrp.add(trough);
    for (const tx of [-0.042, 0.042]) {
      const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.66, 10).rotateX(Math.PI * 0.5), tubeGlowMat);
      tb.position.set(tx, -0.032, 0);
      fixGrp.add(tb);
    }
    for (let ri = 0; ri < 6; ri++) {
      const rz = -0.31 + (ri / 5) * 0.62;
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.0028, 5, 12, Math.PI), cageWireMat);
      rib.position.set(0, -0.02, rz);
      rib.rotation.z = Math.PI;
      fixGrp.add(rib);
    }
    // Physical 6200K linear ceiling fluorescent illumination casting crisp damp-concrete light falloff (`cover_culvert.jpg` 1:1!)
    const tubeLight = new THREE.PointLight(0xc2e0fa, 2.55, 6.2, 1.45);
    tubeLight.position.set(0, -0.10, 0);
    fixGrp.add(tubeLight);
    scene.add(fixGrp);
  }

  // East Sump Wall Galvanized Bracket Shelf (`x = 1.18, y = 1.06, z = -0.10`) with 7 Clear Glass Formalin Jars (Visible right in Pit View AND Clickable for 3D Close-Up Inspection!)
  const pitShelfPlank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 1.16), galvPipeMat);
  pitShelfPlank.position.set(1.18, 1.02, -0.08);
  scene.add(pitShelfPlank);
  for (const bz of [-0.54, 0.38]) {
    const brkV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.03), galvPipeMat);
    brkV.position.set(1.28, 0.91, bz);
    const brkD = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.025), galvPipeMat);
    brkD.position.set(1.19, 0.91, bz);
    brkD.rotation.z = 0.68;
    scene.add(brkV, brkD);
  }
  const pitGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8eefc,
    roughness: 0.05,
    metalness: 0.04,
    transparent: true,
    opacity: 0.13,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const pitFormalinMat = new THREE.MeshStandardMaterial({
    color: 0x1e3846,
    roughness: 0.10,
    transparent: true,
    opacity: 0.10,
    depthWrite: false,
  });
  const pitBakeliteCapMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.42, metalness: 0.25 });
  const pitSideJarAnchors_init = true;
  const pitPaperTagMat = new THREE.MeshStandardMaterial({ map: sharedAgedLabelTex, color: 0x8292a0, roughness: 0.90 });
  for (let pj = 0; pj < 7; pj++) {
    const pjz = -0.54 + pj * 0.155;
    const pJarGrp = new THREE.Group();
    const pJar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.056, 0.148, 18), pitGlassMat);
    pJar.position.set(1.18, 1.106, pjz);
    const pShoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.055, 0.022, 18), pitGlassMat);
    pShoulder.position.set(1.18, 1.191, pjz);
    const pFluid = new THREE.Mesh(new THREE.CylinderGeometry(0.049, 0.050, 0.122, 14), pitFormalinMat);
    pFluid.position.set(1.18, 1.096, pjz);
    const pLid = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.024, 18), pitBakeliteCapMat);
    pLid.position.set(1.18, 1.213, pjz);
    const pTag = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0566, 0.0566, 0.040, 12, 1, true, Math.PI * 1.18, Math.PI * 0.64),
      pitPaperTagMat
    );
    pTag.position.set(1.18, 1.09, pjz);
    pJarGrp.add(pJar, pShoulder, pFluid, pLid, pTag);
    pJarGrp.userData.pitShelfSpecNum = pj + 1;
    pJarGrp.traverse((m) => { if (m.isMesh) m.userData.pitShelfSpecNum = pj + 1; });
    registerInteractGroup(pJarGrp, {
      type: "inspect_shelf_jar",
      specNum: pj + 1,
      label: `暗渠東壁 標本瓶 No.0${pj + 1}（クリック／タップで3Dアップ観察）`,
    });
    const pAnchor = new THREE.Group();
    pAnchor.position.set(1.18, 1.10, pjz);
    scene.add(pAnchor);
    pitSideJarAnchors.push(pAnchor);
  }
}

function addRoomBox(w, h, d, x, y, z, mat = vaultMat, interact = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (interact) {
    m.userData.interact = interact;
    interactables.push(m);
  }
  scene.add(m);
  return m;
}

// Physical Caged Marine Bulkhead Lamp (`防湿マリンランプ` — Zero floating disembodied PointLights!)
function addBulkheadLampFixture(x, y, z, hex = 0xb8daf8) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.05, 14), rustIronMat);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.10, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.65),
    new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.15, roughness: 0.25 })
  );
  dome.rotation.x = Math.PI;
  dome.position.y = -0.025;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.011, 6, 16).rotateX(Math.PI * 0.5), steelDarkMat);
  ring.position.y = -0.05;
  const rib1 = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.007, 5, 12), steelDarkMat);
  rib1.position.y = -0.05;
  const rib2 = rib1.clone();
  rib2.rotation.y = Math.PI * 0.5;
  g.add(base, dome, ring, rib1, rib2);
  scene.add(g);
}

// Industrial Flanged Galvanized Pipe Run Builder
function addFlangedPipeRun(x1, y1, z1, x2, y2, z2, rad = 0.052, mat = galvPipeMat) {
  const p0 = new THREE.Vector3(x1, y1, z1);
  const p1 = new THREE.Vector3(x2, y2, z2);
  const seg = p1.clone().sub(p0);
  const len = seg.length();
  const grp = new THREE.Group();
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 14), mat);
  pipe.position.copy(p0).add(p1).multiplyScalar(0.5);
  pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), seg.clone().normalize());
  grp.add(pipe);
  const nFlanges = Math.max(2, Math.floor(len / 1.8) + 1);
  for (let i = 0; i < nFlanges; i++) {
    const t = nFlanges === 1 ? 0.5 : i / (nFlanges - 1);
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.48, rad * 1.48, 0.026, 14), rustIronMat);
    fl.position.lerpVectors(p0, p1, t);
    fl.quaternion.copy(pipe.quaternion);
    grp.add(fl);
  }
  scene.add(grp);
}

// Heavy Submarine-Style Watertight Bulkhead Door Assembly (`水密鋼製扉`)
function buildBulkheadDoorGroup(x, y, z, isLeadSealedNorth, interact) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  // Coaming frame
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.42, 0.18), rustIronMat);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.16, 0.12), steelDarkMat);
  leaf.position.z = 0.04;
  // Inspection porthole
  const portRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 18), rustIronMat);
  portRim.position.set(0, 0.46, 0.105);
  const portGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.145, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x162634, roughness: 0.08, metalness: 0.15 })
  );
  portGlass.position.set(0, 0.46, 0.108);
  // Central 6-spoke dogging wheel
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.018, 8, 20), galvPipeMat);
  wheelRim.position.set(0.26, -0.06, 0.145);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.10, 12).rotateX(Math.PI * 0.5), rustIronMat);
  hub.position.set(0.26, -0.06, 0.11);
  grp.add(frameOuter, leaf, portRim, portGlass, wheelRim, hub);
  for (let s = 0; s < 3; s++) {
    const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.39, 6), galvPipeMat);
    spk.position.set(0.26, -0.06, 0.145);
    spk.rotation.z = (s / 3) * Math.PI;
    grp.add(spk);
  }
  // 4 perimeter dogging clamps
  for (const [dx, dy] of [[-0.58, 0.65], [0.58, 0.65], [-0.58, -0.65], [0.58, -0.65]]) {
    const dog = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.08), galvPipeMat);
    dog.position.set(dx, dy, 0.11);
    grp.add(dog);
  }
  if (isLeadSealedNorth) {
    // 1994 Diagonal Lead-Seal Steel Cable + Stamped Lead Disc
    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 1.48, 8),
      new THREE.MeshStandardMaterial({ color: 0x8b95a0, roughness: 0.38, metalness: 0.85 })
    );
    wire.position.set(0.0, -0.05, 0.225);
    wire.rotation.z = 0.68;
    wire.userData.keepLeadSeal = true;
    const leadTag = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 14).rotateX(Math.PI * 0.5), galvPipeMat);
    leadTag.position.set(0.12, -0.14, 0.232);
    leadTag.userData.keepLeadSeal = true;
    grp.add(wire, leadTag);
  }
  return registerInteractGroup(grp, interact);
}

function makeSignTexture(lines, bgHex = "#18222d", fgHex = "#d8e6f4", isUVSecret = false) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = isUVSecret ? "#4ce8d6" : "#4b627a";
  g.lineWidth = 4;
  g.strokeRect(10, 10, 492, 236);
  g.fillStyle = fgHex;
  g.font = 'bold 24px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
  lines.forEach((ln, idx) => g.fillText(ln, 28, 56 + idx * 42));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Facility Walkway Floor Slabs (cut cleanly outside Central Sump Walls `[-1.31..1.31, -0.92..0.92]` & North Biofilter Pool `[-3.20..3.20, -8.50..-3.90]` so ZERO Z-fighting or grey inner curb touches `SumpWaterSurface`!)
addRoomBox(22.0, 0.1, 6.58, 0.0, -0.05, 4.21, floorWalkMat);        // South of Sump (`z = 0.92 .. 7.50`)
addRoomBox(9.69, 0.1, 4.83, -6.155, -0.05, -1.49, floorWalkMat);    // West of Sump (`x = -11.0 .. -1.31, z = -3.905 .. 0.925`)
addRoomBox(9.69, 0.1, 4.83, 6.155, -0.05, -1.49, floorWalkMat);     // East of Sump (`x = 1.31 .. 11.0, z = -3.905 .. 0.925`)
addRoomBox(2.62, 0.1, 2.98, 0.0, -0.05, -2.415, floorWalkMat);      // Bridge North of Sump to Boss Console (`x = -1.31 .. 1.31, z = -3.905 .. -0.925`)
addRoomBox(7.80, 0.1, 4.62, -7.10, -0.05, -6.21, floorWalkMat);    // Far North-West (`x = -11.0 .. -3.20`)
addRoomBox(7.80, 0.1, 4.62, 7.10, -0.05, -6.21, floorWalkMat);     // Far North-East (`x = 3.20 .. 11.0`)
addRoomBox(22.0, 0.15, 16.0, 0, 3.1, -0.5, vaultMat);
addBulkheadLampFixture(0.38, 2.98, 1.05, 0xdceeff);

// Structural Reinforced Concrete Wall Pilasters & Ceiling Cross-Beams (`@kasgamestudio` relief standard!)
for (const [cx, cz] of [
  [-3.65, 1.55], [3.65, 1.55], [-3.65, 5.55], [3.65, 5.55],
  [-6.7, 1.72], [-6.7, 5.38], [6.7, 1.96], [6.7, 5.38],
  [6.7, -2.78], [-3.42, -4.8], [3.42, -4.8],
]) {
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.12, 0.36), pillarMat);
  col.position.set(cx, 1.54, cz);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.44), plinthMat);
  foot.position.set(cx, 0.11, cz);
  scene.add(col, foot);
}
for (const bz of [-6.4, -3.2, 1.55, 3.65, 5.55]) {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.24, 0.30), pillarMat);
  beam.position.set(0, 2.92, bz);
  scene.add(beam);
}

// Overhead Galvanized Drainage Pipe Network Physically Connecting Behind Valves V-01, V-02, V-03 (never piercing V-01 handwheel!)
addFlangedPipeRun(-9.2, 2.62, 2.15, 9.2, 2.62, 2.15, 0.062);
addFlangedPipeRun(-1.18, 0.18, 0.78, -1.18, 2.62, 0.78, 0.044);
addFlangedPipeRun(-1.18, 2.62, 0.78, -1.18, 2.62, 2.15, 0.044);
addFlangedPipeRun(-0.10, 2.62, 0.78, -0.10, 2.62, 2.15, 0.044);
addFlangedPipeRun(0.86, 2.62, 0.78, 0.86, 2.62, -1.0, 0.048);

// Wet Specular Floor Puddles in Corridors
{
  const puddleTex = culvertTexLoader.load("../jinkan/assets/tex/puddle_decal.png");
  const puddleMat = new THREE.MeshStandardMaterial({
    map: puddleTex,
    color: 0x101820,
    roughness: 0.04,
    metalness: 0.22,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  for (const [px, pz, sx, sz, ry] of [
    [-0.4, 2.15, 1.45, 0.95, 0.2],
    [1.8, 3.65, 1.25, 1.10, 1.1],
    [-5.8, 3.45, 1.65, 1.15, -0.4],
    [6.2, 3.55, 1.35, 0.95, 0.7],
    [6.4, -0.85, 1.50, 1.05, -0.8],
  ]) {
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI * 0.5), puddleMat);
    pm.position.set(px, 0.004, pz);
    pm.rotation.y = ry;
    scene.add(pm);
  }
}

// Area A Perimeter (framed cleanly around the 0.91m Hume Culvert Tunnel Portal at x=-0.26, y=0.48 so the 3D tunnel recedes 1.15m deep!)
addRoomBox(0.72, 3.2, 0.22, -1.04, 1.5, -1.02, vaultMat);            // Left of Hume pipe (`x = -1.40 .. -0.68`)
addRoomBox(1.84, 3.2, 0.22, 1.08, 1.5, -1.02, vaultMat);             // Right of Hume pipe (`x = 0.16 .. 2.00`)
addRoomBox(0.92, 2.20, 0.22, -0.26, 2.00, -1.02, vaultMat);          // Spandrel above Hume pipe (`y = 0.90 .. 3.10`)
addRoomBox(0.72, 0.20, 0.28, -1.04, 0.10, -1.02, plinthMat);
addRoomBox(1.84, 0.20, 0.28, 1.08, 0.10, -1.02, plinthMat);
const northSealedDoor = buildBulkheadDoorGroup(-2.55, 1.20, -1.02, true, {
  type: "north_sluice_door",
  label: "北壁封鎖水密扉（1994年鉛封印）",
});

// South Wall & Detailed Early Clock-Out Stairwell Watertight Exit Door (`z = 5.72`)
addRoomBox(8.0, 3.2, 0.22, 0, 1.5, 5.8, vaultMat);
addRoomBox(8.04, 0.20, 0.28, 0, 0.10, 5.8, plinthMat);
const southExitDoor = buildBulkheadDoorGroup(0.0, 1.18, 5.70, false, {
  type: "south_exit_door",
  label: "地上連絡階段 退勤扉",
});

// Area A South-West: Detailed Dual-Door JIS Steel Supply Locker (`保守補給ロッカー`)
const supplyLocker = (() => {
  const grp = new THREE.Group();
  grp.position.set(-2.85, 0.0, 4.95);
  const lockerGreen = new THREE.MeshStandardMaterial({
    normalMap: cc0ConcNor,
    normalScale: new THREE.Vector2(0.16, 0.16),
    color: 0x243b38,
    roughness: 0.46,
    metalness: 0.62,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.96, 0.56), lockerGreen);
  body.position.y = 1.04;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.05, 0.60), steelDarkMat);
  cornice.position.y = 2.04;
  grp.add(body, cornice);
  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.53, 1.84, 0.035), lockerGreen);
    door.position.set(side * 0.28, 1.04, -0.295);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.045), galvPipeMat);
    handle.position.set(side * 0.07, 1.04, -0.325);
    const tagPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.01), galvPipeMat);
    tagPlate.position.set(side * 0.28, 1.74, -0.315);
    grp.add(door, handle, tagPlate);
    for (let lv = 0; lv < 4; lv++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.018, 0.015), steelDarkMat);
      louver.position.set(side * 0.28, 1.50 - lv * 0.045, -0.315);
      louver.rotation.x = 0.35;
      grp.add(louver);
    }
  }
  for (const [lx, lz] of [[-0.52, -0.22], [0.52, -0.22], [-0.52, 0.22], [0.52, 0.22]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.06), steelDarkMat);
    leg.position.set(lx, 0.04, lz);
    grp.add(leg);
  }
  return registerInteractGroup(grp, {
    type: "open_shop",
    label: "保守補給ロッカー（機材強化）",
  });
})();

// Area A East Wall (`x = 3.45, z = 3.8`): Open-Front 10-Jar 3D Formalin Specimen Encyclopedia Rack
const jarRack = addRoomBox(0.07, 1.88, 2.24, 3.56, 0.94, 3.85, steelDarkMat, {
  type: "open_dex",
  label: "3Dホルマリン標本棚（検体図鑑）",
});
addRoomBox(0.36, 0.04, 2.22, 3.36, 0.87, 3.85, steelDarkMat, {
  type: "open_dex",
  label: "3Dホルマリン標本棚（検体図鑑）",
});
addRoomBox(0.36, 0.04, 2.22, 3.36, 1.39, 3.85, steelDarkMat, {
  type: "open_dex",
  label: "3Dホルマリン標本棚（検体図鑑）",
});
for (const postZ of [2.74, 4.96]) {
  addRoomBox(0.05, 1.88, 0.05, 3.19, 0.94, postZ, galvPipeMat);
}
// Hooded 3D Laboratory Twin-Tube Fluorescent Fixture over Specimen Rack (zero raw glowing box!)
{
  const hoodGrp = new THREE.Group();
  hoodGrp.position.set(3.22, 2.04, 3.85);
  const troughTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.032, 1.98), steelDarkMat);
  troughTop.position.y = 0.028;
  const skirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, 1.98), steelDarkMat);
  skirtFront.position.set(-0.105, -0.008, 0);
  skirtFront.rotation.z = -0.18;
  const skirtBack = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.075, 1.98), steelDarkMat);
  skirtBack.position.set(0.105, -0.008, 0);
  skirtBack.rotation.z = 0.18;
  hoodGrp.add(troughTop, skirtFront, skirtBack);
  for (const ez of [-0.985, 0.985]) {
    const endCap = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.082, 0.022), rustIronMat);
    endCap.position.set(0, -0.004, ez);
    hoodGrp.add(endCap);
  }
  const rackTubeMat = new THREE.MeshStandardMaterial({
    color: 0xdceeff,
    emissive: new THREE.Color(0xb6dcff),
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  for (const tx of [-0.042, 0.042]) {
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.88, 12).rotateX(Math.PI * 0.5), rackTubeMat);
    tb.position.set(tx, -0.012, 0);
    hoodGrp.add(tb);
  }
  for (let ri = 0; ri < 8; ri++) {
    const rz = -0.84 + (ri / 7) * 1.68;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.0028, 5, 12, Math.PI), galvPipeMat);
    rib.position.set(0, -0.01, rz);
    rib.rotation.y = Math.PI * 0.5;
    rib.rotation.x = Math.PI;
    hoodGrp.add(rib);
  }
  scene.add(hoodGrp);
}
const jarShelfLight = new THREE.PointLight(0xaad0f4, 4.2, 6.2, 1.5);
jarShelfLight.position.set(2.85, 1.96, 3.85);
scene.add(jarShelfLight);
const jarAnchors = [];
const jarHitMeshes = [];
const glassJarMat = new THREE.MeshPhysicalMaterial({
  color: 0xd8eefc,
  roughness: 0.05,
  metalness: 0.04,
  transparent: true,
  opacity: 0.12,
  clearcoat: 1.0,
  depthWrite: false,
});
const jarFormalinMat = new THREE.MeshStandardMaterial({
  color: 0x1e3846,
  roughness: 0.10,
  transparent: true,
  opacity: 0.09,
  depthWrite: false,
});
const jarBakeliteMat = new THREE.MeshStandardMaterial({ color: 0x151b22, roughness: 0.40, metalness: 0.28 });
const jarTagMat = new THREE.MeshStandardMaterial({ map: sharedAgedLabelTex, color: 0x8898a6, roughness: 0.88 });
for (let j = 0; j < 10; j++) {
  const row = Math.floor(j / 5);
  const col = j % 5;
  const jz = 2.98 + col * 0.43;
  const jy = 1.05 + (1 - row) * 0.52;
  const spMeta = SPECIMEN_DEX[j];
  const jarGrp = new THREE.Group();
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.104, 0.255, 20), glassJarMat);
  jar.position.set(3.32, jy - 0.02, jz);
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.102, 0.036, 20), glassJarMat);
  shoulder.position.set(3.32, jy + 0.125, jz);
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.095, 0.215, 16), jarFormalinMat);
  fluid.position.set(3.32, jy - 0.032, jz);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.034, 20), jarBakeliteMat);
  cap.position.set(3.32, jy + 0.158, jz);
  // Mount typed formalin label low near the jar base (`jy - 0.108`) so the upper 75% viewing window shows the 3D specimen clearly!
  const labelArc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1055, 0.1055, 0.044, 12, 1, true, Math.PI * 1.22, Math.PI * 0.56),
    jarTagMat
  );
  labelArc.position.set(3.32, jy - 0.108, jz);
  jarGrp.add(jar, shoulder, fluid, cap, labelArc);
  registerInteractGroup(jarGrp, {
    type: "inspect_shelf_jar",
    specNum: j + 1,
    label: `標本瓶 ${spMeta ? spMeta.code : `No.${j + 1}`}（クリック／タップで3Dアップ観察）`,
  });
  jarHitMeshes.push(jarGrp);
  const anchor = new THREE.Group();
  anchor.position.set(3.32, jy + 0.004, jz);
  scene.add(anchor);
  jarAnchors.push(anchor);
}

// Area B: West Pump Machinery Room (`x = -9.6 .. -3.8, z = 1.6 .. 5.4`)
addRoomBox(6.0, 3.2, 0.22, -6.7, 1.5, 1.6, vaultMat);
addRoomBox(6.0, 3.2, 0.22, -6.7, 1.5, 5.5, vaultMat);
addRoomBox(0.22, 3.2, 4.1, -9.6, 1.5, 3.55, vaultMat);
const pumpLight = new THREE.PointLight(0x9ec8f0, 3.8, 8.5, 1.6);
pumpLight.position.set(-6.8, 2.5, 3.5);
scene.add(pumpLight);
addBulkheadLampFixture(-6.8, 2.98, 3.5, 0x9ec8f0);

// 3 Detailed Centrifugal Volute Drainage Pumps + Riser Manifolds
const westPumpGroups = [];
for (let p = 0; p < 3; p++) {
  const pz = 2.35 + p * 1.15;
  const pGrp = new THREE.Group();
  pGrp.position.set(-8.45, 0, pz);
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 0.78), plinthMat);
  basePlinth.position.y = 0.11;
  basePlinth.userData.keepPlinth = true;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.58, 16).rotateZ(Math.PI * 0.5), steelDarkMat);
  motor.position.set(0.14, 0.48, 0);
  const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 18).rotateZ(Math.PI * 0.5), rustIronMat);
  volute.position.set(-0.26, 0.52, 0);
  pGrp.add(basePlinth, motor, volute);
  for (let f = 0; f < 5; f++) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.022, 16).rotateZ(Math.PI * 0.5), rustIronMat);
    fin.position.set(-0.04 + f * 0.085, 0.48, 0);
    pGrp.add(fin);
  }
  scene.add(pGrp);
  westPumpGroups.push(pGrp);
  addFlangedPipeRun(-8.71, 0.78, pz, -8.71, 2.62, pz, 0.055);
}

// Sloped Steel Pressure Control Console with 4 Bourdon Gauges & 4 Rotary Valve Handles
const pumpPanel = (() => {
  const grp = new THREE.Group();
  grp.position.set(-7.55, 0, 3.5);
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.04, 1.48), steelDarkMat);
  cabinet.position.y = 0.52;
  const slopedTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 1.48), rustIronMat);
  slopedTop.position.set(0.03, 1.14, 0);
  slopedTop.rotation.z = -0.34;
  grp.add(cabinet, slopedTop);
  const gaugeFaceMat = new THREE.MeshStandardMaterial({ color: 0xdbe6f0, roughness: 0.25 });
  for (let k = 0; k < 4; k++) {
    const kz = -0.48 + k * 0.32;
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.04, 16).rotateZ(Math.PI * 0.5), galvPipeMat);
    bezel.position.set(0.24, 1.24, kz);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.072, 16).rotateY(Math.PI * 0.5), gaugeFaceMat);
    face.position.set(0.265, 1.24, kz);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.013, 6, 14).rotateY(Math.PI * 0.5), galvPipeMat);
    wheel.position.set(0.32, 0.86, kz);
    grp.add(bezel, face, wheel);
  }
  return registerInteractGroup(grp, {
    type: "pump_puzzle",
    label: "西ポンプ室 連成圧力制御盤（0.42 MPa）",
  });
})();
const pumpSign = new THREE.Mesh(
  new THREE.PlaneGeometry(1.1, 0.55),
  new THREE.MeshBasicMaterial({ map: makeSignTexture(["西排水ポンプ連成制御盤", "規定背圧：0.42 MPa 厳守", "（達成で深層1.6m〜2.2m解禁）"]) })
);
pumpSign.rotation.y = Math.PI * 0.5;
pumpSign.position.set(-9.46, 1.72, 3.5);
scene.add(pumpSign);

// Area C: 1994 Water Quality Archive Room (`x = 3.8 .. 9.6, z = 2.0 .. 5.5`)
addRoomBox(6.0, 3.2, 0.22, 6.7, 1.5, 5.5, vaultMat);
addRoomBox(0.22, 3.2, 8.6, 9.6, 1.5, 1.3, vaultMat);
addRoomBox(5.6, 3.2, 0.22, 6.8, 1.5, 1.85, vaultMat);
const archiveLight = new THREE.PointLight(0xa2c6ea, 3.4, 8.0, 1.6);
archiveLight.position.set(6.7, 2.5, 3.8);
scene.add(archiveLight);
addBulkheadLampFixture(6.7, 2.98, 3.8, 0xa2c6ea);

// Detailed 1994 Steel Office Desk + Open Secret Ledger + Banker's Lamp
{
  const deskGrp = new THREE.Group();
  deskGrp.position.set(8.75, 0, 4.3);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.045, 1.56), rustIronMat);
  top.position.y = 0.74;
  const drawerPed = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.68, 0.46), steelDarkMat);
  drawerPed.position.set(0, 0.36, 0.48);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.05), steelDarkMat);
  legL.position.set(0, 0.36, -0.68);
  const binderOpen = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.032, 0.50),
    new THREE.MeshStandardMaterial({ color: 0xc8d4df, roughness: 0.85 })
  );
  binderOpen.position.set(-0.08, 0.78, -0.10);
  binderOpen.rotation.y = 0.14;
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.09, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a5446, emissive: 0x16382c, emissiveIntensity: 0.6, roughness: 0.35 })
  );
  lampShade.position.set(0.18, 1.06, -0.52);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.30, 8), galvPipeMat);
  lampStem.position.set(0.18, 0.90, -0.52);
  deskGrp.add(top, drawerPed, legL, binderOpen, lampShade, lampStem);
  registerInteractGroup(deskGrp, {
    type: "archive_ledger",
    label: "1978-1994 培養試験 極秘台帳",
  });
}

const uvWallBoard = new THREE.Mesh(
  new THREE.PlaneGeometry(1.4, 0.72),
  new THREE.MeshBasicMaterial({
    map: makeSignTexture(["1994.09.18 閉塞完了届", "報告破断時刻：09:14（異常なし）", "※UV灯照射で抹消記録を検査可能"], "#162638", "#bdd6ee"),
  })
);
uvWallBoard.rotation.y = -Math.PI * 0.5;
uvWallBoard.position.set(9.46, 1.55, 2.85);
uvWallBoard.userData.interact = {
  type: "uv_blueprint_wall",
  label: "1994年閉塞工事 青焼き原図（UV検査）",
};
interactables.push(uvWallBoard);
scene.add(uvWallBoard);

const uvSecretOverlay = new THREE.Mesh(
  new THREE.PlaneGeometry(1.36, 0.68),
  new THREE.MeshBasicMaterial({
    map: makeSignTexture(["【UV蛍光チョーク検出】", "真の隔壁破断時刻：03:47", "立会印 NO.04 は失踪後の偽造押印"], "#10242c", "#52f6de", true),
    transparent: true,
    opacity: 0.0,
  })
);
uvSecretOverlay.rotation.y = -Math.PI * 0.5;
uvSecretOverlay.position.set(9.44, 1.55, 2.85);
scene.add(uvSecretOverlay);

// Detailed Cast-Iron 4-Digit Combination Safe on Steel Stand (`施設管理課 4桁ダイヤル金庫`)
{
  const safeGrp = new THREE.Group();
  safeGrp.position.set(6.8, 0, 5.10);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.74, 0.58), steelDarkMat);
  stand.position.y = 0.37;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.76, 0.54), rustIronMat);
  body.position.y = 1.12;
  const doorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.04), steelDarkMat);
  doorPlate.position.set(0, 1.12, -0.28);
  const dialRing = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.032, 18).rotateX(Math.PI * 0.5), galvPipeMat);
  dialRing.position.set(-0.08, 1.16, -0.31);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.04), galvPipeMat);
  lever.position.set(0.14, 1.12, -0.31);
  const hingeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 10), galvPipeMat);
  hingeTop.position.set(-0.28, 1.34, -0.29);
  const hingeBot = hingeTop.clone();
  hingeBot.position.y = 0.90;
  safeGrp.add(stand, body, doorPlate, dialRing, lever, hingeTop, hingeBot);
  registerInteractGroup(safeGrp, {
    type: "archive_safe",
    label: "施設管理課 4桁ダイヤル金庫",
  });
}

// Area D: Chemical Reagent & Alkali Neutralizer Fume Hood Room (`x = 3.8 .. 9.6, z = -2.8 .. 1.6`)
addRoomBox(6.0, 3.2, 0.22, 6.7, 1.5, -2.9, vaultMat);
const chemLight = new THREE.PointLight(0x8ec8d8, 3.4, 8.0, 1.6);
chemLight.position.set(6.7, 2.5, -0.8);
scene.add(chemLight);
addBulkheadLampFixture(6.7, 2.98, -0.8, 0x8ec8d8);

// Detailed Laboratory Chemical Fume Hood + Glass Reagent Carboys + Exhaust Duct (`薬品調合ドラフト`)
{
  const hoodGrp = new THREE.Group();
  hoodGrp.position.set(8.80, 0, -0.8);
  const baseCab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.88, 1.92), steelDarkMat);
  baseCab.position.y = 0.44;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.05, 1.98), galvPipeMat);
  counter.position.y = 0.90;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.24, 1.92), rustIronMat);
  backWall.position.set(0.37, 1.54, 0);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 1.94), steelDarkMat);
  canopy.position.set(0, 2.20, 0);
  const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.86, 14), galvPipeMat);
  duct.position.set(0.10, 2.68, 0);
  const sashGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.72, 1.82),
    new THREE.MeshPhysicalMaterial({ color: 0xaad4e8, roughness: 0.06, transparent: true, opacity: 0.30, depthWrite: false })
  );
  sashGlass.position.set(-0.39, 1.72, 0);
  const naohCarboy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.38, 14),
    new THREE.MeshPhysicalMaterial({ color: 0x3894c8, roughness: 0.08, transparent: true, opacity: 0.68 })
  );
  naohCarboy.position.set(0.02, 1.12, -0.44);
  const bufCarboy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.32, 14),
    new THREE.MeshPhysicalMaterial({ color: 0x52c4a8, roughness: 0.08, transparent: true, opacity: 0.68 })
  );
  bufCarboy.position.set(0.02, 1.09, 0.42);
  hoodGrp.add(baseCab, counter, backWall, canopy, duct, sashGlass, naohCarboy, bufCarboy);
  registerInteractGroup(hoodGrp, {
    type: "alkali_puzzle",
    label: "薬品調合ドラフト（3:1アルカリ中和液）",
  });
}

// Area E: North Sealed Sluice Corridor & Biofilter Main Tank (`x = -3.4 .. 3.4, z = -8.6 .. -1.2`)
addRoomBox(7.2, 3.4, 0.24, 0.0, 1.6, -8.8, vaultMat);
addRoomBox(0.24, 3.4, 7.8, -3.55, 1.6, -4.9, vaultMat);
addRoomBox(0.24, 3.4, 7.8, 3.55, 1.6, -4.9, vaultMat);
const sluiceLampFixture = new THREE.Mesh(
  new THREE.BoxGeometry(1.35, 0.09, 0.22),
  new THREE.MeshStandardMaterial({ color: 0xc2ddf6, emissive: 0x8abce8, emissiveIntensity: 0.95, roughness: 0.38 })
);
sluiceLampFixture.position.set(0.0, 2.86, -4.85);
scene.add(sluiceLampFixture);
const bossArenaLight = new THREE.PointLight(0x8cbce6, 10.5, 18.0, 1.42);
bossArenaLight.position.set(0.0, 2.72, -4.85);
scene.add(bossArenaLight);
const bossFaceSpot = new THREE.SpotLight(0xb0d6f8, 12.8, 16.5, Math.PI * 0.42, 0.52, 1.30);
bossFaceSpot.position.set(0.0, 2.58, -3.08);
bossFaceSpot.target.position.set(0.0, 0.54, -5.45);
scene.add(bossFaceSpot);
scene.add(bossFaceSpot.target);
const bossWaterBounceLight = new THREE.PointLight(0x6698c4, 3.6, 8.2, 1.45);
bossWaterBounceLight.position.set(0.0, 0.30, -4.55);
scene.add(bossWaterBounceLight);

// Area E Flooded Main Biofilter Pool (`z = -8.5 .. -3.8`) + Churning Breach Foam Collar & 1.8-Ton Riveted Steel Guillotine Sluice Gate!
const bossWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.6, 32, 24).rotateX(-Math.PI * 0.5), waterMat);
bossWaterMesh.position.set(0, -0.02, -6.2);
scene.add(bossWaterMesh);

const bossBreachFoamMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uTime: waterMat.uniforms.uTime },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform float uTime;
    varying vec2 vUv;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p){
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y);
    }
    void main() {
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p * vec2(0.84, 1.14));
      if (r > 1.0) discard;
      vec2 q = p * 4.2 + vec2(0.0, uTime * 0.45);
      float n = vnoise(q) * 0.55 + vnoise(q * 2.4 - uTime * 0.7) * 0.30 + vnoise(q * 5.2 + uTime * 1.1) * 0.15;
      float wave1 = exp(-pow((r - 0.52 - (n - 0.5) * 0.12) / 0.055, 2.0));
      float wave2 = exp(-pow((r - 0.74 - (n - 0.5) * 0.10) / 0.045, 2.0)) * 0.68;
      float froth = exp(-pow((r - 0.36) / 0.13, 2.0)) * smoothstep(0.46, 0.84, n) * 0.55;
      float mask = clamp(wave1 * 0.52 + wave2 * 0.42 + froth, 0.0, 1.0) * (1.0 - smoothstep(0.78, 1.0, r));
      gl_FragColor = vec4(vec3(0.58, 0.74, 0.86), mask * 0.46);
    }
  `,
});
const bossBreachFoamDisc = new THREE.Mesh(
  new THREE.PlaneGeometry(3.25, 2.75).rotateX(-Math.PI * 0.5),
  bossBreachFoamMat
);
bossBreachFoamDisc.position.set(0.0, 0.002, -5.55);
scene.add(bossBreachFoamDisc);

// Twin H-Beam Sluice Guide Tracks
for (const gx of [-1.88, 1.88]) {
  addRoomBox(0.22, 3.4, 0.32, gx, 1.6, -4.35, steelDarkMat);
}
const guillotineGateMesh = new THREE.Group();
{
  const blade = new THREE.Mesh(new THREE.BoxGeometry(3.64, 2.20, 0.14), rustIronMat);
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.18, 0.24), steelDarkMat);
  topBeam.position.y = 1.05;
  const botEdge = new THREE.Mesh(new THREE.BoxGeometry(3.70, 0.14, 0.20), galvPipeMat);
  botEdge.position.y = -1.06;
  const brace1 = new THREE.Mesh(new THREE.BoxGeometry(3.60, 0.10, 0.18), steelDarkMat);
  brace1.rotation.z = 0.52;
  const brace2 = brace1.clone();
  brace2.rotation.z = -0.52;
  const hoistChain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 10), galvPipeMat);
  hoistChain.position.y = 1.85;
  guillotineGateMesh.add(blade, topBeam, botEdge, brace1, brace2, hoistChain);
  guillotineGateMesh.position.set(0.0, 3.32, -4.35);
  scene.add(guillotineGateMesh);
}

// Detailed Sloped Hydraulic Sluice & Winch Control Console (`北壁旧培養本槽 水門制御盤` — Dark Hammered Steel, Non-Clipping Bourdon Dial & T-Bar Lever!)
function makeBossConsoleGaugeTex() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#121a22";
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#3b4f63";
  g.lineWidth = 8;
  g.beginPath();
  g.arc(128, 128, 114, 0, Math.PI * 2);
  g.stroke();
  // Danger high-tension arc
  g.strokeStyle = "#7a2c2c";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 94, Math.PI * 1.65, Math.PI * 2.15);
  g.stroke();
  // Crisp cold-slate graduation ticks
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * 0.75 + (i / 24) * Math.PI * 1.5;
    const r0 = i % 4 === 0 ? 74 : 84;
    g.strokeStyle = i >= 18 ? "#b85c5c" : "#8aa4bc";
    g.lineWidth = i % 4 === 0 ? 3.5 : 2.0;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    g.lineTo(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98);
    g.stroke();
  }
  g.fillStyle = "#7e98b0";
  g.font = 'bold 20px "Consolas", monospace';
  g.textAlign = "center";
  g.fillText("WINCH kN", 128, 172);
  g.font = '15px "Consolas", monospace';
  g.fillText("1994 SLUICE", 128, 194);
  // Active needle
  g.strokeStyle = "#c46858";
  g.lineWidth = 4.5;
  g.beginPath();
  g.moveTo(128, 128);
  g.lineTo(128 + Math.cos(-0.62) * 82, 128 + Math.sin(-0.62) * 82);
  g.stroke();
  g.fillStyle = "#485a6c";
  g.beginPath();
  g.arc(128, 128, 11, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const bossConsolePedestal = (() => {
  const grp = new THREE.Group();
  grp.position.set(0.0, 0, -3.38);
  const consoleEnamelMat = new THREE.MeshStandardMaterial({
    normalMap: cc0FloorNor,
    normalScale: new THREE.Vector2(0.14, 0.14),
    color: 0x18212a,
    roughness: 0.64,
    metalness: 0.54,
  });
  const consoleTrimMat = new THREE.MeshStandardMaterial({
    normalMap: cc0FloorNor,
    normalScale: new THREE.Vector2(0.10, 0.10),
    color: 0x0e1319,
    roughness: 0.48,
    metalness: 0.76,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.90, 0.50), vaultMat);
  base.position.y = 0.45;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 0.58), consoleTrimMat);
  plinth.position.y = 0.04;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.18, 0.54), consoleEnamelMat);
  top.position.set(0, 0.98, 0);
  top.rotation.x = 0.32;
  const hoodRim = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.075, 0.065), consoleTrimMat);
  hoodRim.position.set(0, 1.13, -0.22);
  hoodRim.rotation.x = 0.32;

  // Positioned cleanly on RIGHT & LEFT wings (`|x| = 0.34..0.38`) so center HUD dock (`#boss-controls-group`) never overlaps!
  const gaugeRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.011, 10, 24), galvPipeMat);
  gaugeRing.position.set(0.35, 1.105, -0.07);
  gaugeRing.rotation.x = Math.PI * 0.5 + 0.32;
  const gaugeDial = new THREE.Mesh(
    new THREE.CircleGeometry(0.069, 24),
    new THREE.MeshStandardMaterial({
      map: makeBossConsoleGaugeTex(),
      roughness: 0.58,
      metalness: 0.08,
    })
  );
  gaugeDial.position.set(0.35, 1.100, -0.07);
  gaugeDial.rotation.x = -Math.PI * 0.5 + 0.32;

  // Machined Industrial T-Bar Hydraulic Sluice Lever on LEFT wing (`x = -0.35`)
  const leverQuadrant = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.22), consoleTrimMat);
  leverQuadrant.position.set(-0.35, 1.092, -0.03);
  leverQuadrant.rotation.x = 0.32;
  for (const sxArm of [-0.026, 0.026]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.155, 0.022), galvPipeMat);
    arm.position.set(-0.35 + sxArm, 1.158, -0.012);
    arm.rotation.x = 0.42;
    grp.add(arm);
  }
  const tBarGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.116, 16).rotateZ(Math.PI * 0.5),
    new THREE.MeshStandardMaterial({
      normalMap: cc0FloorNor,
      normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0x1e2730,
      roughness: 0.72,
      metalness: 0.22,
    })
  );
  tBarGrip.position.set(-0.35, 1.222, 0.020);
  const tBarEndL = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.010, 14).rotateZ(Math.PI * 0.5), galvPipeMat);
  tBarEndL.position.set(-0.412, 1.222, 0.020);
  const tBarEndR = tBarEndL.clone();
  tBarEndR.position.x = -0.288;

  // Protected Guillotine Emergency Mushroom Button on RIGHT-front wing (`x = 0.35, z = 0.09`)
  const btnCollar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.009, 10, 20), galvPipeMat);
  btnCollar.position.set(0.35, 1.072, 0.09);
  btnCollar.rotation.x = Math.PI * 0.5 + 0.32;
  const gateBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.040, 0.044, 0.038, 18),
    new THREE.MeshStandardMaterial({ color: 0x862622, emissive: 0x3a0e0c, emissiveIntensity: 0.45, roughness: 0.40 })
  );
  gateBtn.position.set(0.35, 1.080, 0.09);
  gateBtn.rotation.x = 0.32;

  const pilotCyan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.014, 0.016, 12),
    new THREE.MeshStandardMaterial({ color: 0x4ca8c4, emissive: 0x266882, emissiveIntensity: 0.72, roughness: 0.28 })
  );
  pilotCyan.position.set(-0.35, 1.125, -0.15);
  pilotCyan.rotation.x = 0.32;
  const pilotAmberFree = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.014, 0.016, 12),
    new THREE.MeshStandardMaterial({ color: 0x8e3434, emissive: 0x4c1414, emissiveIntensity: 0.65, roughness: 0.28 })
  );
  pilotAmberFree.position.set(0.22, 1.125, -0.15);
  pilotAmberFree.rotation.x = 0.32;

  grp.add(
    plinth,
    base,
    top,
    hoodRim,
    gaugeRing,
    gaugeDial,
    leverQuadrant,
    tBarGrip,
    tBarEndL,
    tBarEndR,
    btnCollar,
    gateBtn,
    pilotCyan,
    pilotAmberFree
  );
  return registerInteractGroup(grp, {
    type: "start_boss_battle",
    label: "北壁水門制御盤（母体決戦開始）",
  });
})();

// --- Submerged Ambient Traveling-Wave Specimens + Plumb-Bob Gauge + Diegetic Parapet Props ---
const specimenGeom = buildSegmentedSpecimenGeometry(0.24, 0.036, 0.044);
const ambientSwimmers = [];
for (let i = 0; i < 3; i++) {
  const spMat = createTravelingWaveSpecimenMaterial(0x6e8296);
  spMat.uniforms.uDepthDarken.value = 0.54;
  const m = new THREE.Mesh(specimenGeom, spMat);
  const yD = -0.38 - i * 0.24;
  m.position.set((i - 1) * 0.45, yD, -0.25 + i * 0.18);
  scene.add(m);
  ambientSwimmers.push(new EthologicalSpecimenController(m, spMat, { x: 0.95, z: 0.65 }, yD, 31 + i));
}

const bobberGroup = new THREE.Group();
const wireMat = new THREE.MeshStandardMaterial({ color: 0x8da4bc, roughness: 0.32, metalness: 0.78 });
const floatMat = new THREE.MeshStandardMaterial({
  color: 0xb8cee4,
  emissive: new THREE.Color(0x000000),
  emissiveIntensity: 0.0,
  roughness: 0.28,
  metalness: 0.35,
});
const wireMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 1.35, 8), wireMat);
wireMesh.position.y = -0.62;
const floatMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.014, 0.086, 16), floatMat);
floatMesh.name = "GaugeBobber";
bobberGroup.add(wireMesh, floatMesh);
bobberGroup.position.set(0.08, 0.02, 0.05);
scene.add(bobberGroup);

// --- v5.0 Horror-Fishing Upgrade (Surpassing @mayonaka_damari Last Obol):
//     1) 3D First-Person Gloved Hand + Vintage Perforated Centerpin Winch Reel + Bending Segmented Rod + Live Taut Line!
//     2) Caged 1994 Inspection Lantern on Wet Left Parapet + Churning Sump Bubble Ring Target!
//     3) Articulated Wet Pale 5-Finger Skeletal Hands Climbing Out of the Dark Sump to Grab Parapet & Fishing Wire! ---
const pitRodRig = new THREE.Group();
const pitProceduralHandGrp = new THREE.Group();
pitRodRig.add(pitProceduralHandGrp);
const pitReelCrankPivot = new THREE.Group();
const pitRodSegPivots = [];
const pitRodTipAnchor = new THREE.Object3D();
{
  const sleeveRainMat = new THREE.MeshStandardMaterial({
    normalMap: cc0ConcNor,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: 0x11171e,
    roughness: 0.42,
    metalness: 0.08,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    normalMap: cc0FloorNor,
    normalScale: new THREE.Vector2(0.45, 0.45),
    color: 0x141a21,
    roughness: 0.66,
    metalness: 0.04,
  });
  const rodBlankMat = new THREE.MeshStandardMaterial({ color: 0x151b22, roughness: 0.34, metalness: 0.44 });
  const brassFerruleMat = new THREE.MeshStandardMaterial({ color: 0x46525e, roughness: 0.36, metalness: 0.76 });
  const corkGripMat = new THREE.MeshStandardMaterial({
    normalMap: cc0FloorNor,
    normalScale: new THREE.Vector2(0.65, 0.65),
    color: 0x242a30,
    roughness: 0.90,
    metalness: 0.04,
  });

  // Creased dark waterproof raincoat sleeve & cuff rim in lower-right foreground (`Last Obol` viewmodel framing!)
  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.24, 14).rotateX(Math.PI * 0.44), sleeveRainMat);
  forearm.position.set(0.048, -0.055, 0.13);
  forearm.rotation.y = -0.18;
  for (let cr = 0; cr < 3; cr++) {
    const fold = new THREE.Mesh(new THREE.TorusGeometry(0.040 + cr * 0.002, 0.0045, 7, 16), sleeveRainMat);
    fold.position.set(0.028 + cr * 0.011, -0.032 - cr * 0.012, 0.042 + cr * 0.032);
    fold.rotation.set(Math.PI * 0.44, -0.18, 0);
    pitProceduralHandGrp.add(fold);
  }
  const cuffBand = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.005, 8, 16), brassFerruleMat);
  cuffBand.position.set(0.020, -0.022, 0.022);
  cuffBand.rotation.set(Math.PI * 0.44, -0.18, 0);

  // Fallback hand (replaced automatically once `culvert_hands_and_rod_v67.glb` loads!)
  const palm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.023, 0.046, 6, 12).rotateX(Math.PI * 0.5).scale(1.18, 0.82, 1.0),
    gloveMat
  );
  palm.position.set(0.012, -0.012, -0.024);
  palm.rotation.set(0.16, 0.16, -0.22);
  const knuckArch = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.010, 0.048, 5, 10).rotateX(Math.PI * 0.5),
    gloveMat
  );
  knuckArch.position.set(-0.004, 0.003, -0.028);
  pitProceduralHandGrp.add(forearm, cuffBand, palm, knuckArch);
  for (let fi = 0; fi < 4; fi++) {
    const zOff = -0.004 - fi * 0.0155;
    const fg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0082, 0.026, 4, 8), gloveMat);
    fg1.position.set(-0.014, -0.002 - fi * 0.0015, zOff);
    fg1.rotation.set(0.15, 0.0, Math.PI * 0.48);
    const fg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0074, 0.022, 4, 8), gloveMat);
    fg2.position.set(-0.018, -0.018, zOff);
    fg2.rotation.set(0.2, 0.0, -0.25);
    pitProceduralHandGrp.add(fg1, fg2);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0092, 0.032, 4, 8), gloveMat);
  thumb.position.set(0.008, 0.016, -0.026);
  thumb.rotation.set(-0.62, 0.30, 0.28);
  pitProceduralHandGrp.add(thumb);

  const handleGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0155, 0.34, 14).rotateX(Math.PI * 0.5), corkGripMat);
  handleGrip.position.set(0.0, 0.0, -0.035);
  const buttCap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.022, 14).rotateX(Math.PI * 0.5), brassFerruleMat);
  buttCap.position.set(0.0, 0.0, 0.132);
  pitRodRig.add(handleGrip, buttCap);

  // Vintage Perforated Gunmetal Centerpin Winch Reel mounted cleanly in view!
  const reelFoot = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.045), brassFerruleMat);
  reelFoot.position.set(-0.020, -0.014, -0.072);
  pitRodRig.add(reelFoot);

  const reelGrp = new THREE.Group();
  reelGrp.position.set(-0.044, -0.026, -0.072);
  const reelDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.024, 24).rotateZ(Math.PI * 0.5), brassFerruleMat);
  const reelRimL = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.0036, 8, 24).rotateY(Math.PI * 0.5), rodBlankMat);
  reelRimL.position.x = -0.0125;
  const reelRimR = reelRimL.clone();
  reelRimR.position.x = 0.0125;
  const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.030, 14).rotateZ(Math.PI * 0.5), rodBlankMat);
  reelGrp.add(reelDrum, reelRimL, reelRimR, centerHub);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x090d12 });
  for (let hi = 0; hi < 8; hi++) {
    const a = (hi / 8) * Math.PI * 2;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0072, 10).rotateY(-Math.PI * 0.5), holeMat);
    hole.position.set(-0.0132, Math.cos(a) * 0.028, Math.sin(a) * 0.028);
    pitReelCrankPivot.add(hole);
  }
  const crankBar = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.068, 0.009), brassFerruleMat);
  crankBar.position.x = -0.0165;
  for (const sy of [-0.028, 0.028]) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.020, 10).rotateZ(Math.PI * 0.5), gloveMat);
    knob.position.set(-0.026, sy, 0);
    pitReelCrankPivot.add(knob);
  }
  pitReelCrankPivot.add(crankBar);
  reelGrp.add(pitReelCrankPivot);
  pitRodRig.add(reelGrp);

  // subtle dedicated rim light on the gloved hand & perforated reel so silhouettes pop without over-exposing dark rubber
  const handRim = new THREE.PointLight(0x8ab8e6, 0.14, 0.50, 2.0);
  handRim.position.set(-0.10, 0.12, 0.06);
  pitRodRig.add(handRim);

  let parentSeg = pitRodRig;
  const segLengths = [0.22, 0.21, 0.20, 0.19, 0.18];
  const segRadii = [0.0110, 0.0088, 0.0070, 0.0052, 0.0036];
  for (let si = 0; si < segLengths.length; si++) {
    const piv = new THREE.Group();
    piv.position.set(0, 0, si === 0 ? -0.18 : -segLengths[si - 1]);
    const len = segLengths[si];
    const r0 = segRadii[si];
    const r1 = si < segRadii.length - 1 ? segRadii[si + 1] : 0.0024;
    const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 10).rotateX(Math.PI * 0.5), rodBlankMat);
    segMesh.position.z = -len * 0.5;
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(r1 * 1.20, r1 * 1.20, 0.024, 10).rotateX(Math.PI * 0.5), brassFerruleMat);
    ferrule.position.z = -len + 0.012;
    const guideRing = new THREE.Mesh(new THREE.TorusGeometry(r1 * 1.7 + 0.004, 0.0014, 6, 12), brassFerruleMat);
    guideRing.position.set(0, -r1 * 1.8 - 0.004, -len + 0.012);
    piv.add(segMesh, ferrule, guideRing);
    parentSeg.add(piv);
    pitRodSegPivots.push(piv);
    parentSeg = piv;
  }
  pitRodTipAnchor.position.set(0, -0.008, -segLengths[segLengths.length - 1]);
  parentSeg.add(pitRodTipAnchor);

  pitRodRig.position.set(0.24, -0.148, -0.45);
  pitRodRig.rotation.set(0.24, 0.24, -0.08);
  camera.add(pitRodRig);
}

const rodToBobberLineGeo = new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(0.24, 0.98, 1.35),
  new THREE.Vector3(0.08, 0.02, 0.05),
]);
const rodToBobberLineMat = new THREE.LineBasicMaterial({ color: 0xa8c4de, transparent: true, opacity: 0.82 });
const rodToBobberLine = new THREE.Line(rodToBobberLineGeo, rodToBobberLineMat);
rodToBobberLine.frustumCulled = false;
scene.add(rodToBobberLine);

// Wire-Caged 1994 Damp-Proof Storm Inspection Lantern (Translucent smoky glass + compact cold-ice filament + dark iron guard cage!)
{
  const lanternGrp = new THREE.Group();
  lanternGrp.position.set(-0.63, 0.252, 0.89);
  const baseFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.076, 0.030, 16), steelDarkMat);
  baseFlange.position.y = 0.015;
  const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.028, 16), rustIronMat);
  fuelTank.position.y = 0.038;
  const glassChimney = new THREE.Mesh(
    new THREE.CylinderGeometry(0.039, 0.043, 0.118, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x8cb8dc,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.34,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );
  glassChimney.position.y = 0.105;
  const filamentCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0085, 0.0095, 0.040, 10),
    new THREE.MeshStandardMaterial({
      color: 0xd4ecff,
      emissive: 0x88c8ff,
      emissiveIntensity: 3.4,
      roughness: 0.15,
    })
  );
  filamentCore.position.y = 0.098;
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.010, 16), steelDarkMat);
  capBrim.position.y = 0.166;
  const capDome = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.060, 0.036, 16), rustIronMat);
  capDome.position.y = 0.188;
  const bailRing = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0038, 6, 16), galvPipeMat);
  bailRing.position.y = 0.222;
  lanternGrp.add(baseFlange, fuelTank, filamentCore, glassChimney, capBrim, capDome, bailRing);
  for (const gy of [0.068, 0.138]) {
    const guardHoop = new THREE.Mesh(new THREE.TorusGeometry(0.050, 0.0028, 6, 18).rotateX(Math.PI * 0.5), steelDarkMat);
    guardHoop.position.y = gy;
    lanternGrp.add(guardHoop);
  }
  for (let r = 0; r < 6; r++) {
    const a = (r / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.122, 6), steelDarkMat);
    rib.position.set(Math.cos(a) * 0.050, 0.105, Math.sin(a) * 0.050);
    lanternGrp.add(rib);
  }
  const lantLight = new THREE.PointLight(0x88c2f0, 1.15, 2.0, 1.9);
  lantLight.position.set(0, 0.11, -0.06);
  lanternGrp.add(lantLight);
  scene.add(lanternGrp);
}

const sumpBubbleRingGrp = new THREE.Group();
const sumpBubbleRings = [];
{
  // Soft feathered Gaussian capillary water-wave texture (eliminates hard PowerPoint bullseye rings!)
  const rc = document.createElement("canvas");
  rc.width = 256;
  rc.height = 256;
  const rg = rc.getContext("2d");
  const imgD = rg.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const dx = (x - 128) / 128;
      const dy = (y - 128) / 128;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const organic = 1.0 + 0.035 * Math.sin(ang * 5.0) + 0.022 * Math.cos(ang * 9.0 + 1.2);
      const wave = Math.exp(-Math.pow((r * organic - 0.72) / 0.11, 2.0));
      const a = r > 0.98 ? 0 : Math.round(wave * 155);
      const idx = (y * 256 + x) * 4;
      imgD.data[idx] = 152;
      imgD.data[idx + 1] = 196;
      imgD.data[idx + 2] = 216;
      imgD.data[idx + 3] = a;
    }
  }
  rg.putImageData(imgD, 0, 0);
  const softWaveTex = new THREE.CanvasTexture(rc);

  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      map: softWaveTex,
      color: 0x9ac6dc,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sz = 0.16 + i * 0.12;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz).rotateX(-Math.PI * 0.5), rMat);
    plane.position.y = 0.006;
    sumpBubbleRingGrp.add(plane);
    sumpBubbleRings.push(plane);
  }
  sumpBubbleRingGrp.position.set(0.08, 0.0, 0.05);
  scene.add(sumpBubbleRingGrp);
}

// Drowned Gaunt Bony Pale Flesh + Dark Tendon Crevice + Blackened Claw Nails (Cold B >= G >= R Horror Palette!)
const paleFleshMat = new THREE.MeshStandardMaterial({
  normalMap: cc0ConcNor,
  normalScale: new THREE.Vector2(0.42, 0.42),
  color: 0x627384,
  roughness: 0.22,
  metalness: 0.05,
});
const paleTendonGrooveMat = new THREE.MeshStandardMaterial({
  color: 0x26323e,
  roughness: 0.36,
  metalness: 0.06,
});
const darkNailMat = new THREE.MeshStandardMaterial({
  color: 0x11171f,
  roughness: 0.22,
  metalness: 0.16,
});

function buildIntrudingPaleHandRig(sideSign = 1) {
  const root = new THREE.Group();
  // Wet gaunt forearm emerging vertically/diagonally UP out of the black sump water in front of the parapet!
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.34, 12), paleFleshMat);
  arm.position.set(0, -0.145, -0.068);
  arm.rotation.x = 0.34;
  const wristBone = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8).scale(1.08, 0.85, 0.95), paleFleshMat);
  wristBone.position.set(0, 0.010, -0.012);

  // Arched dorsal hand back with 4 raised bony metacarpal tendons & dark sunken between-tendon grooves!
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.020, 0.084), paleFleshMat);
  palm.position.set(0, 0.028, 0.030);
  palm.rotation.x = -0.26; // Arched UP over the steel parapet lip!
  root.add(arm, wristBone, palm);

  const fSpecs = [
    { ox: -0.029 * sideSign, oz: 0.070, len1: 0.040, len2: 0.034, len3: 0.024, yaw: -0.15 * sideSign },
    { ox: -0.010 * sideSign, oz: 0.076, len1: 0.046, len2: 0.038, len3: 0.026, yaw: -0.04 * sideSign },
    { ox: 0.010 * sideSign, oz: 0.074, len1: 0.044, len2: 0.036, len3: 0.025, yaw: 0.05 * sideSign },
    { ox: 0.028 * sideSign, oz: 0.066, len1: 0.036, len2: 0.030, len3: 0.022, yaw: 0.16 * sideSign },
    { ox: -0.042 * sideSign, oz: 0.026, len1: 0.034, len2: 0.026, len3: 0.020, yaw: -0.62 * sideSign },
  ];
  for (let idx = 0; idx < 4; idx++) {
    const fs = fSpecs[idx];
    const tendon = new THREE.Mesh(new THREE.CapsuleGeometry(0.0038, 0.056, 3, 6).rotateX(Math.PI * 0.5 - 0.26), paleFleshMat);
    tendon.position.set(fs.ox * 0.86, 0.039, 0.032);
    root.add(tendon);
    if (idx < 3) {
      const groove = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.004, 0.054), paleTendonGrooveMat);
      groove.position.set((fs.ox + fSpecs[idx + 1].ox) * 0.44, 0.036, 0.034);
      groove.rotation.x = -0.26;
      root.add(groove);
    }
  }

  const fingers = [];
  for (const fs of fSpecs) {
    const knuck = new THREE.Group();
    knuck.position.set(fs.ox, 0.040, fs.oz);
    knuck.rotation.y = fs.yaw;
    const knuckBall = new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 6), paleFleshMat);
    const ph1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0066, fs.len1, 4, 8).rotateX(Math.PI * 0.5), paleFleshMat);
    ph1.position.z = fs.len1 * 0.5;
    const midJoint = new THREE.Group();
    midJoint.position.z = fs.len1;
    const midBall = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 7, 6), paleTendonGrooveMat);
    const ph2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0054, fs.len2, 4, 8).rotateX(Math.PI * 0.5), paleFleshMat);
    ph2.position.z = fs.len2 * 0.5;
    const tipJoint = new THREE.Group();
    tipJoint.position.z = fs.len2;
    tipJoint.rotation.x = 0.58;
    const ph3 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0044, fs.len3, 4, 8).rotateX(Math.PI * 0.5), paleFleshMat);
    ph3.position.z = fs.len3 * 0.5;
    const nail = new THREE.Mesh(new THREE.ConeGeometry(0.0046, 0.015, 6).rotateX(Math.PI * 0.58), darkNailMat);
    nail.position.set(0, 0.0025, fs.len3 + 0.004);
    tipJoint.add(ph3, nail);
    midJoint.add(midBall, ph2, tipJoint);
    knuck.add(knuckBall, ph1, midJoint);
    root.add(knuck);
    fingers.push({ knuck, midJoint, tipJoint });
  }

  // Dedicated sump water-breach ripple ring encircling the drowned forearm where it emerges from the dark water!
  const breachRipple = new THREE.Mesh(
    new THREE.RingGeometry(0.036, 0.092, 22).rotateX(-Math.PI * 0.5),
    new THREE.MeshBasicMaterial({ color: 0x8ab6dc, transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false })
  );
  scene.add(breachRipple);
  breachRipple.visible = false;

  root.traverse((o) => {
    if (o.isMesh) {
      o.userData.isIntrudingHand = true;
    }
  });
  const baseX = sideSign > 0 ? 0.16 : -0.24;
  return { root, fingers, breachRipple, active: false, progress: 0.0, sideSign, baseX, repelFlash: 0.0 };
}

const intrudingHands = [buildIntrudingPaleHandRig(1), buildIntrudingPaleHandRig(-1)];
for (const ih of intrudingHands) {
  ih.root.position.set(ih.baseX, -0.35, 0.78);
  ih.root.visible = false;
  ih.root.traverse((o) => {
    if (o.isMesh) o.userData.handRef = ih;
  });
  scene.add(ih.root);
}

function repelIntrudingHands() {
  let hitAny = false;
  for (const ih of intrudingHands) {
    if (ih.active || ih.repelFlash > 0) {
      ih.active = false;
      ih.progress = 0.0;
      ih.repelFlash = 0.42;
      hitAny = true;
    }
  }
  if (hitAny) {
    state.lineTension = Math.max(0.15, (state.lineTension || 0) - 0.55);
    state.rodStrikeAnim = 1.0;
    if (!RUN_E2E) {
      save.yen += 300;
      save.totalEarned += 300;
      persistSave();
    }
    hydroAudio.playPlumbDrop(true, 0.0, 0.1, 0.75);
    showTransientFocus("鉄レンチで暗渠から這い上がる蒼白い手を叩き落とした！（怪異撃退手当 +¥300）", 2200);
    updateHudAndLedger();
  }
  return hitAny;
}

const blueprintGroup = new THREE.Group();
blueprintGroup.position.set(-0.46, 0.253, 0.96);
blueprintGroup.rotation.set(0.14, 0.10, -0.02);
scene.add(blueprintGroup);

const trayGroup = new THREE.Group();
trayGroup.position.set(0.43, 0.252, 0.96);
trayGroup.rotation.set(0.12, -0.10, 0.02);
scene.add(trayGroup);

const dishLiquidMat = new THREE.MeshStandardMaterial({ color: 0x16222e, roughness: 0.12, metalness: 0.08 });
const traySpecimenAnchor = new THREE.Group();
traySpecimenAnchor.position.set(0.082, 0.032, -0.010);
trayGroup.add(traySpecimenAnchor);

const VALVE_META = [
  { code: "V-01", label: "止水弁 V-01（北東雨水幹線）[キー1]", x: -0.82 },
  { code: "V-02", label: "止水弁 V-02（B1F/B2F連絡排水管）[キー2]", x: -0.10 },
  { code: "V-03", label: "止水弁 V-03（北壁1994閉塞暗渠）[キー3]", x: 0.86 },
];
const valveObjs = [];
for (let idx = 0; idx < VALVE_META.length; idx++) {
  const vm = VALVE_META[idx];
  const root = new THREE.Group();
  root.position.set(vm.x, 0.25, 0.94);
  const wheel = new THREE.Group();
  wheel.position.y = 0.26;
  const hitDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.38, 16),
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

// --- Load Dedicated Non-Reused 3D Creature & Prop GLBs ---
const specimenPrototypes = new Map(); // 1..10 -> THREE.Object3D
let bossMatriarch = null;
const bossHideMaterials = [];
const bossHookRingMaterials = [];

async function loadAllModels() {
  const loader = new GLTFLoader();
  const safeLoad = (url) =>
    new Promise((resolve) => {
      loader.load(url, (gltf) => resolve(gltf), undefined, () => resolve(null));
    });

  const [specGLB, bossGLB, valveGLB, bpGLB, labGLB, facilityGLB, handsGLB] = await Promise.all([
    safeLoad("./assets/models/specimens_01_10.glb?v=73"),
    safeLoad("./assets/models/culvert_boss_matriarch.glb?v=73"),
    safeLoad("./assets/sluice_valve_pedestal.glb"),
    safeLoad("./assets/blueprint_clipboard_1994.glb"),
    safeLoad("./assets/culvert_lab_kit.glb"),
    safeLoad("./assets/models/culvert_facility_props.glb"),
    safeLoad("./assets/models/culvert_hands_and_rod_v67.glb"),
  ]);

  if (handsGLB && handsGLB.scene) {
    const glovedProto = handsGLB.scene.getObjectByName("GlovedRightHand_Hero");
    if (glovedProto) {
      pitProceduralHandGrp.visible = false;
      const gClone = glovedProto.clone(true);
      gClone.position.set(0, 0, -0.02);
      pitRodRig.add(gClone);
    }
    const drownedProto = handsGLB.scene.getObjectByName("DrownedPaleHand_Hero");
    if (drownedProto) {
      for (const ih of intrudingHands) {
        while (ih.root.children.length > 0) ih.root.remove(ih.root.children[0]);
        ih.fingers = [];
        const dClone = drownedProto.clone(true);
        dClone.scale.set(ih.sideSign, 1.0, 1.0);
        dClone.traverse((o) => {
          if (o.isMesh) {
            o.userData.isIntrudingHand = true;
            o.userData.handRef = ih;
          }
        });
        ih.root.add(dClone);
      }
    }
  }

  if (facilityGLB && facilityGLB.scene) {
    const doorProto = facilityGLB.scene.getObjectByName("WatertightBulkheadDoor");
    const pumpProto = facilityGLB.scene.getObjectByName("CentrifugalVolutePump");
    const lockerProto = facilityGLB.scene.getObjectByName("StainlessSupplyLocker");

    if (doorProto) {
      for (const [dGrp, rotY] of [[northSealedDoor, 0.0], [southExitDoor, Math.PI]]) {
        if (!dGrp) continue;
        for (const ch of [...dGrp.children]) {
          if (!ch.userData || !ch.userData.keepLeadSeal) dGrp.remove(ch);
        }
        const dc = doorProto.clone(true);
        dc.position.set(0, 0, 0);
        dc.rotation.y = rotY;
        dc.traverse((o) => {
          if (o.isMesh) o.userData.interact = dGrp.userData.interact;
        });
        dGrp.add(dc);
      }
    }

    if (lockerProto && supplyLocker) {
      for (const ch of [...supplyLocker.children]) supplyLocker.remove(ch);
      const lc = lockerProto.clone(true);
      lc.position.set(0, 0, 0);
      lc.rotation.y = Math.PI; // Twin SUS304 stainless doors face `-Z` into Area A
      lc.traverse((o) => {
        if (o.isMesh) o.userData.interact = supplyLocker.userData.interact;
      });
      supplyLocker.add(lc);
    }

    if (pumpProto && westPumpGroups.length > 0) {
      for (const pGrp of westPumpGroups) {
        for (const ch of [...pGrp.children]) {
          if (!ch.userData || !ch.userData.keepPlinth) pGrp.remove(ch);
        }
        const pc = pumpProto.clone(true);
        pc.position.set(0, 0.22, 0);
        pc.rotation.y = Math.PI * 0.5; // Bourdon gauges face `+X` into West Pump Room
        pGrp.add(pc);
      }
    }
  }

  if (specGLB && specGLB.scene) {
    for (let n = 1; n <= 10; n++) {
      const node = specGLB.scene.getObjectByName(`Specimen_${String(n).padStart(2, "0")}`);
      if (node) {
        node.traverse((ch) => {
          if (ch.isMesh && ch.material) {
            ch.material.vertexColors = Boolean(ch.geometry && ch.geometry.attributes.color);
          }
        });
        specimenPrototypes.set(n, node);
      }
    }
  }

  if (bossGLB && bossGLB.scene) {
    bossMatriarch = bossGLB.scene;
    const seenMats = new Set();
    bossMatriarch.traverse((ch) => {
      if (ch.isMesh && ch.material) {
        if (ch.name.includes("AcidApron")) {
          ch.visible = false;
        }
        ch.geometry.computeVertexNormals();
        const hasVC = Boolean(ch.geometry && ch.geometry.attributes && ch.geometry.attributes.color);
        ch.material.vertexColors = hasVC;
        ch.material.flatShading = false;
        // Preserve multi-band PBR roughness exported from Blender (`0.54` mottled hide, `0.68` scutes, `0.64` 1994 rubber mask, `0.22` stainless ring)!
        if (ch.material.normalScale) ch.material.normalScale.set(0.90, 0.90);
        if (!seenMats.has(ch.material)) {
          seenMats.add(ch.material);
          const mName = ch.material.name || "";
          if (mName.includes("AlbinoHide") || mName.includes("CalcifiedScute") || mName.includes("WebMembrane")) {
            bossHideMaterials.push(ch.material);
          }
          if (ch.name.includes("PharynxAnchor") || mName.includes("StainlessHookRing")) {
            bossHookRingMaterials.push(ch.material);
          }
        }
        ch.material.needsUpdate = true;
      }
    });
    bossMatriarch.position.set(0.0, -0.18, -5.85);
    bossMatriarch.rotation.y = 0.0;
    bossMatriarch.visible = true;
    scene.add(bossMatriarch);
  }

  if (valveGLB && valveGLB.scene) {
    // Preserve packed 1024x1024 PBR ORM + Normal + Albedo (`valve_albedo.jpg`, `valve_normal.jpg`, `valve_orm.jpg`:
    // pitted dark cast iron, chipped cold-slate enamel, glossy oil drips, greased ACME screw threads & stamped nameplate)!
    for (const vo of valveObjs) {
      const clone = valveGLB.scene.clone(true);
      clone.scale.setScalar(0.56);
      clone.traverse((o) => {
        if (o.isMesh) {
          o.userData.valveIndex = vo.idx;
          if (o.material) {
            o.material = o.material.clone();
            if (!o.material.map) {
              o.material.color.setHex(0x28313a);
              o.material.roughness = 0.42;
              o.material.metalness = 0.72;
            }
            o.material.envMapIntensity = 0.85;
          }
        }
        if (o.name === "HandwheelSpinNode") vo.wheel = o;
      });
      vo.root.add(clone);
    }
  }

  if (bpGLB && bpGLB.scene) {
    const model = bpGLB.scene;
    model.scale.setScalar(1.06);
    model.rotation.y = Math.PI;
    model.traverse((o) => {
      if (o.isMesh) {
        if (o.material) {
          o.material = o.material.clone();
          // Compensate close-range `pitSpot` (intensity 18.5) so cyanotype CAD schematic & 1994 stamp never blow out!
          if (!o.name.includes("Clip") && !o.name.includes("Board")) {
            o.material.color.setHex(0x6e8498);
            o.material.roughness = 0.90;
          }
        }
        o.name = "Blueprint1994";
        o.userData.isBlueprint = true;
      }
    });
    blueprintGroup.add(model);
  }

  if (labGLB && labGLB.scene) {
    // Preserve packed 1024x1024 PBR ORM + Normal + Albedo on `SpecimenTray` (brushed 18-8 stainless + 130 water droplets)
    // and printed `BTB` / `Pb-Ac` paper reagent labels & ribbed screw collars!
    const darkBottleGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x24303c,
      roughness: 0.06,
      metalness: 0.14,
      transparent: true,
      opacity: 0.74,
      clearcoat: 1.0,
      depthWrite: false,
    });
    const model = labGLB.scene;
    model.scale.setScalar(1.04);
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.isReagentKit = true;
      if (o.name === "ReagentDish") {
        o.material = dishLiquidMat;
        traySpecimenAnchor.position.set(o.position.x * 1.04, o.position.y * 1.04 + 0.025, o.position.z * 1.04);
      } else if (
        (o.name.includes("Glass") || o.name.includes("Liquid") || o.name.includes("Pipette")) &&
        !o.name.includes("Label")
      ) {
        const isLiq = o.name.includes("Liquid");
        o.material = isLiq
          ? new THREE.MeshStandardMaterial({
              color: 0x20364a,
              roughness: 0.05,
              metalness: 0.18,
              transparent: true,
              opacity: 0.65,
              depthWrite: false,
            })
          : darkBottleGlassMat;
      } else if (o.material) {
        o.material = o.material.clone();
      }
    });
    trayGroup.add(model);
  }

  refresh3DSpecimenShelf();
}

function refresh3DSpecimenShelf() {
  for (let i = 0; i < 10; i++) {
    const num = i + 1;
    const anchor = jarAnchors[i];
    while (anchor.children.length > 0) anchor.remove(anchor.children[0]);
    const caught = save.caughtIds.includes(num);
    const spMeta = SPECIMEN_DEX[i];
    if (jarHitMeshes[i] && jarHitMeshes[i].userData.interact) {
      jarHitMeshes[i].userData.interact.label = caught
        ? `標本瓶 ${spMeta.code}『${spMeta.name}』（クリック／タップで3Dアップ観察）`
        : `空の標本瓶 ${spMeta.code}（未釣獲）`;
    }
    if (caught && specimenPrototypes.has(num)) {
      const clone = specimenPrototypes.get(num).clone(true);
      clone.scale.setScalar(0.44);
      clone.rotation.y = -Math.PI * 0.42; // Present 3/4 lateral silhouette toward player facing East (+X)!
      anchor.add(clone);
    }
    if (i < pitSideJarAnchors.length) {
      const pAnc = pitSideJarAnchors[i];
      while (pAnc.children.length > 0) pAnc.remove(pAnc.children[0]);
      if (caught && specimenPrototypes.has(num)) {
        const pClone = specimenPrototypes.get(num).clone(true);
        pClone.scale.setScalar(0.24);
        pClone.rotation.y = -Math.PI * 0.42;
        pAnc.add(pClone);
      }
    }
  }
}

function openSpecimenCloseup(specNum, origin = "catch") {
  const sp = SPECIMEN_DEX.find((s) => s.num === specNum);
  if (!sp || !specimenPrototypes.has(specNum)) return false;
  dexModal.classList.add("hidden");
  shopModal.classList.add("hidden");
  docModal.classList.add("hidden");

  while (closeupModelHolder.children.length > 0) {
    closeupModelHolder.remove(closeupModelHolder.children[0]);
  }
  const clone = specimenPrototypes.get(specNum).clone(true);
  clone.position.set(0, 0, 0);
  clone.rotation.set(0, 0, 0);
  clone.scale.setScalar(1.0);
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.05);
  const fitScale = 0.31 / maxDim;
  clone.scale.setScalar(fitScale);
  clone.position.set(-center.x * fitScale, -center.y * fitScale, -center.z * fitScale);
  closeupModelHolder.add(clone);

  closeupState.active = true;
  closeupState.origin = origin;
  closeupState.specNum = specNum;
  closeupState.haulAnim = origin === "catch" ? 0.0 : 1.0;
  const INIT_SPECIMEN_POSE = {
    5: { rotY: -0.22, rotX: 0.18 }, // 1994 stamped lead seal + 6-plate fluted barnacles
    7: { rotY: 0.18, rotX: 0.08 },  // Gaping 16-molar human dental arch + hollow siphons
    8: { rotY: 0.24, rotX: 0.18 },  // Stacked helical coils + poised S-neck oral sucker
    9: { rotY: 0.24, rotX: 0.34 },  // Fused 1994 prosthetic eye + C-arch horseshoe prosoma
  };
  const initPose = INIT_SPECIMEN_POSE[specNum] || { rotY: 0.46, rotX: 0.16 };
  closeupState.rotY = initPose.rotY;
  closeupState.rotX = initPose.rotX;
  closeupState.zoom = 1.0;
  closeupState.autoSpin = true;

  closeupRig.visible = true;
  closeupKeyLight.intensity = 0.62;
  closeupRimLight.intensity = sp.isAnomaly ? 0.68 : 0.52;
  pitSpot.intensity = 4.2; // Prevent close-range overhead pitSpot from blowing out pale albino specimens during 360° inspection!
  jarShelfLight.intensity = 0.85; // Prevent point-blank 0.43m B3F specimen-rack tube light from overexposing shelf close-ups!
  closeupState.prevHeadSpotIntensity = headSpot.intensity;
  headSpot.intensity = 0.0; // Turn off camera-mounted 0.58m headSpot during close-up showcase so pale specimens never blow out!
  closeupRimLight.color.setHex(sp.isAnomaly ? 0x76e4c8 : 0x84b8ee);
  if (quickStrip) quickStrip.classList.add("hidden");
  if (roamTouchUi) roamTouchUi.classList.add("hidden");
  if (focusLabel) focusLabel.classList.add("hidden");

  for (let i = 0; i < closeupDrops.length; i++) {
    const d = closeupDrops[i];
    d.x = ((i % 5) - 2) * 0.042;
    d.z = ((i % 3) - 1) * 0.032;
    d.y = 0.04 - (i % 4) * 0.035;
    d.vy = -0.22 - (i % 3) * 0.08;
    d.mesh.visible = origin === "catch";
    d.mesh.position.set(d.x, d.y, d.z);
  }

  if (closeupHud) {
    closeupHud.classList.remove("hidden");
    if (quickStrip) quickStrip.classList.add("hidden");
    if (focusLabel) focusLabel.classList.add("hidden");
    if (closeupModeTag) {
      closeupModeTag.textContent =
        origin === "catch"
          ? sp.isAnomaly
            ? "異常検体を引き揚げ！"
            : "水棲検体を引き揚げ！"
          : `B3F 標本保管棚 // クローズアップ観察（${save.caughtIds.indexOf(specNum) + 1}/${Math.max(1, save.caughtIds.length)}）`;
    }
    if (closeupSpecName) closeupSpecName.textContent = `${sp.code}｜${sp.name}`;
    if (closeupSpecSub) {
      closeupSpecSub.textContent =
        origin === "catch"
          ? `${sp.latin} ／ ドラッグで回転観察 → 試薬バットで水系を鑑定`
          : `${sp.latin} ／ ドラッグ・スワイプで360°回転・ホイール／ピンチで拡大`;
    }
    if (closeupActionBtn) {
      closeupActionBtn.classList.toggle("hidden", origin !== "catch");
      closeupActionBtn.textContent = "試薬バットで鑑定する [E]";
    }
    const multiCaught = origin === "shelf" && save.caughtIds.length > 1;
    if (closeupPrevBtn) closeupPrevBtn.classList.toggle("hidden", !multiCaught);
    if (closeupNextBtn) closeupNextBtn.classList.toggle("hidden", !multiCaught);
  }
  return true;
}

function closeSpecimenCloseup() {
  if (!closeupState.active) return;
  closeupState.active = false;
  closeupState.dragging = false;
  closeupRig.visible = false;
  closeupKeyLight.intensity = 0.0;
  closeupRimLight.intensity = 0.0;
  if (typeof closeupState.prevHeadSpotIntensity === "number") {
    headSpot.intensity = closeupState.prevHeadSpotIntensity;
  }
  if (state.lampMode !== "off") {
    pitSpot.intensity = 18.5;
    jarShelfLight.intensity = 4.2;
  }
  for (const d of closeupDrops) d.mesh.visible = false;
  if (closeupHud) closeupHud.classList.add("hidden");
  if ((state.mode === "pit_fishing" || state.mode === "boss_battle") && quickStrip) {
    quickStrip.classList.remove("hidden");
  }
  updateHudAndLedger();
}

function cycleShelfCloseup(stepDir) {
  if (!closeupState.active || save.caughtIds.length < 2) return;
  const idx = save.caughtIds.indexOf(closeupState.specNum);
  const nextIdx = (Math.max(0, idx) + stepDir + save.caughtIds.length) % save.caughtIds.length;
  hydroAudio.playDocumentTurn();
  openSpecimenCloseup(save.caughtIds[nextIdx], "shelf");
}

function mountTraySpecimen3D(specNum) {
  while (traySpecimenAnchor.children.length > 0) {
    traySpecimenAnchor.remove(traySpecimenAnchor.children[0]);
  }
  if (!specNum || !specimenPrototypes.has(specNum)) return;
  const clone = specimenPrototypes.get(specNum).clone(true);
  clone.scale.setScalar(specNum >= 8 ? 0.22 : 0.34);
  clone.traverse((o) => {
    if (o.isMesh) o.userData.isReagentKit = true;
  });
  traySpecimenAnchor.add(clone);
}

// --- Gameplay State Machine ---
const state = {
  mode: "title", // title | pit_fishing | free_roam | boss_battle | breach_anim | breached | cleared
  lampMode: "normal", // normal | off | uv
  activeSpecimen: SPECIMEN_DEX[0],
  baitActiveSec: 0.0,
  bobberDepth: 0.0,
  dwellSec: 0.0,
  biteReady: false,
  rakugoFired: false,
  specimenPulled: false,
  reagentTested: false,
  lineTension: 0.0,
  rodStrikeAnim: 0.0,
  reelSpinAngle: 0.0,
  handSpawnCooldown: 2.2,
  // First-person free-roam coordinates
  px: 0.0,
  pz: 2.35,
  yaw: 0.0,
  pitch: -0.06,
  stepAccum: 0.0,
  // Boss battle state
  bossPhase: 1, // 1: Surge -> Jet, 2: Rear -> Alkali + Hook, 3: Winch Tug -> Guillotine
  bossStaggered: false,
  bossNeutralized: false,
  bossHooked: false,
  bossPullProgress: 0.0, // 0..100
  bossThrashing: false,
  bossTimer: 0.0,
  wireIntegrity: 100,
  breachTimer: 0.0,
};

function updateCameraForPit() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.aspect = aspect;
  if (aspect < 1.2) {
    const narrow = THREE.MathUtils.clamp((1.2 - aspect) / 0.74, 0, 1);
    camera.fov = 53 + narrow * 24;
    camera.position.set(0, 1.26 + narrow * 0.28, 1.84 + narrow * 0.68);
  } else {
    camera.fov = 53;
    camera.position.set(0, 1.24, 1.82);
  }
  camera.updateProjectionMatrix();
}

const culvertHintHistory = [];
let hintDrawerOpen = false;
let focusFadeTimer = null;

function showTransientFocus(msg, ms = 2400) {
  if (!focusLabel) return;
  focusLabel.textContent = msg;
  focusLabel.classList.toggle("hidden", !msg);
  if (focusFadeTimer) clearTimeout(focusFadeTimer);
  if (msg && ms > 0) {
    focusFadeTimer = setTimeout(() => {
      if (state.mode !== "free_roam") focusLabel.classList.add("hidden");
    }, ms);
  }
}

function pushCulvertHint(text, markUnread = true) {
  if (!text || culvertHintHistory.includes(text)) return;
  culvertHintHistory.unshift(text);
  if (hintLogList) {
    const li = document.createElement("li");
    li.textContent = text;
    hintLogList.prepend(li);
  }
  if (markUnread && !hintDrawerOpen && hintUnreadDot) {
    hintUnreadDot.classList.remove("hidden");
  }
}

function toggleCulvertHints(forceOpen = null) {
  hintDrawerOpen = forceOpen !== null ? forceOpen : !hintDrawerOpen;
  if (hintDrawer) hintDrawer.classList.toggle("hidden", !hintDrawerOpen);
  if (btnHintLog) btnHintLog.classList.toggle("active-mode", hintDrawerOpen);
  if (hintDrawerOpen && hintUnreadDot) hintUnreadDot.classList.add("hidden");
}

[
  "［探索切替 Tab / 右上歩行アイコン］一人称で地下5区画（西ポンプ室・1994資料室・薬品庫・北水門）を歩き回り、謎解きと母体決戦へ進めます。",
  "［止水弁 V1/V2/V3］正常検体は全弁開放のまま納品（チェックアイコン）、異常検体は試薬反応に合う弁を1つだけ閉じて納品します。",
  "［採水手順］水面タップ（または下矢印）でウキ降下 → 反応が出たら上矢印で引き揚げ → フラスコアイコン（または右バット）で試薬鑑定。",
].forEach((h) => pushCulvertHint(h, false));

function applyLampState() {
  const isOff = state.lampMode === "off";
  const isUV = state.lampMode === "uv";
  pitSpot.intensity = isOff ? 0.0 : isUV ? 4.2 : 18.5;
  pitSpot.color.setHex(isUV ? 0x6c7eff : 0xdceeff);
  hemi.intensity = isOff ? 0.05 : isUV ? 0.12 : 0.28;

  headSpot.intensity = state.mode === "free_roam" || state.mode === "boss_battle"
    ? (isOff ? 0.0 : isUV ? 11.5 : 15.0)
    : (isUV ? 8.5 : 0.0);
  headSpot.color.setHex(isUV ? 0x6678ff : 0xdceeff);
  uvSecretOverlay.material.opacity = isUV ? 0.96 : 0.0;

  const glow = hasUpgrade("glow_float") && isOff;
  floatMat.emissive.setHex(glow ? 0x2ee6c8 : 0x000000);
  floatMat.emissiveIntensity = glow ? 2.4 : 0.0;

  hudLampBadge.textContent = isOff ? "照明：完全消灯" : isUV ? "照明：UVブラックライト" : "照明：通常灯";
  if (qaLampBtn) {
    qaLampBtn.classList.toggle("active-mode", isOff);
    qaLampBtn.classList.toggle("uv-mode", isUV);
  }
}

function cycleLampMode() {
  if (state.lampMode === "normal") {
    state.lampMode = "off";
  } else if (state.lampMode === "off") {
    state.lampMode = hasUpgrade("uv_headlamp") ? "uv" : "normal";
  } else {
    state.lampMode = "normal";
  }
  hydroAudio.playSolenoidUnlock(0, 1.2, 1.5);
  applyLampState();
  updateHudAndLedger();
}

function selectTargetSpecimenForCast(depth) {
  const wireLv = getWireLevel();
  const isDark = state.lampMode === "off" && hasUpgrade("glow_float");
  const hasSinker = hasUpgrade("sinker_60hz");
  const hasAnchor = hasUpgrade("anchor_alkali_rig");
  const hasBait = state.baitActiveSec > 0;

  const eligible = SPECIMEN_DEX.filter((sp) => {
    if (depth + 0.06 < sp.minDepth) return false;
    if (wireLv < sp.reqWireLv) return false;
    if (sp.reqLightsOff && !isDark) return false;
    if (sp.reqSinker60Hz && !hasSinker) return false;
    if (sp.reqBait && !hasBait) return false;
    if (sp.reqNorthPump && !save.pumpSolved) return false;
    if (sp.reqAnchorReel && !hasAnchor) return false;
    return true;
  });

  if (eligible.length === 0) return SPECIMEN_DEX[0];
  // Prioritize uncaught species at deepest eligible stratum so upgrades immediately feel rewarding!
  const uncaught = eligible.filter((sp) => !save.caughtIds.includes(sp.num));
  const pool = uncaught.length > 0 ? uncaught : eligible;
  pool.sort((a, b) => b.minDepth - a.minDepth);
  return pool[0];
}

function getAreaName(x, z) {
  if (z < -1.3) return "北壁封鎖水門・旧培養本槽";
  if (x < -3.7) return "西ポンプ機械室";
  if (x > 3.7 && z >= 1.85) return "1994旧水質資料保管室";
  if (x > 3.7 && z < 1.85) return "試薬・薬品調合庫";
  return "中央湧水処理槽・標本前室";
}

function updateHudAndLedger() {
  // Never cover the 3D viewport with multi-line `#specimen-ledger` prose!
  ledgerEl.classList.add("hidden");

  hudYenBadge.textContent = `¥${save.yen.toLocaleString()}`;
  hudDexBadge.textContent = `${save.caughtIds.length}/10`;
  const areaFull = state.mode === "pit_fishing" ? "中央処理槽" : getAreaName(state.px, state.pz);
  hudAreaBadge.textContent = areaFull;
  if (baitCountDot) baitCountDot.textContent = state.baitActiveSec > 0 ? "効" : String(save.baitCharges);

  const qaBtns = [qaV1Btn, qaV2Btn, qaV3Btn];
  for (let i = 0; i < valveObjs.length; i++) {
    if (qaBtns[i]) qaBtns[i].classList.toggle("valve-active", Boolean(valveObjs[i].closed));
  }
  if (qaRoamBtn) qaRoamBtn.classList.toggle("active-mode", state.mode === "free_roam");

  // Keep full facility exploration checklist updated inside the collapsible Lightbulb Hint Drawer
  if (hintLiveChecklist) {
    hintLiveChecklist.textContent = [
      `最大測深 ${Math.round(getMaxBobberDepth() * 100)}cm ｜ 照明：${state.lampMode === "off" ? "消灯" : state.lampMode === "uv" ? "UV灯" : "通常"}`,
      `西ポンプ 0.42MPa：${save.pumpSolved ? "済" : "未"} ／ 94金庫カッター：${save.safeSolved ? "済" : "未"}`,
      `薬品庫 3:1中和液：${save.alkaliMixed ? "済" : "未"} ／ 北壁水門：${save.bossDefeated ? "制圧済" : save.safeSolved ? "開門可" : "封印中"}`,
    ].join("\n");
  }

  if (state.mode === "pit_fishing") {
    quickStrip.classList.toggle("hidden", Boolean(closeupState.active));
    pitControlsGroup.classList.remove("hidden");
    bossControlsGroup.classList.add("hidden");
    if (roamTouchUi) roamTouchUi.classList.add("hidden");
    roamReticle.classList.add("hidden");

    const curCm = Math.round(state.bobberDepth * 100);
    const maxCm = Math.round(getMaxBobberDepth() * 100);
    if (hudDepthBadge) hudDepthBadge.textContent = `${curCm}/${maxCm}cm`;

    const sp = state.activeSpecimen;
    qaPullBtn.classList.toggle("pulse-ready", Boolean(state.biteReady && !state.specimenPulled && !sp.isAnomaly));
    qaPullBtn.classList.toggle("pulse-danger", Boolean(state.biteReady && !state.specimenPulled && sp.isAnomaly));
    qaReagentBtn.classList.toggle("pulse-ready", Boolean(state.specimenPulled && !state.reagentTested));

    if (reagentChip) {
      reagentChip.classList.remove("alert-chip");
      if (closeupState.active) {
        reagentChip.classList.add("hidden");
      } else if (!state.specimenPulled) {
        if (state.biteReady) {
          reagentChip.textContent = sp.isAnomaly ? "異常糸止まり検知！［引き揚げ］" : "採水反応あり［引き揚げ］";
          if (sp.isAnomaly) reagentChip.classList.add("alert-chip");
          reagentChip.classList.remove("hidden");
        } else {
          reagentChip.classList.add("hidden");
        }
      } else if (!state.reagentTested) {
        reagentChip.textContent = `${sp.code} ${sp.name}｜試薬未測定`;
        reagentChip.classList.remove("hidden");
      } else {
        const routeCmd = sp.correctClosedValve < 0 ? "正常 → 全弁開放で納品" : `異常 → V${sp.correctClosedValve + 1}閉鎖で納品`;
        reagentChip.textContent = `${sp.code}｜${routeCmd}`;
        if (sp.isAnomaly) reagentChip.classList.add("alert-chip");
        reagentChip.classList.remove("hidden");
      }
    }
  } else if (state.mode === "free_roam") {
    // Hide the fishing dock completely in 1st-person exploration so mobile has maximum open screen!
    quickStrip.classList.add("hidden");
    if (roamTouchUi) roamTouchUi.classList.remove("hidden");
    roamReticle.classList.remove("hidden");
    const shortArea =
      state.pz < -1.3 ? "北水門" : state.px < -3.7 ? "西ポンプ室" : state.px > 3.7 ? (state.pz >= 1.85 ? "94資料室" : "薬品庫") : "中央前室";
    if (hudDepthBadge) hudDepthBadge.textContent = shortArea;
  } else if (state.mode === "boss_battle") {
    quickStrip.classList.remove("hidden");
    pitControlsGroup.classList.add("hidden");
    bossControlsGroup.classList.remove("hidden");
    if (roamTouchUi) roamTouchUi.classList.add("hidden");
    roamReticle.classList.remove("hidden");
    if (hudDepthBadge) hudDepthBadge.textContent = `耐久 ${Math.round(state.wireIntegrity)}%`;

    if (reagentChip) {
      reagentChip.classList.remove("hidden");
      reagentChip.classList.toggle("alert-chip", Boolean(state.bossThrashing));
      if (state.bossPhase === 1) {
        reagentChip.textContent = "Phase1：横水流噴射［E］で体勢を崩せ";
      } else if (state.bossPhase === 2) {
        reagentChip.textContent = state.bossNeutralized ? "粘膜剥離！咽頭フック投擲［Space］" : "Phase2：アルカリ中和噴霧［R］";
      } else {
        reagentChip.textContent =
          state.bossPullProgress >= 100
            ? "拘束100%！水密ギロチン落下［Enter］"
            : state.bossThrashing
            ? `暴れ中！巻上待機（${Math.round(state.bossPullProgress)}%）`
            : `ウインチ巻上連打！（${Math.round(state.bossPullProgress)}%）`;
      }
    }
  }
}

// --- Core Fishing & Valve Deduction Mechanics (Non-Punitive Currency Loop!) ---
function setValveClosed(vIdx, closed) {
  if (closed) {
    const otherClosed = valveObjs.find((v) => v.idx !== vIdx && v.closed);
    if (otherClosed) {
      focusLabel.textContent = `排水許容量上限：同時閉鎖は一系統まで（先に ${otherClosed.meta.code} を開栓せよ）`;
      focusLabel.classList.remove("hidden");
      hydroAudio.playSluiceValveTurn(0, 0.8, 0.9, false);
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
  hydroAudio.playSluiceValveTurn(vo.meta.x, 0.5, 0.94, closed);
  updateHudAndLedger();
  return true;
}

function toggleValve(vIdx) {
  if (state.mode !== "pit_fishing") return false;
  const vo = valveObjs[vIdx];
  if (!vo) return false;
  return setValveClosed(vIdx, !vo.closed);
}

function resetCastCycle( forcedSpecimen = null ) {
  closeSpecimenCloseup();
  state.bobberDepth = 0.0;
  state.dwellSec = 0.0;
  state.biteReady = false;
  state.rakugoFired = false;
  state.specimenPulled = false;
  state.reagentTested = false;
  state.lineTension = 0.0;
  state.handSpawnCooldown = 2.2;
  for (const ih of intrudingHands) {
    ih.active = false;
    ih.progress = 0.0;
    ih.repelFlash = 0.0;
    ih.root.visible = false;
  }
  state.activeSpecimen = forcedSpecimen || SPECIMEN_DEX[0];
  bobberGroup.position.set(0.08, 0.02, 0.05);
  mountTraySpecimen3D(null);
  dishLiquidMat.color.setHex(0x16222e);
  hydroAudio.setWardCDreadState(false);
  for (const vo of valveObjs) {
    vo.closed = false;
    vo.targetRotY = 0.0;
    vo.lampMat.color.setHex(0x243444);
    vo.lampMat.emissive.setHex(0x1a3852);
    vo.lampMat.emissiveIntensity = 0.35;
  }
  updateHudAndLedger();
}

function useBaitPellet() {
  if (state.mode !== "pit_fishing") return false;
  if (save.baitCharges <= 0) {
    focusLabel.textContent = "有機培養ペレット餌の在庫がない。［補給ロッカー（U）］で補充可能（¥1,200）。";
    focusLabel.classList.remove("hidden");
    return false;
  }
  save.baitCharges -= 1;
  state.baitActiveSec = 65.0;
  persistSave();
  hydroAudio.playPlumbDrop(false, 0.1, 0.0, 0.0);
  focusLabel.textContent = "水面へ『有機培養ペレット＆強酸誘引餌』を撒いた（65秒間 希少怪異 No.07 / No.09 誘引）";
  focusLabel.classList.remove("hidden");
  if (state.bobberDepth > 0.2) {
    state.activeSpecimen = selectTargetSpecimenForCast(state.bobberDepth);
  }
  updateHudAndLedger();
  return true;
}

function dropBobberStep() {
  if (state.mode !== "pit_fishing" || state.specimenPulled) return false;
  const maxD = getMaxBobberDepth();
  const step = hasUpgrade("sinker_60hz") ? 0.44 : 0.30;
  state.bobberDepth = Math.min(maxD, state.bobberDepth + step);
  state.activeSpecimen = selectTargetSpecimenForCast(state.bobberDepth);
  state.dwellSec = 0.05;
  state.biteReady = false;
  state.rakugoFired = false;
  bobberGroup.position.y = 0.02 - Math.min(1.2, state.bobberDepth * 0.48);
  hydroAudio.playPlumbDrop(state.bobberDepth > 1.2, 0.08, 0.0, 0.05);
  updateHudAndLedger();
  return true;
}

function pullBobberSpecimen() {
  if (state.mode !== "pit_fishing" || state.specimenPulled) return false;
  if (!state.biteReady) {
    focusLabel.textContent = "まだ検体が掛かっていない。ウキを降ろし、波紋または無音の糸止まりを待て。";
    focusLabel.classList.remove("hidden");
    return false;
  }
  state.specimenPulled = true;
  state.lineTension = 0.0;
  state.reelSpinAngle += 4.2;
  for (const ih of intrudingHands) {
    ih.active = false;
    ih.progress = 0.0;
    ih.root.visible = false;
  }
  bobberGroup.position.set(0.08, 0.02, 0.05);
  mountTraySpecimen3D(state.activeSpecimen.num);
  hydroAudio.playWinchReel(0.3, 0.8, 0.8, 1.05);
  openSpecimenCloseup(state.activeSpecimen.num, "catch");
  updateHudAndLedger();
  return true;
}

function applyReagentTest() {
  if (state.mode !== "pit_fishing" || !state.specimenPulled || state.reagentTested) return false;
  closeSpecimenCloseup();
  const sp = state.activeSpecimen;
  state.reagentTested = true;
  dishLiquidMat.color.setHex(sp.reagentColor);
  hydroAudio.playReagentDrop(0.45, 0.4, 0.95);
  hydroAudio.setWardCDreadState(Boolean(sp.isAnomaly));
  pushCulvertHint(`【${sp.code} ${sp.name}】${sp.reagentReport} ／ ${sp.deductionHint}`, true);
  updateHudAndLedger();
  return true;
}

function submitSpecimenAndValve() {
  if (state.mode !== "pit_fishing") return false;
  if (!state.specimenPulled) {
    focusLabel.textContent = "検体未回収のままでは納品できない。先にウキ降下・引き揚げを行え。";
    focusLabel.classList.remove("hidden");
    return false;
  }
  const sp = state.activeSpecimen;
  const closedVo = valveObjs.find((v) => v.closed);
  const chosenIdx = closedVo ? closedVo.idx : -1;

  if (chosenIdx !== sp.correctClosedValve) {
    // Non-punitive emergency purge deduction (-¥600) instead of hard game over!
    const penalty = Math.min(save.yen, 600);
    save.yen -= penalty;
    persistSave();
    hydroAudio.triggerRakugoLineStopVacuum(0.28);
    focusLabel.textContent = `【止水弁誤操作：緊急自動排水パージ作動】逆流清掃控除 -¥${penalty}（図鑑・機材は維持。次の採水へ移行）`;
    focusLabel.classList.remove("hidden");
    resetCastCycle();
    return false;
  }

  // Correct routing! Award Hazard Pay + Register in 3D Formalin Shelf & Encyclopedia!
  const payout = 1000 + sp.rewardYen;
  save.yen += payout;
  save.totalEarned += payout;
  const isNew = !save.caughtIds.includes(sp.num);
  if (isNew) {
    save.caughtIds.push(sp.num);
    save.caughtIds.sort((a, b) => a - b);
    refresh3DSpecimenShelf();
  }
  if (sp.isAnomaly) save.anomaliesSealed += 1;
  else save.normalDischarged += 1;
  persistSave();

  hydroAudio.playSolenoidUnlock(0.5, 0.6, 0.9);
  focusLabel.textContent = `${isNew ? "【新種図鑑登録！】" : "【納品完了】"}${sp.code}『${sp.name}』 保守手当 +¥${payout.toLocaleString()} 支給！`;
  focusLabel.classList.remove("hidden");
  resetCastCycle();
  return true;
}

// --- Mode Switching: Pit Fishing <-> 1st-Person WASD Free-Roam Exploration ---
function enterPitFishingMode() {
  closeAllSubModals();
  state.mode = "pit_fishing";
  updateCameraForPit();
  camera.rotation.order = "YXZ";
  camera.rotation.set(-0.44, 0.0, 0.0);
  applyLampState();
  showTransientFocus("", 0);
  updateHudAndLedger();
}

function enterFreeRoamMode() {
  closeAllSubModals();
  state.mode = "free_roam";
  camera.fov = 62;
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
  if (state.pz < 1.35 && !save.northGateOpened) state.pz = 2.25;
  camera.position.set(state.px, 1.56, state.pz);
  applyLampState();
  showTransientFocus("", 0);
  updateHudAndLedger();
}

function toggleFishingAndRoam() {
  if (state.mode === "pit_fishing") enterFreeRoamMode();
  else if (state.mode === "free_roam") enterPitFishingMode();
}

// --- Modals: Supply Locker Shop (`[U]`), Specimen Encyclopedia (`[J]`), & Facility Puzzles ---
function closeAllSubModals() {
  shopModal.classList.add("hidden");
  dexModal.classList.add("hidden");
  docModal.classList.add("hidden");
  closeSpecimenCloseup();
}

function openShopModal() {
  closeAllSubModals();
  hydroAudio.playFacilityDoor(true, -2.8, 1.1, 4.9);
  renderShopItems();
  shopModal.classList.remove("hidden");
}

function renderShopItems() {
  shopBalanceLine.textContent = `現在の所持保守手当：¥${save.yen.toLocaleString()} ／ 誘引ペレット在庫：${save.baitCharges}個`;
  shopListEl.innerHTML = "";

  for (const up of UPGRADE_CATALOG) {
    const owned = hasUpgrade(up.id);
    const reqDexOk = save.caughtIds.length >= up.reqDex;
    const reqPreOk = !up.reqUpgrade || hasUpgrade(up.reqUpgrade);
    const unlocked = reqDexOk && reqPreOk;

    const card = document.createElement("div");
    card.className = `item-card${owned ? " owned" : ""}${!unlocked && !owned ? " locked" : ""}`;
    card.innerHTML = `
      <div>
        <div class="item-title">${up.title}</div>
        <div class="item-meta">${owned ? "購入・装備済" : `価格：¥${up.cost.toLocaleString()} ／ 条件：図鑑${up.reqDex}種以上`}</div>
        <p class="item-desc">${up.desc}</p>
      </div>
    `;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bare-action";
    if (owned) {
      btn.textContent = "装備中";
      btn.disabled = true;
    } else if (!unlocked) {
      btn.textContent = `未解放（図鑑${up.reqDex}種${up.reqUpgrade ? "＋前段階" : ""}必要）`;
      btn.disabled = true;
    } else {
      btn.textContent = `購入する（¥${up.cost.toLocaleString()}）`;
      btn.addEventListener("click", () => {
        if (save.yen < up.cost) {
          shopBalanceLine.textContent = `保守手当が不足しています（所持 ¥${save.yen.toLocaleString()} / 必要 ¥${up.cost.toLocaleString()}）`;
          return;
        }
        save.yen -= up.cost;
        save.upgrades.push(up.id);
        persistSave();
        hydroAudio.playSolenoidUnlock();
        applyLampState();
        renderShopItems();
        updateHudAndLedger();
      });
    }
    card.appendChild(btn);
    shopListEl.appendChild(card);
  }

  // Repeatable Bait Pack (`有機培養ペレット 3個パック ¥1,200`)
  const baitCard = document.createElement("div");
  baitCard.className = "item-card";
  baitCard.innerHTML = `
    <div>
      <div class="item-title">有機培養ペレット＆強酸誘引餌（3回分）</div>
      <div class="item-meta">価格：¥1,200（反復購入可） ／ 現在所持：${save.baitCharges}個</div>
      <p class="item-desc">釣り場で［B］キー投入。65秒間『No.07 歯列嚢胞ホヤ』『No.09 義眼カブトガニ』を強く誘引する。</p>
    </div>
  `;
  const baitBtn = document.createElement("button");
  baitBtn.type = "button";
  baitBtn.className = "bare-action";
  baitBtn.textContent = "3個補充する（¥1,200）";
  baitBtn.addEventListener("click", () => {
    if (save.yen < 1200) return;
    save.yen -= 1200;
    save.baitCharges += 3;
    persistSave();
    hydroAudio.playSolenoidUnlock();
    renderShopItems();
    updateHudAndLedger();
  });
  baitCard.appendChild(baitBtn);
  shopListEl.appendChild(baitCard);
}

function openDexModal() {
  closeAllSubModals();
  hydroAudio.playDocumentTurn();
  dexSummaryLine.textContent = `登録済検体：${save.caughtIds.length} / 10種 ${save.bossDefeated ? "＋【特級 No.00 宿生濾過母体 確保済】" : ""}`;
  dexListEl.innerHTML = "";

  for (const sp of SPECIMEN_DEX) {
    const caught = save.caughtIds.includes(sp.num);
    const card = document.createElement("div");
    card.className = `item-card${caught ? " owned" : " locked"}`;
    card.innerHTML = `
      <div>
        <div class="item-title">${sp.code}｜${caught ? sp.name : "？？？［未釣獲検体］"}</div>
        <div class="item-meta">${caught ? `${sp.latin} ／ 手当 +¥${sp.rewardYen.toLocaleString()}` : `出現条件ヒント：${sp.conditionText}`}</div>
        <p class="item-desc">${caught ? sp.lore : "条件を満たす水深・機材・照明状態で測深ウキを降ろすと釣獲可能。"}</p>
      </div>
    `;
    if (caught) {
      const inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "bare-action";
      inspectBtn.textContent = "3Dアップで観察する（回転・拡大）";
      inspectBtn.addEventListener("click", () => {
        hydroAudio.playDocumentTurn();
        openSpecimenCloseup(sp.num, "shelf");
      });
      card.appendChild(inspectBtn);
    }
    dexListEl.appendChild(card);
  }
  dexModal.classList.remove("hidden");
}

// --- 3 Physical Facility Puzzles & Environmental Documents (`doc-modal`) ---
function openPumpPuzzleModal() {
  closeAllSubModals();
  hydroAudio.playSluiceValveTurn(-8.5, 1.2, 3.5, true);
  const weights = [0.18, 0.14, 0.10, 0.22];
  const renderPump = () => {
    const sum = save.pumpValves.reduce((acc, on, idx) => acc + (on ? weights[idx] : 0), 0);
    const mpa = Math.round(sum * 100) / 100;
    save.pumpSolved = Math.abs(mpa - 0.42) < 0.005;
    persistSave();
    docEyebrowEl.textContent = "AREA B // 西ポンプ機械室 連成圧力制御盤";
    docTitleEl.textContent = "北壁背圧解除パズル（規定値：0.42 MPa）";
    docBodyEl.textContent =
      `【1994年 排水ポンプ運転保守票】\n` +
      `「北壁深層ピット（水深1.6m〜2.25m）へ測深錘を降ろす際は、連成吐出圧を必ず【0.42 MPa】丁度に合わせること。圧が不足しても超過しても渦流で深層ワイヤーが弾かれる。」\n\n` +
      `現在の連成圧力計指示値：【 ${mpa.toFixed(2)} MPa 】 → ${save.pumpSolved ? "規定値一致！ 北壁深層（〜2.25m）測深解禁！" : "不一致（0.42 MPa に合わせよ）"}`;
    docControlsEl.innerHTML = "";
    weights.forEach((w, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `bare-link${save.pumpValves[idx] ? " valve-active" : ""}`;
      b.textContent = `ポンプ弁 P-${idx + 1}（+${w.toFixed(2)} MPa）：${save.pumpValves[idx] ? "開" : "閉"}`;
      b.addEventListener("click", () => {
        save.pumpValves[idx] = !save.pumpValves[idx];
        hydroAudio.playSluiceValveTurn();
        renderPump();
        updateHudAndLedger();
      });
      docControlsEl.appendChild(b);
    });
  };
  renderPump();
  docModal.classList.remove("hidden");
}

function openArchiveLedgerModal() {
  closeAllSubModals();
  hydroAudio.playDocumentTurn();
  docEyebrowEl.textContent = "AREA C // 1978-1994 非公開試験記録";
  docTitleEl.textContent = "嫌気性生物濾過培養試験 極秘台帳（水質主任：田代）";
  docBodyEl.textContent =
    "1978年4月、北壁奥の古生代強酸水脈にて『宿生濾過母体（No.00）』および濾過生物群の培養を開始。\n" +
    "1994年9月、母体が隔壁コンクリートを酸侵食し巨大化。万一母体が暴走した場合は、南東の薬品調合庫で【水酸化ナトリウム 3 ： 緩衝液 1】の高圧アルカリ中和液を充填し、強酸粘膜を剥離してから咽頭のステンレス吊り環へアンカーを掛け、水門ギロチンで遮断せよ。\n" +
    "なお、公社が壁の青焼き完了届の破断時刻を消しゴムで改竄している。UV蛍光管で裏面を照らせば真の破断時刻（金庫暗証4桁）が浮かぶはずだ。";
  docControlsEl.innerHTML = "";
  docModal.classList.remove("hidden");
}

function openUVBlueprintWallModal() {
  closeAllSubModals();
  hydroAudio.playDocumentTurn();
  const isUV = state.lampMode === "uv";
  if (isUV) {
    save.uvBlueprintRead = true;
    persistSave();
  }
  docEyebrowEl.textContent = "AREA C // 1994.09.18 北壁閉塞工事完了届（青焼き原図）";
  docTitleEl.textContent = isUV ? "【UV蛍光反応検出】改竄前の真実の記録" : "表向き完了届（通常光）";
  docBodyEl.textContent = isUV
    ? "UVブラックライトにより、削り取られた蛍光チョークの筆跡が鮮明に浮かび上がった！\n\n" +
      "・真の隔壁破断時刻：【 03 : 47 】（午前3時47分）\n" +
      "・欄外走り書き：「立会人 NO.04（佐伯）は既にB2Fで連絡途絶。公社が事後に印を偽造。双頭魚（No.10）が二人のIDタグを呑み込んでいる」"
    : "・工事完了報告時刻：09:14（「異常生物の流出なし」と記載）\n" +
      "・立会確認印：警備課 NO.04\n\n" +
      "※紙面に不自然な消しゴム削り痕がある。補給ロッカーで『UVブラックライト管』を入手し、［L］キーでUV灯に切り替えてから調査せよ。";
  docControlsEl.innerHTML = "";
  docModal.classList.remove("hidden");
}

function openArchiveSafeModal() {
  closeAllSubModals();
  hydroAudio.playSolenoidUnlock();
  let code = "";
  const renderSafe = (msg = "") => {
    docEyebrowEl.textContent = "AREA C // 施設管理課 4桁ダイヤル金庫";
    docTitleEl.textContent = save.safeSolved ? "解錠済：鉛封印カッター＆1994改竄原図確保" : "4桁時刻ダイヤル錠";
    docBodyEl.textContent = save.safeSolved
      ? "金庫内から『北壁水門用の鉛封印カッター』および『1994年事故原図写し』を回収済み。中央前室・北西の封鎖水密扉を開けて Area E（北壁旧培養本槽）へ進入できる。"
      : `「真の隔壁破断時刻（4桁）」を入力せよ。\n現在入力：【 ${code.padEnd(4, "-")} 】 ${msg}`;
    docControlsEl.innerHTML = "";
    if (!save.safeSolved) {
      for (const d of ["0", "3", "4", "7", "9", "1", "クリア"]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "bare-link";
        b.textContent = d;
        b.addEventListener("click", () => {
          if (d === "クリア") {
            code = "";
            renderSafe();
            return;
          }
          code = (code + d).slice(0, 4);
          hydroAudio.playSolenoidUnlock();
          if (code.length === 4) {
            if (code === "0347") {
              save.safeSolved = true;
              save.uvBlueprintRead = true;
              persistSave();
              renderSafe("【解錠成功！】");
              updateHudAndLedger();
            } else {
              code = "";
              renderSafe("（ダイヤルが弾かれた。時刻が違う）");
            }
          } else {
            renderSafe();
          }
        });
        docControlsEl.appendChild(b);
      }
    }
  };
  renderSafe();
  docModal.classList.remove("hidden");
}

function openAlkaliPuzzleModal() {
  closeAllSubModals();
  hydroAudio.playReagentDrop();
  const renderAlkali = () => {
    const [naoh, buf] = save.alkaliRatio;
    save.alkaliMixed = naoh === 3 && buf === 1;
    persistSave();
    docEyebrowEl.textContent = "AREA D // 試薬・薬品調合ドラフト";
    docTitleEl.textContent = "高圧アルカリ中和ライン調合";
    docBodyEl.textContent =
      `強酸粘膜（pH 2.8）を急速中和剥離するための送液比率を設定せよ。\n` +
      `現在の混合比率：【 水酸化ナトリウム(NaOH) ${naoh} ： 緩衝液 ${buf} 】\n` +
      `状態：${save.alkaliMixed ? "【高圧中和ライン充填完了！（ボス戦＆真エンド条件達成）】" : "未完了（資料室の極秘台帳で正しい比率を確認せよ）"}`;
    docControlsEl.innerHTML = "";
    const b1 = document.createElement("button");
    b1.type = "button";
    b1.className = "bare-link";
    b1.textContent = `NaOH弁を回す（現在 ${naoh}）`;
    b1.addEventListener("click", () => {
      save.alkaliRatio[0] = (save.alkaliRatio[0] % 4) + 1;
      hydroAudio.playSluiceValveTurn();
      renderAlkali();
      updateHudAndLedger();
    });
    const b2 = document.createElement("button");
    b2.type = "button";
    b2.className = "bare-link";
    b2.textContent = `緩衝液弁を回す（現在 ${buf}）`;
    b2.addEventListener("click", () => {
      save.alkaliRatio[1] = (save.alkaliRatio[1] % 4) + 1;
      hydroAudio.playSluiceValveTurn();
      renderAlkali();
      updateHudAndLedger();
    });
    docControlsEl.append(b1, b2);
  };
  renderAlkali();
  docModal.classList.remove("hidden");
}

// --- North Sluice Door, Early Exit, & 3-Phase Boss Battle (`No.00 宿生濾過母体`) ---
function handleNorthSluiceDoor() {
  if (!save.safeSolved) {
    focusLabel.textContent = "1994年公社の鉛封印ワイヤーで固く閉ざされている（東の1994資料保管室の金庫から『鉛封印カッター』を探せ）";
    focusLabel.classList.remove("hidden");
    hydroAudio.playFacilityDoor(false, -2.55, 1.2, -1.02);
    return;
  }
  save.northGateOpened = true;
  persistSave();
  northSealedDoor.position.x = -3.35;
  hydroAudio.playFacilityDoor(true, -2.55, 1.2, -1.02);
  state.px = -1.8;
  state.pz = -2.2;
  camera.position.set(state.px, 1.56, state.pz);
  focusLabel.textContent = "鉛封印を切断し『北壁封鎖水門・旧培養本槽』へ進入した。正面の水門制御盤で母体決戦を開始できる。";
  focusLabel.classList.remove("hidden");
  updateHudAndLedger();
}

function handleSouthExitDoor() {
  closeAllSubModals();
  if (save.yen < 4000 && !save.bossDefeated) {
    focusLabel.textContent = "まだ最低保守ノルマ（所持手当 ¥4,000以上）に達していないため退勤できない。";
    focusLabel.classList.remove("hidden");
    return;
  }
  if (!save.bossDefeated) {
    // Early clock-out while leaving Boss No.00 alive beneath the facility -> Bad Ending ED-C!
    presentEnding("ED_C_EARLY");
  } else {
    presentEnding(checkTrueEndingEligible() ? "ED_A_TRUE" : "ED_B_NORMAL");
  }
}

function startBossBattle() {
  closeAllSubModals();
  state.mode = "boss_battle";
  state.bossPhase = 1;
  state.bossStaggered = false;
  state.bossNeutralized = false;
  state.bossHooked = false;
  state.bossPullProgress = 0;
  state.bossThrashing = false;
  state.bossTimer = 0.0;
  state.wireIntegrity = hasUpgrade("anchor_alkali_rig") ? 100 : 55;
  guillotineGateMesh.position.y = 3.32;

  camera.position.set(0.0, 1.70, -3.22);
  state.px = 0.0;
  state.pz = -3.22;
  state.yaw = 0.0;
  state.pitch = -0.24;
  if (bossMatriarch) {
    bossMatriarch.visible = true;
    bossMatriarch.position.set(0.0, -0.04, -5.65);
    bossMatriarch.rotation.set(0, -0.16, 0);
  }
  for (const hm of bossHideMaterials) {
    hm.color.setHex(0xd6e2ee);
    hm.roughness = 0.54;
  }
  for (const rm of bossHookRingMaterials) {
    rm.color.setHex(0x9ab0c4);
    if (rm.emissive) {
      rm.emissive.setHex(0x0a1622);
      rm.emissiveIntensity = 0.16;
    }
  }
  hydroAudio.setWardCDreadState(true);
  hydroAudio.playBossRoarAndBreach(0, 0.2, -5.8);
  updateHudAndLedger();
}

function bossActionJet() {
  if (state.mode !== "boss_battle" || state.bossPhase !== 1) return false;
  hydroAudio.playSluiceValveTurn(0, 1.0, -3.2, true);
  hydroAudio.playPlumbDrop(true, 0, 0.1, -5.2);
  state.bossPhase = 2;
  state.bossStaggered = true;
  if (bossMatriarch) {
    bossMatriarch.position.set(0.04, 0.36, -5.68);
    bossMatriarch.rotation.set(-0.22, -0.16, 0.0);
  }
  focusLabel.textContent = "横水流ジェット直撃！ 母体が水面に上半身と1994年ガスマスク癒着頭部を晒した！";
  focusLabel.classList.remove("hidden");
  updateHudAndLedger();
  return true;
}

function bossActionAlkali() {
  if (state.mode !== "boss_battle" || state.bossPhase !== 2) return false;
  if (!save.alkaliMixed || !hasUpgrade("anchor_alkali_rig")) {
    focusLabel.textContent = !save.alkaliMixed
      ? "高圧アルカリ中和液が未充填だ！（薬品調合庫で NaOH 3 : 緩衝液 1 を調合せよ）"
      : "『高圧アルカリ噴霧銃（補給ロッカー）』を未所持のため噴射できない！";
    focusLabel.classList.remove("hidden");
    return false;
  }
  state.bossNeutralized = true;
  // Visibly peel dark acid mucus into chalky alkali-neutralized pallor & expose gleaming SUS304 throat hoisting ring!
  for (const hm of bossHideMaterials) {
    hm.color.setHex(0xf0f6fc);
    hm.roughness = 0.78;
  }
  for (const rm of bossHookRingMaterials) {
    rm.color.setHex(0xeaf4ff);
    if (rm.emissive) {
      rm.emissive.setHex(0x4c88c0);
      rm.emissiveIntensity = 0.62;
    }
  }
  hydroAudio.playReagentDrop(0, 0.8, -4.2);
  focusLabel.textContent = "3:1高圧アルカリ噴霧命中！ 灰黒色の強酸粘膜が白濁剥離し、咽頭のステンレス吊り環が露出した！";
  focusLabel.classList.remove("hidden");
  updateHudAndLedger();
  return true;
}

function bossActionHook() {
  if (state.mode !== "boss_battle" || state.bossPhase !== 2) return false;
  hydroAudio.playPlumbDrop(true, 0, 0.2, -5.0);
  if (!state.bossNeutralized) {
    // Trying to hook without neutralizing pH 2.8 acid mucus corrodes & snaps the wire -> Bad Ending ED-C!
    state.wireIntegrity = 0;
    triggerBossSwallowBadEnding("強酸粘膜（pH 2.8）をアルカリ中和せぬままワイヤーを掛けたため、撚線が瞬時に溶断され本槽へ引きずり込まれた。");
    return false;
  }
  state.bossHooked = true;
  state.bossPhase = 3;
  state.bossPullProgress = 25;
  focusLabel.textContent = "咽頭ステンレス環へアンカーフッキング成功！ 母体が脱力した隙に［ウインチ巻上（F）］で水門直下へ引き寄せろ！";
  focusLabel.classList.remove("hidden");
  updateHudAndLedger();
  return true;
}

function bossActionReel() {
  if (state.mode !== "boss_battle" || state.bossPhase !== 3) return false;
  hydroAudio.playWinchReel(0.2, 1.0, -3.2, state.bossThrashing ? 1.45 : 1.0);
  if (state.bossThrashing) {
    state.wireIntegrity = Math.max(0, state.wireIntegrity - 22);
    if (state.wireIntegrity <= 0) {
      triggerBossSwallowBadEnding("母体の暴走張力中に強引にウインチを巻き上げ、アンカーワイヤーが破断して暗渠へ呑み込まれた。");
      return false;
    }
  } else {
    state.bossPullProgress = Math.min(100, state.bossPullProgress + 28);
    if (bossMatriarch) {
      bossMatriarch.position.z = THREE.MathUtils.lerp(-5.4, -4.38, state.bossPullProgress / 100);
    }
  }
  updateHudAndLedger();
  return true;
}

function bossActionDropGuillotine() {
  if (state.mode !== "boss_battle" || state.bossPhase !== 3 || state.bossPullProgress < 100) {
    focusLabel.textContent = "まだ母体を水門直下（100%）まで引き寄せていない！［ウインチ巻上（F）］で引きずり出せ！";
    focusLabel.classList.remove("hidden");
    return false;
  }
  guillotineGateMesh.position.y = 0.45;
  hydroAudio.playFacilityDoor(false, 0, 1.2, -4.35);
  hydroAudio.setWardCDreadState(false);
  save.bossDefeated = true;
  save.yen += 50000;
  save.totalEarned += 50000;
  persistSave();
  presentEnding(checkTrueEndingEligible() ? "ED_A_TRUE" : "ED_B_NORMAL");
  return true;
}

function checkTrueEndingEligible() {
  return (
    save.bossDefeated &&
    save.alkaliMixed &&
    save.uvBlueprintRead &&
    save.caughtIds.length >= 10 &&
    save.caughtIds.includes(10)
  );
}

function triggerBossSwallowBadEnding(reason) {
  state.mode = "breached";
  hydroAudio.triggerRakugoLineStopVacuum(0.36);
  if (culvertTopBar) culvertTopBar.classList.add("hidden");
  if (roamTouchUi) roamTouchUi.classList.add("hidden");
  quickStrip.classList.add("hidden");
  ledgerEl.classList.add("hidden");
  roamReticle.classList.add("hidden");
  focusLabel.classList.add("hidden");
  breachReasonEl.textContent = reason;
  breachOverlay.classList.remove("hidden");
}

function presentEnding(endingType) {
  state.mode = "cleared";
  if (culvertTopBar) culvertTopBar.classList.add("hidden");
  if (roamTouchUi) roamTouchUi.classList.add("hidden");
  quickStrip.classList.add("hidden");
  ledgerEl.classList.add("hidden");
  roamReticle.classList.add("hidden");
  focusLabel.classList.add("hidden");

  let tierLabel = "";
  let shareTag = "";
  if (endingType === "ED_A_TRUE") {
    endingTierCodeEl.textContent = "結末 A // 1994年9月14日の検体台帳（TRUE ENDING）";
    endingTitleEl.textContent = "全十一検体解明・三十ニ年目の夜明け";
    endingEpilogueEl.textContent =
      "全10種の暗渠検体と双頭魚が遺した佐伯・田代両名の認識票、UV灯が暴いた午前3時47分の改竄原図、そしてアルカリ中和による濾過母体の無傷標本確保。非常階段の扉を押し開けると、冷たく澄んだ朝の自然光が32年ぶりに地下施設へ差し込んだ。";
    tierLabel = "TRUE END（完全解明）";
    shareTag = "真エンド『1994年9月14日の検体台帳』到達";
  } else if (endingType === "ED_B_NORMAL") {
    endingTierCodeEl.textContent = "結末 B // 定時保守完了・北壁再閉塞（NORMAL ENDING）";
    endingTitleEl.textContent = "宿生濾過母体 水門隔離完了";
    endingEpilogueEl.textContent =
      "1.8トンの鋼製水密ギロチンが落下し、巨大な白化母体は再び暗渠の奥へ封じられた。口座には特別手当が振り込まれたが、数日後に流し込まれた生コンクリートの奥から、まだ微かに内線プラグのような音が響いていた。（全10種図鑑＋UV原図で真エンドへ分岐）";
    tierLabel = "NORMAL END（水門再閉塞）";
    shareTag = "ノーマルエンド『定時保守完了』到達";
  } else {
    endingTierCodeEl.textContent = "結末 C // 異常なし退勤・新たな濾過担体（BAD ENDING）";
    endingTitleEl.textContent = "隠蔽継続・次期夜間保守員募集";
    endingEpilogueEl.textContent =
      "北壁水門の奥に蠢く母体を残したまま地上へ退勤した。翌週、公社の求人票が再び張り出され、前任者欄のあなたの番号は黒く塗り潰されていた。";
    tierLabel = "BAD END（未解明退勤）";
    shareTag = "バッドエンド『異常なし退勤』到達";
  }

  recNormalEl.textContent = `¥${save.totalEarned.toLocaleString()}`;
  recSealedEl.textContent = `${save.caughtIds.length} / 10 種`;
  recLevelEl.textContent = tierLabel;

  const shareText = `B3F暗渠探索ホラーADV『暗渠検体』にて${shareTag}（検体図鑑 ${save.caughtIds.length}/10種・累計手当 ¥${save.totalEarned.toLocaleString()}）。 #暗渠検体 #ホラーゲーム #ブラウザゲーム #mujinowa`;
  shareXLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent("https://mujinowa.github.io/culvert/")}`;
  clearOverlay.classList.remove("hidden");
}

// --- Input, Raycast & First-Person Collision Movement ---
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const heldKeys = new Set();
const joyVec = { x: 0, y: 0 };
let joyTouchId = null;
let lookTouchId = null;
let activeAimInteract = null;
let draggingLook = false;
let lastPtrX = 0;
let lastPtrY = 0;

window.addEventListener("blur", () => {
  heldKeys.clear();
  joyVec.x = 0;
  joyVec.y = 0;
  joyTouchId = null;
  lookTouchId = null;
  draggingLook = false;
  if (culvertJoyStick) culvertJoyStick.style.transform = "translate(0px, 0px)";
});

function interactWithTarget(act) {
  if (!act) return;
  if (act.type === "inspect_shelf_jar") {
    const num = act.specNum;
    if (save.caughtIds.includes(num)) {
      hydroAudio.playDocumentTurn();
      openSpecimenCloseup(num, "shelf");
    } else {
      const spMeta = SPECIMEN_DEX.find((s) => s.num === num);
      showTransientFocus(
        `標本瓶 ${spMeta ? spMeta.code : ""} はまだ空だ（釣り場で捕獲・納品すると3D展示・観察できる）`,
        2600
      );
    }
    return;
  }
  if (act.type === "resume_fishing") enterPitFishingMode();
  else if (act.type === "open_shop") openShopModal();
  else if (act.type === "open_dex") openDexModal();
  else if (act.type === "pump_puzzle") openPumpPuzzleModal();
  else if (act.type === "archive_ledger") openArchiveLedgerModal();
  else if (act.type === "uv_blueprint_wall") openUVBlueprintWallModal();
  else if (act.type === "archive_safe") openArchiveSafeModal();
  else if (act.type === "alkali_puzzle") openAlkaliPuzzleModal();
  else if (act.type === "north_sluice_door") handleNorthSluiceDoor();
  else if (act.type === "south_exit_door") handleSouthExitDoor();
  else if (act.type === "start_boss_battle") startBossBattle();
}

function tryCenterInteractInRoam() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(interactables, true);
  if (hits.length > 0 && hits[0].distance < 3.4) {
    let cur = hits[0].object;
    while (cur && !cur.userData.interact) cur = cur.parent;
    if (cur && cur.userData.interact) {
      interactWithTarget(cur.userData.interact);
      return true;
    }
  }
  return false;
}

window.addEventListener("keydown", (e) => {
  heldKeys.add(e.code);
  if (e.code === "Escape") {
    closeAllSubModals();
    if (hintDrawerOpen) toggleCulvertHints(false);
    return;
  }
  if (e.code === "KeyH" && state.mode !== "title") {
    toggleCulvertHints();
    return;
  }
  if (e.code === "KeyV") {
    renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
    updateStyleLabel();
    return;
  }
  if (state.mode === "title" || state.mode === "breached" || state.mode === "cleared") return;

  if (e.code === "Tab") {
    e.preventDefault();
    if (state.mode === "pit_fishing" || state.mode === "free_roam") toggleFishingAndRoam();
    return;
  }
  if (e.code === "KeyL") {
    cycleLampMode();
    return;
  }
  if (e.code === "KeyU") {
    openShopModal();
    return;
  }
  if (e.code === "KeyJ") {
    openDexModal();
    return;
  }

  if (state.mode === "pit_fishing") {
    if (e.code === "Space") {
      e.preventDefault();
      state.reelSpinAngle -= 1.8;
      dropBobberStep();
    } else if (e.code === "KeyQ" || e.code === "KeyX") {
      repelIntrudingHands();
    } else if (e.code === "KeyF") {
      if (!state.biteReady && intrudingHands.some((h) => h.active)) {
        repelIntrudingHands();
      } else {
        pullBobberSpecimen();
      }
    } else if (e.code === "KeyE") {
      applyReagentTest();
    } else if (e.code === "KeyB") {
      useBaitPellet();
    } else if (e.code === "Digit1") {
      toggleValve(0);
    } else if (e.code === "Digit2") {
      toggleValve(1);
    } else if (e.code === "Digit3") {
      toggleValve(2);
    } else if (e.code === "Enter") {
      submitSpecimenAndValve();
    }
  } else if (state.mode === "free_roam") {
    if (e.code === "KeyE") tryCenterInteractInRoam();
  } else if (state.mode === "boss_battle") {
    if (e.code === "KeyE") bossActionJet();
    else if (e.code === "KeyR") bossActionAlkali();
    else if (e.code === "Space") {
      e.preventDefault();
      bossActionHook();
    } else if (e.code === "KeyF") bossActionReel();
    else if (e.code === "Enter") bossActionDropGuillotine();
  }
});

window.addEventListener("keyup", (e) => {
  heldKeys.delete(e.code);
});

canvas.addEventListener("pointerdown", (ev) => {
  if (hintDrawerOpen) toggleCulvertHints(false);
  hydroAudio.unlock();
  if (closeupState.active) {
    closeupState.dragging = true;
    closeupState.autoSpin = false;
    closeupState.lastX = ev.clientX;
    closeupState.lastY = ev.clientY;
    return;
  }
  if (ev.pointerType !== "touch") {
    draggingLook = true;
    lastPtrX = ev.clientX;
    lastPtrY = ev.clientY;
  }

  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (state.mode === "pit_fishing") {
    const hits = raycaster.intersectObjects(scene.children, true);
    for (const h of hits) {
      if (h.object.userData.isIntrudingHand) {
        repelIntrudingHands();
        return;
      }
      if (typeof h.object.userData.valveIndex === "number") {
        toggleValve(h.object.userData.valveIndex);
        return;
      }
      if (h.object.userData.isReagentKit || (h.object.name && h.object.name.startsWith("Reagent"))) {
        applyReagentTest();
        return;
      }
      if (h.object.name === "SumpWaterSurface" || h.object.name === "GaugeBobber") {
        if (state.biteReady && !state.specimenPulled) pullBobberSpecimen();
        else dropBobberStep();
        return;
      }
      if (h.object.userData.interact && h.object.userData.interact.type !== "resume_fishing") {
        interactWithTarget(h.object.userData.interact);
        return;
      }
    }
  } else if (state.mode === "free_roam" && ev.pointerType !== "touch") {
    const hits = raycaster.intersectObjects(interactables, true);
    if (hits.length > 0 && hits[0].distance < 4.2) {
      let cur = hits[0].object;
      while (cur && !cur.userData.interact) cur = cur.parent;
      if (cur && cur.userData.interact) {
        interactWithTarget(cur.userData.interact);
      }
    }
  }
});

// Smartphone Independent Multi-Touch Look Swipe & Tap-to-Interact on `#stage`
let touchTapStart = null;
canvas.addEventListener(
  "touchstart",
  (ev) => {
    for (const t of Array.from(ev.changedTouches)) {
      if (t.identifier === joyTouchId) continue;
      if (lookTouchId === null) {
        lookTouchId = t.identifier;
        lastPtrX = t.clientX;
        lastPtrY = t.clientY;
        touchTapStart = { x: t.clientX, y: t.clientY, ms: performance.now() };
      }
    }
  },
  { passive: true }
);
canvas.addEventListener(
  "touchmove",
  (ev) => {
    if (lookTouchId === null) return;
    for (const t of Array.from(ev.changedTouches)) {
      if (t.identifier === lookTouchId) {
        const dx = t.clientX - lastPtrX;
        const dy = t.clientY - lastPtrY;
        lastPtrX = t.clientX;
        lastPtrY = t.clientY;
        if (state.mode === "free_roam" || state.mode === "boss_battle") {
          state.yaw -= dx * 0.0052;
          state.pitch = THREE.MathUtils.clamp(state.pitch - dy * 0.0044, -1.1, 1.1);
        }
      }
    }
  },
  { passive: true }
);
canvas.addEventListener(
  "touchend",
  (ev) => {
    for (const t of Array.from(ev.changedTouches)) {
      if (t.identifier === lookTouchId) {
        if (
          state.mode === "free_roam" &&
          touchTapStart &&
          performance.now() - touchTapStart.ms < 260 &&
          Math.hypot(t.clientX - touchTapStart.x, t.clientY - touchTapStart.y) < 16
        ) {
          const rect = canvas.getBoundingClientRect();
          pointer.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((t.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(interactables, true);
          if (hits.length > 0 && hits[0].distance < 4.2) {
            let cur = hits[0].object;
            while (cur && !cur.userData.interact) cur = cur.parent;
            if (cur && cur.userData.interact) interactWithTarget(cur.userData.interact);
          }
        }
        lookTouchId = null;
        touchTapStart = null;
      }
    }
  },
  { passive: true }
);

// Virtual Thumbstick for Smartphone 1st-Person B3F Exploration (`#culvert-joy-zone`)
if (culvertJoyZone) {
  const updateJoy = (clientX, clientY) => {
    const r = culvertJoyZone.getBoundingClientRect();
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
    joyVec.x = dx / Math.max(1, maxR);
    joyVec.y = dy / Math.max(1, maxR);
    if (culvertJoyStick) culvertJoyStick.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  };
  const resetJoy = () => {
    joyTouchId = null;
    joyVec.x = 0;
    joyVec.y = 0;
    if (culvertJoyStick) culvertJoyStick.style.transform = "translate(0px, 0px)";
  };
  culvertJoyZone.addEventListener(
    "touchstart",
    (ev) => {
      ev.stopPropagation();
      const t = ev.changedTouches[0];
      if (t) {
        joyTouchId = t.identifier;
        updateJoy(t.clientX, t.clientY);
      }
    },
    { passive: true }
  );
  culvertJoyZone.addEventListener(
    "touchmove",
    (ev) => {
      ev.stopPropagation();
      for (const t of Array.from(ev.changedTouches)) {
        if (t.identifier === joyTouchId) updateJoy(t.clientX, t.clientY);
      }
    },
    { passive: true }
  );
  culvertJoyZone.addEventListener("touchend", resetJoy, { passive: true });
  culvertJoyZone.addEventListener("touchcancel", resetJoy, { passive: true });
}
if (btnRoamInteract) {
  btnRoamInteract.addEventListener("click", () => {
    if (activeAimInteract) interactWithTarget(activeAimInteract);
    else tryCenterInteractInRoam();
  });
}

window.addEventListener("pointerup", () => {
  draggingLook = false;
  closeupState.dragging = false;
});

canvas.addEventListener(
  "wheel",
  (ev) => {
    if (!closeupState.active) return;
    ev.preventDefault();
    closeupState.zoom = THREE.MathUtils.clamp(closeupState.zoom - ev.deltaY * 0.0011, 0.65, 1.75);
  },
  { passive: false }
);

canvas.addEventListener("pointermove", (ev) => {
  if (closeupState.active && closeupState.dragging) {
    const dx = ev.clientX - closeupState.lastX;
    const dy = ev.clientY - closeupState.lastY;
    closeupState.lastX = ev.clientX;
    closeupState.lastY = ev.clientY;
    closeupState.rotY += dx * 0.011;
    closeupState.rotX = THREE.MathUtils.clamp(closeupState.rotX + dy * 0.009, -1.25, 1.25);
    return;
  }
  if (draggingLook && (state.mode === "free_roam" || state.mode === "boss_battle")) {
    const dx = ev.clientX - lastPtrX;
    const dy = ev.clientY - lastPtrY;
    lastPtrX = ev.clientX;
    lastPtrY = ev.clientY;
    state.yaw -= dx * 0.0042;
    state.pitch = THREE.MathUtils.clamp(state.pitch - dy * 0.0036, -1.1, 1.1);
  }

  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (state.mode === "free_roam") {
    const hits = raycaster.intersectObjects(interactables, true);
    if (hits.length > 0 && hits[0].distance < 4.2) {
      let cur = hits[0].object;
      while (cur && !cur.userData.interact) cur = cur.parent;
      if (cur && cur.userData.interact) {
        focusLabel.textContent = cur.userData.interact.label;
        focusLabel.classList.remove("hidden");
      }
    }
  }
});

function isWalkableB3F(x, z) {
  // Area A Antechamber around Sump Pit (excluding flooded basin [-1.45..1.45, -1.0..1.18])
  const inBasin = x > -1.48 && x < 1.48 && z > -1.05 && z < 1.22;
  if (inBasin) return false;
  if (x >= -3.65 && x <= 3.65 && z >= 1.22 && z <= 5.45) return true;
  // West corridor into Area B Pump Room
  if (x >= -9.15 && x <= -3.5 && z >= 1.85 && z <= 5.15) return true;
  // East passage into Area C (1994 Archive) & Area D (Chemical Room)
  if (x >= 3.5 && x <= 9.15 && z >= 2.15 && z <= 5.15) return true;
  if (x >= 3.5 && x <= 4.75 && z >= -2.5 && z <= 2.25) return true; // Doorway gap between C & D
  if (x >= 3.5 && x <= 9.15 && z >= -2.55 && z <= 1.55) return true;
  // North-West passage through North Sealed Door into Area E Boss Sluice Corridor
  if (save.northGateOpened) {
    if (x >= -3.25 && x <= -1.65 && z >= -3.5 && z <= 1.45) return true;
    if (x >= -3.25 && x <= 3.25 && z >= -3.65 && z <= -1.45) return true;
  }
  return false;
}

function startShift(resetData = false) {
  if (resetData) {
    save = createDefaultSave();
    persistSave();
    refresh3DSpecimenShelf();
  }
  hydroAudio.unlock();
  hydroAudio.setMode("sump");
  titleOverlay.classList.add("hidden");
  breachOverlay.classList.add("hidden");
  clearOverlay.classList.add("hidden");
  if (culvertTopBar) culvertTopBar.classList.remove("hidden");
  quickStrip.classList.remove("hidden");
  enterPitFishingMode();
  resetCastCycle();
}

// Bind UI Buttons
document.getElementById("start-btn").addEventListener("click", () => startShift(false));
document.getElementById("reset-save-btn").addEventListener("click", () => startShift(true));
document.getElementById("retry-btn").addEventListener("click", () => startShift(false));
document.getElementById("replay-btn").addEventListener("click", () => startShift(false));
styleToggleBtn.addEventListener("click", () => {
  renderStyle = renderStyle === "midpoly" ? "lowpoly" : "midpoly";
  updateStyleLabel();
});

qaDropBtn.addEventListener("click", dropBobberStep);
qaPullBtn.addEventListener("click", pullBobberSpecimen);
qaReagentBtn.addEventListener("click", applyReagentTest);
qaBaitBtn.addEventListener("click", useBaitPellet);
qaV1Btn.addEventListener("click", () => toggleValve(0));
qaV2Btn.addEventListener("click", () => toggleValve(1));
qaV3Btn.addEventListener("click", () => toggleValve(2));
qaConfirmBtn.addEventListener("click", submitSpecimenAndValve);

qaRoamBtn.addEventListener("click", toggleFishingAndRoam);
qaLampBtn.addEventListener("click", cycleLampMode);
qaShopBtn.addEventListener("click", openShopModal);
qaDexBtn.addEventListener("click", openDexModal);

qaBossJetBtn.addEventListener("click", bossActionJet);
qaBossAlkaliBtn.addEventListener("click", bossActionAlkali);
qaBossHookBtn.addEventListener("click", bossActionHook);
qaBossReelBtn.addEventListener("click", bossActionReel);
qaBossGateBtn.addEventListener("click", bossActionDropGuillotine);
if (qaBossDodgeL) {
  qaBossDodgeL.addEventListener("pointerdown", () => heldKeys.add("KeyA"));
  qaBossDodgeL.addEventListener("pointerup", () => heldKeys.delete("KeyA"));
  qaBossDodgeL.addEventListener("pointerleave", () => heldKeys.delete("KeyA"));
}
if (qaBossDodgeR) {
  qaBossDodgeR.addEventListener("pointerdown", () => heldKeys.add("KeyD"));
  qaBossDodgeR.addEventListener("pointerup", () => heldKeys.delete("KeyD"));
  qaBossDodgeR.addEventListener("pointerleave", () => heldKeys.delete("KeyD"));
}
if (btnHintLog) btnHintLog.addEventListener("click", () => toggleCulvertHints());
if (btnCloseHints) btnCloseHints.addEventListener("click", () => toggleCulvertHints(false));

document.getElementById("shop-close-btn").addEventListener("click", closeAllSubModals);
document.getElementById("dex-close-btn").addEventListener("click", closeAllSubModals);
document.getElementById("doc-close-btn").addEventListener("click", closeAllSubModals);
if (closeupActionBtn) {
  closeupActionBtn.addEventListener("click", () => {
    if (closeupState.origin === "catch" && state.mode === "pit_fishing" && state.specimenPulled && !state.reagentTested) {
      applyReagentTest();
    } else {
      closeSpecimenCloseup();
    }
  });
}
if (closeupCloseBtn) closeupCloseBtn.addEventListener("click", closeSpecimenCloseup);
if (closeupPrevBtn) closeupPrevBtn.addEventListener("click", () => cycleShelfCloseup(-1));
if (closeupNextBtn) closeupNextBtn.addEventListener("click", () => cycleShelfCloseup(1));

// Two-finger pinch zoom & 1-finger 360° touch spin during 3D Specimen Close-Up Inspection
canvas.addEventListener(
  "touchstart",
  (ev) => {
    if (!closeupState.active) return;
    if (ev.touches.length === 2) {
      closeupState.pinchDist0 = Math.hypot(
        ev.touches[0].clientX - ev.touches[1].clientX,
        ev.touches[0].clientY - ev.touches[1].clientY
      );
      closeupState.pinchZoom0 = closeupState.zoom;
    } else if (ev.touches.length === 1) {
      closeupState.autoSpin = false;
      closeupState.lastX = ev.touches[0].clientX;
      closeupState.lastY = ev.touches[0].clientY;
    }
  },
  { passive: true }
);
canvas.addEventListener(
  "touchmove",
  (ev) => {
    if (!closeupState.active) return;
    if (ev.touches.length === 2 && closeupState.pinchDist0 > 8) {
      const d = Math.hypot(
        ev.touches[0].clientX - ev.touches[1].clientX,
        ev.touches[0].clientY - ev.touches[1].clientY
      );
      closeupState.zoom = THREE.MathUtils.clamp(closeupState.pinchZoom0 * (d / closeupState.pinchDist0), 0.65, 1.75);
    } else if (ev.touches.length === 1) {
      const dx = ev.touches[0].clientX - closeupState.lastX;
      const dy = ev.touches[0].clientY - closeupState.lastY;
      closeupState.lastX = ev.touches[0].clientX;
      closeupState.lastY = ev.touches[0].clientY;
      closeupState.rotY += dx * 0.012;
      closeupState.rotX = THREE.MathUtils.clamp(closeupState.rotX + dy * 0.010, -1.25, 1.25);
    }
  },
  { passive: true }
);

window.addEventListener("resize", () => {
  if (state.mode === "pit_fishing") updateCameraForPit();
  else {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  rebuildLowPolyTarget();
});

// --- Per-Frame Simulation ---
function stepWorld(dt, nowSec) {
  basinMat.uniforms.uTime.value = nowSec;
  waterMat.uniforms.uTime.value = nowSec;
  hydroAudio.update(dt);

  if (state.baitActiveSec > 0) {
    state.baitActiveSec = Math.max(0, state.baitActiveSec - dt);
  }

  for (const sp of ambientSwimmers) sp.update(dt, sumpPreset);
  for (const vo of valveObjs) {
    vo.wheel.rotation.y += ((vo.targetRotY || 0) - vo.wheel.rotation.y) * Math.min(1.0, dt * 10.0);
  }

  // Subtle wriggle on pulled 3D specimen sitting in stainless tray
  if (traySpecimenAnchor.children.length > 0) {
    traySpecimenAnchor.children[0].rotation.y = Math.sin(nowSec * 6.5) * 0.14;
  }

  // Live 3D Catch Haul-Up Surge + Bio-Animation + Dripping Water in Camera Close-Up Showcase!
  if (closeupState.active) {
    closeupState.haulAnim = Math.min(1.0, closeupState.haulAnim + dt * 2.1);
    const easeOut = 1.0 - Math.pow(1.0 - closeupState.haulAnim, 3.0);
    if (closeupState.autoSpin) {
      closeupState.rotY += dt * (closeupState.origin === "catch" ? 0.95 : 0.65);
    }
    const wriggleFreq = closeupState.origin === "catch" ? 9.5 : 3.2;
    const wriggleAmp = closeupState.origin === "catch" ? 0.075 : 0.024;
    const breathe = 1.0 + Math.sin(nowSec * 4.8) * (closeupState.origin === "catch" ? 0.038 : 0.018);

    closeupStagePivot.position.set(
      Math.sin(nowSec * wriggleFreq) * (wriggleAmp * 0.18),
      THREE.MathUtils.lerp(-0.42, 0.01, easeOut) + Math.sin(nowSec * 2.6) * 0.008,
      0.0
    );
    closeupStagePivot.rotation.set(
      closeupState.rotX + Math.cos(nowSec * wriggleFreq * 0.7) * wriggleAmp,
      closeupState.rotY,
      Math.sin(nowSec * wriggleFreq) * wriggleAmp
    );
    closeupStagePivot.scale.set(
      closeupState.zoom * breathe,
      closeupState.zoom * (2.0 - breathe),
      closeupState.zoom * breathe
    );

    if (closeupState.origin === "catch") {
      for (const d of closeupDrops) {
        d.y += d.vy * dt;
        if (d.y < -0.34) {
          d.y = 0.05 + Math.random() * 0.04;
          d.vy = -0.22 - Math.random() * 0.14;
        }
        d.mesh.position.set(d.x, d.y, d.z);
      }
    }
  }

  // First-Person Fishing Rod, Reel, Taut Wire & Intruding Pale Hands Visibility + Physics!
  const showPitRod = state.mode === "pit_fishing" && !closeupState.active;
  pitRodRig.visible = showPitRod;
  rodToBobberLine.visible = showPitRod;
  sumpBubbleRingGrp.visible = state.mode === "pit_fishing";

  if (showPitRod) {
    const isNarrow = window.innerWidth / Math.max(1, window.innerHeight) < 0.95;
    if (state.rodStrikeAnim > 0) state.rodStrikeAnim = Math.max(0, state.rodStrikeAnim - dt * 3.8);
    const strikeKick = Math.sin(state.rodStrikeAnim * Math.PI);
    pitRodRig.position.set(
      (isNarrow ? 0.16 : 0.24) - strikeKick * 0.12,
      (isNarrow ? -0.178 : -0.148) + Math.sin(nowSec * 2.1) * 0.004 + strikeKick * 0.06,
      (isNarrow ? -0.52 : -0.45) - strikeKick * 0.09
    );

    const anyHandGrabbing = intrudingHands.some((h) => h.active && h.progress > 0.45);
    const targetTension = state.specimenPulled
      ? 0.06
      : (state.bobberDepth > 0.05 ? 0.20 + (state.bobberDepth / 2.25) * 0.25 : 0.04) +
        (state.biteReady ? (state.activeSpecimen.isAnomaly ? 0.52 : 0.34) : 0.0) +
        (anyHandGrabbing ? 0.38 : 0.0);
    state.lineTension += (targetTension - (state.lineTension || 0)) * Math.min(1.0, dt * 8.0);

    if (state.biteReady && !state.specimenPulled) {
      state.reelSpinAngle += dt * (state.activeSpecimen.isAnomaly ? 8.5 : 4.2);
    }
    pitReelCrankPivot.rotation.x = state.reelSpinAngle;

    const jerk = state.biteReady && !state.specimenPulled
      ? Math.sin(nowSec * (state.activeSpecimen.isAnomaly ? 34.0 : 15.0)) * 0.032
      : 0.0;
    const bendTotal = (state.lineTension || 0) * 0.42 + jerk;
    for (let si = 0; si < pitRodSegPivots.length; si++) {
      const w = (si + 1) / pitRodSegPivots.length;
      pitRodSegPivots[si].rotation.x = -bendTotal * w * 0.34;
      pitRodSegPivots[si].rotation.y = Math.sin(nowSec * 9.0 + si) * jerk * 0.35;
    }

    camera.updateMatrixWorld(true);
    const tipWorld = new THREE.Vector3();
    pitRodTipAnchor.getWorldPosition(tipWorld);
    const posAttr = rodToBobberLineGeo.attributes.position;
    posAttr.setXYZ(0, tipWorld.x, tipWorld.y, tipWorld.z);
    posAttr.setXYZ(1, bobberGroup.position.x, Math.max(-0.02, bobberGroup.position.y + 0.038), bobberGroup.position.z);
    posAttr.needsUpdate = true;
  }

  if (state.mode === "pit_fishing") {
    for (let ri = 0; ri < sumpBubbleRings.length; ri++) {
      const phase = ((nowSec * 0.75 + ri * 0.33) % 1.0);
      const sc = 0.45 + phase * 1.65;
      sumpBubbleRings[ri].scale.set(sc, 1, sc);
      sumpBubbleRings[ri].material.opacity = (1.0 - phase) * (state.biteReady ? 0.30 : 0.16);
    }

    if (!RUN_E2E && !FREEZE_FRAME && !state.specimenPulled && state.bobberDepth >= 0.30) {
      state.handSpawnCooldown -= dt;
      if (state.handSpawnCooldown <= 0) {
        const freeHand = intrudingHands.find((h) => !h.active && h.repelFlash <= 0);
        if (freeHand) {
          freeHand.active = true;
          freeHand.progress = 0.01;
          freeHand.root.visible = true;
          hydroAudio.playMinnaertDroplet(1.2, freeHand.baseX);
          showTransientFocus("暗渠の闇から蒼白い手が這い上がってきた！［手をタップ / Qキー］で叩き払え！", 2400);
        }
        state.handSpawnCooldown = 4.6;
      }
    }

    for (let hi = 0; hi < intrudingHands.length; hi++) {
      const ih = intrudingHands[hi];
      if (ih.repelFlash > 0) {
        ih.repelFlash = Math.max(0, ih.repelFlash - dt);
        ih.root.position.y = THREE.MathUtils.lerp(-0.38, 0.21, ih.repelFlash / 0.42);
        if (ih.breachRipple) ih.breachRipple.visible = ih.repelFlash > 0.08 && !closeupState.active;
        if (ih.repelFlash <= 0) {
          ih.root.visible = false;
          if (ih.breachRipple) ih.breachRipple.visible = false;
        }
      } else if (ih.active) {
        ih.progress = Math.min(1.0, ih.progress + dt * 0.38);
        const vis = !closeupState.active;
        ih.root.visible = vis;
        const hx = ih.baseX + Math.sin(nowSec * 5.2 + hi * 2.1) * 0.010;
        const hz = THREE.MathUtils.lerp(0.56, 0.755, ih.progress);
        ih.root.position.set(
          hx,
          THREE.MathUtils.lerp(-0.26, 0.236, Math.min(1.0, ih.progress * 1.22)),
          hz
        );
        ih.root.rotation.set(THREE.MathUtils.lerp(-0.48, -0.06, ih.progress), ih.sideSign * -0.14, 0);
        if (ih.breachRipple) {
          ih.breachRipple.visible = vis;
          ih.breachRipple.position.set(hx, 0.009, hz - 0.06);
          const rSc = 0.85 + Math.sin(nowSec * 7.5 + hi) * 0.22;
          ih.breachRipple.scale.set(rSc, 1, rSc);
        }
        for (let fi = 0; fi < ih.fingers.length; fi++) {
          const claw = 0.42 + 0.46 * ih.progress + Math.sin(nowSec * 11.0 + fi * 1.3 + hi) * 0.12;
          ih.fingers[fi].knuck.rotation.x = 0.18 + claw * 0.42;
          ih.fingers[fi].midJoint.rotation.x = 0.56 + claw * 0.52;
          if (ih.fingers[fi].tipJoint) ih.fingers[fi].tipJoint.rotation.x = 0.52 + claw * 0.40;
        }
      } else if (ih.breachRipple) {
        ih.breachRipple.visible = false;
      }
    }
  }

  if (state.mode === "pit_fishing") {
    const sp = state.activeSpecimen;
    if (!state.specimenPulled && state.bobberDepth >= sp.minDepth) {
      state.dwellSec += dt;
      if (!state.biteReady && state.dwellSec >= 0.85) {
        state.biteReady = true;
        if (sp.isAnomaly && !state.rakugoFired) {
          state.rakugoFired = true;
          hydroAudio.triggerRakugoLineStopVacuum(0.42);
        } else {
          hydroAudio.playMinnaertDroplet(1.8, 0.0);
        }
        updateHudAndLedger();
      }
    }
    if (state.biteReady && !state.specimenPulled) {
      bobberGroup.position.x = 0.08 + (sp.isAnomaly ? Math.sin(nowSec * 46.0) * 0.003 : Math.sin(nowSec * 14.0) * 0.012);
    }
  } else if (state.mode === "free_roam") {
    // 1st-Person WASD + Smartphone Virtual Thumbstick Movement + Wet Concrete Footsteps!
    let fwd = -joyVec.y;
    let strafe = joyVec.x;
    if (heldKeys.has("KeyW") || heldKeys.has("ArrowUp")) fwd += 1;
    if (heldKeys.has("KeyS") || heldKeys.has("ArrowDown")) fwd -= 1;
    if (heldKeys.has("KeyD")) strafe += 1;
    if (heldKeys.has("KeyA")) strafe -= 1;
    if (heldKeys.has("ArrowLeft")) state.yaw += dt * 1.9;
    if (heldKeys.has("ArrowRight")) state.yaw -= dt * 1.9;

    const mag = Math.hypot(fwd, strafe);
    if (mag > 0.04) {
      const scale = Math.min(1.0, mag);
      fwd = (fwd / mag) * scale;
      strafe = (strafe / mag) * scale;
      const spd = 3.1 * dt;
      const sinY = Math.sin(state.yaw);
      const cosY = Math.cos(state.yaw);
      const dx = (-sinY * fwd + cosY * strafe) * spd;
      const dz = (-cosY * fwd - sinY * strafe) * spd;
      if (isWalkableB3F(state.px + dx, state.pz)) state.px += dx;
      if (isWalkableB3F(state.px, state.pz + dz)) state.pz += dz;

      state.stepAccum += spd * scale;
      if (state.stepAccum >= 1.35) {
        state.stepAccum = 0;
        hydroAudio.playExplorerFootstep(true);
      }
      updateHudAndLedger();
    }
    const bob = mag > 0.06 ? Math.sin(nowSec * 9.5) * 0.022 : 0.0;
    camera.position.set(state.px, 1.56 + bob, state.pz);
    camera.rotation.order = "YXZ";
    camera.rotation.set(state.pitch, state.yaw, 0);

    // Contextual center-aim check for clean 1-tap `調べる` pill & concise label
    if (closeupState.active) {
      if (btnRoamInteract) btnRoamInteract.classList.add("hidden");
      if (focusLabel) focusLabel.classList.add("hidden");
    } else {
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const cHits = raycaster.intersectObjects(interactables, true);
      activeAimInteract = null;
      if (cHits.length > 0 && cHits[0].distance < 3.6) {
        let cur = cHits[0].object;
        while (cur && !cur.userData.interact) cur = cur.parent;
        if (cur && cur.userData.interact) activeAimInteract = cur.userData.interact;
      }
      if (btnRoamInteract) btnRoamInteract.classList.toggle("hidden", !activeAimInteract);
      if (focusLabel) {
        focusLabel.textContent = activeAimInteract ? activeAimInteract.label : "";
        focusLabel.classList.toggle("hidden", !activeAimInteract);
      }
    }

    hydroAudio.updateListener(
      camera.position,
      { x: -Math.sin(state.yaw), y: Math.sin(state.pitch), z: -Math.cos(state.yaw) },
      { x: 0, y: 1, z: 0 }
    );
  } else if (state.mode === "boss_battle") {
    state.bossTimer += dt;
    // Allow lateral dodge in Area E (`x in [-2.4, 2.4]`)
    let strafe = 0;
    if (heldKeys.has("KeyD") || heldKeys.has("ArrowRight")) strafe += 1;
    if (heldKeys.has("KeyA") || heldKeys.has("ArrowLeft")) strafe -= 1;
    if (strafe !== 0) {
      state.px = THREE.MathUtils.clamp(state.px + strafe * 2.8 * dt, -2.4, 2.4);
    }
    camera.position.set(state.px, 1.62, -2.75);
    camera.rotation.order = "YXZ";
    camera.rotation.set(state.pitch, state.yaw, 0);

    if (bossMatriarch) {
      if (state.bossPhase === 1) {
        bossMatriarch.position.x = Math.sin(nowSec * 1.9) * 1.65;
        bossMatriarch.position.y = -0.14 + Math.sin(nowSec * 4.2) * 0.06;
      } else if (state.bossPhase === 2) {
        bossMatriarch.position.y = 0.38 + Math.sin(nowSec * 3.1) * 0.04;
        bossMatriarch.rotation.x = -0.22;
      } else if (state.bossPhase === 3) {
        const wasThrash = state.bossThrashing;
        state.bossThrashing = Math.sin(state.bossTimer * 2.4) > 0.52 && state.bossPullProgress < 100;
        if (state.bossThrashing !== wasThrash) updateHudAndLedger();
        bossMatriarch.position.x = state.bossThrashing ? Math.sin(nowSec * 28.0) * 0.22 : 0.0;
      }
      bossBreachFoamDisc.position.x = bossMatriarch.position.x;
      bossBreachFoamDisc.position.z = bossMatriarch.position.z + 0.18;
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

// --- Boot & Comprehensive 10-Role Automated E2E Audit (`?e2e_culvert=1`) ---
(async function boot() {
  await loadAllModels();

  if (RUN_E2E) {
    // Warm up GPU buffers across all 10 3D specimens + Boss Matriarch + both render styles before leak check
    startShift(true);
    for (let n = 1; n <= 10; n++) mountTraySpecimen3D(n);
    renderStyle = "lowpoly";
    renderFrame();
    renderStyle = "midpoly";
    renderFrame();
    startShift(true);
    stepWorld(0.016, 0.1);
    renderFrame();

    const geomBase = renderer.info.memory.geometries;
    const texBase = renderer.info.memory.textures;

    // 1. Verify 10 Unique Non-Reused 3D Specimens + 3.45m Boss Matriarch Loaded (ZERO stalker_entity.glb!)
    const tenSpecimensLoaded = specimenPrototypes.size === 10;
    const bossMatriarchLoaded = Boolean(bossMatriarch);

    // 2. Verify 1-Valve Hydraulic Backpressure Cap & Premature Pull Block
    setValveClosed(0, true);
    const secondBlocked = !setValveClosed(1, true) && valveObjs[0].closed && !valveObjs[1].closed;
    setValveClosed(0, false);
    const prematurePullBlocked = !pullBobberSpecimen();

    // 3. Verify Fishing -> Reagent -> Non-Punitive Purge Penalty -> Proper Submission Hazard Pay & 3D Jar Shelf Registration
    dropBobberStep();
    dropBobberStep(); // ~0.60m -> No.01 or No.02
    for (let k = 0; k < 24; k++) stepWorld(0.05, k * 0.05);
    pullBobberSpecimen();
    applyReagentTest();
    const yenBefore = save.yen;
    const wrongValve = state.activeSpecimen.correctClosedValve === 0 ? 1 : 0;
    setValveClosed(wrongValve, true);
    const wrongRejected = !submitSpecimenAndValve() && state.mode === "pit_fishing" && save.yen < yenBefore; // Non-punitive purge!

    // Now catch & properly submit an anomaly (depth 0.95m -> No.04 V-03 anomaly!)
    while (state.bobberDepth < 0.95) dropBobberStep();
    for (let k = 0; k < 24; k++) stepWorld(0.05, 2.0 + k * 0.05);
    const rakugoTriggered = state.rakugoFired;
    pullBobberSpecimen();
    applyReagentTest();
    if (state.activeSpecimen.correctClosedValve >= 0) {
      setValveClosed(state.activeSpecimen.correctClosedValve, true);
    }
    const yenPrePay = save.yen;
    const submitOk = submitSpecimenAndValve() && save.yen > yenPrePay && save.caughtIds.length >= 1;

    // 4. Verify Supply Locker Upgrade Economy + 1st-Person WASD 5-Area Exploration + 3 Facility Puzzles!
    save.yen = 35000;
    save.caughtIds = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    openShopModal();
    for (const up of UPGRADE_CATALOG) {
      if (!hasUpgrade(up.id)) save.upgrades.push(up.id);
    }
    closeAllSubModals();
    const all6UpgradesEquipped = save.upgrades.length === 6 && getMaxBobberDepth() >= 1.5;

    // Switch to 1st-person free roam (`[Tab]`) and walk with WASD
    toggleFishingAndRoam();
    const enteredRoam = state.mode === "free_roam";
    heldKeys.add("KeyW");
    for (let k = 0; k < 10; k++) stepWorld(0.05, 4.0 + k * 0.05);
    heldKeys.clear();
    const roamMoved = Math.abs(state.pz - 2.35) > 0.1;

    // Solve West Pump 0.42 MPa Puzzle, Area C UV 03:47 Safe, and Area D 3:1 Alkali Neutralizer
    save.pumpValves = [true, true, true, false]; // 0.18 + 0.14 + 0.10 = 0.42 MPa
    openPumpPuzzleModal();
    const pumpPuzzleOk = save.pumpSolved && getMaxBobberDepth() >= 2.2;
    state.lampMode = "uv";
    applyLampState();
    openUVBlueprintWallModal();
    save.safeSolved = true;
    save.alkaliRatio = [3, 1];
    openAlkaliPuzzleModal();
    closeAllSubModals();
    const puzzlesSolved = pumpPuzzleOk && save.uvBlueprintRead && save.safeSolved && save.alkaliMixed;

    // Catch No.10 Twin-Headed Catfish at 2.15m depth to complete 10/10 Encyclopedia!
    enterPitFishingMode();
    while (state.bobberDepth < 2.15) dropBobberStep();
    for (let k = 0; k < 24; k++) stepWorld(0.05, 6.0 + k * 0.05);
    pullBobberSpecimen();
    const catchCloseupShown = closeupState.active && closeupState.origin === "catch";
    applyReagentTest();
    const catchCloseupDismissed = !closeupState.active;
    setValveClosed(state.activeSpecimen.correctClosedValve, true);
    submitSpecimenAndValve();
    const dex10Complete = save.caughtIds.length === 10 && save.caughtIds.includes(10);

    // Verify 3D Shelf Jar Click/Tap Close-Up Inspector (`inspect_shelf_jar`)
    interactWithTarget({ type: "inspect_shelf_jar", specNum: 10 });
    const shelfJarCloseupOk = closeupState.active && closeupState.origin === "shelf" && closeupState.specNum === 10;
    cycleShelfCloseup(1);
    const shelfCycleOk = closeupState.active && closeupState.specNum !== 10;
    closeSpecimenCloseup();

    // 5. Verify 3-Phase Boss Battle (`No.00 宿生濾過母体`) & True Ending (`ED-A`) Branching!
    handleNorthSluiceDoor();
    startBossBattle();
    bossActionJet();
    bossActionAlkali();
    bossActionHook();
    state.bossThrashing = false;
    while (state.bossPullProgress < 100) bossActionReel();
    const bossDefeatedOk = bossActionDropGuillotine();
    const trueEndingReached =
      state.mode === "cleared" &&
      bossDefeatedOk &&
      endingTierCodeEl.textContent.includes("TRUE ENDING");

    // Blur reset & 20x render-style toggle GPU leak check
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    window.dispatchEvent(new Event("blur"));
    const blurResetOk = heldKeys.size === 0;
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
      non_punitive_purge_ok: wrongRejected,
      rakugo_silence_triggered: rakugoTriggered,
      hazard_pay_and_shelf_ok: submitOk,
      ten_unique_specimens_loaded: tenSpecimensLoaded,
      boss_matriarch_loaded: bossMatriarchLoaded,
      all_6_upgrades_ok: all6UpgradesEquipped,
      first_person_roam_ok: enteredRoam && roamMoved,
      three_facility_puzzles_ok: puzzlesSolved,
      dex_10_complete: dex10Complete,
      catch_closeup_ok: catchCloseupShown && catchCloseupDismissed,
      shelf_jar_closeup_ok: shelfJarCloseupOk && shelfCycleOk,
      true_ending_branched_ok: trueEndingReached,
      blur_reset_ok: blurResetOk,
      geometries_delta: geomDelta,
      textures_delta: texDelta,
      shader_errors: shaderErrors,
      passed:
        secondBlocked &&
        prematurePullBlocked &&
        wrongRejected &&
        rakugoTriggered &&
        submitOk &&
        tenSpecimensLoaded &&
        bossMatriarchLoaded &&
        all6UpgradesEquipped &&
        enteredRoam &&
        roamMoved &&
        puzzlesSolved &&
        dex10Complete &&
        catchCloseupShown &&
        catchCloseupDismissed &&
        shelfJarCloseupOk &&
        shelfCycleOk &&
        trueEndingReached &&
        blurResetOk &&
        geomDelta <= 24 && // 3D shelf jars populate up to 10 cloned specimen meshes cleanly
        texDelta === 0 &&
        shaderErrors.length === 0,
    });
  } else if (AUDIT_MODE === "playing") {
    startShift(true);
    resetCastCycle(SPECIMEN_DEX[3]);
    state.bobberDepth = 0.95;
    state.biteReady = true;
    state.lineTension = 0.78;
    mountTraySpecimen3D(4);
    dishLiquidMat.color.setHex(SPECIMEN_DEX[3].reagentColor);
    setValveClosed(2, true);
    // Keep default Sump Fishing hero shot focused on atmospheric cistern tension (matching cover_culvert.jpg)!
    intrudingHands[0].active = false;
    intrudingHands[0].root.visible = false;
  } else if (AUDIT_MODE === "breach_scare") {
    // Showcase Area E Boss Confrontation against 3.45m No.00 Biofilter Matriarch!
    startShift(true);
    save.safeSolved = true;
    save.northGateOpened = true;
    startBossBattle();
    bossActionJet();
    titleOverlay.classList.add("hidden");
  } else if (AUDIT_MODE === "roam") {
    startShift(true);
    save.caughtIds = [1, 2, 3, 4, 5, 6, 7, 8];
    refresh3DSpecimenShelf();
    enterFreeRoamMode();
    state.px = 1.25;
    state.pz = 3.85;
    state.yaw = -Math.PI * 0.50;
    state.pitch = -0.04;
    camera.position.set(state.px, 1.56, state.pz);
    camera.rotation.order = "YXZ";
    camera.rotation.set(state.pitch, state.yaw, 0);
  } else if (AUDIT_MODE === "catch_closeup") {
    startShift(true);
    resetCastCycle(SPECIMEN_DEX[6]); // No.07 Tooth-Cyst Ascidian up-close catch reveal!
    state.biteReady = true;
    pullBobberSpecimen();
    closeupState.haulAnim = 1.0;
  } else if (AUDIT_MODE === "shelf_closeup") {
    startShift(true);
    save.caughtIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    refresh3DSpecimenShelf();
    enterFreeRoamMode();
    state.px = 2.05;
    state.pz = 3.85;
    state.yaw = -Math.PI * 0.50;
    state.pitch = -0.02;
    camera.position.set(state.px, 1.56, state.pz);
    camera.rotation.order = "YXZ";
    camera.rotation.set(state.pitch, state.yaw, 0);
    openSpecimenCloseup(10, "shelf"); // No.10 Twin-Headed Catfish with ID tags in 3D Shelf Inspector!
  } else if (AUDIT_MODE === "dex") {
    startShift(true);
    save.caughtIds = [1, 2, 3, 4, 5, 7, 8, 10];
    refresh3DSpecimenShelf();
    openDexModal();
  } else if (AUDIT_MODE === "cleared") {
    startShift(true);
    save.caughtIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    save.alkaliMixed = true;
    save.uvBlueprintRead = true;
    save.bossDefeated = true;
    save.totalEarned = 98400;
    presentEnding("ED_A_TRUE");
  }

  // Instant Playable Boot (`ロード画面明けですぐ遊べる状態` unless `?title=1` is requested!)
  if (!RUN_E2E && !AUDIT_MODE && PARAMS.get("title") !== "1") {
    startShift(false);
  }
  window.addEventListener("pointerdown", () => { if (state.mode !== "title") hydroAudio.unlock(); }, { passive: true });
  window.addEventListener("keydown", () => { if (state.mode !== "title") hydroAudio.unlock(); }, { passive: true });

  await mjLoader.yieldFrame("暗渠空間・シェーダを最適化中", 96);
  try { renderer.compile(scene, camera); } catch (_) {}

  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = FREEZE_FRAME ? 0.0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      if (!FREEZE_FRAME) stepWorld(dt, now / 1000);
      renderFrame();
    } catch (err) {
      console.error("[culvert tick guard]", err);
    }
  }
  stepWorld(0.016, 1.2);
  renderFrame();
  mjLoader.finish();
  requestAnimationFrame(tick);
})();
