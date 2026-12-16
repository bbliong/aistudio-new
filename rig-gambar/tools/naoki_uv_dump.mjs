import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { randomBytes as cryptoRandomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// Dump posisi bind + UV mesh Naoki v2 (Draco) via Chrome headless CDP.
//   node tools/naoki_uv_dump.mjs [--out <file.json>] [--timeout 180]
// Memakai WebSocket native Node 22 + timeout per panggilan ala
// rig-gambar/tools/render_chrome.mjs (terbukti stabil di host ini).
const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(STUDIO_ROOT, "..");
const SIBLING_MOUNTS = ["shared", "references", "blender"];
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm",
};

const arg = (flag, fallback) => {
  const i = process.argv.indexOf(flag);
  return i < 0 ? fallback : process.argv[i + 1];
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function chromeBinary() {
  const candidates = [
    arg("--chrome", process.env.CHROME_BIN),
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  const bin = candidates.find((p) => p && fs.existsSync(p));
  if (!bin) throw new Error("Chrome tidak ditemukan. Gunakan --chrome atau CHROME_BIN.");
  return bin;
}

/** Klien WebSocket CDP minimal (teks, frame kecil saja: enable/navigate/title). */
function connectWebSocket(url) {
  const target = new URL(url);
  const key = Buffer.from(cryptoRandomBytes(16)).toString("base64");
  const socket = net.connect(Number(target.port), target.hostname);
  if (process.env.DEBUG_WS) {
    socket.on("connect", () => console.error("[ws-debug] TCP terhubung"));
    socket.on("error", (e) => console.error("[ws-debug] SOCK ERR", e.message));
    socket.on("close", () => console.error("[ws-debug] SOCK close"));
  }
  let handshake = false;
  let buffer = Buffer.alloc(0);
  let nextId = 0;
  const pending = new Map();

  // Upgrade harus selesai DULU sebelum frame WS pertama dikirim — Chrome
  // membuang koneksi bila menemukan byte frame sebelum 101 (pipelining).
  const wsReady = new Promise((resolve, reject) => {
    socket.once("connect", () => {
      socket.write(
        `GET ${target.pathname}${target.search} HTTP/1.1\r\n` +
          `Host: ${target.host}\r\n` +
          `Upgrade: websocket\r\n` +
          `Connection: Upgrade\r\n` +
          `Sec-WebSocket-Key: ${key}\r\n` +
          `Sec-WebSocket-Version: 13\r\n\r\n`,
      );
      const onEarly = (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);
        const end = buffer.indexOf("\r\n\r\n");
        if (end < 0) return;
        socket.off("data", onEarly);
        if (!/HTTP\/1.1 101/.test(buffer.slice(0, end).toString())) {
          reject(new Error("WebSocket handshake gagal"));
          socket.destroy();
          return;
        }
        buffer = buffer.slice(end + 4);
        handshake = true;
        socket.on("data", onData);
        resolve();
      };
      const onData = (chunk) => {
        if (process.env.DEBUG_WS) console.error("[ws-debug] RAW>>", JSON.stringify(chunk.toString("utf8", 0, 300)));
        buffer = Buffer.concat([buffer, chunk]);
        while (buffer.length >= 2) {
          const len0 = buffer[1] & 0x7f;
          let offset = 2;
          let length = len0;
          if (len0 === 126) {
            if (buffer.length < 4) return;
            length = buffer.readUInt16BE(2);
            offset = 4;
          } else if (len0 === 127) {
            if (buffer.length < 10) return;
            length = Number(buffer.readBigUInt64BE(2));
            offset = 10;
          }
          if (buffer.length < offset + length) return;
          const opcode = buffer[0] & 0x0f;
          const payload = buffer.slice(offset, offset + length);
          buffer = buffer.slice(offset + length);
          if (opcode === 0x1) handleMessage(payload.toString());
          else if (opcode === 0x8) socket.end();
        }
      };
      socket.on("data", onEarly);
    });
    socket.once("error", (e) => reject(new Error(`socket: ${e.message}`)));
  });

  function handleMessage(text) {
    const message = JSON.parse(text);
    if (message.id !== undefined && pending.has(message.id)) {
      const { resolve, reject, timer } = pending.get(message.id);
      clearTimeout(timer);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    }
  }

  function frame(payload) {
    const data = Buffer.from(JSON.stringify(payload));
    const mask = Buffer.from(cryptoRandomBytes(4));
    let header;
    if (data.length < 126) header = Buffer.from([0x81, 0x80 | data.length]);
    else {
      header = Buffer.alloc(4);
      header[0] = 0x81;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(data.length, 2);
    }
    const masked = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
    socket.write(Buffer.concat([header, mask, masked]));
  }

  return {
    socket,
    ready: () => wsReady,
    call(method, params = {}, timeoutMs = 10_000) {
      return new Promise((resolve, reject) => {
        wsReady.then(() => {
          const id = ++nextId;
          const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, timeoutMs);
          pending.set(id, { resolve, reject, timer });
          frame({ id, method, params });
        }, reject);
      });
    },
    evaluate(expression) {
      return this.call("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      }).then((result) => {
        if (result.exceptionDetails) {
          throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        }
        return result.result.value;
      });
    },
    close() {
      socket.end();
    },
  };
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && (req.url || "").split("?")[0] === "/__dump") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      fs.writeFileSync(OUT_FILE, Buffer.concat(chunks));
      res.writeHead(200).end("ok");
    });
    return;
  }
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const rel = urlPath.replace(/^\/+/, "") || "naoki-uv-dump.html";
  const mount = SIBLING_MOUNTS.find((m) => rel === m || rel.startsWith(`${m}/`));
  const baseRoot = mount ? REPO_ROOT : STUDIO_ROOT;
  const filePath = path.resolve(baseRoot, rel);
  if (!filePath.startsWith(mount ? path.join(REPO_ROOT, mount) : STUDIO_ROOT)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404).end("Not Found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
});

