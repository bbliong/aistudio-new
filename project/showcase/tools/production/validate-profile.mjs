import { readFileSync, statSync } from "node:fs";
import { audit, baseline } from "./audit-glb.mjs";
import { check, loadGlb } from "./glb.mjs";
import { isMain, localFile, readJson, roster, sha256 } from "./workspace.mjs";

const nonempty = x => typeof x === "string" && !!x.trim() && x !== "REPLACE";
const vector = (a,n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite);

function verifyFile(path) {
  const local = localFile(path);
  check(statSync(local).isFile() && statSync(local).size > 0,"Empty or missing file: "+path);
  return local;
}

// Drafts may be incomplete, but every supplied binding must resolve unambiguously.
export function validateProfile(p, {required=[], release=false}={}) {
  const spec = roster.characters.find(c=>c.id===p.characterId);
  check(spec && spec.variant===p.variant,"Unknown character or variant");
  check(p.contractVersion=== "1.0" && /^r\d{3,}$/.test(p.revision) && nonempty(p.family),"Invalid revision, family or contract");
  check(["candidate","draft"].includes(p.state) && (!release || p.state==="candidate"),"Draft cannot be released");
  check(spec.model.sha256 === p.baselineSha256,"Baseline hash mismatch");
  const missing = [];
  const need = (ok,why)=>{ if(!ok) missing.push(why); };
  const a = audit(loadGlb({path:p.asset.glb,sha256:p.asset.sha256}),p.characterId);
  const source = p.source;
  if (source.blend) check(sha256(readFileSync(verifyFile(source.blend)))===source.sha256,"Source hash mismatch");
  need(source.blend && nonempty(source.blenderVersion) && nonempty(source.buildCommand),"reproducible source");
  need([p.asset.restHeight,p.asset.metersPerUnit].every(x=>Number.isFinite(x)&&x>0) &&
    [p.asset.forward,p.asset.up].every(x=>/^[+-][XYZ]$/.test(x)) &&
    p.asset.forward[1]!==p.asset.up[1] && nonempty(p.asset.restPose),"coordinates and rest pose");

  const skins = new Set();
  for (const s of p.skins) {
    const actual = a.skins[s.index];
    check(actual && !skins.has(s.index) && Number.isInteger(s.index),"Unknown or duplicate skin");
    skins.add(s.index);
    check(actual.joints.length===s.jointCount && actual.rootNodes.includes(s.rootNode) &&
      JSON.stringify(actual.meshNodes)===JSON.stringify(s.meshNodes) && nonempty(s.driver),"Skin mismatch "+s.index);
  }
  need(skins.size===a.skins.length,"skin map");
  const visible = new Set();
  for (const v of p.visibility) {
    check(a.activeMeshNodes.includes(v.node) && !visible.has(v.node) && typeof v.defaultVisible==="boolean" &&
      nonempty(v.owner) && Array.isArray(v.states) && v.states.length,"Invalid mesh state "+v.node);
    visible.add(v.node);
  }
  if (a.skins.length>1) need(a.activeMeshNodes.every(n=>visible.has(n)),"mesh visibility");

  for (const [role,refs] of Object.entries(p.joints)) {
    const seen = new Set();
    check(Array.isArray(refs) && refs.length,"No joint bindings "+role);
    for (const ref of refs) {
      const joint = a.skins[ref.skin]?.joints.find(j=>j.node===ref.node);
      check(joint && skins.has(ref.skin) && joint.name===ref.sourceName && !seen.has(ref.skin),"Ambiguous or invalid joint "+role);
      seen.add(ref.skin);
    }
  }
  need(Object.keys(p.joints).length || !a.skins.length,"joint bindings");
  for (const [role,bindings] of Object.entries(p.controls)) {
    check(Array.isArray(bindings) && bindings.length,"Empty control "+role);
    const seen = new Set();
    for (const b of bindings) {
      const key = [b.kind,b.node,b.target,b.joint].join("/");
      check(!seen.has(key),"Duplicate binding "+role);
      seen.add(key);
      if (b.kind==="morph") {
        const mesh = a.meshes[a.nodes[b.node]?.mesh];
        check(a.activeMeshNodes.includes(b.node) && mesh?.targets.filter(n=>n===b.target).length===1 &&
          vector(b.range,2) && b.range[0]<b.range[1] && Number.isFinite(b.gain),"Unknown or ambiguous morph "+role);
      } else if (b.kind==="joint") {
        check(Object.hasOwn(p.joints,b.joint) && vector(b.axis,3) && Math.hypot(...b.axis)>0 &&
          vector(b.rangeRad,2) && b.rangeRad[0]<b.rangeRad[1],"Invalid joint control "+role);
      } else check(b.kind==="visibility" && visible.has(b.node),"Unknown control type or mesh "+role);
    }
  }
  for (const [role,cap] of Object.entries(p.capabilities)) {
    check(["native","derived","missing","not_applicable"].includes(cap.status) && nonempty(cap.reason),"Invalid capability "+role);
    if (cap.status==="derived") need(nonempty(cap.fallback),"fallback "+role);
  }
  need(Object.keys(p.controls).length && Object.keys(p.capabilities).length,"controls and capabilities");
  for (const role of new Set([...required,...(p.requiredControls ?? [])])) {
    check(Object.hasOwn(p.controls,role) && ["native","derived"].includes(p.capabilities[role]?.status),"Missing required control "+role);
  }
  for (const [name,socket] of Object.entries(p.attachments)) {
    check(Object.hasOwn(p.joints,socket.joint) && vector(socket.offset,3) && vector(socket.quaternion,4) &&
      Math.abs(Math.hypot(...socket.quaternion)-1)<1e-4,"Invalid socket "+name);
  }
  for (const c of p.contacts) check(Object.hasOwn(p.joints,c.joint) && vector(c.offset,3) &&
    Number.isFinite(c.radius) && c.radius>0 && nonempty(c.space),"Invalid contact");
  need(p.contacts.length && Object.keys(p.attachments).length,"contacts and sockets");

  const ids = new Set();
  for (const lib of p.libraries) {
    check(nonempty(lib.id) && !ids.has(lib.id),"Duplicate or empty library id");
    ids.add(lib.id);
    const ref=roster.libraries[lib.id];
    if (ref) {
      check(ref.path===lib.path && ref.sha256===lib.sha256,"Library mismatch "+lib.id);
      baseline(ref,lib.id);
    } else audit(loadGlb(lib),lib.id);
  }
  for (const id of spec.libraries) need(ids.has(id),"library "+id);
  for (const name of ["clipIndex","presets"]) {
    if (p[name]) check(Object.keys(readJson(p[name])).length,"Empty "+name);
    else missing.push(name);
  }
  for (const name of ["turnaround","deformation","acting","metrics"]) {
    if (p.evidence?.[name]) verifyFile(p.evidence[name]);
    else missing.push("evidence."+name);
  }
  for (const item of p.exceptions) check(["id","reason","impact","owner","workaround"].every(k=>nonempty(item[k])),"Incomplete exception");
  if (p.state==="candidate") {
    need(required.length || p.requiredControls?.length,"required controls for role");
    check(!missing.length,"Incomplete candidate: "+missing.join(", "));
  }
  return {id:p.characterId,state:p.state,missing};
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2), paths=args.filter(x=>x!=="--release");
  check(paths.length,"Supply profile paths relative to repository root");
  for (const file of paths) console.log(validateProfile(readJson(file),{release:args.includes("--release")}));
}
