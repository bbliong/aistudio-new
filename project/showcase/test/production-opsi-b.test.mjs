import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Bone, Group, Mesh } from "three";
import { prepareActor } from "../engine/production/actor.js";
import { queryMotionLibrary } from "../engine/production/clip-index.js";
import { applyPersonalityOverlay, evaluateNaturalBlink, evaluateReactionResponse, getEyeLeadSec } from "../engine/production/personality.js";
import { loadGlb } from "../tools/production/glb.mjs";
import { validateProfile } from "../tools/production/validate-profile.mjs";
import { localFile, readJson, sha256 } from "../tools/production/workspace.mjs";

function morphFixture({ doc, bin }) {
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
  for (const [i, n] of doc.nodes.entries()) for (const c of n.children ?? []) objects[i].add(objects[c]);
  for (const i of doc.scenes[doc.scene ?? 0].nodes) scene.add(objects[i]);
  return {
    scene,
    parser: {
      json: doc,
      associations,
      getDependency(_, idx) {
        const a = doc.accessors[idx], v = doc.bufferViews[a.bufferView];
        const start = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
        return { count: a.count, array: new Float32Array(bin.buffer, start, a.count * ({ SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type])) };
      },
    },
  };
}

test("Opsi B1: 12 character personalities stagger reaction timing and generate deterministic blinks & overlays", () => {
  const data = readJson("production/registry/personalities.json");
  const expectedIds = ["naoki", "popo", "ido", "cupi", "ireng", "belang", "bambang", "bobol", "poncat", "pontu", "pobi", "pobo"];
  assert.deepEqual(Object.keys(data.characters).sort(), [...expectedIds].sort());

  // Popo reacts faster than Ido, Ido faster than Bambang, Bambang faster than Bobol
  const t = 1.25, ev = 1.0;
  const rPopo = evaluateReactionResponse(data.characters.popo, t, ev);
  const rIdo = evaluateReactionResponse(data.characters.ido, t, ev);
  const rBambang = evaluateReactionResponse(data.characters.bambang, t, ev);
  const rBobol = evaluateReactionResponse(data.characters.bobol, t, ev);
  assert.ok(rPopo > rIdo, `Popo (${rPopo}) should react before Ido (${rIdo})`);
  assert.ok(rIdo >= rBambang && rBambang >= rBobol);

  // Twin Taytay (pobi) leads Pobo
  assert.ok(data.characters.pobi.timing.reactionDelaySec < data.characters.pobo.timing.reactionDelaySec);
  assert.equal(data.characters.pobi.displayName, "Taytay");

  // Deterministic natural blink and eye-lead
  assert.equal(evaluateNaturalBlink(data.characters.ido, 4.12), evaluateNaturalBlink(data.characters.ido, 4.12));
  assert.ok(getEyeLeadSec(data.characters.ido, 30) > getEyeLeadSec(data.characters.popo, 30));

  const overlay = applyPersonalityOverlay(data.characters.ido, 2.5, { controls: { "mouth.smile": 0.5 }, secondary: { earL: 0.1, earR: 0.1, tailYaw: 0.2, tailPitch: 0 } });
  assert.equal(overlay.controls["mouth.smile"], 0.5);
  assert.ok(Number.isFinite(overlay.secondary.earL) && Number.isFinite(overlay.secondary.tailYaw));
});

test("Opsi B2 + Gap #5: curated 962-clip motion library covers all 10 categories, 25 Blender-retargeted Halo clips, footContact, FBX provenance, and excludes quadruped traps", () => {
  const lib = readJson("production/registry/motion-library.json");
  assert.ok(lib.summary.total >= 962, `Expected >= 962 clips, got ${lib.summary.total}`);
  assert.equal(lib.summary.byLibrary.halo_retargeted_anims, 25);
  assert.ok(lib.clips.every((c) => c.footContact && typeof c.footContact.hasFootPlant === "boolean" && Number.isFinite(c.footContact.groundedRatio)));
  const requiredCategories = [
    "locomotion", "dialogue", "reaction", "emotional", "interaction",
    "physical_comedy", "cat_behavior", "dance", "transition", "secondary_motion",
  ];
  for (const cat of requiredCategories) {
    assert.ok((lib.summary.byCategory[cat] ?? 0) > 0, `Category ${cat} should have curated clips`);
  }
  const bipedWalks = queryMotionLibrary(lib, { family: "halo_cat", category: "locomotion" });
  assert.ok(bipedWalks.length > 0);
  assert.ok(bipedWalks.every((c) => c.stance !== "quadruped"), "Quadruped traps must be excluded from bipedal queries");

  const retargetedHalo = queryMotionLibrary(lib, { library: "halo_retargeted_anims" });
  assert.equal(retargetedHalo.length, 25);
  assert.ok(retargetedHalo.every((c) => c.family === "halo_cat" && c.footContact.source === "blender_retarget_measured"));

  const haloFaces = queryMotionLibrary(lib, { library: "halo_face_anims" });
  assert.equal(haloFaces.length, 81);
  assert.ok(haloFaces.every((c) => c.mask === "face" && c.fbxSource.endsWith(".fbx")));

  const naokiDances = queryMotionLibrary(lib, { family: "mixamo_multi", category: "dance" });
  assert.ok(naokiDances.length >= 2);
});

