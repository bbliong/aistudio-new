import { sampleRigPose } from "./rig_pose.js";
import { applyLivingBodyPerformance } from "./acting.js";
import { applyDiningInteraction, applyDiningPosture } from "./dining.js";
import { DEG, clamp01, makeBoneLocalMat, matMul, mix, plateauC2 } from "./math.js";
import { applyToycarInteraction, evaluateToycarAngles, plantToycarFeet } from "./toycar.js";
import { applyTurnaroundToAngles } from "./turnaround.js";

export function getScheduleValueAtTime(t, fps, schedule, defaultValue) {
  const f = Math.floor(t * fps + 1e-6) + 1;
  let active = defaultValue;
  if (!Array.isArray(schedule)) return active;
  for (const [kf, val] of schedule) {
    if (f >= kf) active = val;
    else break;
  }
  return active;
}

export function getExpressionAtTime(t, fps, schedule) {
  return getScheduleValueAtTime(t, fps, schedule, "torso_smile");
}

export function showMotionArcsAtTime(t, fps, schedule) {
  return Boolean(getScheduleValueAtTime(t, fps, schedule, false));
}

function buildRestGeometry(charConfig, view) {
  const p = charConfig.proportions;
  const sp = charConfig.sprites;
  const isCardFacing = view === "front" || view === "back";

  const floor_z = p.floor_z ?? 1.85;
  const ppu_torso = p.ppu_torso ?? 200.0;
  const tw = p.envelope_w ?? (sp.torso_smile?.width ?? 370) / ppu_torso;
  const th = p.envelope_h ?? (sp.torso_smile?.height ?? 628) / ppu_torso;
  const torso_z0 = floor_z + (p.torso_offset_z ?? 0.60);
  const torso_z1 = torso_z0 + th;
  const torso_x0 = -0.5 * tw;
  const torso_x1 = +0.5 * tw;

  const ppu_leg = p.ppu_leg ?? 215.0;
  const leg_w = p.leg_w_world ?? (sp.leg_near?.width ?? 125) / ppu_leg;
  const leg_h = p.leg_h_world ?? (sp.leg_near?.height ?? 260) / ppu_leg;
  const leg_z0 = floor_z + (p.leg_offset_z ?? -0.035);
  const leg_z1 = leg_z0 + leg_h;
  const leg_near_cx = isCardFacing ? (p.leg_near_cx_card ?? -0.28) : (p.leg_near_cx ?? -0.26);
  const leg_far_cx = isCardFacing ? (p.leg_far_cx_card ?? 0.24) : (p.leg_far_cx ?? 0.30);
  const leg_near_x0 = leg_near_cx - 0.38 * leg_w;
  const leg_near_x1 = leg_near_x0 + leg_w;
  const leg_far_x0 = leg_far_cx - 0.38 * leg_w;
  const leg_far_x1 = leg_far_x0 + leg_w;

  const ppu_arm = p.ppu_arm ?? 240.0;
  const arm_len = p.arm_len_world ?? (sp.arm_near_open?.width ?? 307) / ppu_arm;
  const arm_h = p.arm_h_world ?? ((sp.arm_near_open?.height ?? 99) / ppu_arm) * (p.arm_height_scale ?? 0.82);
  const sh_near_x = isCardFacing ? (p.sh_near_x_card ?? -0.46) : (p.sh_near_x ?? -0.52);
  const sh_near_z = torso_z0 + (p.sh_near_z_offset ?? 1.02);
  const sh_far_x = isCardFacing ? (p.sh_far_x_card ?? 0.52) : (p.sh_far_x ?? 0.52);
  const sh_far_z = torso_z0 + (p.sh_far_z_offset ?? 1.00);

  const ppu_tail = p.ppu_tail ?? 215.0;
  const tail_len = p.tail_len_world ?? (sp.tail?.width ?? 243) / ppu_tail;
  const tail_h = p.tail_h_world ?? (sp.tail?.height ?? 116) / ppu_tail;
  const tail_root_x =
    view === "back"
      ? (p.tail_root_x_back ?? 0.04)
      : isCardFacing
        ? (p.tail_root_x_card ?? -0.36)
        : (p.tail_root_x ?? -0.52);
  const tail_root_z =
    torso_z0 + (view === "back" ? (p.tail_root_z_offset_back ?? 0.18) : (p.tail_root_z_offset ?? 0.30));

  return {
    floor_z, torso_x0, torso_x1, torso_z0, torso_z1, tw, th,
    headPivotZ: torso_z0 + (p.head_pivot_z_offset ?? 2.05),
    leg_w, leg_h, leg_z0, leg_z1, leg_near_cx, leg_far_cx,
    leg_near_x0, leg_near_x1, leg_far_x0, leg_far_x1,
    arm_len, arm_h, sh_near_x, sh_near_z, sh_far_x, sh_far_z,
    tail_len, tail_h, tail_root_x, tail_root_z,
  };
}

