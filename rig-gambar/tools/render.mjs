import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function resolveElectronBin() {
  const env = process.env.ELECTRON_BIN?.trim();
  if (env && fs.existsSync(env)) return env;
  const binName = process.platform === "win32" ? "electron.cmd" : "electron";
  const candidates = [
    path.join(STUDIO_ROOT, "node_modules", ".bin", binName),
    path.join(STUDIO_ROOT, "..", "node_modules", ".bin", binName),
    path.join(STUDIO_ROOT, "..", "MUSE", "node_modules", ".bin", binName),
    path.join(STUDIO_ROOT, "..", "node_modules", "electron", "dist", "electron.exe"),
    path.join(STUDIO_ROOT, "..", "MUSE", "node_modules", "electron", "dist", "electron.exe"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Electron tidak ditemukan. Set ELECTRON_BIN atau pasang electron di workspace induk.");
}

export function resolveBlenderBin() {
  const env = process.env.BLENDER_BIN?.trim();
  if (env && fs.existsSync(env)) return env;
  const candidates = [
    "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe",
    "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe",
    "C:\\Program Files\\Blender Foundation\\Blender 5.0\\blender.exe",
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("Blender 5.x tidak ditemukan. Set BLENDER_BIN ke path blender.exe.");
}

export function runProcess(bin, args, cwd = STUDIO_ROOT) {
  return new Promise((resolve, reject) => {
    const isWinCmd = process.platform === "win32" && /\.(cmd|bat)$/i.test(bin);
    const child = isWinCmd
      ? spawn("cmd.exe", ["/c", bin, ...args], { cwd, stdio: "inherit" })
      : spawn(bin, args, { cwd, stdio: "inherit" });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(bin)} keluar dengan kode ${code}`));
    });
  });
}

function getArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return fallback;
}

async function main() {
  const sceneRel = getArg("--scene", "scenes/shot02_run_zoom.json");
  const outArg = getArg("--out", "");
  const mp4Arg = getArg("--mp4", "");
  const qaOnly = process.argv.includes("--qa-only");

  const scenePath = path.resolve(STUDIO_ROOT, sceneRel);
  if (!fs.existsSync(scenePath)) {
    throw new Error(`File scene tidak ditemukan: ${scenePath}`);
  }
  const scene = JSON.parse(fs.readFileSync(scenePath, "utf8"));
  const sceneId = scene.id || path.basename(scenePath, ".json");
  const outDir = outArg ? path.resolve(STUDIO_ROOT, outArg) : path.join(STUDIO_ROOT, "out", sceneId);
  const mp4Path = mp4Arg ? path.resolve(STUDIO_ROOT, mp4Arg) : path.join(outDir, `${sceneId}.mp4`);

  const electronBin = resolveElectronBin();
  const capArgs = [path.join(STUDIO_ROOT, "tools", "capture_electron.cjs"), "--scene", sceneRel, "--out", outDir];
  if (qaOnly) capArgs.push("--qa-only");

  console.log(`[render] Scene: ${sceneRel} (${scene.frameCount || 300} frames @ ${scene.fps || 30}fps)`);
  await runProcess(electronBin, capArgs, STUDIO_ROOT);

  if (qaOnly) {
    console.log(`[render] QA selesai -> ${path.join(outDir, "contact_sheet.png")}`);
    return;
  }

  const blenderBin = resolveBlenderBin();
  const encArgs = [
    "--background",
    "--factory-startup",
    "--python-exit-code",
    "1",
    "--python",
    path.resolve(STUDIO_ROOT, "..", "blender", "tools", "encode_mp4.py"),
    "--",
    "--frames-dir",
    path.join(outDir, "frames"),
    "--count",
    String(scene.frameCount || 300),
    "--fps",
    String(scene.fps || 30),
    "--width",
    String(scene.width || 1920),
    "--height",
    String(scene.height || 1080),
    "--out-mp4",
    mp4Path,
  ];
  await runProcess(blenderBin, encArgs, STUDIO_ROOT);
  console.log(`[render] MP4 siap -> ${mp4Path}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`[render:error] ${err.message}`);
    process.exit(1);
  });
}
