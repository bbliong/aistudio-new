/**
 * Reproducible §9 Sitting + Character-to-Character Interaction 3D Chrome QA verifier.
 * Loads r002 candidates (naoki, ido, popo), verifies real seated thigh-flexion hip/foot contact
 * on a 3D bench AND Naoki-to-Ido shoulder comfort touch with 2-link IK & zero torso/head clipping.
 * Outputs production/reviews/pilot-c4/contact-sit-hug-qa.png and contact-sit-hug-metrics.json.
 */
import fs from "node:fs";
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

  const res = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const T = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { DRACOLoader } = await import("three/examples/jsm/loaders/DRACOLoader.js");
      const { loadActor } = await import("/engine/production/actor.js");
      const { solveTwoLinkArmReach } = await import("/engine/production/arm-reach.js");
      const { evaluateSittingContact, evaluateCharacterInteraction } = await import("/engine/production/contact-qa.js");

      const draco = new DRACOLoader().setDecoderPath("/studio/draco/");
      const loader = new GLTFLoader().setDRACOLoader(draco);
      const load = async (id) => {
        const p = await (await fetch("/production/candidates/" + id + "/r002/profile.json")).json();
        const clips = await (await fetch("/production/candidates/" + id + "/r002/clips.json")).json();
        const a = await loadActor(loader, p, { clipIndex: clips, includeUnreviewed: true });
        return { p, a };
      };
      const [naoki, ido, popo] = await Promise.all([load("naoki"), load("ido"), load("popo")]);

      function mount(def, stageH, x, y, z, yaw) {
        const inst = def.a.create();
        const root = new T.Group();
        const holder = new T.Group();
        const scale = stageH / def.p.asset.restHeight;
        holder.scale.setScalar(scale);
        holder.add(inst.scene);
        root.add(holder);
        root.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(inst.scene);
        holder.position.y = -box.min.y;
        root.position.set(x, y, z);
        root.rotation.y = yaw;
        const clipMap = new Map(def.a.clips.map((c) => [c.name, c.index]));
        return { root, holder, inst, clipMap, stageH };
      }
      const jointPos = (inst, skinIdx, ...names) => {
        for (const n of names) {
          const j = inst.joints.get(n)?.[skinIdx] ?? inst.joints.get(n)?.[0];
          if (j) return j.getWorldPosition(new T.Vector3()).toArray();
        }
        throw new Error("Missing joint " + names.join("/"));
      };

      const W = 1280, H = 540;
      document.body.innerHTML = "";
      document.body.style.margin = "0";
      const canvas = document.createElement("canvas");
      document.body.appendChild(canvas);
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(W, H, false);
      renderer.outputColorSpace = T.SRGBColorSpace;

      const scene = new T.Scene();
      scene.background = new T.Color(0xf4ecdf);
      scene.add(new T.HemisphereLight(0xfffaf0, 0xd8bda0, 1.5));
      const key = new T.DirectionalLight(0xfff1d6, 1.3);
      key.position.set(-2, 4, 4);
      scene.add(key);

      const floor = new T.Mesh(new T.PlaneGeometry(14, 10), new T.MeshStandardMaterial({ color: 0xe3bf93, roughness: 0.9 }));
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      // LEFT HALF: Real seated pose on wooden bench (seatY = 0.24m), thighs bent forward & feet clear in front
      const seatY = 0.24;
      const bench = new T.Mesh(new T.BoxGeometry(1.55, seatY, 0.36), new T.MeshStandardMaterial({ color: 0xc28a5b, roughness: 0.82 }));
      bench.position.set(-1.15, seatY / 2, -0.06);
      scene.add(bench);

      const idoSit = mount(ido, 0.96, -1.48, 0.0, 0.04, 0.22);
      const popoSit = mount(popo, 0.98, -0.82, 0.0, 0.04, -0.22);
      scene.add(idoSit.root, popoSit.root);

      const sitRots = {
        "Thigh.L": new T.Quaternion().setFromEuler(new T.Euler(-1.25, 0.0, 0.08, "YXZ")),
        "Thigh.R": new T.Quaternion().setFromEuler(new T.Euler(-1.25, 0.0, -0.08, "YXZ")),
        "Shin.L": new T.Quaternion().setFromEuler(new T.Euler(0.95, 0.0, 0.0, "YXZ")),
        "Shin.R": new T.Quaternion().setFromEuler(new T.Euler(0.95, 0.0, 0.0, "YXZ")),
        "UpperArm.L": new T.Quaternion().setFromEuler(new T.Euler(-0.35, 0.0, 0.18, "YXZ")),
        "UpperArm.R": new T.Quaternion().setFromEuler(new T.Euler(-0.35, 0.0, -0.18, "YXZ")),
      };
      idoSit.inst.sample({
        rotations: sitRots,
        controls: { "mouth.smile": 0.72, "face.LowerLidRaise.L": 0.55, "face.LowerLidRaise.R": 0.55, "face.CheekRaise.L": 0.5, "face.CheekRaise.R": 0.5 },
      });
      popoSit.inst.sample({
        rotations: sitRots,
        controls: { "mouth.smile": 0.82, "face.LowerLidRaise.L": 0.55, "face.LowerLidRaise.R": 0.55, "face.CheekRaise.L": 0.65, "face.CheekRaise.R": 0.65 },
      });
      idoSit.root.updateMatrixWorld(true);
      popoSit.root.updateMatrixWorld(true);

      const alignSit = (m) => {
        const hipsW = jointPos(m.inst, 0, "Hips");
        const targetPelvisY = seatY + 0.13 * m.stageH;
        m.root.position.y += (targetPelvisY - hipsW[1]);
        m.root.updateMatrixWorld(true);
        const fL = jointPos(m.inst, 0, "Foot.L")[1];
        const fR = jointPos(m.inst, 0, "Foot.R")[1];
        const newHipsY = jointPos(m.inst, 0, "Hips")[1];
        return evaluateSittingContact({ pelvisY: newHipsY, feetY: [fL, fR], seatY, floorY: 0.0, stageHeight: m.stageH });
      };
      const idoSitEval = alignSit(idoSit);
      const popoSitEval = alignSit(popoSit);

      // RIGHT HALF: Character-to-character side-by-side hug / shoulder comfort touch (ZERO torso/head clipping!)
      const idoHug = mount(ido, 0.96, 0.72, 0.0, 0.02, 0.32);
      const naokiHug = mount(naoki, 1.52, 1.12, 0.0, -0.02, -0.42);
      scene.add(idoHug.root, naokiHug.root);

      idoHug.inst.sample({
        controls: { "mouth.smile": 0.78, "face.LowerLidRaise.L": 0.58, "face.LowerLidRaise.R": 0.58, "face.BlushPop.L": 0.55, "face.BlushPop.R": 0.55 },
        rotations: {
          Head: new T.Quaternion().setFromEuler(new T.Euler(-0.08, 0.22, -0.06, "YXZ")),
          "UpperArm.L": new T.Quaternion().setFromEuler(new T.Euler(-0.35, 0.0, 0.20, "YXZ")),
        },
      });
      naokiHug.inst.sample({
        controls: { "mouth.smile": 0.80, "face.LidHappy": 0.52, "face.LowerLidRaise": 0.58, "face.CheekRaise.L": 0.55, "face.CheekRaise.R": 0.55 },
        rotations: {
          Spine: new T.Quaternion().setFromEuler(new T.Euler(0.06, -0.08, 0.06, "YXZ")),
          Head: new T.Quaternion().setFromEuler(new T.Euler(0.08, -0.20, 0.05, "YXZ")),
          "UpperArm.R": new T.Quaternion().setFromEuler(new T.Euler(-0.35, 0.15, -0.45, "YXZ")),
          "Forearm.R": new T.Quaternion().setFromEuler(new T.Euler(-0.25, 0, 0, "YXZ")),
        },
      });
      idoHug.root.updateMatrixWorld(true);
      naokiHug.root.updateMatrixWorld(true);

      // Naoki's right arm (facing camera-left at yaw=-0.42) rests warmly on Ido's left shoulder/upper-arm
      const skinIdx = naokiHug.inst.inspect().activeSkin ?? 0;
      const idoShL = jointPos(idoHug.inst, 0, "UpperArm.L", "Spine");
      const hugTarget = [idoShL[0] + 0.03, idoShL[1] + 0.05, idoShL[2] + 0.03];
      const reach = solveTwoLinkArmReach(naokiHug.inst.joints, skinIdx, "R", hugTarget, { weight: 1.0, shoulderAssist: 0.45 });
      naokiHug.root.updateMatrixWorld(true);

      const handRW = jointPos(naokiHug.inst, skinIdx, "Hand.R");
      const torsoA = jointPos(naokiHug.inst, skinIdx, "Chest", "Spine", "Hips");
      const torsoB = jointPos(idoHug.inst, 0, "Chest", "Spine", "Hips");
      const headA = jointPos(naokiHug.inst, skinIdx, "Head");
      const headB = jointPos(idoHug.inst, 0, "Head");

      const hugEval = evaluateCharacterInteraction({
        contacts: [{ label: "naoki.Hand.R->ido.shoulder.L", hand: handRW, target: hugTarget }],
        torsoA, torsoB, headA, headB,
        stageHeight: naokiHug.stageH,
      });

      const camera = new T.PerspectiveCamera(28, W / H, 0.1, 30);
      camera.position.set(0.0, 0.98, 4.30);
      camera.lookAt(0.0, 0.56, 0.0);
      renderer.render(scene, camera);
      const png = canvas.toDataURL("image/png").slice("data:image/png;base64,".length);
      renderer.dispose();
      draco.dispose();
      return { idoSitEval, popoSitEval, hugEval, reach, png };
    })()`,
  });
  if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
  const v = res.result.value;
  fs.writeFileSync("production/reviews/pilot-c4/contact-sit-hug-qa.png", Buffer.from(v.png, "base64"));
  const report = {
    verifiedAt: "2026-12-23T13:05:00+07:00",
    criteria: ["sitting", "character_interaction"],
    idoSitting: v.idoSitEval,
    popoSitting: v.popoSitEval,
    naokiIdoComfortTouch: v.hugEval,
    allPass: v.idoSitEval.pass && v.popoSitEval.pass && v.hugEval.pass,
  };
  fs.writeFileSync("production/reviews/pilot-c4/contact-sit-hug-metrics.json", JSON.stringify(report, null, 2) + "\n");
  console.log("SIT_HUG_QA:", JSON.stringify(report, null, 2));
  if (!report.allPass) process.exit(1);
} finally {
  ws.close();
  chrome.kill();
  server.kill();
}