function buildFkMatrices(geom, angles) {
  const {
    floor_z, torso_z0, leg_near_cx, leg_far_cx, leg_z1,
    sh_near_x, sh_near_z, sh_far_x, sh_far_z, arm_len,
    tail_root_x, tail_root_z, tail_len,
  } = geom;
  const {
    hip_z, hip_x = 0, hip_deg = 0, footPlantWeight = 1, sx, sz, spine_deg, chest_deg, head_deg, ear_deg,
    an_u, an_f, an_h, af_u, af_f, af_h,
    ln_t, ln_s = 0, ln_f = 0, ln_lift = 0,
    lf_t, lf_s = 0, lf_f = 0, lf_lift = 0,
    t1_deg, t2_deg, t3_deg,
  } = angles;

  // Exact planted-foot horizontal weight shift: legs lean opposite hip_x around ankle_z while soles stay flat on floor_z
  const hipLegZ = leg_z1 - 0.06;
  const ankle_z = floor_z + 0.22;
  const plantW = Math.abs(hip_deg) > 1.0 ? 0 : clamp01(footPlantWeight);
  let plantDeg = 0;
  let arcDropZ = 0;
  if (Math.abs(hip_x) > 1e-6 && plantW > 1e-4) {
    const legSpan = Math.max(0.25, hipLegZ - ankle_z);
    const ratio = Math.max(-0.42, Math.min(0.42, hip_x / legSpan));
    const plantRad = Math.asin(ratio) * plantW;
    plantDeg = plantRad / DEG;
    arcDropZ = legSpan * (1 - Math.cos(plantRad));
  }

  const M_hip = makeBoneLocalMat(0.0, torso_z0, hip_deg * DEG, hip_x, hip_z - arcDropZ, sx, sz);
  const a_hip = hip_deg * DEG;

  const M_spine = matMul(M_hip, makeBoneLocalMat(0.0, torso_z0 + 0.65, spine_deg * DEG));
  const a_spine = a_hip + spine_deg * DEG;

  const M_chest = matMul(M_spine, makeBoneLocalMat(0.0, torso_z0 + 1.35, chest_deg * DEG));
  const a_chest = a_spine + chest_deg * DEG;

  const M_head = matMul(M_chest, makeBoneLocalMat(0.0, geom.headPivotZ, head_deg * DEG));
  const a_head = a_chest + head_deg * DEG;

  const M_ear = matMul(M_head, makeBoneLocalMat(0.0, torso_z0 + 2.75, ear_deg * DEG));
  const a_ear = a_head + ear_deg * DEG;

  const ffdSkew = angles.ffdSkew || 0;
  const ffdBend = angles.ffdBend || 0;
  const ffdBulge = angles.ffdBulge || 0;
  const thSafe = Math.max(0.1, geom.th || 3.0);
  const ffdOffsetAtZ = (xBase, zBase) => {
    const h = clamp01((zBase - torso_z0) / thSafe);
    const bulgeDx = xBase * ffdBulge * Math.sin(Math.PI * h);
    const shearDx = (ffdSkew * h + ffdBend * 4 * h * (1 - h)) * geom.tw;
    return bulgeDx + shearDx;
  };
  const shNearDx = ffdOffsetAtZ(sh_near_x, sh_near_z);
  const shFarDx = ffdOffsetAtZ(sh_far_x, sh_far_z);

  const M_an_u = matMul(M_chest, makeBoneLocalMat(sh_near_x, sh_near_z, an_u * DEG, shNearDx, 0));
  const a_an_u = a_chest + an_u * DEG;
  const M_an_f = matMul(M_an_u, makeBoneLocalMat(sh_near_x - 0.50 * arm_len, sh_near_z, an_f * DEG));
  const a_an_f = a_an_u + an_f * DEG;
  const M_an_h = matMul(M_an_f, makeBoneLocalMat(sh_near_x - 0.78 * arm_len, sh_near_z, an_h * DEG));
  const a_an_h = a_an_f + an_h * DEG;

  const M_af_u = matMul(M_chest, makeBoneLocalMat(sh_far_x, sh_far_z, af_u * DEG, shFarDx, 0));
  const a_af_u = a_chest + af_u * DEG;
  const M_af_f = matMul(M_af_u, makeBoneLocalMat(sh_far_x + 0.50 * arm_len, sh_far_z, af_f * DEG));
  const a_af_f = a_af_u + af_f * DEG;
  const M_af_h = matMul(M_af_f, makeBoneLocalMat(sh_far_x + 0.78 * arm_len, sh_far_z, af_h * DEG));
  const a_af_h = a_af_f + af_h * DEG;

  const knee_z = floor_z + 0.54;
  const ln_t_eff = ln_t + plantDeg;
  const ln_f_eff = ln_f - plantDeg;
  const lf_t_eff = lf_t + plantDeg;
  const lf_f_eff = lf_f - plantDeg;
  const M_ln_t = matMul(M_hip, makeBoneLocalMat(leg_near_cx, hipLegZ, ln_t_eff * DEG, 0.0, ln_lift));
  const a_ln_t = a_hip + ln_t_eff * DEG;
  const M_ln_s = matMul(M_ln_t, makeBoneLocalMat(leg_near_cx, knee_z, ln_s * DEG));
  const a_ln_s = a_ln_t + ln_s * DEG;
  const M_ln_f = matMul(M_ln_s, makeBoneLocalMat(leg_near_cx, ankle_z, ln_f_eff * DEG));
  const a_ln_f = a_ln_s + ln_f_eff * DEG;

  const M_lf_t = matMul(M_hip, makeBoneLocalMat(leg_far_cx, hipLegZ, lf_t_eff * DEG, 0.0, lf_lift));
  const a_lf_t = a_hip + lf_t_eff * DEG;
  const M_lf_s = matMul(M_lf_t, makeBoneLocalMat(leg_far_cx, knee_z, lf_s * DEG));
  const a_lf_s = a_lf_t + lf_s * DEG;
  const M_lf_f = matMul(M_lf_s, makeBoneLocalMat(leg_far_cx, ankle_z, lf_f_eff * DEG));
  const a_lf_f = a_lf_s + lf_f_eff * DEG;

  const M_t1 = matMul(M_hip, makeBoneLocalMat(tail_root_x, tail_root_z, t1_deg * DEG));
  const a_t1 = a_hip + t1_deg * DEG;
  const M_t2 = matMul(M_t1, makeBoneLocalMat(tail_root_x - 0.36 * tail_len, tail_root_z, t2_deg * DEG));
  const a_t2 = a_t1 + t2_deg * DEG;
  const M_t3 = matMul(M_t2, makeBoneLocalMat(tail_root_x - 0.70 * tail_len, tail_root_z + 0.04, t3_deg * DEG));
  const a_t3 = a_t2 + t3_deg * DEG;

  return {
    M_hip, a_hip, M_spine, a_spine, M_chest, a_chest, M_head, a_head, M_ear, a_ear,
    M_an_u, a_an_u, M_an_f, a_an_f, M_an_h, a_an_h,
    M_af_u, a_af_u, M_af_f, a_af_f, M_af_h, a_af_h,
    M_ln_t, a_ln_t, M_ln_s, a_ln_s, M_ln_f, a_ln_f,
    M_lf_t, a_lf_t, M_lf_s, a_lf_s, M_lf_f, a_lf_f,
    M_t1, a_t1, M_t2, a_t2, M_t3, a_t3,
  };
}

