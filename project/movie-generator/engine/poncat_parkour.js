import * as T from 'three'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {SHOWCASE_CHARACTERS} from '../../showcase/engine/showcase_catalog.js'
export {bindShowcaseMotion} from './poncat_motion.js'
import {createHaloExpressiveEyeMaterial,createHaloExpressiveRimMaterial} from './three_2d_stage.js'

export function faceRig(root,acting){
 const uniform=value=>({value})
 const gaze=uniform(new T.Vector2()),smile=uniform(0),upper=uniform(0),lower=uniform(0)
 const squint=uniform(0),pupilScaleUniform=uniform(1),eyeSparkleUniform=uniform(.76)
 const brows=[],mouths=[],rims=[]
 const head=root.getObjectByName('Head')
 root.traverse(o=>{
  if(o.isBone&&/^Brow[LR]$/.test(o.name))brows.push({o,y:o.position.y})
  if(o.morphTargetDictionary?.['Jaw Open']!==undefined)mouths.push(o)
  if(!o.isMesh||!o.geometry.attributes.uv1)return
  const name=o.parent.name+o.name
  if(!name.includes('SM_Mata'))return
  if(o.userData.rim)rims.push(o)
  const fur=[1,.9608,.9294]
  o.material=o.userData.rim
    ?createHaloExpressiveRimMaterial(o.material,smile,upper,lower,squint,fur)
    :createHaloExpressiveEyeMaterial(o.material.map,gaze,smile,uniform(0),upper,lower,squint,fur,{pupilScaleUniform,eyeSparkleUniform})
 })
 return (time,sample,expression)=>{
  const [,x,y,p,u,l,tilt,lift,jaw,happy,turn,ears]=sample(time,acting.beats)
  const clamp=T.MathUtils.clamp
  gaze.value.set(x,y)
  pupilScaleUniform.value=p
  upper.value=clamp(u,0,1)
  lower.value=clamp(l,0,1)
  smile.value=clamp(happy,0,1)
  const state=expression?.()
  if(state){
   const {face,weight}=state
   gaze.value.lerp(new T.Vector2(face.eyeLookX,face.eyeLookY),weight*.63)
   upper.value=T.MathUtils.lerp(upper.value,1-face.blinkTopL,weight*.72)
   lower.value=T.MathUtils.lerp(lower.value,1-face.blinkBotL/.9,weight*.72)
   squint.value=face.squntL*weight
   if(face.eyesClosed)smile.value=Math.max(smile.value,weight)
  }else squint.value=0
  for(const rim of rims)rim.visible=smile.value<.48
  head.rotateY(turn)
  for(const {o,y:rest} of brows){
   const side=o.name.endsWith('L')?1:-1
   o.position.y=T.MathUtils.lerp(rest+lift,o.position.y,state?.weight??0)
   o.rotation.z=T.MathUtils.lerp(side*tilt,o.rotation.z,state?.weight??0)
   root.getObjectByName('Ear'+o.name.at(-1)).rotateZ(-side*ears)
  }
  for(const o of mouths){
   const dict=o.morphTargetDictionary,weights=o.morphTargetInfluences
   weights.fill(0)
   const shock=clamp(-tilt*5,0,1)*(1-smile.value)
   o.scale.x=1-.49*shock
   weights[dict['Mouth O']]=clamp(jaw,0,1)*shock
   weights[dict['Jaw Mid']]=clamp(1-Math.abs(jaw*2-1),0,1)*(1-.8*shock)
   weights[dict['Jaw Open']]=clamp(jaw*2-1,0,1)*(1-.8*shock)
   weights[dict.Smile]=smile.value*.6
   if(state)for(const [key,index] of Object.entries(dict)){
    weights[index]=T.MathUtils.lerp(weights[index],state.mouth[key]??0,state.weight)
   }
  }
 }
}

export async function loadPoncat(loader){
 const entry=SHOWCASE_CHARACTERS.find(c=>c.id==='poncat')
 const meta=await (await fetch(entry.metaUrl)).json()
 const draco=new DRACOLoader().setDecoderPath('/project/showcase/node_modules/three/examples/jsm/libs/draco/gltf/')
 try{
  const [asset,library]=await Promise.all([loader.setDRACOLoader(draco).loadAsync(meta.glb),loader.loadAsync(meta.animationLibrary)])
  asset.library=library.animations
  const root=asset.scene
  asset.firelight={value:0}
  root.traverse(o=>{
   if(!o.isMesh)return
   const m=o.material,map=m.map||m.emissiveMap
   o.userData.rim=/Tepi mata/i.test(m.name)
   if(map)map.colorSpace=T.SRGBColorSpace
   o.material=new T.MeshLambertMaterial({map,color:map?0xffffff:m.emissive,fog:false,side:T.DoubleSide})
   // Keep the showcase's baked cream palette, with a warm edge for overlapping paws.
   o.material.onBeforeCompile=shader=>{
    shader.uniforms.firelight=asset.firelight
    shader.fragmentShader='uniform float firelight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float facing = smoothstep(.02,.38,abs(normal.z));
     float light = smoothstep(-.55,.65,dot(normal,normalize(vec3(-.4,.8,.45))));
     float cel=smoothstep(.29,.35,light);
     float pencil=smoothstep(.60,.97,sin(dot(gl_FragCoord.xy,vec2(.91,-1.17))));
     outgoingLight = diffuseColor.rgb * mix(vec3(.51,.40,.50),vec3(1.,.96,.87),.55*light+.45*cel);
     outgoingLight *= 1.-.16*pencil*(1.-cel);
     outgoingLight += vec3(.72,.21,.025)*firelight*(1.-abs(normal.z));
     outgoingLight *= mix(vec3(.35,.23,.22),vec3(1.),facing);
     #include <opaque_fragment>`)
   }
   o.frustumCulled=false
  })
  const bounds=new T.Box3().setFromObject(root,true)
  root.scale.multiplyScalar(1.46/(bounds.max.y-bounds.min.y))
  return asset
 }finally{
  draco.dispose()
 }
}

// Poncat has separate skinned paws and a four-segment tail.
export function footContacts(root){
 const feet=['SM_KakiL','SM_KakiR','SM_TanganL','SM_TanganR'].map(name=>root.getObjectByName(name))
 const probe=new T.Vector3()
 const points=feet.map(foot=>{
  const pos=foot.geometry.attributes.position
  const ids=[]
  for(let i=0;i<pos.count;i++)if(pos.getY(i)<(foot.name.includes('Tangan')?.95:.32))ids.push(i)
  return ids
 })
 return ()=>{
  let low=Infinity,wall=Infinity
  feet.forEach((foot,j)=>{
   for(const i of points[j]){
    foot.getVertexPosition(i,probe).applyMatrix4(foot.matrixWorld)
    low=Math.min(low,probe.y)
    wall=Math.min(wall,probe.z)
   }
  })
  return {low,wall}
 }
}
