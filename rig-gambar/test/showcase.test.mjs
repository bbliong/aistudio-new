import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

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
    if (c.rigType === "halo_cat") {
      assert.equal(meta.eyelidColors?.L?.length, 3, `Missing eyelidColors.L for ${c.id}`);
      assert.equal(meta.eyelidColors?.R?.length, 3, `Missing eyelidColors.R for ${c.id}`);
      const buf = fs.readFileSync(glbPath);
      const jsonLen = buf.readUInt32LE(12);
      const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString("utf8"));
      const names = (gltf.meshes || []).map((m) => m.name);
      assert.ok(names.some((n) => /kepala/i.test(n)), `${c.id}_showcase.glb missing Kepala mesh`);
      assert.ok(names.some((n) => /mata/i.test(n)), `${c.id}_showcase.glb missing Mata mesh`);
    }
  }
});

test("Cupi showcase binds blue to Mata.R (screen left) and white to Mata.L", () => {
  const cupi = SHOWCASE_CHARACTERS.find((c) => c.id === "cupi");
  const meta = JSON.parse(fs.readFileSync(resolveMount(cupi.metaUrl), "utf8"));
  const glb = fs.readFileSync(resolveMount(meta.glb));
  const jsonEnd = 20 + glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, jsonEnd).toString("utf8"));
  const bin = glb.subarray(jsonEnd + 8);

  for (const [side, rgb] of [["R", [193, 222, 234]], ["L", [255, 255, 255]]]) {
    const eye = gltf.meshes.find((mesh) => mesh.name === `Mata.${side}`);
    const material = gltf.materials[eye.primitives[0].material];
    const texture = gltf.textures[material.emissiveTexture.index];
    const image = gltf.images[texture.source];
    assert.equal(image.mimeType, "image/png");
    const { byteOffset = 0, byteLength } = gltf.bufferViews[image.bufferView];
    const png = bin.subarray(byteOffset, byteOffset + byteLength);
    // The atlas corner is open-eye color. For the first pixel every PNG
    // filter has zero predictors, so its RGB follows the row filter byte.
    assert.equal(png[24], 8);
    assert.ok([2, 6].includes(png[25]), "expected RGB or RGBA");
    const chunks = [];
    for (let offset = 8; offset < png.length; ) {
      const length = png.readUInt32BE(offset);
      if (png.toString("ascii", offset + 4, offset + 8) === "IDAT") {
        chunks.push(png.subarray(offset + 8, offset + 8 + length));
      }
      offset += length + 12;
    }
    const pixels = inflateSync(Buffer.concat(chunks));
    assert.deepEqual([...pixels.subarray(1, 4)], rgb, eye.name);
  }
});

test("showcase-karakter.html and poc-bingo-3d-2d.html both declare self-hosted Three.js import maps", () => {
  for (const rel of ["rig-gambar/showcase-karakter.html", "rig-gambar/poc-bingo-3d-2d.html"]) {
    const html = fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
    assert.ok(html.includes('type="importmap"'), `${rel} missing importmap`);
    assert.ok(html.includes('"/vendor/three/three.module.js"'), `${rel} missing vendor three mapping`);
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
