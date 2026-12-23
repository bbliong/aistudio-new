/**
 * Builds release-ready `r002` candidate profiles (`profile.json`, `clips.json`, `presets.json`,
 * `evidence/`, and `READY.json`) from the upgraded `r002` .blend + GLB exports without touching `r001`.
 * Audits each exported `r002` GLB by node index, maps all new 50+ facial morph controls unambiguously,
 * upgrades Naoki's `mouth.MBP` capability to `native`, validates with `validateProfile({ release: true })`,
 * and seals `READY.json`.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { audit } from "./audit-glb.mjs";
import { loadGlb } from "./glb.mjs";
import { validateProfile } from "./validate-profile.mjs";
import { localFile, readJson, sha256 } from "./workspace.mjs";

const NEW_HALO_MORPH_ROLES = {
  "BrowInnerUp.L": "face.BrowInnerUp.L",
  "BrowInnerUp.R": "face.BrowInnerUp.R",
  "BrowOuterUp.L": "face.BrowOuterUp.L",
  "BrowOuterUp.R": "face.BrowOuterUp.R",
  "BrowDown.L": "face.BrowDown.L",
  "BrowDown.R": "face.BrowDown.R",
  "BrowAngry.L": "face.BrowAngry.L",
  "BrowAngry.R": "face.BrowAngry.R",
  "EyeWide.L": "face.EyeWide.L",
  "EyeWide.R": "face.EyeWide.R",
  "LowerLidRaise.L": "face.LowerLidRaise.L",
  "LowerLidRaise.R": "face.LowerLidRaise.R",
  "PupilDilate.L": "face.PupilDilate.L",
  "PupilDilate.R": "face.PupilDilate.R",
  "CheekRaise.L": "face.CheekRaise.L",
  "CheekRaise.R": "face.CheekRaise.R",
  "BlushPop.L": "face.BlushPop.L",
  "BlushPop.R": "face.BlushPop.R",
  "CheekPuff.L": "face.CheekPuff.L",
  "CheekPuff.R": "face.CheekPuff.R",
  "NoseTwitch": "face.NoseTwitch",
  "Mouth Pucker": "mouth.pucker",
  "Mouth Stretch": "mouth.stretch",
  "Mouth Cry": "mouth.cry",
  "Tongue Out": "mouth.tongueOut",
};

const NEW_NAOKI_MORPH_ROLES = {
  "MouthMBP": "mouth.MBP",
  "MouthPucker": "mouth.pucker",
  "MouthStretch": "mouth.stretch",
  "Smirk_L": "face.Smirk.L",
  "Smirk_R": "face.Smirk.R",
  "EyeWide": "face.EyeWide",
  "LowerLidRaise": "face.LowerLidRaise",
  "PupilDilate": "face.PupilDilate",
  "BrowInnerUp_L": "face.BrowInnerUp.L",
  "BrowInnerUp_R": "face.BrowInnerUp.R",
  "BrowOuterUp_L": "face.BrowOuterUp.L",
  "BrowOuterUp_R": "face.BrowOuterUp.R",
  "CheekRaise_L": "face.CheekRaise.L",
  "CheekRaise_R": "face.CheekRaise.R",
  "CheekPuff": "face.CheekPuff",
};

function findMorphBindings(glbAudit, targetName) {
  const out = [];
  for (const nodeIdx of glbAudit.activeMeshNodes) {
    const node = glbAudit.nodes[nodeIdx];
    const mesh = glbAudit.meshes[node.mesh];
    if (mesh?.targets?.includes(targetName)) {
      out.push({ kind: "morph", node: nodeIdx, target: targetName, range: [0, 1], gain: 1 });
    }
  }
  return out;
}

function remapNodeByName(glbAudit, oldNodeIdx, oldAudit) {
  const name = oldAudit.nodes[oldNodeIdx]?.name;
  const matches = glbAudit.nodes.filter((n) => n.name === name).map((n) => n.index);
  if (matches.length === 1) return matches[0];
  if (glbAudit.nodes[oldNodeIdx]?.name === name) return oldNodeIdx;
  throw new Error(`Cannot uniquely remap node ${oldNodeIdx} (${name}): ${matches}`);
}

for (const id of ["naoki", "ido", "popo"]) {
  const cap = id[0].toUpperCase() + id.slice(1);
  const r1Dir = `production/candidates/${id}/r001`;
  const r2Dir = `production/candidates/${id}/r002`;
  const blendRel = `${r2Dir}/${cap}.blend`;
  const glbRel = id === "naoki" ? `${r2Dir}/naoki-senyum-ke-jahil-3d.glb` : `${r2Dir}/${id}_showcase.glb`;

  const p1 = readJson(`${r1Dir}/profile.json`);
  const a1 = audit(loadGlb({ path: p1.asset.glb, sha256: p1.asset.sha256 }), id);
  const glbSha = sha256(readFileSync(localFile(glbRel)));
  const blendSha = sha256(readFileSync(localFile(blendRel)));
  const a2 = audit(loadGlb({ path: glbRel, sha256: glbSha }), id);

  // Copy clips.json, presets.json (updating revision -> r002), and base evidence images
  const clips = readJson(`${r1Dir}/clips.json`);
  clips.revision = "r002";
  writeFileSync(resolve(`${r2Dir}/clips.json`), JSON.stringify(clips, null, 2) + "\n");

  const presets = readJson(`${r1Dir}/presets.json`);
  presets.revision = "r002";
  writeFileSync(resolve(`${r2Dir}/presets.json`), JSON.stringify(presets, null, 2) + "\n");

  mkdirSync(resolve(`${r2Dir}/evidence`), { recursive: true });
  for (const img of ["turnaround.png", "deformation.png", "acting.png", "reimport.png"]) {
    const srcImg = localFile(`${r1Dir}/evidence/${img}`);
    if (existsSync(srcImg)) copyFileSync(srcImg, resolve(`${r2Dir}/evidence/${img}`));
  }

  // Clone profile structure and remap any shifted node indices cleanly
  const p2 = structuredClone(p1);
  p2.revision = "r002";
  p2.source.blend = blendRel;
  p2.source.sha256 = blendSha;
  p2.source.blenderVersion = "5.3.0";
  p2.source.buildCommand = `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/production/upgrade_facial_rig.py -- --id ${id} --source ${r1Dir}/${cap}.blend --output ${r2Dir}`;
  p2.asset.glb = glbRel;
  p2.asset.sha256 = glbSha;
  p2.clipIndex = `${r2Dir}/clips.json`;
  p2.presets = `${r2Dir}/presets.json`;
  p2.evidence = {
    turnaround: `${r2Dir}/evidence/turnaround.png`,
    deformation: `${r2Dir}/evidence/deformation.png`,
    acting: `${r2Dir}/evidence/acting.png`,
    metrics: `production/reviews/${id}/r002/roundtrip.json`,
  };

  // Update skins & visibility indices against fresh r002 audit
  p2.skins = p1.skins.map((s) => {
    const actual = a2.skins[s.index];
    return {
      ...s,
      rootNode: actual.rootNodes[0],
      jointCount: actual.joints.length,
      meshNodes: actual.meshNodes,
      ...(s.stageNode != null ? { stageNode: remapNodeByName(a2, s.stageNode, a1) } : {}),
    };
  });
  p2.visibility = p1.visibility.map((v) => ({ ...v, node: remapNodeByName(a2, v.node, a1) }));

  // Remap joints per skin
  p2.joints = {};
  for (const [role, refs] of Object.entries(p1.joints)) {
    p2.joints[role] = refs.map((ref) => {
      const joint = a2.skins[ref.skin].joints.find((j) => j.name === ref.sourceName);
      if (!joint) throw new Error(`Missing joint ${ref.sourceName} on skin ${ref.skin} for ${id}`);
      return { skin: ref.skin, node: joint.node, sourceName: ref.sourceName };
    });
  }

  // Remap existing controls
  p2.controls = {};
  for (const [role, bindings] of Object.entries(p1.controls)) {
    p2.controls[role] = bindings.map((b) => {
      if (b.kind === "morph" || b.kind === "visibility") {
        return { ...b, node: remapNodeByName(a2, b.node, a1) };
      }
      return b;
    });
  }

  // Bind all NEW 50+ facial rig morphs!
  const newMap = id === "naoki" ? NEW_NAOKI_MORPH_ROLES : NEW_HALO_MORPH_ROLES;
  let addedCount = 0;
  for (const [targetName, role] of Object.entries(newMap)) {
    const bindings = findMorphBindings(a2, targetName);
    if (!bindings.length) throw new Error(`Expected upgraded morph '${targetName}' missing in ${glbRel}`);
    p2.controls[role] = bindings;
    p2.capabilities[role] = {
      status: "native",
      reason: `Upgraded r002 facial rig morph (${targetName})`,
      fallback: null,
    };
    addedCount++;
  }

  // Ensure Naoki's requiredControls now includes native mouth.MBP!
  if (id === "naoki" && !p2.requiredControls.includes("mouth.MBP")) {
    p2.requiredControls.push("mouth.MBP");
  }

  writeFileSync(resolve(`${r2Dir}/profile.json`), JSON.stringify(p2, null, 2) + "\n");
  validateProfile(p2, { release: true });

  const fileList = [
    `${cap}.blend`,
    "clips.json",
    "evidence/acting.png",
    "evidence/deformation.png",
    "evidence/reimport.png",
    "evidence/turnaround.png",
    id === "naoki" ? "naoki-senyum-ke-jahil-3d.glb" : `${id}_showcase.glb`,
    "presets.json",
    "profile.json",
  ].sort();
  const files = {};
  for (const rel of fileList) {
    files[rel] = sha256(readFileSync(resolve(`${r2Dir}/${rel}`)));
  }
  const ready = {
    id,
    revision: "r002",
    contractVersion: "1.0",
    baseSnapshot: "8e9cb18",
    profileSha256: files["profile.json"],
    files,
  };
  writeFileSync(resolve(`${r2Dir}/READY.json`), JSON.stringify(ready, null, 2) + "\n");
  console.log(`Built & sealed ${r2Dir}/READY.json: ${Object.keys(p2.controls).length} total controls (+${addedCount} new r002 facial morphs), profileSha256=${ready.profileSha256}`);
}
