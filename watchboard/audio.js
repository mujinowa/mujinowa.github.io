// NIGHT WATCHBOARD (深夜守衛盤) — 100% Procedural B1F Security Console & Telephone Bandpass Foley Engine
// Zero BGM, Zero external MP3s, Zero non-finite AudioParam crashes.

export class WatchboardAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.roomHumFilter = null;
    this.roomHumGain = null;
    this.unlocked = false;
    this.ringTimer = 0;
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
    this.master.gain.value = 0.85;
    this.master.connect(this.ctx.destination);
    this.noiseBuf = this._makeNoise(2.0);
    this._startConsoleRoomHum();
    this.unlocked = true;
  }

  _makeNoise(sec) {
    const len = Math.floor(this.ctx.sampleRate * sec);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _startConsoleRoomHum() {
    // Low 60Hz B1F electrical transformer & CRT cooling fan airflow
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 105;
    const g = this.ctx.createGain();
    g.gain.value = 0.045;
    this.roomHumFilter = lp;
    this.roomHumGain = g;
    src.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    src.start();
  }

  playRotaryChannelClick() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1950;
    bp.Q.value = 4.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.04);
  }

  playShutterToggle(closing = true) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Heavy metallic toggle snap
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = closing ? 1420 : 2180;
    bp.Q.value = 3.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + 0.05);

    // Distant steel fire-shutter motor rumble through floor slab
    const rSrc = this.ctx.createBufferSource();
    rSrc.buffer = this.noiseBuf;
    const rLp = this.ctx.createBiquadFilter();
    rLp.type = "lowpass";
    rLp.frequency.value = closing ? 145 : 185;
    const rG = this.ctx.createGain();
    rG.gain.setValueAtTime(0.001, now + 0.04);
    rG.gain.linearRampToValueAtTime(0.20, now + 0.12);
    rG.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    rSrc.connect(rLp);
    rLp.connect(rG);
    rG.connect(this.master);
    rSrc.start(now + 0.04);
    rSrc.stop(now + 0.65);
  }

  playPhoneBellBurst() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Classic mechanical twin-bell industrial intercom trill
    for (let k = 0; k < 5; k++) {
      const t = now + k * 0.055;
      for (const f of [1180, 1540]) {
        const osc = this.ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = f;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t);
        osc.stop(t + 0.05);
      }
    }
  }

  playTelephoneLineCue(cueType = "human_breath") {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    // 300Hz-2900Hz telephone receiver carbon-mic bandpass chain
    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 320;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2850;
    hp.connect(lp);
    lp.connect(this.master);

    if (cueType === "human_breath") {
      // Short urgent human breath bursts over line
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.36;
        const s = this.ctx.createBufferSource();
        s.buffer = this.noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 920;
        bp.Q.value = 1.8;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        s.connect(bp);
        bp.connect(g);
        g.connect(hp);
        s.start(t);
        s.stop(t + 0.28);
      }
    } else if (cueType === "anomaly_drag_and_hum") {
      // Contradictory heavy dragging boot scrape + 120Hz faulty ballast buzz over phone!
      const hum = this.ctx.createOscillator();
      hum.type = "sawtooth";
      hum.frequency.value = 120;
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(0.09, now);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      hum.connect(hg);
      hg.connect(hp);
      hum.start(now);
      hum.stop(now + 0.98);

      const s = this.ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      s.connect(g);
      g.connect(hp);
      s.start(now + 0.15);
      s.stop(now + 0.68);
    } else {
      // Sticky pin tap
      const s = this.ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      s.connect(g);
      g.connect(hp);
      s.start(now);
      s.stop(now + 0.035);
    }
  }

  playBreakerTrip() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1750, now);
    lp.frequency.exponentialRampToValueAtTime(75, now + 0.36);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.48, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
    s.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    s.start(now);
    s.stop(now + 0.42);
  }

  playAnomalyShutterImpact() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Heavy metallic slam from the other side of the sealed fire shutter!
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(58, now + 0.72);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    s.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    s.start(now);
    s.stop(now + 0.78);
  }

  playSurvivorPassChime() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const [idx, freq] of [[0, 660], [1, 880]]) {
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.075, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.18);
    }
  }

  triggerRakugoAcousticVacuum(vacuumSec = 0.34) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.18, Math.min(1.5, Number.isFinite(vacuumSec) ? vacuumSec : 0.34));
    if (this.roomHumFilter && this.roomHumGain) {
      this.roomHumFilter.frequency.cancelScheduledValues(now);
      this.roomHumFilter.frequency.setValueAtTime(105, now);
      this.roomHumFilter.frequency.exponentialRampToValueAtTime(48, now + dur * 0.45);
      this.roomHumFilter.frequency.setValueAtTime(105, now + dur + 0.95);

      this.roomHumGain.gain.cancelScheduledValues(now);
      this.roomHumGain.gain.setValueAtTime(0.045, now);
      this.roomHumGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.55);
      this.roomHumGain.gain.linearRampToValueAtTime(0.045, now + dur + 1.1);
    }
  }

  playBoothWindowBreachScare() {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Rakugo Pre-Peak Acoustic Vacuum: suck out B1F console room hum for 0.32s before wet boot slams hit glass!
    const vac = 0.32;
    this.triggerRakugoAcousticVacuum(vac);

    for (let i = 0; i < 4; i++) {
      const t = now + vac + i * 0.18;
      const s = this.ctx.createBufferSource();
      s.buffer = this.noiseBuf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = i === 3 ? 520 : 210 + i * 40;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(i === 3 ? 0.68 : 0.24 + i * 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.55 : 0.14));
      s.connect(lp);
      lp.connect(g);
      g.connect(this.master);
      s.start(t);
      s.stop(t + (i === 3 ? 0.58 : 0.16));
    }
  }
}
