/**
 * Visual QA & metric curation of 28 priority Naoki v10 (r004) clips for Episode Production (Stage 8).
 * Renders 3 high-res Chrome WebGL contact sheets (each clip shown at 15%, 50%, 82% of duration)
 * and measures per-clip floor clearance, shoulder elevation, and hand-to-head distance.
 *
 * Outputs:
 *   - production/reviews/naoki/r004/curated-clips-a.png (Locomotion, Idle & Transition: 8 clips)
 *   - production/reviews/naoki/r004/curated-clips-b.png (Dialogue, Gestures & Emotion: 10 clips)
 *   - production/reviews/naoki/r004/curated-clips-c.png (Reaction, Comedy, Interaction & Dance: 10 clips)
 *   - production/reviews/naoki/r004/curated-clips-metrics.json
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const CURATED_GROUPS = [
  {
    key: "a",
    title: "Batch A · Locomotion, Idle & Transition (8 clips)",
    clips: [
      "AN_Mixamo_Idle16",
      "AN_Mixamo_Walk",
      "MESHY_Walking",
      "MESHY_Sneaky_Walk_inplace",
      "AN_Mixamo_Jogging",
      "AN_Mixamo_FastRun",
      "MESHY_Running",
      "MESHY_Stand_Up2",
    ],
  },
  {
    key: "b",
    title: "Batch B · Dialogue, Gestures & Emotion (10 clips)",
    clips: [
      "MESHY_Happy_Sway_Standing",
      "MESHY_Stand_and_Chat",
      "MESHY_Talk_with_Hands_Open",
      "MESHY_Talk_with_Right_Hand_Open",
      "MESHY_Talk_with_Left_Hand_on_Hip",
      "AN_Mixamo_Waving2",
      "AN_Mixamo_PointingGesture",
      "AN_Mixamo_Clapping",
      "AN_Mixamo_Cheering2",
      "AN_Mixamo_Shrugging",
    ],
  },
  {
    key: "c",
    title: "Batch C · Reaction, Comedy, Interaction & Dance (10 clips)",
    clips: [
      "MESHY_Look_Around_Dumbfounded",
      "MESHY_Stand_Dodge",
      "MESHY_Confused_Scratch",
      "MESHY_Stand_Wave_and_Sit_Down",
      "MESHY_Sit_Thumbs_Up_Right",
      "AN_Mixamo_VictoryIdle2",
      "MESHY_happy_jump_m",
      "MESHY_Shot_and_Fall_Forward",
      "AN_Mixamo_GangnamStyle",
      "AN_Mixamo_MacarenaDance",
    ],
  },
];

const port = 4470 + (process.pid % 180);
const server = spawn(process.execPath, ["project/showcase/tools/serve.mjs", "--port", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
});
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error("serve timeout")), 10000);
  server.stdout.on("data", (d) => { if (String(d).includes("http")) { clearTimeout(t); res(); } });
  server.on("exit", (c) => { clearTimeout(t); rej(new Error("serve exited " + c)); });
});

const debugPort = 9370 + (process.pid % 100);
const chrome = spawn("/usr/bin/google-chrome-stable", [
  "--headless=new", "--no-sandbox", "--disable-gpu-sandbox",
  "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
  `--remote-debugging-port=${debugPort}`,
  "--window-size=1600,1200",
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

  const res = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const T = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { DRACOLoader } = await import("three/examples/jsm/loaders/DRACOLoader.js");
      const { loadActor } = await import("/engine/production/actor.js");
      const groups = ${JSON.stringify(CURATED_GROUPS)};

      const draco = new DRACOLoader().setDecoderPath("/studio/draco/");
      const loader = new GLTFLoader().setDRACOLoader(draco);
      const profile = await (await fetch("/production/candidates/naoki/r004/profile.json")).json();
      const clipIndex = await (await fetch("/" + profile.clipIndex)).json();
      const actorLib = await loadActor(loader, profile, {
        draft: false,
        clipIndex,
        includeUnreviewed: true,
        dances: true,
      });
      const inst = actorLib.create();
      const byName = new Map(actorLib.clips.map((c) => [c.name, c]));

      const cellW = 240, cellH = 260;
      const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(cellW, cellH, false);
      renderer.setClearColor(0xf6f0e6, 1);
      renderer.outputColorSpace = T.SRGBColorSpace;
      const scene = new T.Scene();
      const key = new T.DirectionalLight(0xfff4e2, 2.05);
      key.position.set(-2.5, 4.0, 4.5);
      const rim = new T.DirectionalLight(0xdcebff, 0.65);
      rim.position.set(2.5, 2.2, -3.5);
      scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xffd5bd, 1.8));
      const floor = new T.Mesh(
        new T.CircleGeometry(0.72, 40),
        new T.MeshBasicMaterial({ color: 0x73533a, transparent: true, opacity: 0.14, depthWrite: false })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.002;
      scene.add(floor);
      const pivot = new T.Group();
      pivot.add(inst.scene);
      scene.add(pivot);
      const cam = new T.PerspectiveCamera(28, cellW / cellH, 0.05, 30);
      cam.position.set(0, 0.92, 4.15);
      cam.lookAt(0, 0.78, 0);

      // Normalize height to 1.55m with feet at y=0
      inst.reset();
      inst.scene.updateMatrixWorld(true);
      const box0 = new T.Box3().setFromObject(inst.scene);
      const sz0 = new T.Vector3(), ctr0 = new T.Vector3();
      box0.getSize(sz0);
      box0.getCenter(ctr0);
      const normScale = 1.55 / Math.max(0.01, sz0.y);
      inst.scene.scale.setScalar(normScale);
      const basePos = new T.Vector3(-ctr0.x * normScale, -box0.min.y * normScale, -ctr0.z * normScale);
      inst.scene.position.copy(basePos);
      inst.scene.updateMatrixWorld(true);

      const getJointWorld = (role) => {
        const arr = inst.joints.get(role);
        if (!arr || !arr[0]) return null;
        const v = new T.Vector3();
        arr[0].getWorldPosition(v);
        return v;
      };

      // Rest arm reference vector (downward along arm)
      const restArmDir = {};
      for (const side of ["L", "R"]) {
        const sh = getJointWorld("UpperArm." + side);
        const el = getJointWorld("Forearm." + side);
        if (sh && el) restArmDir[side] = el.clone().sub(sh).normalize();
      }

      const sheets = {};
      const metrics = [];

      for (const grp of groups) {
        // Layout: 2 clips per row, each clip has 3 frames (15%, 50%, 82%) = 6 cells wide
        const colsPerClip = 3;
        const clipsPerRow = 2;
        const rows = Math.ceil(grp.clips.length / clipsPerRow);
        const headerH = 44;
        const labelH = 26;
        const gap = 8;
        const blockW = cellW * colsPerClip;
        const blockH = cellH + labelH;
        const canvas = document.createElement("canvas");
        canvas.width = clipsPerRow * blockW + (clipsPerRow + 1) * gap;
        canvas.height = headerH + rows * (blockH + gap) + gap;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#e8dfd0";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#2b2119";
        ctx.fillRect(0, 0, canvas.width, headerH);
        ctx.fillStyle = "#fff8ee";
        ctx.font = "700 18px system-ui, sans-serif";
        ctx.fillText("Naoki v10 (r004) · " + grp.title + " · frames 15% / 50% / 82%", 16, 28);

        for (let idx = 0; idx < grp.clips.length; idx++) {
          const name = grp.clips[idx];
          const clip = byName.get(name);
          if (!clip) throw new Error("Missing clip " + name);
          const meta = clipIndex.clips.find((c) => c.sourceName === name);

          const r = Math.floor(idx / clipsPerRow);
          const c = idx % clipsPerRow;
          const bx = gap + c * (blockW + gap);
          const by = headerH + gap + r * (blockH + gap);

          // Sample 9 timestamps for metrics, render 3 keyframes
          let maxArmRaiseDeg = 0;
          let minHandHeadDist = 99;
          let minFootY = 99;
          let maxHipsDrift = 0;
          const restHips = getJointWorld("Hips");
          const sampleFracs = [0.05, 0.15, 0.28, 0.40, 0.50, 0.62, 0.72, 0.82, 0.92];
          for (const f of sampleFracs) {
            inst.reset();
            inst.scene.position.copy(basePos);
            inst.sample({ clip: clip.index, time: f * clip.duration, controls: { "mouth.smile": 0.45 } });
            inst.scene.updateMatrixWorld(true);
            for (const side of ["L", "R"]) {
              const sh = getJointWorld("UpperArm." + side);
              const el = getJointWorld("Forearm." + side);
              if (sh && el && restArmDir[side]) {
                const dir = el.clone().sub(sh).normalize();
                const deg = T.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, dir.dot(restArmDir[side])))));
                if (deg > maxArmRaiseDeg) maxArmRaiseDeg = deg;
              }
              const hd = getJointWorld("Head");
              const hn = getJointWorld("Hand." + side);
              if (hd && hn) {
                const d = hn.distanceTo(hd);
                if (d < minHandHeadDist) minHandHeadDist = d;
              }
              const ft = getJointWorld("Foot." + side);
              if (ft && ft.y < minFootY) minFootY = ft.y;
            }
            const hp = getJointWorld("Hips");
            if (hp && restHips) {
              const drift = Math.hypot(hp.x - restHips.x, hp.z - restHips.z);
              if (drift > maxHipsDrift) maxHipsDrift = drift;
            }
          }

          // Render 3 visual frames (15%, 50%, 82%) with subtle 15 deg 3/4 yaw so depth/armpit is readable
          pivot.rotation.y = T.MathUtils.degToRad(15);
          const renderFracs = [0.15, 0.50, 0.82];
          for (let fi = 0; fi < renderFracs.length; fi++) {
            const f = renderFracs[fi];
            inst.reset();
            inst.scene.position.copy(basePos);
            inst.sample({ clip: clip.index, time: f * clip.duration, controls: { "mouth.smile": 0.45 } });
            inst.scene.updateMatrixWorld(true);
            // Re-center horizontally if root motion walks off-frame so actor stays clearly visible in QA cell
            const hp = getJointWorld("Hips");
            if (hp && restHips) {
              inst.scene.position.x -= (hp.x - restHips.x);
              inst.scene.position.z -= (hp.z - restHips.z);
              inst.scene.updateMatrixWorld(true);
            }
            renderer.render(scene, cam);
            ctx.drawImage(renderer.domElement, bx + fi * cellW, by + labelH);
          }

          // Label bar
          const warnArm = maxArmRaiseDeg >= 60;
          ctx.fillStyle = warnArm ? "#6e3b14" : "#264635";
          ctx.fillRect(bx, by, blockW, labelH);
          ctx.fillStyle = "#fff8ee";
          ctx.font = "600 13px system-ui, sans-serif";
          const tag = (idx + 1) + ". " + name + " (" + clip.duration.toFixed(2) + "s · " + (meta?.category ?? "") + (meta?.adaptArms ? " · adaptArms" : "") + ") · armMax=" + Math.round(maxArmRaiseDeg) + "°";
          ctx.fillText(tag, bx + 8, by + 18);

          ctx.strokeStyle = "#b8ab96";
          ctx.lineWidth = 2;
          ctx.strokeRect(bx, by, blockW, blockH);

          metrics.push({
            batch: grp.key,
            index: idx + 1,
            sourceName: name,
            category: meta?.category ?? "unknown",
            duration: Number(clip.duration.toFixed(2)),
            loop: !!meta?.loop,
            adaptArms: !!meta?.adaptArms,
            maxArmRaiseDeg: Number(maxArmRaiseDeg.toFixed(1)),
            minHandHeadDistM: Number(minHandHeadDist.toFixed(3)),
            minFootYM: Number(minFootY.toFixed(3)),
            maxRootDriftM: Number(maxHipsDrift.toFixed(3)),
            armpitWebRisk: warnArm,
          });
        }
        sheets[grp.key] = canvas.toDataURL("image/png");
      }

      return { ok: true, sheets, metrics };
    })()`,
  });

  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
  }
  const out = res.result.value;
  const outDir = path.resolve("production/reviews/naoki/r004");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [k, dataUrl] of Object.entries(out.sheets)) {
    fs.writeFileSync(
      path.join(outDir, `curated-clips-${k}.png`),
      Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ""), "base64")
    );
  }
  fs.writeFileSync(
    path.join(outDir, "curated-clips-metrics.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), revision: "r004", clipCount: out.metrics.length, clips: out.metrics }, null, 2) + "\n"
  );
  console.log(JSON.stringify({ ok: true, count: out.metrics.length, clips: out.metrics.map((c) => `${c.batch}${c.index}:${c.sourceName}(arm=${c.maxArmRaiseDeg}°,drift=${c.maxRootDriftM}m)`) }, null, 2));
} finally {
  ws.close();
  chrome.kill("SIGKILL");
  server.kill("SIGKILL");
}
