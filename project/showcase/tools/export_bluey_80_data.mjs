import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BLUEY_POPO_SAMPLES, evaluateBlueyPopoScene } from "../engine/bluey_popo_samples.js";
import { deriveBlueyMouthParams } from "../engine/bluey_mouth_canvas.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT_JSON = path.resolve(HERE, "../../../blender/tools/bluey_80_export_data.json");

const FPS = 24;
const samples = BLUEY_POPO_SAMPLES.map((s, idx) => {
  const dur = Number(s.durationSec) || 2.0;
  const frameCount = Math.max(12, Math.round(dur * FPS));
  const frames = [];
  for (let f = 0; f <= frameCount; f++) {
    const u01 = frameCount > 0 ? f / frameCount : 1;
    const ev = evaluateBlueyPopoScene(s.id, u01);
    const mp = deriveBlueyMouthParams(ev.mouth || {});
    frames.push({
      f,
      u01: Number(u01.toFixed(4)),
      face: ev.face,
      mouth: ev.mouth,
      mouthParams: mp,
      ears: {
        "Ear.L": ev.bones?.["Ear.L"] || null,
        "Ear.R": ev.bones?.["Ear.R"] || null,
        "EarTip.L": ev.bones?.["EarTip.L"] || null,
        "EarTip.R": ev.bones?.["EarTip.R"] || null,
      },
      bones: ev.bones || {},
    });
  }
  // Peak frame for atlas thumbnail
  const peakIdx = Math.min(frames.length - 1, Math.round(frames.length * 0.5));
  const peakEv = evaluateBlueyPopoScene(s.id, 0.55);
  return {
    index: idx + 1,
    id: s.id,
    actionName: `FACE_${String(idx + 1).padStart(2, "0")}_${s.id}`,
    bundleActionName: `BLUEY_${String(idx + 1).padStart(2, "0")}_${s.id}`,
    mouthActionName: `MOUTH_${String(idx + 1).padStart(2, "0")}_${s.id}`,
    label: s.label,
    durationSec: dur,
    fps: FPS,
    frameCount,
    peakMouth: peakEv.mouth,
    frames,
  };
});

fs.writeFileSync(OUT_JSON, JSON.stringify({ fps: FPS, count: samples.length, samples }, null, 2));
console.log(`Wrote ${samples.length} Bluey samples to ${OUT_JSON}`);
