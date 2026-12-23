import { Quaternion, Vector3 } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { adaptMixamoDanceArms } from "./arm-clearance.js";
import { bindClip, indexedClips } from "./indexed-clips.js";

const clamp=x=>Math.max(0,Math.min(1,x));

function jahilControls(values) {
  const out={...values};
  for (const side of ["L","R"]) {
    const name="face.blink."+side;
    if (!(name in out)) continue;
    const w=clamp(out[name]);
    out[name]=clamp((w-.45)/.55);
    out["face.HalfLidTop."+side]=Math.min(w/.45,(1-w)/.55);
    out["face.BlinkBot."+side]=w;
  }
  const active = pattern=>Object.entries(values).some(([k,v])=>pattern.test(k) && v>0);
  if (active(/^face\.(blink|Look|Lid|EyeSparkle|PupilShrink)/)) out["face.EyeActive"]=1;
  if (active(/^mouth\.(?!baseSmile)/)) out["face.MouthActive"]=1;
  return out;
}

function instance(gltf,profile,clips) {
  const scene=clone(gltf.scene), nodes=new Map(), primitiveMap=new Map(), rest=[];
  const fail=msg=>{throw new Error(profile.characterId+"/"+profile.revision+" "+msg);};
  function walk(src,obj,current) {
    const index=gltf.parser.associations.get(src)?.nodes;
    if (index!=null) {
      if (nodes.has(index)) fail("duplicate node "+index);
      nodes.set(index,obj);
      current=index;
      primitiveMap.set(index,[]);
    }
    if (obj.isMesh) {
      primitiveMap.get(current)?.push(obj);
      if (obj.isSkinnedMesh) obj.frustumCulled=false;
    }
    const pos=obj.position.clone(), rot=obj.quaternion.clone(), scale=obj.scale.clone(), show=obj.visible;
    const weights=obj.morphTargetInfluences?.slice();
    rest.push(()=>{
      obj.position.copy(pos);
      obj.quaternion.copy(rot);
      obj.scale.copy(scale);
      obj.visible=show;
      if (weights) for (let i=0;i<weights.length;i++) obj.morphTargetInfluences[i]=weights[i];
    });
    src.children.forEach((child,i)=>walk(child,obj.children[i],current));
  }
  walk(gltf.scene,scene);
  const meshes=index=>primitiveMap.get(index) ?? [];
  const joints=new Map();
  for (const [role,refs] of Object.entries(profile.joints)) {
    const unique=new Set();
    for (const {node,skin,sourceName} of refs) {
      if (!nodes.has(node) || gltf.parser.json.nodes[node].name!==sourceName ||
          !gltf.parser.json.skins[skin]?.joints.includes(node)) fail("invalid joint "+role+" node "+node);
      unique.add(nodes.get(node));
    }
    joints.set(role,[...unique]);
  }
  const controls=new Map();
  for (const [role,bindings] of Object.entries(profile.controls)) {
    const apply=bindings.flatMap(b=>{
      if (b.kind==="morph") {
        const outputs=meshes(b.node).filter(o=>Object.hasOwn(o.morphTargetDictionary ?? {},b.target));
        if (!outputs.length) fail("missing morph "+role+" / "+b.target);
        return outputs.map(o=>{
          const index=o.morphTargetDictionary[b.target];
          return v=>{ o.morphTargetInfluences[index]=Math.max(b.range[0],Math.min(b.range[1],v*b.gain)); };
        });
      }
      if (b.kind==="joint") {
        const axis=new Vector3(...b.axis).normalize(), q=new Quaternion();
        return joints.get(b.joint).map(o=>v=>o.quaternion.multiply(q.setFromAxisAngle(axis,
          Math.max(b.rangeRad[0],Math.min(b.rangeRad[1],v)))));
      }
      if (b.kind==="visibility" && nodes.has(b.node)) return [v=>{nodes.get(b.node).visible=v>.5;}];
      fail("unsupported control "+role);
    });
    controls.set(role,apply);
  }
  for (const role of profile.requiredControls ?? []) if (!controls.get(role)?.length) fail("missing required "+role);
  const samplers=new Map();
  const multi=profile.family==="mixamo_multi";
  const stages=multi ? profile.skins.map(s=>nodes.get(s.stageNode)) : [];
  const overlay=multi ? meshes(profile.controls["face.EyeActive"]?.[0].node) : [];
  if (stages.some(x=>!x)) fail("missing transition rig");

  function sample({clip=null,time=0,controls:values={},rotations={}}={}) {
    if (!Number.isFinite(time)) fail("invalid sample time");
    for (const reset of rest) reset();
    if (clip!=null) {
      if (!Number.isInteger(clip)||!clips[clip]) fail("missing clip "+clip);
      if (!samplers.has(clip)) samplers.set(clip,bindClip(clips[clip],nodes,meshes));
      samplers.get(clip)(time);
    }
    // The Jahil file hides inactive stages at ~0.00007, not zero. Choose the dominant
    // stage even at the midpoint of a LINEAR scale transition, preserving full volume.
    if (multi) {
      const scales=stages.map(o=>Math.abs(o.scale.x));
      const current=scales.indexOf(Math.max(...scales));
      stages.forEach((obj,i)=>{
        obj.visible=i===current;
        if (obj.visible) obj.scale.setScalar(1);
      });
    }
    if (clip!=null && clips[clip].adaptArms) {
      scene.updateMatrixWorld(true);
      adaptMixamoDanceArms(joints,profile.skins.length);
    }
    for (const [role,q] of Object.entries(rotations)) {
      if (!joints.has(role) || !q?.isQuaternion) fail("unknown joint or invalid rotation "+role);
      for (const obj of joints.get(role)) obj.quaternion.multiply(q);
    }
    for (const [role,value] of Object.entries(multi?jahilControls(values):values)) {
      if (!controls.has(role) || !Number.isFinite(value)) fail("unknown or invalid control "+role);
      for (const apply of controls.get(role)) apply(value);
    }
    // At neutral the extra eyelids and sclera are stowed just beneath the face.
    // Do not let their triangles peek through the cheeks after compression.
    if (overlay.length) {
      const active=overlay.some(mesh=>mesh.morphTargetInfluences?.some(w=>Math.abs(w)>1e-4));
      for (const mesh of overlay) mesh.visible=active;
    }
    scene.updateMatrixWorld(true);
    return scene;
  }
  sample();
  return {scene,nodes,joints,sample,reset:()=>sample(),meshes};
}

