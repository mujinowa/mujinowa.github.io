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

    this.core.buffers.set("car_horn_dual_410_502", this._buildPhysicalDualToneCarHornBuffer(ctx));

    this.unlocked = true;
  }

  _buildPhysicalDualToneCarHornBuffer(ctx) {
    const sr = ctx.sampleRate;
    const dur = 0.34;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);

    // Physical Japanese OEM dual-disc steel-diaphragm horn pair (408.5 Hz Low + 502.0 Hz High)
    // Band-limited damped membrane modes + engine-bay grille cavity formants (zero raw sawtooth!)
    const freqs = [408.5, 502.0];
    const modeWeights = [1.0, 0.68, 0.82, 0.44, 0.52, 0.29, 0.21, 0.13, 0.08];
    const phases1 = new Float64Array(modeWeights.length);
    const phases2 = new Float64Array(modeWeights.length);
    const holdEnd = 0.262;
    let breakerLp = 0.0;
    let peak = 1e-6;

    const cavityFormant = (fHz) => {
      const g1 = 1.0 + 0.55 * Math.exp(-Math.pow((fHz - 455.0) / 140.0, 2));
      const g2 = 1.0 + 1.15 * Math.exp(-Math.pow((fHz - 1185.0) / 260.0, 2));
      const g3 = 1.0 + 0.92 * Math.exp(-Math.pow((fHz - 2280.0) / 390.0, 2));
      const g4 = 1.0 + 0.48 * Math.exp(-Math.pow((fHz - 3180.0) / 460.0, 2));
      return g1 * g2 * g3 * g4;
    };

    let seed = 73491821;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 2147483648.0) - 1.0;
      breakerLp = 0.94 * breakerLp + 0.06 * white;

      // 12ms electromagnetic coil energizing pitch ramp + subtle 58Hz supply ripple
      const pitchRamp = 1.0 - 0.022 * Math.exp(-t / 0.011) + 0.0022 * Math.sin(2.0 * Math.PI * 58.0 * t);
      const attackEnv = 1.0 - Math.exp(-t / 0.0038);
      const inTail = t > holdEnd;
      const tTail = inTail ? (t - holdEnd) : 0.0;

      let s = 0.0;
      for (let m = 0; m < modeWeights.length; m++) {
        const k = m + 1;
        const tailDamp = inTail ? Math.exp(-tTail * (19.0 + k * 5.2)) : 1.0;
        const fA = freqs[0] * k * pitchRamp * (1.0 + 0.004 * breakerLp);
        const fB = freqs[1] * k * pitchRamp * (1.0 - 0.0035 * breakerLp);
        phases1[m] += (2.0 * Math.PI * fA) / sr;
        phases2[m] += (2.0 * Math.PI * fB) / sr;
        if (fA < sr * 0.44) {
          s += modeWeights[m] * cavityFormant(fA) * tailDamp * Math.sin(phases1[m]);
        }
        if (fB < sr * 0.44) {
          s += modeWeights[m] * 0.94 * cavityFormant(fB) * tailDamp * Math.sin(phases2[m] + 0.37 * k);
        }
      }

      // Mechanical armature contact snap at onset & release
      const onsetClick = Math.exp(-t / 0.0018) * (0.45 * Math.sin(2.0 * Math.PI * 1640.0 * t) + 0.35 * white);
      const releaseClick = inTail
        ? Math.exp(-tTail / 0.0022) * (0.26 * Math.sin(2.0 * Math.PI * 1420.0 * tTail) + 0.18 * white)
        : 0.0;

      // Soft diaphragm excursion saturation (steel disc mechanical limit)
      const val = Math.tanh(0.32 * s * attackEnv) + 0.18 * (onsetClick + releaseClick);
      d[i] = val;
      const av = Math.abs(val);
      if (av > peak) peak = av;
    }

    // Normalize strictly to 0.58 (-4.73 dBFS) with 4ms end fade-out so zero end click
    const norm = 0.58 / peak;
    const fadeSamples = Math.max(1, Math.floor(0.005 * sr));
    for (let i = 0; i < len; i++) {
      const endFade = i > len - fadeSamples ? (len - i) / fadeSamples : 1.0;
      d[i] *= norm * endFade;
    }
    return buf;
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

  playCarAlarmHorn(x, y, z, isOccluded = false) {
    if (!this.unlocked) return;
    const occlusion = typeof isOccluded === "number" ? isOccluded : (isOccluded ? 0.58 : 0.0);
    // Physical 48kHz Japanese OEM dual-disc diaphragm horn (408.5Hz + 502Hz) + relay latch in 360-deg HRTF garage space
    this.core.playSpatialSample("car_horn_dual_410_502", {
      x,
      y,
      z,
      gain: 0.86,
      pitchJitter: 0.006,
      occlusion,
      refDistance: 3.6,
      maxDistance: 68.0,
      rolloffFactor: 1.12,
      reverbSend: 0.86,
    });
    this.core.playSpatialSample("solenoid_latch", {
      x,
      y,
      z,
      gain: 0.28,
      playbackRate: 0.92,
      occlusion,
      refDistance: 2.6,
      reverbSend: 0.48,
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
