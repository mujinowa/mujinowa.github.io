// JINKAN (人感センサー) — Dedicated 3D Procedural Horror Motion Module (`motion.js`)
// Authored by: 3Dモーション・リギング担当 ⇄ 3Dモーション指導役 (Motion Quality Coach)
// Features:
// 1. Zero-clipping UpperTorsoNode / TorsoNode split kinematics (Three.js -Z forward: negative rot.x leans forward).
// 2. Asymmetric Patrol Limp-and-Drag Gait: Heavy left-foot stomp + 4.4cm weight drop & pause, delayed stiff right-leg drag.
// 3. Poisson-timed Uncanny Neck Micro-Twitch: Sudden damped head snap + 0.26s frozen listening hold + smooth return.
// 4. Predator Chase Posture: Deep UpperTorso hunch, upward locked-on dead stare, and extended reaching right arm.

function smoothstep01(x) {
  const t = Math.max(0.0, Math.min(1.0, x));
  return t * t * (3.0 - 2.0 * t);
}

function wrapHalf(d) {
  return d - Math.round(d);
}

export function initStalkerMotionState(stalker) {
  stalker.cycleU = 0.0;
  stalker.prevCycleU = 0.0;
  stalker.twitchCooldown = 1.8;
  stalker.twitchAge = 99.0;
  stalker.twitchSign = 1.0;
  stalker.twitchRoll = 0.24;
  stalker.twitchYaw = -0.16;
}

