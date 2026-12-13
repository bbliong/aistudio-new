import { DEG, matTransform } from "../engine/math.js";
import { getModularHeadMetrics } from "../engine/modular_rig.js";
import { evaluateRig } from "../engine/rig.js";
import { getRigArtwork } from "../engine/rig_pose_art.js";

export const ANCHORS = {
  shoulderNear: ["Bahu kiri layar", "sh_near_x", "sh_near_z_offset", [-1.5, 1.5], [0, 2.4]],
  shoulderFar: ["Bahu kanan layar", "sh_far_x", "sh_far_z_offset", [-1.5, 1.5], [0, 2.4]],
  hipNear: ["Pangkal kaki kiri layar", "leg_near_cx", null, [-1.1, 1.1]],
  hipFar: ["Pangkal kaki kanan layar", "leg_far_cx", null, [-1.1, 1.1]],
  neck: ["Pangkal kepala", null, "head_pivot_z_offset", null, [0.15, 2.9]],
  tailRoot: ["Pangkal ekor", "tail_root_x", "tail_root_z_offset", [-1.5, 1.5], [-0.15, 1.8]],
};

export const LINES = [
  ["root", "spine"], ["spine", "chest"], ["chest", "neck"], ["neck", "head"],
  ["chest", "shoulderNear"], ["shoulderNear", "elbowNear"], ["elbowNear", "wristNear"],
  ["wristNear", "handNear"], ["chest", "shoulderFar"], ["shoulderFar", "elbowFar"],
  ["elbowFar", "wristFar"], ["wristFar", "handFar"],
  ["root", "hipNear"], ["hipNear", "kneeNear"], ["kneeNear", "ankleNear"], ["ankleNear", "footNear"],
  ["root", "hipFar"], ["hipFar", "kneeFar"], ["kneeFar", "ankleFar"], ["ankleFar", "footFar"],
  ["root", "tailRoot"], ["tailRoot", "tail"], ["root", "bodyTurn"],
];

export function evaluateManualRig(pose, charConfig) {
  return evaluateRig(0, { choreography: { preset: "manual", rigPose: pose } }, { view: "right" }, charConfig);
}

export function getRigPoints(R, charConfig, pins = []) {
  const points = {};
  function add(id, label, matrix, x, z, controls = []) {
    points[id] = { label, matrix, rest: [x, z], at: matTransform(R[matrix], x, z), controls };
  }

  add("root", "Geser tubuh", "M_hip", 0, R.torso_z0);
  add("bodyTurn", "Putar tubuh", "M_hip", 0.82, R.torso_z0, [["hip_deg", "root"]]);
  add("spine", "Tulang belakang", "M_spine", 0, R.torso_z0 + 0.65, [["hip_deg", "root"]]);
  add("chest", "Dada", "M_chest", 0, R.torso_z0 + 1.35, [["spine_deg", "spine"]]);
  add("neck", "Leher", "M_head", 0, R.headPivotZ);
  const head = getModularHeadMetrics(R, charConfig);
  add("head", "Kepala", "M_head", head.headCxLocal, head.headCzLocal, [["head_deg", "neck"]]);
  add("tailRoot", "Pangkal ekor", "M_t1", R.tail_root_x, R.tail_root_z);
  const tail = charConfig.modularRig?.tail;
  add("tail", "Ekor", "M_t1", R.tail_root_x - (tail?.widthWorld ?? 1) * 0.67,
    R.tail_root_z + (tail?.heightWorld ?? 1) * 0.52, [["t1_deg", "tailRoot"]]);

  for (const [suffix, side, arm, leg, direction, cx] of [
    ["Near", "kiri", "an", "ln", -1, R.leg_near_cx],
    ["Far", "kanan", "af", "lf", 1, R.leg_far_cx],
  ]) {
    const shoulder = `shoulder${suffix}`;
    const elbow = `elbow${suffix}`;
    const wrist = `wrist${suffix}`;
    const hip = `hip${suffix}`;
    const knee = `knee${suffix}`;
    const ankle = `ankle${suffix}`;
    const armX = suffix === "Near" ? R.sh_near_x : R.sh_far_x;
    const armZ = suffix === "Near" ? R.sh_near_z : R.sh_far_z;
    const armPoint = (length) => armX + direction * length;
    const upper = [`${arm}_u`, shoulder];
    const lower = [`${arm}_f`, elbow];
    add(shoulder, `Bahu ${side}`, `M_${arm}_u`, armX, armZ, [["chest_deg", "chest"]]);
    add(elbow, `Siku ${side}`, `M_${arm}_f`, armPoint(R.arm_len * 0.5), armZ, [upper]);
    add(wrist, `Pergelangan tangan ${side}`, `M_${arm}_h`, armPoint(R.arm_len * 0.78), armZ, [lower, upper]);
    add(`hand${suffix}`, `Tangan ${side}`, `M_${arm}_h`, armPoint(R.arm_len * 0.98), armZ,
      [[`${arm}_h`, wrist], lower, upper]);

    const thigh = [`${leg}_t`, hip];
    const shin = [`${leg}_s`, knee];
    add(hip, `Pinggul ${side}`, `M_${leg}_t`, cx, R.leg_z1 - 0.06);
    add(knee, `Lutut ${side}`, `M_${leg}_s`, cx, R.floor_z + 0.54, [thigh]);
    add(ankle, `Pergelangan kaki ${side}`, `M_${leg}_f`, cx, R.floor_z + 0.22, [shin, thigh]);
    add(`foot${suffix}`, `Telapak ${side}`, `M_${leg}_f`, cx + 0.08, R.floor_z,
      [[`${leg}_f`, ankle], shin, thigh]);
  }

  const art = getRigArtwork(R, charConfig);
  if (art) {
    if (art.pins.ear) add("ear", "Telinga dekat", "M_ear", 0, R.headPivotZ, [["ear_deg", "head"]]);
    for (const [id, uv] of Object.entries(art.pins)) {
      const point = points[id];
      if (!point) continue;
      point.at = art.project(...uv);
    }
  }

  for (const pin of pins) {
    const source = points[pin.source];
    add(pin.id, pin.label, source.matrix, pin.x, pin.z, source.controls);
  }
  return points;
}

