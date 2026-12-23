/**
 * Renders Stage 8 full episode (naoki-imajinasi-v2) visual QA contact sheets, contract audit,
 * and optionally the full 87.7s (2,631-frame) 1280x720 30fps H.264 MP4 with synchronized WAV audio.
 *
 * Usage:
 *   node project/movie-generator/tools/render-episode-v2.mjs --qa-only
 *   node project/movie-generator/tools/render-episode-v2.mjs --mp4 [--width 1280 --height 720]
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const args = process.argv.slice(2);
const qaOnly = args.includes("--qa-only") || !args.includes("--mp4");
const renderMp4 = args.includes("--mp4");
const skipQa = args.includes("--skip-qa");
const requireGpu = args.includes("--require-gpu");
const argVal = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
};
const width = Number(argVal("--width", "1280")) || 1280;
const height = Number(argVal("--height", "720")) || 720;
const shardOut = argVal("--shard-out", "");

const outDir = path.resolve("production/reviews/episode-v2");
fs.mkdirSync(outDir, { recursive: true });

const scene = JSON.parse(fs.readFileSync(path.resolve("project/movie-generator/scenes/three/naoki-imajinasi-v2.json"), "utf8"));
const startFrame = Math.max(1, Number(argVal("--start", "1")) || 1);
const endFrame = Math.min(scene.frameCount, Number(argVal("--end", String(scene.frameCount))) || scene.frameCount);
const port = 4520 + (process.pid % 400);
const server = spawn(process.execPath, ["project/showcase/tools/serve.mjs", "--port", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
});
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error("serve timeout")), 15000);
  server.stdout.on("data", (d) => { if (String(d).includes("http")) { clearTimeout(t); res(); } });
  server.on("exit", (c) => { clearTimeout(t); rej(new Error("serve exited " + c)); });
});
server.stdout.resume();
server.stderr.on("data", (d) => console.error("SERVER_ERR:", String(d)));
server.on("exit", (c, sig) => console.error("SERVER_EXIT:", c, sig));

const chromeBin = process.env.CHROME || process.env.CHROME_BIN || "/usr/bin/google-chrome-stable";
const useVulkan = args.includes("--vulkan");
const useGpu = args.includes("--gpu") || process.env.USE_GPU === "1";
const debugPort = 9420 + (process.pid % 400);
const glFlags = useVulkan
  ? ["--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan", "--enable-webgl", "--ignore-gpu-blocklist"]
  : useGpu
    ? ["--use-gl=angle", "--use-angle=gl-egl", "--enable-unsafe-webgpu", "--enable-webgl", "--ignore-gpu-blocklist", "--disable-gpu-sandbox"]
    : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const chromeArgs = [
  "--headless=new", "--no-sandbox", "--disable-gpu-sandbox", "--disable-dev-shm-usage",
  ...glFlags,
  `--remote-debugging-port=${debugPort}`,
  `--window-size=${width},${height}`,
  `http://127.0.0.1:${port}/project/movie-generator/naoki-episode-v2.html?capture`,
];
const chrome = spawn(chromeBin, chromeArgs, { stdio: "ignore" });

async function waitDevTools() {
  for (let i = 0; i < 80; i++) {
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
let ws;
for (let attempt = 0; attempt < 10; attempt++) {
  try {
    ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    break;
  } catch (err) {
    if (attempt === 9) throw err;
    await new Promise((r) => setTimeout(r, 250));
  }
}
let seq = 0;
const pending = new Map();
let pageFatal = null;
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.method === "Runtime.exceptionThrown") {
    pageFatal = m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text;
    console.error("PAGE_EXCEPTION:", pageFatal);
  } else if (m.method === "Runtime.consoleAPICalled" && m.params?.type === "error") {
    console.error("CONSOLE_ERROR:", m.params.args?.map((a) => a.value ?? a.description).join(" "));
  }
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

async function evalJs(expression) {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) {
    throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  }
  return r.result.value;
}

try {
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });

  // Wait up to 120s for all 12 accepted_asset GLBs + clips to finish loading
  let ready = false;
  let lastStatus = "";
  for (let i = 0; i < 480; i++) {
    if (pageFatal) throw new Error("Page threw exception: " + pageFatal);
    const st = await evalJs("({ ready: !!window.__EPISODE_V2__?.ready, err: window.__EPISODE_V2_ERR__ || null, status: document.querySelector('#status')?.textContent, href: location.href })");
    if (st?.err) throw new Error("Episode player error: " + st.err);
    if (st?.status && st.status !== lastStatus) {
      lastStatus = st.status;
      console.log("STATUS:", lastStatus);
    }
    if (st?.ready) {
      ready = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  if (!ready) throw new Error("Timed out waiting for window.__EPISODE_V2__.ready (last status: " + lastStatus + ")");

  // Log actual WebGL GPU renderer so we verify hardware T4 acceleration
  const glInfo = await evalJs(`(() => {
    const c = document.querySelector("#stage");
    const gl = c?.getContext("webgl2") || c?.getContext("webgl");
    if (!gl) return { renderer: "none" };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
    };
  })()`);
  console.log("WEBGL_BACKEND:", JSON.stringify(glInfo));
  if (requireGpu && /llvmpipe|swiftshader|software/i.test(glInfo.renderer || "")) {
    throw new Error("Hardware GPU required but Chrome fell back to software renderer: " + glInfo.renderer);
  }

  // 1. Run deterministic contract audit + QA contact sheets (unless --skip-qa)
  if (!skipQa) {
    const metrics = await evalJs("window.__EPISODE_V2__.runAudit()");
    fs.writeFileSync(path.join(outDir, "metrics.json"), JSON.stringify(metrics, null, 2) + "\n");
    console.log("AUDIT:", JSON.stringify({ castLoaded: metrics.castLoaded, seekDeterministic: metrics.seekDeterministic, boundaryJumps: metrics.boundaryJumps, allPass: metrics.allPass }));

    // 2. Render 12-frame Episode Overview Contact Sheet (4x3 grid) + S22 6-frame Silent Acting Sheet (3x2 grid)
    async function buildSheet(frames, cols, title, outFile, mode = "acting") {
      const rows = Math.ceil(frames.length / cols);
      const cellW = 426, cellH = 240;
      const dataUrl = await evalJs(`(async () => {
        const frames = ${JSON.stringify(frames)};
        const cols = ${cols}, rows = ${rows}, cellW = ${cellW}, cellH = ${cellH}, headerH = 40;
        const out = document.createElement("canvas");
        out.width = cols * cellW;
        out.height = headerH + rows * cellH;
        const ctx = out.getContext("2d");
        ctx.fillStyle = "#221a14";
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.fillStyle = "#fff7eb";
        ctx.font = "700 18px system-ui, sans-serif";
        ctx.fillText(${JSON.stringify(title)}, 14, 26);
        const src = document.querySelector("#stage");
        for (let i = 0; i < frames.length; i++) {
          const f = frames[i];
          const res = window.__EPISODE_V2__.setFrame(f, ${JSON.stringify(mode)});
          const col = i % cols, row = Math.floor(i / cols);
          const x = col * cellW, y = headerH + row * cellH;
          ctx.drawImage(src, x, y, cellW, cellH);
          ctx.strokeStyle = "#4d3e32";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);
          ctx.fillStyle = "rgba(28,20,14,0.82)";
          ctx.fillRect(x + 6, y + 6, cellW - 12, 24);
          ctx.fillStyle = "#fff7ea";
          ctx.font = "600 12px system-ui, sans-serif";
          ctx.fillText(res.state.cutLabel + " · f" + f + " (" + res.state.time.toFixed(1) + "s)", x + 12, y + 22);
        }
        return out.toDataURL("image/png");
      })()`);
      fs.writeFileSync(path.join(outDir, outFile), Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ""), "base64"));
      console.log("WROTE", path.join("production/reviews/episode-v2", outFile));
    }

    await buildSheet(scene.qaFrames, 4, "Imajinasi Naoki · Stage 8 Full Episode QA (12 Cast · Naoki r005 · 87.7s)", "episode-qa-sheet.png", "acting");

    const s22 = scene.cuts.find((c) => c.id === "S22");
    const s22Frames = [0.2, 1.2, 2.5, 3.6, 4.8, 5.9].map((dt) => Math.round((s22.start + dt) * scene.fps) + 1);
    await buildSheet(s22Frames, 3, "S22 Silent Acting Progression · Ido Left Behind (6.5s · No Dialogue Readability)", "s22-silent-acting.png", "acting");
  }

  // 3. Optional full 2,631-frame (or sharded start..end) MP4 + synchronized audio render
  if (renderMp4 && !qaOnly) {
    const isShard = Boolean(shardOut) || startFrame !== 1 || endFrame !== scene.frameCount;
    const mp4Path = shardOut ? path.resolve(shardOut) : path.join(outDir, "naoki-imajinasi-v2.mp4");
    const audioPath = path.resolve(scene.audio);
    const ffArgs = [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "-framerate", String(scene.fps),
      "-i", "-",
      ...(isShard ? [] : ["-i", audioPath]),
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "19",
      "-pix_fmt", "yuv420p",
      ...(isShard ? ["-an"] : ["-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart"]),
      mp4Path,
    ];
    const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "ignore", "pipe"] });

    let ffErr = "";
    ff.stderr.on("data", (d) => { ffErr += String(d); });
    const ffDone = new Promise((res, rej) => {
      ff.on("exit", (c) => (c === 0 ? res() : rej(new Error("ffmpeg failed " + c + "\n" + ffErr.slice(-800)))));
    });

    // Prepare fast in-browser 2D composite canvas (WebGL stage + S22 vignette + caption pill)
    // Avoids slow Page.captureScreenshot browser compositor readbacks (5-10x faster on GPU!).
    await evalJs(`(() => {
      const comp = document.createElement("canvas");
      comp.width = ${width};
      comp.height = ${height};
      const ctx = comp.getContext("2d");
      const src = document.querySelector("#stage");
      window.__CAPTURE_FRAME__ = (f) => {
        const res = window.__EPISODE_V2__.setFrame(f, "acting");
        ctx.drawImage(src, 0, 0, comp.width, comp.height);
        const vig = res.state.atmosphere?.vignette ?? 0;
        if (vig > 0.01) {
          const g = ctx.createRadialGradient(
            comp.width * 0.5, comp.height * 0.5, comp.height * 0.25,
            comp.width * 0.5, comp.height * 0.5, comp.width * 0.65
          );
          g.addColorStop(0, "rgba(32,24,20,0)");
          g.addColorStop(1, "rgba(32,24,20," + (vig * 0.52).toFixed(3) + ")");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, comp.width, comp.height);
        }
        const cap = res.state.caption || "";
        if (cap) {
          ctx.font = "800 24px system-ui, -apple-system, sans-serif";
          const tw = Math.min(comp.width * 0.84, ctx.measureText(cap).width);
          const padX = 22, pillH = 42;
          const pw = tw + padX * 2;
          const px = (comp.width - pw) * 0.5;
          const py = comp.height - pillH - Math.round(comp.height * 0.045);
          ctx.fillStyle = "rgba(38,24,14,0.82)";
          ctx.beginPath();
          ctx.roundRect(px, py, pw, pillH, 21);
          ctx.fill();
          ctx.fillStyle = "#fff8eb";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(cap, comp.width * 0.5, py + pillH * 0.5 + 1, comp.width * 0.82);
        }
        return comp.toDataURL("image/jpeg", 0.90).slice(23);
      };
      return true;
    })()`);

    const t0 = Date.now();
    const total = endFrame - startFrame + 1;
    const tag = isShard ? `[${startFrame}..${endFrame}] ` : "";
    for (let f = startFrame; f <= endFrame; f++) {
      const b64 = await evalJs(`window.__CAPTURE_FRAME__(${f})`);
      const buf = Buffer.from(b64, "base64");
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once("drain", r));
      }
      const done = f - startFrame + 1;
      if (done % 50 === 0 || f === endFrame) {
        const dt = (Date.now() - t0) / 1000;
        const fpsRate = done / Math.max(0.1, dt);
        const eta = ((total - done) / Math.max(0.1, fpsRate)).toFixed(0);
        console.log(`${tag}MP4 progress: ${done}/${total} (${((done / total) * 100).toFixed(1)}%) · ${fpsRate.toFixed(1)} fps · ${dt.toFixed(1)}s elapsed · ETA ${eta}s`);
      }
    }
    ff.stdin.end();
    await ffDone;
    const szMb = (fs.statSync(mp4Path).size / 1048576).toFixed(2);
    console.log(`RENDERED_MP4: ${mp4Path} (${szMb} MiB)`);
  }
} finally {
  ws.close();
  chrome.kill("SIGKILL");
  server.kill("SIGKILL");
}
