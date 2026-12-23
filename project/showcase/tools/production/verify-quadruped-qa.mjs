/**
 * Reproducible 3D Chrome QA for HALO_QUADRUPED & bipedal <-> quadruped stance transition (Gap #4).
 * Captures a 4-stage side-view strip of Popo r002 transitioning smoothly from bipedal (0%) to
 * full HALO_QUADRUPED (100%) WITH active r002 facial controls (Smirk, BrowOuterUp, CheekRaise, LowerLidRaise).
 * Outputs production/reviews/popo/r002/frames/quadruped-transition-qa.png & quadruped-profile.json.
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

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
  "--window-size=1280,480",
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
      const { buildQuadrupedProfile, evaluateStanceTransition } = await import("/engine/production/stance-transition.js");

      const draco = new DRACOLoader().setDecoderPath("/studio/draco/");
      const loader = new GLTFLoader().setDRACOLoader(draco);
      const profile = await (await fetch("/production/candidates/popo/r002/profile.json")).json();
      const qProfile = buildQuadrupedProfile(profile);
      const actor = await loadActor(loader, profile, { haloClips: ["AN_Popo_06_sway", "AN_Popo_walk", "AN_Popo_run", "AN_Popo_idle", "AN_Popo_sit"] });
      const clipMap = new Map(actor.clips.map((c) => [c.name, c.index]));

      const W = 1280, H = 480;
      document.body.innerHTML = "";
      document.body.style.margin = "0";
      const canvas = document.createElement("canvas");
      document.body.appendChild(canvas);
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(W, H, false);
      renderer.outputColorSpace = T.SRGBColorSpace;

      const scene = new T.Scene();
      scene.background = new T.Color(0xedf4f0);
      scene.add(new T.HemisphereLight(0xfffaf0, 0xd8c8b0, 1.5));
      const key = new T.DirectionalLight(0xfff4e0, 1.2);
      key.position.set(-2, 4, 4);
      scene.add(key);

      const floor = new T.Mesh(new T.PlaneGeometry(14, 8), new T.MeshStandardMaterial({ color: 0xdfccb1, roughness: 0.92 }));
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      const stages = [
        { x: -1.65, u: 0.00, controls: { "mouth.smile": 0.72, "face.LowerLidRaise.L": 0.45, "face.LowerLidRaise.R": 0.45 } },
        { x: -0.55, u: 0.38, controls: { "mouth.smile": 0.55, "face.BrowOuterUp.L": 0.65, "face.EyeWide.L": 0.25, "face.EyeWide.R": 0.25 } },
        { x:  0.55, u: 0.72, controls: { "face.Smirk.L": 0.75, "face.BrowOuterUp.L": 0.80, "face.CheekRaise.L": 0.6, "face.CheekRaise.R": 0.6 } },
        { x:  1.65, u: 1.00, controls: { "face.Smirk.L": 0.90, "face.BrowOuterUp.L": 0.85, "face.LowerLidRaise.L": 0.65, "face.LowerLidRaise.R": 0.65, "face.BlushPop.L": 0.5, "face.BlushPop.R": 0.5 } },
      ];

      const trace = [];
      const stageH = 0.98;
      const scale = stageH / profile.asset.restHeight;

      for (const st of stages) {
        const inst = actor.create();
        const root = new T.Group();
        const holder = new T.Group();
        holder.scale.setScalar(scale);
        holder.add(inst.scene);
        root.add(holder);
        root.position.set(st.x, 0, 0);
        // 3/4 view so both 4-legged silhouette AND facial expression read clearly!
        root.rotation.y = 0.68;
        scene.add(root);

        const tr = evaluateStanceTransition({
          fromStance: "bipedal",
          toStance: "quadruped",
          progress: st.u,
          bipedalClip: "AN_Popo_06_sway",
          quadrupedClip: "AN_Popo_walk",
          bipedalTime: 0.4,
          quadrupedTime: 0.35,
        });
        inst.sample({
          clip: clipMap.get(tr.clip),
          time: tr.time,
          blendClip: clipMap.get(tr.blendClip),
          blendTime: tr.blendTime,
          blendWeight: tr.blendWeight,
          controls: st.controls,
          rotations: {
            Head: new T.Quaternion().setFromEuler(new T.Euler(tr.headCounterPitch, 0.0, 0.0, "YXZ")),
          },
        });
        root.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(inst.scene);
        holder.position.y = -box.min.y;
        root.updateMatrixWorld(true);
        trace.push({ progress: st.u, stance: tr.stance, quadWeight: tr.quadWeight, minY: Number(new T.Box3().setFromObject(inst.scene).min.y.toFixed(4)) });
      }

      const camera = new T.PerspectiveCamera(26, W / H, 0.1, 30);
      camera.position.set(0.0, 0.82, 4.45);
      camera.lookAt(0.0, 0.45, 0.0);
      renderer.render(scene, camera);
      const png = canvas.toDataURL("image/png").slice("data:image/png;base64,".length);
      renderer.dispose();
      draco.dispose();
      return { qProfile, trace, png };
    })()`,
  });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  const v = res.result.value;
  fs.mkdirSync("production/reviews/popo/r002/frames", { recursive: true });
  fs.writeFileSync("production/reviews/popo/r002/frames/quadruped-transition-qa.png", Buffer.from(v.png, "base64"));
  fs.writeFileSync("production/reviews/popo/r002/quadruped-profile.json", JSON.stringify({ ...v.qProfile, verifiedTransitionTrace: v.trace }, null, 2) + "\n");
  console.log("QUADRUPED_QA:", JSON.stringify({ facialControlCount: v.qProfile.facialControlCount, trace: v.trace }, null, 2));
} finally {
  ws.close();
  chrome.kill();
  server.kill();
}
