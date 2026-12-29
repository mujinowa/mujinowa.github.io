// NIGHT WATCHBOARD (深夜守衛盤) v3.0 — 1994 B1F Console 3D HRTF & Carbon-Mic Physical Foley Engine
// Powered by `PhysicalSpatialAudioCore` (`../vendor/physical_spatial_audio.js`) + `../assets/sfx/*.wav`.
// Policy:
//   - Direct booth tactile sounds (600-type brass twin-gong bell, rotary channel knob, solenoid deadbolt latch,
//     overhead ceiling duct hatch, and wired security glass slams) = 100% Pure Physical Realism in 3D HRTF space!
//   - Telephone handset audio = 1994 Carbon-Microphone quadratic non-linearity (`carbon_1994`, 330-2820Hz)!
//   - Sealed shutter distant slams = Yamaoka-inspired industrial metallic duct resonance (`industrial_duct`)!
//   - Quiz-show `sine(660/880Hz)` chime and `triangle(1180/1540Hz)` bell = 100% ERADICATED.

import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

const WATCHBOARD_SFX_BANK = [
  "rotary_switch",
  "iron_door_close",
  "iron_door_open",
  "phone_bell_1994",
  "creature_breath_joints",
  "pir_relay_ballast",
  "solenoid_latch",
  "wire_glass_impact",
];

