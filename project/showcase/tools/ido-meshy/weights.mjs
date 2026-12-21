// Repair skin-weight bleed on the biped rest mesh before baking actions.
//
// The Meshy biped rest mesh carries two kinds of bad weights:
//  * Tail1/2/3 influence crawling up the back of the torso and head
//    (y 0.70-1.15). The legitimate tail-root blend lives below y 0.56, so tail
//    weights are smoothly faded out between y 0.56 and 0.66.
//    Inside the rump/tail-root patch the original auto-rig tail weights are
//    noisy (adjacent vertices jump by 0.3-0.5), so Tail1/2/3 are re-solved as a
//    constrained harmonic field: the tail tube (below y 0.16 / behind z -0.27)
//    and the surrounding torso keep their original values, and the blend
//    between them is interpolated smoothly per tail bone. Non-tail weights
//    keep their original proportions.
//  * Arm influence smeared over the flank and chest around the stubby paw.
//    The auto-rig produced a roughly radial arm-weight halo around the paw
//    (1.0 on the paw cap, fading to ~0 over ~0.24 m of surface around it) but
//    with heavy per-vertex noise: adjacent 5 mm vertices jump by 0.3-0.5 in
//    arm weight, which tears the armpit when the arm swings.
//
// The arm repair rebuilds that halo as a clean function of geodesic distance
// from the paw cap: the mean original per-bone profile (UpperArm/Forearm/Hand)
// is sampled per 1 cm distance bin, smoothed, and reassigned to every welded
// vertex in the halo. Adjacent vertices can then only differ by the profile
// slope times the edge length, so the halo deforms smoothly while keeping the
// same average reach and bone mix the rigger intended. Non-arm weights are
// renormalised from the original distribution (nearest donor for pure paw
// vertices that had no torso weight).

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const TAIL = /^Tail[123]$/;
const ARM_SIDE_RE = {
  L: [/^UpperArm\.L$/, /^Forearm\.L$/, /^Hand\.L$/],
  R: [/^UpperArm\.R$/, /^Forearm\.R$/, /^Hand\.R$/],
};
const ARM_ANY = /^(UpperArm|Forearm|Hand)\.(L|R)$/;
const TIP_MIN_X = 0.36; // paw cap starts here (torso stays within |x| <= 0.30)
const ARM_BIN = 0.01; // profile resolution in metres of geodesic distance
const ARM_BINS = 26; // 0 .. 0.26 m
const ARM_REACH = 0.255; // profile is tapered to zero at this distance
const TAIL_FADE = [0.56, 0.66];
const TAIL_BONES = ["Tail1", "Tail2", "Tail3"];
// Rump + tail-root blend patch, solved harmonically for Tail1/2/3.
const TAIL_PATCH_ITERS = 4;
const TAIL_PATCH = { x: 0.24, y0: 0.14, y1: 0.66, z0: -0.26, z1: -0.04 };

