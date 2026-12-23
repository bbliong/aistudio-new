import test from "node:test";
import assert from "node:assert/strict";
import { Bone, Group, Mesh, NumberKeyframeTrack, Quaternion, Vector3, VectorKeyframeTrack } from "three";
import { prepareActor } from "../engine/production/actor.js";
import { solveTwoLinkArmReach } from "../engine/production/arm-reach.js";
import { auditClipIndex, curateClipIndex } from "../engine/production/clip-index.js";
import { auditClip, FACE_NODE_PATTERN, indexedClips, retargetClip } from "../engine/production/indexed-clips.js";
import { evaluatePropHandoff } from "../engine/production/prop-handoff.js";
import { loadGlb } from "../tools/production/glb.mjs";
import { readJson } from "../tools/production/workspace.mjs";

/**
 * Real-hierarchy + real-morph Node fixture (populates morphTargetDictionary & morphTargetInfluences
 * from glTF mesh extras.targetNames so ALL profile.controls execute without wiping p.controls).
 */
function morphPoseFixture({ doc, bin }) {
  const associations = new Map();
  const scene = new Group();
  const objects = doc.nodes.map((n, nodes) => {
    let obj;
    if (n.mesh != null) {
      obj = new Mesh();
      const targetNames = doc.meshes[n.mesh]?.extras?.targetNames ?? [];
      if (targetNames.length) {
        obj.morphTargetDictionary = Object.fromEntries(targetNames.map((t, i) => [t, i]));
        obj.morphTargetInfluences = new Array(targetNames.length).fill(0);
      }
    } else {
      obj = new Bone();
    }
    obj.name = n.name ?? "";
    if (n.scale) obj.scale.fromArray(n.scale);
    if (n.rotation) obj.quaternion.fromArray(n.rotation);
    if (n.translation) obj.position.fromArray(n.translation);
    associations.set(obj, { nodes });
    return obj;
  });
  for (const [i, n] of doc.nodes.entries()) {
    for (const child of n.children ?? []) objects[i].add(objects[child]);
  }
  for (const i of doc.scenes[doc.scene ?? 0].nodes) scene.add(objects[i]);
  return {
    scene,
    parser: {
      json: doc,
      associations,
      getDependency(_, idx) {
        const a = doc.accessors[idx];
        const v = doc.bufferViews[a.bufferView];
        const start = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
        return {
          count: a.count,
          array: new Float32Array(bin.buffer, start, a.count * ({ SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type])),
        };
      },
    },
  };
}

test("C3 clip index audits sources, FBX provenance, face masks, and detects broken clips", () => {
  for (const id of ["naoki", "ido", "popo"]) {
    const raw = readJson(`production/candidates/${id}/r001/clips.json`);
    const report = auditClipIndex(raw);
    assert.equal(report.ok, true, `${id} clip index audit failed: ${JSON.stringify(report.issues)}`);
    assert.ok(report.count >= 10);
    for (const item of curateClipIndex(raw)) {
      if (item.library !== "internal") assert.ok(item.fbxSource, `missing FBX provenance on ${id}/${item.id}`);
      if (item.library === "halo_face_anims") assert.equal(item.mask, "face");
    }
  }

  // Detect empty, non-monotonic, NaN, and duplicate tracks per CONTRACT.md §3
  const emptyAudit = auditClip({ name: "empty", duration: 0, tracks: [] }, ["Hips"]);
  assert.equal(emptyAudit.ok, false);
  assert.ok(emptyAudit.issues.some((i) => i.kind === "empty_clip"));

  const badTimes = new VectorKeyframeTrack("0.translation", [0, 0.5, 0.2], [0, 0, 0, 1, 0, 0, 2, 0, 0]);
  const badNan = new NumberKeyframeTrack("0.weights", [0, 1], [0, Number.NaN]);
  const badAudit = auditClip({
    name: "broken",
    duration: 1,
    tracks: [
      { node: 0, path: "translation", source: badTimes },
      { node: 0, path: "translation", source: badTimes },
      { node: 99, path: "weights", source: badNan },
    ],
  }, ["Hips"]);
  assert.equal(badAudit.ok, false);
  const kinds = new Set(badAudit.issues.map((i) => i.kind));
  assert.ok(kinds.has("non_monotonic_time"));
  assert.ok(kinds.has("duplicate_track"));
  assert.ok(kinds.has("missing_target"));
  assert.ok(kinds.has("non_finite_value"));
});