export class WatchboardAudioEngine {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [3.6, 2.55, 3.1], // Tight B1F security booth mirror-image early reflections!
      rt60Low: 0.82,
      rt60High: 0.22,
      reverbWet: 0.24,
    });
    this.ctx = null;
    this.unlocked = false;
  }

  unlock() {
    const ctx = this.core.init(WATCHBOARD_SFX_BANK);
    if (!ctx) return;
    if (this.unlocked) return;
    this.ctx = ctx;

    // Subtle 60Hz B1F transformer & 3-CRT cooling airflow bed
    const len = Math.floor(ctx.sampleRate * 2.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / ctx.sampleRate;
      const w = Math.random() * 2 - 1;
      lp = 0.975 * lp + 0.025 * w;
      const hum60 = 0.08 * Math.sin(2 * Math.PI * 60 * t) + 0.03 * Math.sin(2 * Math.PI * 180 * t);
      d[i] = lp * 1.4 + hum60;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.value = 140;
    const g = ctx.createGain();
    g.gain.value = 0.042;
    src.connect(flt);
    flt.connect(g);
    g.connect(this.core.envBus);
    src.start();

    // Set default seated guard listener pose at `(0, 1.18, 0.80)` looking `-Z`
    this.core.updateListener({ x: 0, y: 1.18, z: 0.80 }, { x: 0, y: -0.1, z: -1 }, { x: 0, y: 1, z: 0 });
    this.unlocked = true;
  }

  playRotaryChannelClick() {
    if (!this.unlocked) return;
    // Console center-left rotary selector `(x: -0.22, y: 0.82, z: 0.14)`
    this.core.playSpatialSample("rotary_switch", {
      x: -0.22,
      y: 0.82,
      z: 0.14,
      gain: 0.78,
      pitchJitter: 0.03,
      refDistance: 0.8,
      reverbSend: 0.18,
    });
  }

  playShutterToggle(closing = true) {
    if (!this.unlocked) return;
    // Tactile toggle lever snap on desk `(0.08, 0.80, 0.18)` + distant fire-shutter motor/door slab thud `(0, 0.6, -6.5)`
    this.core.playSpatialSample("rotary_switch", {
      x: 0.08,
      y: 0.80,
      z: 0.18,
      gain: 0.85,
      playbackRate: closing ? 0.88 : 1.12,
      refDistance: 0.8,
      reverbSend: 0.20,
    });
    this.core.playSpatialSample(closing ? "iron_door_close" : "iron_door_open", {
      x: 0.0,
      y: 0.6,
      z: -6.8,
      delay: 0.06,
      gain: 0.72,
      occlusion: 0.62,
      mediaMode: "industrial_duct",
      reverbSend: 0.75,
    });
  }

  playPhoneBellBurst() {
    if (!this.unlocked) return;
    // Rayleigh-Love dual-brass-gong 1994 600-type black phone on right side of console `(0.48, 0.84, 0.16)`
    this.core.playSpatialSample("phone_bell_1994", {
      x: 0.48,
      y: 0.84,
      z: 0.16,
      gain: 0.86,
      pitchJitter: 0.012,
      refDistance: 0.9,
      reverbSend: 0.30,
    });
  }

  playTelephoneLineCue(cueType = "human_breath") {
    if (!this.unlocked) return;
    // Played right next to guard's right ear `(0.22, 1.16, 0.72)` through the 1994 Carbon-Mic Exchange Filter!
    if (cueType === "human_breath") {
      this.core.playSpatialSample("creature_breath_joints", {
        x: 0.22,
        y: 1.16,
        z: 0.72,
        gain: 0.62,
        playbackRate: 1.18,
        mediaMode: "carbon_1994",
        refDistance: 0.4,
        reverbSend: 0.05,
      });
    } else if (cueType === "anomaly_drag_and_hum") {
      // PATCHBAY_OPERATOR: subluxated tracheal breath + dragging bare/loafer step + 80V relay chatter over carbon line!
      this.core.playSpatialSample("creature_breath_joints", {
        x: 0.22,
        y: 1.16,
        z: 0.72,
        gain: 0.88,
        playbackRate: 0.82,
        mediaMode: "carbon_1994",
        refDistance: 0.4,
        reverbSend: 0.06,
      });
      this.core.playSpatialSample("pir_relay_ballast", {
        x: 0.22,
        y: 1.16,
        z: 0.72,
        delay: 0.18,
        gain: 0.75,
        playbackRate: 0.76,
        mediaMode: "carbon_1994",
        refDistance: 0.4,
        reverbSend: 0.06,
      });
    } else {
      this.core.playSpatialSample("rotary_switch", {
        x: 0.22,
        y: 1.16,
        z: 0.72,
        gain: 0.52,
        mediaMode: "carbon_1994",
        refDistance: 0.4,
        reverbSend: 0.04,
      });
    }
  }

  playBreakerTrip() {
    if (!this.unlocked) return;
    this.core.playSpatialSample("solenoid_latch", {
      x: -0.65,
      y: 1.35,
      z: 0.25,
      gain: 0.96,
      playbackRate: 0.78,
      reverbSend: 0.42,
    });
  }

  playAnomalyShutterImpact() {
    if (!this.unlocked) return;
    // Heavy metallic impact echoing through sealed fire shutter & ceiling ventilation ducts (`industrial_duct`)
    this.core.playSpatialSample("iron_door_close", {
      x: 0.0,
      y: 1.1,
      z: -4.6,
      gain: 0.95,
      playbackRate: 0.82,
      occlusion: 0.38,
      mediaMode: "industrial_duct",
      reverbSend: 0.88,
    });
  }

  playSurvivorPassChime() {
    if (!this.unlocked) return;
    // ERADICATED quiz-show sine chime -> Replaced with heavy electromagnetic solenoid deadbolt unlock latch!
    this.core.playSpatialSample("solenoid_latch", {
      x: 0.0,
      y: 1.45,
      z: -1.10,
      gain: 0.82,
      playbackRate: 1.04,
      reverbSend: 0.35,
    });
  }

  triggerRakugoAcousticVacuum(vacuumSec = 0.34) {
    this.core.triggerRakugoVacuum(vacuumSec);
  }

  playBoothWindowBreachScare() {
    if (!this.unlocked) return;
    const vac = 0.32;
    this.triggerRakugoAcousticVacuum(vac);

    // Stage 1 (t = +0.32s): Overhead ceiling ventilation duct hatch bursts open directly above the guard!
    this.core.playSpatialSample("iron_door_open", {
      x: 0.0,
      y: 2.35,
      z: -0.25,
      delay: vac,
      gain: 0.92,
      playbackRate: 1.24,
      mediaMode: "industrial_duct",
      refDistance: 1.1,
      reverbSend: 0.55,
    });

    // Stage 2 (t = +0.62s & +0.86s): PATCHBAY_OPERATOR slams bakelite horn & skull into front wired security glass!
    this.core.playSpatialSample("wire_glass_impact", {
      x: 0.0,
      y: 1.24,
      z: -0.95,
      delay: vac + 0.30,
      gain: 1.0,
      playbackRate: 1.0,
      refDistance: 1.0,
      reverbSend: 0.48,
    });
    this.core.playSpatialSample("phone_bell_1994", {
      x: 0.48,
      y: 0.84,
      z: 0.16,
      delay: vac + 0.44,
      gain: 0.92,
      playbackRate: 1.14,
      refDistance: 0.9,
      reverbSend: 0.35,
    });
    this.core.playSpatialSample("creature_breath_joints", {
      x: 0.0,
      y: 1.22,
      z: -0.88,
      delay: vac + 0.48,
      gain: 0.90,
      occlusion: 0.25,
      refDistance: 0.9,
      reverbSend: 0.30,
    });
  }
}
