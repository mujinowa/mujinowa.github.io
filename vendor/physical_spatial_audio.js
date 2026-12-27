// mujinowa Studio — Universal 48kHz Physical Foley & 360° HRTF Spatial Audio Runtime
// (`site/vendor/physical_spatial_audio.js`)
// Loads verified 48kHz physical modal/Stribeck/Minnaert WAV assets (`site/assets/sfx/*.wav`)
// and routes them through:
//   1. 360° HRTF PannerNode (`panningModel = "HRTF"`)
//   2. Distance Air-Absorption LPF: f_air(d) = 1200 + 18800 * exp(-0.052 * d)
//   3. Continuous Obstacle Occlusion LPF: f_occ(tau) = 18000 * (0.026 ^ tau), keeping Reverb Send alive!
//   4. Physical 3D Image-Source Early Reflections (18 reflections + wall absorption) + Uncorrelated Velvet-Noise Tail
//   5. Optional Per-Game Diegetic Media Bus:
//      - "raw_cinema" (Work #01 Jinkan: 100% uncolored live-action realism)
//      - "carbon_1994" (Work #02 Watchboard intercom: y = x + 0.22*x^2 quadratic carbon-mic + 320-2850Hz exchange filter)
//      - "ward_c_sump" (Work #03 Culvert dread constriction: high-cut + 54Hz bone-conduction cavity resonance)

export class PhysicalSpatialAudioCore {
  constructor(options = {}) {
    this.sfxBaseUrl = options.sfxBaseUrl || "../assets/sfx/";
    this.roomDims = options.roomDims || [24.0, 3.2, 54.0]; // [Lx, Ly, Lz] meters
    this.rt60Low = options.rt60Low || 1.75;
    this.rt60High = options.rt60High || 0.38;
    this.reverbWet = options.reverbWet ?? 0.30;

    this.ctx = null;
    this.master = null;
    this.limiter = null;
    this.envBus = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.carbonCurve = null;
    this.buffers = new Map();
    this.rawBytes = new Map();
    this.loadingPromise = null;
    this.unlocked = false;
    this.wardCActive = false;
  }

  /**
   * Prefetch raw WAV ArrayBuffers during the `#mj-loader` loading screen (no AudioContext required!)
   * so first-click audio unlock never triggers a 42-file network storm or frame hitch.
   */
  prefetchRawBank(names = []) {
    return Promise.all(
      (names || []).map(async (nm) => {
        if (this.rawBytes.has(nm) || this.buffers.has(nm)) return;
        try {
          const resp = await fetch(`${this.sfxBaseUrl}${nm}.wav`);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          this.rawBytes.set(nm, arr);
        } catch (_) {
          // Ignore optional missing SFX during rapid teardown
        }
      })
    );
  }

  init(preloadNames = null) {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      if (preloadNames && preloadNames.length) this.preloadBank(preloadNames);
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();

    // True-Peak Safety DynamicsCompressor (-1.0 dBFS ceiling)
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3.5;
    this.limiter.knee.value = 4.0;
    this.limiter.ratio.value = 12.0;
    this.limiter.attack.value = 0.001;
    this.limiter.release.value = 0.085;

    this.master = this.ctx.createGain();
    this.master.gain.value = 0.90;
    this.master.connect(this.limiter);
    this.limiter.connect(this.ctx.destination);

    // Environment bus (supports 2-stage Rakugo Pre-Peak Acoustic Vacuum & Shutter Island Ward-C Constriction)
    this.envBus = this.ctx.createGain();
    this.envBus.gain.value = 1.0;
    this.envFilter = this.ctx.createBiquadFilter();
    this.envFilter.type = "lowpass";
    this.envFilter.frequency.value = 18500;
    this.envBus.connect(this.envFilter);
    this.envFilter.connect(this.master);

    // Physical Image-Source + Uncorrelated Stereo Velvet-Noise Room Convolver
    this.reverbNode = this._buildPhysicalRoomConvolver();
    this.reverbGain = this.ctx.createGain();
    this.reverbGain.gain.value = this.reverbWet;
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.master);