function evaluateWaveJumpAngles(t) {
  const wave_arm_env = plateauC2(0.85, 1.55, 4.15, 4.82, t);
  const wave_fore_env = plateauC2(0.91, 1.61, 4.21, 4.88, t);
  const wave_hand_env = plateauC2(0.96, 1.66, 4.26, 4.93, t);

  const d_arm =
    (plateauC2(0.85, 1.55, 4.15, 4.82, t + 0.02) -
      plateauC2(0.85, 1.55, 4.15, 4.82, t - 0.02)) /
    0.04;
  const d_arm_lag =
    (plateauC2(0.91, 1.61, 4.21, 4.88, t + 0.02) -
      plateauC2(0.91, 1.61, 4.21, 4.88, t - 0.02)) /
    0.04;
  const d_arm_norm = Math.max(-1, Math.min(1, d_arm / 2.6));
  const d_arm_lag_norm = Math.max(-1, Math.min(1, d_arm_lag / 2.6));

  const arm_settle =
    t >= 4.78 && t <= 5.25
      ? 3.5 * Math.exp(-9.0 * (t - 4.78)) * Math.sin(18.0 * (t - 4.78))
      : 0.0;

  const wave_osc_env = plateauC2(1.45, 1.85, 3.85, 4.20, t);
  const w_osc = 7.4;
  const tw_w = t - 1.55;

  const tail_wag_env = plateauC2(3.15, 3.45, 4.15, 4.50, t);
  const ant_env = plateauC2(5.52, 5.92, 6.32, 6.66, t);
  const ant_fore_env = plateauC2(5.58, 5.98, 6.36, 6.70, t);

  const jump_active = t >= 6.45 && t <= 7.66;
  const u_jump = jump_active ? clamp01((t - 6.45) / (7.66 - 6.45)) : 0.0;
  const jump_hz = jump_active ? 0.85 * Math.pow(Math.sin(Math.PI * u_jump), 0.72) : 0.0;
  const jump_pose = plateauC2(6.42, 6.70, 7.36, 7.68, t);
  const jump_arm_env = plateauC2(6.36, 6.72, 7.35, 7.95, t);
  const d_jarm =
    (plateauC2(6.36, 6.72, 7.35, 7.95, t + 0.02) -
      plateauC2(6.36, 6.72, 7.35, 7.95, t - 0.02)) /
    0.04;
  const d_jarm_norm = Math.max(-1, Math.min(1, d_jarm / 2.6));

  const jump_stretch =
    (t >= 6.45 && t <= 6.70 ? Math.pow(Math.sin(Math.PI * clamp01((t - 6.45) / 0.25)), 2) : 0) +
    (t >= 7.42 && t <= 7.66 ? Math.pow(Math.sin(Math.PI * clamp01((t - 7.42) / 0.24)), 2) : 0);

  const u_land = t >= 7.65 && t <= 8.01 ? clamp01((t - 7.65) / 0.36) : 0.0;
  const land_sq = t >= 7.65 && t <= 8.01 ? Math.pow(Math.sin(Math.PI * u_land), 1.4) : 0.0;

  const hip_z = -0.07 * ant_env + jump_hz - 0.095 * land_sq;
  const sz = (1.0 - 0.045 * ant_env) * (1.0 + 0.065 * jump_stretch) * (1.0 - 0.07 * land_sq);
  const sx = 1.0 / sz;

  const counter_wave = -0.45 * wave_osc_env * Math.sin(w_osc * tw_w);
  const spine_deg = 1.2 * wave_arm_env + counter_wave + 2.0 * ant_env - 1.0 * jump_pose;
  const chest_deg = 0.8 * wave_arm_env + 0.8 * counter_wave + 1.6 * ant_env - 0.8 * jump_pose;

  const head_phrase =
    -2.2 * plateauC2(1.50, 1.85, 2.35, 2.55, t) +
    1.5 * plateauC2(2.45, 2.70, 3.15, 3.35, t) -
    1.8 * plateauC2(3.30, 3.55, 4.10, 4.40, t);
  const head_deg = head_phrase - 1.8 * ant_env + 2.0 * jump_pose;
  const ear_deg = 2.5 * jump_pose - 3.5 * land_sq;

  let an_u = -88.0 + arm_settle;
  let an_f = 4.0 + 0.5 * arm_settle;
  let an_h = 2.0;

  an_u = mix(an_u, 24.0 + wave_osc_env * 3.2 * Math.sin(w_osc * tw_w), wave_arm_env);
  an_f =
    mix(an_f, 28.0 + wave_osc_env * 19.0 * Math.sin(w_osc * tw_w - 0.55), wave_fore_env) -
    16.0 * d_arm_norm;
  an_h =
    mix(an_h, wave_osc_env * 16.0 * Math.sin(w_osc * tw_w - 1.35), wave_hand_env) -
    14.0 * d_arm_lag_norm;

  an_u = mix(an_u, -34.0, ant_env);
  an_f = mix(an_f, -48.0, ant_fore_env);
  an_h = mix(an_h, -8.0, ant_fore_env);

  an_u = mix(an_u, 34.0, jump_arm_env);
  an_f = mix(an_f, 4.0, jump_arm_env) - 12.0 * d_jarm_norm;
  an_h = mix(an_h, 4.0, jump_arm_env) - 10.0 * d_jarm_norm;

  let af_u = 88.0 - 0.5 * arm_settle;
  let af_f = -4.0;
  let af_h = -2.0;
  af_u = mix(af_u, 50.0, ant_env);
  af_f = mix(af_f, -16.0, ant_fore_env);
  af_u = mix(af_u, -34.0, jump_arm_env);
  af_f = mix(af_f, -4.0, jump_arm_env) + 12.0 * d_jarm_norm;
  af_h = mix(af_h, -4.0, jump_arm_env) + 10.0 * d_jarm_norm;

  const ln_t = mix(0.0, 30.0, jump_pose);
  const lf_t = mix(0.0, -30.0, jump_pose);

  const wag_val = tail_wag_env * Math.sin(18.0 * (t - 3.15));
  const t1_deg = -2.0 + 9.0 * wag_val + 8.0 * jump_pose;
  const t2_deg = -2.0 + 13.0 * tail_wag_env * Math.sin(18.0 * (t - 3.15) - 0.6) + 6.0 * jump_pose;
  const t3_deg = 0.0 + 17.0 * tail_wag_env * Math.sin(18.0 * (t - 3.15) - 1.2) + 4.0 * jump_pose;

  return {
    hip_z, sx, sz, shadowHeight: jump_hz,
    spine_deg, chest_deg, head_deg, ear_deg,
    an_u, an_f, an_h, af_u, af_f, af_h,
    ln_t, ln_s: 0, ln_f: 0, ln_lift: 0,
    lf_t, lf_s: 0, lf_f: 0, lf_lift: 0,
    t1_deg, t2_deg, t3_deg,
  };
}

