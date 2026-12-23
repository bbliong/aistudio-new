import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { inflateSync } from "node:zlib";
import { assetPath } from "../tools/asset-paths.mjs";
import { flatNaokiExpression } from "../engine/naoki_face.js";
import { FINGER_PRESETS, fingerCurlDegrees, fingerPreset, pawPointAmount, resolveFingerState, samplePawTrack } from "../engine/finger_rig.js";

import {
  SHOWCASE_CHARACTERS,
  SCENE_GALLERY,
  textToVisemes,
  sampleIndonesianSpeech,
  evaluateExtremeWebState,
} from "../engine/showcase_catalog.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHOWCASE_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(SHOWCASE_ROOT, "../..");

function resolveMount(urlPath) {
  const rel = urlPath.replace(/^\/+/, "");
  return path.join(REPO_ROOT, assetPath(rel));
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

test("Ido Meshy variants have independent skins, animation and embedded PBR maps", () => {
  const ido = SHOWCASE_CHARACTERS.find(c => c.id === "ido");
  assert.equal(ido.blendPath, "blender/characters/ido/Ido.blend");
  assert.equal(ido.metaUrl, "/project/showcase/characters/ido/ido_showcase_meta.json");
  assert.equal(ido.danceMetaUrl, "/project/poc_bingo/characters/ido/ido_2d_meta.json");
  assert.ok(fs.existsSync(resolveMount("/blender/characters/ido/meshy/Ido_Meshy.blend")));
  for (const feet of [2, 4]) {
    const data = fs.readFileSync(resolveMount(`/project/showcase/characters/ido/ido_meshy_${feet}.glb`));
    const gltf = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString("utf8"));
    const body = gltf.nodes.find(node => node.name === `Ido_${feet}_Body`);
    const joints = gltf.skins[body.skin].joints;
    assert.equal(joints.length, 26);
    const head = joints.find(id => gltf.nodes[id].name === "Head");
    assert.ok(gltf.animations[0].channels.some(({target, sampler}) =>
      target.node === head && target.path === "rotation" &&
      gltf.accessors[gltf.animations[0].samplers[sampler].input].count > 2));
    const primitive = gltf.meshes[body.mesh].primitives[0];
    for (const key of ["TEXCOORD_0", "JOINTS_0", "WEIGHTS_0"]) {
      assert.ok(Number.isInteger(primitive.attributes[key]));
    }
    const mat = gltf.materials[primitive.material];
    const pbr = mat.pbrMetallicRoughness;
    // Halo's flat colour and the lit component must share the same palette.
    const coat = gltf.textures[pbr.baseColorTexture.index].source;
    assert.equal(gltf.images[coat].name, `Ido_${feet}_Halo`);
    assert.equal(gltf.textures[mat.emissiveTexture.index].source, coat);
    for (const i of [0, 1, 2]) {
      const gain = pbr.baseColorFactor[i] + mat.emissiveFactor[i];
      assert.ok(Math.abs(gain - 1) < .05, "Avoid washing out the coat in neutral light");
    }
    for (const map of [pbr.baseColorTexture, pbr.metallicRoughnessTexture, mat.normalTexture]) {
      const texture = gltf.textures[map.index];
      const source = texture.extensions?.EXT_texture_webp?.source ?? texture.source;
      const image = gltf.images[source];
      assert.ok(image.name.startsWith(`Ido_${feet}_`) && Number.isInteger(image.bufferView));
    }
  }
});

test("All 11 Halo cat Meshy variants share independent 26-bone skins, 741 anims, PBR maps, and unified viewer", () => {
  const specs = [
    { id: "popo", cap: "Popo", blend: "blender/characters/popo/meshy/Popo_Meshy.blend", feetList: [2, 4] },
    { id: "cupi", cap: "Cupi", blend: "blender/characters/cupi/meshy/Cupi_Meshy.blend", feetList: [2, 4] },
    { id: "bambang", cap: "Bambang", blend: "blender/characters/bambang/meshy/Bambang_Meshy.blend", feetList: [2] },
    { id: "belang", cap: "Belang", blend: "blender/characters/belang/meshy/Belang_Meshy.blend", feetList: [2, 4] },
    { id: "bobol", cap: "Bobol", blend: "blender/characters/bobol/meshy/Bobol_Meshy.blend", feetList: [2, 4] },
    { id: "ireng", cap: "Ireng", blend: "blender/characters/ireng/meshy/Ireng_Meshy.blend", feetList: [2, 4] },
    { id: "pobi", cap: "Pobi", blend: "blender/characters/pobi/meshy/Pobi_Meshy.blend", feetList: [2, 4] },
    { id: "pobo", cap: "Pobo", blend: "blender/characters/pobo/meshy/Pobo_Meshy.blend", feetList: [2, 4] },
    { id: "poncat", cap: "Poncat", blend: "blender/characters/poncat/meshy/Poncat_Meshy.blend", feetList: [2, 4] },
    { id: "pontu", cap: "Pontu", blend: "blender/characters/pontu/meshy/Pontu_Meshy.blend", feetList: [2, 4] },
  ];
  for (const spec of specs) {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, spec.blend)), `Missing ${spec.blend}`);
    for (const feet of spec.feetList) {
      const glb = fs.readFileSync(resolveMount(`/project/showcase/characters/${spec.id}/${spec.id}_meshy_${feet}.glb`));
      const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8"));
      assert.equal(gltf.skins.length, 1);
      assert.equal(gltf.skins[0].joints.length, 26);
      assert.equal(gltf.animations.length, 741);
      assert.equal(gltf.animations[0].name, `${spec.cap}_Menoleh`);
      assert.equal(gltf.animations[1].extras?.bounds?.length, 2);
      const body = gltf.meshes.find((mesh) => mesh.name === `${spec.cap}_${feet}_Body`);
      assert.ok(body, `Missing ${spec.cap}_${feet}_Body`);
      const material = gltf.materials[body.primitives[0].material];
      const texIndices = [
        material.pbrMetallicRoughness.baseColorTexture.index,
        material.pbrMetallicRoughness.metallicRoughnessTexture.index,
        material.normalTexture.index,
        material.emissiveTexture.index,
      ];
      assert.equal(new Set(texIndices).size, 4);
      assert.ok(gltf.images.some((img) => img.name === `${spec.cap}_${feet}_Halo` && Number.isInteger(img.bufferView)));
    }
  }
  const viewer = fs.readFileSync(path.join(REPO_ROOT, "archive/rig-gambar-legacy/ido-meshy.html"), "utf8");
  for (const cid of ["popo", "cupi", "bambang", "belang", "bobol", "ido", "ireng", "pobi", "pobo", "poncat", "pontu"]) {
    assert.ok(viewer.includes(`data-char="${cid}"`), `ido-meshy.html missing switcher for ${cid}`);
  }
  for (const token of ["SPEECH_PRESETS", "sampleIndonesianSpeech", "evaluateExtremeWebState", "uGaze"]) {
    assert.ok(viewer.includes(token), `ido-meshy.html missing studio facial token ${token}`);
  }
  for (const mood of ["laugh", "cry", "angry", "fear", "shy"]) {
    assert.ok(viewer.includes(`data-ex="${mood}"`), `ido-meshy.html missing extreme emotion button ${mood}`);
  }
  const cupiGlb = fs.readFileSync(resolveMount("/project/showcase/characters/cupi/cupi_meshy_2.glb"));
  const cupiGltf = JSON.parse(cupiGlb.subarray(20, 20 + cupiGlb.readUInt32LE(12)).toString("utf8"));
  const exFear = cupiGltf.animations.find((a) => a.name === "EX_fear");
  assert.ok(exFear?.extras?.face?.gaze?.length >= 4, "Cupi EX_fear should include baked gaze tracks");
  const showcaseHtml = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.ok(showcaseHtml.includes('/ido-meshy.html?char=${c.id}'));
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
  for (const rel of ["project/showcase/showcase-karakter.html", "archive/rig-gambar-legacy/poc-bingo-3d-2d.html"]) {
    const html = fs.readFileSync(path.join(REPO_ROOT, rel), "utf8");
    assert.ok(html.includes('type="importmap"'), `${rel} missing importmap`);
    assert.ok(html.includes('"/vendor/three/three.module.js"'), `${rel} missing vendor three mapping`);
  }
});

test("legacy animation and character URLs map only to their exported assets", () => {
  assert.equal(assetPath("project/showcase/animations/halo_clips_all.glb"),
    "blender/library/motion-library/showcase-sources/halo_clips_all.glb");
  assert.equal(assetPath("project/poc_bingo/characters/poncat/poncat_2d_meta.json"),
    "archive/poc_bingo/characters/poncat/poncat_2d_meta.json");
  for (const rel of ["project/showcase/characters/poncat/poncat_showcase.glb",
    "project/poc_bingo/characters/../private.json", "project/poc_bingo/README.md"]) {
    assert.equal(assetPath(rel), rel);
  }
});

test("shared 76-clip animation library GLB and manifest validate cleanly", () => {
  const mfPath = resolveMount("/project/showcase/animations/halo_clips_manifest.json");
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

function readGltfRaw(fileRel) {
  const file = fs.readFileSync(resolveMount(fileRel));
  const end = 20 + file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, end));
  const bin = file.subarray(end + 8);
  function floats(index) {
    const accessor = gltf.accessors[index];
    const view = gltf.bufferViews[accessor.bufferView];
    assert.equal(accessor.componentType, 5126);
    return new Float32Array(file.buffer,
      file.byteOffset + end + 8 + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0), view.byteLength / 4);
  }
  function viewBytes(viewIndex) {
    const view = gltf.bufferViews[viewIndex];
    return Buffer.from(file.subarray(end + 8 + (view.byteOffset ?? 0),
      end + 8 + (view.byteOffset ?? 0) + view.byteLength));
  }
  function accessorBytes(index) {
    const accessor = gltf.accessors[index];
    return viewBytes(accessor.bufferView);
  }
  return { gltf, bin, floats, viewBytes, accessorBytes };
}

const FLAT_META_URL = "/project/showcase/characters/naoki/naoki_2d_flat_meta.json";
const LIVE_META_URL = "/project/poc_bingo/characters/naoki/naoki_2d_meta.json";

test("Naoki R4 preserves v2 Draco and bind data with every catalog action plus Dance", () => {
  const meta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL), "utf8"));
  assert.equal(meta.rigType, "halo_cat");
  assert.equal(meta.defaultClip, "AN_Naoki_Expressive_192f");
  const flat = readGltfRaw(meta.glb);
  const live = readGltfRaw(JSON.parse(fs.readFileSync(resolveMount(LIVE_META_URL), "utf8")).glb);

  // Data dasar v2 harus tetap persis: nama mesh, sendi, inverse bind, dan byte geometri asli.
  const liveNames = live.gltf.meshes.map((m) => m.name);
  assert.deepEqual(flat.gltf.meshes.slice(0, liveNames.length).map((m) => m.name), liveNames);
  // Revisi r3: hanya mesh tambahan (tudung, blush, air mata, resleting, perekat) di belakang mesh v2.
  const extraNames = flat.gltf.meshes.slice(liveNames.length).map((m) => m.name);
  for (const need of ["Naoki • tudung", "Blush.L", "Blush.R", "Air mata.L", "Air mata.R", "Resleting", "Perekat popok biru.L", "Perekat popok biru.R"]) {
    assert.ok(extraNames.includes(need), `mesh r3 hilang: ${need}`);
  }
  assert.equal(flat.gltf.skins[0].joints.length, 31);
  assert.deepEqual(flat.gltf.skins[0].joints, live.gltf.skins[0].joints);
  assert.ok(flat.gltf.nodes.some((n) => n.name === "Neck"));
  assert.ok(flat.gltf.skins[0].joints.every((i) => !/Tail|Ear/.test(flat.gltf.nodes[i].name)));
  const liveIbm = live.gltf.skins[0].inverseBindMatrices;
  assert.ok(flat.accessorBytes(liveIbm).equals(live.accessorBytes(liveIbm)), "inverse bind matrices berubah");
  for (const [fm, lm] of live.gltf.meshes.map((m, i) => [flat.gltf.meshes[i], m])) {
    assert.equal(fm.primitives.length, lm.primitives.length, fm.name);
    for (const [fp, lp] of fm.primitives.map((p, i) => [p, lm.primitives[i]])) {
      // Geometri v2 tersimpan dalam blob Draco — harus byte identik.
      // Pengecualian r7: bind mulut digeser naik, primitifnya dilepas dari Draco.
      if (fm.name.startsWith("Mulut")) continue;
      const fdraco = fp.extensions?.KHR_draco_mesh_compression;
      const ldraco = lp.extensions?.KHR_draco_mesh_compression;
      assert.ok(fdraco && ldraco, `${fm.name} tanpa draco view`);
      assert.ok(flat.viewBytes(fdraco.bufferView).equals(live.viewBytes(ldraco.bufferView)),
        `${fm.name} geometri berubah`);
    }
    // Morph mulut asli v2 (Tertawa/Tatapan) tetap tidak tersentuh.
    if (fm.name.startsWith("Mulut")) {
      for (const [fp, lp] of fm.primitives.map((p, i) => [p, lm.primitives[i]])) {
        for (const t of [0, 1]) {
          assert.ok(flat.accessorBytes(fp.targets[t].POSITION).equals(live.accessorBytes(lp.targets[t].POSITION)),
            `${fm.name} target asli berubah`);
        }
      }
    }
  }

  // Aksi katalog terfilter + 5 ekstrem dari manifest, plus Dance v2 asli di library terpisah.
  const manifest = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/halo_clips_manifest.json")));
  const naokiEval = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/naoki_evaluasi_pilihan.json")));
  const droppedNaoki = new Set(naokiEval.drop || []);
  const expected = [...manifest.catalog, ...manifest.extreme]
    .map((c) => c.action)
    .filter((a) => !droppedNaoki.has(a));
  const animLib = readGltfRaw(meta.animationLibrary);
  const animNames = animLib.gltf.animations.map((a) => a.name);
  assert.equal(animNames.length, 786);
  assert.ok(animNames.includes(meta.defaultClip));
  const jointNames = new Set(flat.gltf.skins[0].joints.map((i) => flat.gltf.nodes[i].name));
  const signatures = new Set();
  for (const action of expected) {
    const clip = animLib.gltf.animations.find((a) => a.name === action);
    assert.ok(clip, action);
    const animated = new Set();
    const signature = [];
    for (const { target, sampler } of clip.channels) {
      const bone = animLib.gltf.nodes[target.node].name;
      assert.ok(jointNames.has(bone), action);
      assert.ok(target.path === "rotation" || (target.path === "translation" && ["Root", "Hips"].includes(bone)), `${action} ${bone}`);
      const times = animLib.floats(clip.samplers[sampler].input);
      assert.ok(Math.abs(times.at(-1) * 24 - manifest.catalog.concat(manifest.extreme).find((c) => c.action === action).length) < 1.01, action);
      assert.ok(times.every((t, i) => !i || t > times[i - 1]), action);
      const track = animLib.floats(clip.samplers[sampler].output);
      const width = target.path === "rotation" ? 4 : 3;
      assert.equal(track.length, width * times.length, action);
      assert.ok(track.every(Number.isFinite), action);
      if (track.some((v, i) => Math.abs(v - track[i % width]) > 0.0001)) animated.add(bone);
      if (["Head", "Hips", "Forearm.L", "Shin.R"].includes(bone)) signature.push(track.join(","));
    }
    assert.ok(animated.size > 1, action);
    signatures.add(signature.join("|"));
  }
  assert.equal(signatures.size, expected.length, "klip tidak boleh salinan identik");
});

