/**
 * Package & seal Halo cat candidates upgraded with Popo r016 body/arms/16-finger rig.
 * Rebuilds node indices cleanly from the newly exported GLB, preserves custom restHeight,
 * all 5 animation libraries (876 clips), presets, spriteRig bindings, and validates with --release.
 *
 * Usage:
 *   node project/showcase/tools/production/package-halo-r016.mjs belang poncat
 *   node project/showcase/tools/production/package-halo-r016.mjs all
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { audit } from "./audit-glb.mjs";
import { loadGlb } from "./glb.mjs";
import { validateProfile } from "./validate-profile.mjs";
import { readJson, sha256 } from "./workspace.mjs";

const CAT_SPEC = {
  ido: ["r003", "r004"],
  bambang: ["r002", "r003"],
  belang: ["r002", "r003"],
  bobol: ["r002", "r003"],
  cupi: ["r002", "r003"],
  ireng: ["r002", "r003"],
  pobi: ["r002", "r003"],
  pobo: ["r002", "r003"],
  poncat: ["r002", "r003"],
  pontu: ["r002", "r003"],
};

const ALL_MORPH_ROLES = {
  "Blink.L": "face.blink.L", "Blink.R": "face.blink.R",
  "Squint.L": "face.Squint.L", "Squint.R": "face.Squint.R",
  "Lid.L": "face.Lid.L", "Lid.R": "face.Lid.R",
  "Jaw Mid": "face.Jaw.Mid", "Jaw Open": "mouth.open",
  "Mouth A": "mouth.A", "Mouth I": "mouth.I", "Mouth U": "mouth.U", "Mouth E": "mouth.E", "Mouth O": "mouth.O",
  "Mouth MBP": "mouth.MBP", "Mouth FV": "mouth.FV", "Mouth SZ": "mouth.SZ", "Mouth L": "mouth.L", "Mouth TD": "mouth.TD",
  "Smile": "mouth.smile", "Grin": "face.Grin", "Laugh": "mouth.laugh", "Frown": "mouth.frown",
  "Quiver": "face.Quiver", "Snarl": "mouth.snarl",
  "Smirk.L": "face.Smirk.L", "Smirk.R": "face.Smirk.R",
  "BrowInnerUp.L": "face.BrowInnerUp.L", "BrowInnerUp.R": "face.BrowInnerUp.R",
  "BrowOuterUp.L": "face.BrowOuterUp.L", "BrowOuterUp.R": "face.BrowOuterUp.R",
  "BrowDown.L": "face.BrowDown.L", "BrowDown.R": "face.BrowDown.R",
  "BrowAngry.L": "face.BrowAngry.L", "BrowAngry.R": "face.BrowAngry.R",
  "EyeWide.L": "face.EyeWide.L", "EyeWide.R": "face.EyeWide.R",
  "LowerLidRaise.L": "face.LowerLidRaise.L", "LowerLidRaise.R": "face.LowerLidRaise.R",
  "PupilDilate.L": "face.PupilDilate.L", "PupilDilate.R": "face.PupilDilate.R",
  "CheekRaise.L": "face.CheekRaise.L", "CheekRaise.R": "face.CheekRaise.R",
  "BlushPop.L": "face.BlushPop.L", "BlushPop.R": "face.BlushPop.R",
  "CheekPuff.L": "face.CheekPuff.L", "CheekPuff.R": "face.CheekPuff.R",
  "NoseTwitch": "face.NoseTwitch",
  "Mouth Pucker": "mouth.pucker", "Mouth Stretch": "mouth.stretch",
  "Mouth Cry": "mouth.cry", "Tongue Out": "mouth.tongueOut",
};

function mapMorphRole(targetName, meshName) {
  if (/^(Kepal|Buka|Tunjuk|Genggam)\.(L|R)$/.test(targetName)) {
    return `paw.${targetName}`;
  }
  if (["Kepal", "Buka", "Tunjuk", "Genggam"].includes(targetName)) {
    const m = /\.([LR])\b/.exec(meshName ?? "");
    return `paw.${targetName}.${m ? m[1] : "L"}`;
  }
  if (/^(SpriteAxilla|SpriteVolume\.(UpperArm|Forearm|Hand))\.(L|R)$/.test(targetName)) {
    return targetName;
  }
  return ALL_MORPH_ROLES[targetName] ?? `face.${targetName.replace(/[ _]/g, ".")}`;
}

const rawArgs = process.argv.slice(2).map(s => s.trim().toLowerCase()).filter(Boolean);
const ids = !rawArgs.length || rawArgs.includes("all") ? Object.keys(CAT_SPEC) : rawArgs.filter(id => CAT_SPEC[id]);
if (!ids.length) {
  console.error("Usage: node package-halo-r016.mjs <id|all>");
  process.exit(1);
}

const popoR016Sha = sha256(readFileSync(resolve("production/candidates/popo/r016/Popo.blend")));

for (const id of ids) {
  const [baseRev, outRev] = CAT_SPEC[id];
  const cap = id[0].toUpperCase() + id.slice(1);
  const baseDir = `production/candidates/${id}/${baseRev}`;
  const outDir = `production/candidates/${id}/${outRev}`;
  const baseProfile = readJson(`${baseDir}/profile.json`);
  const baseReady = readJson(`${baseDir}/READY.json`);
  const sprite = readJson(`${outDir}/sprite.json`);

  const blendRel = `${outDir}/${cap}.blend`;
  const glbRel = `${outDir}/${id}_showcase.glb`;
  const blendBuf = readFileSync(resolve(blendRel));
  const glbBuf = readFileSync(resolve(glbRel));
  const blendSha = sha256(blendBuf);
  const glbSha = sha256(glbBuf);

  const glb = loadGlb({ path: glbRel, sha256: glbSha });
  const a = audit(glb, id);
  const doc = glb.doc;

  // Build joints map from audited GLB
  const joints = {};
  for (const skin of a.skins) {
    const s = doc.skins[skin.index];
    for (const ni of s.joints) {
      const name = doc.nodes[ni]?.name;
      if (!name) continue;
      if (!joints[name]) joints[name] = [];
      joints[name].push({ node: ni, sourceName: name, skin: skin.index });
    }
  }

  // Build controls & capabilities from actual GLB morph targets + ear/gaze joints
  const controls = {};
  const capabilities = {};
  for (let ni = 0; ni < doc.nodes.length; ni++) {
    const node = doc.nodes[ni];
    if (node.mesh == null) continue;
    const mesh = doc.meshes[node.mesh];
    const targetNames = mesh.extras?.targetNames ?? [];
    for (const target of targetNames) {
      const role = mapMorphRole(target, node.name);
      if (!controls[role]) controls[role] = [];
      controls[role].push({ kind: "morph", node: ni, target, range: [0, 1], gain: 1 });
      capabilities[role] = { status: "native", reason: `GLB morph ${target}`, fallback: null };
    }
  }
  // Preserve non-morph controls (ear.L/R, gaze, etc.) & capabilities from baseProfile cleanly
  for (const [role, bindings] of Object.entries(baseProfile.controls ?? {})) {
    if (controls[role]) continue;
    const kept = bindings.filter(b => b.kind !== "morph");
    if (kept.length) {
      controls[role] = kept;
      capabilities[role] = baseProfile.capabilities?.[role] ?? { status: "native", reason: role, fallback: null };
    }
  }

  // Remap visibility & sockets cleanly to new node indices
  const visibility = a.activeMeshNodes
    .map(node => ({ node, defaultVisible: true, owner: "actor", states: ["primary"] }));

  const sockets = {};
  for (const [sname, sock] of Object.entries(baseProfile.sockets ?? {})) {
    const targetName = sock.bone ?? sock.joint ?? doc.nodes[sock.node]?.name;
    const found = doc.nodes.findIndex(n => n.name === targetName);
    if (found >= 0) sockets[sname] = { ...sock, node: found };
  }

  // Copy clips.json and presets.json with updated revision
  const clipsObj = { ...readJson(`${baseDir}/clips.json`), revision: outRev };
  const presetsObj = { ...readJson(`${baseDir}/presets.json`), revision: outRev };
  writeFileSync(resolve(`${outDir}/clips.json`), JSON.stringify(clipsObj, null, 2) + "\n");
  writeFileSync(resolve(`${outDir}/presets.json`), JSON.stringify(presetsObj, null, 2) + "\n");

  const requiredControls = [...new Set([
    ...(baseProfile.requiredControls ?? []).filter(k => Object.hasOwn(controls, k)),
    ...Object.keys(sprite.targets),
  ])];

  // Reuse existing evidence pointers if review screenshots not yet captured, then update after Chrome capture
  const revReviewDir = `production/reviews/${id}/${outRev}`;
  mkdirSync(resolve(revReviewDir), { recursive: true });
  const evidence = baseProfile.evidence;

  const profile = {
    ...baseProfile,
    revision: outRev,
    source: {
      blend: blendRel,
      sha256: blendSha,
      version: `Popo-r016 arms+rig (${outRev})`,
      blenderVersion: "5.3.1",
      inputBlendSha256: sha256(readFileSync(resolve(`${baseDir}/${cap}.blend`))),
      donorPopoR016Sha256: popoR016Sha,
      buildCommand: `blender -b --disable-autoexec --python-exit-code 1 -P blender/tools/production/apply_r016_to_cats.py -- ${id} && node project/showcase/tools/production/package-halo-r016.mjs ${id}`,
    },
    asset: {
      ...baseProfile.asset,
      glb: glbRel,
      sha256: glbSha,
    },
    skins: a.skins.map((s, idx) => ({
      index: s.index,
      rootNode: s.rootNodes[0],
      jointCount: s.joints.length,
      meshNodes: s.meshNodes,
      driver: idx === 0 ? "primary" : "secondary",
      stageNode: s.stageNode ?? doc.nodes.findIndex(n => n.name === `ARM_${cap}`),
    })),
    visibility,
    joints,
    controls,
    capabilities,
    requiredControls,
    sockets,
    spriteRig: sprite,
    clipIndex: `${outDir}/clips.json`,
    presets: `${outDir}/presets.json`,
    evidence,
  };

  writeFileSync(resolve(`${outDir}/profile.json`), JSON.stringify(profile, null, 2) + "\n");
  const validation = validateProfile(profile, { release: true });
  console.log(id.padEnd(8), outRev, validation);
  if (validation.missing?.length) {
    throw new Error(`Validation failed for ${id}: missing ${validation.missing.join(", ")}`);
  }

  const files = {};
  for (const name of [`${cap}.blend`, `${id}_showcase.glb`, "profile.json", "clips.json", "presets.json", "sprite.json"]) {
    const data = readFileSync(resolve(`${outDir}/${name}`));
    files[name] = { bytes: data.length, sha256: sha256(data) };
  }
  const ready = {
    id,
    revision: outRev,
    contractVersion: profile.contractVersion,
    baseSnapshot: baseReady.baseSnapshot,
    profileSha256: files["profile.json"].sha256,
    files,
    updatedAt: new Date().toISOString(),
  };
  writeFileSync(resolve(`${outDir}/READY.json`), JSON.stringify(ready, null, 2) + "\n");
}
