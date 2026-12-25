// JINKAN (人感センサー) — 100% Procedural Physical Foley & HRTF 3D Spatial Audio Engine
// Zero BGM, Zero raw sine-wave beeps, Zero AI music shimmer.
// Implements concrete garage convolution reverb, PIR relay click + starter sputter,
// dry asphalt vs. puddle splash footsteps, occluded 3D stalker footsteps, & shutter motor rumble.

export class GarageAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverbNode = null;
    this.noiseBuffer = null;
    this.shutterGain = null;
    this.shutterPanner = null;
    this.roomToneFilter = null;
    this.roomToneGain = null;
    this.unlocked = false;
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.88;
    this.master.connect(this.ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(2.5);
    this.reverbNode = this._createGarageConvolver(1.85);
    const revGain = this.ctx.createGain();
    revGain.gain.value = 0.34;
    this.reverbNode.connect(revGain);
    revGain.connect(this.master);

    this._startUndergroundRoomTone();
    this._startShutterMotorLoop();
    this.unlocked = true;
  }

  _createNoiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _createGarageConvolver(durationSec) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        // Slapback echo at ~38ms & ~74ms from concrete walls + exponential diffuse decay
        const slap = (Math.abs(t - 0.038) < 0.002 || Math.abs(t - 0.074) < 0.002) ? 0.55 : 0.0;
        const env = Math.pow(1 - i / len, 2.9) * 0.42 + slap;
        d[i] = (Math.random() * 2 - 1) * env;
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = impulse;
    return conv;
  }

  _makePanner(x, y, z, maxDist = 48) {
    const sx = Number.isFinite(x) ? x : 0;
    const sy = Number.isFinite(y) ? y : 0;
    const sz = Number.isFinite(z) ? z : 0;
    const p = this.ctx.createPanner();
    p.panningModel = "HRTF";
    p.distanceModel = "inverse";
    p.refDistance = 2.4;
    p.maxDistance = maxDist;
    p.rolloffFactor = 1.35;
    p.positionX.value = sx;
    p.positionY.value = sy;
    p.positionZ.value = sz;
    return p;
  }

  updateListener(pos, forward, up) {
    if (!this.unlocked || !this.ctx) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = pos.x;
      l.positionY.value = pos.y;
      l.positionZ.value = pos.z;
      l.forwardX.value = forward.x;
      l.forwardY.value = forward.y;
      l.forwardZ.value = forward.z;
      l.upX.value = up.x;
      l.upY.value = up.y;
      l.upZ.value = up.z;
    } else if (l.setPosition) {
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  _startUndergroundRoomTone() {
    // Sub-bass B2F ventilation hum (quiet physical room pressure, ZERO music)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 92;
    lp.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.055;

    this.roomToneFilter = lp;
    this.roomToneGain = gain;
    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.master);
    src.start();
  }

  _startShutterMotorLoop() {
    // Distant steel shutter motor gear rumble at Z = -45.5m
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 138;
    bp.Q.value = 3.2;

    this.shutterGain = this.ctx.createGain();
    this.shutterGain.gain.value = 0.08;
    this.shutterPanner = this._makePanner(0, 1.8, -45.5, 80);

    src.connect(bp);
    bp.connect(this.shutterGain);
    this.shutterGain.connect(this.shutterPanner);
    this.shutterPanner.connect(this.master);
    this.shutterPanner.connect(this.reverbNode);
    src.start();
  }

  setShutterActive(isClosing, urgency = 0) {
    if (!this.shutterGain || !this.ctx) return;
    const target = isClosing ? 0.08 + urgency * 0.14 : 0.0;
    this.shutterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  playSensorOn(x, y, z, isNearPlayer = false) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const panner = this._makePanner(x, y, z, 58);
    panner.connect(this.master);
    panner.connect(this.reverbNode);

    // 1) Sharp mechanical relay latch click ("カチッ")
    const clickSrc = this.ctx.createBufferSource();
    clickSrc.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 2350;
    hp.Q.value = 4.5;
    const cGain = this.ctx.createGain();
    cGain.gain.setValueAtTime(isNearPlayer ? 0.36 : 0.28, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    clickSrc.connect(hp);
    hp.connect(cGain);
    cGain.connect(panner);
    clickSrc.start(now);
    clickSrc.stop(now + 0.032);

    // 2) Fluorescent starter sputter ("ジジッ") 45ms later + subtle 120Hz ballast hum pulse
    const sputSrc = this.ctx.createBufferSource();
    sputSrc.buffer = this.noiseBuffer;
    const sBp = this.ctx.createBiquadFilter();
    sBp.type = "bandpass";
    sBp.frequency.value = 1480;
    sBp.Q.value = 2.8;
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(0.0001, now + 0.042);
    sGain.gain.linearRampToValueAtTime(0.18, now + 0.052);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
    sputSrc.connect(sBp);
    sBp.connect(sGain);
    sGain.connect(panner);
    sputSrc.start(now + 0.04);
    sputSrc.stop(now + 0.125);

    // Short warm-up 120Hz electromagnetic ballast hum
    const hum = this.ctx.createOscillator();
    hum.type = "sawtooth";
    hum.frequency.value = 120;
    const humLp = this.ctx.createBiquadFilter();
    humLp.type = "lowpass";
    humLp.frequency.value = 260;
    const hGain = this.ctx.createGain();
    hGain.gain.setValueAtTime(0.0001, now + 0.05);
    hGain.gain.linearRampToValueAtTime(isNearPlayer ? 0.048 : 0.03, now + 0.09);
    hGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
    hum.connect(humLp);
    humLp.connect(hGain);
    hGain.connect(panner);
    hum.start(now + 0.05);
    hum.stop(now + 0.68);
  }

  playSensorOff(x, y, z) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const panner = this._makePanner(x, y, z, 42);
    panner.connect(this.master);
    panner.connect(this.reverbNode);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 880;
    bp.Q.value = 3.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    src.connect(bp);
    bp.connect(g);
    g.connect(panner);
    src.start(now);
    src.stop(now + 0.03);
  }

  playPlayerFootstep(inPuddle = false, isCrouched = false) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    if (inPuddle) {
      // Glossy water puddle splash ("バシャッ")
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(2400 * pitchJitter, now);
      bp.frequency.exponentialRampToValueAtTime(950, now + 0.18);
      bp.Q.value = 1.6;

      const g = this.ctx.createGain();
      const vol = isCrouched ? 0.09 : 0.34;
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isCrouched ? 0.11 : 0.24));

      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      g.connect(this.reverbNode);
      src.start(now);
      src.stop(now + 0.26);
      return;
    }

    // Dry concrete/asphalt shoe sole contact
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 540 * pitchJitter;
    bp.Q.value = 1.9;

    const g = this.ctx.createGain();
    const vol = isCrouched ? 0.055 : 0.15;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    g.connect(this.reverbNode);
    src.start(now);
    src.stop(now + 0.085);
  }

  playEntityFootstep(x, y, z, isHunting = false, isOccluded = false) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const panner = this._makePanner(x, y, z, 52);

    // Dynamic obstacle occlusion low-pass filter (muffled behind pillars & vans!)
    const occFilter = this.ctx.createBiquadFilter();
    occFilter.type = "lowpass";
    occFilter.frequency.value = isOccluded ? 620 : 3200;

    panner.connect(occFilter);
    occFilter.connect(this.master);
    occFilter.connect(this.reverbNode);

    // Heavy asymmetric wet shoe impact + drag scrape
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = isHunting ? 360 : 270;
    bp.Q.value = 2.1;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(isHunting ? 0.46 : 0.30, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isHunting ? 0.13 : 0.19));

    src.connect(bp);
    bp.connect(g);
    g.connect(panner);
    src.start(now);
    src.stop(now + 0.21);

    // Sub-bass concrete slab mass impact (U-NEXT Set 02『ターミネーター2』Low/Mid=2.681 heavy pursuer mass law: 72Hz->42Hz)
    const massOsc = this.ctx.createOscillator();
    massOsc.type = "sine";
    massOsc.frequency.setValueAtTime(isHunting ? 78 : 66, now);
    massOsc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    const massGain = this.ctx.createGain();
    massGain.gain.setValueAtTime(isHunting ? 0.24 : 0.15, now);
    massGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    massOsc.connect(massGain);
    massGain.connect(panner);
    massOsc.start(now);
    massOsc.stop(now + 0.17);
  }

  playCarAlarmHorn(x, y, z) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const panner = this._makePanner(x, y, z, 65);
    panner.connect(this.master);
    panner.connect(this.reverbNode);

    // Dual-harmonic automotive horn pulse (395Hz + 495Hz filtered through car body resonance)
    for (const freq of [395, 495]) {
      const osc = this.ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freq;

      const lp = this.ctx.createBiquadFilter();
      lp.type = "bandpass";
      lp.frequency.value = 920;
      lp.Q.value = 1.8;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.015);
      g.gain.setValueAtTime(0.15, now + 0.23);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.29);

      osc.connect(lp);
      lp.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + 0.31);
    }
  }

  triggerRakugoAcousticVacuum(vacuumSec = 0.36) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.18, Math.min(1.5, Number.isFinite(vacuumSec) ? vacuumSec : 0.36));
    if (this.roomToneFilter && this.roomToneGain) {
      this.roomToneFilter.frequency.cancelScheduledValues(now);
      this.roomToneFilter.frequency.setValueAtTime(92, now);
      this.roomToneFilter.frequency.exponentialRampToValueAtTime(48, now + dur * 0.45);
      this.roomToneFilter.frequency.setValueAtTime(92, now + dur + 0.95);

      this.roomToneGain.gain.cancelScheduledValues(now);
      this.roomToneGain.gain.setValueAtTime(0.055, now);
      this.roomToneGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.55);
      this.roomToneGain.gain.linearRampToValueAtTime(0.055, now + dur + 1.1);
    }
    if (this.shutterGain) {
      this.shutterGain.gain.setTargetAtTime(0.0001, now, 0.04);
    }
  }

  playCaughtCloseUpFoley() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 0) Rakugo Pre-Peak Acoustic Vacuum (U-NEXT『にんげんこわい』telemetry law: 0.34s air-sucking silence before close-up!)
    const vac = 0.34;
    this.triggerRakugoAcousticVacuum(vac);

    // 1) Ear-close wet PVC raincoat grab & friction rustle after the 0.34s dead-air vacuum
    const pvcSrc = this.ctx.createBufferSource();
    pvcSrc.buffer = this.noiseBuffer;
    const pvcBp = this.ctx.createBiquadFilter();
    pvcBp.type = "bandpass";
    pvcBp.frequency.setValueAtTime(1650, now + vac);
    pvcBp.frequency.exponentialRampToValueAtTime(720, now + vac + 0.38);
    pvcBp.Q.value = 1.7;
    const pvcGain = this.ctx.createGain();
    pvcGain.gain.setValueAtTime(0.0001, now);
    pvcGain.gain.setValueAtTime(0.001, now + vac);
    pvcGain.gain.linearRampToValueAtTime(0.30, now + vac + 0.032);
    pvcGain.gain.exponentialRampToValueAtTime(0.001, now + vac + 0.42);
    pvcSrc.connect(pvcBp);
    pvcBp.connect(pvcGain);
    pvcGain.connect(this.master);
    pvcSrc.start(now + vac);
    pvcSrc.stop(now + vac + 0.44);

    // 2) Uncanny dry tracheal clicking rattle & sub-bass dread swell as the unhinged jaw trembles
    for (let i = 0; i < 6; i++) {
      const ct = now + vac + 0.24 + i * 0.088;
      const clk = this.ctx.createBufferSource();
      clk.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1120 + (i % 2) * 340;
      bp.Q.value = 6.5;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.15, ct);
      cg.gain.exponentialRampToValueAtTime(0.001, ct + 0.032);
      clk.connect(bp);
      bp.connect(cg);
      cg.connect(this.master);
      clk.start(ct);
      clk.stop(ct + 0.038);
    }

    const dread = this.ctx.createOscillator();
    dread.type = "sine";
    dread.frequency.setValueAtTime(56, now + 0.04);
    dread.frequency.exponentialRampToValueAtTime(36, now + 1.32);
    const dg = this.ctx.createGain();
    dg.gain.setValueAtTime(0.018, now + 0.04);
    dg.gain.exponentialRampToValueAtTime(0.0002, now + vac - 0.02);
    dg.gain.linearRampToValueAtTime(0.25, now + vac + 0.68);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 1.38);
    dread.connect(dg);
    dg.connect(this.master);
    dread.start(now + 0.04);
    dread.stop(now + 1.40);
  }

  playCaughtBreakerSnap() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1900, now);
    lp.frequency.exponentialRampToValueAtTime(90, now + 0.32);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.52, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.37);
  }
}
