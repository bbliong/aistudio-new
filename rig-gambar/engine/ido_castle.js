import * as T from 'three'
import {makeDragon} from './ido_dragon.js'
import {dragonFire} from './ido_fire.js'

export async function buildCastle({scene,sky,decks,padX,distance,mesh,box,beam,tube,rand,poncat,road,path,cfg}){
 const flags=[]
 const {PI,sin,cos}=Math
 const gold=0xffb638, wine=0xb41a49, slate=0x403455, stone=0x897597
 scene.fog=new T.FogExp2(0xffad8b,.071)
 sky.material.fragmentShader=sky.material.fragmentShader.replace('1.,.77,.54','1.,.69,.46').replace('.18,.54,.79','.33,.21,.57')
 const cone=(x,y,z,r,h,c)=>mesh(new T.ConeGeometry(r,h,12),c,x,y,z)
 const cube=new T.BoxGeometry()
 function block(x,y,z,w,h,d,c){
  const o=mesh(cube,c,x,y,z)
  o.scale.set(w,h,d)
  return o
 }
 function tower(x,z,y,r){
  tube(x,y-6,z,r,12,stone)
  for(const dy of [-3.5,-.56,-.19])tube(x,y+dy,z,r*1.12,.18,slate)
  for(let i=0;i<10;i++){
   const a=i*PI/5
   for(const h of [1.53,4.7]){
    const u=x+r*sin(a),v=z+r*cos(a)
    block(u,y-h,v,r*.25,1.23,.13,slate).rotation.y=a
    block(u+.07*sin(a),y-h,v+.07*cos(a),r*.15,.95,.06,0xffdf82).rotation.y=a
   }
  }
  for(let i=0;i<3;i++){
   const s=r*(1-i*.29)
   cone(x,y+r*i*.78+s*1.26,z,s*1.33,s*2.52,i===1?0x652353:0x872558)
   tube(x,y+r*i*.78,z,s*1.34,.087,gold)
  }
  const peak=y+r*2.63
  tube(x,peak+.57,z,.036,1.32,gold)
  cone(x,peak+1.28,z,.105,.28,gold)
  if(poncat)flags.push([x,peak+.86,z])
  else block(x+.53,peak+.86,z,1.02,.47,.065,wine).rotation.z=-.12
 }
 for(let i=0;i<27;i++){
  const x=i*4.1-26
  cone(x,0,-26-rand()*5,6,14+rand()*23,0x50315c)
  if(!poncat||i%4===0)tower(x,-17-rand()*5,2+rand()*7,1+rand()*1.35)
 }
 for(let i=-3;i<=(poncat?16:11);i++){
  const x=i*6.9
  if(!poncat||i%3===0)tower(x,-9-rand()*2,1.1+rand()*2.6,1.15+rand()*.42)
  if(poncat&&i%3===0){
   tube(x+3.1,1.55,-9.9,.046,2.24,gold)
   cone(x+3.1,2.78,-9.9,.12,.34,gold)
   flags.push([x+3.1,2.24,-9.9])
  }
  block(x+3.45,-4,-10,7,9,.92,0x705c84)
  for(let j=0;j<9;j++)block(x+j*.8,.82,-10,.53,.68,.92,stone)
 }
 for(const x of [poncat?-17:-10,poncat?105:61])for(const z of [-5,0,5])tower(x,z,2.5,1.65)
 block(poncat?44:25,-3.81,0,poncat?145:99,.4,35,poncat?0x438394:0xff4516)
 if(!poncat)for(let i=0;i<260;i++)block(rand()*62,-3.59,rand()*12-7,rand()*2,.025,.05+rand()*.19,0xffcc45).rotation.y=rand()*.7
 const flameGroup=new T.Group()
 scene.add(flameGroup)
 function torch(x,y,z){
  tube(x,y+.48,z,.075,.94,slate)
  tube(x,y+.88,z,.175,.13,gold)
  const fire=mesh(new T.OctahedronGeometry(1),0xff8b19,x,y+1.16,z,flameGroup)
  fire.scale.set(.15,.34,.15)
  cone(x,y+1.07,z+.06,.112,.39,0xffed73)
 }
 const colors=[0x8b7792,0x76688a,0x99859d,0x887699]
 const district=poncat?(await import('./castle_district.js')).buildDistrict({mesh,block,beam,tube,decks,padX,rand,road,plan:path.district}):null
 if(!district)for(const [l,r,y] of decks){
  const w=r-l,x=(l+r)/2
  box(x,y-3.09,0,w,6,3.3,slate,.09)
  const n=Math.ceil(w/.94),step=w/n
  for(let j=0;j<n;j++){
   const u=l+(j+.5)*step
   for(let k=-2;k<=2;k++)block(u,y-.09,k*.69,step-.016,.18,.677,colors[Math.floor(rand()*4)])
   for(let k=0;k<8;k++)block(u,y-.54-k*.55,1.64,step-.024,.524,.12,colors[Math.floor(rand()*4)])
   if(j%2===0)box(u,y+.18,-1.6,.53,.42,.37,stone)
   // Leave a clear sightline across the first rampart for the chase.
   if(j%5===1&&(u < -4 || u > 5))torch(u,y,-1.48)
   if(j%3===0){
    block(u,y-.95,1.735,.66,1.52,.046,wine)
    block(u,y-1.68,1.737,.47,.47,.045,wine).rotation.z=PI/4
    block(u,y-.93,1.77,.31,.31,.03,gold).rotation.z=PI/4
   }
  }
  for(const k of [-1,1]){
   block(x,y-.16,k*1.724,w,.082,.067,gold)
   block(x,y+.004,k*.79,w,.009,.073,gold)
  }
  block(x,y+.003,0,w,.008,1.49,0x9e2046)
  for(let u=l+.48;u<r;u+=.96)for(const k of [-1,1])block(u,y+.009,k*.605,.108,.008,.108,gold).rotation.y=PI/4
 }
 const extra=poncat?path.acting.motion.approach.seconds:0
 const gate=distance(cfg.gate??4.77+extra)
 if(district)district.awning(gate)
 else{
 beam([gate,1.12,-1.58],[gate,1.12,1.49],.123,slate)
 tube(gate,.57,-1.49,.14,1.16,slate)
 beam([gate,.27,-1.49],[gate,1.12,-.75],.08,gold)
 tube(gate,1.13,-1.49,.196,.25,gold)
 cone(gate,1.45,-1.49,.16,.42,gold)
 beam([gate,1.12,1.39],[gate,1.12,1.51],.139,gold)
 for(let i=-4;i<=4;i++)cone(gate,1.44,i*.295,.126,.45,0xffcb69)
 }
 const wall=distance(cfg.mill??6.4+extra)
 box(wall,-.99,-2.5,6.8,7.85,1.05,slate)
 for(let i=0;i<9;i++)for(let j=0;j<7;j++){
  block(wall+(j-3)*.97,2.66-i*.54,-1.96,.95,.516,.089,colors[Math.floor(rand()*4)])
 }
 for(const k of [-1,1]){
  const u=wall+2.71*k
  block(u,1.48,-1.88,.86,2.96,.05,wine)
  block(u,1.67,-1.842,.48,.48,.034,gold).rotation.z=PI/4
  torch(u,2.95,-2.2)
 }
 for(let j=-4;j<=4;j++)box(wall+j*.76,3.14,-2.25,.49,.5,.65,stone)
 if(district)district.mill(wall)
 else{
 for(const [h,r,c] of [[.17,1.12,slate],[.34,1.15,gold],[.415,1.04,0x592559],[.45,.83,0xff7825]]){
  tube(padX,h/2,0,r,h,c)
 }
 for(let j=0;j<8;j++)block(padX,.456,0,.095,.012,1.61,0xffef83).rotation.y=j*PI/8
 }
 const fly=makeDragon(scene,mesh,distance,path.dragon,road,path.district)
 const fire=dragonFire(scene,path,distance,road)
 const sparks=new T.Group()
 scene.add(sparks)
 for(let i=0;i<290;i++){
  mesh(new T.OctahedronGeometry(.029),i%2?0xffdd68:0xff7134,rand()*(poncat?100:59)-3,0,rand()*5-5,sparks)
 }
 function update(t,sample){
  district?.update(t)
  const anchors=fly(t,sample)
  fire(t,anchors.mouth)
  flameGroup.children.forEach((o,i)=>{
   o.scale.y=.34+.076*sin(t*19+i*41)
   o.rotation.z=.22*cos(t*13+i)
  })
  sparks.children.forEach((o,i)=>{o.position.y=(t*1.48+i*.733)%9-3.6})
  return anchors
 }
 const paint=poncat?(await import('./castle_ink.js')).castleInk(scene,sky,flags,path):null
 return {update,shots:path.shots,paint,acting:path.acting}
}