test("Naoki R10 pupil keeps jaw and oval eye corrections active and is live in the catalog", () => {
  const naoki = SHOWCASE_CHARACTERS.find((entry) => entry.id === "naoki");
  assert.equal(naoki.metaUrl, FLAT_META_URL);
  assert.equal(naoki.danceMetaUrl, FLAT_META_URL);
  assert.deepEqual(naoki.capabilities, { rig: true, fingers: true, eyelids: true, visemes: true, actions71: true, extreme5: true });
  const meta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL), "utf8"));
  const { gltf } = readGltfRaw(meta.glb);
  for (const name of ["Naoki • kepala dan telinga", "Mata.L", "Mata.R", "Kelopak.L", "Kelopak.R"]) {
    const mesh = gltf.meshes.find((m) => m.name === name || m.name.startsWith(name + "_"));
    assert.equal(mesh.extras.targetNames.at(-1), name.startsWith("Naoki") ? "Dagu bulat" : "Mata oval naik");
    assert.equal(mesh.weights.at(-1), 1);
    for (const prim of mesh.primitives) {
      assert.equal(prim.targets.length, mesh.weights.length);
      assert.equal(gltf.accessors[prim.targets.at(-1).POSITION].count, gltf.accessors[prim.attributes.POSITION].count);
    }
  }
});

test("Naoki flat renders with quantized pastel textures, dark Halo ink and 20 mouth morphs", () => {
  const meta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL), "utf8"));
  const { gltf } = readGltfRaw(meta.glb);
  assert.deepEqual(meta.outlineColor, [0.20, 0.09, 0.05], "tinta garis muka/kuping r10 lebih tegas");
  assert.equal(meta.npr.outlineGain, 1.45);
  assert.ok(meta.npr.browSadGain > 1);
  assert.equal(meta.npr.steppedFps, 0, "default 12fps mati");
  assert.equal(meta.npr.outlinePx, 1.5);
  assert.deepEqual(meta.handShapes, [], "v2 tidak punya morph jari — jujur");

  const mouth = gltf.meshes.find((m) => m.name.startsWith("Mulut"));
  const names = mouth.extras.targetNames;
  for (const key of textToVisemes("aiueombpfvszltd")) assert.ok(meta.mouthShapes.includes(key), key);
  assert.deepEqual(names.slice(2), meta.mouthShapes);
  for (const prim of mouth.primitives) {
    assert.equal(prim.targets.length, names.length, "semua primitif mulut punya morph lengkap");
  }
  const flat = readGltfRaw(meta.glb);
  const deltaMax = new Map();
  for (const prim of mouth.primitives) {
    prim.targets.slice(2).forEach((t, k) => {
      const values = flat.floats(t.POSITION);
      assert.ok(values.every(Number.isFinite));
      const peak = Math.max(...values.map((x) => Math.abs(x)));
      const name = meta.mouthShapes[k];
      deltaMax.set(name, Math.max(deltaMax.get(name) ?? 0, peak));
    });
  }
  for (const [name, peak] of deltaMax) {
    assert.ok(peak > 0.0008, `morph ${name} tidak boleh nol di semua primitif`);
  }
  // Smirk.L/Smirk.R berbagi bentuk smirk asimetris; sisanya harus unik per primitif.
  const deltaSets = new Set();
  for (const prim of mouth.primitives) {
    for (const t of prim.targets.slice(2)) {
      deltaSets.add(Array.from(flat.floats(t.POSITION)).join(","));
    }
  }
  assert.ok(deltaSets.size >= 19 * 3, `terlalu banyak morph kembar: ${deltaSets.size}`);

  // 4 tekstur bake diganti varian kuantisasi datar.
  assert.ok(gltf.images.some((i) => i.name === "Naoki_Mata_Baked_Flat"));
  assert.ok(gltf.images.some((i) => i.name === "Naoki_Jaket_Baked_Flat"));
  assert.ok(gltf.images.some((i) => i.name === "Naoki_Kepala_Baked_Flat"));
  assert.ok(gltf.images.some((i) => i.name === "Naoki_Tangan_Baked_Flat"));
  for (const mat of gltf.materials) {
    if (mat.emissiveTexture) {
      const img = gltf.images[gltf.textures[mat.emissiveTexture.index].source];
      // Atlas Meshy (tanpa nama Naoki_*) memang tekstur badan final, bukan bake flat.
      if (img.name?.startsWith("Naoki_"))
        assert.ok(img.name.endsWith("_Flat"), `${mat.name} masih memakai bake bergradasi`);
    }
  }
});

test("Naoki flat drives the 5 extremes and Indonesian visemes through its own mouth rig", () => {
  const meta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL), "utf8"));
  const { gltf } = readGltfRaw(meta.glb);
  const animGltf = readGltfRaw(meta.animationLibrary).gltf;
  const names = new Set(gltf.meshes.flatMap((m) => m.extras?.targetNames ?? []));

  for (const mood of ["laugh", "cry", "angry", "fear", "shy"]) {
    const peak = evaluateExtremeWebState(mood, 0.48);
    assert.ok(peak.peak > 0.9);
    for (const key of Object.keys(peak.mouth)) assert.ok(names.has(key), `${mood}: ${key}`);
    assert.ok(animGltf.animations.some((a) => a.name === `EX_${mood}`));
  }
  for (const key of Object.keys(sampleIndonesianSpeech("Halo semuanya! Ayo main bola hari ini", 0.4).weights)) {
    assert.ok(meta.mouthShapes.includes(key) || key === "Smile", key);
  }
  // Klip bicara + presentasi untuk mode Bicara & Rig ada di library animasi Naoki terpisah.
  assert.ok(animGltf.animations.some((a) => a.name === "AN_Popo_43_explain"));
  assert.ok(animGltf.animations.some((a) => a.name === "AN_Popo_49_present"));
});

test("Naoki r3 hides tear layers during recovery, laughter and the return to Dance", () => {
  function expression(mood, u) {
    const st = evaluateExtremeWebState(mood, u);
    const intensity = st.peak + .4 * st.setup + .22 * st.recover;
    return flatNaokiExpression({ ...st.face, mood, intensity }, st.mouth);
  }
  const peak = expression("cry", .48);
  assert.equal(peak.lid, "Garis tangis");
  assert.equal(peak.tears, true);
  assert.equal(peak.cry, 1);
  assert.equal(peak.mouth.Frown, 1);
  assert.ok(peak.mouth["Jaw Open"] > .5);
  assert.equal(expression("laugh", .48).lid, "Garis tawa");
  for (const mood of ["laugh", "shy", "angry", "fear"]) {
    assert.equal(expression(mood, .48).tears, false);
  }
  for (const pose of [expression("cry", .15), expression("cry", .87), flatNaokiExpression(null, null)]) {
    assert.equal(pose.lid, null);
    assert.equal(pose.tears, false);
  }
  const viseme = { "Mouth I": .8 };
  assert.equal(flatNaokiExpression({}, viseme).mouth, viseme);
});

test("stage serializes character loads so two models never stack", () => {
  const stage = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/engine/three_2d_stage.js"), "utf8");
  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(stage, /loadChain\.then\(run, run\)/);
  assert.match(stage, /for \(const oldRoot of characterRoots\) pivot\.remove\(oldRoot\)/);
  assert.match(page, /if \(seq !== selectSeq\) return/);
});

test("Naoki Meshy shares bind space and animated bones across the complete catalog", () => {
  const mesh = readGltfRaw("/archive/shared-legacy/archive/characters/naoki/naoki_meshy.glb");
  const flatMeta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL)));
  const source = readGltfRaw(flatMeta.glb);
  const animLib = readGltfRaw(flatMeta.animationLibrary).gltf;
  const manifest = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/halo_clips_manifest.json")));
  const names = asset => asset.gltf.skins[0].joints.map(i=>asset.gltf.nodes[i].name);
  const target = names(mesh), original = names(source);
  assert.deepEqual([...target].sort(), [...original].sort());
  const originalSet = new Set(original);
  const bind = asset => asset.floats(asset.gltf.skins[0].inverseBindMatrices);
  const a = bind(mesh), b = bind(source);
  target.forEach((name,i) => {
    const j = original.indexOf(name);
    for (let k=0; k<16; k++) assert.ok(Math.abs(a[16*i+k]-b[16*j+k]) < .0001, name);
  });
  const attr = mesh.gltf.meshes[0].primitives[0].attributes;
  assert.ok(attr.WEIGHTS_0 != null && attr.JOINTS_0 != null && attr.TEXCOORD_0 != null);
  const naokiEval = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/naoki_evaluasi_pilihan.json")));
  const droppedNaoki = new Set(naokiEval.drop || []);
  for (const {action} of [...manifest.catalog,...manifest.extreme,{action:"AN_Naoki_Expressive_192f"}]) {
    if (droppedNaoki.has(action)) continue;
    const clip = animLib.animations.find(x => x.name === action);
    assert.ok(clip?.channels.some(c => originalSet.has(animLib.nodes[c.target.node]?.name)), action);
  }
});

test("Meshy expression uniforms change at the five emotion peaks and reset", async () => {
  const { attachNaokiActing } = await import("../engine/naoki_meshy.js");
  const mat = { onBeforeCompile() {} };
  const update = attachNaokiActing(mat);
  const shader = { vertexShader:"", fragmentShader:"", uniforms:{} };
  mat.onBeforeCompile(shader);
  const values = () => Object.values(shader.uniforms).flatMap(u=>typeof u.value==="number" ? [u.value] : [...u.value]);
  update("AN_Popo_catch",.13,.2,null,null);
  assert.ok(shader.uniforms.browLift.value>0);
  assert.ok(shader.uniforms.gaze.value[0]>0);
  update("AN_Popo_pickup",.32,.6,null,null);
  assert.ok(shader.uniforms.gaze.value[1]<0);
  for (const mood of ["laugh","cry","angry","fear","shy"]) {
    const st = evaluateExtremeWebState(mood,.5);
    update("EX_"+mood,.5,1,{...st.face,mood,intensity:1},st.mouth);
    assert.ok(values().every(Number.isFinite) && values().some(v => v>0),mood);
  }
  update("rest",0,0,null,null);
  assert.ok(values().every(v=>v===0));
});

test("Naoki arm corrections restore the original pose after drawing", async () => {
  const { poseMeshyArms } = await import("../engine/naoki_meshy.js");
  const { Bone } = await import("../vendor/three/three.module.js");
  const root = new Bone();
  const bones = new Map([["Root",{bone:root}]]);
  for (const side of ["L","R"]) {
    let parent = root;
    for (const part of ["UpperArm","Forearm","Hand"]) {
      const bone = new Bone();
      if (part === "UpperArm") bone.position.set(side === "L" ? .3 : -.3,.34,0);
      parent.add(bone);
      bones.set(part+side,{bone});
      parent = bone;
    }
  }
  for (const clip of ["AN_Popo_high_arm_sway","AN_Popo_walk_to_crawl","EX_laugh"]) {
    const restore = poseMeshyArms(bones,clip,.4,.8);
    assert.notEqual(bones.get("UpperArmL").bone.quaternion.w,1);
    restore();
    for (const {bone} of bones.values()) assert.equal(bone.quaternion.w,1);
  }
  assert.equal(poseMeshyArms(bones,"AN_Popo_run_chase",.5),undefined);
});

