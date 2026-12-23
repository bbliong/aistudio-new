/**
 * Reproducible Chrome 3D visual QA for Blender-retargeted Meshy/Mixamo clips on Halo 54-bone cats (Gap #5).
 * Loads halo_retargeted_anims.glb onto ido & popo r002, plays 4 retargeted clips across Dance/Dialogue/Reaction
 * WITH active r002 facial expressions, and saves production/reviews/pilot-c4/halo-retargeted-qa.png.
 */
import fs from "node:fs";
import crypto from "node:crypto";
import { spawn } from "node:child_process";

const retargetGlb = "project/showcase/animations/halo_retargeted_anims.glb";
const retargetSha = crypto.createHash("sha256").update(fs.readFileSync(retargetGlb)).digest("hex");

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
  "--window-size=1280,520",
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
      const { indexedClips, retargetClip } = await import("/engine/production/indexed-clips.js");

      const draco = new DRACOLoader().setDecoderPath("/studio/draco/");
      const loader = new GLTFLoader().setDRACOLoader(draco);
      const loadCat = async (id) => {
        const profile = await (await fetch("/production/candidates/" + id + "/r002/profile.json")).json();
        // Inject halo_retargeted_anims into runtime profile libraries for QA verification
        const profWithLib = {
          ...profile,
          libraries: [
            ...profile.libraries,
            { id: "halo_retargeted_anims", path: ${JSON.stringify(retargetGlb)}, sha256: ${JSON.stringify(retargetSha)} },
          ],
        };
        const clipIdx = {
          contractVersion: "1.0",
          characterId: id,
          clips: [
            { id: "AN_HaloRetarget_MESHY_Cheer_with_Both_Hands_Up", library: "halo_retargeted_anims", sourceName: "AN_HaloRetarget_MESHY_Cheer_with_Both_Hands_Up", status: "approved", mask: "all", rootMode: "in_place", fbxSource: "project/showcase/animations/naoki_animations_all.fbx" },
            { id: "AN_HaloRetarget_AN_Mixamo_MacarenaDance", library: "halo_retargeted_anims", sourceName: "AN_HaloRetarget_AN_Mixamo_MacarenaDance", status: "approved", mask: "all", rootMode: "in_place", fbxSource: "blender/library/motion-library/mixamo/MacarenaDance.fbx" },
            { id: "AN_HaloRetarget_AN_Mixamo_GangnamStyle", library: "halo_retargeted_anims", sourceName: "AN_HaloRetarget_AN_Mixamo_GangnamStyle", status: "approved", mask: "all", rootMode: "in_place", fbxSource: "blender/library/motion-library/mixamo/GangnamStyle.fbx" },
            { id: "AN_HaloRetarget_MESHY_Talk_with_Hands_Open", library: "halo_retargeted_anims", sourceName: "AN_HaloRetarget_MESHY_Talk_with_Hands_Open", status: "approved", mask: "all", rootMode: "in_place", fbxSource: "project/showcase/animations/naoki_animations_all.fbx" },
          ],
        };
        const actor = await loadActor(loader, profWithLib, { clipIndex: clipIdx });
        return { profile, actor };
      };

      const [ido, popo] = await Promise.all([loadCat("ido"), loadCat("popo")]);
      const W = 1280, H = 520;
      document.body.innerHTML = "";
      document.body.style.margin = "0";
      const canvas = document.createElement("canvas");
      document.body.appendChild(canvas);
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(W, H, false);
      renderer.outputColorSpace = T.SRGBColorSpace;

      const scene = new T.Scene();
      scene.background = new T.Color(0xf1efe7);
      scene.add(new T.HemisphereLight(0xfffaf0, 0xd8c4aa, 1.5));
      const key = new T.DirectionalLight(0xfff3dd, 1.25);
      key.position.set(-2, 4, 4);
      scene.add(key);

      const floor = new T.Mesh(new T.PlaneGeometry(14, 8), new T.MeshStandardMaterial({ color: 0xdec4a0, roughness: 0.92 }));
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      const poses = [
        { cat: popo, x: -1.55, clip: "AN_HaloRetarget_MESHY_Cheer_with_Both_Hands_Up", t: 0.9, controls: { "mouth.laugh": 0.85, "face.LowerLidRaise.L": 0.65, "face.LowerLidRaise.R": 0.65, "face.BlushPop.L": 0.5, "face.BlushPop.R": 0.5 } },
        { cat: ido,  x: -0.52, clip: "AN_HaloRetarget_AN_Mixamo_MacarenaDance", t: 2.2, controls: { "mouth.smile": 0.80, "face.BrowOuterUp.L": 0.6, "face.CheekRaise.L": 0.55, "face.CheekRaise.R": 0.55 } },
        { cat: popo, x:  0.52, clip: "AN_HaloRetarget_AN_Mixamo_GangnamStyle", t: 1.5, controls: { "face.Smirk.L": 0.85, "face.BrowOuterUp.L": 0.75, "face.CheekPuff.L": 0.4, "face.CheekPuff.R": 0.4 } },
        { cat: ido,  x:  1.55, clip: "AN_HaloRetarget_MESHY_Talk_with_Hands_Open", t: 1.1, controls: { "mouth.A": 0.72, "face.EyeWide.L": 0.35, "face.EyeWide.R": 0.35, "face.BrowInnerUp.L": 0.4, "face.BrowInnerUp.R": 0.4 } },
      ];

      const summary = [];
      for (const p of poses) {
        const inst = p.cat.actor.create();
        const clipMap = new Map(p.cat.actor.clips.map((c) => [c.name, c.index]));
        const root = new T.Group();
        const holder = new T.Group();
        const scale = 0.98 / p.cat.profile.asset.restHeight;
        holder.scale.setScalar(scale);
        holder.add(inst.scene);
        root.add(holder);
        root.position.set(p.x, 0, 0);
        scene.add(root);
        inst.sample({ clip: clipMap.get(p.clip), time: p.t, controls: p.controls });
        root.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(inst.scene);
        holder.position.y = -box.min.y;
        root.updateMatrixWorld(true);
        summary.push({ clip: p.clip, minY: Number(new T.Box3().setFromObject(inst.scene).min.y.toFixed(4)) });
      }

      const camera = new T.PerspectiveCamera(26, W / H, 0.1, 30);
      camera.position.set(0.0, 0.85, 4.45);
      camera.lookAt(0.0, 0.50, 0.0);
      renderer.render(scene, camera);
      const png = canvas.toDataURL("image/png").slice("data:image/png;base64,".length);
      renderer.dispose();
      draco.dispose();
      return { summary, png };
    })()`,
  });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  const v = res.result.value;
  fs.writeFileSync("production/reviews/pilot-c4/halo-retargeted-qa.png", Buffer.from(v.png, "base64"));
  console.log("RETARGET_QA:", JSON.stringify(v.summary, null, 2));
} finally {
  ws.close();
  chrome.kill();
  server.kill();
}
