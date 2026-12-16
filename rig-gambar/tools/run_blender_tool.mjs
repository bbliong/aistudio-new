import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveBlenderBin, runProcess } from "./render.mjs";

const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = path.resolve(STUDIO_ROOT, "..");
const scriptName = process.argv[2];
if (!scriptName) {
  console.error("Pemakaian: node tools/run_blender_tool.mjs <prepare_sprites.py|cut_turnaround.py> -- [args]");
  process.exit(1);
}

const extraArgs = process.argv.slice(3).filter((a, i) => !(i === 0 && a === "--"));
const blenderBin = resolveBlenderBin();
const scriptPath = path.join(REPO_ROOT, "blender", "tools", scriptName);

runProcess(
  blenderBin,
  ["--background", "--factory-startup", "--python-exit-code", "1", "--python", scriptPath, "--", ...extraArgs],
  STUDIO_ROOT,
).catch((err) => {
  console.error(`[blender-tool:error] ${err.message}`);
  process.exit(1);
});