test("Halo lifted wrists follow either forearm and restore without drift", async () => {
  const { softenRaisedWrists, poseMeshyArms } = await import("../engine/naoki_meshy.js");
  const { Bone, Vector3 } = await import("../vendor/three/three.module.js");
  const root = new Bone();
  const bones = new Map([["Root",{bone:root}]]);
  const axis = new Vector3(0,1,0);
  for (const side of ["L","R"]) {
    const sign = side === "L" ? 1 : -1;
    let parent = root;
    for (const name of ["UpperArm","Forearm","Hand"]) {
      const bone = new Bone();
      parent.add(bone);
      bone.position.set(name === "UpperArm" ? sign : 0,1,0);
      bones.set(name+side,{bone,restQuat:bone.quaternion.clone()});
      parent = bone;
    }
    parent.rotation.z = sign*Math.PI/2;
  }
  const original = [...bones.values()].map(({bone}) => bone.quaternion.clone());
  for (let i=0; i<3; i++) {
    const restore = softenRaisedWrists(bones);
    for (const side of ["L","R"]) {
      const hand = bones.get("Hand"+side).bone;
      assert.ok(axis.angleTo(axis.clone().applyQuaternion(hand.quaternion)) < .46);
    }
    restore();
    assert.deepEqual([...bones.values()].map(({bone}) => bone.quaternion.clone()),original);
  }
  for (const cat of [true,false]) {
    for (const clip of ["AN_Popo_49_present","AN_Popo_high_arm_sway"]) {
      const restore = poseMeshyArms(bones,clip,.3,0,cat);
      const wrist = bones.get("HandL").bone.getWorldPosition(new Vector3());
      assert.ok(wrist.x > 2 && wrist.y > 1);
      const shoulder = bones.get("UpperArmL").bone.getWorldPosition(new Vector3());
      const elbow = bones.get("ForearmL").bone.getWorldPosition(new Vector3());
      assert.ok(elbow.clone().sub(shoulder).angleTo(wrist.sub(elbow)) < 1e-6);
      restore();
      assert.deepEqual([...bones.values()].map(({bone}) => bone.quaternion.clone()),original);
    }
  }
  root.rotation.z = Math.PI;
  softenRaisedWrists(bones);
  assert.ok(bones.get("HandL").bone.quaternion.equals(original[3]));
});

test("Naoki sleeve adjustment stays on the upper caps, away from the seam", async () => {
  const { fitSleeveCaps } = await import("../engine/naoki_meshy.js");
  const { Float32BufferAttribute } = await import("../vendor/three/three.module.js");
  const position = new Float32BufferAttribute([
    .268,.985,-.032, -.268,.985,-.032, .268,.747,-.032,
    .268,.866,-.032, .268,.985,-.032
  ],3);
  const uv = new Float32BufferAttribute([.390625,.203125,.390625,.203125,
    .390625,.203125,.390625,.203125,0,0],2);
  const before = position.array.slice();
  fitSleeveCaps({attributes:{position,uv}});
  assert.ok(position.getY(0) > 1);
  assert.equal(position.getY(0),position.getY(1));
  assert.deepEqual(position.array.slice(6),before.slice(6));
});

test("Naoki Meshy speech distinguishes ten Indonesian visemes and tracks gaze", async () => {
  const { attachNaokiActing } = await import("../engine/naoki_meshy.js");
  const mat = { onBeforeCompile() {} };
  const update = attachNaokiActing(mat);
  const shader = { vertexShader:"", fragmentShader:"", uniforms:{} };
  mat.onBeforeCompile(shader);
  const poses = new Set();
  for (const key of ["A","I","U","E","O","FV","SZ","MBP","L","TD"]) {
    update("rest",0,0,{eyeLookX:.055},{["Mouth "+key]:1});
    const { expression, speech, mood, gaze } = shader.uniforms;
    assert.equal(gaze.value[0],1);
    assert.equal(expression.value[2]===0,key==="MBP");
    poses.add([...expression.value,...speech.value,...mood.value].join(","));
  }
  assert.equal(poses.size,10);
});

test("Naoki fits eight real finger meshes to both cuffs without trimming the legs", async () => {
  const {installNaokiHands}=await import("../engine/naoki_hands.js");
  const T=await import("../vendor/three/three.module.js");
  const donor=new T.Group(), bones=new Map(), root=new T.Group();
  const original=readGltfRaw("/archive/shared-legacy/archive/characters/naoki/naoki_showcase.glb");
  for (const m of original.gltf.meshes.filter(m=>m.name.startsWith("Tangan"))) {
    const geom=new T.BufferGeometry();
    const prim=m.primitives[0];
    const attribute=i=>new T.Float32BufferAttribute(original.floats(i),3);
    geom.setAttribute("position",attribute(prim.attributes.POSITION));
    if (prim.targets) {
      geom.morphTargetsRelative=true;
      geom.morphAttributes.position=prim.targets.map((t,i)=>{
        const attr=attribute(t.POSITION);
        attr.name=m.extras.targetNames[i];
        return attr;
      });
    }
    const part=new T.Mesh(geom);
    part.name=T.PropertyBinding.sanitizeNodeName(m.name);
    donor.add(part);
  }
  const scan=readGltfRaw("/archive/shared-legacy/archive/characters/naoki/naoki_meshy.glb");
  const prim=scan.gltf.meshes[0].primitives[0];
  const geom=new T.BufferGeometry();
  geom.setAttribute("position",new T.Float32BufferAttribute(scan.floats(prim.attributes.POSITION),3));
  const bytes=scan.accessorBytes(prim.indices);
  const indices=new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
  geom.setIndex(new T.Uint32BufferAttribute(indices,1));
  const body=new T.Mesh(geom);
  body.skeleton=new T.Skeleton(["L","R"].map(side=>{
    const bone=new T.Bone();
    bones.set("Hand"+side,{bone});
    root.add(bone);
    return bone;
  }));
  body.applyBoneTransform=(i,v)=>v;
  body.props={star:new T.Group()};
  root.add(body);
  const update=installNaokiHands(T,body,donor,bones,()=>{});
  const p=geom.attributes.position;
  const legs=arr=>arr.filter(i=>p.getY(i)<.38);
  assert.deepEqual(legs(geom.index.array),legs(indices));
  assert.ok(geom.index.count<indices.length);
  update("AN_Popo_47_point",.5,1,null);
  for (const [index,group] of body.children.entries()) {
    assert.equal(group.children.length,5);
    assert.ok(Math.abs(group.position.y-.55)<.03);
    const fingers=group.children.filter(m=>m.morphTargetDictionary);
    assert.equal(fingers.length,4);
    for (const finger of fingers)
      assert.equal(finger.morphTargetInfluences[finger.morphTargetDictionary.Tunjuk],index);
  }
});
test("Meshy feet face forward without changing calf height or crossing the midline", async () => {
  const { alignNaokiFeet } = await import("../engine/naoki_meshy.js");
  const { BufferGeometry, Float32BufferAttribute } = await import("../vendor/three/three.module.js");
  const asset = readGltfRaw("/archive/shared-legacy/archive/characters/naoki/naoki_meshy.glb");
  const pos = asset.floats(asset.gltf.meshes[0].primitives[0].attributes.POSITION);
  const geo = new BufferGeometry();
  const p = new Float32BufferAttribute(pos,3);
  geo.setAttribute("position",p);
  alignNaokiFeet(geo);
  let oldWidth=0, newWidth=0;
  for (let i=0;i<p.count;i++) {
    assert.equal(p.getY(i),pos[i*3+1]);
    if (p.getY(i)>=.146) {
      assert.equal(p.getX(i),pos[i*3]);
      assert.equal(p.getZ(i),pos[i*3+2]);
    } else {
      assert.equal(Math.sign(p.getX(i)),Math.sign(pos[i*3]));
      oldWidth=Math.max(oldWidth,Math.abs(pos[i*3]));
      newWidth=Math.max(newWidth,Math.abs(p.getX(i)));
    }
  }
  assert.ok(newWidth < oldWidth);
});

