// JINKAN (人感センサー) — Dedicated 3D Procedural Horror Motion Module v4.0 (`motion.js`)
// Authored by: 3Dモーション・リギング担当 ⇄ ホラー演出指導役 (Primal Horror Motion Coach)
// v4.0 Upgrades:
// 1. Breathless J-Horror Dead Stillness Idle (`回路` / `P.T.` style): zero RPG sine-breathing, long frozen holds,
//    sudden damped head-snaps toward ceiling relays + 16Hz JawNode residual vocal spasms.
// 2. Asymmetric Limp-and-Drag Patrol Gait with sudden step lurch & heavy 4.4cm drop.
// 3. Two-Stage Proximity Chase: heavy dangling wet-rope arms at mid-range (>2.8m), smoothly raising grasping
//    hooked fingers toward the player's throat ONLY inside <2.8m close range!
// 4. `updateStalkerCaughtPose`: 3-Phase 0.62m Primal Close-Up Horror Pose (zero 3x jogging-in-place! Slow neck
//    roll bringing the cataracted left eye into under-visor cold light + 16.5Hz unhinged jaw tremor).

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
  stalker.twitchCooldown = 2.1;
  stalker.twitchAge = 99.0;
  stalker.twitchSign = 1.0;
  stalker.twitchRoll = 0.22;
  stalker.twitchYaw = -0.18;
}

export function updateStalkerCaughtPose(stalker, elapsedSec, totalDur = 1.42) {
  const nd = stalker.nodes;
  const rs = stalker.rest;
  if (!nd || !nd.PelvisNode) return;

  const u = Math.max(0.0, Math.min(1.0, elapsedSec / Math.max(totalDur, 0.01)));
  const reveal = smoothstep01((elapsedSec - 0.14) / 0.72);
  const tremorPhase = elapsedSec > 0.74 ? smoothstep01((elapsedSec - 0.74) / 0.18) : 0.0;

  // Motionless towering predator stance right in front of prey (ZERO jogging in place!)
  nd.PelvisNode.position.y = rs.PelvisNode.pos.y - 0.038;
  if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x + 0.04;
  if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x - 0.05;
  if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x - 0.04;
  if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x - 0.03;

  if (nd.TorsoNode) {
    nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x - 0.02;
    nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + 0.015;
  }
  if (nd.UpperTorsoNode) {
    nd.UpperTorsoNode.rotation.x = rs.UpperTorsoNode.rot.x - 0.04 - 0.02 * reveal;
    nd.UpperTorsoNode.rotation.y = rs.UpperTorsoNode.rot.y + 0.03 * (1.0 - reveal);
    nd.UpperTorsoNode.rotation.z = rs.UpperTorsoNode.rot.z + 0.015;
  }

  // Hands Pinning Player's Shoulders Outside Face Line (ball-joint centered inside raglan slope so zero sleeve crease!)
  const grip = smoothstep01(elapsedSec / 0.24);
  if (nd.ArmRNode) {
    nd.ArmRNode.rotation.x = rs.ArmRNode.rot.x + 0.34 * grip;
    nd.ArmRNode.rotation.z = (rs.ArmRNode.rot.z || 0) - 0.08 * grip;
  }
  if (nd.ForeArmRNode) {
    nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + 0.46 * grip;
  }
  if (nd.ArmLNode) {
    nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x + 0.28 * grip;
    nd.ArmLNode.rotation.z = (rs.ArmLNode.rot.z || 0) + 0.07 * grip;
  }
  if (nd.ForeArmLNode) {
    nd.ForeArmLNode.rotation.x = rs.ForeArmLNode.rot.x + 0.38 * grip;
  }

  // Slow uncanny head level-gaze bringing the gaunt 48yo eyes & face straight into cold bounce light!
  if (nd.NeckHeadNode) {
    const micro = tremorPhase * 0.008 * Math.sin(elapsedSec * 78.0);
    nd.NeckHeadNode.rotation.x = rs.NeckHeadNode.rot.x - 0.04 + 0.05 * reveal + micro;
    nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y * (1.0 - 0.65 * reveal);
    nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z * (1.0 - 0.52 * reveal) + micro * 0.8;
  }

  if (nd.JawNode && rs.JawNode) {
    const jawFlutter = tremorPhase * (0.018 * Math.max(0.0, Math.sin(elapsedSec * 103.6)));
    nd.JawNode.rotation.x = rs.JawNode.rot.x - jawFlutter;
  }
}

