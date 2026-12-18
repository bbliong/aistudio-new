import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".m4a": "audio/mp4",
  ".webm": "video/webm",
};

function parsePort() {
  const idx = process.argv.indexOf("--port");
  if (idx !== -1 && idx + 1 < process.argv.length) {
    const p = Number(process.argv[idx + 1]);
    if (Number.isFinite(p) && p > 0) return p;
  }
  return 4175;
}

const port = parsePort();
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const isStudioEntry = urlPath === "/" || urlPath === "/demo-popo" || urlPath === "/demo-popo/";
  const isKatalog200 = urlPath === "/katalog200" || urlPath === "/katalog200/";
  const rel = isStudioEntry ? "showcase-karakter.html"
    : isKatalog200 ? "katalog200.html" : urlPath.replace(/^\/+/, "");
  const mount = SIBLING_MOUNTS.find((m) => rel === m || rel.startsWith(`${m}/`));
  const baseRoot = mount ? REPO_ROOT : STUDIO_ROOT;
  let filePath = path.resolve(baseRoot, rel);
  if (!filePath.startsWith(mount ? path.join(REPO_ROOT, mount) : STUDIO_ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  if (!mount && !fs.existsSync(filePath)) {
    const pubCandidate = path.resolve(STUDIO_ROOT, "public", rel);
    if (pubCandidate.startsWith(STUDIO_ROOT) && fs.existsSync(pubCandidate)) {
      filePath = pubCandidate;
    }
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": ext === ".html" ? "no-cache" : ([".png", ".jpg", ".jpeg", ".mp4", ".webm"].includes(ext) ? "public, max-age=86400" : "public, max-age=300"),
    };

    const compressible = [".html", ".js", ".mjs", ".json", ".css"].includes(ext);
    if (compressible && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
      fs.readFile(filePath, (err2, data) => {
        if (err2) { res.writeHead(404); res.end("Not found"); return; }
        const body = zlib.gzipSync(data, { level: 6 });
        res.writeHead(200, { ...headers, "Content-Encoding": "gzip",
          "Content-Length": body.length, Vary: "Accept-Encoding" });
        res.end(req.method === "HEAD" ? undefined : body);
      });
      return;
    }
    const range = req.headers.range;
    const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
    if (m) {
      let start = m[1] ? Number(m[1]) : 0;
      let end = m[2] ? Number(m[2]) : stat.size - 1;
      if (!Number.isFinite(start) || !Number.isFinite(end) || start >= stat.size || end < start) {
        res.writeHead(416, { "Content-Range": `bytes */${stat.size}` });
        res.end();
        return;
      }
      end = Math.min(end, stat.size - 1);
      res.writeHead(206, {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${stat.size}`,
        "Content-Length": end - start + 1,
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, { ...headers, "Content-Length": stat.size });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Puppet Studio 2D aktif di: http://127.0.0.1:${port}/ (showcase karakter)`);
  console.log("Tekan Ctrl+C untuk berhenti.");
});