test("showcase stage supports mouse/touch spin, wheel/pinch zoom and reset view", () => {
  const html = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  const stage = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/engine/three_2d_stage.js"), "utf8");
  // Stage API: pitch terbatas, zoom terbatas, reset.
  assert.match(stage, /function setOrbitPitch/);
  assert.match(stage, /clampView\(Number\(deg\) \|\| 0, -25, 35\)/);
  assert.match(stage, /function setViewZoom/);
  assert.match(stage, /clampView\(Number\(z\) \|\| 1\.0, 0\.55, 3\.0\)/);
  assert.match(stage, /function resetView/);
  // UI: drag pointer, pinch dua jari, roda mouse, tombol zoom/reset, petunjuk.
  assert.match(html, /canvas\.addEventListener\("pointerdown"/);
  assert.match(html, /canvas\.addEventListener\("pointermove"/);
  assert.match(html, /activePointers\.size === 2/);
  assert.match(html, /canvas\.addEventListener\("wheel"/);
  assert.match(html, /id="btnZoomIn"/);
  assert.match(html, /id="btnZoomOut"/);
  assert.match(html, /id="btnResetView"/);
  assert.match(html, /Seret untuk memutar/);
  assert.match(html, /touch-action: none/);
});

test("Naoki gesture beats use independent hands, close at contact and honour manual controls", async () => {
  const { handBeat } = await import("../engine/naoki_hands.js");
  const cue = (name,u) => handBeat("AN_Popo_"+name,u,u*2);
  const point = cue("47_point",.5);
  assert.equal(point.R.Tunjuk,1);
  assert.deepEqual(point.L,{});
  assert.equal(cue("pickup",.3).R.Buka,1);
  assert.equal(cue("pickup",.42).R.Genggam,1);
  assert.equal(cue("catch",.25).L.Genggam,1);
  assert.equal(cue("book_release",.7).L.Genggam,0);
  const manual={Kepal:1};
  assert.deepEqual(handBeat("AN_Popo_pickup",.35,1,manual),{L:manual,R:manual});
  const manifest=JSON.parse(fs.readFileSync(path.join(REPO_ROOT,"project/showcase/animations/halo_clips_manifest.json")));
  for (const {action} of [...manifest.catalog,...manifest.extreme]) {
    for (let i=0;i<=40;i++) {
      for (const hand of Object.values(handBeat(action,i/40,i/10))) {
        assert.ok(Object.values(hand).every(v=>v>=0 && v<=1),action);
        assert.ok(Object.values(hand).reduce((a,b)=>a+b,0)<=1.000001,action);
      }
    }
  }
});

test("Naoki two-link reach keeps both lengths even for a parallel pole or unreachable goal", async () => {
  const {solveReach}=await import("../engine/naoki_hands.js");
  const {Vector3}=await import("../vendor/three/three.module.js");
  const start=new Vector3(1,2,3), pole=new Vector3(1,0,0);
  for (const dx of [0,.02,.25,.4,1]) {
    const {elbow,wrist}=solveReach(start,start.clone().addScaledVector(pole,dx),pole,.23,.17);
    assert.ok(Math.abs(start.distanceTo(elbow)-.23)<1e-6);
    assert.ok(Math.abs(elbow.distanceTo(wrist)-.17)<1e-6);
    assert.ok(Math.abs(start.distanceTo(wrist)-Math.min(.4,Math.max(.06,dx)))<1e-6);
  }
});

test("Naoki targets track the character, use the correct props and leave ordinary clips alone", async () => {
  const {contactPose}=await import("../engine/naoki_hands.js");
  const {Bone,Group}=await import("../vendor/three/three.module.js");
  const root=new Group(), bones=new Map();
  for (const side of ["L","R"]) {
    for (const [i,name] of ["UpperArm","Forearm","Hand"].entries()) {
      const bone=new Bone();
      root.add(bone);
      bone.position.set(side==="L"?.3:-.3,.91-.2*i,0);
      bones.set(name+side,{bone});
    }
  }
  const solve=(name,u,target)=>contactPose(bones,root,"AN_Popo_"+name,u,target);
  assert.equal(solve("leap",.5),null);
  assert.equal(solve("pickup",.3).kind,"star");
  assert.equal(solve("pickup",.3).arms.L,undefined);
  assert.equal(solve("catch",.5).kind,"ball");
  assert.equal(solve("cradle",.5).kind,"partner");
  const target={center:[.1,.8,.31],radius:.13};
  const before=solve("catch",.5,target);
  root.rotation.y=.64;
  root.scale.setScalar(1.5);
  const after=solve("catch",.5,target);
  assert.equal(after.kind,null);
  assert.deepEqual(after.prop.toArray(),target.center);
  assert.ok(after.arms.L[0].distanceTo(before.arms.L[0].applyQuaternion(root.quaternion))<1e-6);
  assert.notDeepEqual(after.arms.L,solve("catch",.5,{...target,radius:.24}).arms.L);
});

test("finger ink levels: sedang default, softer than tegas, lembut softest", async () => {
  const {FINGER_INK_LEVELS, FINGER_INK, fingerInkLevel} = await import("../engine/finger_ink.js");
  assert.equal(fingerInkLevel(), "sedang");
  assert.equal(FINGER_INK, FINGER_INK_LEVELS.sedang);
  const {tegas, sedang, lembut} = FINGER_INK_LEVELS;
  for (const k of ["pawSigma","pawLine","pawCrease","haloLim","haloStrength","naokiLim","naokiStrength","inkMix"]) {
    assert.ok(tegas[k] > sedang[k] && sedang[k] > lembut[k], k);
    assert.ok(lembut[k] > 0, k + " must stay visible, fingers must not merge back");
  }
  // Sedang tint is lighter (closer to body ink) than tegas.
  assert.ok(sedang.pawTint[0] > tegas.pawTint[0] && sedang.naokiSide[0] > tegas.naokiSide[0]);
});

test("Halo scan joins both wrist rings and preserves the four animated paw shapes", async () => {
  const T=await import("../vendor/three/three.module.js");
  const {fitHaloPaw,pawCreases}=await import("../engine/halo_paw.js");
  const paw=JSON.parse(fs.readFileSync(path.join(REPO_ROOT,"project/showcase/characters/halo-paw.json")));
  const material=new T.MeshBasicMaterial();
  pawCreases(material);
  const shader={vertexShader:"#include <begin_vertex>",fragmentShader:"#include <color_fragment>"};
  material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/vPawCrease\s*=\s*pawCrease/);
  assert.match(shader.fragmentShader,/vPawCrease/);
  // Finger separation: deepened notches in the paw scan plus continuous
  // per-fragment separator lines, so fingers do not merge at normal size.
  assert.equal(paw.fingerSeparation,1);
  assert.match(shader.vertexShader,/vPawLocal/);
  assert.match(shader.fragmentShader,/pawLat \+ 0\.098/);
  assert.match(shader.fragmentShader,/pawLat - 0\.088/);
  const stage=fs.readFileSync(path.join(REPO_ROOT,"project/showcase/engine/three_2d_stage.js"),"utf8");
  assert.match(stage,/meshyAsset \? 3/);
  for (const sign of [1,-1]) {
    const g=new T.BufferGeometry();
    const points=Array.from({length:32},(_,i)=>[
      sign*(.435+.092*Math.sin(i*Math.PI/16)),.895,.185-.098*Math.cos(i*Math.PI/16)
    ]);
    const attr=values=>new T.Float32BufferAttribute(values.flat(),values[0].length);
    g.setAttribute("position",attr(points));
    g.setAttribute("skinIndex",attr(points.map(()=>[14,15,0,0])));
    g.setAttribute("skinWeight",attr(points.map(()=>[.58,.42,0,0])));
    g.setAttribute("uv",attr(points.map(()=>[.5,.2])));
    g.setIndex([]);
    g.morphTargetsRelative=true;
    g.morphAttributes.position=["Kepal","Buka","Tunjuk","Genggam"].map(name=>{
      const a=attr(points.map(()=>[0,0,0]));
      a.name=name;
      return a;
    });
    const mesh=new T.Mesh(g);
    assert.ok(fitHaloPaw(T,mesh,paw));
    const out=mesh.geometry;
    assert.deepEqual(out.attributes.position.array.slice(0,96),g.attributes.position.array);
    const edges=new Set();
    for (let i=0;i<out.index.count;i+=3) {
      const tri=Array.from(out.index.array.slice(i,i+3));
      tri.forEach((v,k)=>{
        assert.ok(v<out.attributes.position.count);
        const w=tri[(k+1)%3];
        if (!edges.delete(w+":"+v)) edges.add(v+":"+w);
      });
    }
    assert.equal(edges.size,32);
    for (const e of edges) assert.ok(e.split(":").every(v=>Number(v)<32));
    const weights=out.attributes.skinWeight;
    for(let i=0;i<weights.count;i++) assert.ok(Math.abs(weights.getX(i)+weights.getY(i)-1)<1e-6);
    for(const m of out.morphAttributes.position) {
      assert.ok(m.array.every(Number.isFinite));
      assert.ok(m.array.some(x=>Math.abs(x)>.01));
      assert.ok(m.array.slice(0,96).every(x=>x===0));
    }
  }
});

test("all 11 Halo cats pass paw splice/baked geometry, UV, skin weight, and finger-rig audit", async () => {
  const T = await import("../vendor/three/three.module.js");
  const { fitHaloPaw, markPawCreases } = await import("../engine/halo_paw.js");
  const paw = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "project/showcase/characters/halo-paw.json"), "utf8"));

  const code = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/studio/draco/draco_decoder.js"), "utf8");
  const ctx = { module: { exports: {} }, exports: {}, performance, console, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array, ArrayBuffer, DataView, Math, WebAssembly };
  ctx.exports = ctx.module.exports;
  vm.runInNewContext(code, ctx);
  const DracoDecoderModule = ctx.DracoDecoderModule || ctx.module.exports;
  const wasmBinary = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/studio/draco/draco_decoder.wasm"));
  const draco = await new Promise((resolve) => {
    DracoDecoderModule({ wasmBinary, onModuleLoaded: resolve }).then?.(resolve);
  });

  function decodeDraco(gltf, bin, prim) {
    const ext = prim.extensions?.KHR_draco_mesh_compression;
    const readView = (bvIdx, bOff, count, nC, ct) => {
      const bv = gltf.bufferViews[bvIdx];
      const base = (bv.byteOffset || 0) + (bOff || 0);
      const out = new Float32Array(count * nC);
      const sz = ct === 5126 ? 4 : ct === 5123 ? 2 : 1;
      const st = bv.byteStride || nC * sz;
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < nC; c++) {
          const p = base + i * st + c * sz;
          out[i * nC + c] = ct === 5126 ? bin.readFloatLE(p) : ct === 5123 ? bin.readUInt16LE(p) : bin.readUInt8(p);
        }
      }
      return out;
    };
    const g = new T.BufferGeometry();
    if (ext) {
      const bv = gltf.bufferViews[ext.bufferView];
      const raw = bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
      const decoder = new draco.Decoder();
      const dbuf = new draco.DecoderBuffer();
      dbuf.Init(new Int8Array(raw), raw.byteLength);
      const dm = new draco.Mesh();
      assert.ok(decoder.DecodeBufferToMesh(dbuf, dm).ok());
      const numFaces = dm.num_faces();
      const idxArr = new Uint32Array(numFaces * 3);
      const ia = new draco.DracoInt32Array();
      for (let i = 0; i < numFaces; i++) {
        decoder.GetFaceFromMesh(dm, i, ia);
        idxArr[i * 3] = ia.GetValue(0); idxArr[i * 3 + 1] = ia.GetValue(1); idxArr[i * 3 + 2] = ia.GetValue(2);
      }
      draco.destroy(ia);
      g.setIndex(new T.BufferAttribute(idxArr, 1));
      const mapAttr = { POSITION: ["position", Float32Array, 3], NORMAL: ["normal", Float32Array, 3], TEXCOORD_0: ["uv", Float32Array, 2], JOINTS_0: ["skinIndex", Uint16Array, 4], WEIGHTS_0: ["skinWeight", Float32Array, 4] };
      for (const [gName, dId] of Object.entries(ext.attributes)) {
        const spec = mapAttr[gName];
        if (!spec) continue;
        const [tName, Typed, nC] = spec;
        const attr = decoder.GetAttributeByUniqueId(dm, dId);
        const numPts = dm.num_points();
        if (Typed === Float32Array) {
          const da = new draco.DracoFloat32Array(); decoder.GetAttributeFloatForAllPoints(dm, attr, da);
          const a = new Float32Array(numPts * nC); for (let i = 0; i < a.length; i++) a[i] = da.GetValue(i);
          draco.destroy(da); g.setAttribute(tName, new T.BufferAttribute(a, nC, false));
        } else {
          const da = new draco.DracoUInt16Array(); decoder.GetAttributeUInt16ForAllPoints(dm, attr, da);
          const a = new Uint16Array(numPts * nC); for (let i = 0; i < a.length; i++) a[i] = da.GetValue(i);
          draco.destroy(da); g.setAttribute(tName, new T.BufferAttribute(a, nC, false));
        }
      }
      draco.destroy(dm); draco.destroy(dbuf); draco.destroy(decoder);
    } else {
      const readUncomp = (accIdx) => {
        const acc = gltf.accessors[accIdx];
        const nC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
        return readView(acc.bufferView, acc.byteOffset || 0, acc.count, nC, acc.componentType);
      };
      g.setAttribute("position", new T.BufferAttribute(readUncomp(prim.attributes.POSITION), 3));
      g.setAttribute("uv", new T.BufferAttribute(readUncomp(prim.attributes.TEXCOORD_0), 2));
      g.setAttribute("skinIndex", new T.BufferAttribute(new Uint16Array(readUncomp(prim.attributes.JOINTS_0)), 4));
      g.setAttribute("skinWeight", new T.BufferAttribute(readUncomp(prim.attributes.WEIGHTS_0), 4));
      g.setIndex(new T.BufferAttribute(new Uint32Array(readUncomp(prim.indices)), 1));
    }
    const tNames = [];
    g.morphTargetsRelative = true;
    g.morphAttributes.position = (prim.targets || []).map((tgt) => {
      const acc = gltf.accessors[tgt.POSITION];
      const arr = new Float32Array(acc.count * 3);
      if (acc.bufferView !== undefined) arr.set(readView(acc.bufferView, acc.byteOffset || 0, acc.count, 3, acc.componentType));
      if (acc.sparse) {
        const sp = acc.sparse;
        const idxA = readView(sp.indices.bufferView, sp.indices.byteOffset || 0, sp.count, 1, sp.indices.componentType);
        const valA = readView(sp.values.bufferView, sp.values.byteOffset || 0, sp.count, 3, acc.componentType);
        for (let k = 0; k < sp.count; k++) for (let c = 0; c < 3; c++) arr[idxA[k] * 3 + c] = valA[k * 3 + c];
      }
      return new T.BufferAttribute(arr, 3);
    });
    return { g, tNames };
  }

  for (const c of SHOWCASE_CHARACTERS.filter((x) => x.rigType === "halo_cat")) {
    const meta = JSON.parse(fs.readFileSync(resolveMount(c.metaUrl), "utf8"));
    const buf = fs.readFileSync(resolveMount(meta.glb));
    const jlen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jlen).toString("utf8"));
    const bin = buf.subarray(20 + jlen + 8);
    const arms = gltf.meshes.filter((m) => /Lengan\.[LR]/i.test(m.name));
    assert.equal(arms.length, 2, `${c.id} expected 2 arm meshes`);
    for (const m of arms) {
      const { g } = decodeDraco(gltf, bin, m.primitives[0]);
      const tNames = m.extras?.targetNames || [];
      const dict = Object.fromEntries(tNames.map((n, i) => [n, i]));
      const mesh = new T.Mesh(g);
      mesh.morphTargetDictionary = dict;
      if (!meta.pawBaked) {
        assert.ok(fitHaloPaw(T, mesh, paw), `${c.id} ${m.name} fitHaloPaw failed`);
      }
      const out = mesh.geometry;
      assert.ok(out.attributes.position.count >= 680, `${c.id} ${m.name} unexpected vertex count`);
      const w = out.attributes.skinWeight;
      for (let i = 0; i < w.count; i++) {
        assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1.0) < 1e-3, `${c.id} ${m.name} unnormalized skinWeight`);
      }
      const uv = out.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        assert.ok(Number.isFinite(uv.getX(i)) && Number.isFinite(uv.getY(i)), `${c.id} ${m.name} non-finite UV`);
      }
      // Morph pose lama dipertahankan namanya (driver
      // utuh) tetapi tidak lagi membentuk tangan; pose tangan kini lewat
      // 16 tulang Finger* + mesh SM_Tangan chubby megar.
      for (const poseKey of ["Kepal", "Buka", "Tunjuk", "Genggam"]) {
        assert.notEqual(dict[poseKey], undefined, `${c.id} ${m.name} missing morph ${poseKey}`);
      }
      assert.equal(meta.fingerRig, "v3-paw", `${c.id} meta fingerRig`);
      const side = m.name.endsWith(".L") ? "L" : "R";
      const knuckle = name => gltf.nodes.find(n => n.name === `Finger${name}1.${side}`).translation[0];
      const sign = side === "L" ? 1 : -1;
      assert.ok(sign * knuckle("Thumb") > 0.08);
      assert.ok(sign * (knuckle("Index") - knuckle("Pinky")) > 0.15);
      const nodeNames = gltf.nodes.map((n) => n.name || "");
      assert.equal(nodeNames.filter((n) => n.startsWith("Finger")).length, 16, `${c.id} finger bones`);
      assert.ok(nodeNames.includes("SM_Tangan.L") && nodeNames.includes("SM_Tangan.R"), `${c.id} hand meshes`);
      if (c.id === "popo_showcase" && /Lengan\.L/i.test(m.name)) {
        assert.equal(markPawCreases(T, out), true, "markPawCreases failed on Popo Lengan.L");
        const cr = out.attributes.pawCrease;
        assert.ok(cr, "missing pawCrease attribute");
        const pos = out.attributes.position;
        let pawCount = 0;
        let grooveCount = 0;
        for (let i = 0; i < pos.count; i++) {
          const v = cr.getX(i);
          assert.ok(v >= 0 && v <= 1, `pawCrease out of [0,1]: ${v}`);
          if (pos.getY(i) < 0.78) {
            pawCount++;
            if (v > 0.5) grooveCount++;
          } else {
            assert.equal(v, 0, "upper arm vertex should have pawCrease=0");
          }
        }
        const ratio = grooveCount / pawCount;
        assert.ok(ratio >= 0.03 && ratio <= 0.40, `unexpected pawCrease ratio ${ratio.toFixed(3)}`);
      }
    }
  }
});

test("v3 cat paws separate, blend symmetrically and extend only for pointing", () => {
  const rig = "v3-paw";
  const open = fingerPreset("Terbuka", rig);
  assert.ok(open.Thumb.spread > open.Index.spread && open.Index.spread >= 15);
  assert.ok(open.Pinky.spread < -15);
  assert.equal(fingerPreset("Terbuka", "v2-megar").Thumb.spread, 14);
  assert.deepEqual(resolveFingerState({Buka:0, Kepal:0, Tunjuk:0, Genggam:0}, rig), fingerPreset("Santai", rig));
  const mix = resolveFingerState({Kepal:1, Tunjuk:1}, rig);
  assert.equal(mix.Index.curl, 0.5);
  for (const name of Object.keys(FINGER_PRESETS)) {
    const expected = name === "Menunjuk" ? 1 : 0;
    assert.ok(Math.abs(pawPointAmount(fingerPreset(name, rig)) - expected) < 1e-9);
  }
  const slider = resolveFingerState({ fingers: { Pinky: { spread: -22 } } }, rig);
  assert.equal(slider.Pinky.spread, -22);
  assert.deepEqual(slider.Thumb, open.Thumb);
});

