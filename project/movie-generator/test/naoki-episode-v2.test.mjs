import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { evaluateEpisodeV2Frame } from "../engine/naoki_episode_v2_eval.js";

const scene = JSON.parse(readFileSync(resolve("project/movie-generator/scenes/three/naoki-imajinasi-v2.json"), "utf8"));
const registry = JSON.parse(readFileSync(resolve("production/registry/candidate.json"), "utf8"));
const personalities = JSON.parse(readFileSync(resolve("production/registry/personalities.json"), "utf8")).characters;
const naokiReview = JSON.parse(readFileSync(resolve("production/reviews/naoki/r004/curated-clips-review.json"), "utf8"));
const approvedNaoki = new Set(naokiReview.clips.filter((c) => c.status === "approved").map((c) => c.sourceName));

test("Stage 8 episode uses all 12 accepted_asset cast (Naoki r005 with 0 exceptions) and only approved Naoki clips", () => {
  assert.equal(scene.id, "naoki-imajinasi-v2");
  assert.equal(Object.keys(scene.cast).length, 12);
  assert.equal(scene.cast.naoki.revision, "r005");

  for (const [id, spec] of Object.entries(scene.cast)) {
    const regEntry = registry.candidates[id];
    assert.equal(regEntry?.decision, "accepted_asset", `${id} must be accepted_asset`);
    assert.equal(spec.profile, regEntry.profile, `${id} must use active registry profile`);
    const prof = JSON.parse(readFileSync(resolve(spec.profile), "utf8"));
    if (id === "naoki") {
      assert.deepEqual(prof.exceptions, [], "Naoki r005 must have zero exceptions");
    }
  }

  // Variable durations (NOT robotic flat 3.0s cuts!)
  const durations = new Set(scene.cuts.map((c) => c.durationSec));
  assert.ok(durations.size >= 6, `Expected variable cut durations, got ${[...durations]}`);
  assert.equal(scene.cuts.length, 30);

  // Every Naoki clip used in any cut must be visually approved
  const usedNaoki = new Set();
  for (const cut of scene.cuts) {
    if (cut.actors.naoki?.clip) {
      usedNaoki.add(cut.actors.naoki.clip);
      assert.ok(approvedNaoki.has(cut.actors.naoki.clip), `Unapproved Naoki clip in ${cut.id}: ${cut.actors.naoki.clip}`);
    }
  }
  assert.ok(usedNaoki.size >= 10, `Expected rich variety of approved Naoki clips, got ${usedNaoki.size}`);
});

test("Stage 8 enforces S22 silent acting arc, S18 Popo quadruped chase, S27 crown handoff IK, and deterministic seek", () => {
  const s22 = scene.cuts.find((c) => c.id === "S22");
  assert.ok(s22.durationSec >= 6.0, "S22 silent sadness beat must breathe >= 6.0s");
  const fEarly = Math.round((s22.start + 0.3) * scene.fps) + 1;
  const fLate = Math.round((s22.start + 5.2) * scene.fps) + 1;
  const stEarly = evaluateEpisodeV2Frame(scene, fEarly, { mode: "acting", personalities });
  const stLate = evaluateEpisodeV2Frame(scene, fLate, { mode: "acting", personalities });

  assert.ok(stLate.actors.ido.secondary.earL < stEarly.actors.ido.secondary.earL - 0.5, "Ido ears must droop in S22");
  assert.ok(stLate.actors.ido.gaze.target[1] < 0.2, "Ido gaze must fall toward floor in S22");
  assert.ok(stLate.atmosphere.vignette > 0.6 && stLate.atmosphere.fogFar < 12, "S22 must soften background & push focus");
  assert.ok(stLate.camera.position[2] < stEarly.camera.position[2] - 0.8, "Camera must push in on Ido during S22");

  // S18 Popo quadruped chase
  const s18 = scene.cuts.find((c) => c.id === "S18");
  const stChase = evaluateEpisodeV2Frame(scene, Math.round((s18.start + 1.2) * scene.fps) + 1, { mode: "acting", personalities });
  assert.equal(stChase.actors.popo.quadrupedAlpha, 1, "Popo must run on all-fours in S18");
  assert.ok(stChase.actors.popo.rotations.Head[0] < -0.25, "Popo Head must counter-pitch forward in HALO_QUADRUPED");

  // S27 Crown handoff 2-link IK reach
  const s27 = scene.cuts.find((c) => c.id === "S27");
  const stGive = evaluateEpisodeV2Frame(scene, Math.round((s27.start + 2.15) * scene.fps) + 1, { mode: "acting", personalities });
  assert.ok(stGive.actors.naoki.handReachCrown?.weight > 0.8, "Naoki Arm-IK must engage during S27 crown handoff");

  // Blocking mode suppresses facial controls & dialog for silent acting review
  const stBlock = evaluateEpisodeV2Frame(scene, fLate, { mode: "blocking", personalities });
  assert.deepEqual(stBlock.actors.ido.controls, {});
  assert.equal(stBlock.actors.ido.dialog, null);

  // 3x deterministic seek invariance
  const a = evaluateEpisodeV2Frame(scene, 1804, { mode: "acting", personalities });
  evaluateEpisodeV2Frame(scene, 42, { mode: "acting", personalities });
  evaluateEpisodeV2Frame(scene, 2500, { mode: "acting", personalities });
  const b = evaluateEpisodeV2Frame(scene, 1804, { mode: "acting", personalities });
  assert.deepEqual(a, b, "Evaluator must be 100% seek-deterministic");
});
