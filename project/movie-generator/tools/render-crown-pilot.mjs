/**
 * Headless Chrome + ffmpeg C4 renderer & metrics collector for naoki-crown-pilot.
 * Usage from repo root:
 *   node project/movie-generator/tools/render-crown-pilot.mjs           # QA sheets + metrics + critical frames
 *   node project/movie-generator/tools/render-crown-pilot.mjs --video   # Also render 540f blocking (silent) & acting (+audio) MP4s
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const wantVideo = process.argv.includes("--video");
const metricsOnly = process.argv.includes("--metrics-only");
const useGpu = process.argv.includes("--gpu");
const useVulkan = process.argv.includes("--vulkan");
const skipAudio = process.argv.includes("--skip-audio");
const sizeArg = process.argv.find((a) => /^--size=\d+x\d+$/.test(a));
const [capW, capH] = sizeArg ? sizeArg.slice(7).split("x").map(Number) : [1280, 720];
const outDir = resolve("production/reviews/pilot-c4");
const framesDir = join(outDir, "frames");
mkdirSync(framesDir, { recursive: true });

const scene = JSON.parse(readFileSync("project/movie-generator/scenes/three/naoki-crown-pilot.json", "utf8"));
const qaFrames = [...new Set(scene.cuts.flatMap((c) => c.qaFrames))].sort((a, b) => a - b);

// Ensure synchronized pilot audio exists
if (!skipAudio) {
  execFileSync("node", ["project/movie-generator/tools/generate-pilot-audio.mjs"], { stdio: "inherit" });
}

const port = 4300 + (process.pid % 400);
const debugPort = 9300 + (process.pid % 400);
const chromeBin = process.env.CHROME || (existsSync("/usr/bin/google-chrome-stable") ? "/usr/bin/google-chrome-stable" : "google-chrome");
const srv = spawn("node", ["project/showcase/tools/serve.mjs", "--port", String(port)], { stdio: ["ignore", "pipe", "pipe"] });
await new Promise((r) => setTimeout(r, 1200));

const userDataDir = `/tmp/chrome-c4-${Date.now()}`;
const glFlags = useVulkan
  ? ["--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--enable-webgl", "--ignore-gpu-blocklist", "--disable-gpu-sandbox"]
  : useGpu
    ? ["--use-gl=angle", "--use-angle=egl", "--enable-webgl", "--ignore-gpu-blocklist", "--disable-gpu-sandbox"]
    : ["--enable-unsafe-swiftshader"];
const chrome = spawn(chromeBin, [
  "--headless=new",
  ...glFlags,
  "--no-sandbox",
  "--disable-dev-shm-usage",
  `--remote-debugging-port=${debugPort}`,
  `--window-size=${capW},${capH}`,
  `--user-data-dir=${userDataDir}`,
  `http://127.0.0.1:${port}/project/movie-generator/naoki-crown-pilot.html?capture`,
], { stdio: ["ignore", "pipe", "pipe"] });
chrome.stderr.on("data", (d) => {
  const s = String(d);
  if (/error|fatal|vulkan|egl|gl/i.test(s)) process.stderr.write("[chrome] " + s.slice(0, 240));
});

let ws;
try {
  let target;
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
      target = list.find((t) => t.type === "page");
      if (target) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!target) throw new Error("CDP page target not found");

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let msgId = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.method === "Runtime.exceptionThrown") {
      console.error("BROWSER EXCEPTION:", JSON.stringify(m.params?.exceptionDetails?.exception?.description || m.params));
    }
    if (m.method === "Runtime.consoleAPICalled" && m.params?.type === "error") {
      console.error("BROWSER ERROR:", m.params.args?.map((a) => a.value || a.description).join(" "));
    }
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      if (m.error) rej(new Error(m.error.message));
      else res(m.result);
    }
  };
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++msgId;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expression) => {
    const r = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };

  await cdp("Runtime.enable");
  await cdp("Page.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: capW, height: capH, deviceScaleFactor: 1, mobile: false });

  // Wait for window.__PILOT__.ready
  for (let i = 0; i < 160; i++) {
    if (await evalJs("Boolean(window.__PILOT__ && window.__PILOT__.ready)")) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!(await evalJs("Boolean(window.__PILOT__ && window.__PILOT__.ready)"))) {
    throw new Error("Timed out waiting for naoki-crown-pilot to load");
  }
  console.log("GL RENDERER:", await evalJs("window.__PILOT__.glRenderer"));

  // 1. Collect numerical metrics across all 540 frames + 3x seek determinism
  const metrics = await evalJs("window.__PILOT__.collectMetrics('acting')");
  writeFileSync(join(outDir, "metrics.json"), JSON.stringify(metrics, null, 2) + "\n");
  console.log("Metrics saved:", {
    worstFootHorizPctH: metrics.worstFootHorizPctH,
    worstFootVertPctH: metrics.worstFootVertPctH,
    worstHandToCrownPctH: metrics.worstHandToCrownPctH,
    boundaryJumps: metrics.boundaryJumps,
    seekDeterministic: metrics.seekDeterministic,
    contractChecks: metrics.contractChecks,
  });

  if (metricsOnly) {
    // Also grab critical f395..f399 & f488 frames for instant visual check
    for (const f of [395, 397, 399, 488]) {
      const dataUrl = await evalJs(`(() => {
        window.__PILOT__.seekFrame(${f}, "acting");
        return document.querySelector('#stage').toDataURL("image/png");
      })()`);
      writeFileSync(join(framesDir, `acting_f${String(f).padStart(3, "0")}.png`), Buffer.from(dataUrl.split(",")[1], "base64"));
    }
  } else {

  // Helper to grab canvas frame directly as PNG/JPEG buffer
  async function grabFrame(frameNum, mode, mime = "image/png", quality = 0.92) {
    const dataUrl = await evalJs(`(() => {
      window.__PILOT__.seekFrame(${frameNum}, ${JSON.stringify(mode)});
      return document.querySelector('#stage').toDataURL(${JSON.stringify(mime)}, ${quality});
    })()`);
    return Buffer.from(dataUrl.split(",")[1], "base64");
  }

  // 2. Capture QA frames & assemble contact sheets for BOTH blocking (silent) and acting
  for (const mode of ["blocking", "acting"]) {
    const tmpQa = join("/tmp", `pilot-qa-${mode}-${Date.now()}`);
    mkdirSync(tmpQa, { recursive: true });
    for (let i = 0; i < qaFrames.length; i++) {
      const f = qaFrames[i];
      const png = await grabFrame(f, mode, "image/png");
      writeFileSync(join(tmpQa, `qa_${String(i + 1).padStart(3, "0")}.png`), png);
      // Save critical frames individually into production/reviews/pilot-c4/frames/
      if ((mode === "acting" && [36, 105, 199, 289, 395, 396, 397, 398, 399, 488, 520].includes(f)) ||
          (mode === "blocking" && [36, 105, 199, 289, 397, 488].includes(f))) {
        writeFileSync(join(framesDir, `${mode}_f${String(f).padStart(3, "0")}.png`), png);
      }
    }
    const cols = 4;
    const rows = Math.ceil(qaFrames.length / cols);
    execFileSync("ffmpeg", [
      "-y", "-hide_banner", "-loglevel", "error",
      "-framerate", "1", "-i", join(tmpQa, "qa_%03d.png"),
      "-vf", `scale=480:270,tile=${cols}x${rows}:padding=4:margin=4:color=#261d16`,
      join(outDir, `${mode}-sheet.png`),
    ]);
    rmSync(tmpQa, { recursive: true, force: true });
    console.log(`Built ${mode}-sheet.png (${qaFrames.length} QA frames)`);
  }

  // 3. Render full 18.0s MP4s (silent blocking + acting with synced WAV audio)
  if (wantVideo) {
    for (const mode of ["blocking", "acting"]) {
      const tmpSeq = join("/tmp", `pilot-seq-${mode}-${Date.now()}`);
      mkdirSync(tmpSeq, { recursive: true });
      for (let f = 1; f <= scene.frameCount; f++) {
        const jpg = await grabFrame(f, mode, "image/jpeg", 0.90);
        writeFileSync(join(tmpSeq, `f_${String(f).padStart(4, "0")}.jpg`), jpg);
        if (f % 180 === 0) console.log(`${mode}: ${f}/${scene.frameCount}`);
      }
      const mp4Out = join(outDir, `naoki-crown-pilot-${mode}.mp4`);
      const ffArgs = [
        "-y", "-hide_banner", "-loglevel", "error",
        "-framerate", String(scene.fps),
        "-i", join(tmpSeq, "f_%04d.jpg"),
      ];
      if (mode === "acting") {
        ffArgs.push("-i", resolve(scene.audio), "-c:a", "aac", "-b:a", "128k", "-shortest");
      } else {
        ffArgs.push("-an");
      }
      ffArgs.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-r", String(scene.fps), mp4Out);
      execFileSync("ffmpeg", ffArgs);
      rmSync(tmpSeq, { recursive: true, force: true });
      console.log(`Rendered ${mp4Out}`);
    }
  }
  }
} finally {
  ws?.close();
  chrome.kill("SIGKILL");
  srv.kill("SIGKILL");
  try { rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
