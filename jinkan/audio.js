// JINKAN (人感センサー) v6.0 — 48kHz Physical Modal Foley & 360° HRTF Cinema Audio Engine
// Powered by `PhysicalSpatialAudioCore` (`../vendor/physical_spatial_audio.js`) + `../assets/sfx/*.wav`.
// Policy: 95% Pure Uncolored Live-Action Physical Realism (zero sawtooth ballast/horn, zero fake white-noise IR!)
// + Kirchhoff concrete floor-slab mass coupling (38-78Hz) on Thermal Warden steps + Bazett S1+S2 proximity heartbeat.

import { PhysicalSpatialAudioCore } from "../vendor/physical_spatial_audio.js";

export const JINKAN_SFX_BANK = [
  "step_dry_01",
  "step_dry_02",
  "step_wet_01",
  "step_wet_02",
  "step_entity_heavy_01",
  "step_entity_heavy_02",
  "pir_relay_ballast",
  "rotary_switch",
  "solenoid_latch",
  "iron_door_close",
  "creature_breath_joints",
  "cardiac_s1_s2",
];

export class GarageAudioEngine {
  constructor() {
    this.core = new PhysicalSpatialAudioCore({
      sfxBaseUrl: "../assets/sfx/",
      roomDims: [24.0, 3.2, 54.0],
      rt60Low: 1.92,
      rt60High: 0.42,
      reverbWet: 0.34,
    });
    this.ctx = null;
    this.unlocked = false;
    this.shutterGain = null;
    this.shutterPanner = null;
    this.roomToneFilter = null;
    this.roomToneGain = null;
    this._stepToggle = 0;
    this._entityStepToggle = 0;
    this._heartbeatTimer = 0;
    this.core.prefetchRawBank(JINKAN_SFX_BANK);
  }

  unlock() {
    const ctx = this.core.init(JINKAN_SFX_BANK);
    if (!ctx) return;
    if (this.unlocked) return;
    this.ctx = ctx;

    // Quiet 64Hz B2F underground ventilation air pressure bed (routed via core.envBus for Rakugo Vacuum)
    const len = Math.floor(ctx.sampleRate * 2.5);
    const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b0 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.988 * b0 + 0.012 * w;
      d[i] = b0 * 2.2;
    }

    const roomSrc = ctx.createBufferSource();
    roomSrc.buffer = noiseBuf;
    roomSrc.loop = true;
    this.roomToneFilter = ctx.createBiquadFilter();
    this.roomToneFilter.type = "lowpass";
    this.roomToneFilter.frequency.value = 84;
    this.roomToneGain = ctx.createGain();
    this.roomToneGain.gain.value = 0.048;
    roomSrc.connect(this.roomToneFilter);
    this.roomToneFilter.connect(this.roomToneGain);
    this.roomToneGain.connect(this.core.envBus);
    roomSrc.start();

    // Distant steel shutter chain-drive motor bed at Z = -45.5m
    const shSrc = ctx.createBufferSource();
    shSrc.buffer = noiseBuf;
    shSrc.loop = true;
    const shBp = ctx.createBiquadFilter();
    shBp.type = "bandpass";
    shBp.frequency.value = 132;
    shBp.Q.value = 3.4;
    this.shutterGain = ctx.createGain();
    this.shutterGain.gain.value = 0.06;
    this.shutterPanner = ctx.createPanner();
    this.shutterPanner.panningModel = "HRTF";
    this.shutterPanner.distanceModel = "inverse";
    this.shutterPanner.refDistance = 2.8;
    this.shutterPanner.maxDistance = 80;
    this.shutterPanner.rolloffFactor = 1.2;
    this.shutterPanner.positionX.value = 0;
    this.shutterPanner.positionY.value = 1.9;
    this.shutterPanner.positionZ.value = -45.5;
    shSrc.connect(shBp);
    shBp.connect(this.shutterGain);
    this.shutterGain.connect(this.shutterPanner);
    this.shutterPanner.connect(this.core.envBus);
    if (this.core.reverbNode) this.shutterPanner.connect(this.core.reverbNode);
    shSrc.start();