let OUT_FILE = path.resolve("/tmp/opencode/naoki_uv_dump.json");

async function main() {
  const out = path.resolve(arg("--out", OUT_FILE));
  OUT_FILE = out;
  fs.rmSync(out, { force: true });
  const timeoutSec = Number(arg("--timeout", 180));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/naoki-uv-dump.html${process.env.UVALL ? "?all=1" : ""}`;
  console.log(`[uv-dump] serve ${url}`);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "naoki-uv-"));
  const chrome = spawn(chromeBinary(), [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--enable-unsafe-swiftshader",
    "--no-first-run",
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=${profile}`,
    "about:blank",
  ], { stdio: "ignore" });

  let cdp = null;
  try {
    const portFile = path.join(profile, "DevToolsActivePort");
    for (let i = 0; !fs.existsSync(portFile); i++) {
      if (chrome.exitCode !== null || i >= 300) throw new Error("Chrome gagal memulai.");
      await pause(50);
    }
    const debugPort = fs.readFileSync(portFile, "utf8").split("\n")[0];
    // Koneksi WS pertama ke target baru kadang tidak dibalas Chrome headless —
    // ulangi dengan tab baru bila enable macet.
    let lastError = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      const target = await (
        await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: "PUT" })
      ).json();
      console.log(`[uv-dump] tab CDP siap (percobaan ${attempt})`);
      cdp = connectWebSocket(target.webSocketDebuggerUrl);
      try {
        await cdp.call("Page.enable");
        await cdp.call("Runtime.enable");
        break;
      } catch (err) {
        lastError = err;
        cdp.close();
        cdp = null;
        await pause(400);
      }
    }
    if (!cdp) throw lastError ?? new Error("CDP gagal enable");
    console.log("[uv-dump] CDP enable OK, navigasi…");
    await cdp.call("Page.navigate", { url });

    const deadline = Date.now() + timeoutSec * 1000;
    let title = "";
    while (Date.now() < deadline) {
      title = await cdp.evaluate("document.title");
      if (title === "DUMP-READY" || title === "DUMP-ERROR") break;
      await pause(400);
    }
    if (title === "DUMP-ERROR") throw new Error(await cdp.evaluate("document.body.textContent"));
    if (title !== "DUMP-READY") throw new Error(`dump belum siap dalam ${timeoutSec}s (${title})`);
    for (let i = 0; !fs.existsSync(out) && i < 100; i++) await pause(200);
    if (!fs.existsSync(out)) throw new Error("page siap tetapi POST dump tidak diterima");
    const parsed = JSON.parse(fs.readFileSync(out, "utf8"));
    const names = Object.keys(parsed).filter((key) => !key.startsWith("__"));
    console.log(`[uv-dump] ${names.length} mesh -> ${out}`);
    for (const n of names) console.log(`   ${n}: ${parsed[n].count} vertex (sampling 1/${parsed[n].step})`);
  } finally {
    cdp?.close();
    if (chrome.pid && chrome.exitCode === null) {
      const stopped = new Promise((resolve) => chrome.once("close", resolve));
      chrome.kill("SIGTERM");
      const timer = setTimeout(() => chrome.kill("SIGKILL"), 5000);
      await stopped;
      clearTimeout(timer);
    }
    server.close();
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { /* biarkan tmp */ }
  }
}

main().catch((error) => {
  console.error(`[uv-dump:error] ${error.message}`);
  process.exitCode = 1;
});
