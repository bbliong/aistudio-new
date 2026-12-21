import * as T from 'three'

// Keep the same contact planes as the rooftop course.
export function buildForest({scene,sky,decks,padX,distance,mesh,box,beam,tube,rand}){
 scene.fog=new T.FogExp2(0xc5ead5,.098)
 sky.material.fragmentShader=sky.material.fragmentShader.replace('1.,.77,.54','.97,1.,.78').replace('.18,.54,.79','.22,.79,.84')
 const {sin,cos,PI}=Math
 const ball=new T.SphereGeometry(1,9,6)
 function blob(x,y,z,w,h,d,c){
  const o=mesh(ball,c,x,y,z)
  o.scale.set(w,h,d)
  return o
 }
 const greens=[0x186956,0x27875b,0x61aa4b,0x9ecb48,0xd7e965]
 function spray(x,y,z,s){
  for(let j=-3;j<=3;j++){
   const a=j*.42,h=s*(.37+.23*rand())
   blob(x+h*sin(a),y+h*cos(a),z+.1*sin(j*4),s*.135,h,.085*s,greens[2+j%2]).rotation.z=-a
  }
 }
 function vine(x,y,z,h){
  tube(x,y-h/2,z,.021,h,0x386746)
  for(let j=0;j<h;j+=.21){
   const k=sin(j*15+.9)>0?1:-1
   blob(x+.093*k,y-j,z,.09,.18,.056,greens[j<h*.6?1:2]).rotation.z=k*.71
  }
 }
 function tree(x,z,r,y){
  mesh(new T.CylinderGeometry(r*.52,r*1.36,16,10),0x714338,x,3,z)
  for(let i=0;i<7;i++){
   const a=i*.9
   blob(x+r*.94*sin(a),1+rand()*3,z+r*.94*cos(a),r*.12,3+rand()*3,r*.13,i%2?0x92553a:0x573534)
  }
  for(const k of [-1,1]){
   beam([x,y-2,z],[x+k*2,y+.22,z+.4],r*.39,0x724034)
   if(rand()<.68)vine(x+k*1.52,y-.37,z+.44,1+rand()*2.3)
   for(let j=0;j<6;j++)blob(x+k*(rand()*3),y+j*.31,z+rand()*2,1+rand(),.83+rand()*.53,1.64,greens[Math.floor(j/2)])
  }
  for(let j=0;j<9;j++)blob(x+rand()*4-2,rand()*1.6-1,z,1.18,1.22,1,greens[j%3])
 }
 for(const z of [-15,-9,-5.8,9]){
  for(let x=-16;x<68;x+=2.6+rand()*3.6)tree(x,z-rand()*1.35,.32+rand()*.6,3.6+rand()*2.4)
 }
 for(const x of [-9,62])for(let z=-4;z<=6;z+=3)tree(x,z,.72,4)
 for(const z of [-11,13]){
  box(25,-3.1,z,96,3.9,14,0x286858)
  for(let j=0;j<55;j++){
   blob(j*1.5-14,-1.8,z>0?6:-4,1.65,2.07+.49*sin(j*4),1.12,greens[j%2])
  }
 }
 box(25,-3.7,0,96,.25,42,0x31bbb7)
 for(let j=0;j<220;j++)blob(rand()*61,-3.56,rand()*8-4,rand()*.85,.012,.052,0xbdf7df)

 // Painted forest floor, layered pools of light and leaf litter.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#95bb4c'
 ctx.fillRect(0,0,512,512)
 for(let i=0;i<1650;i++){
  const r=i<90?18+rand()*47:1+rand()*6
  ctx.fillStyle=['#34764936','#fff39866','#fcdf7366','#54893455'][i%4]
  const x=rand()*512,y=rand()*512
  for(const dx of [0,x<256?512:-512])for(const dy of [0,y<256?512:-512]){
   ctx.beginPath()
   ctx.ellipse(x+dx,y+dy,r,r*.53,i*.8,0,2*PI)
   ctx.fill()
  }
 }
 for(const [l,r,y] of decks){
  const x=(l+r)/2,w=r-l
  if(w<4){
   tube(x,y-2.53,0,w*.5,5,0x8a4c32)
   for(let j=0;j<23;j++){
    const a=2*PI*j/23
    blob(x+sin(a)*w*.49,y-2.58,cos(a)*w*.49,.145,2.54,.145,j%2?0x633829:0xaa5d38)
   }
   for(let j=0;j<9;j++)tube(x,y-.016+j*.002,0,w*(.48-j*.052),.005,j===0?0x643429:j%2?0xffcf7f:0xdb9652)
  }else{
   box(x,y-2.55,0,w,4.9,3.35,0x704338,.14)
   box(x,y-.17,0,w+.07,.334,3.54,0x74a83b,.13)
   const map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace
   map.wrapS=T.RepeatWrapping
   map.repeat.x=w/3.4
   const turf=new T.Mesh(new T.PlaneGeometry(w,3.31),new T.MeshLambertMaterial({map}))
   turf.rotation.x=-PI/2
   turf.position.set(x,y,0)
   scene.add(turf)
   for(let u=l+.18;u<r;u+=.38){
    blob(u,y-.24,1.67,.34,.15+rand()*.32,.18,greens[rand()<.5?2:3])
    if(rand()<.23)vine(u,y-.33,1.83,.5+rand()*1.37)
    if(rand()<.59)spray(u,y-.04,-1.43,.36+rand()*.42)
    if(rand()<.29)spray(u,y-.08,1.58,.23)
    for(const z of [-1.23,1.34]){
     if(rand()<.47)continue
     const c=rand()<.5?0xff647b:0xffb522
     for(let j=0;j<5;j++)blob(u+.075*sin(j*1.257),y+.11+.063*cos(j*1.257),z,.056,.058,.052,c)
     blob(u,y+.11,z+.04,.056,.056,.056,0xfff0a5)
    }
   }
  }
 }
 const branch=distance(4.77)
 tree(branch,-3.45,.58,4.5)
 beam([branch,1.08,-3.5],[branch,1.08,1.55],.125,0x80402a)
 beam([branch,1.08,1.55],[branch,1.08,1.57],.097,0xffc16d)
 spray(branch,1.16,-1.26,.5)
 spray(branch,1.16,1.35,.31)
 for(let j=-3;j<=3;j++){
  const x=distance(6.4)+j*.97,h=2.95+.26*sin(j*4)
  box(x,h-4,-2.92,1.01,8,2, j%2?0x45777a:0x53888a,.15)
  blob(x,h,-2.88,.84,.29,1.22,greens[2])
  spray(x,h,-2.65,.68)
  vine(x+.2,h,-1.84,.41+rand()*.83)
  for(let k=0;k<8;k++)blob(x+.6*rand()-.3,rand()*3-1,-1.92,.05+rand()*.13,.05,.013,0x386567)
 }
 tube(padX,.13,0,.56,.26,0xffdf9e)
 blob(padX,.19,0,1.16,.27,1.16,0xf53c28)
 for(let i=0;i<12;i++)blob(padX+.88*sin(i*PI/6),.354,.88*cos(i*PI/6),.133,.047,.133,0xffefc1)
 const motes=new T.Group()
 scene.add(motes)
 for(let j=0;j<180;j++){
  const o=mesh(ball,j%3?0xfff693:0xaecb33,rand()*59-4,0,rand()*5-3.8,motes)
  o.scale.set(j%3?.021:.092,.023,.034)
 }
 return t=>motes.children.forEach((o,j)=>{
  o.position.y=6-((j*1.718+t*(j%3?.29:.86))%7)
  o.rotation.z=t*3+j
  o.position.z=-1.4+2.28*sin(j*12+t*.8)
 })
}
