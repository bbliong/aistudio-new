import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { flatNaokiExpression } from "../engine/naoki_face.js";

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

const FLAT_META_URL = "/shared/characters/naoki/naoki_2d_flat_meta.json";
const LIVE_META_URL = "/shared/characters/naoki/naoki_2d_meta.json";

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
      assert.equal(fdraco.bufferView, ldraco.bufferView, `${fm.name} draco view berubah`);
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

  // 71 aksi katalog + 5 ekstrem dari manifest, plus Dance v2 asli.
  const manifest = JSON.parse(fs.readFileSync(resolveMount("/shared/animations/halo_clips_manifest.json")));
  const expected = [...manifest.catalog, ...manifest.extreme].map((c) => c.action);
  const animNames = flat.gltf.animations.map((a) => a.name);
  assert.equal(animNames.length, 78);
  assert.ok(animNames.includes(meta.defaultClip));
  const joints = flat.gltf.skins[0].joints;
  const signatures = new Set();
  for (const action of expected) {
    const clip = flat.gltf.animations.find((a) => a.name === action);
    assert.ok(clip, action);
    const animated = new Set();
    const signature = [];
    for (const { target, sampler } of clip.channels) {
      const bone = flat.gltf.nodes[target.node].name;
      assert.ok(joints.includes(target.node), action);
      assert.ok(target.path === "rotation" || (target.path === "translation" && ["Root", "Hips"].includes(bone)), `${action} ${bone}`);
      const times = flat.floats(clip.samplers[sampler].input);
      assert.ok(Math.abs(times.at(-1) * 24 - manifest.catalog.concat(manifest.extreme).find((c) => c.action === action).length) < 1.01, action);
      assert.ok(times.every((t, i) => !i || t > times[i - 1]), action);
      const track = flat.floats(clip.samplers[sampler].output);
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
  assert.deepEqual(naoki.capabilities, { rig: true, fingers: false, eyelids: true, visemes: true, actions71: true, extreme5: true });
  const meta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL), "utf8"));
  const { gltf } = readGltfRaw(meta.glb);
  for (const name of ["Naoki • kepala dan telinga", "Mata.L", "Mata.R", "Kelopak.L", "Kelopak.R"]) {
    const mesh = gltf.meshes.find((m) => m.name === name);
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
      assert.ok(img.name.endsWith("_Flat"), `${mat.name} masih memakai bake bergradasi`);
    }
  }
});

test("Naoki flat drives the 5 extremes and Indonesian visemes through its own mouth rig", () => {
  const meta = JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL), "utf8"));
  const { gltf } = readGltfRaw(meta.glb);
  const names = new Set(gltf.meshes.flatMap((m) => m.extras?.targetNames ?? []));

  for (const mood of ["laugh", "cry", "angry", "fear", "shy"]) {
    const peak = evaluateExtremeWebState(mood, 0.48);
    assert.ok(peak.peak > 0.9);
    for (const key of Object.keys(peak.mouth)) assert.ok(names.has(key), `${mood}: ${key}`);
    assert.ok(gltf.animations.some((a) => a.name === `EX_${mood}`));
  }
  for (const key of Object.keys(sampleIndonesianSpeech("Halo semuanya! Ayo main bola hari ini", 0.4).weights)) {
    assert.ok(meta.mouthShapes.includes(key) || key === "Smile", key);
  }
  // Klip bicara + presentasi untuk mode Bicara & Rig ada di GLB Naoki sendiri.
  assert.ok(gltf.animations.some((a) => a.name === "AN_Popo_43_explain"));
  assert.ok(gltf.animations.some((a) => a.name === "AN_Popo_49_present"));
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
  const stage = fs.readFileSync(path.join(REPO_ROOT, "rig-gambar/engine/three_2d_stage.js"), "utf8");
  const page = fs.readFileSync(path.join(REPO_ROOT, "rig-gambar/showcase-karakter.html"), "utf8");
  assert.match(stage, /loadChain\.then\(run, run\)/);
  assert.match(stage, /for \(const oldRoot of characterRoots\) pivot\.remove\(oldRoot\)/);
  assert.match(page, /if \(seq !== selectSeq\) return/);
});

test("Naoki Meshy shares bind space and animated bones across the complete catalog", () => {
  const mesh = readGltfRaw("/shared/characters/naoki/naoki_meshy.glb");
  const source = readGltfRaw(JSON.parse(fs.readFileSync(resolveMount(FLAT_META_URL))).glb);
  const manifest = JSON.parse(fs.readFileSync(resolveMount("/shared/animations/halo_clips_manifest.json")));
  const names = asset => asset.gltf.skins[0].joints.map(i=>asset.gltf.nodes[i].name);
  const target = names(mesh), original = names(source);
  assert.deepEqual([...target].sort(), [...original].sort());
  const bind = asset => asset.floats(asset.gltf.skins[0].inverseBindMatrices);
  const a = bind(mesh), b = bind(source);
  target.forEach((name,i) => {
    const j = original.indexOf(name);
    for (let k=0; k<16; k++) assert.ok(Math.abs(a[16*i+k]-b[16*j+k]) < .0001, name);
  });
  const attr = mesh.gltf.meshes[0].primitives[0].attributes;
  assert.ok(attr.WEIGHTS_0 != null && attr.JOINTS_0 != null && attr.TEXCOORD_0 != null);
  for (const {action} of [...manifest.catalog,...manifest.extreme,{action:"AN_Naoki_Expressive_192f"}]) {
    const clip = source.gltf.animations.find(x => x.name === action);
    assert.ok(clip?.channels.some(c => source.gltf.skins[0].joints.includes(c.target.node)), action);
  }
});

test("Meshy expression uniforms change at the five emotion peaks and reset", async () => {
  const { attachNaokiActing } = await import("../engine/naoki_meshy.js");
  const mat = { onBeforeCompile() {} };
  const update = attachNaokiActing(mat);
  const shader = { vertexShader:"", fragmentShader:"", uniforms:{} };
  mat.onBeforeCompile(shader);
  const values = () => Object.values(shader.uniforms).flatMap(u=>[...u.value]);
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

test("Naoki Meshy hand morphs leave legs and cuffs untouched", async () => {
  const { attachMeshyHands } = await import("../engine/naoki_meshy.js");
  const { Mesh, BufferGeometry, Float32BufferAttribute } = await import("../vendor/three/three.module.js");
  const geo = new BufferGeometry();
  geo.setAttribute("position",new Float32BufferAttribute([.2,.03,.1,.42,.59,0,.44,.46,.05],3));
  const body = new Mesh(geo);
  attachMeshyHands(body);
  assert.equal(body.morphTargetInfluences.length,4);
  for (const attr of geo.morphAttributes.position) {
    assert.ok(attr.array.slice(0,6).every(x=>x===0));
    assert.notEqual(attr.getY(2),0);
  }
});

test("Meshy feet face forward without changing calf height or crossing the midline", async () => {
  const { alignNaokiFeet } = await import("../engine/naoki_meshy.js");
  const { BufferGeometry, Float32BufferAttribute } = await import("../vendor/three/three.module.js");
  const asset = readGltfRaw("/shared/characters/naoki/naoki_meshy.glb");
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
  const html = fs.readFileSync(path.join(REPO_ROOT, "rig-gambar/showcase-karakter.html"), "utf8");
  const stage = fs.readFileSync(path.join(REPO_ROOT, "rig-gambar/engine/three_2d_stage.js"), "utf8");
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
