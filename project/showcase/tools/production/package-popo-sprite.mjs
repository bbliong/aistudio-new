// Run after build_popo_sprite.py. Seal only after collecting independent r006 evidence.
import { readFileSync, writeFileSync } from "node:fs";
import { sha256, readJson } from "./workspace.mjs";
import { validateProfile } from "./validate-profile.mjs";

const soft = process.argv.includes("--soft-arms");
const pits = process.argv.includes("--armpits");
const round = process.argv.includes("--round-arms");
const paws = process.argv.includes("--fit-paws");
const graft = process.argv.includes("--graft");
const seams = process.argv.includes("--seams");
const slim = process.argv.includes("--slim-upper");
const mitten = process.argv.includes("--paw-mitten");
const mirror12 = process.argv.includes("--r012-mirror");
const refit = mirror12 || mitten || slim || seams || process.argv.includes("--refit");
const revision = mirror12 ? "r016" : mitten ? "r015" : slim ? "r014" : seams ? "r013" : refit ? "r012" : graft ? "r011" : paws ? "r010" : round ? "r009" : pits ? "r008" : soft ? "r007" : "r006";
const dir = "production/candidates/popo/"+revision;
const base = "production/candidates/popo/"+(mirror12 ? "r012" : mitten ? "r014" : slim ? "r013" : refit ? "r011" : graft ? "r010" : paws ? "r009" : round ? "r008" : pits ? "r007" : soft ? "r006" : "r005");
const write = (name, value) => writeFileSync(dir+"/"+name, JSON.stringify(value, null, 2)+"\n");
const hash = path => sha256(readFileSync(path));
const doc = path => {
  const b = readFileSync(path+"/popo_showcase.glb");
  return JSON.parse(b.subarray(20, 20+b.readUInt32LE(12)).toString());
};
const glb = doc(dir), original = doc(base);
if (glb.nodes.length !== original.nodes.length || glb.nodes.some((n,i)=>n.name !== original.nodes[i].name))
  throw Error("Node order changed, remap controls before packaging");
const p = readJson(base+"/profile.json");
p.revision = revision;
p.source = {
  blend: dir+"/Popo.blend", sha256:hash(dir+"/Popo.blend"), version:"Sprite "+revision,
  blenderVersion:"5.3.1", inputBlendSha256:hash(base+"/Popo.blend"),
  buildCommand:"blender -b "+base+"/Popo.blend --disable-autoexec -P blender/tools/production/"+(mirror12?"blender_mcp_r012_mirror_fingers":mitten?"blender_mcp_cat_paw_mitten":slim?"slim_popo_upperarms":refit?"refit_popo_arms":graft?"graft_popo_arms":paws?"fit_popo_paws":round?"round_popo_arms":pits?"fix_popo_armpits":soft?"soften_popo_arms":"build_popo_sprite")+".py"+(seams?" -- --seams":"")+" && node project/showcase/tools/production/package-popo-sprite.mjs"+(mirror12?" --r012-mirror":mitten?" --paw-mitten":slim?" --slim-upper":seams?" --seams":refit?" --refit":graft?" --graft":paws?" --fit-paws":round?" --round-arms":pits?" --armpits":soft?" --soft-arms":"")
};
if (refit) {
  p.source.donor = readJson((mirror12 || mitten || slim ? "production/candidates/popo/r011" : base)+"/graft.json");
  p.source.armFit = readJson(dir+"/arm-fit.json");
}
if (graft) p.source.donor = readJson(dir+"/graft.json");
if (round) p.source.volumeReferenceSha256 = hash("production/candidates/popo/r006/Popo.blend");
p.asset.glb = dir+"/popo_showcase.glb";
p.asset.sha256 = hash(p.asset.glb);
p.spriteRig = readJson(dir+"/sprite.json");
for (const [target,names] of Object.entries(p.spriteRig.targets)) {
  p.capabilities[target] = {status:"native",reason:"GLB morph "+target,fallback:null};
  p.controls[target] = names.map(name => ({
    kind:"morph", node:glb.nodes.findIndex(n=>n.name===name), target, range:[0,1], gain:1
  }));
}
p.requiredControls = [...new Set([...p.requiredControls,...Object.keys(p.spriteRig.targets)])];
for (const [field,file] of [["clipIndex","clips.json"],["presets","presets.json"]]) {
  p[field] = dir+"/"+file;
  write(file,{...readJson(base+"/"+file),revision:p.revision});
}
p.evidence = Object.fromEntries(["turnaround","acting","deformation","metrics"].map(k=>[
  k,"production/reviews/popo/"+revision+"/"+k+(k==="metrics"?".json":".png")
]));
write("profile.json",p);
if(process.argv.includes("--seal")){
  console.log(validateProfile(p,{release:true}));
  const files = {};
  for(const name of ["Popo.blend","popo_showcase.glb","profile.json","clips.json","presets.json","sprite.json",...(refit?["arm-fit.json"]:graft?["graft.json"]:[])]){
    const data = readFileSync(dir+"/"+name);
    files[name] = {bytes:data.length,sha256:sha256(data)};
  }
  write("READY.json",{id:"popo",revision:p.revision,contractVersion:p.contractVersion,
    baseSnapshot:readJson(base+"/READY.json").baseSnapshot,profileSha256:files["profile.json"].sha256,files,
    updatedAt:new Date().toISOString()});
}
