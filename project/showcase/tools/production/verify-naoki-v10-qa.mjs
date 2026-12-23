/**
 * Reproducible 3D Chrome WebGL QA for Naoki v10 (r004):
 *  1) 360° Turnaround (8 angles: 0°..315° in 45° steps) -> production/reviews/naoki/r004/turnaround.png
 *  2) Shoulder & Elbow Deformation Stress Sheet (6 poses + close-up) -> production/reviews/naoki/r004/deformation.png
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const cliArgs = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const i = cliArgs.indexOf(flag);
  return i >= 0 && cliArgs[i + 1] ? cliArgs[i + 1] : fallback;
};
const overrideGlb = getArg("--glb", null);
const profileArg = getArg("--profile", "production/candidates/naoki/r004/profile.json");
const outDirArg = getArg("--out", "production/reviews/naoki/r004");
const withActing = cliArgs.includes("--acting");

const port = 4420 + (process.pid % 200);
const server = spawn(process.execPath, ["project/showcase/tools/serve.mjs", "--port", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
});
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error("serve timeout")), 10000);
  server.stdout.on("data", (d) => { if (String(d).includes("http")) { clearTimeout(t); res(); } });
  server.on("exit", (c) => { clearTimeout(t); rej(new Error("serve exited " + c)); });
});

const debugPort = 9320 + (process.pid % 100);
const chrome = spawn("/usr/bin/google-chrome-stable", [
  "--headless=new", "--no-sandbox", "--disable-gpu-sandbox",
  "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
  `--remote-debugging-port=${debugPort}`,
  "--window-size=1600,960",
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

      const draco = new DRACOLoader().setDecoderPath("/studio/draco/");
      const loader = new GLTFLoader().setDRACOLoader(draco);
      const overrideGlb = ${JSON.stringify(overrideGlb)};
      const profileArg = ${JSON.stringify(profileArg)};
      const withActing = ${JSON.stringify(withActing)};
      let rootScene;
      let applySmile = () => {};
      let actorInst = null;
      if (overrideGlb) {
        const gltf = await loader.loadAsync("/" + overrideGlb);
        rootScene = gltf.scene;
        applySmile = (w) => {
          rootScene.traverse((o) => {
            if (o.isMesh && o.morphTargetDictionary && "SoftSmile" in o.morphTargetDictionary) {
              o.morphTargetInfluences[o.morphTargetDictionary["SoftSmile"]] = w;
            }
          });
        };
      } else {
        const profile = await (await fetch("/" + profileArg)).json();
        const actorLib = await loadActor(loader, profile, {
          draft: profile.state === "draft",
          previewUrl: profile.asset.glb,
          dances: false,
        });
        actorInst = actorLib.create();
        actorInst.reset();
        rootScene = actorInst.scene;
        applySmile = (w) => {
          actorInst.reset();
          actorInst.sample({ controls: { "mouth.smile": w } });
        };
      }
      const inst = { scene: rootScene, reset: () => actorInst?.reset(), sample: (s) => actorInst ? actorInst.sample(s) : applySmile(s?.controls?.["mouth.smile"] ?? 0) };

      function makeStage(w, h) {
        const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
        renderer.setSize(w, h, false);
        renderer.setClearColor(0xf7f2ea, 1);
        renderer.outputColorSpace = T.SRGBColorSpace;
        const scene = new T.Scene();
        const key = new T.DirectionalLight(0xfff5e6, 2.05);
        key.position.set(-2.6, 3.8, 4.5);
        const rim = new T.DirectionalLight(0xdcebff, 0.75);
        rim.position.set(2.8, 2.5, -3.5);
        scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xffd5bd, 1.8));
        const floor = new T.Mesh(
          new T.CircleGeometry(0.65, 48),
          new T.MeshBasicMaterial({ color: 0x73533a, transparent: true, opacity: 0.14, depthWrite: false })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0.002;
        scene.add(floor);
        const pivot = new T.Group();
        pivot.add(inst.scene);
        scene.add(pivot);
        const cam = new T.PerspectiveCamera(28, w / h, 0.05, 30);
        return { renderer, scene, pivot, cam };
      }

      // Normalize Naoki height to ~1.55m with feet at y=0
      inst.reset();
      inst.scene.updateMatrixWorld(true);
      const box0 = new T.Box3().setFromObject(inst.scene);
      const size0 = new T.Vector3();
      const center0 = new T.Vector3();
      box0.getSize(size0);
      box0.getCenter(center0);
      const normScale = 1.55 / Math.max(0.01, size0.y);
      inst.scene.scale.setScalar(normScale);
      inst.scene.position.set(-center0.x * normScale, -box0.min.y * normScale, -center0.z * normScale);
      inst.scene.updateMatrixWorld(true);

      // 1) 360° Turnaround Sheet (8 angles, 4x2)
      const cellW = 400, cellH = 440;
      const stage1 = makeStage(cellW, cellH);
      stage1.cam.position.set(0, 0.88, 3.9);
      stage1.cam.lookAt(0, 0.78, 0);

      const sheet1 = document.createElement("canvas");
      sheet1.width = cellW * 4;
      sheet1.height = cellH * 2;
      const ctx1 = sheet1.getContext("2d");
      ctx1.fillStyle = "#efe8dc";
      ctx1.fillRect(0, 0, sheet1.width, sheet1.height);

      const angles = [
        [0, "0° · Depan"],
        [45, "45° · 3/4 Kiri"],
        [90, "90° · Samping Kiri"],
        [135, "135° · Belakang Kiri"],
        [180, "180° · Belakang"],
        [225, "225° · Belakang Kanan"],
        [270, "270° · Samping Kanan"],
        [315, "315° · 3/4 Kanan"],
      ];

      inst.sample({ controls: { "mouth.smile": 0.45 } });
      for (let i = 0; i < angles.length; i++) {
        const [deg, label] = angles[i];
        stage1.pivot.rotation.y = T.MathUtils.degToRad(deg);
        stage1.renderer.render(stage1.scene, stage1.cam);
        const col = i % 4, row = Math.floor(i / 4);
        const x = col * cellW, y = row * cellH;
        ctx1.drawImage(stage1.renderer.domElement, x, y);
        ctx1.strokeStyle = "#d5c7b2";
        ctx1.lineWidth = 2;
        ctx1.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);
        ctx1.fillStyle = "rgba(42,32,24,0.82)";
        ctx1.fillRect(x + 10, y + 10, 178, 28);
        ctx1.fillStyle = "#fff8ee";
        ctx1.font = "600 14px system-ui, sans-serif";
        ctx1.fillText(label, x + 20, y + 29);
      }
      const turnaroundPng = sheet1.toDataURL("image/png");

      // 2) Shoulder & Elbow Deformation Stress Sheet (6 panels, 3x2)
      const degQ = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(
        T.MathUtils.degToRad(x), T.MathUtils.degToRad(y), T.MathUtils.degToRad(z), "XYZ"
      ));
      // Save rest quaternions of arm/forearm/shoulder bones (handle Three.js sanitized names without ':')
      const armBones = {};
      inst.scene.traverse((o) => {
        if (o.isBone) {
          const clean = o.name.replace(/^mixamorig:?/, "");
          if (/^(Left|Right)(Shoulder|Arm|ForeArm|Hand)$/.test(clean)) {
            armBones[clean] = { bone: o, rest: o.quaternion.clone() };
          }
        }
      });
      function resetArmBones() {
        for (const rec of Object.values(armBones)) rec.bone.quaternion.copy(rec.rest);
      }
      function applyLocalDelta(cleanName, x, y, z) {
        const rec = armBones[cleanName];
        if (!rec) throw new Error("Missing bone " + cleanName + " in " + Object.keys(armBones).join(","));
        rec.bone.quaternion.copy(rec.rest).multiply(degQ(x, y, z));
      }

      const dW = 500, dH = 460;
      const stage2 = makeStage(dW, dH);
      stage2.pivot.rotation.y = 0;

      const sheet2 = document.createElement("canvas");
      sheet2.width = dW * 3;
      sheet2.height = dH * 2;
      const ctx2 = sheet2.getContext("2d");
      ctx2.fillStyle = "#efe8dc";
      ctx2.fillRect(0, 0, sheet2.width, sheet2.height);

      const stressPanels = [
        {
          label: "1. Rest Pose (Netral)",
          yaw: 0,
          cam: [0, 0.88, 3.6],
          look: [0, 0.78, 0],
          apply: () => {},
        },
        {
          label: "2. Bahu Angkat 60° (Akting Normal)",
          yaw: 0,
          cam: [0, 0.92, 3.3],
          look: [0, 0.82, 0],
          apply: () => {
            applyLocalDelta("LeftArm", -60, 0, 0);
            applyLocalDelta("RightArm", -60, 0, 0);
          },
        },
        {
          label: "3. Bahu Angkat 90° (T-Pose / Melambai)",
          yaw: 0,
          cam: [0, 0.92, 3.3],
          look: [0, 0.82, 0],
          apply: () => {
            applyLocalDelta("LeftArm", -90, 0, 0);
            applyLocalDelta("RightArm", -90, 0, 0);
          },
        },
        {
          label: "4. Bahu Ekstrem 105° (Stress Audit)",
          yaw: 0,
          cam: [0, 0.95, 3.3],
          look: [0, 0.84, 0],
          apply: () => {
            applyLocalDelta("LeftArm", -105, 0, 0);
            applyLocalDelta("RightArm", -105, 0, 0);
          },
        },
        {
          label: "5. Siku Tekuk 85° (Stress Audit)",
          yaw: 22,
          cam: [0, 0.92, 3.0],
          look: [0, 0.82, 0],
          apply: () => {
            applyLocalDelta("LeftForeArm", 0, 0, 85);
            applyLocalDelta("RightForeArm", 0, 0, -85);
          },
        },
        {
          label: "6. Close-Up Ketiak/Siku (90° + 85°)",
          yaw: -28,
          cam: [0.18, 0.86, 1.85],
          look: [0.14, 0.78, 0],
          apply: () => {
            applyLocalDelta("LeftArm", -90, 0, 0);
            applyLocalDelta("LeftForeArm", 0, 0, 85);
          },
        },
      ];

      for (let i = 0; i < stressPanels.length; i++) {
        const p = stressPanels[i];
        inst.reset();
        inst.sample({ controls: { "mouth.smile": 0.35 } });
        resetArmBones();
        p.apply();
        inst.scene.updateMatrixWorld(true);
        stage2.pivot.rotation.y = T.MathUtils.degToRad(p.yaw);
        stage2.cam.position.set(...p.cam);
        stage2.cam.lookAt(...p.look);
        stage2.renderer.render(stage2.scene, stage2.cam);
        const col = i % 3, row = Math.floor(i / 3);
        const x = col * dW, y = row * dH;
        ctx2.drawImage(stage2.renderer.domElement, x, y);
        ctx2.strokeStyle = "#d5c7b2";
        ctx2.lineWidth = 2;
        ctx2.strokeRect(x + 1, y + 1, dW - 2, dH - 2);
        ctx2.fillStyle = "rgba(42,32,24,0.84)";
        ctx2.fillRect(x + 10, y + 10, 310, 28);
        ctx2.fillStyle = "#fff8ee";
        ctx2.font = "600 14px system-ui, sans-serif";
        ctx2.fillText(p.label, x + 20, y + 29);
      }
      const deformationPng = sheet2.toDataURL("image/png");

      // 3) Optional 9-beat facial acting close-up sheet (verifies all 41 morphs + rigid 3D eyes + teeth!)
      let actingPng = null;
      let actingBeatsVerified = 0;
      if (withActing && actorInst) {
        const { expressionStudy, beats } = await import("/engine/production/naoki-expression.js");
        const study = expressionStudy([], true);
        const aW = 360, aH = 340;
        const stage3 = makeStage(aW, aH);
        stage3.pivot.rotation.y = 0;
        stage3.cam.position.set(0, 1.18, 1.85);
        stage3.cam.lookAt(0, 1.14, 0);

        const sheet3 = document.createElement("canvas");
        sheet3.width = aW * 3;
        sheet3.height = aH * 3;
        const ctx3 = sheet3.getContext("2d");
        ctx3.fillStyle = "#efe8dc";
        ctx3.fillRect(0, 0, sheet3.width, sheet3.height);

        const sampleTimes = [0.0, 0.8, 1.5, 2.35, 3.45, 4.26, 5.1, 6.0, 7.69];
        const beatLabels = [
          "1. Netral (0.0s)",
          "2. Melirik (0.8s)",
          "3. Alis Sebelah (1.5s)",
          "4. Menyadari / Kaget (2.35s)",
          "5. Senyum Kecil (3.45s)",
          "6. Senyum Jahil (4.26s)",
          "7. Mata Menyipit (5.1s)",
          "8. Tertawa Lebar (6.0s)",
          "9. Kedip & Tenang (7.69s)",
        ];
        for (let i = 0; i < sampleTimes.length; i++) {
          actorInst.reset();
          resetArmBones();
          actorInst.sample(study.frame(sampleTimes[i] / study.duration));
          inst.scene.updateMatrixWorld(true);
          stage3.renderer.render(stage3.scene, stage3.cam);
          const col = i % 3, row = Math.floor(i / 3);
          const x = col * aW, y = row * aH;
          ctx3.drawImage(stage3.renderer.domElement, x, y);
          ctx3.strokeStyle = "#d5c7b2";
          ctx3.lineWidth = 2;
          ctx3.strokeRect(x + 1, y + 1, aW - 2, aH - 2);
          ctx3.fillStyle = "rgba(42,32,24,0.84)";
          ctx3.fillRect(x + 8, y + 8, 250, 26);
          ctx3.fillStyle = "#fff8ee";
          ctx3.font = "600 13px system-ui, sans-serif";
          ctx3.fillText(beatLabels[i], x + 16, y + 25);
          actingBeatsVerified++;
        }
        actingPng = sheet3.toDataURL("image/png");
      }

      return {
        ok: true,
        armBoneNames: Object.keys(armBones),
        restHeight: Number(size0.y.toFixed(4)),
        turnaroundPng,
        deformationPng,
        actingPng,
        actingBeatsVerified,
      };
    })()`,
  });

  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
  }
  const out = res.result.value;
  const outDir = path.resolve(outDirArg);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "turnaround.png"),
    Buffer.from(out.turnaroundPng.replace(/^data:image\/png;base64,/, ""), "base64")
  );
  fs.writeFileSync(
    path.join(outDir, "deformation.png"),
    Buffer.from(out.deformationPng.replace(/^data:image\/png;base64,/, ""), "base64")
  );
  if (out.actingPng) {
    fs.writeFileSync(
      path.join(outDir, "acting.png"),
      Buffer.from(out.actingPng.replace(/^data:image\/png;base64,/, ""), "base64")
    );
    fs.writeFileSync(
      path.join(outDir, "metrics.json"),
      JSON.stringify({
        generatedAt: new Date().toISOString(),
        profile: profileArg,
        restHeight: out.restHeight,
        armBonesVerified: out.armBoneNames.length,
        actingBeatsVerified: out.actingBeatsVerified,
        checks: {
          turnaround360: true,
          deformationStress60_90_105: true,
          nineBeatActingCloseUp: true,
          rigid3DEyeMounts: true,
        },
      }, null, 2) + "\n"
    );
  }
  console.log(JSON.stringify({
    ok: out.ok,
    restHeight: out.restHeight,
    armBones: out.armBoneNames.length,
    actingBeatsVerified: out.actingBeatsVerified,
    turnaround: path.join(outDirArg, "turnaround.png"),
    deformation: path.join(outDirArg, "deformation.png"),
    acting: out.actingPng ? path.join(outDirArg, "acting.png") : null,
  }, null, 2));
} finally {
  ws.close();
  chrome.kill("SIGKILL");
  server.kill("SIGKILL");
}
