import test from "node:test";
import assert from "node:assert/strict";
import { evaluateSittingContact, evaluateCharacterInteraction } from "../engine/production/contact-qa.js";

test("§9 sitting contact QA passes grounded seat poses and rejects sinking or floating hips", () => {
  const good = evaluateSittingContact({
    pelvisY: 0.44,
    feetY: [0.04, 0.05],
    seatY: 0.30,
    floorY: 0.0,
    stageHeight: 0.96,
  });
  assert.equal(good.pass, true);
  assert.equal(good.checks.hipNotSinking, true);
  assert.equal(good.checks.hipNotFloating, true);
  assert.equal(good.checks.feetAboveFloor, true);

  const sinking = evaluateSittingContact({
    pelvisY: 0.31,
    feetY: [0.02, 0.03],
    seatY: 0.30,
    floorY: 0.0,
    stageHeight: 0.96,
  });
  assert.equal(sinking.pass, false);
  assert.equal(sinking.checks.hipNotSinking, false);

  const floating = evaluateSittingContact({
    pelvisY: 0.72,
    feetY: [0.22, 0.24],
    seatY: 0.30,
    floorY: 0.0,
    stageHeight: 0.96,
  });
  assert.equal(floating.pass, false);
  assert.equal(floating.checks.hipNotFloating, false);

  const floorClip = evaluateSittingContact({
    pelvisY: 0.44,
    feetY: [-0.08, 0.02],
    seatY: 0.30,
    floorY: 0.0,
    stageHeight: 0.96,
  });
  assert.equal(floorClip.pass, false);
  assert.equal(floorClip.checks.feetAboveFloor, false);
});

test("§9 character-to-character hug/touch QA verifies hand contact and rejects torso/head clipping", () => {
  const goodHug = evaluateCharacterInteraction({
    contacts: [
      { label: "naoki.Hand.L->ido.shoulder", hand: [-0.18, 0.56, 0.08], target: [-0.19, 0.57, 0.09] },
      { label: "naoki.Hand.R->ido.shoulder", hand: [0.16, 0.56, 0.08], target: [0.18, 0.55, 0.09] },
    ],
    torsoA: [0.0, 0.58, 0.42],
    torsoB: [0.0, 0.52, 0.04],
    headA: [0.05, 0.96, 0.38],
    headB: [-0.04, 0.80, 0.04],
    stageHeight: 1.52,
  });
  assert.equal(goodHug.pass, true);
  assert.ok(goodHug.worstHandGapPctH < 2.0);

  const headClip = evaluateCharacterInteraction({
    contacts: [{ label: "hand", hand: [0, 0.5, 0], target: [0, 0.5, 0] }],
    torsoA: [0, 0.5, 0.10],
    torsoB: [0, 0.5, 0.0],
    headA: [0, 0.8, 0.08],
    headB: [0, 0.8, 0.0],
    stageHeight: 1.52,
  });
  assert.equal(headClip.pass, false);
  assert.equal(headClip.checks.torsoNoClipPass, false);
  assert.equal(headClip.checks.headNoClipPass, false);
});
