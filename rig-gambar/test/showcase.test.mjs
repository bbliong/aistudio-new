import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  SHOWCASE_CHARACTERS,
  SCENE_GALLERY,
  textToVisemes,
  sampleIndonesianSpeech,
  evaluateExtremeWebState,
} from "../engine/showcase_catalog.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");

function resolveMount(urlPath) {
  const rel = urlPath.replace(/^\/+/, "");
  return path.join(REPO_ROOT, rel);
}

test("all 12 showcase characters reference existing meta JSON, GLB, outline textures, and master .blend", () => {
  assert.equal(SHOWCASE_CHARACTERS.length, 12);
  for (const c of SHOWCASE_CHARACTERS) {
    const metaPath = resolveMount(c.metaUrl);
    assert.ok(fs.existsSync(metaPath), `Missing meta JSON for ${c.id}: ${metaPath}`);
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    const glbPath = resolveMount(meta.glb);
    assert.ok(fs.existsSync(glbPath), `Missing GLB for ${c.id}: ${glbPath}`);
    assert.ok(fs.statSync(glbPath).size > 50_000, `GLB too small for ${c.id}`);
    if (meta.outlineTexture) {
      assert.ok(fs.existsSync(resolveMount(meta.outlineTexture)), `Missing outlineTexture for ${c.id}`);
    }
    assert.ok(fs.existsSync(path.join(REPO_ROOT, c.blendPath)), `Missing master .blend for ${c.id}`);
    if (c.ringkasImg) {
      assert.ok(fs.existsSync(resolveMount(c.ringkasImg)), `Missing ringkasImg for ${c.id}`);
    }
  }
});

test("shared 76-clip animation library GLB and manifest validate cleanly", () => {
  const mfPath = resolveMount("/shared/animations/halo_clips_manifest.json");
  assert.ok(fs.existsSync(mfPath), "Missing halo_clips_manifest.json");
  const mf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
  assert.equal(mf.catalogCount, 71);
  assert.equal(mf.extremeCount, 5);
  assert.equal(mf.totalClips, 76);
  const glbPath = resolveMount(mf.glb);
  assert.ok(fs.existsSync(glbPath), "Missing halo_clips_all.glb");
  assert.ok(fs.statSync(glbPath).size > 500_000, "Animation library GLB unexpectedly small");
});

test("all scene gallery videos and QA sheets exist on disk", () => {
  assert.ok(SCENE_GALLERY.length >= 8);
  for (const sc of SCENE_GALLERY) {
    const vp = resolveMount(sc.videoUrl);
    assert.ok(fs.existsSync(vp), `Missing video ${sc.videoUrl}`);
    for (const sh of sc.sheets) {
      assert.ok(fs.existsSync(resolveMount(sh.url)), `Missing QA sheet ${sh.url}`);
    }
  }
});

test("Indonesian text-to-viseme and 5 extreme emotions 3-phase evaluators behave cleanly", () => {
  const vis = textToVisemes("Halo Popo!");
  assert.ok(vis.includes("Mouth A") && vis.includes("Mouth O") && vis.includes("Mouth MBP"));
  const mid = sampleIndonesianSpeech("Halo Popo!", 0.25);
  assert.equal(mid.active, true);
  assert.ok(Object.values(mid.weights).reduce((a, b) => a + b, 0) > 0.1);
  const done = sampleIndonesianSpeech("Halo Popo!", 99);
  assert.equal(done.active, false);

  for (const mood of ["laugh", "cry", "angry", "fear", "shy"]) {
    const seb = evaluateExtremeWebState(mood, 0.15);
    const pun = evaluateExtremeWebState(mood, 0.48);
    const pul = evaluateExtremeWebState(mood, 0.87);
    assert.equal(seb.phaseKey, "sebelum");
    assert.equal(pun.phaseKey, "puncak");
    assert.equal(pul.phaseKey, "pulih");
    assert.equal(pun.clipName, `EX_${mood}`);
    assert.ok(pun.peak > 0.9, `${mood} peak should be > 0.9`);
    assert.ok(Object.values(pun.mouth).reduce((a, b) => a + b, 0) > 0.5, `${mood} mouth should deform at peak`);
  }
});
