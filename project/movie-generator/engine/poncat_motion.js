import * as T from 'three'
import {gallop} from './feline_stride.js'
import {evaluateExtremeWebState} from '../../showcase/engine/showcase_catalog.js'

// Sample by scene time so scrubbing and offline capture give identical poses.
export function bindShowcaseMotion(bones,library,motion,scale=.47){
 const rest=Object.values(bones).map(b=>[b,b.position.clone(),b.quaternion.clone()])
 const clips=new Map()
 const q=new T.Quaternion()
 const pos=new T.Vector3()
 for(const name of new Set([motion.run,motion.jump,...motion.expressions.map(([m])=>'EX_'+m)])){
  const clip=library.find(c=>c.name===name)
  if(!clip)throw Error('Missing Halo motion: '+name)
  const tracks=[]
  for(const track of clip.tracks){
   const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(track.name)
   const bone=bones[nodeName]
   if(!bone||nodeName==='Root'||nodeName.startsWith('IK'))continue
   if(propertyName==='quaternion'||(propertyName==='position'&&/^(Hips|Brow)/.test(nodeName))){
    tracks.push({bone,propertyName,sampler:track.createInterpolant()})
   }
  }
  clips.set(name,{tracks,duration:clip.duration})
 }
 const smooth=T.MathUtils.smoothstep
 function sampleClip(name,phase,weight,expression=false,standing=0){
  if(!weight)return
  const clip=clips.get(name)
  for(const {bone,propertyName,sampler} of clip.tracks){
   let w=weight
   if(expression){
    if(bone.name==='Head')w*=.48
    else if(!/^(Ear|Brow|Gaze)/.test(bone.name))w*=standing
   }
   if(!w)continue
   const values=sampler.evaluate(phase*clip.duration)
   if(propertyName==='quaternion'){
    q.fromArray(values).normalize()
    if(expression&&bone.name==='Head')bone.quaternion.multiply(q.slerp(identity,1-w))
    else bone.quaternion.slerp(q,w)
   }else{
    pos.fromArray(values)
    // The course already supplies the jump arc.
    if(name===motion.jump)pos.y=bone.position.y
    bone.position.lerp(pos,w)
   }
  }
 }
 const identity=new T.Quaternion()
 return {
  reset(){
   for(const [bone,p,r] of rest){bone.position.copy(p);bone.quaternion.copy(r)}
  },
  weight(t){
   const [a,b,c,d]=motion.blend
   return smooth(t,a,b)*(1-smooth(t,c,d))
  },
  locomotion(x,t,jumps,w,ground=1){
   const phase=T.MathUtils.euclideanModulo(x/motion.stride,1)
   sampleClip(motion.run,phase,w)
   const jump=jumps.find(j=>t>=j.start&&t<j.end)
   if(jump){
    const u=(t-jump.start)/(jump.end-jump.start)
    const air=smooth(u,0,.21)*(1-smooth(u,.77,1))
    sampleClip(motion.jump,u,w*air)
    ground*=1-air
   }
   bones.Tail01.quaternion.premultiply(q.setFromAxisAngle(axis,-1.04*w))
   return gallop(bones,phase,motion.stride/scale,w*ground)*scale
  },
  expression(clock,w){
   const cue=motion.expressions.find(([,a,b])=>a<=clock&&clock<b)
   if(!cue)return null
   const [mood,a,b]=cue,u=(clock-a)/(b-a)
   const state=evaluateExtremeWebState(mood,u)
   state.weight=smooth(u,0,.18)*(1-smooth(u,.8,1))
   sampleClip(state.clipName,u,state.weight,true,1-w)
   return state
  }
 }
}
const axis=new T.Vector3(1,0,0)
