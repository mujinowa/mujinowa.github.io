// Work #03 Shared Physical Hydro-Acoustics & Celtic Dorian Overtones Engine (`water_audio.js`)
// 100% Procedural WebAudio: Minnaert bubble-pinch equation f0 = 3.26 / R (+18% upward pitch chirp),
// concrete culvert slapback reverb (`sump`) vs laminar spring trickle & sparse D-Dorian fifths (`biotope`),
// plus U-NEXT『にんげんこわい』Rakugo Pre-Peak Acoustic Vacuum (`triggerRakugoLineStopVacuum`).

export class HydroAcousticEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.streamFilter = null;
    this.streamGain = null;
    this.noiseBuf = null;
    this.mode = "biotope";
    this.unlocked = false;
    this._dripAccum = 0;
    this._modalAccum = 2.5;
    this._rng = 20261226;
  }

  _rand() {
    this._rng = (1664525 * this._rng + 1013904223) >>> 0;
    return this._rng / 4294967296;
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.82;
    this.master.connect(this.ctx.destination);

    this.noiseBuf = this._makeNoise(2.4);
    this.reverb = this._makeVaultConvolver(1.65);
    const revGain = this.ctx.createGain();
    revGain.gain.value = 0.30;
    this.reverb.connect(revGain);
    revGain.connect(this.master);

    this._startWaterFlowBed();
    this.unlocked = true;
    this.setMode(this.mode);
  }

  _makeNoise(sec) {
    const len = Math.floor(this.ctx.sampleRate * sec);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _makeVaultConvolver(sec) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * sec);
    const imp = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = imp.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const slap = (Math.abs(t - 0.052) < 0.002 || Math.abs(t - 0.112) < 0.002) ? 0.48 : 0.0;
        d[i] = (Math.random() * 2 - 1) * (Math.pow(1 - i / len, 3.1) * 0.38 + slap);
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = imp;
    return conv;
  }

  _startWaterFlowBed() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;

    this.streamFilter = this.ctx.createBiquadFilter();
    this.streamFilter.type = "bandpass";
    this.streamFilter.frequency.value = 680;
    this.streamFilter.Q.value = 0.85;

    this.streamGain = this.ctx.createGain();
    this.streamGain.gain.value = 0.032;

    src.connect(this.streamFilter);
    this.streamFilter.connect(this.streamGain);
    this.streamGain.connect(this.master);
    src.start();
  }

  setMode(modeKey) {
    this.mode = modeKey === "sump" ? "sump" : "biotope";
    if (!this.unlocked || !this.ctx || !this.streamFilter || !this.streamGain) return;
    const now = this.ctx.currentTime;
    if (this.mode === "sump") {
      // Deep 78Hz B3F concrete culvert hydrostatic rumble
      this.streamFilter.type = "lowpass";
      this.streamFilter.frequency.setTargetAtTime(84, now, 0.15);
      this.streamGain.gain.setTargetAtTime(0.048, now, 0.15);
    } else {
      // Gentle mountain spring trickle over river pebbles
      this.streamFilter.type = "bandpass";
      this.streamFilter.frequency.setTargetAtTime(720, now, 0.15);
      this.streamGain.gain.setTargetAtTime(0.026, now, 0.15);
    }
  }

  setWardCDreadState(active) {
    // U-NEXT Set 03『シャッターアイランド』Ward-C (-55.15 dBFS, Low/High = 15.45x) acoustic contraction:
    // strips upper/mid frequencies to isolate 60Hz sub-bass vault pressure & solitary Minnaert ceiling drips.
    if (!this.unlocked || !this.ctx || !this.streamFilter || !this.streamGain || this.mode !== "sump") return;
    const now = this.ctx.currentTime;
    this.streamFilter.frequency.setTargetAtTime(active ? 58 : 84, now, 0.25);
    this.streamGain.gain.setTargetAtTime(active ? 0.032 : 0.048, now, 0.25);
  }

  playMinnaertDroplet(radiusMm = 2.2, pan = 0.0) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const rMeters = Math.max(0.0008, Math.min(0.006, (Number.isFinite(radiusMm) ? radiusMm : 2.2) * 0.001));
    // Minnaert bubble acoustic frequency f0 = 3.26 / R_meters (e.g. R=2.2mm -> 1481 Hz) + upward pinch-off chirp!
    const f0 = Math.min(4200, Math.max(380, 3.26 / rMeters));

    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0 * 0.88, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 1.18, now + 0.026);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(this.mode === "sump" ? 0.11 : 0.075, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 0.055);

    const pNode = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    osc.connect(g);
    if (pNode) {
      pNode.pan.value = Math.max(-0.9, Math.min(0.9, Number.isFinite(pan) ? pan : 0));
      g.connect(pNode);
      pNode.connect(this.master);
      pNode.connect(this.reverb);
    } else {
      g.connect(this.master);
      g.connect(this.reverb);
    }
    osc.start(now);
    osc.stop(now + 0.062);
  }

  playDorianHarmonicBreath(noteIdx = 0) {
    // Sparse Celtic/Irish D-Dorian open modal notes (D4, A4, C5, E5, G4 — zero major/minor pop triad progression!)
    if (!this.unlocked || !this.ctx || this.mode !== "biotope") return;
    const dorianHz = [293.66, 440.0, 523.25, 659.25, 392.0];
    const f = dorianHz[Math.abs(noteIdx | 0) % dorianHz.length];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = f;

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = f * 2.1;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0002, now + 2.4);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.reverb);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 2.45);
  }

  triggerRakugoLineStopVacuum(vacuumSec = 0.42) {
    // Candidate A『暗渠検体』bobber-stop horror cue: 0.42s dead-water silence -> sudden wire tension snap!
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.2, Math.min(1.4, Number.isFinite(vacuumSec) ? vacuumSec : 0.42));
    if (this.streamGain) {
      this.streamGain.gain.cancelScheduledValues(now);
      this.streamGain.gain.setValueAtTime(this.streamGain.gain.value, now);
      this.streamGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.45);
      this.streamGain.gain.linearRampToValueAtTime(0.048, now + dur + 1.1);
    }

    // Sub-surface wire taut twang + heavy submerged water displacement thud right after vacuum!
    const snap = this.ctx.createOscillator();
    snap.type = "sawtooth";
    snap.frequency.setValueAtTime(142, now + dur);
    snap.frequency.exponentialRampToValueAtTime(46, now + dur + 0.28);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 310;
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.setValueAtTime(0.24, now + dur);
    sg.gain.exponentialRampToValueAtTime(0.0005, now + dur + 0.32);
    snap.connect(lp);
    lp.connect(sg);
    sg.connect(this.master);
    sg.connect(this.reverb);
    snap.start(now + dur);
    snap.stop(now + dur + 0.34);
  }

  update(dt) {
    if (!this.unlocked || !this.ctx) return;
    this._dripAccum -= dt;
    if (this._dripAccum <= 0) {
      const rMm = this.mode === "sump" ? (2.6 + this._rand() * 1.8) : (1.3 + this._rand() * 1.4);
      this.playMinnaertDroplet(rMm, (this._rand() - 0.5) * 1.4);
      this._dripAccum = this.mode === "sump" ? (1.4 + this._rand() * 2.6) : (0.35 + this._rand() * 0.85);
    }
    if (this.mode === "biotope") {
      this._modalAccum -= dt;
      if (this._modalAccum <= 0) {
        this.playDorianHarmonicBreath(Math.floor(this._rand() * 5));
        this._modalAccum = 4.5 + this._rand() * 5.0;
      }
    }
  }
}