for (const id of ["ido", "popo"]) {
  test(`C3 ${id} real morphs: face layer, calibrated Gaze, M/B/P priority over laugh, crossfade, and foot-plant invariance`, async () => {
    const p = readJson(`production/candidates/${id}/r001/profile.json`);
    const fixture = morphPoseFixture(loadGlb({ path: p.asset.glb, sha256: p.asset.sha256 }));
    const targets = new Map(Object.values(p.joints).map((refs) => [refs[0].sourceName, refs]));
    const bodySrc = morphPoseFixture(loadGlb(p.libraries.find((l) => l.id === "halo_showcase_anims")));
    const faceSrc = morphPoseFixture(loadGlb(p.libraries.find((l) => l.id === "halo_face_anims")));
    const bodyNames = bodySrc.parser.json.nodes.map((n) => n.name ?? "");
    const faceNames = faceSrc.parser.json.nodes.map((n) => n.name ?? "");

    const bodyClips = (await indexedClips(bodySrc.parser, (c) => /^(AN_Popo_06_sway|AN_Popo_run_chase|EX_shy|EX_laugh)$/.test(c.name)))
      .map((c) => retargetClip(c, bodyNames, targets, { rootMode: "in_place" }));
    const rawFaceClips = await indexedClips(faceSrc.parser, (c) => /^(FACE_01_please_face|FACE_02_smug_sly)$/.test(c.name));
    assert.equal(rawFaceClips.length, 2);

    const maskedFaceClips = rawFaceClips.map((c) => {
      const m = retargetClip(c, faceNames, targets, { mask: "face" });
      assert.ok(m.tracks.length > 0);
      assert.ok(m.discarded.length > 0, "halo_face_anims must report discarded non-face tracks");
      for (const t of m.tracks) {
        if (t.path !== "weights") assert.match(fixture.parser.json.nodes[t.node].name, FACE_NODE_PATTERN);
      }
      return m;
    });

    const actor = await prepareActor(fixture, p, [...bodyClips, ...maskedFaceClips]);
    const inst = actor.create();
    const swayIdx = actor.clips.find((c) => c.name === "AN_Popo_06_sway").index;
    const runIdx = actor.clips.find((c) => c.name === "AN_Popo_run_chase").index;
    const shyIdx = actor.clips.find((c) => c.name === "EX_shy").index;
    const laughIdx = actor.clips.find((c) => c.name === "EX_laugh").index;
    const face1Idx = actor.clips.find((c) => c.name === "FACE_01_please_face").index;
    const face2Idx = actor.clips.find((c) => c.name === "FACE_02_smug_sly").index;

    const restGazeX = inst.joints.get("Gaze")[0].position.x;
    inst.sample({ clip: runIdx, time: 0.7 });
    const baseFeet = inst.getContacts().filter((c) => c.joint.startsWith("Foot"));
    assert.equal(baseFeet.length, 2);

    // 1. Switching face clips, gaze, secondary ears/tail, and dialog NEVER disturbs feet
    for (const faceClip of [face1Idx, face2Idx, shyIdx, laughIdx]) {
      inst.sample({
        clip: runIdx,
        time: 0.7,
        faceClip,
        faceTime: 0.5,
        gaze: { x: 0.8, y: -0.5 },
        dialog: { viseme: "A", weight: 0.8 },
        controls: { "mouth.laugh": 0.6 },
        secondary: { earL: 0.18, earR: -0.12, tailYaw: 0.25 },
      });
      const nextFeet = inst.getContacts().filter((c) => c.joint.startsWith("Foot"));
      baseFeet.forEach((base, i) => {
        for (let k = 0; k < 3; k++) {
          assert.ok(Math.abs(nextFeet[i].position[k] - base.position[k]) < 1e-5, `${id} ${base.joint} moved`);
        }
      });
    }

    // 2. Calibrated Halo Gaze stays within ±0.015 (never blasts pupils off sclera)
    inst.sample({ clip: swayIdx, time: 0.2, gaze: { x: 1, y: 1 } });
    const gazeDeltaX = Math.abs(inst.joints.get("Gaze")[0].position.x - restGazeX);
    assert.ok(gazeDeltaX > 0.01 && gazeDeltaX <= 0.015, `Halo Gaze excursion out of bounds: ${gazeDeltaX}`);

    // 3. M/B/P bilabial closure suppresses active laugh/open morphs (CONTRACT.md §3 step 4)
    inst.sample({ clip: swayIdx, time: 0.2, controls: { "mouth.laugh": 1.0, "mouth.open": 0.9 }, dialog: { MBP: 1.0 } });
    const info = inst.inspect();
    assert.equal(info.controls["mouth.MBP"], 1.0);
    assert.equal(info.controls["mouth.laugh"], 0);
    assert.equal(info.controls["mouth.open"], 0);

    // 4. Body crossfade + 3x seek consistency
    const snap = () => JSON.stringify({
      contacts: inst.getContacts().map((c) => c.position),
      controls: inst.inspect().controls,
      head: inst.joints.get("Head")[0].quaternion.toArray(),
    });
    inst.sample({ clip: swayIdx, time: 0.4, blendClip: runIdx, blendTime: 0.6, blendWeight: 0.35, faceClip: face1Idx, faceTime: 0.5, gaze: { target: [2, 1.5, 3] }, dialog: { O: 0.7 } });
    const expected = snap();
    for (let rep = 0; rep < 3; rep++) {
      inst.sample({ clip: runIdx, time: 1.2, faceClip: face2Idx, faceTime: 1.1 });
      inst.sample({ clip: swayIdx, time: 0.4, blendClip: runIdx, blendTime: 0.6, blendWeight: 0.35, faceClip: face1Idx, faceTime: 0.5, gaze: { target: [2, 1.5, 3] }, dialog: { O: 0.7 } });
      assert.equal(snap(), expected);
    }
  });
}