test("Blender hand tracks cover the catalog and preserve one-handed pointing", () => {
  const read = name => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "project/showcase/animations", name), "utf8"));
  const hands = read("halo_hands.json");
  const manifest = read("halo_clips_manifest.json");
  assert.equal(hands.fps, manifest.fps / manifest.bakedStep);
  for (const {action, length} of manifest.catalog) {
    for (const side of ["L","R"]) {
      for (const samples of Object.values(hands.clips[action][side])) {
        assert.ok(samples.length === 1 || samples.length === Math.ceil(length / 2));
        assert.ok(samples.every(v => v >= 0 && v <= 1));
      }
    }
  }
  const clip = "AN_Popo_47_point";
  assert.equal(samplePawTrack(hands, clip, "R", 0.5).Tunjuk, 1);
  assert.equal(samplePawTrack(hands, clip, "R", 3.5/12).Tunjuk, 0.75);
  assert.deepEqual(samplePawTrack(hands, clip, "L", 0.5), {});
  assert.equal(samplePawTrack(hands, "rest", "R", 0), null);
});

test("rig jari v2: preset megar, menunjuk, mengepal, dan morph lama terpetakan", () => {
  assert.deepEqual(Object.keys(FINGER_PRESETS), ["Santai", "Terbuka", "Melambai", "Menunjuk", "Mengepal", "Menggenggam"]);
  const terbuka = resolveFingerState({ preset: "Terbuka" });
  assert.ok(terbuka.Thumb.spread > 0 && terbuka.Pinky.spread < 0, "terbuka megar menyebar");
  assert.equal(terbuka.Index.curl, 0);
  const tunjuk = resolveFingerState({ Tunjuk: 1 });
  assert.ok(tunjuk.Index.curl < 0.1 && tunjuk.Middle.curl > 0.9, "menunjuk: telunjuk lurus, lain menekuk");
  const kepal = resolveFingerState({ Kepal: 1 });
  assert.equal(kepal.Index.curl, 1);
  const slider = resolveFingerState({ fingers: { Index: { curl: 0.5 } } });
  assert.equal(slider.Index.curl, 0.5);
  assert.equal(slider.Middle.curl, 0, "slider satu jari tidak mengubah jari lain");
  assert.deepEqual(fingerCurlDegrees("Index", 1), [72, 62]);
  assert.deepEqual(fingerCurlDegrees("Thumb", 1), [62, 54]);
  assert.equal(resolveFingerState(null), null);
});

test("tangan rig jari menempel pergelangan: bbox GLB tumpang tindih lengan (regresi tangan copot)", () => {
  // Akar bug 17 Des: objek SM_Tangan tanpa parent mempertahankan skala root
  // 0,7 saat ekspor menormalkan root ke 1, jadi posisi tangan di GLB
  // terkalikan 0,7 dan tangan melayang copot dari pergelangan. Di ruang
  // armature yang benar tangan membentang y 0,578..0,96 dan titik
  // pergelangan (kepala tulang Hand, y 0,885) berada di dalam bbox-nya,
  // tumpang tindih dengan ujung bawah mesh lengan (y min 0,848).
  for (const c of SHOWCASE_CHARACTERS) {
    if (c.id === "naoki") continue; // donor morph, bukan SM_Tangan
    const meta = JSON.parse(fs.readFileSync(resolveMount(c.metaUrl), "utf8"));
    const buf = fs.readFileSync(resolveMount(meta.glb));
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));
    const bboxY = (name) => {
      const mesh = gltf.meshes.find((m) => m.name === name || m.name.startsWith(name + "_"));
      assert.ok(mesh, `${c.id} mesh ${name} hilang`);
      const acc = gltf.accessors[mesh.primitives[0].attributes.POSITION];
      return [acc.min[1], acc.max[1]];
    };
    for (const side of [".L", ".R"]) {
      const [handMin, handMax] = bboxY(`SM_Tangan${side}`);
      const [armMin] = bboxY(`Lengan${side}`);
      assert.ok(handMax > 0.9, `${c.id} SM_Tangan${side} maxY ${handMax} — skala root terbake?`);
      assert.ok(handMin < 0.65, `${c.id} SM_Tangan${side} minY ${handMin} — ujung jari tidak di tempatnya`);
      assert.ok(handMax > armMin, `${c.id} SM_Tangan${side} tidak tumpang tindih lengan (${handMax} <= ${armMin})`);
    }
  }
});

test("motion slider: one horizontal card slider, SVG scene per clip, detail only for selected", async () => {
  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(page, /class="motion-slider" id="clipList"/);
  assert.match(page, /id="motionDetail"/);
  assert.match(page, /id="motionPrev"/);
  assert.match(page, /motionSceneSvg\(item\)/);
  // Struktur mockup: header ringkas, preview, Pilih Gerakan, detail terpilih, tema terang.
  assert.match(page, /brand-title">Showcase Karakter</);
  assert.match(page, /class="motion-h">Pilih Gerakan</);
  assert.match(page, /Geser untuk melihat gerakan lain/);
  assert.match(page, /--bg:\s*#fdf6ec\s*;/);
  assert.match(page, /class="stage-tools"/);
  assert.ok(page.indexOf('id="stageCanvas"') < page.indexOf('class="motion-h">Pilih Gerakan'));
  assert.ok(page.indexOf('class="motion-slider" id="clipList"') < page.indexOf('id="motionDetail"'));
  const { motionSceneSvg, motionSceneParams, motionDescription } = await import("../engine/motion_svg.js");
  const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "project/showcase/animations/halo_clips_manifest.json"), "utf8"));
  const items = [...manifest.catalog, ...manifest.extreme, { action: "DANCE_192", title: "Dance 192f" }];
  assert.equal(items.length, 77);
  const svgs = items.map((i) => motionSceneSvg(i));
  assert.equal(new Set(svgs).size, 77);
  const params = new Set(items.map((i) => JSON.stringify(motionSceneParams(i))));
  assert.ok(params.size >= 60, "SVG scenes too generic");
  for (const i of items) assert.ok(motionDescription(i).length > 10);
});

test("Naoki showcase satu GLB: badan Meshy + tangan + partner terpisah dari library animasi", () => {
  const meta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL), "utf8"));
  assert.equal(meta.glb, "/project/showcase/characters/naoki/naoki_remesh.glb");
  assert.equal(meta.animationLibrary, "/project/showcase/animations/naoki_showcase_anims.glb");
  const final = readGltfRaw(meta.glb);
  const names = final.gltf.nodes.map((n) => n.name);
  assert.ok(names.includes("NaokiMeshyBody"), "badan Meshy hilang");
  assert.ok(names.includes("NaokiPartnerIdo"), "partner Ido hilang");
  for (const side of "LR") {
    assert.ok(names.includes("DonorTangan" + side), "telapak " + side + " hilang");
    for (let i = 0; i < 4; i++)
      assert.ok(names.includes("DonorTanganjari" + i + side), "jari " + i + side + " hilang");
  }
  assert.equal(final.gltf.animations.length, 0, "model naoki_remesh.glb harus terpisah dari animasi");
  const naokiAnims = readGltfRaw(meta.animationLibrary).gltf;
  assert.equal(naokiAnims.animations.length, 786);
  assert.equal(naokiAnims.animations.filter((a) => a.name.startsWith("MESHY_")).length, 648);
  assert.equal(naokiAnims.animations.filter((a) => a.name.startsWith("AN_Mixamo_")).length, 30);
  assert.ok(
    naokiAnims.animations.some((a) => a.channels?.some((c) => c.target?.path === "weights")),
    "naoki_showcase_anims.glb harus mempertahankan track morph mulut"
  );
  const remeshMouthMesh = final.gltf.meshes[final.gltf.nodes.find((n) => n.name === "Mulut • senyum dan tawa").mesh];
  const animMouthNode = naokiAnims.nodes.find((n) => n.name === "Mulut • senyum dan tawa");
  assert.equal(naokiAnims.meshes[animMouthNode.mesh].name, remeshMouthMesh.name);
  assert.equal(naokiAnims.meshes[animMouthNode.mesh].primitives.length, remeshMouthMesh.primitives.length);
  const body = final.gltf.nodes.find((n) => n.name === "NaokiMeshyBody");
  const attrs = final.gltf.meshes[body.mesh].primitives[0].attributes;
  for (const key of ["POSITION", "JOINTS_0", "WEIGHTS_0", "TEXCOORD_0"]) assert.equal(final.gltf.accessors[attrs[key]].count, 11700);
  const stage = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/engine/three_2d_stage.js"), "utf8");
  assert.doesNotMatch(stage, /loadAsync\("[^"]*(naoki_meshy|naoki_showcase|ido_showcase)\.glb/);

  // Verifikasi model Meshy bersih 1 karakter (tanpa Ido, Draco, WebP, atau animasi).
  const meshyClean = readGltfRaw("/project/showcase/characters/naoki/naoki_remesh_meshy.glb").gltf;
  assert.equal(meshyClean.extensionsUsed, undefined);
  assert.equal(meshyClean.extensionsRequired, undefined);
  assert.equal(meshyClean.meshes.length, 1);
  assert.equal(meshyClean.skins.length, 1);
  assert.equal(meshyClean.animations, undefined);
  assert.deepEqual(meshyClean.images.map((i) => i.mimeType), ["image/png", "image/png", "image/png"]);
});

