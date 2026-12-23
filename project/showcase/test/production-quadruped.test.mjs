import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  HALO_QUADRUPED_CLIPS,
  buildQuadrupedProfile,
  evaluateStanceTransition,
} from "../engine/production/stance-transition.js";

test("Gap #4: HALO_QUADRUPED profile preserves all 61 native facial controls and 54 bones on Popo r002", () => {
  const popo = JSON.parse(readFileSync(resolve("../../production/candidates/popo/r002/profile.json"), "utf8"));
  const qp = buildQuadrupedProfile(popo);
  assert.equal(qp.rigFamily, "HALO_QUADRUPED");
  assert.equal(qp.characterId, "popo");
  assert.equal(qp.boneCount, 54);
  assert.equal(qp.facialControlCount, 61);
  assert.deepEqual(qp.quadrupedClips, [...HALO_QUADRUPED_CLIPS]);
  assert.ok(qp.quadrupedClips.includes("AN_Popo_walk"));
  assert.ok(qp.quadrupedClips.includes("AN_Popo_run"));
});

test("Gap #4: bipedal <-> quadruped transition is C2-smooth, symmetric, and counter-pitches Head on all-fours", () => {
  const start = evaluateStanceTransition({ fromStance: "bipedal", toStance: "quadruped", progress: 0 });
  const mid = evaluateStanceTransition({ fromStance: "bipedal", toStance: "quadruped", progress: 0.5 });
  const end = evaluateStanceTransition({ fromStance: "bipedal", toStance: "quadruped", progress: 1.0 });

  assert.equal(start.stance, "bipedal");
  assert.equal(start.quadWeight, 0);
  assert.equal(start.headCounterPitch, 0);
  assert.equal(start.pawPlantWeight, 0);

  assert.equal(mid.stance, "transition");
  assert.equal(mid.quadWeight, 0.5);
  assert.ok(mid.hipDipMeters < -0.02, "Mid-transition should include gentle anticipation dip");

  assert.equal(end.stance, "quadruped");
  assert.equal(end.quadWeight, 1);
  assert.ok(end.headCounterPitch < -0.2, "Quadruped stance counter-pitches Head to keep forward eye contact");
  assert.equal(end.pawPlantWeight, 1);

  // Reverse transition (quadruped -> bipedal) mirrors smoothly
  const backStart = evaluateStanceTransition({ fromStance: "quadruped", toStance: "bipedal", progress: 0 });
  const backEnd = evaluateStanceTransition({ fromStance: "quadruped", toStance: "bipedal", progress: 1 });
  assert.equal(backStart.quadWeight, 1);
  assert.equal(backEnd.quadWeight, 0);

  // Continuity check: adjacent 1/30s steps never jump more than 0.12 weight
  let prev = start.quadWeight;
  for (let i = 1; i <= 30; i++) {
    const cur = evaluateStanceTransition({ fromStance: "bipedal", toStance: "quadruped", progress: i / 30 }).quadWeight;
    assert.ok(Math.abs(cur - prev) <= 0.12, `Stance transition jump too large at step ${i}`);
    prev = cur;
  }
});
