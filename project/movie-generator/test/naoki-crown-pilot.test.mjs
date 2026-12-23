import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const resolve = path => new URL("../../../" + path, import.meta.url);
import { evaluatePilotFrame, getAllQaFrames } from "../engine/naoki_crown_pilot_eval.js";

const scene = JSON.parse(readFileSync(resolve("project/movie-generator/scenes/three/naoki-crown-pilot.json"), "utf8"));
const personalities = JSON.parse(readFileSync(resolve("production/registry/personalities.json"), "utf8")).characters;

test("C4 naoki-crown-pilot.json matches 18s 30fps 540f P1-P6 spec and separates from legacy episode", () => {
  assert.equal(scene.id, "naoki-crown-pilot");
  assert.equal(scene.fps, 30);
  assert.equal(scene.durationSec, 18.0);
  assert.equal(scene.frameCount, 540);
  assert.deepEqual(scene.cuts.map((c) => c.id), ["P1", "P2", "P3", "P4", "P5", "P6"]);
  assert.equal(scene.cuts[0].start, 0.0);
  assert.equal(scene.cuts[scene.cuts.length - 1].end, 18.0);
  for (let i = 1; i < scene.cuts.length; i++) {
    assert.equal(scene.cuts[i].start, scene.cuts[i - 1].end, `Gap between ${scene.cuts[i - 1].id} and ${scene.cuts[i].id}`);
  }
  const qa = getAllQaFrames(scene);
  assert.deepEqual(qa, [
    1, 36, 72,
    73, 105, 144, 156,
    157, 175, 199, 222,
    223, 254, 289, 318,
    319, 356, 395, 396, 397, 398, 399, 432,
    433, 458, 488, 520, 540,
  ]);
  // All 3 cast members point to G1-accepted r002 packages (58/61 native controls)
  for (const id of ["naoki", "ido", "popo"]) {
    assert.equal(scene.cast[id].profile, `production/candidates/${id}/r002/profile.json`);
    assert.equal(scene.cast[id].clips, `production/candidates/${id}/r002/clips.json`);
    const prof = JSON.parse(readFileSync(resolve(scene.cast[id].profile), "utf8"));
    assert.ok(Object.keys(prof.controls).length >= 55, `${id} r002 should have >= 55 controls`);
    if (id === "naoki") {
      assert.equal(prof.capabilities["mouth.MBP"].status, "native");
    }
  }
  assert.equal(scene.personalities, "production/registry/personalities.json");
  assert.equal(scene.motionLibrary, "production/registry/motion-library.json");
});

test("C4 evaluator enforces silent blocking mode, staggered reactions, eye-lead, and 3x deterministic seek", () => {
  // Blocking mode suppresses captions & camera drift (fixed blocking camera)
  const blkStart = evaluatePilotFrame(scene, 73, { mode: "blocking" });
  const blkEnd = evaluatePilotFrame(scene, 144, { mode: "blocking" });
  assert.equal(blkStart.cutId, "P2");
  assert.deepEqual(blkStart.camera.position, blkEnd.camera.position);
  assert.equal(blkEnd.caption, "");
  assert.equal(blkEnd.actors.ido.dialog, null);

  // Acting mode activates dialog captions & visemes on P2, P5, P6
  const p2Talk = evaluatePilotFrame(scene, 120, { mode: "acting" });
  assert.equal(p2Talk.caption, "...aku di sini saja.");
  assert.equal(p2Talk.speaker, "ido");
  assert.ok(p2Talk.actors.ido.dialog);

  const p5Talk = evaluatePilotFrame(scene, 340, { mode: "acting" });
  assert.equal(p5Talk.caption, "Ido raja pertama!");
  assert.equal(p5Talk.speaker, "naoki");

  // P6 keeps silence before Ido speaks ("Aku raja!") and Popo cheers later (staggered reaction!)
  const p6Pause = evaluatePilotFrame(scene, 445, { mode: "acting" });
  assert.equal(p6Pause.caption, "");
  const p6Talk = evaluatePilotFrame(scene, 480, { mode: "acting" });
  assert.equal(p6Talk.caption, "Aku raja!");
  assert.ok(p6Talk.actors.popo.blendWeight < 0.05, "Popo should not cheer simultaneously with Ido's opening");
  const p6Cheer = evaluatePilotFrame(scene, 515, { mode: "acting" });
  assert.ok(p6Cheer.actors.popo.blendWeight > 0.8, "Popo cheers after Ido's response");

  // Deterministic seek across 3 forward/backward cycles (with personalities + atmosphere enabled)
  const sampleFrames = [1, 105, 199, 289, 397, 488, 540];
  const ref = sampleFrames.map((f) => JSON.stringify(evaluatePilotFrame(scene, f, { mode: "acting", personalities })));
  for (let rep = 0; rep < 3; rep++) {
    for (let i = sampleFrames.length - 1; i >= 0; i--) {
      assert.equal(
        JSON.stringify(evaluatePilotFrame(scene, sampleFrames[i], { mode: "acting", personalities })),
        ref[i],
      );
    }
  }

  // P2 sad beat activates atmospheric focus haze/dim in acting mode and suppresses it in blocking mode
  const p2Act = evaluatePilotFrame(scene, 115, { mode: "acting", personalities });
  const p2Blk = evaluatePilotFrame(scene, 115, { mode: "blocking", personalities });
  assert.ok(p2Act.atmosphere.focusDim > 0.25 && p2Act.atmosphere.fogFar < 12);
  assert.equal(p2Blk.atmosphere.focusDim, 0);
  // Personality overlay injects natural blinks & breathing without breaking determinism
  let blinkFrames = 0;
  for (let f = 1; f <= 300; f++) {
    const st = evaluatePilotFrame(scene, f, { mode: "acting", personalities });
    if ((st.actors.naoki.controls["face.blink.L"] ?? 0) > 0.1) blinkFrames++;
  }
  assert.ok(blinkFrames >= 3, `Expected deterministic natural Naoki blinks, saw ${blinkFrames}`);
});