export function repairWeights(asset, rig, feet) {
  if (feet !== 2) return 0;
  const { doc, array } = asset;
  const mesh = doc.nodes.find((n) => n.name.endsWith("_Body"));
  // Rest meshes exported from the repaired Blender master already carry clean
  // weights; re-running the repair would smooth/fade them a second time.
  if (mesh.extras?.ido_weight_repair) return 0;
  const prim = doc.meshes[mesh.mesh].primitives[0];
  const at = prim.attributes;
  const rawPos = array(at.POSITION),
    scaleRatio = Math.max(0.25, Math.abs(rig.bones.Head.origin.y) / 0.637),
    pos = Math.abs(scaleRatio - 1) < 1e-3 ? rawPos : Float32Array.from(rawPos, (v) => v / scaleRatio),
    weights = array(at.WEIGHTS_0),
    jointsIdx = array(at.JOINTS_0),
    indices = array(prim.indices);
  const skin = doc.skins[mesh.skin];
  const names = skin.joints.map((i) => rig.bones[doc.nodes[i].name]?.name || "");
  const count = pos.length / 3;
  if (weights.length !== count * 4) throw Error("Unexpected skin layout");

  // Bone name -> skin slot (JOINTS_0 stores indices into skin.joints).
  const boneSlot = new Map();
  names.forEach((n, i) => boneSlot.set(n, i));
  const slotOf = (name) => boneSlot.get(name);

  // ---- Weld coincident vertices (UV seams) so they always share weights ----
  const weldKey = (i) =>
    `${Math.round(pos[3 * i] * 2000)}_${Math.round(pos[3 * i + 1] * 2000)}_${Math.round(
      pos[3 * i + 2] * 2000,
    )}`;
  const nodeByKey = new Map(),
    nodeOf = new Int32Array(count);
  const nodePos = [],
    nodeVerts = [];
  for (let i = 0; i < count; i++) {
    const key = weldKey(i);
    let n = nodeByKey.get(key);
    if (n === undefined) {
      n = nodePos.length / 3;
      nodeByKey.set(key, n);
      nodePos.push(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
      nodeVerts.push([]);
    }
    nodeVerts[n].push(i);
    nodeOf[i] = n;
  }
  const nodeCount = nodeVerts.length;

  // Original per-node bone weights, averaged over seam copies.
  const nodeBone = nodeVerts.map((vs) => {
    const m = new Map();
    for (const i of vs)
      for (let k = 0; k < 4; k++) {
        const w = weights[4 * i + k];
        if (!w) continue;
        const name = names[jointsIdx[4 * i + k]] || "";
        if (!name) continue;
        m.set(name, (m.get(name) || 0) + w / vs.length);
      }
    return m;
  });
  const sumMatching = (m, res) => {
    let s = 0;
    for (const [name, w] of m) {
      for (const re of res) if (re.test(name)) s += w;
    }
    return s;
  };

  // ---- Welded adjacency graph ------------------------------------------------
  const adjSet = Array.from({ length: nodeCount }, () => new Set());
  for (let t = 0; t < indices.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = nodeOf[indices[t + k]],
        b = nodeOf[indices[t + ((k + 1) % 3)]];
      if (a === b) continue;
      adjSet[a].add(b);
      adjSet[b].add(a);
    }
  }
  const nbr = adjSet.map((s) => Int32Array.from(s));
  const edgeLen = (a, b) =>
    Math.hypot(
      nodePos[3 * a] - nodePos[3 * b],
      nodePos[3 * a + 1] - nodePos[3 * b + 1],
      nodePos[3 * a + 2] - nodePos[3 * b + 2],
    );

  // ---- Geodesic distance from the paw cap (both sides at once) --------------
  const dist = new Float64Array(nodeCount).fill(Infinity);
  const queue = [];
  const inQueue = new Uint8Array(nodeCount);
  for (let n = 0; n < nodeCount; n++) {
    const x = Math.abs(nodePos[3 * n]),
      y = nodePos[3 * n + 1],
      z = nodePos[3 * n + 2];
    if (x >= TIP_MIN_X && y > 0.38 && y < 0.68 && z > 0.03 && z < 0.26) {
      dist[n] = 0;
      queue.push(n);
      inQueue[n] = 1;
    }
  }
  const limit = ARM_BINS * ARM_BIN + 0.03;
  for (let h = 0; h < queue.length; h++) {
    const u = queue[h];
    inQueue[u] = 0;
    const du = dist[u];
    if (du > limit) continue;
    for (const v of nbr[u]) {
      const nd = du + edgeLen(u, v);
      if (nd < dist[v] && nd <= limit) {
        dist[v] = nd;
        if (!inQueue[v]) {
          queue.push(v);
          inQueue[v] = 1;
        }
      }
    }
  }

  // ---- Per-side radial arm-weight profiles ----------------------------------
  const sideOf = (n) => (nodePos[3 * n] >= 0 ? "L" : "R");
  const tables = {};
  for (const side of ["L", "R"]) {
    const sums = Array.from({ length: ARM_BINS }, () => [0, 0, 0]);
    const cnt = new Float64Array(ARM_BINS);
    for (let n = 0; n < nodeCount; n++) {
      if (sideOf(n) !== side || !(dist[n] < ARM_BINS * ARM_BIN)) continue;
      const j = Math.min(ARM_BINS - 1, Math.floor(dist[n] / ARM_BIN));
      const m = nodeBone[n];
      for (let b = 0; b < 3; b++) sums[j][b] += sumMatching(m, [ARM_SIDE_RE[side][b]]);
      cnt[j]++;
    }
    // Bin means; empty bins copy the nearest populated bin.
    const table = [];
    let last = null;
    for (let j = 0; j < ARM_BINS; j++) {
      if (cnt[j] > 0) {
        last = sums[j].map((v) => v / cnt[j]);
        table.push(last.slice());
      } else table.push(last ? last.slice() : [0, 0, 0]);
    }
    // Light smoothing so bin noise does not print into the field.
    for (let pass = 0; pass < 2; pass++) {
      const prev = table.map((r) => r.slice());
      for (let j = 0; j < ARM_BINS; j++) {
        const a = prev[Math.max(0, j - 1)],
          b = prev[j],
          c = prev[Math.min(ARM_BINS - 1, j + 1)];
        for (let k = 0; k < 3; k++) table[j][k] = 0.25 * a[k] + 0.5 * b[k] + 0.25 * c[k];
      }
    }
    tables[side] = table;
  }
  const profileAt = (side, d) => {
    const table = tables[side];
    const x = d / ARM_BIN - 0.5;
    const j = Math.max(0, Math.min(ARM_BINS - 1, Math.floor(x)));
    const j2 = Math.min(ARM_BINS - 1, j + 1);
    const f = Math.max(0, Math.min(1, x - Math.floor(x)));
    const taper = 1 - smooth(ARM_REACH - 0.03, ARM_REACH, d);
    const out = [0, 0, 0];
    for (let k = 0; k < 3; k++) out[k] = Math.max(0, (table[j][k] + (table[j2][k] - table[j][k]) * f) * taper);
    const total = out[0] + out[1] + out[2];
    if (total > 1) for (let k = 0; k < 3; k++) out[k] /= total;
    return out;
  };

  // ---- Rest (non-arm) weight ratios + nearest donor for pure paw nodes ------
  const restSum = new Float64Array(nodeCount);
  const restList = new Array(nodeCount);
  for (let n = 0; n < nodeCount; n++) {
    const list = [];
    let s = 0;
    for (const [name, w] of nodeBone[n]) {
      if (w > 1e-4 && !ARM_ANY.test(name)) {
        list.push([name, w]);
        s += w;
      }
    }
    restList[n] = list;
    restSum[n] = s;
  }
  const donorDist = new Float64Array(nodeCount).fill(Infinity);
  const donorSrc = new Int32Array(nodeCount).fill(-1);
  const dQueue = [];
  const dInQueue = new Uint8Array(nodeCount);
  for (let n = 0; n < nodeCount; n++) {
    if (restSum[n] >= 0.02) {
      donorDist[n] = 0;
      donorSrc[n] = n;
      dQueue.push(n);
      dInQueue[n] = 1;
    }
  }
  for (let h = 0; h < dQueue.length; h++) {
    const u = dQueue[h];
    dInQueue[u] = 0;
    const du = donorDist[u];
    const src = donorSrc[u];
    for (const v of nbr[u]) {
      const nd = du + edgeLen(u, v);
      if (nd < donorDist[v]) {
        donorDist[v] = nd;
        donorSrc[v] = src;
        if (!dInQueue[v]) {
          dQueue.push(v);
          dInQueue[v] = 1;
        }
      }
    }
  }

  // ---- Rewrite weights inside the arm halo -----------------------------------
  let touched = 0;
  const writeNode = (n, list) => {
    const merged = new Map();
    for (const [name, w] of list) {
      if (w > 1e-5 && slotOf(name) !== undefined) merged.set(name, (merged.get(name) || 0) + w);
    }
    let entries = [...merged.entries()].sort((a, b) => b[1] - a[1]);
    if (!entries.length) entries = [["Chest", 1]];
    const outW = [0, 0, 0, 0],
      outJ = [slotOf("Hips"), slotOf("Hips"), slotOf("Hips"), slotOf("Hips")];
    const total = entries.slice(0, 4).reduce((s, e) => s + e[1], 0);
    for (let k = 0; k < 4 && k < entries.length; k++) {
      outJ[k] = slotOf(entries[k][0]);
      outW[k] = entries[k][1] / total;
    }
    for (const i of nodeVerts[n])
      for (let k = 0; k < 4; k++) {
        weights[4 * i + k] = outW[k];
        jointsIdx[4 * i + k] = outJ[k];
      }
  };
  for (let n = 0; n < nodeCount; n++) {
    const d = dist[n];
    if (!(d < ARM_REACH)) continue;
    const side = sideOf(n);
    const [wU, wF, wH] = profileAt(side, d);
    const armSum = wU + wF + wH;
    const restShare = Math.max(0, 1 - armSum);
    const list = [];
    if (wU > 1e-5) list.push([`UpperArm.${side}`, wU]);
    if (wF > 1e-5) list.push([`Forearm.${side}`, wF]);
    if (wH > 1e-5) list.push([`Hand.${side}`, wH]);
    if (restShare > 1e-5) {
      const useOwn = restSum[n] >= 0.02;
      const src = useOwn ? n : donorSrc[n];
      if (src >= 0 && restSum[src] > 1e-5) {
        const rs = restSum[src];
        for (const [name, w] of restList[src]) list.push([name, (restShare * w) / rs]);
      } else {
        list.push(["Chest", restShare]);
      }
    }
    writeNode(n, list);
    touched++;
  }

  // ---- Tail root/rump patch: constrained harmonic Tail1/2/3 blend ----------
  {
    // Per-node bone weights after the arm repair (tail patch is disjoint).
    const curBone = nodeVerts.map((vs) => {
      const m = new Map();
      for (const i of vs)
        for (let k = 0; k < 4; k++) {
          const w = weights[4 * i + k];
          if (!w) continue;
          const name = names[jointsIdx[4 * i + k]] || "";
          if (name) m.set(name, (m.get(name) || 0) + w / vs.length);
        }
      return m;
    });
    const { x: px, y0, y1, z0, z1 } = TAIL_PATCH;
    const inPatch = new Uint8Array(nodeCount);
    for (let n = 0; n < nodeCount; n++) {
      const x = Math.abs(nodePos[3 * n]),
        y = nodePos[3 * n + 1],
        z = nodePos[3 * n + 2];
      if (x <= px && y >= y0 && y <= y1 && z >= z0 && z <= z1) inPatch[n] = 1;
    }
    const interior = [];
    for (let n = 0; n < nodeCount; n++) if (inPatch[n]) interior.push(n);
    const NB = TAIL_BONES.length;
    // Field values per node (boundary values stay fixed; interior initialized
    // from the original weights).
    const field = TAIL_BONES.map((b) => {
      const f = new Float64Array(nodeCount);
      for (let n = 0; n < nodeCount; n++) f[n] = curBone[n].get(b) || 0;
      return f;
    });
    // Local Laplacian smoothing: blurs the noisy auto-rig jumps over the
    // patch while keeping the overall tail-root tongue in place.
    for (let pass = 0; pass < TAIL_PATCH_ITERS; pass++) {
      for (const n of interior) {
        const ns = nbr[n];
        const invDeg = 1 / ns.length;
        for (let b = 0; b < NB; b++) {
          const f = field[b];
          let sum = 0;
          for (let j = 0; j < ns.length; j++) sum += f[ns[j]];
          f[n] = 0.5 * f[n] + 0.5 * sum * invDeg;
        }
      }
    }
    // Original non-tail proportions, plus nearest torso donor for pure-tail
    // interior nodes.
    const tailRe = /^Tail[123]$/;
    const torsoRest = new Float64Array(nodeCount);
    const torsoList = new Array(nodeCount);
    for (let n = 0; n < nodeCount; n++) {
      const list = [];
      let s = 0;
      for (const [name, w] of curBone[n]) {
        if (w > 1e-4 && !tailRe.test(name)) {
          list.push([name, w]);
          s += w;
        }
      }
      torsoList[n] = list;
      torsoRest[n] = s;
    }
    const tDist = new Float64Array(nodeCount).fill(Infinity);
    const tSrc = new Int32Array(nodeCount).fill(-1);
    const tQueue = [];
    const tInQueue = new Uint8Array(nodeCount);
    for (let n = 0; n < nodeCount; n++) {
      if (torsoRest[n] >= 0.02) {
        tDist[n] = 0;
        tSrc[n] = n;
        tQueue.push(n);
        tInQueue[n] = 1;
      }
    }
    for (let h = 0; h < tQueue.length; h++) {
      const u = tQueue[h];
      tInQueue[u] = 0;
      const du = tDist[u],
        src = tSrc[u];
      for (const v of nbr[u]) {
        const nd = du + edgeLen(u, v);
        if (nd < tDist[v]) {
          tDist[v] = nd;
          tSrc[v] = src;
          if (!tInQueue[v]) {
            tQueue.push(v);
            tInQueue[v] = 1;
          }
        }
      }
    }
    for (const n of interior) {
      const t = field.map((f) => Math.max(0, f[n]));
      let s = t[0] + t[1] + t[2];
      if (s > 1) {
        for (let b = 0; b < NB; b++) t[b] /= s;
        s = 1;
      }
      const list = [];
      for (let b = 0; b < NB; b++) if (t[b] > 1e-5) list.push([TAIL_BONES[b], t[b]]);
      const restShare = 1 - s;
      if (restShare > 1e-5) {
        const src = torsoRest[n] >= 0.02 ? n : tSrc[n];
        if (src >= 0 && torsoRest[src] > 1e-5) {
          const rs = torsoRest[src];
          for (const [name, w] of torsoList[src]) list.push([name, (restShare * w) / rs]);
        } else {
          list.push(["Hips", restShare]);
        }
      }
      writeNode(n, list);
      touched++;
    }
  }

  // ---- Tail leak: fade tail weights out above the clean valley --------------
  const [ta, tb] = TAIL_FADE;
  for (let i = 0; i < count; i++) {
    const y = pos[3 * i + 1];
    if (y <= ta) continue;
    const f = 1 - smooth(ta, tb, y);
    let changed = false,
      total = 0;
    for (let k = 0; k < 4; k++) {
      const w = weights[4 * i + k];
      if (w && TAIL.test(names[jointsIdx[4 * i + k]] || "")) {
        weights[4 * i + k] = w * f;
        if (f < 1) changed = true;
      }
      total += weights[4 * i + k];
    }
    if (!changed) continue;
    if (total < 1e-6) {
      weights.fill(0, 4 * i, 4 * i + 4);
      jointsIdx[4 * i] = slotOf("Head");
      weights[4 * i] = 1;
    } else {
      for (let k = 0; k < 4; k++) weights[4 * i + k] /= total;
    }
    touched++;
  }
  return touched;
}

