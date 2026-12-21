// QA: sample every clip on the biped rig and measure how far the arms stay
// outside the head ellipsoid (same metric as the pose mapper's clearance pass).
// Fails when a paw bone sits inside the head core or a limb segment cuts deep
// through it.
import { Vector3 } from "three";
import { read, skeleton } from "./glb.mjs";
import { library } from "./library.mjs";
import { mapper } from "./pose.mjs";

const rest = process.argv[2] || "C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion";
const asset = read(rest + "/rest2.glb");
const rig = skeleton(asset);
const scale = Math.max(0.25, Math.abs(rig.bones.Head.origin.y) / 0.637);
const centreOffset = new Vector3(0, 0.288 * scale, 0.052 * scale);
const invRadius = new Vector3(1 / (0.36 * scale), 1 / (0.33 * scale), 1 / (0.285 * scale));
const PAW_FLOOR = 0.95;
const LIMB_FLOOR = 0.75;
const clamp = (x) => Math.max(0, Math.min(1, x));
function segment(a, b) {
  const ab = b.clone().sub(a);
  const len = ab.lengthSq();
  const t = len > 1e-9 ? clamp(-a.dot(ab) / len) : 0;
  return a.clone().addScaledVector(ab, t).length();
}
const rows = [];
for (const item of library()) {
  const clip = item.rig.clip(item.animation);
  if (!(clip.duration > 0)) continue;
  const pose = mapper(item, rig, 2);
  const steps = 18;
  let pawMin = Infinity,
    limbMin = Infinity,
    at = 0;
  for (let i = 0; i <= steps; i++) {
    const t = (clip.duration * i) / steps;
    clip.sample(t);
    pose(t, t / clip.duration);
    const b = rig.bones;
    const centre = b.Head.wp.clone().add(centreOffset.clone().applyQuaternion(b.Head.wq));
    const inv = b.Head.wq.clone().invert();
    const local = (p) => p.clone().sub(centre).applyQuaternion(inv).multiply(invRadius);
    for (const side of ["L", "R"]) {
      const shoulder = local(b["UpperArm." + side].wp);
      const elbow = local(b["Forearm." + side].wp);
      const hand = local(b["Hand." + side].wp);
      const paw = hand.length();
      const limb = Math.min(segment(shoulder, elbow), segment(elbow, hand));
      if (paw < pawMin) {
        pawMin = paw;
        at = +t.toFixed(2);
      }
      limbMin = Math.min(limbMin, limb);
    }
  }
  rows.push({ name: item.name, group: item.info.group, pawMin: +pawMin.toFixed(3), limbMin: +limbMin.toFixed(3), at });
}
const bad = rows.filter((r) => r.pawMin < PAW_FLOOR || r.limbMin < LIMB_FLOOR);
const worst = [...rows].sort((a, b) => a.pawMin - b.pawMin).slice(0, 12);
console.log("clips:", rows.length, "| below floor:", bad.length, `(paw ${PAW_FLOOR}, limb ${LIMB_FLOOR})`);
console.table(worst);
if (bad.length) {
  console.error("Arm/head clearance failed:", bad.map((r) => r.name).join(", "));
  process.exit(1);
}
