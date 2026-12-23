import { InterpolateDiscrete, InterpolateLinear, NumberKeyframeTrack, QuaternionKeyframeTrack, VectorKeyframeTrack } from "three";

// Resolve by glTF index. Names can repeat for each transition rig.
export async function indexedClips(parser, select = () => true) {
  const accessors = new Map();
  function read(index) {
    if (!accessors.has(index)) accessors.set(index,parser.getDependency("accessor",index));
    return accessors.get(index);
  }
  return Promise.all((parser.json.animations ?? []).filter(select).map(async (clip,index)=>{
    const tracks = await Promise.all(clip.channels.map(async ({sampler,target})=>{
      const {node,path} = target;
      const {input,output,interpolation="LINEAR"} = clip.samplers[sampler];
      if (!["LINEAR","STEP"].includes(interpolation)) throw new Error("Unsupported pilot interpolation: "+interpolation);
      const [time,value] = await Promise.all([read(input),read(output)]);
      const Track = path==="rotation" ? QuaternionKeyframeTrack : path==="weights" ? NumberKeyframeTrack : VectorKeyframeTrack;
      const source = new Track(node+"."+path,time.array,value.array,
        interpolation==="STEP" ? InterpolateDiscrete : InterpolateLinear);
      return {node,path,source,last:time.array[time.count-1]};
    }));
    return {index,name:clip.name,duration:Math.max(...tracks.map(t=>t.last)),tracks};
  }));
}

export function bindClip(clip,nodes,meshes) {
  const samples = clip.tracks.map(({node,path,source})=>{
    const sample=source.createInterpolant();
    const object=nodes.get(node);
    if (!object) throw new Error("Missing clip target "+node);
    if (path==="weights") {
      const outputs=meshes(node).map(o=>o.morphTargetInfluences).filter(Boolean);
      if (!outputs.length || outputs.some(x=>x.length!==source.getValueSize())) throw new Error("Morph width mismatch "+node);
      return time=>{
        const weights=sample.evaluate(time);
        for(const output of outputs) for(let i=0;i<weights.length;i++) output[i]=weights[i];
      };
    }
    const out=object[{translation:"position",rotation:"quaternion",scale:"scale"}[path]];
    if (!out) throw new Error("Unsupported track "+path);
    return time=>out.fromArray(sample.evaluate(time));
  });
  return t=>{
    const time=Math.max(0,Math.min(clip.duration,t));
    for(const apply of samples) apply(time);
  };
}