test("C3 naoki real morphs: world-target gaze triggers EyeActive, dialog triggers MouthActive, MBP closes laugh, and crown handoff <= 0.5% H", async () => {
  const pNaoki = readJson("production/candidates/naoki/r001/profile.json");
  const pIdo = readJson("production/candidates/ido/r001/profile.json");
  const naokiActor = await prepareActor(morphPoseFixture(loadGlb({ path: pNaoki.asset.glb, sha256: pNaoki.asset.sha256 })), pNaoki);
  const idoActor = await prepareActor(morphPoseFixture(loadGlb({ path: pIdo.asset.glb, sha256: pIdo.asset.sha256 })), pIdo);
  const naoki = naokiActor.create();
  const ido = idoActor.create();

  // World-target gaze to character-left (+X in front +Z) activates LookLeft + EyeActive on Naoki
  naoki.sample({ gaze: { target: [3, 1.2, 4] } });
  const gazeInfo = naoki.inspect();
  assert.equal(gazeInfo.controls["face.EyeActive"], 1);
  assert.ok(gazeInfo.controls["face.LookLeft"] > 0.2, `Expected LookLeft > 0.2, got ${gazeInfo.controls["face.LookLeft"]}`);
  assert.equal(gazeInfo.controls["face.LookRight"], 0);

  // Derived Indonesian viseme A activates MouthActive + mouth.open, then MBP closes laugh!
  naoki.sample({ dialog: { viseme: "A", weight: 0.9 } });
  assert.equal(naoki.inspect().controls["face.MouthActive"], 1);
  assert.ok(naoki.inspect().controls["mouth.open"] > 0.7);

  naoki.sample({ controls: { "mouth.laugh": 1.0 }, dialog: { MBP: 1.0 } });
  assert.equal(naoki.inspect().controls["mouth.laugh"], 0);
  assert.equal(naoki.inspect().controls["mouth.open"], 0);

  // Crown socket handoff from Naoki crown_hold_R to Ido crown_head: jump across switch <= 0.5% H
  naoki.sample({ rotations: { "UpperArm.R": new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.45) } });
  ido.sample();
  const crownTrack = {
    segments: [
      { start: 0, end: 13.0, mode: "socket", actorId: "naoki", socket: "crown_hold_R" },
      {
        start: 13.0,
        end: 13.4,
        mode: "handoff",
        from: { actorId: "naoki", socket: "crown_hold_R" },
        to: { actorId: "ido", socket: "crown_head" },
        arcHeight: 0.08,
      },
      { start: 13.4, end: 18.0, mode: "socket", actorId: "ido", socket: "crown_head" },
    ],
  };
  const actors = { naoki, ido };
  const resolveSocket = (actorId, socket) => actors[actorId].getSocket(socket);
  const H = pNaoki.asset.restHeight;
  const dt = 1 / 30;
  for (const boundary of [13.0, 13.4]) {
    const before = evaluatePropHandoff(crownTrack, resolveSocket, boundary - 1e-4);
    const after = evaluatePropHandoff(crownTrack, resolveSocket, boundary + 1e-4);
    const jump = Math.hypot(
      after.position[0] - before.position[0],
      after.position[1] - before.position[1],
      after.position[2] - before.position[2],
    );
    assert.ok(jump <= 0.005 * H, `Crown handoff jump ${jump} exceeded 0.5% H (${0.005 * H}) at t=${boundary}`);
  }
  const atMid = evaluatePropHandoff(crownTrack, resolveSocket, 13.2);
  const atMidRepeat = evaluatePropHandoff(crownTrack, resolveSocket, 13.2 + dt - dt);
  assert.deepEqual(atMid.position, atMidRepeat.position);
  assert.equal(evaluatePropHandoff(crownTrack, resolveSocket, 14.5).owner, "ido:crown_head");

  // A4 2-link analytical IK arm reach preserves bone lengths and hits reachable target <= 1% H
  naoki.reset();
  const skinIdx = naoki.inspect().activeSkin;
  const sh = naoki.joints.get("UpperArm.R")[skinIdx].getWorldPosition(new Vector3());
  const el = naoki.joints.get("Forearm.R")[skinIdx].getWorldPosition(new Vector3());
  const ha = naoki.joints.get("Hand.R")[skinIdx].getWorldPosition(new Vector3());
  const origL1 = sh.distanceTo(el);
  const origL2 = el.distanceTo(ha);
  assert.ok(origL1 > 0.05 && origL2 > 0.05, `Expected non-zero arm lengths, got ${origL1}, ${origL2}`);
  const goal = sh.clone().add(new Vector3(-0.3, 0.35, 0.7).normalize().multiplyScalar((origL1 + origL2) * 0.8));
  const reach = solveTwoLinkArmReach(naoki.joints, skinIdx, "R", goal, { weight: 1, shoulderAssist: 0.25 });
  assert.ok(reach && reach.reached, "Expected reachable arm target");
  assert.ok(reach.residualDist <= 0.01 * H, `Arm reach residual ${reach.residualDist} > 1% H`);
  const shAfter = naoki.joints.get("UpperArm.R")[skinIdx].getWorldPosition(new Vector3());
  const elAfter = naoki.joints.get("Forearm.R")[skinIdx].getWorldPosition(new Vector3());
  const haAfter = naoki.joints.get("Hand.R")[skinIdx].getWorldPosition(new Vector3());
  assert.ok(Math.abs(shAfter.distanceTo(elAfter) - origL1) < 1e-4, "UpperArm length changed");
  assert.ok(Math.abs(elAfter.distanceTo(haAfter) - origL2) < 1e-4, "Forearm length changed");
});
