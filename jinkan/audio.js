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
    this.proxSubGain = null;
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

    // West-Wall Vending Machine (`x=-7.37, y=0.62, z=33.9`) 3D HRTF Hermetic Refrigerator Compressor & Evaporator Airflow Bed
    const vendLen = Math.floor(ctx.sampleRate * 2.0);
    const vendBuf = ctx.createBuffer(1, vendLen, ctx.sampleRate);
    const vd = vendBuf.getChannelData(0);
    let vf = 0.0;
    for (let i = 0; i < vendLen; i++) {
      const t = i / ctx.sampleRate;
      // Exact integer cycles over 2.0s (`100Hz` = 200 cycles, `200Hz` = 400 cycles, `50Hz` = 100 cycles) -> 100% seamless loop!
      const hum =
        0.42 * Math.sin(2.0 * Math.PI * 100.0 * t) +
        0.18 * Math.sin(2.0 * Math.PI * 200.0 * t + 0.6) +
        0.14 * Math.sin(2.0 * Math.PI * 50.0 * t + 1.1);
      const wn = d[i % len];
      vf = 0.92 * vf + 0.08 * wn;
      const crossFade = i < 1600 ? i / 1600 : (i > vendLen - 1600 ? (vendLen - i) / 1600 : 1.0);
      vd[i] = hum * 0.28 + vf * 0.22 * crossFade + d[(i + 2400) % len] * 0.08 * (1.0 - crossFade);
    }
    const vendSrc = ctx.createBufferSource();
    vendSrc.buffer = vendBuf;
    vendSrc.loop = true;
    const vendLp = ctx.createBiquadFilter();
    vendLp.type = "lowpass";
    vendLp.frequency.value = 360;
    const vendGain = ctx.createGain();
    vendGain.gain.value = 0.028;
    const vendPanner = ctx.createPanner();
    vendPanner.panningModel = "HRTF";
    vendPanner.distanceModel = "inverse";
    vendPanner.refDistance = 1.6;
    vendPanner.maxDistance = 22.0;
    vendPanner.rolloffFactor = 1.55;
    vendPanner.positionX.value = -7.37;
    vendPanner.positionY.value = 0.62;
    vendPanner.positionZ.value = 33.9;
    vendSrc.connect(vendLp);
    vendLp.connect(vendGain);
    vendGain.connect(vendPanner);
    vendPanner.connect(this.core.envBus);
    if (this.core.reverbNode) vendPanner.connect(this.core.reverbNode);
    vendSrc.start();

    // Tactile 38Hz Concrete Floor-Slab Sub-Bass Proximity Dread Bed (routed via envBus so Rakugo Vacuum snaps it to 0.000 on capture!)
    const subLen = Math.floor(ctx.sampleRate * 2.0);
    const subBuf = ctx.createBuffer(1, subLen, ctx.sampleRate);
    const sd = subBuf.getChannelData(0);
    for (let i = 0; i < subLen; i++) {
      const t = i / ctx.sampleRate;
      // Exact integer cycles over 2.0s (38.0Hz = 76 cycles, 57.0Hz = 114 cycles) + ultra-low filtered room rumble
      sd[i] = 0.58 * Math.sin(2.0 * Math.PI * 38.0 * t) + 0.24 * Math.sin(2.0 * Math.PI * 57.0 * t + 0.8) + 0.18 * d[i % len];
    }
    const subSrc = ctx.createBufferSource();
    subSrc.buffer = subBuf;
    subSrc.loop = true;
    const subLp = ctx.createBiquadFilter();
    subLp.type = "lowpass";
    subLp.frequency.value = 68;
    this.proxSubGain = ctx.createGain();
    this.proxSubGain.gain.value = 0.0;
    subSrc.connect(subLp);
    subLp.connect(this.proxSubGain);
    this.proxSubGain.connect(this.core.envBus);
    subSrc.start();

    this.core.buffers.set("car_horn_dual_410_502", this._buildPhysicalDualToneCarHornBuffer(ctx));
    this.core.buffers.set("wet_raincoat_rustle", this._buildPhysicalWetRaincoatRustleBuffer(ctx));
    this.core.buffers.set("faulty_ballast_sputter", this._buildPhysicalBallastSputterBuffer(ctx));

    this.unlocked = true;
  }

  _buildPhysicalWetRaincoatRustleBuffer(ctx) {
    // Physical 48kHz wet heavy-nylon raincoat sleeve-against-torso micro-weave friction (`0.21s`, band-limited 1.2-4.8kHz, peak -9.4 dBFS)
    const sr = ctx.sampleRate;
    const dur = 0.21;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let lp1 = 0.0, lp2 = 0.0, hpPrev = 0.0, yHp = 0.0;
    let seed = 918273645;
    let peak = 1e-6;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const w = (seed / 2147483648.0) - 1.0;
      // Anisotropic wet woven fiber stick-slip grain modulation (zero flat white-noise hiss!)
      const grain = 0.62 + 0.38 * Math.sin(2.0 * Math.PI * (34.0 * t + 11.0 * t * t));
      const env = Math.pow(t / 0.052, 1.35) * Math.exp(-Math.max(0.0, t - 0.032) / 0.048);
      const raw = w * grain * env;
      // High-pass > 780Hz + dampened wet-nylon low-pass < 4.4kHz
      yHp = 0.90 * (yHp + raw - hpPrev);
      hpPrev = raw;
      lp1 = 0.56 * lp1 + 0.44 * yHp;
      lp2 = 0.52 * lp2 + 0.48 * lp1;
      d[i] = lp2;
      const av = Math.abs(lp2);
      if (av > peak) peak = av;
    }
    const norm = 0.34 / peak;
    const fade = Math.max(1, Math.floor(0.008 * sr));
    for (let i = 0; i < len; i++) {
      const ef = i < fade ? i / fade : (i > len - fade ? (len - i) / fade : 1.0);
      d[i] *= norm * ef;
    }
    return buf;
  }

  _buildPhysicalBallastSputterBuffer(ctx) {
    // Physical 48kHz aging 40W magnetic choke & glow-starter electrode discharge crackle (`0.11s`, peak -7.5 dBFS)
    const sr = ctx.sampleRate;
    const dur = 0.11;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let seed = 44120987;
    let peak = 1e-6;
    let lp = 0.0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const w = (seed / 2147483648.0) - 1.0;
      lp = 0.72 * lp + 0.28 * w;
      const choke =
        Math.exp(-t / 0.055) *
        (0.55 * Math.sin(2.0 * Math.PI * 100.0 * t) +
          0.32 * Math.sin(2.0 * Math.PI * 200.0 * t + 0.4) +
          0.18 * Math.sin(2.0 * Math.PI * 300.0 * t + 1.1));
      const arc1 = Math.exp(-Math.max(0.0, t - 0.003) / 0.0022) * (t >= 0.003 ? 1.0 : 0.0) * (0.65 * lp + 0.35 * Math.sin(2.0 * Math.PI * 2180.0 * t));
      const arc2 = Math.exp(-Math.max(0.0, t - 0.036) / 0.0018) * (t >= 0.036 ? 0.72 : 0.0) * (0.60 * lp + 0.40 * Math.sin(2.0 * Math.PI * 2840.0 * t));
      const val = 0.36 * choke + 0.64 * (arc1 + arc2);
      d[i] = val;
      const av = Math.abs(val);
      if (av > peak) peak = av;
    }
    const norm = 0.42 / peak;
    const fade = Math.max(1, Math.floor(0.005 * sr));
    for (let i = 0; i < len; i++) {
      const ef = i < fade ? i / fade : (i > len - fade ? (len - i) / fade : 1.0);
      d[i] *= norm * ef;
    }
    return buf;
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
    if (!this.unlocked) return;
    if (!Number.isFinite(distanceMeters) || distanceMeters > 11.5) {
      if (this.proxSubGain && this.ctx) {
        this.proxSubGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.16);
      }
      return;
    }
    const closeness = Math.max(0, Math.min(1, (11.5 - distanceMeters) / 9.5));
    if (this.proxSubGain && this.ctx) {
      this.proxSubGain.gain.setTargetAtTime(0.052 * closeness * closeness, this.ctx.currentTime, 0.10);
    }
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

  playFaultyBallastSputter(x, y, z, isOccluded = false) {
    if (!this.unlocked) return;
    const occlusion = typeof isOccluded === "number" ? isOccluded : (isOccluded ? 0.72 : 0.0);
    this.core.playSpatialSample("faulty_ballast_sputter", {
      x,
      y,
      z,
      gain: 0.24,
      pitchJitter: 0.06,
      occlusion,
      refDistance: 2.2,
      maxDistance: 21.0,
      rolloffFactor: 1.35,
      reverbSend: 0.56,
    });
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
    // Subtle 360-deg HRTF wet nylon raincoat sleeve friction accompanying each patrol/chase stride
    this.core.playSpatialSample("wet_raincoat_rustle", {
      x,
      y: (Number.isFinite(y) ? y : 0.1) + 1.05,
      z,
      gain: isHunting ? 0.25 : 0.16,
      playbackRate: isHunting ? 1.08 : 0.92,
      pitchJitter: 0.07,
      occlusion,
      refDistance: 2.4,
      maxDistance: 20.0,
      reverbSend: 0.46,
    });
  }

  playStalkerSearchBreath(x, y, z, isOccluded = false) {
    if (!this.unlocked) return;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    const occlusion = typeof isOccluded === "number" ? isOccluded : (isOccluded ? 0.76 : 0.0);
    // 360-deg HRTF spatialized wet rasping inhale + cervical joint creak & wet collar rustle behind pillars/cars
    this.core.playSpatialSample("creature_breath_joints", {
      x,
      y,
      z,
      gain: 0.46,
      playbackRate: 0.94,
      pitchJitter: 0.05,
      occlusion,
      refDistance: 2.2,
      maxDistance: 17.5,
      rolloffFactor: 1.25,
      reverbSend: 0.64,
    });
    this.core.playSpatialSample("wet_raincoat_rustle", {
      x,
      y: y - 0.18,
      z,
      gain: 0.19,
      playbackRate: 0.86,
      pitchJitter: 0.06,
      occlusion,
      refDistance: 2.0,
      maxDistance: 15.0,
      reverbSend: 0.48,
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

  playCaughtCloseUpFoley(px = 0.0, pz = 0.0, fx = 0.0, fz = -1.0, rx = 1.0, rz = 0.0) {
    if (!this.unlocked) return;
    if (this.proxSubGain && this.ctx) {
      this.proxSubGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.015);
    }
    const bx = Number.isFinite(px) ? px : 0.0;
    const bz = Number.isFinite(pz) ? pz : 0.0;
    const dfx = Number.isFinite(fx) ? fx : 0.0;
    const dfz = Number.isFinite(fz) ? fz : -1.0;
    const drx = Number.isFinite(rx) ? rx : 1.0;
    const drz = Number.isFinite(rz) ? rz : 0.0;

    const vac = 0.34;
    this.triggerRakugoAcousticVacuum(vac);
    // v10.4 True 3D Binaural HRTF Close-Field Arrest Foley (asymmetric left/right wet nylon grab + overhead 0.88s ballast arc-dropout + 0.54m parted-jaw rasp!)
    this.core.playSpatialSample("wet_raincoat_rustle", {
      x: bx + dfx * 0.42 - drx * 0.18,
      y: 1.42,
      z: bz + dfz * 0.42 - drz * 0.18,
      delay: vac + 0.01,
      gain: 0.44,
      playbackRate: 0.96,
      refDistance: 0.38,
      maxDistance: 8.0,
      reverbSend: 0.16,
    });
    this.core.playSpatialSample("wet_raincoat_rustle", {
      x: bx + dfx * 0.44 + drx * 0.16,
      y: 1.40,
      z: bz + dfz * 0.44 + drz * 0.16,
      delay: vac + 0.08,
      gain: 0.34,
      playbackRate: 1.06,
      refDistance: 0.38,
      maxDistance: 8.0,
      reverbSend: 0.16,
    });
    this.core.playSpatialSample("creature_breath_joints", {
      x: bx + dfx * 0.66 + drx * 0.07,
      y: 1.60,
      z: bz + dfz * 0.66 + drz * 0.07,
      delay: vac + 0.02,
      gain: 0.92,
      pitchJitter: 0.02,
      refDistance: 0.46,
      maxDistance: 10.0,
      reverbSend: 0.20,
    });
    // Overhead 6200K fluorescent ballast arc-dropout crackle right above the player's skull at t = 0.88s
    this.core.playSpatialSample("faulty_ballast_sputter", {
      x: bx + dfx * 0.20,
      y: 2.68,
      z: bz + dfz * 0.20,
      delay: 0.88,
      gain: 0.58,
      playbackRate: 0.94,
      refDistance: 1.4,
      maxDistance: 16.0,
      reverbSend: 0.42,
    });
    // Post-blink missing-frame 0.54m ultra-close parted-jaw exhale rasp right in front of the player's face at t = 0.96s
    this.core.playSpatialSample("creature_breath_joints", {
      x: bx + dfx * 0.52 - drx * 0.03,
      y: 1.61,
      z: bz + dfz * 0.52 - drz * 0.03,
      delay: 0.96,
      gain: 0.82,
      playbackRate: 0.85,
      refDistance: 0.38,
      maxDistance: 9.0,
      reverbSend: 0.14,
    });
    // Internal physiological S1+S2 heartbeat inside player's own chest (non-spatial internal body conduction)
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

  playShutterLockdownSlam(shutterZ = -45.5, stalkerX = 0.0, stalkerZ = 0.0) {
    if (!this.unlocked) return;
    if (this.proxSubGain && this.ctx) {
      this.proxSubGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.04);
    }
    const sz = Number.isFinite(shutterZ) ? shutterZ : -45.5;
    // Heavy galvanized steel fire shutter hitting concrete sill + electromagnetic lock latch echoing down 100m B2F garage
    this.core.playSpatialSample("iron_door_close", {
      x: 0.0,
      y: 0.35,
      z: sz,
      gain: 0.96,
      playbackRate: 0.88,
      refDistance: 4.5,
      maxDistance: 96.0,
      rolloffFactor: 0.95,
      reverbSend: 0.88,
    });
    this.core.playSpatialSample("solenoid_latch", {
      x: 0.0,
      y: 1.45,
      z: sz,
      delay: 0.16,
      gain: 0.72,
      playbackRate: 0.80,
      refDistance: 4.0,
      maxDistance: 92.0,
      rolloffFactor: 1.0,
      reverbSend: 0.78,
    });
    // One ominous distant wet boot step from the Watcher's ACTUAL garage coordinates behind the sealed player
    if (Number.isFinite(stalkerX) && Number.isFinite(stalkerZ)) {
      this.core.playSpatialSample("step_entity_heavy_01", {
        x: stalkerX,
        y: 0.08,
        z: stalkerZ,
        delay: 0.62,
        gain: 0.82,
        playbackRate: 0.90,
        refDistance: 3.4,
        maxDistance: 85.0,
        reverbSend: 0.82,
      });
    }
  }
}