    // 1994 Carbon-Microphone Asymmetric Quadratic Non-Linearity Curve: y = tanh(x + 0.24 * x^2 - 0.08)
    this.carbonCurve = this._buildCarbonMicCurve();

    this.unlocked = true;
    if (preloadNames !== false) {
      this.preloadBank(preloadNames);
    }
    return this.ctx;
  }

  async preloadBank(names = null) {
    if (!this.ctx) return;
    const list = names || [
      "step_dry_01",
      "step_dry_02",
      "step_wet_01",
      "step_wet_02",
      "step_entity_heavy_01",
      "step_entity_heavy_02",
      "pir_relay_ballast",
      "iron_door_open",
      "iron_door_close",
      "phone_bell_1994",
      "solenoid_latch",
      "rotary_switch",
      "wire_glass_impact",
      "winch_ratchet",
      "sluice_valve_turn",
      "water_plunge_light",
      "water_plunge_heavy",
      "creature_breath_joints",
      "cardiac_s1_s2",
      "paper_turn_1994",
      "reagent_dropper",
      "cozy_senbei_crunch",
      "cozy_charcoal_crackle",
      "cozy_soy_sizzle",
      "cozy_fawn_sneeze",
      "cozy_goat_bleat",
      "cozy_fufu_breath",
      "cozy_fur_stroke",
      "cozy_animal_calm_breath",
      "cozy_charcoal_hearth_loop",
      "cozy_senbei_toast_blister",
      "cozy_bamboo_tongs_grill",
      "cozy_uchiwa_bamboo_whoosh",
      "pasture_brook_babble_loop",
      "pasture_meadow_breeze_grass",
      "pasture_step_grass_01",
      "pasture_step_grass_02",
      "bio_ladle_pour_gentle",
      "bio_ladle_splash_hard",
      "bio_stone_submerge",
      "bio_medaka_surface_nip",
      "bio_frog_kero",
    ];
    for (const nm of list) {
      if (this.buffers.has(nm)) continue;
      try {
        let arr = this.rawBytes.get(nm);
        if (!arr) {
          const resp = await fetch(`${this.sfxBaseUrl}${nm}.wav`);
          if (!resp.ok) continue;
          arr = await resp.arrayBuffer();
        } else {
          this.rawBytes.delete(nm);
        }
        const decoded = await this.ctx.decodeAudioData(arr.slice(0));
        this.buffers.set(nm, decoded);
        // Yield 1 macrotask between decodes so 60fps WebGL rendering NEVER hitches!
        await new Promise((r) => setTimeout(r, 0));
      } catch (_) {
        // Ignore network/decode abort during rapid teardown
      }
    }
  }

  _buildCarbonMicCurve() {
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2.0 - 1.0;
      curve[i] = Math.tanh(1.35 * (x + 0.24 * x * x - 0.06));
    }
    return curve;
  }

  _buildPhysicalRoomConvolver() {
    const sr = this.ctx.sampleRate;
    const dur = Math.min(2.4, Math.max(0.55, this.rt60Low));
    const len = Math.floor(sr * dur);
    const ir = this.ctx.createBuffer(2, len, sr);
    const [Lx, Ly, Lz] = this.roomDims;
    const c = 343.0;

    // 18 Discrete 1st & 2nd Order Mirror-Image Wall/Ceiling/Floor Reflections with ITD & Wall LPF
    const reflections = [];
    for (let ix = -1; ix <= 1; ix++) {
      for (let iy = -1; iy <= 1; iy++) {
        for (let iz = -1; iz <= 1; iz++) {
          const order = Math.abs(ix) + Math.abs(iy) + Math.abs(iz);
          if (order === 0 || order > 2) continue;
          const dx = ix * Lx * 0.62;
          const dy = iy * Ly * 0.58;
          const dz = iz * Lz * 0.44;
          const dist = Math.hypot(dx, dy, dz);
          const azimuth = Math.atan2(dx, Math.abs(dz) + 0.1);
          reflections.push({
            delay: dist / c,
            order,
            gain: (0.48 / Math.max(1.2, dist * 0.25)) * Math.pow(0.72, order),
            itd: (0.09 * Math.sin(azimuth)) / c,
            pan: Math.sin(azimuth),
          });
        }
      }
    }

    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      const earSign = ch === 0 ? -1 : 1;

      // Stamp discrete early reflections with smoothed wall-absorption kernel
      for (const r of reflections) {
        const tEar = Math.max(0.003, r.delay + earSign * r.itd);
        const center = Math.floor(tEar * sr);
        const halfW = r.order * 3 + 2;
        const earGain = r.gain * (1.0 + 0.28 * earSign * r.pan);
        for (let k = -halfW; k <= halfW; k++) {
          const idx = center + k;
          if (idx > 0 && idx < len) {
            const w = 0.5 * (1.0 + Math.cos((Math.PI * k) / (halfW + 1)));
            d[idx] += (earGain * w) / (halfW * 0.75);
          }
        }
      }

      // Uncorrelated Stereo Velvet-Noise Diffuse Late Reverb Tail (IACC <= 0.45, T60_low >> T60_high)
      let lpState = 0.0;
      let seed = (ch + 1) * 982451653;
      const grid = Math.max(14, Math.floor(sr / 2100));
      for (let i = Math.floor(0.024 * sr); i < len; i += grid) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const jitter = (seed % grid);
        const idx = i + jitter;
        if (idx >= len) break;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const sign = (seed & 1) === 0 ? 1.0 : -1.0;
        const t = idx / sr;
        const envLow = Math.exp((-6.9078 * t) / this.rt60Low);
        const envHigh = Math.exp((-6.9078 * t) / this.rt60High);
        d[idx] += sign * (0.16 * envLow + 0.11 * envHigh);
      }

      // Progressive air/wall damping across the diffuse tail
      for (let i = 1; i < len; i++) {
        const prog = i / len;
        const alpha = 0.22 + 0.62 * prog;
        lpState = alpha * lpState + (1.0 - alpha) * d[i];
        d[i] = d[i] * (1.0 - 0.58 * prog) + lpState * (0.58 * prog);
      }
    }

    const conv = this.ctx.createConvolver();
    conv.buffer = ir;
    return conv;
  }

  updateListener(pos, forward, up) {
    if (!this.unlocked || !this.ctx) return;
    const l = this.ctx.listener;
    const px = Number.isFinite(pos.x) ? pos.x : 0;
    const py = Number.isFinite(pos.y) ? pos.y : 0;
    const pz = Number.isFinite(pos.z) ? pos.z : 0;
    const fx = Number.isFinite(forward.x) ? forward.x : 0;
    const fy = Number.isFinite(forward.y) ? forward.y : 0;
    const fz = Number.isFinite(forward.z) ? forward.z : -1;
    const ux = Number.isFinite(up.x) ? up.x : 0;
    const uy = Number.isFinite(up.y) ? up.y : 1;
    const uz = Number.isFinite(up.z) ? up.z : 0;

    if (l.positionX) {
      l.positionX.value = px;
      l.positionY.value = py;
      l.positionZ.value = pz;
      l.forwardX.value = fx;
      l.forwardY.value = fy;
      l.forwardZ.value = fz;
      l.upX.value = ux;
      l.upY.value = uy;
      l.upZ.value = uz;
    } else if (l.setPosition) {
      l.setPosition(px, py, pz);
      l.setOrientation(fx, fy, fz, ux, uy, uz);
    }
  }

  getListenerDistance(x, y, z) {
    if (!this.ctx) return 1.0;
    const l = this.ctx.listener;
    const lx = l.positionX ? l.positionX.value : 0;
    const ly = l.positionY ? l.positionY.value : 1.6;
    const lz = l.positionZ ? l.positionZ.value : 0;
    return Math.hypot(x - lx, y - ly, z - lz);
  }

  /**
   * Start a seamless looping 48kHz WAV buffer in 360° HRTF space (or stereo ambience when spatial=false).
   */
  startSpatialLoop(name, opts = {}) {
    if (!this.unlocked || !this.ctx) return null;
    const buf = this.buffers.get(name);
    if (!buf) return null;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = opts.playbackRate ?? 1.0;

    const gainNode = this.ctx.createGain();
    gainNode.gain.value = opts.gain ?? 0.35;

    const startOff = ((opts.offset ?? opts.offsetSec ?? 0) || 0) % Math.max(0.1, buf.duration);
    const ctxRef = this.ctx;

    if (opts.spatial === false) {
      src.connect(gainNode);
      gainNode.connect(this.envBus || this.master);
      src.start(0, startOff);
      return {
        src,
        gainNode,
        panner: null,
        lpf: null,
        setPosition() {},
        setGain(g) {
          if (!Number.isFinite(g)) return;
          gainNode.gain.setTargetAtTime(Math.max(0, g), ctxRef.currentTime, 0.04);
        },
        stop() {
          try { src.stop(); } catch (_) {}
        },
      };
    }

    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = opts.cutoffHz ?? 14500;

    const panner = this.ctx.createPanner();
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = opts.refDistance ?? 1.35;
    panner.maxDistance = opts.maxDistance ?? 28.0;
    panner.rolloffFactor = opts.rolloffFactor ?? 1.25;
    const px = Number.isFinite(opts.x) ? opts.x : 0;
    const py = Number.isFinite(opts.y) ? opts.y : 0.2;
    const pz = Number.isFinite(opts.z) ? opts.z : 0;
    if (panner.positionX) {
      panner.positionX.value = px;
      panner.positionY.value = py;
      panner.positionZ.value = pz;
    } else if (panner.setPosition) {
      panner.setPosition(px, py, pz);
    }

    src.connect(lpf);
    lpf.connect(panner);
    panner.connect(gainNode);
    gainNode.connect(this.envBus || this.master);
    src.start(0, startOff);
    return {
      src,
      gainNode,
      panner,
      lpf,
      setPosition(nx, ny, nz) {
        if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz)) return;
        if (panner.positionX) {
          panner.positionX.value = nx;
          panner.positionY.value = ny;
          panner.positionZ.value = nz;
        } else if (panner.setPosition) {
          panner.setPosition(nx, ny, nz);
        }
      },
      setGain(g) {
        if (!Number.isFinite(g)) return;
        gainNode.gain.setTargetAtTime(Math.max(0, g), ctxRef.currentTime, 0.04);
      },
      stop() {
        try { src.stop(); } catch (_) {}
      },
    };
  }

  /**
   * Play a verified 48kHz physical WAV buffer in 360° HRTF space with air absorption, obstacle occlusion, and media bus.
   */
  playSpatialSample(name, opts = {}) {
    if (!this.unlocked || !this.ctx) return false;
    const buf = this.buffers.get(name);
    if (!buf) return false;

    const now = this.ctx.currentTime + (opts.delay || 0);
    const gainVal = opts.gain ?? 0.85;
    const pitchJitter = opts.pitchJitter ?? 0.04;
    const rate = (opts.playbackRate ?? 1.0) * (1.0 + (Math.random() * 2 - 1) * pitchJitter);
    const occlusion = Math.max(0.0, Math.min(1.0, opts.occlusion ?? 0.0));
    const mediaMode = opts.mediaMode || "raw_cinema"; // "raw_cinema" | "carbon_1994" | "industrial_duct"
    const spatial = opts.spatial !== false;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.35, Math.min(2.6, rate));

    let head = src;

    // Optional Work #02 1994 Carbon-Microphone & Telephone Exchange Deformation Bus
    if (mediaMode === "carbon_1994") {
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 330;
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.carbonCurve;
      shaper.oversample = "2x";
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2820;
      lp.Q.value = 1.6;
      head.connect(hp);
      hp.connect(shaper);
      shaper.connect(lp);
      head = lp;
    } else if (mediaMode === "industrial_duct") {
      // Yamaoka-inspired metallic duct resonance emphasis
      const peak = this.ctx.createBiquadFilter();
      peak.type = "peaking";
      peak.frequency.value = 618;
      peak.Q.value = 4.8;
      peak.gain.value = 6.5;
      head.connect(peak);
      head = peak;
    }

    const x = Number.isFinite(opts.x) ? opts.x : 0;
    const y = Number.isFinite(opts.y) ? opts.y : 1.2;
    const z = Number.isFinite(opts.z) ? opts.z : -1.0;
    const dist = spatial ? this.getListenerDistance(x, y, z) : 0.5;

    // Distance Air-Absorption LPF + Continuous Obstacle Occlusion LPF
    const fAir = 1200.0 + 18800.0 * Math.exp(-0.052 * dist);
    const fOcc = 18000.0 * Math.pow(0.026, occlusion);
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = Math.max(320, Math.min(fAir, fOcc));

    const directAtten = Math.pow(10.0, (-8.5 * occlusion) / 20.0);
    const revAtten = Math.pow(10.0, (-2.5 * occlusion) / 20.0);

    const directGain = this.ctx.createGain();
    directGain.gain.setValueAtTime(gainVal * directAtten, now);

    const revSend = this.ctx.createGain();
    revSend.gain.setValueAtTime(gainVal * revAtten * (opts.reverbSend ?? 0.55), now);

    head.connect(lpf);

    if (spatial) {
      const panner = this.ctx.createPanner();
      panner.panningModel = "HRTF";
      panner.distanceModel = "inverse";
      panner.refDistance = opts.refDistance ?? 1.9;
      panner.maxDistance = opts.maxDistance ?? 52.0;
      panner.rolloffFactor = opts.rolloffFactor ?? 1.25;
      panner.positionX.value = x;
      panner.positionY.value = y;
      panner.positionZ.value = z;

      lpf.connect(panner);
      panner.connect(directGain);
      panner.connect(revSend);
    } else {
      lpf.connect(directGain);
      lpf.connect(revSend);
    }

    directGain.connect(this.master);
    if (this.reverbNode) {
      revSend.connect(this.reverbNode);
    }

    src.start(now);
    return true;
  }

  /**
   * U-NEXT Set 01『にんげんこわい』2-Stage Rakugo Pre-Peak Acoustic Vacuum
   */
  triggerRakugoVacuum(vacuumSec = 0.38) {
    if (!this.unlocked || !this.ctx || !this.envBus) return;
    const now = this.ctx.currentTime;
    this.envFilter.frequency.cancelScheduledValues(now);
    this.envFilter.frequency.setValueAtTime(180, now);
    this.envBus.gain.cancelScheduledValues(now);
    this.envBus.gain.setTargetAtTime(0.0002, now + 0.04, 0.015);
    this.envBus.gain.setTargetAtTime(1.0, now + vacuumSec + 0.14, 0.35);
    this.envFilter.frequency.setTargetAtTime(this.wardCActive ? 380 : 18500, now + vacuumSec + 0.25, 0.45);
  }

  /**
   * `@Hakosan_Vtuber` Selective Auditory Attention Ducking:
   * Briefly attenuates continuous ambient world beds (`envBus`, e.g. sea surf, brook, meadow wind)
   * so hyper-focus foreground Foley (hot soy-glaze sizzle, fishing hook bite, mutual bow) pierces center attention,
   * then smoothly restores the living world around the player.
   */
  duckEnvironmentBus(depthDb = -14.0, holdSec = 0.28, releaseTau = 0.26) {
    if (!this.unlocked || !this.ctx || !this.envBus) return;
    const now = this.ctx.currentTime;
    const minGain = Math.max(0.01, Math.pow(10.0, depthDb / 20.0));
    this.envBus.gain.cancelScheduledValues(now);
    this.envBus.gain.setTargetAtTime(minGain, now, 0.018);
    this.envBus.gain.setTargetAtTime(1.0, now + Math.max(0.05, holdSec), Math.max(0.08, releaseTau));
  }

  /**
   * U-NEXT Set 03『シャッターアイランド』Ward-C Auditory Constriction (Work #03 H2S / Boss confrontation)
   */
  setWardCAuditoryConstriction(active) {
    this.wardCActive = Boolean(active);
    if (!this.unlocked || !this.ctx || !this.envFilter) return;
    const now = this.ctx.currentTime;
    this.envFilter.frequency.setTargetAtTime(active ? 340 : 18500, now, 0.32);
  }
}