    this.unlocked = true;
  }

  updateListener(pos, forward, up) {
    this.core.updateListener(pos, forward, up);
  }

  setShutterActive(isClosing, urgency = 0) {
    if (!this.shutterGain || !this.ctx) return;
    const target = isClosing ? 0.065 + urgency * 0.13 : 0.0;
    this.shutterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  updateProximityHeartbeat(dt, distanceMeters) {
    if (!this.unlocked || !Number.isFinite(distanceMeters) || distanceMeters > 11.5) return;
    const closeness = Math.max(0, Math.min(1, (11.5 - distanceMeters) / 9.5));
    const bpm = 72 + closeness * 76; // 72 -> 148 BPM
    this._heartbeatTimer -= dt;
    if (this._heartbeatTimer <= 0) {
      this._heartbeatTimer = 60.0 / bpm;
      this.core.playSpatialSample("cardiac_s1_s2", {
        spatial: false,
        gain: 0.14 + closeness * 0.42,
        playbackRate: 0.94 + closeness * 0.18,
        reverbSend: 0.04,
      });
    }
  }

  playSensorOn(x, y, z, isNearPlayer = false) {
    if (!this.unlocked) return;
    this.core.playSpatialSample("pir_relay_ballast", {
      x,
      y,
      z,
      gain: isNearPlayer ? 0.88 : 0.68,
      pitchJitter: 0.03,
      refDistance: 2.6,
      reverbSend: 0.58,
    });
  }

  playSensorOff(x, y, z) {
    if (!this.unlocked) return;
    this.core.playSpatialSample("rotary_switch", {
      x,
      y,
      z,
      gain: 0.42,
      playbackRate: 0.82,
      pitchJitter: 0.03,
      reverbSend: 0.45,
    });
  }

  playPlayerFootstep(inPuddle = false, isCrouched = false) {
    if (!this.unlocked) return;
    this._stepToggle = (this._stepToggle + 1) & 1;
    const sample = inPuddle
      ? this._stepToggle ? "step_wet_01" : "step_wet_02"
      : this._stepToggle ? "step_dry_01" : "step_dry_02";
    this.core.playSpatialSample(sample, {
      spatial: false,
      gain: isCrouched ? (inPuddle ? 0.24 : 0.16) : (inPuddle ? 0.72 : 0.46),
      playbackRate: isCrouched ? 0.92 : 1.0,
      pitchJitter: 0.05,
      reverbSend: inPuddle ? 0.52 : 0.38,
    });
  }

  playEntityFootstep(x, y, z, isHunting = false, isOccluded = false) {
    if (!this.unlocked) return;
    this._entityStepToggle = (this._entityStepToggle + 1) & 1;
    const sample = this._entityStepToggle ? "step_entity_heavy_01" : "step_entity_heavy_02";
    const occlusion = typeof isOccluded === "number" ? isOccluded : (isOccluded ? 0.82 : 0.0);
    this.core.playSpatialSample(sample, {
      x,
      y,
      z,
      gain: isHunting ? 0.98 : 0.74,
      playbackRate: isHunting ? 1.05 : 0.94,
      pitchJitter: 0.04,
      occlusion,
      refDistance: 2.8,
      reverbSend: 0.72,
    });
  }

  playCarAlarmHorn(x, y, z) {
    if (!this.unlocked) return;
    // Heavy metallic relay + steel body horn impact resonance (zero cheap raw sawtooth!)
    this.core.playSpatialSample("solenoid_latch", {
      x,
      y,
      z,
      gain: 0.85,
      playbackRate: 0.76,
      reverbSend: 0.78,
    });
    this.core.playSpatialSample("iron_door_close", {
      x,
      y,
      z,
      delay: 0.03,
      gain: 0.55,
      playbackRate: 1.38,
      reverbSend: 0.82,
    });
  }

  triggerRakugoAcousticVacuum(vacuumSec = 0.36) {
    this.core.triggerRakugoVacuum(vacuumSec);
  }

  playCaughtCloseUpFoley() {
    if (!this.unlocked) return;
    const vac = 0.34;
    this.triggerRakugoAcousticVacuum(vac);
    this.core.playSpatialSample("creature_breath_joints", {
      spatial: false,
      delay: vac,
      gain: 0.96,
      pitchJitter: 0.02,
      reverbSend: 0.22,
    });
    this.core.playSpatialSample("cardiac_s1_s2", {
      spatial: false,
      delay: vac + 0.12,
      gain: 0.88,
      playbackRate: 1.18,
      reverbSend: 0.05,
    });
  }

  playCaughtBreakerSnap() {
    if (!this.unlocked) return;
    this.core.playSpatialSample("solenoid_latch", {
      spatial: false,
      gain: 0.95,
      playbackRate: 0.84,
      reverbSend: 0.55,
    });
  }
}