test("showcase Naoki menampilkan 3 varian model: lama, baru, dan default Meshy", () => {
  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(page, /id="naokiVariants"/);
  assert.doesNotMatch(page, /id="toggleNaoki"/);
  for (const variant of ["lama", "baru", "meshy"]) {
    assert.match(page, new RegExp(`data-naoki-variant="${variant}"`));
  }
  assert.match(page, /naoki_final\.glb/);
  assert.match(page, /naoki_meshy_raw\.glb/);
  assert.match(page, /function parseNaokiVariant/);
  assert.match(page, /parseNaokiVariant\(new URLSearchParams\(location\.search\)\.get\("naoki"\)\)/);
  // Varian meshy memakai model RAW + pustaka animasi RAW, bukan hasil retarget.
  assert.match(page, /naoki_meshy_raw_anims\.glb/);
  assert.match(page, /defaultClip: "MESHY_Idle"/);
  assert.match(page, /originalMeshy: true/);
  assert.match(page, /const rawPacks = new Set\(\["meshy", "mixamo", "monster"\]\);/);
  assert.doesNotMatch(page, /naoki_remesh_meshy\.glb/);
  const stage = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/engine/three_2d_stage.js"), "utf8");
  assert.match(stage, /obj\.name === "NaokiMeshyBody"[\s\S]{0,220}capturedSkeleton = obj\.skeleton/);
  assert.match(stage, /if \(partner\) \{/);
  assert.match(stage, /partner:partner\|\|null/);
  // Skeleton model Meshy bersih harus memakai nama tulang yang sama dengan library animasi.
  const meshy = readGltfRaw("/project/showcase/characters/naoki/naoki_remesh_meshy.glb").gltf;
  const anims = readGltfRaw("/project/showcase/animations/naoki_showcase_anims.glb").gltf;
  const animNames = new Set(anims.nodes.map((n) => n.name));
  const skin = meshy.skins[0];
  const jointNames = skin.joints.map((i) => meshy.nodes[i].name);
  assert.equal(jointNames.length, 31);
  assert.ok(jointNames.every((n) => animNames.has(n)), "Tulang model Meshy tidak cocok dengan library animasi");
});

test("showcase varian Meshy RAW memakai model & klip unduhan Meshy asli + pack Mixamo & Monster", () => {
  const rawMf = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/meshy_raw_manifest.json"), "utf8"));
  assert.equal(rawMf.version, 1);
  assert.equal(rawMf.modelGlb, "/project/showcase/characters/naoki/naoki_meshy_raw.glb");
  assert.equal(rawMf.animsGlb, "/project/showcase/animations/naoki_meshy_raw_anims.glb");
  assert.equal(rawMf.clipCount, 688);
  assert.deepEqual(rawMf.packCounts, { meshy: 648, mixamo: 30, monster: 10 });
  assert.equal(rawMf.defaultClip, "MESHY_Idle");
  assert.deepEqual(rawMf.rig, { root: "SmartRigArmature", joints: 34, bonePrefix: "mixamorig:", retargeted: false });
  // Sumber per klip: bawaan dari b01, Idle & Walk_Left_with_Gun dari file perbaikan,
  // dan klip berawalan digit dinormalisasi (raw `_360_Power_Spin_Jump`).
  const byAction = new Map(rawMf.clips.map((c) => [c.action, c]));
  assert.equal(byAction.get("MESHY_Walking").sourceFile, "naoki_meshy_b01_001-014.glb");
  assert.equal(byAction.get("MESHY_Walking").raw, "Walking");
  assert.equal(byAction.get("MESHY_Idle").sourceFile, "naoki_meshy_repair_528-0.glb");
  assert.equal(byAction.get("MESHY_Walk_Left_with_Gun").sourceFile, "naoki_meshy_repair_528-0.glb");
  assert.equal(byAction.get("MESHY_360_Power_Spin_Jump").raw, "_360_Power_Spin_Jump");
  // Pack tambahan: Mixamo (30) dari rig Naoki, Monster (10) dari rig Popo halo.
  const mixamoExtra = rawMf.clips.filter((c) => c.pack === "mixamo");
  const monsterExtra = rawMf.clips.filter((c) => c.pack === "monster");
  assert.equal(mixamoExtra.length, 30);
  assert.equal(monsterExtra.length, 10);
  assert.ok(mixamoExtra.every((c) => c.retargeted && c.action.startsWith("AN_Mixamo_")));
  assert.equal(byAction.get("AN_Mixamo_GangnamStyle").sourceFile, "project/showcase/animations/naoki_showcase_anims.glb");
  assert.ok(monsterExtra.every((c) => c.retargeted && c.action.startsWith("AN_Popo_")));
  assert.ok(monsterExtra.some((c) => c.action === "AN_Popo_kaiju_roar"));
  assert.ok(monsterExtra.some((c) => c.action === "AN_Popo_dragon_fire_breath"));
  assert.equal(byAction.get("AN_Popo_kaiju_roar").sourceFile, "project/showcase/animations/halo_showcase_anims.glb");
  assert.equal(rawMf.retargetedPacks.length, 2);
  assert.deepEqual(rawMf.retargetedPacks.map((p) => [p.pack, p.count]), [["mixamo", 30], ["monster", 10]]);

  const meshyManifest = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/meshy_manifest.json"), "utf8"));
  const meshyActions = new Set(meshyManifest.naoki.clips.map((c) => c.action));
  const showcaseManifest = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/showcase_all_manifest.json"), "utf8"));
  const mixamoActions = new Set(showcaseManifest.naokiClips.filter((c) => c.pack === "mixamo").map((c) => c.action));
  const monsterActions = new Set(showcaseManifest.haloClips.filter((c) => c.pack === "monster").map((c) => c.action));
  assert.equal(mixamoActions.size, 30);
  assert.equal(monsterActions.size, 10);
  assert.equal(rawMf.clips.filter((c) => !c.pack).length, 648);
  assert.equal(new Set(rawMf.clips.map((c) => c.action)).size, 688);
  assert.deepEqual(new Set(rawMf.clips.filter((c) => !c.pack).map((c) => c.action)), meshyActions);
  assert.deepEqual(new Set(mixamoExtra.map((c) => c.action)), mixamoActions);
  assert.deepEqual(new Set(monsterExtra.map((c) => c.action)), monsterActions);

  // Model RAW = unduhan Meshy asli: 1 mesh, rig auto Mixamo 34 tulang, 0 animasi, PNG.
  const model = readGltfRaw("/project/showcase/characters/naoki/naoki_meshy_raw.glb").gltf;
  assert.equal(model.meshes.length, 1);
  assert.equal(model.meshes[0].name, "Cute_Big_Head_Baby_Remeshed");
  assert.equal(model.skins.length, 1);
  assert.equal(model.skins[0].joints.length, 34);
  const jointNames = model.skins[0].joints.map((i) => model.nodes[i].name);
  assert.ok(jointNames.every((n) => n.startsWith("mixamorig:")), jointNames.join(","));
  assert.equal(jointNames[0], "mixamorig:Hips");
  assert.equal((model.animations || []).length, 0, "model RAW showcase harus bebas animasi");
  assert.deepEqual(model.images.map((i) => i.mimeType), ["image/png", "image/png", "image/png"]);
  const meshNode = model.nodes.find((n) => n.name === "NaokiMeshyBody");
  assert.equal(meshNode.mesh, 0);
  assert.equal(meshNode.skin, 0);

  // Pustaka animasi RAW: 688 klip (648 MESHY_* + 30 Mixamo + 10 Monster) di skeleton mixamorig.
  const anims = readGltfRaw("/project/showcase/animations/naoki_meshy_raw_anims.glb").gltf;
  assert.equal(anims.animations.length, 688);
  assert.deepEqual(anims.animations.map((a) => a.name), rawMf.clips.map((c) => c.action));
  assert.equal(anims.animations.filter((a) => a.name.startsWith("MESHY_")).length, 648);
  assert.equal(anims.animations.filter((a) => a.name.startsWith("AN_Mixamo_")).length, 30);
  assert.equal(anims.animations.filter((a) => monsterActions.has(a.name)).length, 10);
  const animNodeNames = new Set(anims.nodes.map((n) => n.name));
  for (const joint of ["mixamorig:Hips", "mixamorig:Spine", "mixamorig:Spine1", "mixamorig:Spine2", "mixamorig:LeftArm", "mixamorig:LeftForeArm", "mixamorig:RightFoot"]) {
    assert.ok(animNodeNames.has(joint), joint);
  }
  // Semua channel menyasar tulang yang ada di model RAW (tanpa sisa rig Naoki/Popo).
  const modelNodeNames = new Set(model.nodes.map((n) => n.name));
  for (const anim of anims.animations) {
    for (const ch of anim.channels) {
      const target = anims.nodes[ch.target.node].name;
      assert.ok(target.startsWith("mixamorig:"), `${anim.name} -> ${target}`);
      assert.ok(modelNodeNames.has(target), `${anim.name} -> ${target} hilang di model RAW`);
    }
  }
  assert.equal(anims.meshes, undefined, "pustaka animasi RAW tidak boleh membawa mesh");
  // Klip RAW Meshy: track Hips translation + rotasi semua tulang.
  const sample = anims.animations.find((a) => a.name === "MESHY_Backflip");
  assert.ok(sample.channels.some((c) => c.target.path === "rotation"));
  assert.ok(sample.channels.some((c) => anims.nodes[c.target.node].name === "mixamorig:Hips" && c.target.path === "translation"));
  assert.ok(anims.animations.find((a) => a.name === "MESHY_Idle").channels.length > 0);
  // Klip hasil retarget (Mixamo & Monster): Hips translation + rotasi anggota gerak.
  const gangnam = anims.animations.find((a) => a.name === "AN_Mixamo_GangnamStyle");
  assert.ok(gangnam.channels.some((c) => anims.nodes[c.target.node].name === "mixamorig:Hips" && c.target.path === "translation"));
  assert.ok(["mixamorig:LeftArm", "mixamorig:RightArm", "mixamorig:LeftUpLeg", "mixamorig:RightUpLeg", "mixamorig:Head"].every((n) => gangnam.channels.some((c) => anims.nodes[c.target.node].name === n && c.target.path === "rotation")));
  const kaijuRoar = anims.animations.find((a) => a.name === "AN_Popo_kaiju_roar");
  assert.ok(kaijuRoar.channels.some((c) => anims.nodes[c.target.node].name === "mixamorig:Hips" && c.target.path === "translation"));
  assert.ok(["mixamorig:Spine", "mixamorig:Spine2", "mixamorig:Head", "mixamorig:LeftArm", "mixamorig:RightHand", "mixamorig:LeftHandMiddle1"].every((n) => kaijuRoar.channels.some((c) => anims.nodes[c.target.node].name === n && c.target.path === "rotation")));
  // glTF mewajibkan jumlah output accessor == jumlah input (times) supaya
  // Three.js tidak menghitung valueSize pecahan (memicu loop di PropertyMixer).
  for (const anim of anims.animations) {
    for (const sampler of anim.samplers) {
      const inputAcc = anims.accessors[sampler.input];
      const outputAcc = anims.accessors[sampler.output];
      assert.equal(outputAcc.count, inputAcc.count, `${anim.name} sampler count`);
    }
  }

  // Showcase: varian Meshy RAW menampilkan Meshy AI + Mixamo + Monster.
  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(page, /const rawPacks = new Set\(\["meshy", "mixamo", "monster"\]\);/);
  assert.match(page, /cl\.pack === "monster"/);
});

test("halaman review GLB Meshy mentah memutar file unduhan langsung, bukan hasil retarget", () => {
  const rawPage = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/naoki-meshy-raw.html"), "utf8");
  assert.match(rawPage, /three\/addons\/loaders\/GLTFLoader\.js/);
  assert.match(rawPage, /meshy_downloads_index\.json/);
  assert.match(rawPage, /id="selBatch"/);
  assert.match(rawPage, /id="clipList"/);
  assert.match(rawPage, /data-view="front"/);
  assert.match(rawPage, /LoopOnce/);
  assert.doesNotMatch(rawPage, /naoki_remesh_meshy\.glb/);
  const showcaseHtml = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(showcaseHtml, /id="naokiRawReview"[^>]*href="\/naoki-meshy-raw\.html"/);
  assert.match(showcaseHtml, /\$\("naokiRawReview"\)\.hidden = !isNaoki;/);

  const idx = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/meshy_downloads_index.json"), "utf8"));
  assert.equal(idx.version, 1);
  assert.equal(idx.baseUrl, "/tools/meshy-auto/downloads");
  assert.equal(idx.defaultFile, "naoki_meshy_b01_001-014.glb");
  assert.equal(idx.files.length, 48);
  const batches = idx.files.filter((f) => !f.isRepair);
  assert.equal(batches.length, 47);
  assert.deepEqual(batches.map((f) => f.batch), Array.from({ length: 47 }, (_, i) => i + 1));
  const repair = idx.files.find((f) => f.isRepair);
  assert.equal(repair.file, "naoki_meshy_repair_528-0.glb");
  assert.deepEqual(repair.clips.map((c) => c.name), ["Running", "Walking", "Idle", "Walk_Left_with_Gun"]);
  // 47 batch + repair, termasuk Running/Walking bawaan di tiap file; 648 nama klip unik.
  assert.equal(idx.totalClipEntries, 742);
  assert.equal(idx.uniqueClipCount, 648);
  assert.equal(idx.manifestClipCount, 648);

  const manifest = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/meshy_manifest.json"), "utf8"));
  const manifestActions = new Set(manifest.naoki.clips.map((c) => c.action));
  const seenNames = new Set();
  for (const file of idx.files) {
    assert.ok(file.clips.length >= 4, file.file);
    assert.equal(file.meta.bones, 34, file.file);
    for (const clip of file.clips) {
      seenNames.add(clip.name);
      assert.ok(clip.duration > 0, `${file.file} ${clip.name} duration`);
      assert.ok(clip.action && manifestActions.has(clip.action), `${file.file} ${clip.name} -> ${clip.action}`);
      assert.ok(clip.label, `${file.file} ${clip.name} label`);
      assert.equal(clip.builtin, ["Running", "Walking"].includes(clip.name), `${file.file} ${clip.name} builtin`);
    }
  }
  assert.equal(seenNames.size, 648);

  const b01 = idx.files[0];
  assert.deepEqual(b01.clips.slice(0, 4).map((c) => c.name), ["Running", "Walking", "Arise", "Backflip"]);
  assert.equal(b01.meta.vertices, 11757);
  assert.equal(b01.meta.triangles, 10384);
  assert.deepEqual(b01.meta.materialNames, ["Naoki_Material"]);
  assert.deepEqual(b01.meta.imageTypes, ["image/png", "image/png", "image/png"]);
  assert.equal(b01.clips.find((c) => c.name === "Backflip").label, "Backflip (Meshy AI)");
  const b26 = idx.files.find((f) => f.batch === 26);
  assert.equal(b26.clips.find((c) => c.name === "_360_Power_Spin_Jump").action, "MESHY_360_Power_Spin_Jump");
  assert.equal(b26.missingFromPlan.length, 0);
  assert.deepEqual(idx.files.find((f) => f.batch === 8).missingFromPlan, ["Walk_Left_with_Gun"]);
  assert.deepEqual(idx.files.find((f) => f.batch === 13).missingFromPlan, ["Idle"]);

  // Bila file unduhan tersedia di mesin ini, pastikan indeks cocok dengan isi GLB mentah.
  const sourceGlb = path.join(REPO_ROOT, "project/showcase/tools/meshy-auto/downloads", idx.defaultFile);
  if (fs.existsSync(sourceGlb)) {
    const raw = readGltfRaw(`project/showcase/tools/meshy-auto/downloads/${idx.defaultFile}`).gltf;
    assert.deepEqual(raw.animations.map((a) => a.name), b01.clips.map((c) => c.name));
    assert.equal(raw.skins[0].joints.length, 34);
    assert.equal(raw.meshes.length, 1);
    assert.equal(raw.extensionsUsed, undefined);
  }
});

test("Unified non-Meshy showcase: 11 kucing & animasi terpisah ke halo_showcase_anims.glb", () => {
  for (const c of SHOWCASE_CHARACTERS.filter((x) => x.rigType === "halo_cat")) {
    const meta = JSON.parse(fs.readFileSync(resolveMount(c.metaUrl), "utf8"));
    assert.equal(meta.animationLibrary, "/project/showcase/animations/halo_showcase_anims.glb");
    const glb = readGltfRaw(`/project/showcase/characters/${c.id}/${c.id}_showcase.glb`).gltf;
    assert.equal(glb.animations.length, 0, `${c.id}_showcase.glb expected 0 embedded animations`);
  }
  const haloAnims = readGltfRaw("/project/showcase/animations/halo_showcase_anims.glb").gltf;
  assert.equal(haloAnims.meshes, undefined, "halo_showcase_anims.glb tidak boleh berisi mesh");
  assert.equal(haloAnims.animations.length, 154, "halo_showcase_anims.glb expected 154 animations");
  for (const fbx of ["/project/showcase/animations/halo_animations_all.fbx", "/project/showcase/animations/naoki_animations_all.fbx"]) {
    const p = resolveMount(fbx);
    assert.ok(fs.existsSync(p), `Missing shared FBX ${fbx}`);
    assert.ok(fs.statSync(p).size > 5_000_000, `Shared FBX unexpectedly small: ${fbx}`);
  }
  const unified = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/showcase_all_manifest.json"), "utf8"));
  assert.equal(unified.haloAnimsGlb, "/project/showcase/animations/halo_showcase_anims.glb");
  assert.equal(unified.naokiAnimsGlb, "/project/showcase/animations/naoki_showcase_anims.glb");
  assert.equal(unified.haloTotalClips, 154);
  assert.equal(unified.naokiTotalClips, 785);
  const meshyClips = unified.naokiClips.filter((c) => c.pack === "meshy");
  assert.equal(meshyClips.length, 648, "648 klip Meshy AI harus masuk manifest Naoki");
  assert.equal(new Set(meshyClips.map((c) => c.action)).size, 648);
  for (const legacy of [
    "MESHY_Heavy_Hammer_Swing",
    "MESHY_Rifle_Aim_Turn_Right",
    "MESHY_Running",
    "MESHY_Sit_Thumbs_Up_Right",
    "MESHY_Walking",
    "MESHY_kettlebell_swing",
  ]) {
    assert.ok(meshyClips.some((c) => c.action === legacy), legacy);
  }
  assert.ok(meshyClips.some((c) => c.action === "MESHY_360_Power_Spin_Jump"));
  assert.ok(meshyClips.some((c) => c.action === "MESHY_Idle"));
  assert.ok(meshyClips.every((c) => c.category === "Meshy AI" && c.title.includes("Meshy AI")));
  const showcaseHtml = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.ok(showcaseHtml.includes("/project/showcase/animations/showcase_all_manifest.json"));
  assert.ok(!showcaseHtml.includes('loadAnimationLibrary("/project/showcase/animations/halo_clips_all.glb")'));
  const evalHtml = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/evaluasi-gerakan.html"), "utf8");
  assert.ok(evalHtml.includes("/project/showcase/animations/halo_showcase_anims.glb"));
  assert.ok(evalHtml.includes("/project/showcase/animations/naoki_showcase_anims.glb"));

  // Verifikasi project/poc_bingo memisahkan model 2d (0 animasi) dan animasinya.
  for (const id of ["popo", "bambang", "belang", "bobol", "cupi", "ido", "ireng", "pobi", "pobo", "poncat", "pontu", "naoki"]) {
    const m2d = JSON.parse(fs.readFileSync(resolveMount(`/project/poc_bingo/characters/${id}/${id}_2d_meta.json`), "utf8"));
    assert.equal(m2d.glb, `/project/poc_bingo/characters/${id}/${id}_2d.glb`);
    assert.equal(m2d.animationLibrary, `/project/poc_bingo/animations/${id}_2d_anims.glb`);
    assert.equal(m2d.animationMode, "all_default");
    assert.equal(readGltfRaw(m2d.glb).gltf.animations.length, 0, `${id}_2d.glb harus 0 animasi`);
    assert.ok(readGltfRaw(m2d.animationLibrary).gltf.animations.length >= 2, `${id}_2d_anims.glb harus punya animasi`);
  }
});

test("Naoki original Meshy keeps its scan, PBR textures and attached fingers", () => {
  const {gltf, floats, accessorBytes} = readGltfRaw("/project/showcase/characters/naoki/naoki_remesh.glb");
  const body = gltf.nodes.find(n => n.name === "NaokiMeshyBody");
  const primitive = gltf.meshes[body.mesh].primitives[0];
  assert.equal(gltf.accessors[primitive.indices].count, 31152);
  const mat = gltf.materials[primitive.material];
  const maps = [mat.normalTexture, mat.pbrMetallicRoughness.baseColorTexture,
    mat.pbrMetallicRoughness.metallicRoughnessTexture];
  assert.equal(new Set(maps.map(m => gltf.textures[m.index].extensions.EXT_texture_webp.source)).size, 3);
  const a = primitive.attributes, p = floats(a.POSITION), w = floats(a.WEIGHTS_0);
  const joints = accessorBytes(a.JOINTS_0);
  const bones = gltf.skins[body.skin].joints.map(i => gltf.nodes[i].name);
  for (let i=0; i<p.length/3; i++) {
    const k=i*4;
    assert.ok(Math.abs(1-w[k]-w[k+1]-w[k+2]-w[k+3]) < 1e-5);
    if (p[3*i+1] > 1.01) {
      assert.equal(bones[joints[k]], "Head");
      assert.equal(w[k],1);
    }
    if (Math.abs(p[3*i]) > .39 && p[3*i+1] < .49) {
      assert.match(bones[joints[k+1]], /^Hand\.[LR]$/);
      assert.equal(w[k+1],1);
    }
  }
});

test("Bluey 80 unique expression samples for Popo are pure, valid, and paired with review-bluey-popo.html", async () => {
  const {
    BLUEY_POPO_NEUTRAL,
    BLUEY_POPO_SAMPLES,
    evaluateBlueyPopoSample,
    evaluateBlueyPopoScene,
    evaluateBlueyPopoTransition,
    getBlueyPopoSample,
    sampleBlueyPopoActingEnvelope,
    sampleBlueyPopoTransitionEnvelope,
  } = await import("../engine/bluey_popo_samples.js");

  assert.equal(BLUEY_POPO_SAMPLES.length, 115);
  const ids = new Set(BLUEY_POPO_SAMPLES.map((s) => s.id));
  assert.equal(ids.size, 115);
  const refFiles = new Set(BLUEY_POPO_SAMPLES.map((s) => path.basename(s.refImage)));
  assert.equal(refFiles.size, 115, "all 115 Bluey reference images are distinct");

  const popoMeta = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/characters/popo/popo_showcase_meta.json"), "utf8"));
  const validMouthKeys = new Set(popoMeta.mouthShapes);

  for (const s of BLUEY_POPO_SAMPLES) {
    assert.ok(s.expr && s.gesture && s.moment, `${s.id} missing verbatim fields`);
    const refPath = resolveMount(s.refImage);
    assert.ok(fs.existsSync(refPath), `Missing reference image for ${s.id}: ${refPath}`);

    for (const mouthKey of Object.keys(s.mouth)) {
      assert.ok(validMouthKeys.has(mouthKey), `${s.id} unknown mouth morph ${mouthKey}`);
    }

    const atZero = evaluateBlueyPopoSample(s.id, 0);
    assert.deepEqual(atZero.face, BLUEY_POPO_NEUTRAL.face);
    assert.deepEqual(atZero.mouth, BLUEY_POPO_NEUTRAL.mouth);

    const atHalf = evaluateBlueyPopoSample(s.id, 0.5);
    const atFull = evaluateBlueyPopoSample(s.id, 1);
    assert.equal(getBlueyPopoSample(s.id).id, s.id);
    assert.ok(Number.isFinite(atHalf.face.pupilScale));
    assert.ok(atFull.face.pupilScale >= 0.5 && atFull.face.pupilScale <= 1.7);
  }

  // Transition envelope: quick attack (<0.22), long hold (>0.50 of cycle), non-zero emotional quiver feel
  const attackEnv = sampleBlueyPopoTransitionEnvelope(0.18);
  const holdStart = sampleBlueyPopoTransitionEnvelope(0.25);
  const holdLate = sampleBlueyPopoTransitionEnvelope(0.75);
  assert.equal(attackEnv.phase, "attack");
  assert.equal(holdStart.phase, "hold");
  assert.equal(holdLate.phase, "hold");
  assert.equal(holdLate.holdAmount, 1);

  const cleanHoldA = evaluateBlueyPopoTransition("please_face", 0.45, 0.11);
  const cleanHoldB = evaluateBlueyPopoTransition("please_face", 0.45, 0.145);
  assert.deepEqual(cleanHoldA.bones.Head, cleanHoldB.bones.Head, "quiver is off by default during hold");

  const qA = evaluateBlueyPopoTransition("please_face", 0.45, 0.11, { feel: true });
  const qB = evaluateBlueyPopoTransition("please_face", 0.45, 0.145, { feel: true });
  assert.notDeepEqual(qA.bones.Head, qB.bones.Head, "optional feel quiver should animate Head during hold");

  const { deriveBlueyMouthParams } = await import("../engine/bluey_mouth_canvas.js");
  const laughM = deriveBlueyMouthParams({ Smile: 0.4, Laugh: 0.9, "Jaw Open": 0.8, "Mouth A": 0.55 });
  assert.equal(laughM.mode, "open");
  assert.ok(laughM.showTeeth > 0.5);
  assert.ok(laughM.widthFactor > 0.7);
  const nervousM = deriveBlueyMouthParams({ Smile: 0.85, "Mouth I": 0.78, "Mouth SZ": 0.45, Grin: 0.08 });
  assert.equal(nervousM.mode, "clenched");
  assert.ok(nervousM.clenched > 0.6);
  const panicM = deriveBlueyMouthParams({ "Jaw Open": 0.96, "Mouth A": 0.72, "Mouth O": 0.40, Frown: 0.35 });
  assert.equal(panicM.mode, "open");
  assert.ok(panicM.showTeeth > 0.5, "panicked open mouth must show upper teeth");
  assert.ok(panicM.showLowerTeeth > 0.15, "panicked open mouth shows lower teeth");
  const yawnM = deriveBlueyMouthParams({ "Jaw Open": 0.90, "Mouth O": 0.72, "Mouth A": 0.35 });
  assert.ok(yawnM.showTeeth > 0.5, "yawn open mouth keeps upper teeth visible");

  const { normalizeMouthMorphWeights } = await import("../engine/three_2d_stage.js");
  const solo = normalizeMouthMorphWeights({ "Jaw Open": 1.0, Smile: 0.4 });
  assert.equal(solo["Jaw Open"], 1.0);
  assert.equal(solo.Smile, 0.4);
  const stacked = normalizeMouthMorphWeights({ Laugh: 0.95, "Jaw Open": 0.80, "Mouth A": 0.55, Smile: 0.35 });
  const stackedOpenSum = stacked.Laugh + stacked["Jaw Open"] + stacked["Mouth A"];
  assert.ok(Math.abs(stackedOpenSum - 1.02) < 1e-6, "stacked open mouth morphs normalize to 1.02");
  assert.equal(stacked.Smile, 0.35, "corner Smile stays unscaled");

  // 3.6s 3-phase living scene acting (Sebelum -> Puncak -> Pulih) with Tail.01..04, sub-motion, & blink
  const envSeb = sampleBlueyPopoActingEnvelope(0.10);
  const envPun = sampleBlueyPopoActingEnvelope(0.45);
  const envPul = sampleBlueyPopoActingEnvelope(0.855);
  assert.equal(envSeb.phaseKey, "sebelum");
  assert.equal(envPun.phaseKey, "puncak");
  assert.equal(envPul.phaseKey, "pulih");
  assert.ok(envPul.recBlink > 0.8, "Pulih phase includes natural 2-frame blink");

  for (const s of BLUEY_POPO_SAMPLES) {
    const sc = evaluateBlueyPopoScene(s.id, 0.45, 3.6);
    for (const tb of ["Tail.01", "Tail.02", "Tail.03", "Tail.04"]) {
      assert.ok(Array.isArray(sc.bones[tb]), `${s.id} scene animates ${tb}`);
    }
  }
  const waveA = evaluateBlueyPopoScene("wave_hello", 0.32, 3.6);
  const waveB = evaluateBlueyPopoScene("wave_hello", 0.44, 3.6);
  assert.notDeepEqual(waveA.bones["Forearm.L"], waveB.bones["Forearm.L"], "wave_hello actively waves Forearm.L");
  assert.notDeepEqual(waveA.bones["Tail.01"], waveB.bones["Tail.01"], "wave_hello wags tail dynamically");
  assert.notDeepEqual(waveA.mouth["Jaw Open"], waveB.mouth["Jaw Open"], "wave_hello chats in Puncak");
  const yawnMid = evaluateBlueyPopoScene("yawn_exhausted", 0.45, 3.6);
  assert.ok(yawnMid.mouth["Mouth O"] > 0.6, "yawn_stretch opens wide at peak yawn");
  const waveBlink = evaluateBlueyPopoScene("wave_hello", 0.855, 3.6);
  assert.ok(waveBlink.face.blinkTopL < 0.25, "Pulih blinks naturally on wave_hello recovery");
  const accuseA = evaluateBlueyPopoScene("accuse_point", 0.35, 3.6);
  const accuseB = evaluateBlueyPopoScene("accuse_point", 0.50, 3.6);
  assert.ok(accuseA.hand.Tunjuk > 0.9, "accuse_point points Hand.L index finger");
  assert.notDeepEqual(accuseA.bones["Forearm.L"], accuseB.bones["Forearm.L"], "accuse_point animates pointing jab");
  const snoreA = evaluateBlueyPopoScene("snore_asleep", 0.35, 3.6);
  const snoreB = evaluateBlueyPopoScene("snore_asleep", 0.60, 3.6);
  assert.notEqual(snoreA.mouth["Jaw Open"], snoreB.mouth["Jaw Open"], "snore_asleep breathes open/shut rhythmically");
  const jumpA = evaluateBlueyPopoScene("jump_open_arms", 0.35, 3.6);
  const jumpB = evaluateBlueyPopoScene("jump_open_arms", 0.55, 3.6);
  assert.notDeepEqual(jumpA.bones["Thigh.L"], jumpB.bones["Thigh.L"], "jump_open_arms kicks legs dynamically in air");
  const deadpanBlink = evaluateBlueyPopoScene("poker_deadpan", 0.48, 3.6);
  assert.ok(deadpanBlink.face.blinkTopL < 0.25, "poker_deadpan includes a dry blink during hold");
  const winkPeak = evaluateBlueyPopoScene("awkward_wink_grin", 0.45, 3.6);
  assert.ok(winkPeak.face.blinkTopL < 0.15 && winkPeak.face.blinkTopR > 0.85, "awkward_wink_grin keeps left eye shut and right eye open");
  const splatPeak = evaluateBlueyPopoScene("splat_exhausted", 0.45, 3.6);
  assert.ok(splatPeak.bones.Root[0] > 60, "splat_exhausted pitches Root forward into floor splat");
  const squintPeak = evaluateBlueyPopoScene("suspicious_glare", 0.45, 3.6);
  assert.ok(squintPeak.face.blinkTopL < 0.5 && squintPeak.face.blinkBotL < 0.5, "suspicious_glare pinches both top and bottom lids");
  const snarlA = evaluateBlueyPopoScene("snarl_growl", 0.35, 3.6);
  const snarlB = evaluateBlueyPopoScene("snarl_growl", 0.55, 3.6);
  assert.ok(snarlA.mouth.Snarl > 0.65, "snarl_growl drives Popo Snarl morph strongly");
  assert.notEqual(snarlA.mouth.Snarl, snarlB.mouth.Snarl, "snarl_growl modulates growl intensity across Puncak");
  const hugPeak = evaluateBlueyPopoScene("hug_knees_sad", 0.45, 3.6);
  assert.ok(hugPeak.face.watery >= 0.9, "hug_knees_sad keeps watery tear eye active");
  const creepA = evaluateBlueyPopoScene("four_legs_creep", 0.35, 3.6);
  const creepB = evaluateBlueyPopoScene("four_legs_creep", 0.55, 3.6);
  assert.ok(creepA.bones.Root[0] > 45, "four_legs_creep tilts Root into four-legged stance");
  assert.notDeepEqual(creepA.bones["UpperArm.L"], creepB.bones["UpperArm.L"], "four_legs_creep steps arms cyclically");
  const earTug = evaluateBlueyPopoScene("ear_tug_scared", 0.45, 3.6);
  assert.ok(earTug.bones["Ear.L"][2] < -80, "ear_tug_scared flops ears forward and outward sharply");
  const spitPeak = evaluateBlueyPopoScene("spit_shock_recoil", 0.40, 3.6);
  assert.ok(spitPeak.mouth["Mouth U"] > 0.70, "spit_shock_recoil purses lips sharply with Mouth U");
  const cryShut = evaluateBlueyPopoScene("cry_shut_curl", 0.45, 3.6);
  assert.ok(cryShut.face.blinkTopL < 0.15 && cryShut.face.watery >= 0.85, "cry_shut_curl shuts lids cleanly with watery tear");
  const vSit = evaluateBlueyPopoScene("sit_floor_v_happy", 0.45, 3.6);
  assert.ok(vSit.bones["Thigh.L"][0] < -50 && vSit.bones["Thigh.R"][0] < -50, "sit_floor_v_happy bends both legs forward into floor sit");
  const lieSulk = evaluateBlueyPopoScene("lie_awake_sulking", 0.45, 3.6);
  assert.ok(lieSulk.bones.Root[0] > 60 && lieSulk.face.blinkTopL > 0.3, "lie_awake_sulking lies belly-down with heavy open eyes");
  const chewA = evaluateBlueyPopoScene("puffed_cheeks_chew", 0.35, 3.6);
  const chewB = evaluateBlueyPopoScene("puffed_cheeks_chew", 0.55, 3.6);
  assert.notEqual(chewA.mouth["Mouth MBP"], chewB.mouth["Mouth MBP"], "puffed_cheeks_chew animates munching lips");

  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/review-bluey-popo.html"), "utf8");
  assert.match(page, /<script type="importmap">/);
  assert.match(page, /three_2d_stage\.js/);
  assert.match(page, /bluey_popo_samples\.js/);
  assert.match(page, /evaluateBlueyPopoScene/);
  assert.match(page, /popo_showcase_meta\.json/);
  assert.match(page, /id="sampleStrip"/);
  assert.match(page, /id="rngScenePhase"/);
  assert.match(page, /id="stageCanvas"/);
  assert.match(page, /id="btnSnap"/);
  assert.match(page, /id="chkFeel"/);
});

test("showcase character strip supports arrows, visible scrollbar, wheel, and drag scrolling", () => {
  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(page, /class="char-strip-wrap"/);
  assert.match(page, /id="charPrev"/);
  assert.match(page, /id="charNext"/);
  assert.match(page, /id="charStrip"/);
  assert.doesNotMatch(page, /\.char-strip\s*\{[^}]*scrollbar-width:\s*none/);
  assert.match(page, /function enableHorizontalScroll/);
  assert.match(page, /enableHorizontalScroll\(\$\("charStrip"\)/);
});

test("showcase motion list uses filtered evaluasi_pilihan.json data and includes Bluey showcase items", async () => {
  const {
    PACK_LABELS,
    filterEvaluatedClips,
    buildBlueyMotionItems,
    buildShowcaseMotionList,
  } = await import("../engine/showcase_catalog.js");
  const { BLUEY_POPO_SAMPLES } = await import("../engine/bluey_popo_samples.js");

  assert.equal(PACK_LABELS.bluey, "Bluey");
  assert.equal(PACK_LABELS.dance, "Dance");
  assert.equal(PACK_LABELS.meshy, "Meshy AI");

  const manifest = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/showcase_all_manifest.json"), "utf8"));
  const evalSel = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/evaluasi_pilihan.json"), "utf8"));
  const naokiEvalSel = JSON.parse(fs.readFileSync(resolveMount("/project/showcase/animations/naoki_evaluasi_pilihan.json"), "utf8"));
  const dropSet = new Set(evalSel.drop || []);

  const haloList = buildShowcaseMotionList({
    manifest,
    evalSelection: evalSel,
    naokiEvalSelection: naokiEvalSel,
    rigType: "halo_cat",
    blueySamples: BLUEY_POPO_SAMPLES,
  });
  const blueyItems = haloList.filter((c) => c.pack === "bluey");
  assert.equal(blueyItems.length, BLUEY_POPO_SAMPLES.length);
  assert.equal(blueyItems.length, 115);
  assert.ok(haloList.some((c) => c.action === "DANCE_192" && c.pack === "dance"));
  assert.equal(haloList.length, 154 + 1 + 115);
  for (const c of haloList) {
    assert.ok(!dropSet.has(c.action), `Dropped clip leaked into Halo showcase list: ${c.action}`);
  }

  // Simulated unfiltered clip should also be stripped when filterEvaluatedClips runs.
  const withDropped = filterEvaluatedClips(
    [...manifest.haloClips, { action: "K200_A01_DudukTegakMenatapKamera", pack: "katalog200", title: "Dropped" }],
    evalSel,
    { rigType: "halo_cat" },
  );
  assert.ok(!withDropped.some((c) => c.action === "K200_A01_DudukTegakMenatapKamera"));

  // Naoki uses naoki_evaluasi_pilihan.json matching Halo's filtered selection.
  const naokiList = buildShowcaseMotionList({
    manifest,
    evalSelection: evalSel,
    naokiEvalSelection: naokiEvalSel,
    rigType: "naoki_human",
    blueySamples: BLUEY_POPO_SAMPLES,
  });
  assert.equal(naokiList.length, 785);
  assert.equal(naokiList.filter((c) => c.pack === "meshy").length, 648);
  assert.equal(naokiList.filter((c) => c.pack === "mixamo").length, 30);
  assert.equal(naokiList.filter((c) => c.pack === "katalog200").length, 25);
  assert.equal(naokiList.filter((c) => c.pack === "mesh2motion").length, 0);
  assert.equal(naokiList.filter((c) => c.pack === "actorcore").length, 10);
  assert.ok(!naokiList.some((c) => c.action === "AN_Popo_47_point"));
  assert.ok(!naokiList.some((c) => c.action.startsWith("MIX_")));
  assert.ok(naokiList.some((c) => c.action === "K200_D11_BerpikirKeras_Naoki"));

  const builtBluey = buildBlueyMotionItems(BLUEY_POPO_SAMPLES);
  assert.equal(builtBluey[0].action, `BLUEY_${BLUEY_POPO_SAMPLES[0].id}`);
  assert.ok(builtBluey.every((b) => b.pack === "bluey" && b.refImage && b.durationSec === 3.6));

  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(page, /\/project\/showcase\/animations\/evaluasi_pilihan\.json/);
  assert.match(page, /\/project\/showcase\/animations\/naoki_evaluasi_pilihan\.json/);
  assert.match(page, /BLUEY_POPO_SAMPLES/);
  assert.match(page, /evaluateBlueyPopoScene/);
  assert.match(page, /buildShowcaseMotionList/);
});

test("clearNaokiArms keeps Naoki hands outside torso/head without altering clear poses and restores cleanly", async () => {
  const { clearNaokiArms } = await import("../engine/naoki_dance.js");
  const { Bone, Vector3 } = await import("../vendor/three/three.module.js");
  const root = new Bone();
  const spine = new Bone(); spine.position.set(0, 0.555, -0.024); root.add(spine);
  const head = new Bone(); head.position.set(0, 0.442, -0.012); spine.add(head);
  const bones = new Map([["Root", { bone: root }], ["Spine", { bone: spine }], ["Head", { bone: head }]]);
  for (const [side, sign] of [["L", 1], ["R", -1]]) {
    const ua = new Bone(); ua.position.set(sign * 0.302, 0.368, -0.05); spine.add(ua);
    const fa = new Bone(); fa.position.set(sign * 0.18, -0.171, 0.02); ua.add(fa);
    const hd = new Bone(); hd.position.set(sign * 0.062, -0.171, 0.024); fa.add(hd);
    bones.set("UpperArm" + side, { bone: ua });
    bones.set("Forearm" + side, { bone: fa });
    bones.set("Hand" + side, { bone: hd });
  }
  root.updateMatrixWorld(true);

  // Wide clear arms are already outside torso/head -> no changes returned.
  assert.equal(clearNaokiArms(bones), null);

  // Inward-angled forearm (like ActorCore walk) puts Hand.L inside wide hoodie torso.
  const faL = bones.get("ForearmL").bone;
  const hdL = bones.get("HandL").bone;
  faL.rotation.z = -1.1;
  root.updateMatrixWorld(true);
  const beforeW = hdL.getWorldPosition(new Vector3());
  assert.ok(beforeW.x < 0.36, `Expected test pose inside torso, got x=${beforeW.x}`);

  const origQ = faL.quaternion.clone();
  const restore = clearNaokiArms(bones);
  assert.equal(typeof restore, "function");
  const afterW = hdL.getWorldPosition(new Vector3());
  assert.ok(Math.hypot(afterW.x / 0.44, afterW.z / 0.36) >= 0.99, `Wrist still inside torso: ${afterW.toArray()}`);

  restore();
  assert.ok(faL.quaternion.equals(origQ));
  const restoredW = hdL.getWorldPosition(new Vector3());
  assert.ok(restoredW.distanceTo(beforeW) < 1e-6);
});

test("evaluateNaokiJahilPerformance warps tongue-out timing snappy and animates Mixamo acting bones seamlessly", async () => {
  const { evaluateNaokiJahilPerformance } = await import("../engine/naoki_jahil.js");
  const start = evaluateNaokiJahilPerformance(0, 4.5);
  const antic = evaluateNaokiJahilPerformance(0.75, 4.5);
  const snapStart = evaluateNaokiJahilPerformance(0.90, 4.5);
  const snapEnd = evaluateNaokiJahilPerformance(1.40, 4.5);
  const peak = evaluateNaokiJahilPerformance(2.1, 4.5);
  const end = evaluateNaokiJahilPerformance(4.5, 4.5);

  assert.equal(start.clipTime, 0);
  assert.ok(snapStart.clipTime <= 1.05);
  assert.ok(snapEnd.clipTime >= 2.83, "Tongue pops out within ~0.50s instead of 1.83s crawl");
  assert.ok(antic.bones["mixamorig:Head"][0] > 0, "Anticipation nods slightly down before pop");
  assert.ok(peak.bones["mixamorig:Head"][0] < 0 && Math.abs(peak.bones["mixamorig:Head"][2]) > 12, "Peak tilts head playfully");
  assert.ok(Math.abs(peak.bones["mixamorig:RightForeArm"][2]) > 50, "Peak raises forearms playfully");
  assert.equal(end.clipTime, 0, "Seamless pull-back to smile at end of loop");
  for (let i = 0; i < 3; i++) {
    assert.ok(Math.abs(start.bones["mixamorig:Head"][i] - end.bones["mixamorig:Head"][i]) < 1e-6);
  }
  assert.ok(fs.existsSync(path.join(REPO_ROOT, "project/showcase/characters/naoki/naoki-senyum-ke-jahil-3d.glb")));
  assert.ok(fs.existsSync(path.join(REPO_ROOT, "project/showcase/characters/naoki/naoki-senyum-ke-jahil-3d.fbx")));
});

test("14 Naoki expressions cover angry, sad, cry, fear, surprise, tongue, and rest cleanly", async () => {
  const { NAOKI_EXPRESSIONS, evaluateNaokiExpressionScene } = await import("../engine/naoki_expressions.js");
  assert.equal(NAOKI_EXPRESSIONS.length, 14);
  for (const id of ["angry", "sad", "cry", "fear", "surprised", "laugh", "starstruck", "shy", "cheeky_tongue", "skeptical", "confused", "sleepy", "dizzy", "pout_sulk"]) {
    const setup = evaluateNaokiExpressionScene(id, 0.05);
    const peak = evaluateNaokiExpressionScene(id, 0.48);
    const recover = evaluateNaokiExpressionScene(id, 0.98);
    assert.ok(peak.envelope.peak > 0.95, `${id} peak`);
    assert.ok(setup.envelope.peak < 0.15 && recover.envelope.peak < 0.15, `${id} settle`);
    assert.ok(Object.keys(peak.bonesHalo).length > 0 && Object.keys(peak.bonesMixamo).length > 0, `${id} bones`);
    assert.ok(Number.isFinite(peak.face.browTilt) && Number.isFinite(peak.face.tongue));
  }
  const page = fs.readFileSync(path.join(REPO_ROOT, "project/showcase/showcase-karakter.html"), "utf8");
  assert.match(page, /id="naokiExprCard"/);
  assert.match(page, /evaluateNaokiExpressionScene/);
});