function evaluateRunZoomAngles(t, pathState, choreoCfg = {}) {
  const isCardFacing = pathState.view === "front" || pathState.view === "back";
  const strideWorld = choreoCfg.strideWorld ?? 1.28;
  const runStart = choreoCfg.runStart ?? 0.82;
  const runInEnd = choreoCfg.runInEnd ?? 1.15;
  const runOutStart = choreoCfg.runOutStart ?? 9.05;
  const runEnd = choreoCfg.runEnd ?? 9.52;
  const [cA, cB, cC, cD] = choreoCfg.crouchAnt ?? [0.55, 0.72, 0.85, 1.05];
  const [wA, wB, wC, wD] = choreoCfg.closeWave ?? [10.15, 10.55, 11.45, 11.85];

  const runAmt = plateauC2(runStart, runInEnd, runOutStart, runEnd, t);
  const crouchAnt = plateauC2(cA, cB, cC, cD, t);
  const runPhase = (2 * Math.PI * pathState.dist) / strideWorld;

  let brakeLean = 0;
  let brakeSquash = 0;
  if (t >= 9.15 && t <= 9.95) {
    const tb = t - 9.15;
    brakeLean = 8.0 * Math.exp(-6.5 * tb) * Math.sin(13.5 * tb);
    brakeSquash = 0.055 * Math.exp(-7.0 * tb) * Math.sin(14.0 * tb);
  }
  const breath = t >= 9.5 ? 0.012 * Math.sin(2.4 * (t - 9.5)) : 0.0;

  const headPhrase =
    -3.0 * plateauC2(9.65, 9.95, 10.45, 10.75, t) +
    2.6 * plateauC2(10.55, 10.85, 11.45, 11.80, t);
  const closeWaveEnv = plateauC2(wA, wB, wC, wD, t);

  const sNear = Math.sin(runPhase);
  const sFar = Math.sin(runPhase + Math.PI);
  const recNear = Math.max(0, Math.sin(runPhase - 0.85));
  const recFar = Math.max(0, Math.sin(runPhase + Math.PI - 0.85));

  const strideLateral = isCardFacing ? 0.25 : 1.0;
  const ln_t = runAmt * (-36.0 * sNear) * strideLateral;
  const ln_s = runAmt * (52.0 * recNear) * strideLateral;
  const ln_f = runAmt * (10.0 * Math.sin(runPhase + 0.6)) * strideLateral;

  const lf_t = runAmt * (-36.0 * sFar) * strideLateral;
  const lf_s = runAmt * (52.0 * recFar) * strideLateral;
  const lf_f = runAmt * (10.0 * Math.sin(runPhase + Math.PI + 0.6)) * strideLateral;

  const ln_lift = isCardFacing ? runAmt * 0.22 * Math.max(0, sNear) : 0.0;
  const lf_lift = isCardFacing ? runAmt * 0.22 * Math.max(0, sFar) : 0.0;

  const strideLift = Math.abs(Math.sin(runPhase));
  const runBob = runAmt * (0.075 * strideLift - 0.03);
  const hip_z = -0.07 * crouchAnt + runBob - 0.04 * Math.max(0, brakeSquash);
  const sz =
    (1.0 - 0.05 * crouchAnt) *
    (1.0 + runAmt * (0.045 * strideLift - 0.025)) *
    (1.0 - brakeSquash) +
    breath;
  const sx = 1.0 / sz;

  const leanWeight = isCardFacing ? 0.15 : 1.0;
  const spine_deg = (6.5 * runAmt + 2.5 * crouchAnt + 0.6 * brakeLean) * leanWeight;
  const chest_deg = (3.5 * runAmt + 1.5 * crouchAnt + 0.4 * brakeLean) * leanWeight;
  const head_deg =
    (-5.5 * runAmt - 2.0 * crouchAnt - 0.4 * brakeLean) * leanWeight +
    runAmt * (2.2 * Math.sin(2 * runPhase - 0.5)) +
    headPhrase;
  const ear_deg = -6.0 * runAmt * Math.abs(Math.sin(runPhase - 0.5)) + 3.0 * brakeSquash;

  let an_u = mix(-88.0, isCardFacing ? -68.0 + 18.0 * sNear : -82.0 + 32.0 * sNear, runAmt);
  let an_f = mix(4.0, isCardFacing ? -14.0 : -32.0, runAmt);
  let an_h = mix(2.0, -6.0, runAmt);

  if (closeWaveEnv > 0.001) {
    const wOsc = Math.sin(7.2 * (t - 10.3));
    an_u = mix(an_u, 10.0 + 4.0 * wOsc, closeWaveEnv);
    an_f = mix(an_f, 22.0 + 14.0 * wOsc, closeWaveEnv);
    an_h = mix(an_h, 10.0 * Math.sin(7.2 * (t - 10.3) - 0.7), closeWaveEnv);
  }

  const af_u = mix(88.0, isCardFacing ? 68.0 - 18.0 * sNear : 82.0 - 32.0 * sNear, runAmt);
  const af_f = mix(-4.0, isCardFacing ? 14.0 : -32.0, runAmt);
  const af_h = mix(-2.0, -6.0, runAmt);

  const t1_deg = -2.0 + 12.0 * runAmt + (8.0 * runAmt + 4.0 * closeWaveEnv) * Math.sin(2 * runPhase + t * 5.0);
  const t2_deg = -2.0 + (12.0 * runAmt + 5.0 * closeWaveEnv) * Math.sin(2 * runPhase + t * 5.0 - 0.6);
  const t3_deg = 0.0 + (15.0 * runAmt + 6.0 * closeWaveEnv) * Math.sin(2 * runPhase + t * 5.0 - 1.2);

  return {
    hip_z, sx, sz, shadowHeight: runBob,
    spine_deg, chest_deg, head_deg, ear_deg,
    an_u, an_f, an_h, af_u, af_f, af_h,
    ln_t, ln_s, ln_f, ln_lift,
    lf_t, lf_s, lf_f, lf_lift,
    t1_deg, t2_deg, t3_deg,
  };
}

