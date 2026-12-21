import * as T from 'three'

// Paint the repeating surfaces once, then let mipmaps filter the distant detail.
export function citySurfaces(scene){
 let seed=418
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 function paint(draw){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const g=canvas.getContext('2d')
  function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  draw(g,fill)
  for(let i=0;i<38000;i++)fill(rnd()<.5?'#48283c12':'#fff1ce23',rnd()*1024,rnd()*1024,1+rnd()*4,1+rnd()*2)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=4
  return texture
 }
 const tiles=paint((g,fill)=>{
  fill('#9a5047',0,0,1024,1024)
  for(let j=0;j<8;j++)for(let i=-1;i<8;i++){
   const x=128*i+64*(j%2),y=j*128
   const grad=g.createLinearGradient(x,y,x,y+128)
   grad.addColorStop(0,'#ce7153')
   grad.addColorStop(.24,'#ec9667')
   grad.addColorStop(.95,'#f7b982')
   grad.addColorStop(1,'#bb6053')
   fill(grad,x+2,y,125,124)
   fill(rnd()<.5?'#90444a20':'#fff19729',x+2,y,125,121)
   fill('#ffe4ae88',x+5,y+116,117,4)
   for(let k=0;k<7;k++)fill('#a3443626',x+8+rnd()*92,y+8+rnd()*97,4+rnd()*20,2+rnd()*4)
  }
 })
 const bricks=paint((g,fill)=>{
  fill('#fff3df',0,0,1024,1024)
  for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
   const x=i*128+(j%2)*64,y=j*64
   fill(['#eed7d0','#ffefd7','#eacac3','#f4d9c9'][Math.floor(4*rnd())],x+2,y+2,124,60)
   fill('#80354930',x+2,y+2,124,5)
   for(let k=0;k<6;k++)fill('#884d5321',x+8+rnd()*79,y+9+rnd()*40,4+rnd()*29,2+rnd()*7)
  }
 })
 const metal=paint((g,fill)=>{
  fill('#c9e1df',0,0,1024,1024)
  for(let x=0;x<1024;x+=128){
   fill('#698792',x,0,9,1024);fill('#f5fff0',x+9,0,6,1024)
   for(let y=0;y<1024;y+=256){
    fill('#537883',x+21,y+14,9,9);fill('#ffecc9',x+21,y+14,7,4)
    for(let k=0;k<15;k++)fill('#49728428',x+15+rnd()*100,y+rnd()*200,2+rnd()*7,8+rnd()*55)
   }
  }
 })
 const mats=new Map()
 function plane(map,x,y,z,w,h,u,v,tint,axis='z'){
  const key=map.uuid+tint
  if(!mats.has(key))mats.set(key,new T.MeshLambertMaterial({map,color:tint}))
  const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v)
  const m=new T.Mesh(geo,mats.get(key))
  m.position.set(x,y,z)
  if(axis==='y')m.rotation.x=-Math.PI/2
  if(axis==='x')m.rotation.y=Math.PI/2
  scene.add(m)
 }
 return {plane,tiles,bricks,metal}
}
