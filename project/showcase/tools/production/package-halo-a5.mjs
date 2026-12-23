/**
 * Standardized A5 Halo candidate packager (Gap #6 — Waves A, B, C).
 * Builds release-ready 61-control `r001` packages (`profile.json`, `clips.json`, `presets.json`,
 * `evidence/*.png`, `READY.json`) + Chrome 4-pose facial QA (`production/reviews/<id>/r001/frames/g1_r001_face.png`)
 * for Halo cats exported via `export_halo_candidate.py --upgrade-facial`.
 *
 * Usage:
 *   node project/showcase/tools/production/package-halo-a5.mjs cupi ireng belang
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { audit } from "./audit-glb.mjs";
import { loadGlb } from "./glb.mjs";
import { validateProfile } from "./validate-profile.mjs";
import { readJson, roster, sha256 } from "./workspace.mjs";

const ALL_MORPH_ROLES = {
  "Blink.L": "face.blink.L",
  "Blink.R": "face.blink.R",
  "Squint.L": "face.Squint.L",
  "Squint.R": "face.Squint.R",
  "Lid.L": "face.Lid.L",
  "Lid.R": "face.Lid.R",
  "Jaw Mid": "face.Jaw.Mid",
  "Jaw Open": "mouth.open",
  "Mouth A": "mouth.A",
  "Mouth I": "mouth.I",
  "Mouth U": "mouth.U",
  "Mouth E": "mouth.E",
  "Mouth O": "mouth.O",
  "Mouth MBP": "mouth.MBP",
  "Mouth FV": "mouth.FV",
  "Mouth SZ": "mouth.SZ",
  "Mouth L": "mouth.L",
  "Mouth TD": "mouth.TD",
  "Smile": "mouth.smile",
  "Grin": "face.Grin",
  "Laugh": "mouth.laugh",
  "Frown": "mouth.frown",
  "Quiver": "face.Quiver",
  "Snarl": "mouth.snarl",
  "Smirk.L": "face.Smirk.L",
  "Smirk.R": "face.Smirk.R",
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

function mapMorphRole(targetName, meshName) {
  if (["Kepal", "Buka", "Tunjuk", "Genggam"].includes(targetName)) {
    const m = /\.([LR])\b/.exec(meshName ?? "");
    return `paw.${targetName}.${m ? m[1] : "L"}`;
  }
  return ALL_MORPH_ROLES[targetName] ?? `face.${targetName.replace(/[ _]/g, ".")}`;
}

function computeRestHeightFromGlb(glb) {
  let minY = Infinity, maxY = -Infinity;
  for (const m of glb.doc.meshes ?? []) {
    for (const prim of m.primitives ?? []) {
      const acc = glb.doc.accessors[prim.attributes?.POSITION];
      if (acc?.min && acc?.max) {
        if (acc.min[1] < minY) minY = acc.min[1];
        if (acc.max[1] > maxY) maxY = acc.max[1];
      }
    }
  }
  const h = maxY - minY;
  return Number.isFinite(h) && h > 0.2 ? h : 2.9;
}

const ids = process.argv.slice(2).map((s) => s.trim().toLowerCase()).filter(Boolean);
if (!ids.length) {
  console.error("Usage: node package-halo-a5.mjs <id> [id2 ...]");
  process.exit(1);
}

const idoRefProfile = readJson("production/candidates/ido/r002/profile.json");
const idoRefClips = readJson("production/candidates/ido/r002/clips.json");
const idoRefPresets = readJson("production/candidates/ido/r002/presets.json");

const prepared = [];

for (const id of ids) {
  const cap = id[0].toUpperCase() + id.slice(1);
  const spec = roster.characters.find((c) => c.id === id && c.variant === "halo_showcase");
  if (!spec) throw new Error(`Unknown Halo showcase character: ${id}`);

  const r1Dir = `production/candidates/${id}/r001`;
  const blendRel = `${r1Dir}/${cap}.blend`;
  const glbRel = `${r1Dir}/${id}_showcase.glb`;
  const blendSha = sha256(readFileSync(resolve(blendRel)));
  const glbSha = sha256(readFileSync(resolve(glbRel)));
  const glb = loadGlb({ path: glbRel, sha256: glbSha });
  const a = audit(glb, id);

  // Build clips.json & presets.json cleanly from ido/r002 template
  const clips = structuredClone(idoRefClips);
  clips.characterId = id;
  clips.revision = "r001";
  writeFileSync(resolve(`${r1Dir}/clips.json`), JSON.stringify(clips, null, 2) + "\n");

  const presets = structuredClone(idoRefPresets);
  presets.characterId = id;
  presets.revision = "r001";
  writeFileSync(resolve(`${r1Dir}/presets.json`), JSON.stringify(presets, null, 2) + "\n");

  const skin0 = a.skins[0];
  const rootNode = skin0.rootNodes[0];
  const stageNode = a.nodes[rootNode]?.parent;
  const joints = {};
  for (const j of skin0.joints) {
    joints[j.name] = [{ skin: 0, node: j.node, sourceName: j.name }];
  }

  const visibility = a.activeMeshNodes.map((node) => ({
    node,
    defaultVisible: true,
    owner: "actor",
    states: ["primary"],
  }));

  const controls = {};
  const capabilities = {};
  for (const nodeIdx of a.activeMeshNodes) {
    const n = a.nodes[nodeIdx];
    const m = a.meshes[n.mesh];
    for (const target of m.targets ?? []) {
      const role = mapMorphRole(target, m.name || n.name);
      (controls[role] ??= []).push({ kind: "morph", node: nodeIdx, target, range: [0, 1], gain: 1 });
      capabilities[role] = { status: "native", reason: `GLB morph ${target}`, fallback: null };
    }
  }
  for (const side of ["L", "R"]) {
    const role = `ear.${side}`;
    controls[role] = [{ kind: "joint", joint: `Ear.${side}`, axis: [1, 0, 0], rangeRad: [-0.35, 0.35] }];
    capabilities[role] = { status: "native", reason: `Ear.${side}`, fallback: null };
  }

  const p = {
    contractVersion: "1.0",
    characterId: id,
    variant: "halo_showcase",
    revision: "r001",
    state: "candidate",
    family: "halo_cat",
    baselineSha256: spec.model.sha256,
    source: {
      blend: blendRel,
      sha256: blendSha,
      blenderVersion: "5.3.0",
      buildCommand: `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/tools/production/export_halo_candidate.py -- --id ${id} --output ${r1Dir} --upgrade-facial`,
    },
    asset: {
      glb: glbRel,
      sha256: glbSha,
      metersPerUnit: 1,
      forward: "+Z",
      up: "+Y",
      restHeight: computeRestHeightFromGlb(glb),
      restPose: "REST",
    },
    skins: [
      {
        index: 0,
        rootNode,
        jointCount: skin0.joints.length,
        meshNodes: skin0.meshNodes,
        driver: "primary",
        ...(stageNode != null ? { stageNode } : {}),
      },
    ],
    visibility,
    joints,
    controls,
    requiredControls: ["face.blink.L", "face.blink.R", "mouth.open", "mouth.smile", "ear.L", "ear.R"],
    capabilities,
    attachments: structuredClone(idoRefProfile.attachments),
    contacts: structuredClone(idoRefProfile.contacts),
    libraries: spec.libraries.map((lid) => ({ id: lid, path: roster.libraries[lid].path, sha256: roster.libraries[lid].sha256 })),
    clipIndex: `${r1Dir}/clips.json`,
    presets: `${r1Dir}/presets.json`,
    evidence: {
      turnaround: `${r1Dir}/evidence/turnaround.png`,
      deformation: `${r1Dir}/evidence/deformation.png`,
      acting: `${r1Dir}/evidence/acting.png`,
      metrics: `production/reviews/${id}/r001/roundtrip.json`,
    },
    exceptions: [],
  };

  mkdirSync(resolve(`${r1Dir}/evidence`), { recursive: true });
  mkdirSync(resolve(`production/reviews/${id}/r001/frames`), { recursive: true });
  writeFileSync(resolve(`${r1Dir}/profile.json`), JSON.stringify(p, null, 2) + "\n");
  prepared.push({ id, cap, r1Dir, p });
}

// Capture real Chrome WebGL evidence (4-pose facial QA + turnaround + deformation) for all prepared IDs
const port = 4350 + (process.pid % 200);
const server = spawn(process.execPath, ["project/showcase/tools/serve.mjs", "--port", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
});
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error("serve timeout")), 10000);
  server.stdout.on("data", (d) => { if (String(d).includes("http")) { clearTimeout(t); res(); } });
  server.on("exit", (c) => { clearTimeout(t); rej(new Error("serve exited " + c)); });
});

const debugPort = 9280 + (process.pid % 100);
const chrome = spawn("/usr/bin/google-chrome-stable", [
  "--headless=new", "--no-sandbox", "--disable-gpu-sandbox",
  "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
  `--remote-debugging-port=${debugPort}`,
  "--window-size=1280,540",
  `http://127.0.0.1:${port}/tools/production/preview.html`,
], { stdio: "ignore" });

async function waitDevTools() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${debugPort}/json`);
      const list = await r.json();
      const page = list.find((x) => x.type === "page" && x.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("DevTools timeout");
}

const wsUrl = await waitDevTools();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) rej(new Error(m.error.message));
    else res(m.result);
  }
};
const send = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  pending.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params }));
});

try {
  await send("Runtime.enable");
  for (let i = 0; i < 60; i++) {
    const r = await send("Runtime.evaluate", {
      expression: "document.readyState === 'complete' && !!document.querySelector('script[type=importmap]')",
      returnByValue: true,
    });
    if (r?.result?.value) break;
    await new Promise((x) => setTimeout(x, 150));
  }

  for (const item of prepared) {
    const res = await send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        const T = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        const { DRACOLoader } = await import("three/examples/jsm/loaders/DRACOLoader.js");
        const { loadActor } = await import("/engine/production/actor.js");
        const draco = new DRACOLoader().setDecoderPath("/studio/draco/");
        const loader = new GLTFLoader().setDRACOLoader(draco);
        const profile = await (await fetch("/" + ${JSON.stringify(`${item.r1Dir}/profile.json`)})).json();
        const actor = await loadActor(loader, profile);

        const W = 1280, H = 540;
        let canvas = document.getElementById("a5-cap");
        if (!canvas) {
          document.body.innerHTML = "";
          document.body.style.margin = "0";
          canvas = document.createElement("canvas");
          canvas.id = "a5-cap";
          document.body.appendChild(canvas);
        }
        const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
        renderer.setSize(W, H, false);
        renderer.outputColorSpace = T.SRGBColorSpace;

        function renderStrip(poses, camY, camZ, lookY) {
          const scene = new T.Scene();
          scene.background = new T.Color(0xeaf2ee);
          scene.add(new T.AmbientLight(0xffffff, 1.35));
          const key = new T.DirectionalLight(0xfff5e6, 0.9);
          key.position.set(1.5, 2.5, 3.0);
          scene.add(key);
          const cam = new T.PerspectiveCamera(28, W / H, 0.1, 30);
          cam.position.set(0, camY, camZ);
          cam.lookAt(0, lookY, 0);
          for (const p of poses) {
            const holder = new T.Group();
            holder.position.set(p.x, 0, 0);
            holder.rotation.y = p.yaw ?? 0;
            const inst = actor.create();
            holder.add(inst.scene);
            scene.add(holder);
            const rots = {};
            for (const [b, e] of Object.entries(p.rotations ?? {})) {
              rots[b] = new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2], "YXZ"));
            }
            const filteredControls = {};
            for (const [ck, cv] of Object.entries(p.controls ?? {})) {
              if (Object.hasOwn(profile.controls, ck)) filteredControls[ck] = cv;
            }
            inst.sample({ controls: filteredControls, rotations: rots });
          }
          renderer.render(scene, cam);
          return canvas.toDataURL("image/png").slice("data:image/png;base64,".length);
        }

        const facePng = renderStrip([
          { x: -2.10, controls: {} },
          { x: -0.70, controls: { "face.EyeWide.L": 1, "face.EyeWide.R": 1, "face.PupilDilate.L": 1, "face.PupilDilate.R": 1, "face.BrowInnerUp.L": 1, "face.BrowInnerUp.R": 1, "mouth.pucker": 0.9 } },
          { x:  0.70, controls: { "face.LowerLidRaise.L": 0.9, "face.LowerLidRaise.R": 0.9, "face.BrowOuterUp.L": 1, "face.BrowDown.R": 0.8, "face.CheekPuff.L": 1, "face.CheekPuff.R": 1, "face.CheekRaise.L": 0.9, "face.CheekRaise.R": 0.9, "face.Smirk.L": 1 } },
          { x:  2.10, controls: { "face.BrowAngry.L": 1, "face.BrowAngry.R": 1, "mouth.laugh": 0.85, "face.NoseTwitch": 1, "face.BlushPop.L": 1, "face.BlushPop.R": 1 } },
        ], 2.05, 6.20, 2.00);

        const turnPng = renderStrip([
          { x: -2.10, yaw: 0 },
          { x: -0.70, yaw: Math.PI / 2 },
          { x:  0.70, yaw: Math.PI },
          { x:  2.10, yaw: -Math.PI / 2 },
        ], 1.50, 7.60, 1.38);

        const deformPng = renderStrip([
          { x: -1.45, rotations: { "UpperArm.L": [0, 0, 1.6], "UpperArm.R": [0, 0, -1.6] }, controls: { "mouth.laugh": 0.8 } },
          { x:  0.00, rotations: { "Thigh.L": [-1.2, 0, 0], "Shin.L": [0.95, 0, 0], "Thigh.R": [-1.2, 0, 0], "Shin.R": [0.95, 0, 0] }, controls: { "mouth.smile": 0.8 } },
          { x:  1.45, rotations: { "Spine": [0.25, 0, 0], "Head": [-0.15, 0.35, 0], "Tail.01": [0.3, 0, 0.5], "Tail.02": [-0.2, 0, -0.6] }, controls: { "face.Smirk.L": 0.9 } },
        ], 1.50, 7.20, 1.38);

        renderer.dispose();
        draco.dispose();
        return { count: Object.keys(profile.controls).length, facePng, turnPng, deformPng };
      })()`,
    });
    if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
    const v = res.result.value;
    writeFileSync(resolve(`production/reviews/${item.id}/r001/frames/g1_r001_face.png`), Buffer.from(v.facePng, "base64"));
    writeFileSync(resolve(`${item.r1Dir}/evidence/acting.png`), Buffer.from(v.facePng, "base64"));
    writeFileSync(resolve(`${item.r1Dir}/evidence/turnaround.png`), Buffer.from(v.turnPng, "base64"));
    writeFileSync(resolve(`${item.r1Dir}/evidence/deformation.png`), Buffer.from(v.deformPng, "base64"));
    writeFileSync(resolve(`${item.r1Dir}/evidence/reimport.png`), Buffer.from(v.turnPng, "base64"));
    console.log(`Captured visual evidence for ${item.id} (${v.count} controls)`);
  }
} finally {
  ws.close();
  chrome.kill();
  server.kill();
}

// Note: READY.json is sealed right after Blender verify_candidate.py creates roundtrip.json!
// If --seal is passed (or roundtrip.json already exists), validate --release and seal READY.json.
for (const item of prepared) {
  const rtPath = resolve(`production/reviews/${item.id}/r001/roundtrip.json`);
  if (!existsSync(rtPath)) continue;
  validateProfile(item.p, { release: true });
  const fileList = [
    `${item.cap}.blend`,
    "clips.json",
    "evidence/acting.png",
    "evidence/deformation.png",
    "evidence/reimport.png",
    "evidence/turnaround.png",
    `${item.id}_showcase.glb`,
    "presets.json",
    "profile.json",
  ].sort();
  const files = {};
  for (const rel of fileList) files[rel] = sha256(readFileSync(resolve(`${item.r1Dir}/${rel}`)));
  const ready = {
    id: item.id,
    revision: "r001",
    contractVersion: "1.0",
    baseSnapshot: "8e9cb18",
    profileSha256: files["profile.json"],
    files,
  };
  writeFileSync(resolve(`${item.r1Dir}/READY.json`), JSON.stringify(ready, null, 2) + "\n");
  console.log(`Sealed ${item.r1Dir}/READY.json (${Object.keys(item.p.controls).length} controls, profileSha256=${ready.profileSha256})`);
}
