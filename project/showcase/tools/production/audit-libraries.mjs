import { readFileSync } from "node:fs";
import { baseline } from "./audit-glb.mjs";
import { check } from "./glb.mjs";
import { isMain, localFile, readJson, report, roster } from "./workspace.mjs";

function targets(a) {
  const active = new Set();
  const channels = {body:0,weights:0,mixed:0,static:0};
  for (const clip of a.animations) {
    let body = false, morph = false;
    for (const t of clip.tracks) {
      if (t.constant) continue;
      if (t.path==="weights") morph=true;
      else body=true;
      active.add(t.node);
    }
    channels[body ? morph ? "mixed" : "body" : morph ? "weights" : "static"]++;
  }
  return {channels,names:[...active].map(i=>a.nodes[i].name)};
}

export function auditLibraries() {
  const page=readFileSync(localFile("project/showcase/showcase-karakter.html"),"utf8");
  const film=readJson("project/movie-generator/scenes/three/naoki-imajinasi.json");
  const code=readFileSync(localFile("project/movie-generator/engine/naoki_imajinasi.js"),"utf8");
  const jahil=page.match(/jahil:\s*\{\s*glb:\s*"([^"]+)"/)?.[1];
  check(jahil && page.includes('raw : "jahil"'),"Recheck Naoki default in Showcase");
  const libraries = {};
  for (const [id,spec] of Object.entries(roster.libraries)) {
    const a=baseline(spec,id);
    libraries[id]={...a.summary,...targets(a),duplicateClipNames:a.ambiguous.clips};
  }
  const characters = roster.characters.map(c=>{
    const a=baseline(c.model,c.id);
    const hero=c.id==="naoki";
    const showcase=hero?jahil:readJson(c.model.path.replace(".glb","_meta.json")).glb;
    check(showcase==="/"+c.model.path,"Showcase path mismatch "+c.id);
    const movie=hero?film.naoki.model:film.cats.some(x=>x.id===c.id)?"/project/showcase/characters/"+c.id+"/"+c.id+"_showcase.glb":null;
    const bindings=c.libraries.map(id=>{
      const unresolved={},ambiguous={};
      for (const name of libraries[id].names) {
        const refs=a.nodes.filter(n=>n.name===name).map(n=>n.index);
        if (!refs.length) unresolved[name]=refs;
        if (refs.length>1) ambiguous[name]=refs;
      }
      return {id,unresolved,ambiguous};
    });
    return {id:c.id,showcase,movie,sameAsset:movie===showcase,bindings};
  });
  return {libraries,characters,
    movieFiltersMeshByOldName:code.includes("o.name !== 'NaokiMeshyBody'"),
    note:"Exact node names only. A node match does not prove rig or morph compatibility. Body means any varying transform, including face bones."};
}

if (isMain(import.meta.url)) console.log(report("shared","libraries",auditLibraries()));
