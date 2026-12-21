import * as T from 'three'

// Reuse the flame meshes. All pulses are evaluated from the capture clock.
export function dragonFire(scene,path,distance,road){
 const sphere=new T.SphereGeometry(1,10,7)
 const palette=[0xff3510,0xff9412,0xffed74,0xffffde].map(color=>new T.MeshBasicMaterial({color}))
 const pool=Array.from({length:96},()=>{
  const o=new T.Mesh(sphere,palette[0])
  scene.add(o)
  return o
 })
 const axis=new T.Vector3(1,0,0),dir=new T.Vector3(),target=new T.Vector3()
 let count=0
 function spark(x,y,z,len,r,c){
  const o=pool[count++]
  o.visible=true
  o.position.set(x,y,z)
  o.scale.set(len,r,r)
  o.quaternion.setFromUnitVectors(axis,dir)
  o.material=palette[c]
 }
 const {sin,cos}=Math
 const ease=T.MathUtils.smoothstep
 return (t,mouth)=>{
  count=0
  for(const [a,b,dx,h,z] of path.breaths){
   if(t<a||t>=b)continue
   target.set(distance(t)+dx,h,z)
   if(road)target.z+=road.offset(target.x)
   dir.subVectors(target,mouth)
   const length=dir.length()
   dir.normalize()
   const start=ease(t,b-.21,b),span=ease(t,a,a+.24)-start
   for(let i=0;i<32;i++){
    const u=start+span*(i+((t*5)%1))/32
    const angle=i*2.4+t*19
    const r=(.047+u*.154)*span*(1+.16*sin(angle))
    const x=mouth.x+dir.x*length*u,y=mouth.y+dir.y*length*u,z0=mouth.z+dir.z*length*u
    spark(x,y,z0,.23*span,r,1)
    spark(x+.08*r,y+.18*r,z0+.67*r,.18*span,r*.56,2)
    spark(x+cos(angle)*r,y+sin(angle)*r,z0,.26*span,r*.49,i%3?0:2)
   }
  }
  for(const [a,b,from,to] of path.fireballs){
   if(t<a||t>=b)continue
   const u=(t-a)/(b-a)
   dir.fromArray(to).sub(target.fromArray(from)).normalize()
   for(let i=0;i<28;i++){
    const s=u-i*.009,r=.34*(1-i/28)*(1-ease(u,.89,1))
    const x=T.MathUtils.lerp(from[0],to[0],s)
    const y=T.MathUtils.lerp(from[1],to[1],s)+r*.31*sin(i*2+t*43)
    const z=T.MathUtils.lerp(from[2]+(road?.offset(from[0])??0),to[2]+(road?.offset(to[0])??0),s)
    spark(x,y,z,r*1.52,r,i<3?1:0)
    spark(x,y+r*.18,z+r*.62,r*1.48,r*.62,i<4?3:1)
   }
  }
  for(let i=count;i<pool.length;i++)pool[i].visible=false
 }
}