export function updateStalkerMotion(
  stalker,
  dt,
  nowSec,
  movingSpeed,
  isHunting,
  onFootstep,
  distToPlayer = 9.0,
  headLookYaw = 0.0,
  isSearchingHold = false
) {
  const nd = stalker.nodes;
  const rs = stalker.rest;
  if (!nd || !nd.PelvisNode) return;

  if (stalker.cycleU === undefined) {
    initStalkerMotionState(stalker);
  }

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
    stalker.twitchRoll = stalker.twitchSign * (0.20 + r2 * 0.14);
    stalker.twitchYaw = -stalker.twitchSign * (0.14 + r1 * 0.18);
    stalker.twitchCooldown = 2.5 + r2 * 3.8;
  }

  let twitchEnv = 0.0;
  const ta = stalker.twitchAge;
  if (ta < 0.11) {
    twitchEnv = 1.0 - Math.exp(-ta / 0.018) + 0.28 * Math.exp(-ta / 0.04) * Math.sin(68.0 * ta);
  } else if (ta < 0.44) {
    twitchEnv = 1.0; // Dead-frozen listening hold!
  } else if (ta < 0.62) {
    twitchEnv = 1.0 - smoothstep01((ta - 0.44) / 0.18);
  }

  if (nd.JawNode && rs.JawNode) {
    nd.JawNode.rotation.x = rs.JawNode.rot.x - twitchEnv * 0.055 * Math.abs(Math.sin(nowSec * 94.0));
  }

  if (movingSpeed <= 0.15) {
    // --- Breathless Dead-Still J-Horror Idle (Zero continuous sine-wave breathing!) ---
    nd.PelvisNode.position.y = rs.PelvisNode.pos.y;
    if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x;
    if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x;
    if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x;
    if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x;

    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x - 0.03;
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + 0.04;
    }
    if (nd.UpperTorsoNode) {
      nd.UpperTorsoNode.rotation.x = rs.UpperTorsoNode.rot.x - 0.09;
      nd.UpperTorsoNode.rotation.y = rs.UpperTorsoNode.rot.y;
      nd.UpperTorsoNode.rotation.z = rs.UpperTorsoNode.rot.z + 0.03;
    }
    if (nd.ArmLNode) nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x;
    if (nd.ArmRNode) nd.ArmRNode.rotation.x = rs.ArmRNode.rot.x + 0.04;
    if (nd.ForeArmLNode) nd.ForeArmLNode.rotation.x = rs.ForeArmLNode.rot.x + 0.06;
    if (nd.ForeArmRNode) nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + 0.10 + twitchEnv * 0.03;

    if (nd.NeckHeadNode) {
      const searchSweep = isSearchingHold
        ? 0.64 * Math.sin(nowSec * 2.15) + 0.18 * Math.sin(nowSec * 5.3)
        : 0.0;
      const searchCock = isSearchingHold ? 0.16 * Math.cos(nowSec * 1.85) : 0.0;
      const combinedYaw = Math.max(-1.12, Math.min(1.12, headLookYaw + searchSweep + twitchEnv * stalker.twitchYaw * (isSearchingHold ? 0.35 : 1.0)));
      nd.NeckHeadNode.rotation.x = rs.NeckHeadNode.rot.x - 0.03 + twitchEnv * 0.04 + (isSearchingHold ? 0.05 : 0.0);
      nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y + combinedYaw;
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + searchCock + twitchEnv * stalker.twitchRoll + combinedYaw * 0.14;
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

    const crossed = (th) => (prevU < th && nextU >= th) || (nextU < prevU && (prevU < th || nextU >= th));
    if (onFootstep && (crossed(0.37) || crossed(0.89))) {
      onFootstep(false);
    }

    let legL = 0.0;
    if (u < 0.36) {
      legL = -0.105 + 0.220 * Math.pow(smoothstep01(u / 0.36), 0.82);
    } else if (u < 0.54) {
      legL = 0.115 - 0.025 * ((u - 0.36) / 0.18);
    } else {
      legL = 0.090 - 0.195 * smoothstep01((u - 0.54) / 0.46);
    }
    const shinL = u < 0.34 ? -0.25 * Math.pow(Math.sin(Math.PI * (u / 0.34)), 1.3) : -0.02;

    let legR = 0.0;
    if (u < 0.52) {
      legR = 0.065 - 0.190 * Math.pow(smoothstep01(u / 0.52), 1.15);
    } else if (u < 0.90) {
      legR = -0.125 + 0.190 * Math.pow((u - 0.52) / 0.38, 1.45);
    } else {
      legR = 0.065;
    }
    const shinR = u >= 0.52 && u < 0.90 ? -0.05 - 0.05 * Math.sin(Math.PI * ((u - 0.52) / 0.38)) : -0.04;

    const d1 = wrapHalf(u - 0.39);
    const d2 = wrapHalf(u - 0.90);
    const dropY = -0.046 * Math.exp(-(d1 * d1) / 0.0068) - 0.016 * Math.exp(-(d2 * d2) / 0.0121);
    nd.PelvisNode.position.y = rs.PelvisNode.pos.y + dropY;

    if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x + legL;
    if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x + shinL;
    if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x + legR;
    if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x + shinR;

    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x - 0.035;
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + 0.045 + 0.044 * Math.sin(Math.PI * 2.0 * u - 0.7);
    }
    if (nd.UpperTorsoNode) {
      nd.UpperTorsoNode.rotation.x = rs.UpperTorsoNode.rot.x - 0.11 - dropY * 0.65;
      nd.UpperTorsoNode.rotation.y = rs.UpperTorsoNode.rot.y - 0.05 * Math.sin(Math.PI * 2.0 * u);
      nd.UpperTorsoNode.rotation.z = rs.UpperTorsoNode.rot.z + 0.04;
    }

    const armWave = Math.sin(Math.PI * 2.0 * u - 0.45);
    if (nd.ArmLNode) nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x - armWave * 0.14;
    if (nd.ForeArmLNode) nd.ForeArmLNode.rotation.x = rs.ForeArmLNode.rot.x + 0.08 - armWave * 0.06;
    if (nd.ArmRNode) nd.ArmRNode.rotation.x = rs.ArmRNode.rot.x + 0.06 + armWave * 0.17;
    if (nd.ForeArmRNode) nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + 0.12 + Math.max(0, armWave) * 0.10;

    if (nd.NeckHeadNode) {
      const combinedYaw = Math.max(-1.08, Math.min(1.08, headLookYaw + twitchEnv * stalker.twitchYaw * (Math.abs(headLookYaw) > 0.18 ? 0.35 : 1.0)));
      nd.NeckHeadNode.rotation.x = rs.NeckHeadNode.rot.x - 0.02;
      nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y + combinedYaw;
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + twitchEnv * stalker.twitchRoll + combinedYaw * 0.16;
    }
  } else {
    // --- CHASE / ALARM LURED: Collapsing Forward Rush + Two-Stage Close-Proximity Reach (<2.8m only!) ---
    const prevU = stalker.cycleU;
    const nextU = (prevU + dt / 0.66) % 1.0;
    stalker.prevCycleU = prevU;
    stalker.cycleU = nextU;
    const u = nextU;
    const ph = Math.PI * 2.0 * u;

    const crossed = (th) => (prevU < th && nextU >= th) || (nextU < prevU && (prevU < th || nextU >= th));
    if (onFootstep && (crossed(0.25) || crossed(0.76))) {
      onFootstep(true);
    }

    nd.PelvisNode.position.y = rs.PelvisNode.pos.y - 0.052 - 0.032 * Math.abs(Math.sin(ph));

    if (nd.LegLNode) nd.LegLNode.rotation.x = rs.LegLNode.rot.x + 0.155 * Math.sin(ph);
    if (nd.ShinLNode) nd.ShinLNode.rotation.x = rs.ShinLNode.rot.x - 0.32 * Math.max(0, Math.cos(ph));
    if (nd.LegRNode) nd.LegRNode.rotation.x = rs.LegRNode.rot.x - 0.142 * Math.sin(ph + 0.25);
    if (nd.ShinRNode) nd.ShinRNode.rotation.x = rs.ShinRNode.rot.x - 0.24 * Math.max(0, -Math.cos(ph + 0.25));

    if (nd.TorsoNode) {
      nd.TorsoNode.rotation.x = rs.TorsoNode.rot.x - 0.045;
      nd.TorsoNode.rotation.z = rs.TorsoNode.rot.z + 0.055 * Math.sin(ph);
    }
    if (nd.UpperTorsoNode) {
      nd.UpperTorsoNode.rotation.x = rs.UpperTorsoNode.rot.x - 0.30 - 0.04 * Math.abs(Math.sin(ph));
      nd.UpperTorsoNode.rotation.y = rs.UpperTorsoNode.rot.y + 0.10 + 0.06 * Math.sin(ph);
      nd.UpperTorsoNode.rotation.z = rs.UpperTorsoNode.rot.z + 0.05 * Math.sin(ph);
    }

    // Above 2.8m: both overly long arms dangle loosely like wet ropes (`Kairo` uncanny collapse);
    // Inside 2.8m -> 1.1m: right arm & hooked fingers rise smoothly toward the throat!
    const reachBlend = smoothstep01((2.8 - distToPlayer) / 1.7);
    const ropeSwingR = 0.22 * Math.sin(ph - 0.55);
    if (nd.ArmRNode) {
      nd.ArmRNode.rotation.x =
        rs.ArmRNode.rot.x + (1.0 - reachBlend) * (-0.08 + ropeSwingR) + reachBlend * (0.90 + 0.10 * Math.sin(ph));
      nd.ArmRNode.rotation.z = (rs.ArmRNode.rot.z || 0) - 0.08 * reachBlend + 0.03 * Math.cos(ph);
    }
    if (nd.ForeArmRNode) {
      nd.ForeArmRNode.rotation.x = rs.ForeArmRNode.rot.x + 0.16 + 0.24 * reachBlend + 0.09 * Math.sin(ph - 0.9);
    }
    if (nd.ArmLNode) {
      nd.ArmLNode.rotation.x = rs.ArmLNode.rot.x - 0.14 - 0.20 * Math.sin(ph);
    }
    if (nd.ForeArmLNode) {
      nd.ForeArmLNode.rotation.x = rs.ForeArmLNode.rot.x + 0.18 + 0.08 * Math.cos(ph);
    }

    // Gimbal-locked dead stare straight forward while body lurches wildly underneath!
    if (nd.NeckHeadNode) {
      nd.NeckHeadNode.rotation.x = rs.NeckHeadNode.rot.x + 0.26;
      nd.NeckHeadNode.rotation.y = rs.NeckHeadNode.rot.y - 0.08;
      nd.NeckHeadNode.rotation.z = rs.NeckHeadNode.rot.z + 0.06 + 0.035 * Math.sin(nowSec * 12.5);
    }
    if (nd.JawNode && rs.JawNode) {
      nd.JawNode.rotation.x = rs.JawNode.rot.x - 0.05 - 0.03 * Math.abs(Math.sin(nowSec * 18.0));
    }
  }
}