export function inverseRigPoint(matrix, [x, z]) {
  const determinant = matrix.a * matrix.d - matrix.b * matrix.c;
  const dx = x - matrix.tx;
  const dz = z - matrix.ty;
  return [(matrix.d * dx - matrix.c * dz) / determinant, (matrix.a * dz - matrix.b * dx) / determinant];
}

export function dragRigPose(input, charConfig, pins, id, target) {
  const pose = { ...input };
  const getPoints = () => getRigPoints(evaluateManualRig(pose, charConfig), charConfig, pins);
  const initial = getPoints()[id];
  if (id === "root") {
    pose.hip_x += target[0] - initial.at[0];
    pose.hip_z += target[1] - initial.at[1];
    return pose;
  }

  const controls = initial.controls;
  if (getRigArtwork(evaluateManualRig(pose, charConfig), charConfig)?.pins[id]) {
    // The same mesh deforms between several bones, so use the visible handle to
    // solve the drag instead of treating it as a rigid segment.
    for (let pass = 0; pass < 8; pass++) {
      for (const [channel] of controls) {
        const [x, z] = getPoints()[id].at;
        pose[channel] += 1;
        const [nextX, nextZ] = getPoints()[id].at;
        pose[channel] -= 1;
        const dx = nextX - x;
        const dz = nextZ - z;
        const lengthSquared = dx * dx + dz * dz;
        if (lengthSquared < 1e-8) continue;
        const step = ((target[0] - x) * dx + (target[1] - z) * dz) / lengthSquared;
        pose[channel] += Math.max(-18, Math.min(18, step));
      }
    }
    return pose;
  }

  for (let pass = 0; pass < (controls.length > 1 ? 9 : 1); pass++) {
    for (const [channel, pivotId] of controls) {
      const points = getPoints();
      const [px, pz] = points[pivotId].at;
      const [sx, sz] = points[id].at;
      if (Math.hypot(target[0] - px, target[1] - pz) < 0.02 || Math.hypot(sx - px, sz - pz) < 0.02) continue;
      const from = Math.atan2(sz - pz, sx - px);
      const to = Math.atan2(target[1] - pz, target[0] - px);
      pose[channel] += Math.atan2(Math.sin(from - to), Math.cos(from - to)) / DEG;
    }
  }
  return pose;
}

export function moveRestAnchor(id, rig, target) {
  const [, xKey, zKey, xRange, zRange] = ANCHORS[id];
  const result = {};
  const clamp = (value, [min, max]) => Math.max(min, Math.min(max, value));
  if (xKey) result[xKey] = clamp(target[0], xRange);
  if (zKey) result[zKey] = clamp(target[1] - rig.torso_z0, zRange);
  return result;
}