for (const id of ["naoki", "ido", "popo"]) {
  test(`Opsi B3: ${id} r002 upgrades facial rig to 50+ native controls, passes release validation & READY hashes`, async () => {
    const p = readJson(`production/candidates/${id}/r002/profile.json`);
    assert.deepEqual(validateProfile(p, { release: true }), { id, state: "candidate", missing: [] });
    const ready = readJson(`production/candidates/${id}/r002/READY.json`);
    assert.equal(ready.revision, "r002");
    assert.equal(ready.profileSha256, ready.files["profile.json"]);
    for (const [rel, digest] of Object.entries(ready.files)) {
      assert.equal(sha256(readFileSync(localFile(`production/candidates/${id}/r002/${rel}`))), digest, `${id}/r002/${rel}`);
    }
    const controlCount = Object.keys(p.controls).length;
    assert.ok(controlCount >= 55, `Expected >= 55 controls on ${id}/r002, got ${controlCount}`);

    const fixture = morphFixture(loadGlb({ path: p.asset.glb, sha256: p.asset.sha256 }));
    const actor = await prepareActor(fixture, p);
    const inst = actor.create();

    if (id === "naoki") {
      // Native mouth.MBP now exists on Naoki r002!
      assert.equal(p.capabilities["mouth.MBP"].status, "native");
      inst.sample({ controls: { "mouth.laugh": 1.0, "face.EyeWide": 0.8, "face.BrowOuterUp.L": 0.9, "face.CheekPuff": 0.6 }, dialog: { MBP: 1.0 } });
      const info = inst.inspect();
      assert.equal(info.controls["mouth.MBP"], 1.0);
      assert.equal(info.controls["mouth.laugh"], 0);
      assert.equal(info.controls["face.EyeActive"], 1);
      assert.equal(info.controls["face.MouthActive"], 1);
    } else {
      inst.sample({
        controls: {
          "face.BrowInnerUp.L": 0.9,
          "face.BrowOuterUp.R": 0.85,
          "face.EyeWide.L": 0.8,
          "face.LowerLidRaise.R": 0.7,
          "face.CheekRaise.L": 0.8,
          "face.CheekPuff.R": 0.7,
          "face.NoseTwitch": 0.6,
          "mouth.tongueOut": 0.9,
        },
      });
      const info = inst.inspect();
      assert.equal(info.controls["face.BrowInnerUp.L"], 0.9);
      assert.equal(info.controls["mouth.tongueOut"], 0.9);
    }
  });
}

test("Gap #6 (A5): all 12/12 cast members in candidate.json are accepted_asset, release-valid, and match READY SHA-256", () => {
  const reg = readJson("production/registry/candidate.json");
  const expected = ["naoki", "ido", "popo", "cupi", "ireng", "belang", "bambang", "bobol", "poncat", "pontu", "pobi", "pobo"];
  assert.deepEqual(Object.keys(reg.candidates).sort(), [...expected].sort());
  for (const id of expected) {
    const entry = reg.candidates[id];
    assert.equal(entry.decision, "accepted_asset", `${id} should be accepted_asset`);
    const profile = readJson(entry.profile);
    const ready = readJson(entry.ready);
    const report = readJson(entry.review);
    assert.equal(report.decision, "accepted_asset");
    assert.deepEqual(validateProfile(profile, { release: true }), { id, state: "candidate", missing: [] });
    if (profile.family === "naoki_human") {
      assert.ok(Object.keys(profile.controls).length >= 41, `${id} v10 should have >= 41 native morph controls`);
      assert.equal(profile.eyeMounts?.length, 2, `${id} v10 should have 2 rigid 3D eyeball mounts`);
    } else {
      assert.ok(Object.keys(profile.controls).length >= 50, `${id} should have >= 50 native controls`);
    }
    const dir = entry.ready.replace(/\/READY\.json$/, "");
    for (const [rel, expHash] of Object.entries(ready.files)) {
      const actual = sha256(readFileSync(localFile(`${dir}/${rel}`)));
      assert.equal(actual, expHash, `${dir}/${rel} SHA-256 mismatch`);
    }
  }
});