export async function prepareActor(gltf,profile,extra=[]) {
  if (profile.contractVersion!=="1.0" || !["halo_cat","mixamo_multi"].includes(profile.family))
    throw new Error("Unsupported pilot profile");
  const clips=await indexedClips(gltf.parser);
  for (const clip of extra) clips.push({...clip,index:clips.length});
  return {clips,create:()=>instance(gltf,profile,clips)};
}

async function verifiedGlb(loader,path,expected) {
  if (!/^[\w./-]+\.glb$/.test(path) || path.startsWith("/") || path.includes("..")) throw new Error("Invalid model path");
  const response=await fetch("/"+path);
  if (!response.ok) throw new Error("GLB "+response.status+": "+path);
  const buffer=await response.arrayBuffer();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buffer)),n=>n.toString(16).padStart(2,"0")).join("");
  if (hash!==expected) throw new Error("Model changed: "+path);
  return loader.parseAsync(buffer,"");
}

const DEFAULT_HALO_PREVIEW = /^(AN_Popo_(06_sway|chair|run_chase|leap|49_present|back_to_side)|AN_Mixamo_Walk|EX_(shy|cry|laugh))$/;

export async function loadActor(loader,profile,{draft=false,previewUrl,dances=false,haloClips=false}={}) {
  if (profile.state!=="candidate" && !(draft && profile.state==="draft")) throw new Error("Draft requires explicit preview");
  const gltf=await verifiedGlb(loader,previewUrl??profile.asset.glb,profile.asset.sha256);
  const extra=[];
  const targets=new Map(Object.values(profile.joints).map(refs=>[refs[0].sourceName,refs]));
  if (dances) {
    const lib=profile.libraries.find(l=>l.id==="naoki_meshy_raw_anims");
    if (!lib || profile.family!=="mixamo_multi") throw new Error("Dance preview requires matching Jahil rig");
    const source=await verifiedGlb(loader,lib.path,lib.sha256);
    const selected=await indexedClips(source.parser,c=>/^AN_Mixamo_(GangnamStyle|MacarenaDance)$/.test(c.name));
    if (selected.length!==2) throw new Error("Missing dance clips");
    for (const clip of selected) {
      extra.push({...clip,adaptArms:true,tracks:clip.tracks.flatMap(track=>{
        const name=source.parser.json.nodes[track.node].name;
        const refs=targets.get(name);
        if (!refs || refs.length!==profile.skins.length) throw new Error("Incomplete dance binding "+name);
        return refs.map(ref=>({...track,node:ref.node}));
      })});
    }
  }
  if (haloClips && profile.family==="halo_cat") {
    const lib=profile.libraries.find(l=>l.id==="halo_showcase_anims");
    if (!lib) throw new Error("Missing halo_showcase_anims library");
    const source=await verifiedGlb(loader,lib.path,lib.sha256);
    const filter=haloClips instanceof RegExp ? c=>haloClips.test(c.name)
      : Array.isArray(haloClips) ? c=>haloClips.includes(c.name) : c=>DEFAULT_HALO_PREVIEW.test(c.name);
    const selected=await indexedClips(source.parser,filter);
    if (!selected.length) throw new Error("Missing Halo preview clips");
    for (const clip of selected) {
      extra.push({...clip,tracks:clip.tracks.flatMap(track=>{
        const name=source.parser.json.nodes[track.node].name;
        const refs=targets.get(name);
        if (!refs || refs.length!==profile.skins.length) return [];
        return refs.map(ref=>({...track,node:ref.node}));
      })});
    }
  }
  return prepareActor(gltf,profile,extra);
}
