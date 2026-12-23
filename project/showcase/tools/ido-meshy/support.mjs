// QA: sample the baked quadruped GLB and check that the front legs keep
// supporting the body. Run `node rig-gambar/tools/ido-meshy/support.mjs`
// from the repository root after rebuilding the GLBs.
import { read, skeleton } from "./glb.mjs";
import { assetPath } from "../asset-paths.mjs";

const pick = [
  // Locomotion retargeted from human sources — the risky cases.
  "MIX_Happy_Walk",
  "MIX_Sad_Walk",
  "MIX_Walking",
  "AN_Mixamo_Walk",
  "M2M_walk",
  "M2M_human_walk-female",
  "M2M_human_drunk-walk",
  "AN_Mixamo_CatwalkWalking",
  "AC_walk",
  // A quadrupedal source: the diagonal gait baseline.
  "Fox_M2M_walk",
  // Dance: arms swing high while legs move.
  "AN_Mixamo_GangnamStyle",
  // Aerial clips: front paws may lift, landing must still support.
  "M2M_human_jump-air",
  "MIX_Jumping",
  "K200_C24_MelompatGenanganAir",
  // Expression clips: the body should stay planted.
  "EX_laugh",
  "EX_angry",
];

const args = process.argv.slice(2);
const glbIdx = args.indexOf("--glb");
const charIdx = args.indexOf("--char");
const charArg = charIdx >= 0 ? args[charIdx + 1] : "ido";
const glbRel = glbIdx >= 0 ? args[glbIdx + 1] : `project/showcase/characters/${charArg}/${charArg}_meshy_4.glb`;
const asset = read(assetPath(glbRel));
const rig = skeleton(asset);
const scale = Math.max(0.25, Math.abs(rig.bones.Head.origin.y) / 0.637);
const rows = [];
for (const name of pick) {
  const anim = asset.doc.animations.find((a) => a.name === name);
  if (!anim) throw Error("Missing clip " + name);
  const clip = rig.clip(anim);
  const steps = 60;
  let worstBoth = 0,
    diagonal = 0,
    framesBoth = 0;
  for (let i = 0; i <= steps; i++) {
    clip.sample((clip.duration * i) / steps);
    const hand = ["L", "R"].map((s) => rig.bones["Hand." + s].wp.y);
    const foot = ["L", "R"].map((s) => rig.bones["Foot." + s].wp.y);
    const front = Math.min(...hand),
      rear = Math.min(...foot);
    worstBoth = Math.max(worstBoth, front);
    if (front > 0.08 * scale) framesBoth++;
    // A supported gait plants each front paw with the diagonal hind paw.
    diagonal = Math.max(diagonal, Math.abs(hand[0] - foot[1]), Math.abs(hand[1] - foot[0]));
  }
  rows.push({
    name,
    seconds: +clip.duration.toFixed(2),
    worstFrontLift: +worstBoth.toFixed(3),
    bothLifted: Math.round((100 * framesBoth) / (steps + 1)) + "%",
    diagonalGap: +diagonal.toFixed(3),
  });
}
console.table(rows);
// Brief accents (a dance arm swing, an angry lunge) lift both front paws
// for a few frames. The original bug — arms swinging free of the legs —
// shows up as many lifted frames AND a wide gap to the diagonal hind paw.
const fails = rows.filter(
  (r) => r.diagonalGap > 0.35 * scale || (!/jump|lompat|EX_|gangnam/i.test(r.name) && r.bothLifted !== "0%"),
);
if (fails.length) {
  for (const f of fails) console.error("Support suspect:", f.name, f.bothLifted, f.diagonalGap);
  process.exitCode = 1;
}
