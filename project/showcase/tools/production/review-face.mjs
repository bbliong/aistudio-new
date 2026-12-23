import { writeFileSync } from "node:fs";
import { loadGlb } from "./glb.mjs";
import { readJson,localFile } from "./workspace.mjs";

const result={};
for(const [id,entry] of Object.entries(readJson("production/registry/candidate.json").candidates)){
  const profile=readJson(entry.profile);
  const {doc}=loadGlb({path:profile.asset.glb,sha256:profile.asset.sha256});
  const controls={};
  for(const [name,refs] of Object.entries(profile.controls)){
    if(!/^(face|mouth)\./.test(name))continue;
    controls[name]=refs.map(({node,target,kind})=>{
      if(kind!=="morph")return {kind};
      const mesh=doc.meshes[doc.nodes[node].mesh];
      const index=mesh.extras?.targetNames?.indexOf(target)??-1;
      if(index<0)throw new Error(id+" missing "+target);
      const extrema=mesh.primitives.flatMap(p=>{
        const a=doc.accessors[p.targets?.[index]?.POSITION];
        return a?.min && a.max ? [...a.min,...a.max] : [];
      });
      return {node,target,maxAxisDelta:extrema.length?Math.max(...extrema.map(Math.abs)):null};
    });
  }
  const weak=Object.keys(controls).filter(n=>!controls[n].some(r=>r.maxAxisDelta>1e-5));
  result[id]={revision:entry.revision,sha256:profile.asset.sha256,roles:Object.keys(controls).length,weak,
    joints:Object.keys(profile.joints),embeddedClips:doc.animations?.length??0,controls};
  console.log(id,result[id].roles,weak);
}
writeFileSync(localFile("production/reviews/rig-audit")+"/face.json",JSON.stringify(result,null,2)+"\n");
