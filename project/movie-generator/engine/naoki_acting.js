import * as T from 'three'

export const facial = name=>/^(Brow|Gaze|Ear|SM_Mata|Mata|Kelopak|SM_Rongga|Rongga|Alis)/i.test(name)
const smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
const vec=()=>new T.Vector3()
const point=o=>o.getWorldPosition(vec())

// The visible Meshy surface has no authored face targets. Build local deltas once.
function faceTargets(mesh){
 const g=mesh.geometry,p=g.attributes.position
 const blink=new Float32Array(p.count*3),talk=blink.slice(),smile=blink.slice()
 for(let i=0;i<p.count;i++){
  const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i)
  if(z<.19||y<.99||y>1.58)continue
  const front=smooth(z,.19,.29),eye=front*(1-smooth(Math.abs(x-.159),.089,.15))
  blink[3*i+1]=(1.356-y)*eye*(1-smooth(Math.abs(y-1.356),.073,.15))*.88
  const lip=front*(1-smooth(x,.105,.197))*(1-smooth(Math.abs(y-1.17),.075,.158))
  talk[3*i+1]=lip*(1.247-y)*.16
  smile[3*i+1]=lip*smooth(x,.03,.136)*.015
 }
 g.morphTargetsRelative=true
 g.morphAttributes.position=[blink,talk,smile].map(a=>new T.BufferAttribute(a,3))
 mesh.updateMorphTargets()
}

// Limited CCD with a wrist target. Rotate in the parent's coordinates without stretching bones.
export function reach(chain,target,weight){
 const [tip,...joints]=chain
 if(!weight||chain.some(o=>!o))return
 for(let pass=0;pass<4;pass++)for(const joint of joints){
  const local=o=>joint.parent.worldToLocal(o).sub(joint.position).normalize()
  const delta=new T.Quaternion().setFromUnitVectors(local(point(tip)),local(target.clone()))
  joint.quaternion.premultiply(new T.Quaternion().slerp(delta,weight*.64))
 }
}

export function prepare(a,hero){
 a.bones={}
 a.faces=[]
 a.model.traverse(o=>{
  if(o.isBone)a.bones[o.name.replaceAll('.','')]=o
  if(o.isMesh&&o.morphTargetDictionary)a.faces.push(o)
 })
 if(hero){
  a.skin=a.model.getObjectByName('NaokiMeshyBody')
  faceTargets(a.skin)
 }
 a.rest=new Map(Object.values(a.bones).map(b=>[b,b.quaternion.clone()]))
}

export function perform(a,t,phase,look,speech,mood){
 const b=a.bones
 const blink=1-smooth(Math.abs((t+phase)%2.49-1.47),.013,.103)
 const syllable=speech*(.5+.32*Math.sin(26*t)+.18*Math.sin(43*t))
 if(a.skin){
  const w=a.skin.morphTargetInfluences
  w[0]=blink;w[1]=.72*syllable;w[2]=mood*.6
 }else for(const m of a.faces){
  for(const [name,i] of Object.entries(m.morphTargetDictionary)){
   if(name.startsWith('Blink'))m.morphTargetInfluences[i]=blink
   if(name==='Jaw Open')m.morphTargetInfluences[i]=syllable*.78
   if(name.startsWith('Squint'))m.morphTargetInfluences[i]=.48*mood*(.5+.5*Math.sin(t*4+phase))
   if(name==='Frown')m.morphTargetInfluences[i]=1-mood
   if(name==='Laugh')m.morphTargetInfluences[i]=mood*syllable*.62
   if(name==='Smile')m.morphTargetInfluences[i]=mood*.68
  }
 }
 b.Head?.rotateY(look*.32+.064*Math.sin(3*t+phase))
 b.Head?.rotateX(.056*Math.sin(4*t+phase)+.11*speech*Math.sin(9*t))
 b.Chest?.rotateZ(.034*Math.sin(t*3+phase))
 b.Gaze?.rotateY(.24*look)
}
