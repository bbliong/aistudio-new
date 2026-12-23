/**
 * Offloads Stage 8 full 87.7s (2,631-frame) 12-cast episode render (MP4 + audio + QA sheets + audit)
 * to a Google Colab T4/L4 GPU VM via `colab` CLI, extracts outputs into production/reviews/episode-v2/,
 * and automatically stops the Colab session afterwards.
 *
 * Usage from repo root:
 *   node project/movie-generator/tools/colab-render-episode-v2.mjs [--gpu T4|L4]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { resolve } from "node:path";

const gpuIdx = process.argv.indexOf("--gpu");
const gpu = gpuIdx !== -1 && process.argv[gpuIdx + 1] ? process.argv[gpuIdx + 1] : "T4";
const session = `ep-v2-${Date.now().toString(36)}`;
const bundlePath = `/tmp/episode-v2-bundle-${process.pid}.tar.gz`;
const outTarPath = `/tmp/episode-v2-out-${process.pid}.tar.gz`;
const colabBin = process.env.COLAB_BIN || "/home/bbliong/.local/bin/colab";

function run(cmd, args, opts = {}) {
  console.log("+", cmd, ...args);
  return execFileSync(cmd, args, { stdio: "inherit", ...opts });
}

// 1. Ensure scene & synchronized WAV audio are fresh
run(process.execPath, ["project/movie-generator/tools/build-episode-v2-scene.mjs"]);
run(process.execPath, ["project/movie-generator/tools/generate-episode-v2-audio.mjs"]);

const scene = JSON.parse(readFileSync(resolve("project/movie-generator/scenes/three/naoki-imajinasi-v2.json"), "utf8"));

// 2. Pack self-contained runtime bundle for all 12 accepted_asset cast members
const bundleSet = new Set([
  "project/movie-generator/naoki-episode-v2.html",
  "project/movie-generator/engine/expression_presets.js",
  "project/movie-generator/engine/naoki_episode_v2.js",
  "project/movie-generator/engine/naoki_episode_v2_eval.js",
  "project/movie-generator/scenes/three/naoki-imajinasi-v2.json",
  "project/movie-generator/scenes/audio/naoki-imajinasi-v2.wav",
  "project/movie-generator/tools/render-episode-v2.mjs",
  "project/showcase/engine/production/actor.js",
  "project/showcase/engine/production/arm-clearance.js",
  "project/showcase/engine/production/arm-reach.js",
  "project/showcase/engine/production/clip-index.js",
  "project/showcase/engine/production/indexed-clips.js",
  "project/showcase/engine/production/naoki-v10.js",
  "project/showcase/engine/production/personality.js",
  "project/showcase/engine/production/prop-handoff.js",
  "project/showcase/engine/production/stance-transition.js",
  "project/showcase/engine/showcase_catalog.js",
  "project/showcase/tools/serve.mjs",
  "project/showcase/tools/asset-paths.mjs",
  "project/showcase/vendor/three",
  "project/showcase/studio/draco",
  "project/showcase/animations/halo_showcase_anims.glb",
  "project/showcase/animations/naoki_meshy_raw_anims.glb",
  "production/registry/candidate.json",
  "production/registry/personalities.json",
  "production/registry/motion-library.json",
  "not_used/meshy-cats/manifest.json",
]);

for (const spec of Object.values(scene.cast)) {
  bundleSet.add(spec.profile);
  bundleSet.add(spec.clips);
  const prof = JSON.parse(readFileSync(resolve(spec.profile), "utf8"));
  bundleSet.add(prof.asset.glb);
}

run("tar", ["-czf", bundlePath, ...bundleSet]);
console.log(`Bundle ready: ${bundlePath} (${(statSync(bundlePath).size / 1048576).toFixed(1)} MiB)`);

let created = false;
try {
  run(colabBin, ["new", "--gpu", gpu, "--session", session]);
  created = true;

  run(colabBin, ["upload", "-s", session, bundlePath, "/content/episode-v2-bundle.tar.gz"]);
  run(colabBin, ["exec", "-s", session, "--timeout", "0", "-f", "project/movie-generator/tools/colab_render_episode_v2_worker.py"]);

  run(colabBin, ["download", "-s", session, "/content/episode-v2-out.tar.gz", outTarPath]);
  mkdirSync(resolve("production/reviews"), { recursive: true });
  run("tar", ["-xzf", outTarPath, "-C", "production/reviews"]);
  console.log("Extracted Colab GPU render outputs to production/reviews/episode-v2/");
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
