import { read } from "./glb.mjs";
const cat = read("project/showcase/characters/ido/ido_meshy_2.glb");
const fixed = read("C:/Users/ariae/AppData/Local/Temp/ido_msh19/fixed/rest2.glb");
const orig = read("C:/Users/ariae/AppData/Local/Temp/ido_msh19/motion/rest2.glb");
const get = (asset) => { const d = asset.doc, array = asset.array; const m = d.nodes.find((n) => n.name.endsWith("_Body")); const prim = d.meshes[m.mesh].primitives[0]; const names = d.skins[m.skin].joints.map((i) => d.nodes[i].name); const pos = array(prim.attributes.POSITION), w = array(prim.attributes.WEIGHTS_0), j = array(prim.attributes.JOINTS_0); const rows = []; for (let i = 0; i < pos.length / 3; i++) { const m = new Map(); for (let k = 0; k < 4; k++) if (w[4*i+k] > 0) m.set(names[j[4*i+k]], +w[4*i+k].toFixed(4)); rows.push(m); } return { pos, rows }; };
const A = get(cat), B = get(fixed), O = get(orig);
const fmt = (m) => [...m.entries()].map(([k, v]) => `${k}:${v}`).join(" ");
let shown = 0;
for (let i = 0; i < A.rows.length && shown < 15; i++) {
  const ma = A.rows[i], mb = B.rows[i], mo = O.rows[i];
  let diff = 0; for (const n of new Set([...ma.keys(), ...mb.keys()])) diff = Math.max(diff, Math.abs((ma.get(n) || 0) - (mb.get(n) || 0)));
  if (diff > 1e-4) {
    shown++;
    console.log(`v${i} (${A.pos[3*i].toFixed(3)},${A.pos[3*i+1].toFixed(3)},${A.pos[3*i+2].toFixed(3)}) cat[${fmt(ma)}] fixed[${fmt(mb)}] orig[${fmt(mo)}]`);
  }
}
let total = 0; for (let i = 0; i < A.rows.length; i++) { const ma = A.rows[i], mb = B.rows[i]; for (const n of new Set([...ma.keys(), ...mb.keys()])) if (Math.abs((ma.get(n) || 0) - (mb.get(n) || 0)) > 1e-4) { total++; break; } }
console.log("vertices with any diff:", total);
