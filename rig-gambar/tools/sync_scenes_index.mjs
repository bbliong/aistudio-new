import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const STUDIO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCENES_DIR = path.join(STUDIO_ROOT, "scenes");
const INDEX_PATH = path.join(SCENES_DIR, "index.json");

function main() {
  let prevDefault = "scenes/shot02_run_zoom.json";
  if (fs.existsSync(INDEX_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
      if (existing?.defaultScene) prevDefault = existing.defaultScene;
    } catch {
      // ignore malformed existing index
    }
  }

  const files = fs
    .readdirSync(SCENES_DIR)
    .filter((f) => f.endsWith(".json") && f !== "index.json")
    .sort((a, b) => a.localeCompare(b));

  const scenes = files.map((file) => {
    const relPath = `scenes/${file}`;
    const data = JSON.parse(fs.readFileSync(path.join(SCENES_DIR, file), "utf8"));
    const fps = Number(data.fps) || 30;
    const frameCount = Number(data.frameCount) || 300;
    return {
      id: data.id || path.basename(file, ".json"),
      title: data.title || path.basename(file, ".json"),
      path: relPath,
      durationSec: Math.round((frameCount / fps) * 100) / 100,
      fps,
    };
  });

  const hasDefault = scenes.some((s) => s.path === prevDefault);
  const manifest = {
    defaultScene: hasDefault ? prevDefault : (scenes[0]?.path || ""),
    scenes,
  };

  fs.writeFileSync(INDEX_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`[sync:scenes] Updated scenes/index.json (${scenes.length} scenes)`);
}

main();
