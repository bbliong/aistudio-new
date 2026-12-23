/**
 * Offloads heavy C4 18s pilot rendering (metrics, blocking/acting QA sheets, and 2x 540-frame MP4s)
 * to a Google Colab GPU VM via `colab` CLI, downloads outputs into `production/reviews/pilot-c4/`,
 * and automatically stops the Colab runtime afterwards.
 *
 * Usage from repo root:
 *   node project/movie-generator/tools/colab-render-pilot.mjs [--gpu T4|L4]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync } from "node:fs";
import { resolve } from "node:path";

const gpuIdx = process.argv.indexOf("--gpu");
const gpu = gpuIdx !== -1 && process.argv[gpuIdx + 1] ? process.argv[gpuIdx + 1] : "T4";
const session = `pilot-c4-${Date.now().toString(36)}`;
const bundlePath = `/tmp/pilot-c4-bundle-${process.pid}.tar.gz`;
const outTarPath = `/tmp/pilot-c4-out-${process.pid}.tar.gz`;
const colabBin = process.env.COLAB_BIN || "/home/bbliong/.local/bin/colab";

function run(cmd, args, opts = {}) {
  console.log("+", cmd, ...args);
  return execFileSync(cmd, args, { stdio: "inherit", ...opts });
}

// 1. Build synchronized pilot audio locally first
run(process.execPath, ["project/movie-generator/tools/generate-pilot-audio.mjs"]);

// 2. Pack minimal self-contained runtime bundle (r002 + personality.js + motion-library.json)
const bundleFiles = [
  "project/movie-generator/naoki-crown-pilot.html",
  "project/movie-generator/engine/naoki_crown_pilot.js",
  "project/movie-generator/engine/naoki_crown_pilot_eval.js",
  "project/movie-generator/scenes/three/naoki-crown-pilot.json",
  "project/movie-generator/scenes/audio/naoki-crown-pilot.wav",
  "project/movie-generator/tools/render-crown-pilot.mjs",
  "project/movie-generator/tools/generate-pilot-audio.mjs",
  "project/showcase/engine/production/actor.js",
  "project/showcase/engine/production/arm-clearance.js",
  "project/showcase/engine/production/arm-reach.js",
  "project/showcase/engine/production/clip-index.js",
  "project/showcase/engine/production/indexed-clips.js",
  "project/showcase/engine/production/personality.js",
  "project/showcase/engine/production/prop-handoff.js",
  "project/showcase/engine/showcase_catalog.js",
  "project/showcase/tools/serve.mjs",
  "project/showcase/tools/asset-paths.mjs",
  "project/showcase/vendor/three",
  "project/showcase/studio/draco",
  "project/showcase/animations/halo_showcase_anims.glb",
  "project/showcase/animations/halo_face_anims.glb",
  "project/showcase/animations/naoki_meshy_raw_anims.glb",
  "production/registry/candidate.json",
  "production/registry/personalities.json",
  "production/registry/motion-library.json",
  "production/candidates/naoki/r002/profile.json",
  "production/candidates/naoki/r002/clips.json",
  "production/candidates/naoki/r002/naoki-senyum-ke-jahil-3d.glb",
  "production/candidates/ido/r002/profile.json",
  "production/candidates/ido/r002/clips.json",
  "production/candidates/ido/r002/ido_showcase.glb",
  "production/candidates/popo/r002/profile.json",
  "production/candidates/popo/r002/clips.json",
  "production/candidates/popo/r002/popo_showcase.glb",
  "not_used/meshy-cats/manifest.json",
];

run("tar", ["-czf", bundlePath, ...bundleFiles]);
console.log(`Bundle ready: ${bundlePath} (${(statSync(bundlePath).size / 1048576).toFixed(1)} MiB)`);

let created = false;
try {
  // 3. Provision Colab GPU VM
  run(colabBin, ["new", "--gpu", gpu, "--session", session]);
  created = true;

  // 4. Upload bundle and execute GPU render worker
  run(colabBin, ["upload", "-s", session, bundlePath, "/content/pilot-c4-bundle.tar.gz"]);
  run(colabBin, ["exec", "-s", session, "--timeout", "0", "-f", "project/movie-generator/tools/colab_render_worker.py"]);

  // 6. Download and extract outputs into production/reviews/pilot-c4/
  run(colabBin, ["download", "-s", session, "/content/pilot-c4-out.tar.gz", outTarPath]);
  mkdirSync(resolve("production/reviews"), { recursive: true });
  run("tar", ["-xzf", outTarPath, "-C", "production/reviews"]);
  console.log("Extracted Colab GPU render outputs to production/reviews/pilot-c4/");
} finally {
  if (created) {
    try {
      run(colabBin, ["stop", "-s", session]);
    } catch (err) {
      console.error("Warning: failed to stop Colab session:", err.message);
    }
  }
  try { rmSync(bundlePath, { force: true }); } catch {}
  try { rmSync(outTarPath, { force: true }); } catch {}
}
