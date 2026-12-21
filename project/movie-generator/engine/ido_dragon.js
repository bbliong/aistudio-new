import * as T from 'three'

export function makeDragon(scene,mesh,distance,path,road,district){
 const {sin,cos,PI}=Math
 const red=0xe03232, gold=0xffba32, dark=0x741337, ivory=0xffefc3
 const body=new T.Group()
 scene.add(body)
 const ball=new T.SphereGeometry(1,16,12)
 function oval(parent,x,y,z,w,h,d,c){
  const o=mesh(ball,c,x,y,z,parent)
  o.scale.set(w,h,d)
  return o
 }
 function spike(parent,x,y,z,r,h,c,a){
  const o=mesh(new T.ConeGeometry(r,h,10),c,x,y,z,parent)
  o.rotation.z=a
  return o
 }
 oval(body,0,0,0,1.04,.55,.54,red)
 oval(body,.17,-.18,0,.83,.415,.46,gold)
 const head=new T.Group()
 body.add(head)
 head.position.set(1.24,.53,0)
 oval(body,.79,.21,0,.63,.38,.39,red).rotation.z=.56
 oval(head,0,0,0,.63,.56,.57,red)
 oval(head,.52,-.125,0,.52,.276,.445,red)
 oval(head,.49,-.32,0,.467,.14,.407,dark)
 const jaw=oval(head,.46,-.39,0,.49,.123,.39,gold)
 const wings=[]
 for(const k of [-1,1]){
  spike(head,-.48,.55,k*.316,.157,.89,ivory,.88)
  spike(head,-.52,.04,k*.43,.17,.63,gold,1.16)
  oval(head,.25,.095,k*.455,.209,.238,.105,ivory)
  oval(head,.32,.084,k*.531,.107,.159,.056,0x281133)
  oval(head,.365,.148,k*.576,.039,.044,.021,0xffffff)
  oval(head,.18,.31,k*.468,.285,.072,.094,dark).rotation.z=-.34
  oval(head,.847,.044,k*.204,.08,.04,.055,dark)
  spike(head,.731,-.339,k*.309,.057,.17,ivory,PI)
  for(const x of [-.58,.54]){
   oval(body,x-.08,-.29,k*.38,.177,.33,.17,red).rotation.z=-.58
   oval(body,x-.27,-.51,k*.4,.25,.124,.128,dark)
  }
  const wing=new T.Group()
  body.add(wing)
  wings.push(wing)
  wing.position.set(0,.24,k*.26)
  wing.scale.z=k
  const points=[[.55,0,0],[.71,.61,1.17],[.14,.96,2.45],[-.41,.57,1.95],[-1.06,.54,2.16],[-1.02,.34,1.44],[-1.67,.16,1.42],[-1.05,.05,.84],[-1.14,0,.38],[-.64,0,0]]
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  g.setIndex([1,2,3,1,3,4,1,4,5,1,5,6,1,6,7,1,7,8,1,8,9,1,9,0])
  g.computeVertexNormals()
  wing.add(new T.Mesh(g,new T.MeshLambertMaterial({color:0xa31447,side:T.DoubleSide})))
  for(const j of [0,2,4,6,8,9]){
   const a=new T.Vector3(...points[1]),b=new T.Vector3(...points[j])
   const rib=mesh(new T.CylinderGeometry(.029,j===0?.12:.066,a.distanceTo(b),8),j===0?red:gold,0,0,0,wing)
   rib.position.lerpVectors(a,b,.5)
   rib.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  }
 }
 const tail=[]
 let parent=body
 for(let i=0;i<11;i++){
  const joint=new T.Group()
  parent.add(joint)
  joint.position.x=i?-.199:-.801
  const r=.352-i*.027
  oval(joint,0,0,0,.285,r,r,red)
  if(i%2===0)spike(joint,0,r+.067,0,.104,.314,gold,.47)
  tail.push(joint)
  parent=joint
 }
 const anchors={mouth:new T.Vector3(),eye:new T.Vector3()}
 return (t,sample)=>{
  const [,dx,y,z,yaw,bite]=sample(t,path)
  body.position.set(distance(t)+dx,y+.105*cos(6*t),z)
  body.rotation.set(.12*cos(3*t),yaw,.12*sin(t*3))
  if(road){
   const x=body.position.x
   const chase=T.MathUtils.clamp(sample(x,district.pursuit)[1],0,1)
   const center=road.offset(distance(t))
   body.position.z=T.MathUtils.lerp(z+road.offset(x),center+.44+.96*T.MathUtils.smoothstep(x,-4,-2),chase)
   body.position.y+=Math.max(0,sample(x,district.flightLift)[1])
   body.rotation.y=T.MathUtils.lerp(yaw+road.heading(x)*.55,.24,chase)
   body.rotation.z-=chase*.36
  }
  head.rotation.y=-.2+.18*sin(t*2)
  head.rotation.z=-.12+.13*sin(t*4)-.28*bite+.31*(1-T.MathUtils.smoothstep(t,path[2][0]-.12,path[2][0]+.21))*bite
  jaw.rotation.z=-.05-.13*(1+sin(5*t))-.44*bite
  jaw.position.y=-.39-.105*bite
  wings.forEach((wing,j)=>wing.rotation.x=(j?1:-1)*(.86*sin(t*8.16)-.16))
  tail.forEach((o,i)=>{
   o.rotation.y=.109*sin(t*4-i*.41)
   o.rotation.z=.135*cos(t*3-i*.32)
  })
  head.localToWorld(anchors.mouth.set(.91,-.36,0))
  head.localToWorld(anchors.eye.set(.59,.34,0))
  return anchors
 }
}
