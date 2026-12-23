import {prepare,perform,facial,reach} from './naoki_acting.js'
import * as T from 'three'

export async function direct({scene,camera,renderer,naoki,cats,naokiGltf,animLib,faceLib,playOnly,doorPivot,bowl,pillows,rug,inkTime,fgPlant}){
 const cuts=await (await fetch(new URL('../scenes/three/naoki-episode.json',import.meta.url))).json()
 const screen=document.createElement('canvas')
 screen.width=960;screen.height=540
 renderer.domElement.after(screen);renderer.domElement.hidden=true
 const g=screen.getContext('2d'),pi=Math.PI,sin=Math.sin
 const actors={naoki,...Object.fromEntries(cats.map(c=>[c.cfg.id,c.actor]))}
 const ids=cats.map(c=>c.cfg.id)
 renderer.toneMappingExposure=.92
 for(const [id,a] of Object.entries(actors)){
  prepare(a,id==="naoki")
  if(id==="naoki")a.model.traverse(o=>{if(/^DonorTangan/.test(o.name))o.visible=false})
  a.model.scale.multiplyScalar(id==='naoki'?1.12:id==='bambang'?1:id==='ido'||id==='popo'?.75:.84)
  a.model.traverse(o=>{if(o.isMesh){o.material.onBeforeCompile=()=>{};o.material.needsUpdate=true}})
 }
 const city=new T.Group();scene.add(city)
 function mesh(parent,geo,color,x,y,z){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color}))
  parent.add(m);m.position.set(x,y,z);return m
 }
 const palette=[0xf65758,0xffc536,0x38b9b1,0x387ed7]
 for(let i=0;i<20;i++){
  const x=(i%2?1:-1)*(1.85+(i%5)*.48),z=-2.1+(i%4)*.39
  const h=.5+(i*7%9)*.24
  mesh(city,new T.BoxGeometry(.44,h,.44),palette[i%4],x,h/2,z)
  mesh(city,new T.ConeGeometry(.38,.58,8),palette[(i+1)%4],x,h+.29,z)
  mesh(city,new T.BoxGeometry(.14,.22,.03),0x573051,x,h-.22,z+.23)
 }
 for(let i=0;i<26;i++){
  const x=i*.32-4,y=3.3-.47*Math.cos(x*1.6)
  mesh(city,new T.SphereGeometry(.09),palette[i%4],x,y,-2)
 }
 const crowns={}
 for(const [id,a] of Object.entries(actors)){
  const hat=crowns[id]=new T.Group();scene.add(hat)
  mesh(hat,new T.CylinderGeometry(.27,.24,.12,24),0xffac09,0,0,0)
  for(let i=0;i<7;i++){
   const x=.22*sin(i*2*pi/7),z=.22*Math.cos(i*2*pi/7)
   mesh(hat,new T.ConeGeometry(.12,.22,5),0xffcb16,x,.14,z)
   mesh(hat,new T.SphereGeometry(.042),0xff564d,x,.25,z)
  }
 }
 const soup=mesh(bowl,new T.CylinderGeometry(.39,.39,.02),0xff861f,0,.13,0)
 for(let i=0;i<10;i++)mesh(soup,new T.SphereGeometry(.065),i%2?0xffefa1:0x63bd45,.29*sin(i*2),.02,.21*Math.cos(i))
 const clip=(lib,name)=>lib.animations.find(a=>a.name===name)
 const masked=new Map()
 function layer(c,face=false){
  if(!c)return null
  const key=c.name+face
  if(!masked.has(key)){
   const tracks=c.tracks.filter(tr=>facial(tr.name)===face)
   masked.set(key,new T.AnimationClip(key,c.duration,tracks))
  }
  return masked.get(key)
 }
 fgPlant.visible=false
 return n=>{
  const t=(n-1)/30,j=Math.min(30,1+Math.floor(t/3)),u=t/3-j+1,k=u*u*(3-2*u),arc=sin(pi*u)
  const {cast,text,camera:mode,face,speaker,action}=cuts[j-1]
  const wide=[1,8,10,15,16,21,28,29,30].includes(j)
  inkTime.value=t;city.visible=j>=10&&j!==22
  rug.material.color.set(city.visible?0x48bfff:0xffffff)
  doorPivot.rotation.y=j===1?1.6:j===2?1.6*(1-k):0
  bowl.visible=[6,12,20].includes(j);soup.visible=j!==6
  bowl.position.set(0,.42+.03*sin(t*8),1.35)
  pillows.forEach((p,i)=>{
   p.visible=[13,16,29].includes(j)
   p.scale.set(2.1,1.4,1.6)
   p.position.set(j===16?0:(i-3)*.95,j===16?.16+i*.26:.15+(j===29?arc*(1+i%3)*.65:0),j===29?1.4:.45)
   p.rotation.set(0,i*.11,j===29?u*(i+2):0)
  })
  const extras=ids.filter(id=>!cast.includes(id))
  for(const [id,a] of Object.entries(actors)){
   const i=cast.indexOf(id),e=extras.indexOf(id),hero=id==='naoki',hat=crowns[id]
   hat.visible=false
   a.group.scale.setScalar(1)
   a.group.visible=a.shadow.visible=i>=0||(!hero&&wide)
   if(!a.group.visible)continue
   let x=(i-(cast.length-1)/2)*1.19,y=0,z=.55,yaw=-x*.17
   if(i<0){
    x=(e%6-2.5)*.99;z=e<6?-.65:.96
    if(e>=6)x+=(x<0?-.39:.39)
    if(j===8||j===21){const r=e*2*pi/extras.length+(j===21?t*.8:0);x=2.46*sin(r);z=.28+1.63*Math.cos(r);yaw=pi+r}
    if(j===1&&e<3){x=-2+e;y=.97;z=-2.25}
   }
   if(hero&&j<=2){x=j===1?3.1-k:2.5;z=-1.55;yaw=j===1?-.8:2.7}
   if(mode==='shoulder'&&hero){z=1.65;yaw=2.75}
   if(mode==='close')z=.65
   if(mode==='dutch'){z=i?.95:-.45;y=i?0:.5*arc}
   if(j===23&&id==='ido')z=-.7
   if(j===16&&hero)y=1.85
   if(j===15&&i===0){y=.98;z=-2.13}
   if(j===13&&hero){x=k-.5;y=.3+.61*arc}
   if(j===18||j===19){x+=1.4-2.8*k;yaw=-1; y=.16*Math.abs(sin(t*9))}
   if([3,10,28].includes(j))y+=.38*Math.max(0,sin(u*6+i+e*.44))
   if(j===29&&i>=0)y=.45*arc
   if(mode==='give'){
    if(i===1)a.group.scale.setScalar(.78)
    yaw=hero?1.12:-.42
    x=hero?-.35:i===1?.38:1.52
   }
   if(j===18)x+=hero?1.38:-1.15
   if(j===13&&hero)y=.3+.63*Math.sin(Math.PI*T.MathUtils.smoothstep(u,.22,.73))
   if(j===16&&hero)y=1.87
   if(j===30&&i<0&&e>=6)x+=x<0?-.15:.15
   const cat=cats.find(c=>c.cfg.id===id)
   const phase=cat?.cfg.offset||0,local=3*u
   const speak=speaker===id||speaker==='all'||j===5&&id==='belang'||j===27&&hero
   const speech=speak?T.MathUtils.smoothstep(local,.25,.5)*(1-T.MathUtils.smoothstep(local,2.22,2.57)):0
   const lib=hero?naokiGltf:animLib
   const get=name=>clip(lib,'AN_Popo_'+name)||clip(lib,name)
   const neutral=faceLib.animations[21]
   const base=hero?get('06_sway'):neutral
   let motion=hero?({1:'redirect_invite_lr',2:'catch',4:'25_glance',9:'43_explain',10:'spin_star',11:'47_point',13:'12_kicks',16:'chair',18:'run_chase',23:'25_glance',24:'46_soften',25:'49_present',26:'43_explain',27:'43_explain',28:'high_arm_sway',29:'06_sway',30:'chair'}[j]):action
   if(!hero&&i<0)motion=j===28?'AN_Mixamo_SillyDancing':j===21?'AN_Mixamo_FastRun':j===1?'idle':'06_sway'
   if(!hero&&[5,11,14,28].includes(j)&&i>=0)motion=cat.heboh?.name
   if(!hero&&[18,19].includes(j))motion='AN_Mixamo_FastRun'
   if(id==='bobol'&&[1,6,15,30].includes(j))motion='sleep'

   const pose=!hero&&i>=0&&({3:[36,20,8,37,62,23][i],4:64,6:i?32:77,7:27,8:63,12:i?19:77,13:36,15:16,16:45,17:[2,45,74,6][i],20:i?77:37,21:39,22:52,23:i===1?26:10,24:51,26:22,27:75,29:15,30:20})[j]
   if(!hero&&i>=0){
    motion=({3:'AN_Mixamo_Waving2',4:'high_arm_sway',6:i?'sleep':'table_hold_talk',7:'43_explain',8:'49_present',12:i?'cheek_talk':'table_hold_talk',13:'AN_Mixamo_Waving2',15:'43_explain',17:'plead_hands_cheek',20:i?'cheek_talk':'43_explain',21:'06_sway',22:'sit',23:i===1?'43_explain':'sit',24:'43_explain',26:'06_sway',27:'sit',29:'side_dodge',30:'AN_Mixamo_Waving2'})[j]||motion
   }
   const body=!hero&&([6,8,12,17,20,22,23,24,26,27].includes(j)||j===1)?(faceLib.animations[(pose||face)-1]||neutral):get(motion)||base
   const weight=body===base?0:[18,19,30,16].includes(j)?1:T.MathUtils.smoothstep(local,.05,.54)*(1-.8*T.MathUtils.smoothstep(local,2.43,3))
   const expression=faceLib.animations.find(c=>c.name.startsWith('FACE_'+String(pose|| (i<0&&j!==28?22:face)).padStart(2,'0')+'_'))
   for(const [bone,q] of a.rest)bone.quaternion.copy(q)
   playOnly(a,[[layer(base),1-weight,t+phase],[body===base?null:layer(body),weight,local+phase*.35],
    [layer(hero?get(j===23?'EX_fear':'EX_laugh'):expression,true),.93,local+phase]])
   const glance=mode==='give'?(hero?1:-1):j===23?1:Math.sign(-x)*.6
   perform(a,t,phase,glance* Math.sin(Math.PI*Math.min(1,u*1.13)),speech,[22,23,24].includes(j)?0:1)
   if(j===22){a.bones.Head?.rotateX(.24*arc);a.bones.Head?.rotateZ(-.27*arc)}
   if(!hero&&body.name.startsWith("FACE_")){
    const beat=sin(Math.PI*u)
    a.bones.Chest?.rotateX(.13*beat)
    for(const side of ["L","R"]){
     const lift=([8,17,26,27].includes(j)?.91:.32)*beat
     a.bones["UpperArm"+side]?.rotateX(lift*.54)
    }
   }
   if(i>=0&&[3,8,13,17,28].includes(j)&&!hero)y+=.21*Math.max(0,sin(local*5.1-i*.7))**2
   a.group.position.set(x,y,z);a.group.rotation.set(0,yaw,j===29?-.83*k:.045*sin(7*t+e))
   a.group.updateMatrixWorld(true)
   if(!hero&&y===0&&[6,12,20].includes(j)){
    const side=x<0?'L':'R'
    reach(['Hand','Forearm','UpperArm'].map(key=>a.bones[key+side]),new T.Vector3(Math.sign(x)*.33,.57,1.22),.8*arc)
   }
   const b=new T.Box3()
   const v=new T.Vector3()
   a.model.traverseVisible(o=>{
    if(!o.isMesh)return
    const count=o.geometry.attributes.position.count
    for(let r=0;r<count;r+=Math.max(1,Math.floor(count/180)))b.expandByPoint(o.getVertexPosition(r,v).applyMatrix4(o.matrixWorld))
   })
   if(!hero)a.group.position.y+=y+.045-b.min.y
   if(j===13&&hero){
    for(const side of ['L','R']){
     const step=side==='L'?.17:-.17
     reach(['Foot','Shin','Thigh'].map(key=>a.bones[key+side]),new T.Vector3(x+step,.38,z+.09),1-T.MathUtils.smoothstep(y,.3,.49))
    }
   }
   a.shadow.position.set(x,.045,z)
   a.shadow.visible=y<.25
   hat.visible=j===15&&i===0||j===16&&hero||[18,19].includes(j)&&id==='popo'||[20,21].includes(j)&&id==='pobo'||j>=26&&(!hero||j>=28)
   if(hat.visible){
    b.translate(new T.Vector3(0,y+.045-b.min.y,0))
    hat.position.set((b.min.x+b.max.x)/2,b.max.y-(hero?.09:.22)+(mode==='give'?.75*Math.max(0,1-1.9*k):0),(b.min.z+b.max.z)/2)
    if(hero)hat.position.set((b.min.x+b.max.x)/2,b.max.y+b.min.y-.13,z)
    if(mode==='give'&&i===1){
     const lift=T.MathUtils.smoothstep(u,.1,.59)
     hat.position.x=T.MathUtils.lerp(-.04,hat.position.x,lift)
     hat.position.y=T.MathUtils.lerp(1.01,b.max.y-.16,lift)+.09*sin(pi*lift)
     hat.position.z=z+.06
     const bones=naoki.bones
     for(const side of ['L','R']){
      const target=hat.position.clone()
      target.x-=.09
      target.y-=.04
      target.z+=side==='L'?-.21:.21
      reach(['Hand','Forearm','UpperArm'].map(key=>bones[key+side]),target,1-T.MathUtils.smoothstep(u,.59,.86))
     }
    }
    hat.rotation.z=.12*sin(t*5+e)
   }
  }
  let [x,y,z,h,f]=({door:[1.75,.44,.7,.91,54],close:[.1,1.27,2.51,1.36,50],high:[0,5,3,.5,57],circle:[0,6,2,.45,54],quiet:[0,.8,2.91,.79,45],shoulder:[.12,1.4,3.91,1.06,46],tower:[0,1.85,5,1.8,55],low:[0,.35,3.3,.94,48],king:[0,.65,4.6,1.29,55],pov:[0,1.55,4.8,.84,57],wish:[0,1.1,3.48,.94,54],give:[0,1.45,3.78,.92,48]})[mode]||[0,wide?2.6:1.4,wide?5.25:4.04,wide?1.08:1.01,53]
  const pan=[18,19].includes(j)?1.35-2.7*k:j===11?k-.5:0
  if(j===13||j===18||j===19){h=1.21;z=4.75}
  if(j===2)h=1.05
  if(j===22){z=2.42;h=.68}
  if(j===27){z=3.39;h=1.02}
  if(j===16){h=2;z=5.35}
  if(j===22){h=.62;z=2.32}
  if(j===24)x=.42
  if(j===13)h=1.44
  if(j===28||j===30||j===10)z=4.81
  camera.position.set(x+pan+(u-.5)*.36,y+.09*arc,z-.21*k)
  camera.lookAt(j===2?2.6:pan,h,j===2?-1.6:.38)
  camera.rotateZ(mode==='dutch'||j===19||j===29?-.16+.17*k:.022*sin(t*3))
  camera.fov=f;camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  g.drawImage(renderer.domElement,0,0)
  g.font='bold 28px Trebuchet MS, sans-serif';g.textAlign='center'
  const w=g.measureText(text).width+52
  g.fillStyle='#292039ed';g.beginPath();g.roundRect(480-w/2,468,w,52,26);g.fill()
  g.fillStyle='#fff5cb';g.fillText(text,480,504)
  if(j===30&&u>=.86){g.fillStyle='rgba(255,255,255,'+Math.max(0,1-(u-.86)*10)+')';g.fillRect(0,0,960,540)}
  return screen
 }
}
