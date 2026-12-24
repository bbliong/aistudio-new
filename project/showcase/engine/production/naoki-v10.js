import { BufferAttribute, Euler, Quaternion, MathUtils, Vector3 } from "three";

/**
 * Locks face/lip/eyelid vertices (above the neck/collar crease) onto mixamorig:Head
 * so tilting or nodding the head never lags the lower lip behind the upper lip/teeth
 * (r005 heat-weights bled ~28% Neck onto the center of Lip rim, causing a V-notch dip).
 */
export function stabilizeV10FaceWeights(scene, joints) {
  const headBone = joints.get("Head")?.[0];
  const neckBone = joints.get("Neck")?.[0];
  if (!headBone || !neckBone) return;
  scene.updateMatrixWorld(true);
  const v = new Vector3();
  scene.traverse(obj => {
    if (!obj.isSkinnedMesh || !obj.skeleton || !obj.geometry?.attributes?.skinIndex) return;
    const bones = obj.skeleton.bones;
    const headIdx = bones.indexOf(headBone);
    const neckIdx = bones.indexOf(neckBone);
    if (headIdx < 0 || neckIdx < 0) return;

    const pos = obj.geometry.attributes.position;
    const srcIdx = obj.geometry.attributes.skinIndex;
    const srcW = obj.geometry.attributes.skinWeight;
    let changed = false;
    const idxArr = new srcIdx.array.constructor(srcIdx.array);
    const wArr = new Float32Array(srcW.array);

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      if (v.y <= 0.96) continue;
      const off = i * 4;
      let wHead = 0, wNeck = 0, total = 0;
      let headSlot = -1;
      for (let k = 0; k < 4; k++) {
        const bi = idxArr[off + k];
        const w = wArr[off + k];
        total += w;
        if (bi === headIdx) { wHead += w; headSlot = k; }
        else if (bi === neckIdx) wNeck += w;
      }
      if (total <= 1e-5 || (wHead + wNeck) / total < 0.72) continue;
      if (wHead / total > 0.999) continue;

      const t = MathUtils.smootherstep(v.y, 0.96, 1.04);
      if (t <= 1e-5) continue;
      changed = true;
      if (t >= 0.999) {
        idxArr[off] = headIdx; idxArr[off + 1] = 0; idxArr[off + 2] = 0; idxArr[off + 3] = 0;
        wArr[off] = 1; wArr[off + 1] = 0; wArr[off + 2] = 0; wArr[off + 3] = 0;
      } else {
        if (headSlot < 0) {
          let minK = 0;
          for (let k = 1; k < 4; k++) if (wArr[off + k] < wArr[off + minK]) minK = k;
          headSlot = minK;
          idxArr[off + headSlot] = headIdx;
          wArr[off + headSlot] = 0;
        }
        let moved = 0;
        for (let k = 0; k < 4; k++) {
          if (k === headSlot) continue;
          const delta = wArr[off + k] * t;
          wArr[off + k] -= delta;
          moved += delta;
        }
        wArr[off + headSlot] += moved;
        const norm = wArr[off] + wArr[off + 1] + wArr[off + 2] + wArr[off + 3];
        if (norm > 1e-6) for (let k = 0; k < 4; k++) wArr[off + k] /= norm;
      }
    }
    if (changed) {
      obj.geometry = obj.geometry.clone();
      obj.geometry.setAttribute("skinIndex", new BufferAttribute(idxArr, 4));
      obj.geometry.setAttribute("skinWeight", new BufferAttribute(wArr, 4));
    }
  });
}

function eulerZyxToGltfQuat(a, b, c) {
  const q = new Quaternion().setFromEuler(new Euler(a, b, c, "ZYX"));
  return new Quaternion(q.x, q.z, -q.y, q.w).normalize();
}

// Blender XYZ Euler drivers. Convert from Z-up into the glTF bone frame.
export function gazeRotation({ rest, center, left, right, up }, x, y) {
  const [a, b, c] = center.map((v, i) => MathUtils.lerp(v, (x < 0 ? left : right)[i], Math.abs(x)) + y * (up[i] - v));
  const targetQ = eulerZyxToGltfQuat(a, b, c);
  const restQ = new Quaternion(...rest);
  // r005 exported Gaze Mount.L/R with `center` yaw (±11.2°) already baked into `rest`,
  // which double-applied `center` and diverged both eyes outward. Remove one `center`
  // pass when `rest` already carries that yaw so gaze (0,0) centers cleanly like r004.
  if (Math.abs(rest[1]) > 0.05) {
    const centerQ = eulerZyxToGltfQuat(center[0], center[1], center[2]);
    return restQ.multiply(centerQ.invert()).multiply(targetQ).normalize();
  }
  return restQ.multiply(targetQ).normalize();
}

export function v10Controls(input) {
  const out = { ...input };
  for (const side of ["L", "R"]) {
    const set = (name, w) => { const k = "face." + name + "." + side; out[k] = Math.max(out[k] ?? 0, w); };
    const blink = out["face.blink." + side] ?? 0;
    set("Surprise", out["face.EyeWide"] ?? 0);
    set("Smile", out["face.LidHappy"] ?? 0);
    set("LowerClose", out["face.LowerLidRaise"] ?? 0);
    set("UpperClose", 0.55 * (out["face.LidSad"] ?? 0));
    set("BrowSad", out["mouth.frown"] ?? 0);
    for (const role of ["Surprise", "Smile", "LowerClose", "UpperClose", "Squint"]) {
      const k = "face." + role + "." + side;
      if (out[k]) out[k] *= 1 - blink;
    }
  }
  if (out["mouth.A"] != null) out["mouth.open"] = Math.max(out["mouth.open"] ?? 0, out["mouth.A"]);
  if (out["mouth.SZ"] != null) out["mouth.teeth"] = 4 * out["mouth.SZ"] * (1 - out["mouth.SZ"]);
  for (const k of ["mouth.A", "mouth.frown", "face.EyeWide", "face.LidHappy", "face.LidSad", "face.LowerLidRaise"]) delete out[k];
  return out;
}

// Facial overlay for the dance preview. Leave the source motion and head rotation intact.
export function danceExpression(t, duration) {
  const arc = (a, b, c, d) => MathUtils.smootherstep(t, a, b) * (1 - MathUtils.smootherstep(t, c, d));
  const blinkAt = u => 1 - MathUtils.smootherstep(Math.abs(t - u) * duration, 0.014, 0.102);
  const blink = Math.max(blinkAt(0.31), blinkAt(0.79));
  const perk = arc(0.08, 0.18, 0.34, 0.44);
  const laugh = arc(0.51, 0.55, 0.76, 0.81);
  const smileBase = (0.58 + 0.30 * perk) * (1 - laugh);
  const cheek = 0.12 + 0.18 * laugh + 0.10 * perk;
  return {
    gaze: [0.46 * arc(0.06, 0.10, 0.22, 0.28) - 0.46 * arc(0.42, 0.46, 0.62, 0.70), 0.10 * laugh],
    controls: {
      "face.blink.L": blink,
      "face.blink.R": blink,
      "mouth.smile": smileBase,
      "mouth.laugh": 0.82 * laugh,
      "face.BrowOuterUp.L": 0.24 * perk + 0.20 * laugh,
      "face.BrowOuterUp.R": 0.30 * perk + 0.20 * laugh,
      "face.CheekRaise.L": cheek,
      "face.CheekRaise.R": cheek,
      "face.Smile.L": 0.26 * laugh + 0.14 * perk,
      "face.Smile.R": 0.26 * laugh + 0.14 * perk,
    },
  };
}
