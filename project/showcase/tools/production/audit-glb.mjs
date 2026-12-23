import { at, check, clips, loadGlb } from "./glb.mjs";
import { isMain, report, selectedCharacters } from "./workspace.mjs";

function duplicates(records, key=x=>x.name) {
  const groups = new Map();
  for (const record of records) {
    const name = key(record);
    if (!name) continue;
    if (!groups.has(name)) groups.set(name,[]);
    groups.get(name).push(record.index);
  }
  return Object.fromEntries([...groups].filter(([,ids])=>ids.length>1));
}

function hierarchy(doc) {
  const nodes = (doc.nodes ?? []).map(({name,mesh,skin,scale,children},index) =>
    ({index,name:name ?? null,parent:null,children:children ?? [],mesh:mesh ?? null,skin:skin ?? null,scale:scale ?? [1,1,1]}));
  for (const n of nodes) {
    if (n.mesh != null) at(doc.meshes,n.mesh,"mesh");
    if (n.skin != null) at(doc.skins,n.skin,"skin");
    for (const child of n.children) {
      const c = at(nodes,child,"child");
      check(c.parent == null,"Multiple parents for node "+child);
      c.parent = n.index;
    }
  }
  const roots = nodes.filter(n=>n.parent == null).map(n=>n.index);
  const scenes = (doc.scenes ?? []).map(({name,nodes=[]},index)=>({index,name:name ?? null,roots:nodes}));
  const scene = doc.scene ?? (scenes.length ? 0 : null);
  const active = scene == null ? roots : at(scenes,scene,"scene").roots;
  for (const s of scenes) for (const i of s.roots) check(at(nodes,i,"scene root").parent == null,"Scene root has parent");
  const visited = new Set();
  function walk(i,inScene,visible) {
    const n = nodes[i];
    visited.add(i);
    n.inScene = inScene;
    n.restVisible = visible && n.scale.every(x=>Math.abs(x)>1e-8);
    for (const c of n.children) walk(c,inScene,n.restVisible);
  }
  for (const root of roots) walk(root,active.includes(root),active.includes(root));
  check(visited.size === nodes.length,"Cycle in node hierarchy");
  return {scene,scenes,nodes};
}

export function audit(glb,id) {
  const {doc,sha256,bytes} = glb;
  const {scene,scenes,nodes} = hierarchy(doc);
  const meshes = (doc.meshes ?? []).map((m,index)=>{
    const targets = m.extras?.targetNames ?? [];
    const targetCount = m.primitives[0].targets?.length ?? 0;
    check(m.primitives.every(p=>(p.targets?.length ?? 0) === targetCount),"Inconsistent primitive targets");
    check(!targets.length || targets.length===targetCount,"Invalid targetNames length");
    return {index,name:m.name ?? null,targetCount,targets,primitives:m.primitives.length,
      nodes:nodes.filter(n=>n.mesh===index).map(n=>n.index)};
  });
  const skins = (doc.skins ?? []).map((s,index)=>{
    check(s.joints.length && new Set(s.joints).size===s.joints.length,"Invalid joint list");
    const joints = s.joints.map((node,slot)=>({slot,node,name:at(nodes,node,"joint").name}));
    const rootNodes = s.joints.filter(i=>!s.joints.includes(nodes[i].parent));
    if (s.skeleton != null) at(nodes,s.skeleton,"skeleton");
    return {index,name:s.name ?? null,skeleton:s.skeleton ?? null,rootNodes,joints,
      meshNodes:nodes.filter(n=>n.skin===index).map(n=>n.index)};
  });
  const animations = clips(glb,meshes);
  const namedTargets = meshes.flatMap(m=>m.targets.map((name,slot)=>({index:[m.index,slot],name})));
  const summary = {sha256,bytes,meshCount:meshes.length,skinJointCounts:skins.map(s=>s.joints.length),
    namedMorphCount:new Set(namedTargets.map(t=>t.name)).size,animationCount:animations.length};
  const ambiguous = {nodes:duplicates(nodes),sanitizedNodes:duplicates(nodes,n=>n.name?.replace(/[\s]/g,"_").replace(/[.:/\[\]]/g,"")),
    meshes:duplicates(meshes),morphs:duplicates(namedTargets),clips:duplicates(animations)};
  return {id,summary,scene,scenes,nodes,meshes,skins,animations,ambiguous,
    activeMeshNodes:nodes.filter(n=>n.mesh!=null && n.inScene).map(n=>n.index)};
}

export function baseline(spec,id) {
  const data = audit(loadGlb(spec),id);
  for (const [key,value] of Object.entries(data.summary)) {
    check(JSON.stringify(value)===JSON.stringify(spec[key]),"Roster mismatch "+id+"."+key);
  }
  return {...data,path:spec.path};
}

if (isMain(import.meta.url)) {
  for (const {id,model} of selectedCharacters(process.argv.slice(2))) {
    const data = baseline(model,id);
    console.log(report(id,"audit",data),data.activeMeshNodes.length,"mesh nodes,",
      data.animations.length,"clips,",Object.keys(data.ambiguous.nodes).length,"ambiguous node names");
  }
}