function evaluateCustomAngles(t, pathState, choreoCfg = {}) {
  const isCardFacing = pathState.view === "front" || pathState.view === "back";
  const strideWorld = choreoCfg.strideWorld ?? 1.28;
  const runPhase = (2 * Math.PI * pathState.dist) / strideWorld;

  let runAmt = 0;
  for (const [a, b, c, d] of choreoCfg.runs ?? []) {
    runAmt = Math.max(runAmt, plateauC2(a, b, c, d, t));
  }
  let waveEnv = 0;
  for (const [a, b, c, d] of choreoCfg.waves ?? []) {
    waveEnv = Math.max(waveEnv, plateauC2(a, b, c, d, t));
  }
  let jumpEnv = 0;
  for (const [a, b, c, d] of choreoCfg.jumps ?? []) {
    jumpEnv = Math.max(jumpEnv, plateauC2(a, b, c, d, t));
  }
  let kneelEnv = 0;
  for (const [a, b, c, d] of choreoCfg.kneels ?? []) {
    kneelEnv = Math.max(kneelEnv, plateauC2(a, b, c, d, t));
  }
  let reachEnv = 0;
  for (const [a, b, c, d] of choreoCfg.reaches ?? []) {
    reachEnv = Math.max(reachEnv, plateauC2(a, b, c, d, t));
  }
  let holdEnv = 0;
  for (const [a, b, c, d] of choreoCfg.holds ?? []) {
    holdEnv = Math.max(holdEnv, plateauC2(a, b, c, d, t));
  }
  let carryEnv = 0;
  for (const [a, b, c, d] of choreoCfg.carries ?? []) {
    carryEnv = Math.max(carryEnv, plateauC2(a, b, c, d, t));
  }
  let playEnv = 0;
  for (const [a, b, c, d] of choreoCfg.plays ?? []) {
    playEnv = Math.max(playEnv, plateauC2(a, b, c, d, t));
  }
  let gripEnv = 0;
  for (const [a, b, c, d] of choreoCfg.grips ?? []) {
    gripEnv = Math.max(gripEnv, plateauC2(a, b, c, d, t));
  }
  let liftEnv = 0;
  for (const [a, b, c, d] of choreoCfg.lifts ?? []) {
    liftEnv = Math.max(liftEnv, plateauC2(a, b, c, d, t));
  }
  let landEnv = 0;
  for (const [a, b, c, d] of choreoCfg.landings ?? []) {
    landEnv = Math.max(landEnv, plateauC2(a, b, c, d, t));
  }
  let sitEnv = 0;
  for (const [a, b, c, d] of choreoCfg.sits ?? []) {
    sitEnv = Math.max(sitEnv, plateauC2(a, b, c, d, t));
  }
  let writeEnv = 0;
  for (const [a, b, c, d] of choreoCfg.writes ?? []) {
    writeEnv = Math.max(writeEnv, plateauC2(a, b, c, d, t));
  }
  let deskHoldEnv = 0;
  for (const [a, b, c, d] of choreoCfg.deskHoldTurn ?? []) {
    deskHoldEnv = Math.max(deskHoldEnv, plateauC2(a, b, c, d, t));
  }
  let cradleEnv = 0;
  for (const [a, b, c, d] of choreoCfg.cradles ?? []) {
    cradleEnv = Math.max(cradleEnv, plateauC2(a, b, c, d, t));
  }
  let loungeEnv = 0;
  let loungeLeanSum = 0;
  let loungeHipSum = 0;
  let loungeWeightSum = 0;
  for (const [a, b, c, d, leanDeg = -22, hipTiltDeg = 0] of choreoCfg.lounges ?? []) {
    const w = plateauC2(a, b, c, d, t);
    if (w > 0) {
      loungeEnv = Math.max(loungeEnv, w);
      loungeLeanSum += leanDeg * w;
      loungeHipSum += hipTiltDeg * w;
      loungeWeightSum += w;
    }
  }
  const loungeLeanDeg = loungeWeightSum > 1e-4 ? loungeLeanSum / loungeWeightSum : -22;
  const loungeHipDeg = loungeWeightSum > 1e-4 ? loungeHipSum / loungeWeightSum : 0;
  const deepLoungeAmt = clamp01((Math.abs(loungeHipDeg) - 20) / 25);
  const flatLieAmt = clamp01((Math.abs(loungeHipDeg) - 55) / 25);
  let headTilt = 0;
  for (const item of choreoCfg.headPhrases ?? []) {
    headTilt += (item.deg ?? -2.0) * plateauC2(item.inStart, item.inEnd, item.outStart, item.outEnd, t);
  }

  const sNear = Math.sin(runPhase);
  const sFar = Math.sin(runPhase + Math.PI);
  const strideLateral = isCardFacing ? 0.25 : 1.0;

  const jump_hz = 0.78 * jumpEnv;
  const strideLift = Math.abs(Math.sin(runPhase));
  const runBob = runAmt * (0.075 * strideLift - 0.03);
  const loungeSink = (0.08 + 0.30 * deepLoungeAmt + 0.08 * flatLieAmt) * loungeEnv;
  const hip_z = jump_hz + runBob - 0.38 * kneelEnv - 0.38 * sitEnv - loungeSink - 0.05 * landEnv;
  const sz =
    (1.0 + runAmt * (0.045 * strideLift - 0.025)) *
    (1.0 + 0.05 * jumpEnv) *
    (1.0 - 0.075 * kneelEnv) *
    (1.0 - 0.04 * sitEnv) *
    (1.0 - (0.032 * deepLoungeAmt + 0.025 * flatLieAmt) * loungeEnv) *
    (1.0 - 0.06 * landEnv);
  const sx = 1.0 / sz;

  const pressOsc = Math.sin(9.0 * t);
  const writeOsc = Math.sin(13.5 * t);
  const leanWeight = isCardFacing ? 0.15 : 1.0;

  let an_u = mix(mix(-88.0, -82.0 + 32.0 * sNear, runAmt), 22.0 + 4.0 * Math.sin(7.2 * t), waveEnv);
  let an_f = mix(mix(4.0, -32.0, runAmt), 26.0 + 16.0 * Math.sin(7.2 * t - 0.5), waveEnv);
  let an_h = mix(2.0, 12.0 * Math.sin(7.2 * t - 1.1), waveEnv);

  // Carry the toy / umbrella handle neatly against the chest with the near arm
  an_u = mix(an_u, -68.0 + 2.0 * Math.sin(5.2 * t), carryEnv);
  an_f = mix(an_f, -98.0, carryEnv);
  an_h = mix(an_h, -6.0, carryEnv);

  // Play with the toy in front of the chest (close-up beat)
  an_u = mix(an_u, -12.0 + 3.0 * Math.sin(5.2 * t), playEnv);
  an_f = mix(an_f, -76.0 - 5.0 * Math.sin(5.2 * t - 0.6), playEnv);
  an_h = mix(an_h, -2.0, playEnv);

  // Hold the toy up proudly (finale)
  an_u = mix(an_u, 38.0 + 2.5 * Math.sin(3.2 * t), holdEnv);
  an_f = mix(an_f, 24.0, holdEnv);
  an_h = mix(an_h, -4.0, holdEnv);

  // Desk writing support hand (softly steady near hip/desk edge without pinching)
  an_u = mix(an_u, -68.0, writeEnv);
  an_f = mix(an_f, -36.0, writeEnv);
  an_h = mix(an_h, 8.0, writeEnv);

  // Turned toward visitor while near hand stays extended back onto the desk notepad
  an_u = mix(an_u, -18.0, deskHoldEnv);
  an_f = mix(an_f, -14.0, deskHoldEnv);
  an_h = mix(an_h, 14.0, deskHoldEnv);

  // Cozy two-arm chest cradle (e.g., Bluey seated holding small cardboard roll)
  an_u = mix(an_u, -80.0 + 1.2 * Math.sin(3.2 * t), cradleEnv);
  an_f = mix(an_f, -56.0, cradleEnv);
  an_h = mix(an_h, 10.0, cradleEnv);

  let af_u = mix(88.0, 82.0 - 14.0 * sNear, runAmt);
  let af_f = mix(-4.0, -16.0, runAmt);
  let af_h = -2.0;

  // Reach down/forward with the far (camera-facing) arm to push or grab
  af_u = mix(af_u, 44.0 + 4.0 * pressOsc, reachEnv);
  af_f = mix(af_f, 18.0 - 6.0 * pressOsc, reachEnv);
  af_h = mix(af_h, 6.0 + 3.0 * pressOsc, reachEnv);

  // Active desk writing pose with far arm reaching onto notepad
  af_u = mix(af_u, 28.0 + 2.8 * writeOsc, writeEnv);
  af_f = mix(af_f, 16.0 - 4.5 * writeOsc, writeEnv);
  af_h = mix(af_h, -12.0 + 3.5 * writeOsc, writeEnv);

  // Far hand resting warmly on hip while turned toward visitor
  af_u = mix(af_u, 48.0, deskHoldEnv);
  af_f = mix(af_f, 82.0, deskHoldEnv);
  af_h = mix(af_h, -16.0, deskHoldEnv);

  // Far arm curled inward to cradle small prop in front of belly
  af_u = mix(af_u, 64.0 - 1.2 * Math.sin(3.2 * t), cradleEnv);
  af_f = mix(af_f, 74.0, cradleEnv);
  af_h = mix(af_h, -10.0, cradleEnv);

  // Two-handed grip: both paws meet at the toy's ends in front of the belly.
  const gripSway = Math.sin(6.0 * t);
  an_u = mix(an_u, -52.0 + 1.5 * gripSway, gripEnv);
  an_f = mix(an_f, -132.0, gripEnv);
  an_h = mix(an_h, 20.0, gripEnv);
  af_u = mix(af_u, 52.0 + 1.5 * gripSway, gripEnv);
  af_f = mix(af_f, 116.0, gripEnv);
  af_h = mix(af_h, 20.0, gripEnv);

  // Lift the held toy a little (both elbows rise together, still two-handed)
  an_u += 8.0 * liftEnv;
  af_u -= 8.0 * liftEnv;

  // Cozy reclined sofa lounge (arms draped relaxed near lap/belly or along body when flat)
  if (loungeEnv > 0) {
    an_u = mix(an_u, mix(mix(-66.0, -54.0, deepLoungeAmt), -72.0, flatLieAmt), loungeEnv);
    an_f = mix(an_f, mix(mix(-42.0, -44.0, deepLoungeAmt), -24.0, flatLieAmt), loungeEnv);
    an_h = mix(an_h, 10.0, loungeEnv);
    af_u = mix(af_u, mix(mix(64.0, 52.0, deepLoungeAmt), 68.0, flatLieAmt), loungeEnv);
    af_f = mix(af_f, mix(mix(48.0, 46.0, deepLoungeAmt), 24.0, flatLieAmt), loungeEnv);
    af_h = mix(af_h, -10.0, loungeEnv);
  }

  let ln_t = mix(runAmt * (-36.0 * sNear) * strideLateral, 28.0, jumpEnv);
  let ln_s = runAmt * (52.0 * Math.max(0, Math.sin(runPhase - 0.85))) * strideLateral;
  let ln_f = runAmt * (10.0 * Math.sin(runPhase + 0.6)) * strideLateral;
  let ln_lift = isCardFacing ? runAmt * 0.22 * Math.max(0, sNear) : 0.0;
  let lf_t = mix(runAmt * (-36.0 * sFar) * strideLateral, -28.0, jumpEnv);
  let lf_s = runAmt * (52.0 * Math.max(0, Math.sin(runPhase + Math.PI - 0.85))) * strideLateral;
  let lf_f = runAmt * (10.0 * Math.sin(runPhase + Math.PI + 0.6)) * strideLateral;
  let lf_lift = isCardFacing ? runAmt * 0.22 * Math.max(0, sFar) : 0.0;

  // Kneel (crouch on the rug / tabletop): thighs forward, shins folded back, hips low
  ln_t = mix(ln_t, -44.0, kneelEnv);
  ln_s = mix(ln_s, 64.0, kneelEnv);
  ln_f = mix(ln_f, -20.0, kneelEnv);
  lf_t = mix(lf_t, -50.0, kneelEnv);
  lf_s = mix(lf_s, 68.0, kneelEnv);
  lf_f = mix(lf_f, -16.0, kneelEnv);

  // Sit flat on floor: hips seated low, little paws tucked neatly forward resting cleanly on ground plane
  ln_t = mix(ln_t, -10.0, sitEnv);
  ln_s = mix(ln_s, 12.0, sitEnv);
  ln_f = mix(ln_f, -2.0, sitEnv);
  ln_lift = mix(ln_lift, 0.34, sitEnv);
  lf_t = mix(lf_t, -14.0, sitEnv);
  lf_s = mix(lf_s, 16.0, sitEnv);
  lf_f = mix(lf_f, -2.0, sitEnv);
  lf_lift = mix(lf_lift, 0.32, sitEnv);

  // Sofa lounge kick-out: normal cushion tuck -> deep beanbag nestle (legs flat along seat) -> flat chaise lie-down
  if (loungeEnv > 0) {
    const targetLnT = mix(mix(-28.0, -34.0, deepLoungeAmt), -5.0, flatLieAmt);
    const targetLnS = mix(mix(20.0, 14.0, deepLoungeAmt), 8.0, flatLieAmt);
    const targetLnF = mix(mix(0.0, -10.0, deepLoungeAmt), -4.0, flatLieAmt);
    const targetLfT = mix(mix(-22.0, -26.0, deepLoungeAmt), -2.0, flatLieAmt);
    const targetLfS = mix(mix(16.0, 18.0, deepLoungeAmt), 12.0, flatLieAmt);
    const targetLfF = mix(mix(0.0, -8.0, deepLoungeAmt), -4.0, flatLieAmt);
    const targetLift = mix(mix(ln_lift, 0.06, deepLoungeAmt), 0.02, flatLieAmt);
    ln_t = mix(ln_t, targetLnT, loungeEnv);
    ln_s = mix(ln_s, targetLnS, loungeEnv);
    ln_f = mix(ln_f, targetLnF, loungeEnv);
    lf_t = mix(lf_t, targetLfT, loungeEnv);
    lf_s = mix(lf_s, targetLfS, loungeEnv);
    lf_f = mix(lf_f, targetLfF, loungeEnv);
    ln_lift = mix(ln_lift, targetLift, loungeEnv);
    lf_lift = mix(lf_lift, targetLift, loungeEnv);
  }

  const baseSpineDeg =
    6.0 * runAmt * leanWeight +
    9.0 * kneelEnv +
    3.5 * sitEnv +
    4.0 * writeEnv +
    2.0 * reachEnv +
    2.0 * gripEnv;
  const baseChestDeg =
    3.5 * runAmt * leanWeight +
    4.0 * kneelEnv +
    1.8 * sitEnv +
    2.2 * writeEnv +
    1.0 * reachEnv +
    1.0 * gripEnv;
  const baseHeadDeg =
    -4.5 * runAmt * leanWeight +
    headTilt +
    9.0 * kneelEnv +
    3.0 * reachEnv +
    4.0 * gripEnv -
    4.0 * holdEnv -
    4.0 * liftEnv;

  const targetSpineDeg = mix(mix(loungeLeanDeg, 7.5, deepLoungeAmt), 4.5, flatLieAmt);
  const targetChestDeg = mix(mix(loungeLeanDeg * 0.35, 11.5, deepLoungeAmt), 7.5, flatLieAmt);
  const targetHeadOffset = mix(mix(Math.abs(loungeLeanDeg) * 0.42, 18.0, deepLoungeAmt), 15.0, flatLieAmt);
  const tailLoungeCounter = -loungeHipDeg * loungeEnv * 0.96 * deepLoungeAmt;
  const tailLoungeWag = 3.2 * loungeEnv * Math.sin(3.4 * t);

  return {
    hip_z, hip_deg: loungeHipDeg * loungeEnv, sx, sz, shadowHeight: jump_hz + runBob,
    spine_deg: mix(baseSpineDeg, targetSpineDeg, loungeEnv),
    chest_deg: mix(baseChestDeg, targetChestDeg, loungeEnv),
    head_deg: baseHeadDeg + targetHeadOffset * loungeEnv,
    ear_deg: 2.5 * jumpEnv - 5.0 * runAmt * strideLift - 5.0 * landEnv,
    an_u, an_f, an_h,
    af_u, af_f, af_h,
    ln_t, ln_s, ln_f, ln_lift,
    lf_t, lf_s, lf_f, lf_lift,
    t1_deg: -2.0 + 10.0 * (runAmt + waveEnv + kneelEnv) * Math.sin(10.0 * t) + 6.0 * sitEnv * Math.sin(4.2 * t) + tailLoungeCounter + tailLoungeWag,
    t2_deg: -2.0 + 13.0 * (runAmt + waveEnv + kneelEnv) * Math.sin(10.0 * t - 0.6) + 8.0 * sitEnv * Math.sin(4.2 * t - 0.5) + 12.0 * deepLoungeAmt * loungeEnv + 4.0 * loungeEnv * Math.sin(3.4 * t - 0.6),
    t3_deg: 0.0 + 16.0 * (runAmt + waveEnv + kneelEnv) * Math.sin(10.0 * t - 1.2) + 10.0 * sitEnv * Math.sin(4.2 * t - 1.0) + 10.0 * deepLoungeAmt * loungeEnv + 4.8 * loungeEnv * Math.sin(3.4 * t - 1.1),
    activity: { runAmt, waveEnv, jumpEnv, kneelEnv, sitEnv, loungeEnv, writeEnv, deskHoldEnv, reachEnv },
  };
}

