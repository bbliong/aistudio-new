/**
 * P0.3 Audit Script: Measures real leg-bone rotation amplitude (Thigh/Shin/Foot)
 * and pelvis/root vertical displacement across all Halo showcase clips and
 * Naoki's 24 approved curated clips.
 *
 * Usage:
 *   node project/movie-generator/tools/audit-clip-locomotion.mjs
 */
import fs from "node:fs";
import path from "node:path";

function parseGlb(filePath) {
  const buf = fs.readFileSync(path.resolve(filePath));
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546c67) throw new Error(`Not a GLB: ${filePath}`);
  let off = 12;
  let json = null;
  let bin = null;
  while (off < buf.length) {
    const len = buf.readUInt32LE(off);
    const type = buf.readUInt32LE(off + 4);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8"));
    else if (type === 0x004e4942) bin = data;
    off += 8 + len;
  }
  return { json, bin };
}

function readAccessor(glb, accessorIdx) {
  const acc = glb.json.accessors[accessorIdx];
  const bv = glb.json.bufferViews[acc.bufferView];
  const byteOffset = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const compCount = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type];
  const stride = bv.byteStride ?? compCount * 4;
  const out = [];
  for (let i = 0; i < acc.count; i++) {
    const base = byteOffset + i * stride;
    if (compCount === 1) {
      out.push(glb.bin.readFloatLE(base));
    } else {
      const v = [];
      for (let c = 0; c < compCount; c++) v.push(glb.bin.readFloatLE(base + c * 4));
      out.push(v);
    }
  }
  return out;
}

function quatAngleDeg(q1, q2) {
  const dot = Math.abs(q1[0] * q2[0] + q1[1] * q2[1] + q1[2] * q2[2] + q1[3] * q2[3]);
  return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
}

function auditGlbClips(glbPath, wantedNames = null) {
  const glb = parseGlb(glbPath);
  const nodes = glb.json.nodes ?? [];
  const anims = glb.json.animations ?? [];
  const results = [];

  for (const anim of anims) {
    const name = anim.name ?? "(unnamed)";
    if (wantedNames && !wantedNames.has(name)) continue;

    let maxDur = 0;
    const boneRanges = {};
    let hipYMin = Infinity, hipYMax = -Infinity;
    let hipHorizDisp = 0;

    for (const ch of anim.channels ?? []) {
      const targetNode = ch.target?.node;
      if (targetNode == null) continue;
      const nodeName = nodes[targetNode]?.name ?? `node_${targetNode}`;
      const sampler = anim.samplers[ch.sampler];
      const times = readAccessor(glb, sampler.input);
      const vals = readAccessor(glb, sampler.output);
      if (times.length) maxDur = Math.max(maxDur, times[times.length - 1]);

      const lower = nodeName.toLowerCase();
      const isLeg = /thigh|upleg|shin|leg|calf|foot|ankle|toe/i.test(lower);
      const isArm = /arm|shoulder|hand|forearm/i.test(lower);
      const isHip = /hips|pelvis|root/i.test(lower) && !/upper|spine/i.test(lower);

      if (ch.target.path === "rotation" && (isLeg || isArm)) {
        // Measure max angular excursion from first frame and max pairwise spread
        let maxDeg = 0;
        const step = Math.max(1, Math.floor(vals.length / 24));
        for (let i = 0; i < vals.length; i += step) {
          for (let j = i + step; j < vals.length; j += step) {
            const d = quatAngleDeg(vals[i], vals[j]);
            if (d > maxDeg) maxDeg = d;
          }
        }
        boneRanges[nodeName] = Number(maxDeg.toFixed(1));
      } else if (ch.target.path === "translation" && isHip && vals.length) {
        for (const v of vals) {
          if (v[1] < hipYMin) hipYMin = v[1];
          if (v[1] > hipYMax) hipYMax = v[1];
        }
        const first = vals[0];
        const last = vals[vals.length - 1];
        hipHorizDisp = Math.max(hipHorizDisp, Math.hypot(last[0] - first[0], last[2] - first[2]));
      }
    }

    const legVals = Object.entries(boneRanges)
      .filter(([k]) => /thigh|upleg|shin|leg|calf|foot|ankle|toe/i.test(k))
      .map(([, v]) => v);
    const armVals = Object.entries(boneRanges)
      .filter(([k]) => /arm|shoulder|hand|forearm/i.test(k))
      .map(([, v]) => v);

    const maxLegDeg = legVals.length ? Math.max(...legVals) : 0;
    const avgLegDeg = legVals.length ? legVals.reduce((a, b) => a + b, 0) / legVals.length : 0;
    const maxArmDeg = armVals.length ? Math.max(...armVals) : 0;
    const hipYRange = Number.isFinite(hipYMin) ? hipYMax - hipYMin : 0;

    results.push({
      name,
      durationSec: Number(maxDur.toFixed(3)),
      maxLegDeg: Number(maxLegDeg.toFixed(1)),
      avgLegDeg: Number(avgLegDeg.toFixed(1)),
      maxArmDeg: Number(maxArmDeg.toFixed(1)),
      hipYRange: Number(hipYRange.toFixed(3)),
      hipHorizDisp: Number(hipHorizDisp.toFixed(3)),
      legBones: Object.fromEntries(
        Object.entries(boneRanges).filter(([k]) => /thigh|upleg|shin|leg|calf|foot|ankle|toe/i.test(k))
      ),
    });
  }
  return results;
}

