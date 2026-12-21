import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const cfg=await (await fetch(new URL('../scenes/three/ido-parkour.json',import.meta.url))).json()
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,16/9,.04,80)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(cfg.width,cfg.height,false)
document.body.append(renderer.domElement)
scene.background=new T.Color(0xa2def7)
scene.fog=new T.FogExp2(0xfff6db,.059)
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
box(11,-.18,0,110,.32,105,0xb4dc85)
box(11,-.12,0,74,.24,3.15,0xffdb9f)
for(let i=0;i<22;i++){
 const a=i*.17
 oval(-18+4*cos(a),-.9,14*sin(a),4.6,4+rand()*2.1,4.4,0x74c2ab)
}
for(let i=-5;i<42;i++){
 for(const side of [-1,1])box(i*.83,.02,side*1.58,.81,.12,.22,i%2?0xeaa578:0xf6bb84)
 for(let k=0;k<4;k++)oval(i+rand(),.002,rand()*2.9-1.45,.035+.07*rand(),.002,.03,0xf6c98f)
}
for(let i=-8;i<=14;i++){
 const x=i*3
 oval(x,-.6,-11,5,3+rand()*3,4,i%2?0x63b3a2:0x89c6a5)
 for(let j=0;j<3;j++)oval(x+j*.85,4+sin(i)*1.4+(j%2)*.3,-9,1.15,.42+.4*rand(),.8,0xfffdf6)
 for(let j=0;j<5;j++){
  const u=x+j*.60
  oval(u,.18,-3.55,.77,.61+rand()*.6,.64,j%2?0x73bd88:0x55ac93)
  box(u,.41,-2.85,.52,.96,.105,0xfaf0d2,.052)
 }
 box(x+1.2,.46,-2.93,3,.16,.1,0xe6c6a1)
 if(i%2===0){
  box(x,1.1,-4.4,.45,2.5,.48,0xa76957,.13)
  for(let j=-2;j<=2;j++)oval(x+j*.58,2.65+cos(j)*.46,-4.4+rand(),1,1.1,.89,[0x62ad83,0x92cf76,0xb4df70][(j+2)%3])
 }
 for(let j=0;j<6;j++){
  const u=x+rand()*3,z=-1.93-rand()*.65
  oval(u,.04,z,.3,.16,.25,0x87c969)
  const color=[0xff7471,0xffaf36,0xfffaf0][j%3]
  for(let k=0;k<5;k++)oval(u+.078*cos(k*tau/5),.25+.078*sin(k*tau/5),z,.063,.063,.046,color)
  oval(u,.25,z+.04,.05,.05,.035,0xffcf46)
 }
}
const distance=t=>{
 const v=cfg.speed,dt=cfg.finish-cfg.stop,h=min(dt,max(0,t-cfg.stop))
 return v*(max(0,min(t,cfg.finish)-cfg.launch)-h*h/(2*dt))
}
for(const [i,j] of cfg.jumps.entries()){
 const x=distance((j.start+j.end)/2),h=i?.95:.57
 shadow(x,0,.87,.83,.26)
 box(x,h/2,0,1.02,h,1.32,0xc36950)
 for(let k=0;k<4;k++)box(x-.375+k*.25,h/2,.66,.242,h-.05,.04,0xe78658,.012)
 for(const y of [.08,h-.08])box(x,y,0,1.13,.15,1.43,0xffb466)
 for(const u of [-.44,.44])for(const y of [.08,h-.08])oval(x+u,y,.72,.027,.027,.01,0x975443)
}
const star=new T.Shape()
for(let k=0;k<10;k++){
 const a=k*PI/5,r=k%2?.145:.27
 star[k?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)
}
star.closePath()
const prize=mesh(new T.ExtrudeGeometry(star,{depth:.055,bevelSize:.022,bevelThickness:.018,bevelSegments:3}),0xffbf25,distance(cfg.finish)+.62,1,0)
const cat=new T.Group(),pivot=new T.Group()
scene.add(cat);cat.add(pivot)
const {loadParkourAsset}=await import('./ido_parkour_asset.js')
const asset=await loadParkourAsset(new GLTFLoader(),cfg.model)
pivot.add(asset.scene)
const bones={}
asset.scene.traverse(o=>{
 if(o.isBone)bones[o.name]=o
 if(o.isMesh){
  o.visible=o.name.endsWith('_Body')
  if(o.visible)o.material=new T.MeshLambertMaterial({map:o.material.emissiveMap||o.material.map,fog:false})
 }
})
const base=Object.fromEntries(Object.entries(bones).map(([k,b])=>[k,b.quaternion.clone()]))
const rotate=(name,x,y=0,z=0)=>bones[name].quaternion.copy(base[name]).premultiply(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)))
const body=asset.scene.getObjectByName('Ido_4_Body')
const pawPoints=[]
const pos=body.geometry.attributes.position
for(let i=0;i<pos.count;i++)if(pos.getY(i)<.18)pawPoints.push(i)
const probe=new T.Vector3()
const shade=shadow(0,0,.58,.34,.31)
const sparks=Array.from({length:22},(_,i)=>oval(0,0,0,.04,.04,.04,[0xffab45,0xfffbde,0xff7b58][i%3]))
function frame(n){
 const t=(n-1)/cfg.fps,x=distance(t),run=smooth((t-cfg.launch+.12)/.27)*(1-smooth((t-cfg.stop)/.6))
 let y=0,spin=0,flight=0,compress=.16*sin(PI*smooth(t/cfg.launch))
 for(const j of cfg.jumps){
  const a=T.MathUtils.clamp((t-j.start)/(j.end-j.start),0,1)
  y+=4*a*(1-a)*j.height
  spin+=j.spin*tau*smooth(a)
  flight+=sin(PI*a)
  compress+=.16*max(0,1-Math.abs(t-j.start+.06)/.15)+.19*max(0,1-Math.abs(t-j.end-.06)/.15)
 }
 const p=t*tau*2.85,step=run*(1-flight),bob=.046*step*Math.pow(sin(p),2)
 cat.position.set(x,.62+y+bob,0)
 cat.rotation.y=PI/2-.2*smooth((t-6.2)/.9)
 pivot.rotation.x=spin+.08*step*sin(p*2)
 pivot.scale.set(1+compress*.32,1-compress,1+compress*.36)
 asset.scene.position.y=-.62
 pivot.position.y=-.62*compress
 for(const [s,k] of [['L',1],['R',-1]]){
  const drive=sin(p+k*.58)*step
  rotate('UpperArm'+s,-drive*.92-flight*.92)
  rotate('Forearm'+s,.55*step*max(0,cos(p+k*.58))+.24*flight)
  rotate('Thigh'+s,drive*.87+flight*.82)
  rotate('Shin'+s,-.55*step*max(0,-cos(p+k*.58)))
  rotate('Ear'+s,.12*sin(2*p-.4)*step+.4*compress)
 }
 rotate('Head',.045*sin(2*p-.8)*step-.12*flight-.16*smooth((t-6.6)/.6),.22*(1-run),.14*sin(5*t)*(1-run))
 for(let i=1;i<=3;i++)rotate('Tail'+i,.17*sin(t*7-i*.55)-flight*.12,.22*sin(t*5-i*.5))
 cat.updateMatrixWorld(true)
 let low=Infinity
 for(const i of pawPoints)low=min(low,body.getVertexPosition(i,probe).applyMatrix4(body.matrixWorld).y)
 cat.position.y+=(y+bob-low)*(1-smooth(y/.38))
 shade.position.x=x;shade.material.opacity=.32/(1+2*y)
 const a=cfg.camera.findIndex(row=>row[0]>=t),lo=cfg.camera[max(0,a-1)],hi=cfg.camera[a]
 const [,angle,d,focus,tilt]=lo.map((v,i)=>T.MathUtils.lerp(v,hi[i],smooth((t-lo[0])/(hi[0]-lo[0]||1))))
 const lead=.48*run
 cam.position.set(x+lead+d*cos(tilt)*sin(angle),focus+d*sin(tilt),d*cos(tilt)*cos(angle))
 cam.lookAt(x+lead,focus,0);cam.rotateZ(-.055*flight)
 prize.position.y=1.34+.09*sin(t*6)-.28*smooth((t-6.7)/.32)
 prize.position.z=-.62*(1-smooth((t-6.84)/.27))
 prize.rotation.y=t*3.5
 prize.scale.setScalar(1-smooth((t-6.91)/.15))
 sparks.forEach((o,i)=>{
  const start=t>6.92?6.92:t>5.35?5.35:2.65
  const u=(t-start)/.7,finish=start>6
  o.visible=u>=0&&u<1
  const h=i*2.4
  o.position.set(distance(start)+(finish?.6:0)+cos(h)*u*1.42,(finish?1:.04)+u*(1.6+i%5*.28)-2.48*u*u,sin(h)*u*1.32)
  o.scale.setScalar((1-u)*.062)
 })
 renderer.render(scene,cam)
}
window.drawFrame=frame
frame(1)
if(!location.search.includes('capture'))renderer.setAnimationLoop(ms=>frame(1+Math.floor(ms*cfg.fps/1000)%cfg.frameCount))