export function evaluateRig(t, sceneConfig, pathState, charConfig, actingContext = null) {
  const geom = buildRestGeometry(charConfig, pathState.view);
  const preset = sceneConfig.choreography?.preset ?? "wave_jump";

  if (preset === "manual") {
    const { rigKeyframes, rigPose } = sceneConfig.choreography;
    const pose = sampleRigPose(rigKeyframes, t, rigPose);
    const angles = { ...pose, sx: 1, sz: 1, footPlantWeight: 0 };
    return {
      ...geom,
      ...buildFkMatrices(geom, angles),
      ...angles,
      shadowHeight: 0,
      manualPose: true,
    };
  }

  let angles;
  if (preset === "wave_jump") {
    angles = evaluateWaveJumpAngles(t);
  } else if (preset === "run_zoom") {
    angles = evaluateRunZoomAngles(t, pathState, sceneConfig.choreography);
  } else if (preset === "toycar_natural") {
    angles = evaluateToycarAngles(t, pathState, sceneConfig.choreography);
  } else {
    angles = evaluateCustomAngles(t, pathState, sceneConfig.choreography);
  }

  if (angles.hip_x === undefined) angles.hip_x = 0;
  if (angles.hip_deg === undefined) angles.hip_deg = 0;
  applyTurnaroundToAngles(angles, pathState, { lockLimbs: preset === "toycar_natural" });
  if (sceneConfig?.acting?.enabled) {
    applyLivingBodyPerformance(angles, t, pathState, sceneConfig, actingContext || {});
  }

  angles.head_deg *= charConfig.proportions.head_motion_scale ?? 1;

  let propStates;
  if (preset === "toycar_natural") {
    plantToycarFeet(t, pathState, sceneConfig.choreography,
      { ...geom, ...buildFkMatrices(geom, angles) }, angles);
    propStates = applyToycarInteraction(t, sceneConfig, pathState,
      { ...geom, ...buildFkMatrices(geom, angles) }, angles);
  }
  const diningTriggers = sceneConfig?.acting?.triggers || sceneConfig?.acting?.beats || [];
  if (sceneConfig.choreography?.eats?.length) {
    applyDiningPosture(t, sceneConfig.choreography, angles, { triggers: diningTriggers });
  }
  const dining = sceneConfig.choreography?.eats?.length
    ? applyDiningInteraction(t, sceneConfig.choreography,
      { ...geom, ...angles, ...buildFkMatrices(geom, angles) }, charConfig, angles, { triggers: diningTriggers })
    : null;
  const fk = buildFkMatrices(geom, angles);
  return {
    ...geom,
    ...fk,
    propStates,
    dining,
    hip_z: angles.hip_z,
    hip_x: angles.hip_x || 0,
    hip_deg: angles.hip_deg || 0,
    sx: angles.sx,
    sz: angles.sz,
    shadowHeight: angles.shadowHeight,
    turnTwist: angles.turnTwist || 0,
    turnHeadLeadX: angles.turnHeadLeadX || 0,
    turnHipLagX: angles.turnHipLagX || 0,
    ffdSkew: angles.ffdSkew || 0,
    ffdBend: angles.ffdBend || 0,
    ffdBulge: angles.ffdBulge || 0,
    ln_lift: angles.ln_lift || 0,
    lf_lift: angles.lf_lift || 0,
    jumpEffect: angles.jumpEffect || null,
    activity: angles.activity || null,
  };
}