export function updateStalkerMotion(stalker, dt, nowSec, movingSpeed, isHunting, onFootstep) {
  const nd = stalker.nodes;
  const rs = stalker.rest;
  if (!nd || !nd.PelvisNode) return;

  if (stalker.cycleU === undefined) {
    initStalkerMotionState(stalker);
  }

  // Deterministic pseudo-random helper so `?audit=` screenshots stay 100% reproducible
  const pseudoRand = () => {
    const v = Math.sin(nowSec * 12.9898 + stalker.cycleU * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

  // --- Uncanny Poisson Neck-Snap Listening Micro-Twitch ---
  stalker.twitchCooldown -= dt;
  stalker.twitchAge += dt;
  if (!isHunting && stalker.twitchCooldown <= 0) {
    const r1 = pseudoRand();
    const r2 = pseudoRand();
    stalker.twitchAge = 0.0;
    stalker.twitchSign = r1 > 0.45 ? 1.0 : -1.0;
    stalker.twitchRoll = stalker.twitchSign * (0.19 + r2 * 0.14);
    stalker.twitchYaw = -stalker.twitchSign * (0.12 + r1 * 0.15);
    stalker.twitchCooldown = 2.3 + r2 * 3.6;
  }

  let twitchEnv = 0.0;
  const ta = stalker.twitchAge;
  if (ta < 0.14) {
    twitchEnv = (1.0 - Math.exp(-ta / 0.025)) + 0.26 * Math.exp(-ta / 0.045) * Math.sin(62.0 * ta);
  } else if (ta < 0.40) {
    twitchEnv = 1.0; // Frozen listening hold!
  } else if (ta < 0.58) {
    twitchEnv = 1.0 - smoothstep01((ta - 0.40) / 0.18);
  }

  if (movingSpeed <= 0.15) {
    // --- Eerie Breathing & Listening Idle ---
    nd.PelvisNode.position.y = rs.PelvisNode.pos.y + Math.sin(nowSec * 1.9) * 0.010;
    if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x;
    if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x;
    if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x;
    if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x;

    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x - 0.03;
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + 0.04 + Math.sin(nowSec * 1.3) * 0.022;
    }
    if (nd.UpperTorsoNode) {
      nd.UpperTorsoNode.rotation.x = rs.UpperTorsoNode.rot.x - 0.08 + Math.sin(nowSec * 1.9) * 0.018;
      nd.UpperTorsoNode.rotation.y = rs.UpperTorsoNode.rot.y + Math.sin(nowSec * 0.85) * 0.08;
      nd.UpperTorsoNode.rotation.z = rs.UpperTorsoNode.rot.z + 0.03;
    }
    if (nd.ArmLNode) nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x + Math.sin(nowSec * 1.5) * 0.03;
    if (nd.ArmRNode) nd.ArmRNode.rotation.x = rs.ArmRNode.rot.x + 0.05 + Math.sin(nowSec * 1.5 + 0.8) * 0.035;
    if (nd.ForeArmLNode) nd.ForeArmLNode.rotation.x = rs.ForeArmLNode.rot.x + 0.08;
    if (nd.ForeArmRNode) nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + 0.12;

    if (nd.NeckHeadNode) {
      nd.NeckHeadNode.rotation.x = rs.NeckHeadNode.rot.x - 0.04;
      nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y + Math.sin(nowSec * 0.95) * 0.28 + twitchEnv * stalker.twitchYaw;
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + twitchEnv * stalker.twitchRoll;
    }
    return;
  }

  if (!isHunting) {
    // --- PATROL / INVESTIGATE: Asymmetric Limp-and-Drag Gait (Period 1.62s) ---
    const prevU = stalker.cycleU;
    const nextU = (prevU + dt / 1.62) % 1.0;
    stalker.prevCycleU = prevU;
    stalker.cycleU = nextU;
    const u = nextU;

    // Trigger asymmetric footsteps at heavy left plant (0.37) and dragging right plant (0.89)
    const crossed = (th) => (prevU < th && nextU >= th) || (nextU < prevU && (prevU < th || nextU >= th));
    if (onFootstep && (crossed(0.37) || crossed(0.89))) {
      onFootstep(false);
    }

    let legL = 0.0;
    if (u < 0.36) {
      legL = -0.105 + 0.220 * Math.pow(smoothstep01(u / 0.36), 0.82);
    } else if (u < 0.54) {
      legL = 0.115 - 0.025 * ((u - 0.36) / 0.18); // Heavy weight-bearing pause!
    } else {
      legL = 0.090 - 0.195 * smoothstep01((u - 0.54) / 0.46);
    }
    const shinL = u < 0.34 ? -0.25 * Math.pow(Math.sin(Math.PI * (u / 0.34)), 1.3) : -0.02;

    let legR = 0.0;
    if (u < 0.52) {
      legR = 0.065 - 0.190 * Math.pow(smoothstep01(u / 0.52), 1.15);
    } else if (u < 0.90) {
      legR = -0.125 + 0.190 * Math.pow((u - 0.52) / 0.38, 1.45); // Slow dragging forward slide!
    } else {
      legR = 0.065;
    }
    const shinR = u >= 0.52 && u < 0.90 ? -0.05 - 0.05 * Math.sin(Math.PI * ((u - 0.52) / 0.38)) : -0.04;

    const d1 = wrapHalf(u - 0.39);
    const d2 = wrapHalf(u - 0.90);
    const dropY = -0.044 * Math.exp(-(d1 * d1) / 0.0072) - 0.016 * Math.exp(-(d2 * d2) / 0.0121);
    nd.PelvisNode.position.y = rs.PelvisNode.pos.y + dropY;

    if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x + legL;
    if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x + shinL;
    if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x + legR;
    if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x + shinR;

    // Coat-safe subtle forward lean on TorsoNode; deeper hunch + right-shoulder droop on UpperTorsoNode
    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x - 0.035;
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + 0.045 + 0.042 * Math.sin(Math.PI * 2.0 * u - 0.7);
    }
    if (nd.UpperTorsoNode) {
      nd.UpperTorsoNode.rotation.x = rs.UpperTorsoNode.rot.x - 0.11 - dropY * 0.6;
      nd.UpperTorsoNode.rotation.y = rs.UpperTorsoNode.rot.y - 0.05 * Math.sin(Math.PI * 2.0 * u);
      nd.UpperTorsoNode.rotation.z = rs.UpperTorsoNode.rot.z + 0.04;
    }

    // Long dangling arms with delayed pendulum follow-through
    const armWave = Math.sin(Math.PI * 2.0 * u - 0.45);
    if (nd.ArmLNode) nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x - armWave * 0.14;
    if (nd.ForeArmLNode) nd.ForeArmLNode.rotation.x = rs.ForeArmLNode.rot.x + 0.09 - armWave * 0.06;
    if (nd.ArmRNode) nd.ArmRNode.rotation.x = rs.ArmRNode.rot.x + 0.08 + armWave * 0.18;
    if (nd.ForeArmRNode) nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + 0.14 + Math.max(0, armWave) * 0.10;

    if (nd.NeckHeadNode) {
      nd.NeckHeadNode.rotation.x = rs.NeckHeadNode.rot.x - 0.03;
      nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y + twitchEnv * stalker.twitchYaw;
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + twitchEnv * stalker.twitchRoll;
    }
  } else {
    // --- CHASE / ALARM LURED: Hunched Predator Rush + Extended Reaching Right Arm (Period 0.68s) ---
    const prevU = stalker.cycleU;
    const nextU = (prevU + dt / 0.68) % 1.0;
    stalker.prevCycleU = prevU;
    stalker.cycleU = nextU;
    const u = nextU;
    const ph = Math.PI * 2.0 * u;

    const crossed = (th) => (prevU < th && nextU >= th) || (nextU < prevU && (prevU < th || nextU >= th));
    if (onFootstep && (crossed(0.25) || crossed(0.76))) {
      onFootstep(true);
    }

    nd.PelvisNode.position.y = rs.PelvisNode.pos.y - 0.052 - 0.030 * Math.abs(Math.sin(ph));

    // Zero-clipping clamped leg angles inside split coat skirt
    if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x + 0.150 * Math.sin(ph);
    if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x - 0.32 * Math.max(0, Math.cos(ph));
    if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x - 0.138 * Math.sin(ph + 0.25);
    if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x - 0.24 * Math.max(0, -Math.cos(ph + 0.25));

    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x - 0.045; // Keeps coat skirt vertical over legs!
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + 0.05 * Math.sin(ph);
    }
    if (nd.UpperTorsoNode) {
      nd.UpperTorsoNode.rotation.x = rs.UpperTorsoNode.rot.x - 0.28 - 0.04 * Math.abs(Math.sin(ph));
      nd.UpperTorsoNode.rotation.y = rs.UpperTorsoNode.rot.y + 0.14 + 0.05 * Math.sin(ph);
      nd.UpperTorsoNode.rotation.z = rs.UpperTorsoNode.rot.z + 0.05 * Math.sin(ph);
    }

    // Extended grasping right arm reaching out toward prey; counter-balanced left arm
    if (nd.ArmRNode) {
      nd.ArmRNode.rotation.x = rs.ArmRNode.rot.x + 0.86 + 0.13 * Math.sin(ph - 0.55) + 0.04 * Math.sin(ph * 2.0);
      nd.ArmRNode.rotation.z = (rs.ArmRNode.rot.z || 0) - 0.08 + 0.04 * Math.cos(ph);
    }
    if (nd.ForeArmRNode) {
      nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + 0.34 + 0.11 * Math.sin(ph - 0.90);
    }
    if (nd.ArmLNode) {
      nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x - 0.20 - 0.15 * Math.sin(ph);
    }
    if (nd.ForeArmLNode) {
      nd.ForeArmLNode.rotation.x = rs.ForeArmLNode.rot.x + 0.24 + 0.08 * Math.cos(ph);
    }

    // Compensate UpperTorso hunch so hollowed gaze under visor locks straight forward onto prey!
    if (nd.NeckHeadNode) {
      nd.NeckHeadNode.rotation.x = rs.NeckHeadNode.rot.x + 0.22;
      nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y - 0.10;
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + 0.08 + 0.04 * Math.sin(nowSec * 11.5);
    }
  }
}
