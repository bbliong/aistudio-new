import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {citySurfaces} from './rooftop_surfaces.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const cfg=await (await fetch(new URL('../scenes/three/ido-rooftops.json',import.meta.url))).json()
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,16/9,.04,80)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(cfg.width,cfg.height,false)
document.body.append(renderer.domElement)
scene.background=new T.Color(0xa2def7)
scene.fog=new T.FogExp2(0xffdabf,.064)
const forest=new URLSearchParams(location.search).has('forest')
const poncat=new URLSearchParams(location.search).has('poncat')
const castleMode=new URLSearchParams(location.search).has('castle')
const castlePath=castleMode?await (await fetch(new URL('../scenes/three/ido-castle.json',import.meta.url))).json():null
const approach=poncat&&castleMode?(await import('./poncat_course.js')).gallopCourse(cfg,castlePath):0
const road=approach?(await import('./canal_path.js')).canalPath(castlePath.district.bends):null
window.parkourCapture={frameCount:cfg.frameCount,qaFrames:castlePath?.qaFrames??cfg.qaFrames}
const key=new T.DirectionalLight(0xfff1da,1.66)
key.position.set(-4,8,4)
scene.add(key,new T.HemisphereLight(0xfffcf7,0xffc0af,2.21))
const {sin,cos,PI,min,max}=Math, tau=2*PI
const smooth=t=>T.MathUtils.smoothstep(t,0,1)
let seed=177
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const materials=new Map()
function mesh(g,c,x,y,z,parent=scene){
 if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}))
 const obj=new T.Mesh(g,materials.get(c))
 parent.add(obj);obj.position.set(x,y,z);return obj
}
const sphere=new T.SphereGeometry(1,16,12)
function oval(x,y,z,a,b,d,c,parent){
 const o=mesh(sphere,c,x,y,z,parent);o.scale.set(a,b,d);return o
}
const box=(x,y,z,a,b,d,c,r=.04)=>mesh(new RoundedBoxGeometry(a,b,d,2,r),c,x,y,z)
function shadow(x,z,a,d,opacity){
 const o=oval(x,.008,z,a,.006,d,0x974953)
 o.material=new T.MeshBasicMaterial({color:0x924749,transparent:true,opacity,depthWrite:false})
 return o
}
// Rooftops along +X. The camera travels on the near (+Z) side.
const sky=new T.Mesh(new T.SphereGeometry(66,40,30),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;void main(){
 vec3 d=normalize(ray);float h=smoothstep(-.14,.54,d.y);
 vec3 sky=mix(vec3(1.,.77,.54),vec3(.18,.54,.79),h);
 sky+=vec3(.16,.19,.23)*(1.-smoothstep(.095,.10,distance(d,normalize(vec3(-.24,.19,-1.)))));
 sky+=vec3(.16,.1,.03)*pow(max(0.,dot(d,normalize(vec3(.28,.18,-1.)))),12.);
 gl_FragColor=vec4(sky,1.);}`
}))
scene.add(sky)
const distance=t=>{
 const u=max(0,t-cfg.launch),v=max(0,min(t,cfg.finish)-cfg.stop)
 return cfg.speed*((u<.4?u*u/.8:min(t,cfg.finish)-cfg.launch-.2-v*v/(2*(cfg.finish-cfg.stop)))-approach)
}
const tube=(x,y,z,r,h,c)=>mesh(new T.CylinderGeometry(r,r,h,20),c,x,y,z)
const beam=(a,b,r,c)=>{
 const v=new T.Vector3(...a),w=new T.Vector3(...b),m=v.clone().lerp(w,.5)
 const p=tube(m.x,m.y,m.z,r,v.distanceTo(w),c)
 p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize())
}
const cream=0xffe4ad, ink=0x394360, rust=0xbd5146, jade=0x299399
const decks=cfg.decks??[[-12,6.12,0,0xff995f],[6.4,9.54,.64,jade],[10.36,13.25,1.18,0xda6554],[15.15,26.9,0,jade],[32,38.1,0,0xe07759],[38.65,42.25,0,ink],[46,66,0,0xde6453]]
const padX=distance(cfg.pad??8.79+approach)
let wind,shots,acting,paint
if(castleMode){
 document.title=(poncat?'Poncat':'Ido')+' · Kastil Naga'
 const {buildCastle}=await import('./ido_castle.js')
 const castle=await buildCastle({scene,sky,decks,padX,distance,mesh,box,beam,tube,rand,poncat,road,path:castlePath,cfg})
 acting=castle.acting
 paint=castle.paint
 wind=castle.update
 shots=castle.shots
}else if(forest){
 document.title='Ido · Hutan Bintang'
 const {buildForest}=await import('./ido_forest.js')
 wind=buildForest({scene,sky,decks,padX,distance,mesh,box,beam,tube,rand})
}else{
const {plane,tiles,bricks,metal}=citySurfaces(scene)
for(let i=-12;i<30;i++){
 const x=i*3.4
 for(let k=0;k<4;k++)oval(x+.74*k,2.6+sin(i*7)*1.4+.65*sin(k),-15,1.35,.53+.23*rand(),.9,0xffecda)
 for(const z of [-12,-7]){
  const h=rand()*3.4-1.5,u=x+(z===-7?1.4:0)
  const c=[0x6e89ab,0xf49972,0x84bebe,0xffcf8c,0xdb7d67][Math.floor(rand()*5)]
  box(u,h-4,z,3.32,8,3,c)
  plane(bricks,u,h-3,z+1.503,3.31,5.99,1.1,2,c)
  plane(bricks,u+1.663,h-3,z,3,5.99,1,2,c,'x')
  box(u,h-.19,z+1.513,3.3,.15,.04,0x91565a,.01)
  tube(u+1.45,h-2.24,z+1.59,.049,4.5,ink)
  box(u,h,z,3.48,.21,3.16,cream)
  for(let a=-1;a<=1;a++)for(let b=0;b<3;b++){
   const wx=u+a*.89,wy=h-.68-b*1.34
   if(z===-7){
    box(wx,wy,z+1.583,.035,.71,.025,cream,.005)
    box(wx,wy+.1,z+1.585,.51,.035,.025,cream,.005)
    box(wx-.16,wy+.18,z+1.575,.07,.25,.01,0x8fbabe,.004).rotation.z=-.32
    if((a+b+i)%3===0){
     box(wx,wy-.31,z+1.68,.58,.15,.29,rust)
     for(let k=-1;k<=1;k++)oval(wx+.16*k,wy-.2,z+1.68,.138,.126,.14,k?0x479868:0x8abb54)
    }
    if(a===1)box(u+1.68,wy,z+b-1,.07,.65,.54,ink)
   }
   box(u+a*.89,h-.68-b*1.34,z+1.52,.51,.72,.08,rand()<.23?0xffdb83:0x476487)
   box(u+a*.89,h-1.06-b*1.34,z+1.55,.63,.083,.15,cream)
  }
  if(rand()>.5){
   tube(u,h+.85,z,.65,1.65,0x568c99)
   for(let k=0;k<12;k++)tube(u+.65*cos(k*PI/6),h+.85,z+.65*sin(k*PI/6),.014,1.32,0x397481)
   for(const y of [.21,1.5])tube(u,h+y,z,.68,.09,ink)
   mesh(new T.ConeGeometry(.86,.59,18),rust,u,h+1.96,z)
  }else{
   beam([u,h,z],[u,h+1.75,z],.033,ink)
   for(let k=0;k<3;k++)beam([u-.53,h+1+.28*k,z],[u+.53,h+1+.28*k,z],.024,ink)
  }
 }
}
for(let i=-8;i<=8;i++){
 const x=-11+sin(i)*3,z=i*3,h=rand()*4
 box(x,h-5,z,4,9,3,0x748da5)
 box(x,h-.5,z,4.1,.17,3.1,cream)
 plane(bricks,x+2.003,h-4,z,2.99,6.7,1,2.3,0x7f9eb4,'x')
 for(let a=-1;a<=1;a++)for(let b=0;b<3;b++)
  box(x+2.025,h-1.2-b*1.32,z+a*.88,.065,.7,.53,(a+b)%2?ink:cream)
}
for(let i=0;i<16;i++){
 const x=25+i*2.6,h=.5+1.8*cos(i*2.3)
 box(x,h-4,6.5,2.54,8,3,i%2?0xe67155:0x59a7ae)
 box(x,h,6.5,2.65,.18,3.16,cream)
 plane(bricks,x+1.274,h-3.06,6.5,3,5.9,1,2,0xf89664,'x')
 for(let k=-1;k<=1;k++)box(x+1.3,h-.7,6.5+k*.83,.075,.73,.5,ink)
}
for(let i=-1;i<10;i++){
 const x=i*6.4
 tube(x,.28,-3.62,.052,5.5,ink)
 const point=u=>[x+6.4*u,2.94-.75*4*u*(1-u),-3.62]
 for(let k=0;k<8;k++){
  const wire=v=>[x+6.4*v,2.61-3.85*v*(1-v),-3.63]
  beam(wire(k/8),wire((k+1)/8),.008,ink)
 }
 for(let j=0;j<12;j++){
  const p=point(j/12)
  beam(p,point((j+1)/12),.014,ink)
  const flag=mesh(new T.ConeGeometry(.218,.44,3),[0xff7456,0xffcd4c,0x42bcbc,0xfff2d1][j%4],p[0],p[1]-.2,p[2])
  flag.rotation.set(.15,.4,PI+.17*cos(j))
 }
}
function roof(left,right,top,c){
 const x=(left+right)/2,w=right-left
 box(x,top-3.19,0,w,6,3.35,c)
 box(x,top-.21,0,w+.05,.18,3.47,ink)
 box(x,top-.086,0,w+.09,.165,3.61,cream)
 plane(tiles,x,top+.002,0,w,2.74,w/3.5,.84,0xfff4df,'y')
 plane(bricks,x,top-2.2,1.679,w,3.8,w/3,1.3,c)
 plane(bricks,right+.003,top-2.2,0,3.34,3.8,1.13,1.3,c,'x')
 beam([left,top-.21,1.8],[right,top-.21,1.8],.08,jade)
 for(let i=0;i<Math.floor(w/.67);i++){
  const u=left+.35+i*.67
  for(const s of [-1,1])box(u,top+.003,1.57*s,.645,.04,.44,i%2?0xe5825d:0xf29769)
  beam([u,top,1.36],[u,top,1.79],.071,rust)
  if(i%4===0){
   beam([u,top-.19,1.82],[u,top-3,1.82],.055,jade)
   for(const y of [-.51,-1.54])tube(u,top+y,1.82,.068,.082,ink)
  }
  if(i%2===0)box(u+.23,top-1.1,1.68,.67,1,.14,0x445174)
 }
}
for(const row of decks)roof(...row)
const pipeX=distance(4.77)
beam([pipeX,1.08,-1.55],[pipeX,1.08,1.55],.115,jade)
for(const z of [-1.54]){
 tube(pipeX,.48,z,.125,1.03,jade)
 oval(pipeX,1.08,z,.14,.14,.14,jade)
 tube(pipeX,.16,z,.18,.19,ink)
}
for(const z of [-1.25,-.36,.36,1.25])beam([pipeX,1.08,z-.064],[pipeX,1.08,z+.064],.14,0xffbd40)
const wallX=distance(6.4)
box(wallX,-.96,-2.21,6.8,7.8,.5,0x328d99)
box(wallX,2.93,-2.18,6.92,.18,.66,cream)
for(let i=-5;i<=5;i++){
 box(wallX+i*.60,1.36,-1.95,.55,2.86,.045,0x46a8ac)
 plane(metal,wallX+i*.60,1.36,-1.926,.55,2.82,.25,1,0x53bbc1)
 for(const y of [.13,2.56])oval(wallX+i*.60,y,-1.91,.046,.046,.021,ink)
 for(const k of [-1,1])box(wallX+i*.60,1.41+k*.14,-1.909,.41,.105,.046,cream).rotation.z=-k*.78
}
tube(padX,.19,0,1.1,.38,0x347b94)
tube(padX,.39,0,1.12,.095,0xffb930)
tube(padX,.44,0,.92,.024,0xdd544f)
tube(padX,.454,0,.63,.008,cream)
tube(padX,.46,0,.45,.012,0xe4624c)
for(let i=0;i<14;i++){
 const x=53+i*.73
 oval(x,.13,-1.65,.59,.43,.48,i%2?0x72bd8c:0x429c87)
}
}
// Batch the static set by material for software WebGL playback.
for(const mat of materials.values()){
 const objects=scene.children.filter(o=>o.material===mat&&!o.userData.dynamic)
 if(!objects.length)continue
 const geometries=objects.map(o=>{
  o.updateMatrix()
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.applyMatrix4(o.matrix)
  if(o.userData.street){
   const p=g.attributes.position
   for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+road.offset(p.getX(i)))
   g.computeVertexNormals()
  }
  return g
 })
 scene.remove(...objects)
 scene.add(new T.Mesh(mergeGeometries(geometries),mat))
 for(const g of geometries)g.dispose()
}
const star=new T.Shape()
for(let k=0;k<10;k++){
 const a=k*PI/5,r=k%2?.145:.27
 star[k?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)
}
star.closePath()
const prize=mesh(new T.ExtrudeGeometry(star,{depth:.055,bevelSize:.022,bevelThickness:.018,bevelSegments:3}),0xffbf25,distance(cfg.finish)+.62,1,0)
const districtRun=poncat&&castleMode
prize.visible=!districtRun
const cat=new T.Group(),pivot=new T.Group()
scene.add(cat);cat.add(pivot)
const {loadParkourAsset}=await import('./ido_parkour_asset.js')
const showcase=poncat?await import('./poncat_parkour.js'):null
const asset=poncat?await showcase.loadPoncat(new GLTFLoader()):await loadParkourAsset(new GLTFLoader(),cfg.model)
const perform=poncat&&acting?showcase.faceRig(asset.scene,acting):null
pivot.add(asset.scene)
const bones={}
asset.scene.traverse(o=>{
 if(o.isBone)bones[o.name]=o
 if(o.isMesh&&!poncat){
  o.visible=o.name.endsWith('_Body')
  if(o.visible)o.material=new T.MeshLambertMaterial({map:o.material.emissiveMap||o.material.map,fog:false})
 }
})
const base=Object.fromEntries(Object.entries(bones).map(([k,b])=>[k,b.quaternion.clone()]))
const motion=acting?.motion&&poncat?showcase.bindShowcaseMotion(bones,asset.library,acting.motion,asset.scene.scale.x):null
const rotate=(name,x,y=0,z=0)=>{
 const delta=new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
 if(poncat&&name.startsWith('UpperArm')){
  const shoulder=base[bones[name].parent.name]
  delta.premultiply(shoulder.clone().invert()).multiply(shoulder)
 }
 bones[name].quaternion.copy(base[name]).premultiply(delta)
}
const body=asset.scene.getObjectByName('Ido_4_Body')
const pawPoints=[]
const measureFeet=poncat?showcase.footContacts(asset.scene):null
const pos=body?.geometry.attributes.position
if(!poncat)for(let i=0;i<pos.count;i++)if(pos.getY(i)<.18)pawPoints.push(i)
const probe=new T.Vector3()
const shade=shadow(0,0,.58,.34,.31)
const wallShade=shadow(0,0,.57,.22,.25)
wallShade.rotation.x=PI/2
// Two translucent rig samples echo only the fastest accelerations.
const echoes=(poncat?[]:[1,2]).map(delay=>{
 const ghost=clone(cat)
 const skin=ghost.getObjectByName(body.name)
 skin.material=new T.MeshBasicMaterial({map:body.material.map,color:0xffd99c,
  transparent:true,depthWrite:false,side:T.FrontSide})
 scene.add(ghost)
 return {ghost,skin,delay}
})
const sparks=Array.from({length:22},(_,i)=>oval(0,0,0,.04,.04,.04,[0xffab45,0xfffbde,0xff7b58][i%3]))
const streaks=Array.from({length:12},(_,i)=>oval(0,0,0,1,.012,.012,0xffedbd))
const splash=Array.from({length:24},(_,i)=>oval(0,0,0,.1,.1,.1,i%2?0xffc23c:0xfff1c9))
const rings=[0,1].map(()=>{
 const m=new T.Mesh(new T.RingGeometry(.951,1,52),new T.MeshBasicMaterial({
  color:0xfff3b5,transparent:true,depthWrite:false,side:T.DoubleSide
 }))
 scene.add(m)
 return m
})
const contacts=cfg.jumps.map(j=>[j.end,j.to])
contacts.push([cfg.stop+.22,0])
const sample=(t,keys)=>{
 const i=max(1,keys.findIndex(row=>row[0]>=t)),a=keys[i-1],b=keys[i]
 const u=(t-a[0])/(b[0]-a[0]),p=keys[max(0,i-2)],q=keys[min(i+1,keys.length-1)]
 return a.map((v,k)=>v+(b[k]-v)*smooth(u)+u*(1-u)*(b[0]-a[0])*
  ((1-u)*(b[k]-p[k])/(b[0]-p[0])-u*(q[k]-v)/(q[0]-a[0])))
}
function pose(n){
 motion?.reset()
 const clock=(n-1)/cfg.fps
 // Warp inside each jump only. Launch and impact stay on the audio clock.
 let t=clock
 for(const j of cfg.jumps){
  if(clock<=j.start||clock>=j.end)continue
  const span=j.end-j.start,u=(clock-j.start)/span
  const ramp=j.pose==='twist'?.096:j.pose==='flip'?.067:.036
  t+=span*ramp*sin(tau*u)*sin(PI*u)**2
 }
 const x=distance(t),run=smooth((t-cfg.launch+.1)/.39)*(1-smooth((t-cfg.stop)/.6))
 const [s0,s1,s2,s3]=cfg.slide,[w0,w1,w2,w3]=cfg.wall
 const slide=smooth((t-s0)/(s1-s0))*(1-smooth((t-s2)/(s3-s2)))
 const bank=smooth((t-w0)/(w1-w0))*(1-smooth((t-w2)/(w3-w2)))
 const yaw=road?.heading(x)??0
 const z=sample(t,cfg.weave)[1]-1.29*bank+(road?.offset(x)??0)
 const [down,up]=cfg.recovery
 const recover=smooth((t-down)/(up-down)),ball=sin(PI*recover)
 const bounce=sin(PI*smooth((t-(cfg.pad??approach+8.79)+.09)/.19))
 const whip=sin(PI*smooth((t-(cfg.brake??approach+10.31))/.91))
 let follow=0,y=0,spin=0,roll=0,flight=0,tuck=0,lean=0,compress=.21*sin(PI*smooth(t/cfg.launch))
 for(const j of cfg.jumps){
  const a=T.MathUtils.clamp((t-j.start)/(j.end-j.start),0,1),arc=4*a*(1-a)
  const phase=smooth((a-.055)/.87),curl=sin(PI*phase)
  y+=(j.to-j.from)*a+arc*j.arc
  flight+=arc
  if(j.follow)follow+=arc*j.follow
  if(j.pose==='vault'){roll+=.68*curl;lean-=.32*curl;tuck=max(tuck,.36*curl)}
  if(j.pose==='pike'){spin+=.42*sin(tau*a);tuck=max(tuck,.65*curl)}
  if(j.pose==='corkscrew'){roll-=tau*phase;spin+=.61*curl;tuck=max(tuck,.63*curl)}
  if(j.pose==='flip'){spin+=phase*tau;tuck+=curl}
  if(j.pose==='aerial'){roll-=phase*tau;tuck=max(tuck,curl*.74)}
  if(j.pose==='roll'){roll+=phase*tau;tuck=max(tuck,curl)}
  if(j.pose==='twist'){
   const wind=smooth((a-.03)/.41),dive=smooth((a-.54)/.42)
   spin+=(wind+dive)*tau
   roll+=tau*smooth((a-.57)/.42)
   tuck=max(tuck,sin(PI*wind),sin(PI*dive))
  }
  lean-=.58*sin(tau*a)
  compress+=.16*max(0,1-Math.abs(t-j.start+.055)/.135)+.21*max(0,1-Math.abs(t-j.end-.048)/.138)
 }
 const brake=sin(PI*smooth((t-cfg.stop)/.68))
 spin+=recover*tau
 tuck=max(tuck,ball)
 const quad=motion?.weight(t)??0
 const p=distance(t)*tau*.65,step=run*(1-flight)*(1-slide)*(1-ball)*(1-quad),bob=.102*step*sin(p)**2
 cat.position.set(x,.62+y+bob,z)
 cat.rotation.y=PI/2+yaw+.41*sin(tau*(t-w0)/(w3-w0))*bank-1.34*whip+.12*sin(p)*step+.23*slide
 pivot.rotation.order='ZXY'
 const pitch=poncat?lean*(motion ? .24 : .53)+.17*step+(motion?0:.13)*flight:lean
 pivot.rotation.set(spin+pitch+.13*step*sin(p*2)-.18*brake,0,roll+1.09*bank+.15*slide)
 const squat=.14*step*(1-cos(p*2))*.5
 const squash=min(.46,compress*1.13+.40*slide+.21*brake+.17*tuck+.17*bounce+squat)
 pivot.scale.set(1+squash*.31,1-squash,1+.4*squash+.35*flight-.41*tuck)
 asset.scene.position.set(0,-.62+.23*quad,-.24*quad)
 cat.position.y-=.23*quad
 pivot.position.y=-.62*squash
 for(const [s,k] of [['L',1],['R',-1]]){
  const drive=(poncat?-.8*k*sin(p+.67):sin(p+k*.67))*step
  rotate('UpperArm'+s,-drive*1.32-flight*1.28+1.96*tuck-slide-.95*brake+k*.32*flight,0,k*(.32*bank+.26*flight+.29*brake))
  rotate('Forearm'+s,.85*step*max(0,cos(p+k*.67))+.12*flight+.81*tuck-.24*compress)
  if(poncat){
   const stride=k*sin(p+.67)
   rotate('Thigh'+s,-.88*stride*step-flight*(.65+.48*k)-.87*tuck-1.38*slide-.42*brake)
   rotate('Shin'+s,.66*step*max(0,-k*cos(p+.67))+.85*tuck+.49*flight)
  }else{
   rotate('Thigh'+s,1.21*sin(p-.72+k*.54)*step+flight*1.24-2*tuck+.92*slide)
   rotate('Shin'+s,-.94*step*max(0,-cos(p-.72+k*.54))-.58*tuck)
  }
  rotate('Ear'+s,.14*sin(2*p-.4)*step+.5*compress+.3*slide)
 }
 const arch=.18*step*sin(p-.6)+.32*tuck-.21*flight+.23*compress
 rotate('Chest',arch,-.14*whip,.11*sin(p)*step+.18*bank)
 rotate('Hips',-.42*arch,.15*step*sin(p-.7),-.13*whip)
 rotate('Head',-.72*arch+.12*sin(2*p-.8)*step+.34*tuck-.18*flight-.18*slide+.22*brake,
    -.21*(1-run)-.32*bank+.41*whip,.25*sin(5*t)*(1-run)-.15*bank)
 for(let i=1;i<=(poncat?4:3);i++){
  const lift=poncat&&i===1?.26+.35*step:0
  rotate((poncat?'Tail0':'Tail')+i,lift+.31*sin(t*10-i*.83)-.3*flight+.33*tuck,.34*sin(t*7-i*.7)+whip*.36)
 }
 const clearance=motion?.locomotion(road?road.length(x)-road.length(-approach*cfg.speed):x,t,cfg.jumps,quad,(1-slide)*(1-ball))??0
 perform?.(clock,sample,motion?()=>motion.expression(clock,quad):null)
 cat.updateMatrixWorld(true)
 let {low,wall}=measureFeet?.()??{low:Infinity,wall:Infinity}
 for(const i of pawPoints){
  body.getVertexPosition(i,probe).applyMatrix4(body.matrixWorld)
  low=min(low,probe.y);wall=min(wall,probe.z)
 }
 // Allow brief suspension between contacts without dragging the torso down.
 const correction=y+bob-low
 cat.position.y+=(correction+min(clearance,max(0,-correction)))*(1-smooth(flight*3))*(1-bank)*(1-smooth(ball*2))
 cat.position.y+=.27*ball
 cat.position.z+=(-1.89-wall)*bank**5
 wallShade.visible=bank>.84
 wallShade.position.set(x,y,-1.869)
 wallShade.material.opacity=.24*smooth((bank-.84)/.16)
 const deck=decks.find(([l,r])=>x>=l&&x<=r)
 const ground=deck?(Math.abs(x-padX)<1.05?.46:deck[2]):0
 shade.visible=!!deck && x>deck[0]+.25 && x<deck[1]-.25
 shade.rotation.y=yaw
 shade.position.set(x,ground+.016,z)
 shade.material.opacity=.38/(1+max(0,y-ground)*2)
 // Cut on the playback clock, even when the jump itself is speed-ramped.
 const active=shots?.findLast(s=>s.keys[0][0]<=clock)
 const shot=active?.pov?null:active
 const [,angle,radius,aim,tilt,lead,dutch,fov,offset]=shot?sample(clock,shot.keys):sample(t,cfg.camera)
 if(shot){
  cam.fov=fov
  cam.updateProjectionMatrix()
 }
 const d=shot?radius:radius+.32+.28*flight+.29*tuck
 const focus=shot?aim+follow:aim+.43*flight*(1-smooth((t-2.86)/.25))+.25*bank-.045*(1-run)
 const cz=shot?z+offset:z*.86
 const orbit=angle+yaw*.78
 cam.position.set(x+lead+d*cos(tilt)*sin(orbit),focus+d*sin(tilt),cz+d*cos(tilt)*cos(orbit))
 cam.lookAt(x+lead,focus,cz);cam.rotateZ(dutch)
 sky.position.copy(cam.position)
 const hit=cfg.star
 prize.position.set(distance(hit)+.42,4.36+.07*sin(t*8),.25)
 prize.rotation.y=.52*sin(t*5)
 prize.scale.setScalar(1-smooth((clock-hit)/.11))
 const [contact,level]=contacts.filter(([a])=>a<=t).at(-1)||[-1,0]
 rings.forEach((ring,i)=>{
  const u=(clock-contact-.055*i)/.34
  ring.visible=!districtRun&&u>=0&&u<1&&contact!==w1
  ring.rotation.x=-PI/2
  ring.position.set(distance(contact),level+.035,sample(max(0,contact),cfg.weave)[1])
  ring.scale.setScalar(.24+u*.94)
  ring.material.opacity=.87*(1-u)
 })
 sparks.forEach((o,i)=>{
  const u=(t-contact)/.42,h=i*2.4
  o.visible=!districtRun&&u>=0&&u<1&&contact!==w1
  o.position.set(distance(contact)+cos(h)*u*1.25,level+.045+u*(1.25+i%5*.21)-1.65*u*u,sin(h)*u*1.2+z)
  o.scale.set((1-u)*.145,(1-u)*.081,(1-u)*.09)
 })
 splash.forEach((o,i)=>{
  const u=(clock-hit)/.65,a=i*2.4,r=u*(1.5+i%5*.42)
  o.visible=!districtRun&&u>=0&&u<1
  o.position.set(distance(hit)+.45+r*cos(a),4.36+r*sin(a)-1.8*u*u,.28+.41*sin(i))
  o.scale.set(.16*(1-u),.044*(1-u),.045*(1-u));o.rotation.z=a
 })
 streaks.forEach((o,i)=>{
  const u=(t*3.4+i*.618)%1
  const power=max(slide,bank,flight*.62,brake)
  o.visible=!districtRun&&power>.15
  o.position.set(x-.56-u*1.58,y+.07+(i%6)*.118,z+(i%2?.29:-.3))
  o.scale.set(.37*power*sin(PI*u),.012*power,.012*power)
 })
 return max(slide*.75,bank*.6,tuck,smooth((t-9.62)/.16)*(1-smooth((t-10.04)/.22)))
}
const target=new T.Vector3(),forward=new T.Vector3()
function frame(n){
 const clock=(n-1)/cfg.fps
 const view=shots?.findLast(s=>s.keys[0][0]<=clock)
 cat.visible=view?.pov!=='ido'
 const power=pose(n)
 for(const {ghost,skin,delay} of echoes){
  ghost.visible=power>.14&&cat.visible
  if(!ghost.visible)continue
  pose(max(1,n-delay*1.45))
  ghost.position.copy(cat.position)
  ghost.quaternion.copy(cat.quaternion)
  const joint=ghost.children[0]
  joint.position.copy(pivot.position)
  joint.scale.copy(pivot.scale)
  joint.quaternion.copy(pivot.quaternion)
  joint.children[0].position.copy(asset.scene.position)
  for(const b of skin.skeleton.bones)b.quaternion.copy(bones[b.name].quaternion)
  skin.material.opacity=(delay===1?.23:.11)*power
 }
 if(power>.14&&echoes.length)pose(n)
 const anchors=wind?.(clock,sample)
 if(view?.pov){
  const [,lead,lift,roll,fov,lookAhead]=sample(clock,view.keys)
  if(view.pov==='dragon'){
   cam.position.copy(anchors.eye)
   if(road)cam.position.y+=.24
   target.copy(cat.position)
  }else{
   // Follow the jump and crouch while keeping the horizon independent of the rig.
   if(motion)bones.Head.localToWorld(cam.position.set(0,.52,.52))
   else pivot.localToWorld(cam.position.set(0,poncat?.43:.39,.13))
   target.copy(anchors.mouth)
   forward.copy(cam.position)
   forward.x+=3
   if(road)forward.z+=road.offset(forward.x)-road.offset(cam.position.x)
   target.lerp(forward,lookAhead)
  }
  target.x+=lead
  target.y+=lift
  cam.fov=fov
  cam.updateProjectionMatrix()
  cam.lookAt(target)
  cam.rotateZ(roll)
  sky.position.copy(cam.position)
 }
 if(paint)asset.firelight.value=paint(clock,cat.position)
 renderer.render(scene,cam)
}
window.drawFrame=frame
frame(1)
if(!location.search.includes('capture')){
 let start
 renderer.setAnimationLoop(ms=>{
  start??=ms
  frame(1+Math.floor((ms-start)*cfg.fps/1000)%cfg.frameCount)
 })
}
