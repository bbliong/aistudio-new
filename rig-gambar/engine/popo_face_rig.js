import * as THREE from "three";
import { DEG } from "./math.js";

// Sample the visible forehead once in head-local coordinates. The two rigid
// eyebrow curves otherwise float off the silhouette when seen from the side.
function foreheadDepth(head) {
  const skull = head.getObjectByName("SM_Kepala");
  if (!skull) return null;
  const {index, attributes:{position}} = skull.geometry;
  const matrix = new THREE.Matrix4().multiplyMatrices(skull.parent.matrix, skull.matrix);
  const scale = 240, width = 241, height = 81;
  const depths = new Float32Array(width*height);
  const vertices = Array.from({length:position.count}, (_,i) => {
    const v = new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(matrix);
    return v.set((v.x+.5)*scale, (v.y-.68)*scale, v.z);
  });
  for (let i=0; i<index.count; i+=3) {
    const a = vertices[index.getX(i)], b = vertices[index.getX(i+1)], c = vertices[index.getX(i+2)];
    const det = (b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
    if (Math.abs(det)<1e-6) continue;
    const left = Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x)));
    const top = Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)));
    for(let y=top;y<height && y<=Math.max(a.y,b.y,c.y);y++) {
      for(let x=left;x<width && x<=Math.max(a.x,b.x,c.x);x++) {
        const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/det;
        const v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/det;
        if(u>=0 && v>=0 && u+v<=1) {
          const j = y*width+x;
          depths[j]=Math.max(depths[j],u*a.z+v*b.z+(1-u-v)*c.z);
        }
      }
    }
  }
  return (x,y) => {
    const fx=(x+.5)*scale, fy=(y-.68)*scale;
    const ix=Math.floor(fx), iy=Math.floor(fy);
    const j=iy*width+ix;
    const row=k=>depths[k]*(1-fx+ix)+depths[k+1]*(fx-ix);
    return row(j)*(1-fy+iy)+row(j+width)*(fy-iy);
  };
}

// Mixer tracks with unchanged values aren't rewritten by Three.js. Restore the
// sampled transform before the mixer runs again, even after pausing or seeking.
export function createPopoFaceRig(boneMap) {
  const names = ["Head","Brow.L","Brow.R","Ear.L","Ear.R","EarTip.L","EarTip.R"];
  const bones = names.map(name => {
    const bone = (boneMap.get(name) ?? boneMap.get(THREE.PropertyBinding.sanitizeNodeName(name)))?.bone;
    return bone;
  });
  // Legacy Popo previews can omit ear controls. Keep the showcase usable.
  if (bones.some(bone => !bone)) return null;
  const base = bones.map(b => ({p:b.position.clone(), q:b.quaternion.clone()}));
  const rot = new THREE.Euler(0,0,0,"ZYX");
  const q = new THREE.Quaternion();
  const depth = foreheadDepth(bones[0]);
  const curves = bones.slice(1,3).map(b => {
    const mesh = b.children.find(o => o.isMesh);
    if (!depth || !mesh) return null;
    mesh.geometry = mesh.geometry.clone();
    const pos = mesh.geometry.attributes.position;
    return {mesh,pos,original:pos.clone()};
  });
  const point = new THREE.Vector3(), matrix = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  let active = false;
  function restore() {
    if (!active) return;
    bones.forEach((b,i) => {
      b.position.copy(base[i].p);
      b.quaternion.copy(base[i].q);
    });
    for (const curve of curves) if (curve) {
      curve.pos.array.set(curve.original.array);
      curve.pos.needsUpdate = true;
    }
    active = false;
  }
  function offset(bone,x,y,z) {
    bone.quaternion.multiply(q.setFromEuler(rot.set(x*DEG,y*DEG,z*DEG)));
  }
  function apply(pose) {
    restore();
    if (!pose) return;
    bones.forEach((b,i) => {
      base[i].p.copy(b.position);
      base[i].q.copy(b.quaternion);
    });
    active = true;
    offset(bones[0], ...pose.head);
    for (let i=0; i<2; i++) {
      const side = i === 0 ? 1 : -1;
      const brow = bones[1+i];
      const lift = pose.brows[i]/1000;
      const angle = pose.brows[2+i];
      brow.position.y += lift - .036*pose.gain;
      offset(brow,0,0,side*angle);
      if (curves[i]) {
        const {mesh,pos,original} = curves[i];
        brow.updateMatrix();
        matrix.multiplyMatrices(brow.matrix,mesh.matrix);
        inverse.copy(matrix).invert();
        for (let j=0;j<pos.count;j++) {
          point.fromBufferAttribute(original,j).applyMatrix4(matrix);
          const z = depth(point.x,point.y);
          if (z > 0) point.z += (z+.008-point.z)*Math.min(1,pose.gain*2);
          point.applyMatrix4(inverse);
          pos.setXYZ(j,point.x,point.y,point.z);
        }
        pos.needsUpdate = true;
      }
      offset(bones[3+i], pose.ears[i]*.22, 0, side*pose.ears[i]);
      offset(bones[5+i], pose.tips[i]*.3, 0, side*pose.tips[i]);
    }
  }
  return {apply, restore};
}
