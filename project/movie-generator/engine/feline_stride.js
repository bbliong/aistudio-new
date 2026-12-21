import {Quaternion,Vector3} from 'three'

// Rotary gallop. Offsets are fractions of distance, shared with foley.
export const contacts=[['FootL',0],['FootR',.135],['HandR',.46],['HandL',.605]]
const axis=new Vector3(1,0,0)
const pitch=a=>new Quaternion().setFromAxisAngle(axis,a)
const tau=2*Math.PI

export function pawPath(u,stride,front){
 // Stance cancels course velocity. Hermite tangents match at toe-off and touchdown.
 const speed=-stride,reach=.08*stride
 if(u<=.16)return {z:reach+speed*u,y:0}
 // Keep the hind leg trailing while the opposite foreleg reaches past the muzzle.
 const keys=front
  ?[[.16,-reach,0,speed],[.25,-.43,.11,0],[.43,-.23,.22,2.4],
    [.61,.36,.16,2.7],[.76,.65,.19,0],[.89,.62,.13,-.8],[1,reach,0,speed]]
  :[[.16,-reach,0,speed],[.27,-.61,.21,-.7],[.38,-.64,.29,0],
    [.51,-.39,.22,3.6],[.7,.24,.14,2.1],[.89,.43,.08,0],[1,reach,0,speed]]
 const i=keys.findIndex(k=>k[0]>=u)
 const [a,z,y,v]=keys[i-1],[b,Z,Y,V]=keys[i]
 const t=(u-a)/(b-a),f=t*t*(3-2*t)
 return {z:z+(Z-z)*f+(b-a)*t*(1-t)*((1-t)*v-t*V),y:y+(Y-y)*f}
}

// Compose in rig space so camera, wall roll and course transforms never feed back.
function child(parent,bone){
 return {p:bone.position.clone().applyQuaternion(parent.q).add(parent.p),q:parent.q.clone().multiply(bone.quaternion)}
}
function aim(q,axis,target){
 const from=axis.clone().normalize().applyQuaternion(q)
 return new Quaternion().setFromUnitVectors(from,target.normalize()).multiply(q)
}
function solve(parent,a,b,c,path,front,w){
 const reach=Math.max(0,(front?path.z:-path.z)-.33)*Math.min(1,path.y/.13)
 // Slide the shoulder blade along the ribcage on the forward swing.
 if(front)a.position.addScaledVector(new Vector3(0,0,1).applyQuaternion(parent.q.clone().invert()),.41*reach*w)
 const root=child(parent,a),mid=child(root,b)
 // Keep the plant fixed as the spine compresses under the shoulders.
 const anchor=front?.80:.06
 const dir=new Vector3(-root.p.x*.08,(front?.145:.205)+path.y-root.p.y,path.z+(anchor-root.p.z)*Math.max(0,1-path.y/.12))
 const l=b.position.length(),r=c.position.length()
 const d=Math.max(Math.abs(l-r)+.001,Math.min(l+r-.001,dir.length()))
 dir.normalize()
 const along=(d*d+l*l-r*r)/(2*d)
 const pole=new Vector3(0,0,front?-1:1).projectOnPlane(dir).normalize()
 const knee=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
 const lower=dir.multiplyScalar(d).sub(knee)
 const qa=aim(root.q,b.position,knee),qb=aim(mid.q,c.position,lower)
 const kick=Math.max(0,-path.z)*Math.min(1,path.y/.12)
 const paw=front?pitch(1.83+kick*2.2-.79*reach):pitch(3.95*kick).multiply(new Quaternion(0,Math.SQRT1_2,Math.SQRT1_2,0))
 a.quaternion.slerp(parent.q.clone().invert().multiply(qa),w)
 b.quaternion.slerp(qa.invert().multiply(qb),w)
 c.quaternion.slerp(qb.invert().multiply(paw),w)
}

export function gallop(bones,phase,stride,w){
 if(!w)return 0
 const {Hips,Spine,Chest,Head,Tail01}=bones
 const stretch=Math.cos(tau*(phase-.36)),curl=.13*(1-stretch)
 const hipPitch=1.56-curl
 Hips.position.y+=(.565+.015*Math.sin(tau*(phase-.18))-Hips.position.y)*w
 Hips.quaternion.slerp(pitch(hipPitch),w)
 Spine.position.y*=1+(.085+.16*stretch)*w
 Chest.position.y*=1+(.085+.16*stretch)*w
 Spine.quaternion.slerp(pitch(1.22*curl),w)
 Chest.quaternion.slerp(pitch(.37*curl+.025),w)
 Head.rotateX((.035-.59*curl)*w)
 Tail01.quaternion.slerp(pitch(-hipPitch-1.54+.10*Math.sin(tau*(phase-.22))),w)
 bones.Tail02.rotateX(-.28*w)
 const hips={p:Hips.position,q:Hips.quaternion}
 const chest=child(child(hips,Spine),Chest)
 let clearance=Infinity
 for(const [name,offset] of contacts){
  const side=name.at(-1),front=name.startsWith('Hand')
  const path=pawPath((phase-offset+1)%1,stride,front)
  clearance=Math.min(clearance,path.y)
  solve(front?child(chest,bones['Shoulder'+side]):hips,
   bones[(front?'UpperArm':'Thigh')+side],bones[(front?'Forearm':'Shin')+side],bones[name],path,front,w)
 }
 return w*clearance
}
