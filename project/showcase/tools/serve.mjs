import http from "node:http";
import { assetPath } from "./asset-paths.mjs";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(STUDIO_ROOT, "../..");
const SIBLING_MOUNTS = ["references", "blender", "project", "production"];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".css": "text/css; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".riv": "application/octet-stream",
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
// Cache gzip di memori: gzipSync per request memblokir event loop server
// (penyebab lag saat load tinggi, mis. three.module.js 644KB).
const gzipCache = new Map(); // path -> {mtimeMs, size, body}
function gzipped(filePath, stat, data) {
  const hit = gzipCache.get(filePath);
  if (hit && hit.mtimeMs === stat.mtimeMs && hit.size === stat.size) return hit.body;
  const body = zlib.gzipSync(data, { level: 6 });
  if (gzipCache.size > 64) gzipCache.clear();
  gzipCache.set(filePath, { mtimeMs: stat.mtimeMs, size: stat.size, body });
  return body;
}
function cacheControl(ext, urlPath, versioned = false) {
  if (ext === ".html") return "no-cache";
  // Aset berversi (?v=<hash isi>) & vendor: aman cache lama, build baru
  // selalu URL baru jadi tidak akan basi.
  if (versioned || urlPath.startsWith("/vendor/"))
    return "public, max-age=604800, immutable";
  if ([".png", ".jpg", ".jpeg", ".mp4", ".webm", ".glb", ".riv", ".wasm"].includes(ext))
    return "public, max-age=86400, stale-while-revalidate=604800";
  return "public, max-age=300, stale-while-revalidate=86400";
}
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const versioned = /[?&]v=[^&]+/.test(req.url || "");
  const isStudioEntry = urlPath === "/" || urlPath === "/demo-popo" || urlPath === "/demo-popo/";
  const isKatalog200 = urlPath === "/katalog200" || urlPath === "/katalog200/";
  const isRiveProof = urlPath === "/rive-proof" || urlPath === "/rive-proof/";
  const isDownloadMotion = urlPath === "/download-motion" || urlPath === "/download-motion/";
  const isPreviewMotion = urlPath === "/preview-motion" || urlPath === "/preview-motion/";
  const rel = isStudioEntry ? "showcase-karakter.html"
    : isKatalog200 ? "katalog200.html"
    : isRiveProof ? "rive-proof.html"
    : isDownloadMotion ? "download-motion.html"
    : isPreviewMotion ? "preview-motion.html" : urlPath.replace(/^\/+/, "");
  const mount = SIBLING_MOUNTS.find((m) => rel === m || rel.startsWith(`${m}/`));
  const baseRoot = mount ? REPO_ROOT : STUDIO_ROOT;
  const source = assetPath(rel);
  let filePath = path.resolve(baseRoot, source);
  const root = mount ? path.join(REPO_ROOT, source === rel ? mount : source.split("/")[0]) : STUDIO_ROOT;
  if (!filePath.startsWith(root + path.sep)) {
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
    const etag = `"${stat.size.toString(36)}-${Math.floor(stat.mtimeMs).toString(36)}"`;
    const headers = {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": cacheControl(ext, urlPath, versioned),
      ETag: etag,
    };
    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304, headers); res.end(); return;
    }

    const compressible = [".html", ".js", ".mjs", ".json", ".css"].includes(ext);
    if (compressible && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
      fs.readFile(filePath, (err2, data) => {
        if (err2) { res.writeHead(404); res.end("Not found"); return; }
        const body = gzipped(filePath, stat, data);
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
