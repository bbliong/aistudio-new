import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Dependency-free Chrome/CDP capture for hosts without Electron or Blender.
// Requires Node 22+, Chrome/Chromium, and FFmpeg for MP4 output.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(root, "..");
const siblingMounts = ["shared", "references", "blender"];
const arg = (flag, fallback) => {
  const i = process.argv.indexOf(flag);
  return i < 0 ? fallback : process.argv[i + 1];
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const mime = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".wav": "audio/wav" };

function chromeBinary() {
  const candidates = [arg("--chrome", process.env.CHROME_BIN), "/opt/google/chrome/chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"];
  const bin = candidates.find((p) => p && fs.existsSync(p));
  if (!bin) throw new Error("Chrome tidak ditemukan. Gunakan --chrome atau CHROME_BIN.");
  return bin;
}

async function connectCdp(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  let sequence = 0;
  const pending = new Map();
  ws.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    const handler = pending.get(message.id);
    if (!handler) return;
    clearTimeout(handler.timer);
    pending.delete(message.id);
    if (message.error) handler.reject(new Error(message.error.message));
    else handler.resolve(message.result);
  });
  ws.addEventListener("close", () => {
    for (const handler of pending.values()) {
      clearTimeout(handler.timer);
      handler.reject(new Error("Chrome terputus saat render."));
    }
    pending.clear();
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 30000);
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  return { call, evaluate, close: () => ws.close() };
}

async function main() {
  const sceneRel = arg("--scene", "scenes/shot03_toycar_natural.json");
  const scene = JSON.parse(fs.readFileSync(path.resolve(root, sceneRel), "utf8"));
  const outDir = path.resolve(root, arg("--out", `out/${scene.id}`));
  const qaOnly = process.argv.includes("--qa-only");
  if (!qaOnly) {
    const result = spawnSync(process.env.FFMPEG_BIN || "ffmpeg", ["-version"], { stdio: "ignore" });
    if (result.status !== 0) throw new Error("FFmpeg tidak ditemukan. Set FFMPEG_BIN atau gunakan --qa-only.");
  }
  const chromeBin = chromeBinary();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "puppet-chrome-"));
  const server = http.createServer((req, res) => {
    let filename, baseDir;
    try {
      const reqRel = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\/+/, "");
      const mount = siblingMounts.find((m) => reqRel === m || reqRel.startsWith(`${m}/`));
      baseDir = mount ? path.join(repoRoot, mount) : root;
      filename = path.resolve(mount ? repoRoot : root, reqRel);
    }
    catch { res.writeHead(400).end(); return; }
    const relative = path.relative(baseDir, filename);
    if (relative.startsWith("..") || path.isAbsolute(relative)) { res.writeHead(403).end(); return; }
    if (!fs.existsSync(filename) && baseDir === root) {
      const pub = path.resolve(root, "public", path.relative(root, filename));
      if (pub.startsWith(root) && fs.existsSync(pub)) filename = pub;
    }
    fs.readFile(filename, (error, data) => {
      if (error) { res.writeHead(404).end(); return; }
      res.writeHead(200, { "Content-Type": mime[path.extname(filename)] || "application/octet-stream" });
      res.end(data);
    });
  });
  let chrome, cdp;
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    chrome = spawn(chromeBin, ["--headless", "--disable-gpu", "--no-sandbox", "--no-first-run",
      "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
    let launchError;
    chrome.on("error", (e) => { launchError = e; });
    const portFile = path.join(profile, "DevToolsActivePort");
    for (let i = 0; !fs.existsSync(portFile); i++) {
      if (launchError) throw launchError;
      if (chrome.exitCode !== null || i >= 300) throw new Error("Chrome gagal memulai headless capture.");
      await pause(50);
    }
    const debugPort = fs.readFileSync(portFile, "utf8").split("\n")[0];
    const target = await (await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: "PUT" })).json();
    cdp = await connectCdp(target.webSocketDebuggerUrl);
    const url = `http://127.0.0.1:${server.address().port}/studio/index.html?headless=1&scene=${encodeURIComponent(sceneRel)}`;
    await cdp.call("Page.navigate", { url });
    let ready = false;
    for (let i = 0; i < 150; i++) {
      ready = await cdp.evaluate("Boolean(window.studioReady)");
      if (ready) break;
      await pause(100);
    }
    if (!ready) throw new Error("Studio tidak selesai memuat.");
    const meta = await cdp.evaluate("window.studioReady");
    const framesDir = path.join(outDir, "frames");
    fs.mkdirSync(framesDir, { recursive: true });
    const frames = qaOnly ? [...new Set([1, ...meta.qaFrames, meta.frameCount])].sort((a, b) => a - b)
      : Array.from({ length: meta.frameCount }, (_, i) => i + 1);
    const writePng = (url, file) => fs.writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const data = await cdp.evaluate(`window.getFrameDataUrl(${(f - 1) / meta.fps})`);
      writePng(data, path.join(framesDir, `f${String(f).padStart(4, "0")}.png`));
      if ((i + 1) % 30 === 0 || i === frames.length - 1) console.log(`[chrome:${meta.id}] ${i + 1}/${frames.length} frames`);
    }
    writePng(await cdp.evaluate(`window.buildContactSheet(${JSON.stringify(meta.qaFrames)})`), path.join(outDir, "contact_sheet.png"));
    if (!qaOnly) {
      const mp4 = path.resolve(root, arg("--mp4", path.join(outDir, `${meta.id}.mp4`)));
      fs.mkdirSync(path.dirname(mp4), { recursive: true });
      const audio = meta.audio
        ? ["-i", path.resolve(root, meta.audio), "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "160k"]
        : [];
      await new Promise((resolve, reject) => {
        const encoder = spawn(process.env.FFMPEG_BIN || "ffmpeg", ["-hide_banner", "-loglevel", "error", "-y",
          "-framerate", String(meta.fps), "-start_number", "1", "-i", path.join(framesDir, "f%04d.png"),
          ...audio, "-t", String(meta.durationSec), "-c:v", "libx264", "-crf", "18",
          "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4], { stdio: "inherit" });
        encoder.once("error", reject);
        encoder.once("close", (code) => code === 0 ? resolve() : reject(new Error(`FFmpeg keluar: ${code}`)));
      });
      console.log(`[chrome] MP4 siap -> ${mp4}`);
    }
    console.log(`[chrome] Contact sheet -> ${path.join(outDir, "contact_sheet.png")}`);
  } finally {
    cdp?.close();
    if (chrome?.pid && chrome.exitCode === null && chrome.signalCode === null) {
      const stopped = new Promise((resolve) => chrome.once("close", resolve));
      chrome.kill("SIGTERM");
      const timer = setTimeout(() => chrome.kill("SIGKILL"), 5000);
      await stopped;
      clearTimeout(timer);
    }
    server.close();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* Chrome child may still flush profile; frames already written */ }
  }
}

main().catch((error) => { console.error(`[chrome:error] ${error.message}`); process.exitCode = 1; });
