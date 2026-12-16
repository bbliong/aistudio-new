import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

// Contact sheet Naoki v2 Flat via Chrome headless (CDP WebSocket minimal, tanpa dependensi).
//   node tools/naoki_flat_sheet.mjs [--out <file.png>] [--timeout 360]
const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(STUDIO_ROOT, "..");
const SIBLING_MOUNTS = ["shared", "references", "blender"];
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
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

/** WebSocket client minimal untuk CDP (teks saja, tanpa dependensi npm). */
function connectWebSocket(url) {
  const target = new URL(url);
  const key = Buffer.from(randomBytes(16)).toString("base64");
  const socket = net.connect(Number(target.port), target.hostname);
  let buffer = Buffer.alloc(0);
  let nextId = 0;
  const pending = new Map();
  const listeners = [];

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
        socket.on("data", onData);
        resolve();
      };
      const onData = (chunk) => {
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

  function frame(payload) {
    const data = Buffer.from(JSON.stringify(payload));
    const mask = Buffer.from(randomBytes(4));
    let header;
    if (data.length < 126) header = Buffer.from([0x81, 0x80 | data.length]);
    else if (data.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x81;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(data.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x81;
      header[1] = 0x80 | 127;
      header.writeBigUInt64BE(BigInt(data.length), 2);
    }
    const masked = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
    socket.write(Buffer.concat([header, mask, masked]));
  }

  function handleMessage(text) {
    const message = JSON.parse(text);
    if (message.id !== undefined && pending.has(message.id)) {
      const { resolve, reject, timer } = pending.get(message.id);
      clearTimeout(timer);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else {
      for (const fn of listeners) fn(message);
    }
  }

  return {
    socket,
    call(method, params = {}, timeoutMs = 15_000) {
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
    onEvent(fn) {
      listeners.push(fn);
    },
    close() {
      socket.end();
    },
  };
}

// Serve the selected R3 from Git in memory, without a second GLB in the catalog.
const r3File = (file) => execFileSync("git", [
  "show", `8227906af32b0bc6e2120fe27e081ac00a296b06:shared/characters/naoki/${file}`,
], { cwd: REPO_ROOT, maxBuffer: 8 * 1024 * 1024 });
const r3Meta = JSON.parse(r3File("naoki_2d_flat_meta.json"));
const r3Model = r3File("naoki_2d_flat.glb");
r3Meta.glb = "/__r3.glb";

let postedSheetBuf = null;
let postedStatus = "memulai…";
let postedError = null;
const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || "").split("?")[0];
  if (cleanUrl === "/__r3.json" || cleanUrl === r3Meta.glb) {
    res.writeHead(200, { "Content-Type": MIME[path.extname(cleanUrl)] });
    res.end(cleanUrl === r3Meta.glb ? r3Model : JSON.stringify(r3Meta));
    return;
  }
  if (req.method === "POST" && cleanUrl === "/__sheet") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const dataUrl = Buffer.concat(chunks).toString("utf8");
      const b64 = dataUrl.replace(/^data:image\/png;base64,/, "");
      postedSheetBuf = Buffer.from(b64, "base64");
      res.writeHead(200).end("ok");
    });
    return;
  }
  if (req.method === "POST" && cleanUrl === "/__status") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      postedStatus = Buffer.concat(chunks).toString("utf8");
      console.log(`[naoki-flat] status: ${postedStatus}`);
      res.writeHead(200).end("ok");
    });
    return;
  }
  if (req.method === "POST" && cleanUrl === "/__error") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      postedError = Buffer.concat(chunks).toString("utf8");
      console.error(`[naoki-flat] page error: ${postedError}`);
      res.writeHead(200).end("ok");
    });
    return;
  }
  const urlPath = decodeURIComponent(cleanUrl);
  const rel = urlPath.replace(/^\/+/, "") || "naoki-flat-review.html";
  const mount = SIBLING_MOUNTS.find((m) => rel === m || rel.startsWith(`${m}/`));
  const baseRoot = mount ? REPO_ROOT : STUDIO_ROOT;
  const filePath = path.resolve(baseRoot, rel);
  if (!filePath.startsWith(mount ? path.join(REPO_ROOT, mount) : STUDIO_ROOT)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      console.warn(`[naoki-flat] 404: ${req.url} -> ${filePath}`);
      res.writeHead(404).end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  });
});

async function main() {
  const out = path.resolve(REPO_ROOT, arg("--out", ".agent-handoff/naoki-rombak/contact_sheet_r4.png"));
  const timeoutSec = Number(arg("--timeout", 360));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/naoki-flat-review.html?sheet=1&post=1`;
  console.log(`[naoki-flat] serve ${url}`);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "naoki-flat-"));
  const chrome = spawn(chromeBinary(), [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--enable-unsafe-swiftshader",
    "--no-first-run",
    "--hide-scrollbars",
    "--remote-debugging-port=0",
    "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=${profile}`,
    "--window-size=640,480",
    "--force-device-scale-factor=2",
    "about:blank",
  ], { stdio: "ignore" });

  let cdp = null;
  try {
    const portFile = path.join(profile, "DevToolsActivePort");
    for (let i = 0; !fs.existsSync(portFile); i++) {
      if (chrome.exitCode !== null || i >= 300) throw new Error("Chrome gagal memulai headless capture.");
      await pause(50);
    }
    const debugPort = fs.readFileSync(portFile, "utf8").split("\n")[0];
    let lastError = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      const target = await (
        await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: "PUT" })
      ).json();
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
    const errors = [];
    cdp.onEvent((message) => {
      if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
        errors.push(message.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
      }
    });
    await cdp.call("Page.navigate", { url });

    const deadline = Date.now() + timeoutSec * 1000;
    let lastLog = Date.now();
    while (Date.now() < deadline && !postedSheetBuf && !postedError) {
      if (chrome.exitCode !== null) throw new Error(`Chrome berhenti lebih awal (exit ${chrome.exitCode})`);
      if (Date.now() - lastLog > 10_000) {
        console.log(`[naoki-flat] menunggu… status: "${postedStatus}"`);
        lastLog = Date.now();
      }
      await pause(300);
    }
    if (postedError) throw new Error(`Page error: ${postedError}`);
    if (!postedSheetBuf) {
      throw new Error(`Contact sheet belum siap dalam ${timeoutSec}s (status: "${postedStatus}")`);
    }
    console.log(`[naoki-flat] sheet siap (status: "${postedStatus}")`);
    if (errors.length) console.warn("[naoki-flat] console:", errors.slice(0, 4).join(" | "));
    fs.writeFileSync(out, postedSheetBuf);
    const kb = Math.round(fs.statSync(out).size / 1024);
    console.log(`[naoki-flat] contact sheet -> ${out} (${kb} KB)`);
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
    // Chrome helpers can flush TransportSecurity just after the parent exits.
    await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
  }
}

main().catch((error) => {
  console.error(`[naoki-flat:error] ${error.message}`);
  process.exitCode = 1;
});
