// Work #03 & Multi-Genre Shared Physical Hydro-Acoustics & 3D HRTF Foley Engine (`site/vendor/water_audio.js`)
// Powered by `PhysicalSpatialAudioCore` (`./physical_spatial_audio.js`) + `../assets/sfx/*.wav`.
// Zero `sawtooth` synth valve/wire bloops: uses verified 48kHz Stribeck sluice-valve, 24-tooth pawl winch ratchet,
// stiff wire dispersion, capillary water slap + pinch-off Minnaert bubble trains, iron doors, paper & dropper ASMR!

import { PhysicalSpatialAudioCore } from "./physical_spatial_audio.js";

const CULVERT_SFX_BANK = [
  "reagent_dropper",
  "water_plunge_light",
  "water_plunge_heavy",
  "winch_ratchet",
  "sluice_valve_turn",
  "paper_turn_1994",
  "iron_door_open",
  "iron_door_close",
  "step_wet_01",
  "step_wet_02",
  "step_dry_01",
  "step_dry_02",
  "solenoid_latch",
  "creature_breath_joints",
  "cardiac_s1_s2",
];

export class HydroAcousticEngine {
  constructor(options = {}) {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: options.sfxBaseUrl || "../assets/sfx/",
      roomDims: [6.8, 3.6, 8.4], // B3F subterranean sump vault mirror-image reflections
      rt60Low: 2.05,
      rt60High: 0.48,
      reverbWet: 0.36,
    });
    this.ctx = null;
    this.mode = "sump";
    this.unlocked = false;
    this.streamFilter = null;
    this.streamGain = null;
    this._dripAccum = 1.2;
    this._stepIdx = 0;
    this._rng = 20261226;
  }

  _rand() {
    this._rng = (1664525 * this._rng + 1013904223) >>> 0;
    return this._rng / 4294967296;
  }

  unlock() {
    const ctx = this.core.init(CULVERT_SFX_BANK);
    if (!ctx) return;
    if (this.unlocked) return;
    this.ctx = ctx;

    // Physical subterranean culvert hydrostatic water flow bed
    const len = Math.floor(ctx.sampleRate * 2.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.992 * b0 + 0.008 * w;
      b1 = 0.945 * b1 + 0.055 * w;
      d[i] = b0 * 1.6 + b1 * 0.45;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    this.streamFilter = ctx.createBiquadFilter();
    this.streamFilter.type = "lowpass";
    this.streamFilter.frequency.value = 115;
    this.streamGain = ctx.createGain();
    this.streamGain.gain.value = 0.046;
    src.connect(this.streamFilter);
    this.streamFilter.connect(this.streamGain);
    this.streamGain.connect(this.core.envBus);
    src.start();

    this.unlocked = true;
    this.setMode(this.mode);
  }

  updateListener(pos, forward, up) {
    this.core.updateListener(pos, forward, up);
  }

  setMode(modeKey) {
    this.mode = modeKey === "sump" ? "sump" : "biotope";
    if (!this.unlocked || !this.ctx || !this.streamFilter || !this.streamGain) return;
    const now = this.ctx.currentTime;
    if (this.mode === "sump") {
      this.streamFilter.type = "lowpass";
      this.streamFilter.frequency.setTargetAtTime(98, now, 0.18);
      this.streamGain.gain.setTargetAtTime(0.046, now, 0.18);
    } else {
      this.streamFilter.type = "bandpass";
      this.streamFilter.frequency.setTargetAtTime(760, now, 0.18);
      this.streamGain.gain.setTargetAtTime(0.025, now, 0.18);
    }
  }

  setWardCDreadState(active) {
    // U-NEXT Set 03『シャッターアイランド』Ward-C (-55.15 dBFS) auditory constriction
    this.core.setWardCAuditoryConstriction(active);
    if (!this.unlocked || !this.ctx || !this.streamFilter || !this.streamGain || this.mode !== "sump") return;
    const now = this.ctx.currentTime;
    this.streamFilter.frequency.setTargetAtTime(active ? 54 : 98, now, 0.28);
    this.streamGain.gain.setTargetAtTime(active ? 0.030 : 0.046, now, 0.28);
  }

  playMinnaertDroplet(radiusMm = 2.2, pan = 0.0) {
    if (!this.unlocked) return;
    const rate = Math.max(0.55, Math.min(1.85, 2.4 / Math.max(0.8, radiusMm)));
    this.core.playSpatialSample("reagent_dropper", {
      x: pan * 2.2,
      y: 0.4,
      z: -1.8 - this._rand() * 1.6,
      gain: this.mode === "sump" ? 0.34 : 0.22,
      playbackRate: rate,
      pitchJitter: 0.06,
      reverbSend: 0.85,
    });
  }

  playPlumbDrop(heavy = false, x = 0, y = -0.2, z = -1.6) {
    if (!this.unlocked) return;
    this.core.playSpatialSample(heavy ? "water_plunge_heavy" : "water_plunge_light", {
      x,
      y,
      z,
      gain: heavy ? 0.92 : 0.76,
      pitchJitter: 0.05,
      reverbSend: 0.72,
    });
  }

  playWinchReel(x = 0.35, y = 0.92, z = -0.65, rate = 1.0) {
    if (!this.unlocked) return;
    this.core.playSpatialSample("winch_ratchet", {
      x,
      y,
      z,
      gain: 0.82,
      playbackRate: rate,
      pitchJitter: 0.03,
      refDistance: 1.2,
      reverbSend: 0.48,
    });
  }

  playSluiceValveTurn(x = 0, y = 0.85, z = -0.68, closing = true) {
    if (!this.unlocked) return;
    // Physical Stribeck cast-iron rising-stem groan + pipe seat thud (ZERO sawtooth!)
    this.core.playSpatialSample("sluice_valve_turn", {
      x,
      y,
      z,
      gain: 0.88,
      playbackRate: closing ? 0.94 : 1.08,
      pitchJitter: 0.03,
      refDistance: 1.2,
      reverbSend: 0.56,
    });
  }

  playReagentDrop(x = 0.55, y = 0.84, z = -0.45) {
    if (!this.unlocked) return;
    this.core.playSpatialSample("reagent_dropper", {
      x,
      y,
      z,
      gain: 0.84,
      pitchJitter: 0.03,
      refDistance: 0.8,
      reverbSend: 0.25,
    });
  }

  playDocumentTurn(x = -0.48, y = 0.84, z = -0.45) {
    if (!this.unlocked) return;
    this.core.playSpatialSample("paper_turn_1994", {
      x,
      y,
      z,
      gain: 0.80,
      pitchJitter: 0.05,
      refDistance: 0.8,
      reverbSend: 0.18,
    });
  }

  playFacilityDoor(opening = true, x = 0, y = 1.2, z = -2.0) {
    if (!this.unlocked) return;
    this.core.playSpatialSample(opening ? "iron_door_open" : "iron_door_close", {
      x,
      y,
      z,
      gain: 0.88,
      pitchJitter: 0.03,
      reverbSend: 0.65,
    });
  }

  playExplorerFootstep(wet = true) {
    if (!this.unlocked) return;
    this._stepIdx = (this._stepIdx + 1) & 1;
    const nm = wet
      ? (this._stepIdx ? "step_wet_01" : "step_wet_02")
      : (this._stepIdx ? "step_dry_01" : "step_dry_02");
    this.core.playSpatialSample(nm, {
      spatial: false,
      gain: wet ? 0.52 : 0.38,
      pitchJitter: 0.05,
      reverbSend: 0.48,
    });
  }

  playSolenoidUnlock(x = 0, y = 1.1, z = -1.2) {
    if (!this.unlocked) return;
    this.core.playSpatialSample("solenoid_latch", {
      x,
      y,
      z,
      gain: 0.85,
      reverbSend: 0.42,
    });
  }

  playBossRoarAndBreach(x = 0, y = 0.3, z = -3.2) {
    if (!this.unlocked) return;
    this.core.playSpatialSample("water_plunge_heavy", {
      x,
      y,
      z,
      gain: 1.0,
      playbackRate: 0.72,
      reverbSend: 0.88,
    });
    this.core.playSpatialSample("creature_breath_joints", {
      x,
      y: y + 0.6,
      z,
      delay: 0.14,
      gain: 0.96,
      playbackRate: 0.66,
      reverbSend: 0.75,
    });
    this.core.playSpatialSample("cardiac_s1_s2", {
      spatial: false,
      delay: 0.20,
      gain: 0.85,
      playbackRate: 1.15,
      reverbSend: 0.05,
    });
  }

  triggerRakugoLineStopVacuum(vacuumSec = 0.42) {
    if (!this.unlocked) return;
    const dur = Math.max(0.2, Math.min(1.4, Number.isFinite(vacuumSec) ? vacuumSec : 0.42));
    this.core.triggerRakugoVacuum(dur);
    // Physical stiff steel wire tension ratchet + heavy submerged mass displacement right after the silence!
    this.core.playSpatialSample("winch_ratchet", {
      x: 0.0,
      y: 0.5,
      z: -1.4,
      delay: dur,
      gain: 0.76,
      playbackRate: 1.38,
      reverbSend: 0.55,
    });
    this.core.playSpatialSample("water_plunge_heavy", {
      x: 0.0,
      y: -0.35,
      z: -1.7,
      delay: dur + 0.04,
      gain: 0.88,
      playbackRate: 0.84,
      reverbSend: 0.80,
    });
  }

  update(dt) {
    if (!this.unlocked) return;
    this._dripAccum -= dt;
    if (this._dripAccum <= 0) {
      const rMm = this.mode === "sump" ? (2.6 + this._rand() * 1.8) : (1.3 + this._rand() * 1.4);
      this.playMinnaertDroplet(rMm, (this._rand() - 0.5) * 1.4);
      this._dripAccum = this.mode === "sump" ? (2.2 + this._rand() * 3.4) : (0.6 + this._rand() * 1.2);
    }
  }
}