const popoClips = JSON.parse(fs.readFileSync(path.resolve("production/candidates/popo/r002/clips.json"), "utf8"));
const haloBodyNames = new Set(popoClips.clips.filter((c) => c.layer === "body").map((c) => c.name));
const haloAll = auditGlbClips("project/showcase/animations/halo_showcase_anims.glb");
const haloCurated = haloAll.filter((r) => haloBodyNames.has(r.name));

console.log("=== HALO CURATED BODY CLIPS (22 clips in clips.json) ===");
for (const r of haloCurated.sort((a, b) => b.maxLegDeg - a.maxLegDeg)) {
  console.log(
    `${r.name.padEnd(26)} dur=${String(r.durationSec).padEnd(5)}s  maxLeg=${String(r.maxLegDeg).padStart(5)}°  avgLeg=${String(r.avgLegDeg).padStart(5)}°  maxArm=${String(r.maxArmDeg).padStart(5)}°  hipY=${r.hipYRange}  hipXZ=${r.hipHorizDisp}`
  );
}

console.log("\n=== TOP 25 HIGHEST LEG-MOTION CLIPS IN ALL halo_showcase_anims.glb (154 total) ===");
for (const r of [...haloAll].sort((a, b) => b.maxLegDeg - a.maxLegDeg).slice(0, 25)) {
  const tag = haloBodyNames.has(r.name) ? "[CURATED]" : "         ";
  console.log(
    `${tag} ${r.name.padEnd(32)} dur=${String(r.durationSec).padEnd(5)}s  maxLeg=${String(r.maxLegDeg).padStart(5)}°  avgLeg=${String(r.avgLegDeg).padStart(5)}°  maxArm=${String(r.maxArmDeg).padStart(5)}°  hipY=${r.hipYRange}`
  );
}

const naokiReview = JSON.parse(fs.readFileSync(path.resolve("production/reviews/naoki/r004/curated-clips-review.json"), "utf8"));
const approvedNaoki = new Set(naokiReview.clips.filter((c) => c.status === "approved").map((c) => c.sourceName));
const naokiAudit = auditGlbClips("project/showcase/animations/naoki_meshy_raw_anims.glb", approvedNaoki);

console.log("\n=== NAOKI 24 APPROVED CURATED CLIPS ===");
for (const r of naokiAudit.sort((a, b) => b.maxLegDeg - a.maxLegDeg)) {
  console.log(
    `${r.name.padEnd(36)} dur=${String(r.durationSec).padEnd(5)}s  maxLeg=${String(r.maxLegDeg).padStart(5)}°  avgLeg=${String(r.avgLegDeg).padStart(5)}°  maxArm=${String(r.maxArmDeg).padStart(5)}°  hipY=${r.hipYRange}`
  );
}
