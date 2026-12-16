const { app, BrowserWindow } = require("electron");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const STUDIO_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(STUDIO_ROOT, "..");
const SIBLING_MOUNTS = ["shared", "references", "blender"];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".css": "text/css; charset=utf-8",
};

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return fallback;
}

const sceneRel = getArg("--scene", "scenes/shot02_run_zoom.json").replace(/\\/g, "/");
const outDirArg = getArg("--out", "");
const qaOnly = process.argv.includes("--qa-only");

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const rel = urlPath === "/" ? "studio/index.html" : urlPath.replace(/^\/+/, "");
      const mount = SIBLING_MOUNTS.find((m) => rel === m || rel.startsWith(`${m}/`));
      const baseDir = mount ? path.join(REPO_ROOT, mount) : STUDIO_ROOT;
      let filePath = path.resolve(mount ? REPO_ROOT : STUDIO_ROOT, rel);
      if (!filePath.startsWith(baseDir)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      if (!mount && !fs.existsSync(filePath)) {
        const pub = path.resolve(STUDIO_ROOT, "public", rel);
        if (pub.startsWith(STUDIO_ROOT) && fs.existsSync(pub)) filePath = pub;
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
        res.end(data);
      });
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        server,
        url: `http://127.0.0.1:${addr.port}/studio/index.html?scene=${encodeURIComponent(sceneRel)}&headless=1`,
      });
    });
  });
}

function writeDataUrlPng(dataUrl, destPath) {
  const b64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  fs.writeFileSync(destPath, Buffer.from(b64, "base64"));
}

app.whenReady().then(async () => {
  const { server, url } = await startStaticServer();
  const win = new BrowserWindow({
    show: false,
    width: 1920,
    height: 1080,
    useContentSize: true,
    webPreferences: {
      backgroundThrottling: false,
      contextIsolation: false,
      nodeIntegration: false,
    },
  });

  try {
    await win.loadURL(url);
    const meta = await win.webContents.executeJavaScript("window.studioReady");
    const outDir = outDirArg
      ? path.resolve(STUDIO_ROOT, outDirArg)
      : path.join(STUDIO_ROOT, "out", meta.id);
    const framesDir = path.join(outDir, "frames");
    fs.mkdirSync(framesDir, { recursive: true });

    const qaFrames = Array.isArray(meta.qaFrames) && meta.qaFrames.length > 0
      ? meta.qaFrames
      : [1, meta.frameCount];
    const qaSet = new Set(qaFrames);

    const framesToRender = qaOnly
      ? Array.from(new Set([1, ...qaFrames, meta.frameCount])).sort((a, b) => a - b)
      : Array.from({ length: meta.frameCount }, (_, i) => i + 1);

    const t0 = Date.now();
    for (let idx = 0; idx < framesToRender.length; idx++) {
      const f = framesToRender[idx];
      const t = (f - 1) / meta.fps;
      const dataUrl = await win.webContents.executeJavaScript(`window.getFrameDataUrl(${t})`);
      const framePath = path.join(framesDir, `f${String(f).padStart(4, "0")}.png`);
      writeDataUrlPng(dataUrl, framePath);
      if (qaSet.has(f)) {
        const qaPath = path.join(outDir, `qa_f${String(f).padStart(3, "0")}.png`);
        fs.copyFileSync(framePath, qaPath);
      }
      if ((idx + 1) % 30 === 0 || idx === framesToRender.length - 1) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        console.log(`[capture:${meta.id}] ${idx + 1}/${framesToRender.length} frames (${elapsed}s)`);
      }
    }

    const csUrl = await win.webContents.executeJavaScript(
      `window.buildContactSheet(${JSON.stringify(qaFrames)})`,
    );
    const csPath = path.join(outDir, "contact_sheet.png");
    writeDataUrlPng(csUrl, csPath);
    console.log(`[capture:${meta.id}] Contact sheet -> ${csPath}`);
  } finally {
    win.destroy();
    server.close();
    app.quit();
  }
}).catch((err) => {
  console.error(err);
  process.exit(1);
});
