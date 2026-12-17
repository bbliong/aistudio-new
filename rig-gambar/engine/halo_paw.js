import { FINGER_INK } from "./finger_ink.js";
// Join the shared scan to the last unposed wrist ring in both Halo exports.
// Each cat keeps its own UV atlas, skin joint indices and animation tracks.
export function fitHaloPaw(T, mesh, paw) {
  const g=mesh.geometry, a=g.attributes, p=a.position;
  const morphs=mesh.morphTargetDictionary;
  if (!g.index || !a.skinWeight || !g.morphTargetsRelative ||
      !["Kepal","Buka","Tunjuk","Genggam"].every(k=>morphs?.[k]!==undefined)) return false;
  const keep=[], ring=[], remap=new Map();
  const rows=new Map();
  for (let i=0;i<p.count;i++) {
    const y=p.getY(i);
    if (y<.894) continue;
    if (Math.abs(y-.895)<.001) ring.push(i);
    remap.set(i,keep.length);
    keep.push(i);
  }
  if (!ring.length) return false;
  const side=Math.sign(p.getX(ring[0]));
  for (const i of ring) {
    const angle=Math.atan2(side*p.getX(i)-.435,.185-p.getZ(i));
    rows.set((Math.round(32*angle/(2*Math.PI))+32)%32,remap.get(i));
  }
  if (rows.size!==32) return false;
  const indices=[];
  const old=g.index.array;
  for (let i=0;i<old.length;i+=3) {
    const x=remap.get(old[i]), y=remap.get(old[i+1]), z=remap.get(old[i+2]);
    if (x!==undefined && y!==undefined && z!==undefined) indices.push(x,y,z);
  }
  const map=i=>i<32 ? rows.get(i) : keep.length+i-32;
  for (let i=0;i<paw.indices.length;i+=3) {
    const x=map(paw.indices[i]),y=map(paw.indices[i+1]),z=map(paw.indices[i+2]);
    indices.push(x,side>0?y:z,side>0?z:y);
  }

  const result=new T.BufferGeometry();
  const count=keep.length+paw.points.length;
  const copy = attr => {
    const out=new T.BufferAttribute(new attr.array.constructor(count*attr.itemSize),attr.itemSize,attr.normalized);
    out.name=attr.name;
    keep.forEach((src,dst)=>out.copyAt(dst,attr,src));
    return out;
  };
  for (const [name,attr] of Object.entries(a)) result.setAttribute(name,copy(attr));
  result.morphTargetsRelative=true;
  result.morphAttributes.position=g.morphAttributes.position.map(copy);
  const attrs=result.attributes;
  const wrist=ring[0], forearm=a.skinIndex.getX(wrist), hand=a.skinIndex.getY(wrist);
  const uvCenter=a.uv.getX(keep[rows.get(0)]);
  const clamp=x=>Math.max(0,Math.min(1,x));
  paw.points.forEach(([x,d,z],k)=>{
    const i=keep.length+k;
    const t=clamp(d/.105);
    const y=.875-.94*d;
    const lateral=x-.016*t;
    attrs.position.setXYZ(i,side*(.433+lateral),y,.188+.014*t+z);
    const fore=.42*(1-clamp(d/.055));
    attrs.skinIndex.setXYZW(i,forearm,hand,0,0);
    attrs.skinWeight.setXYZW(i,fore,1-fore,0,0);
    for (const channel of ["uv","uv1","uv2"]) {
      const uv=attrs[channel];
      if (!uv) continue;
      const src=a[channel];
      const u=channel==="uv"?uvCenter:src.getX(keep[rows.get(0)]);
      uv.setXY(i,u+lateral/5.12,src.getY(wrist)+(.895-y)/5.12);
    }

    const smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u);};
    const wThumb=(1-smooth(-.115,-.065,x))*smooth(.065,.125,d);
    const wFing=smooth(-.095,-.055,x);
    const wIdx=wFing*(1-smooth(-.015,.015,x));
    const wMidPinky=smooth(-.025,.015,x);
    const wMid=wMidPinky*(1-smooth(.055,.105,x));
    const wPinky=smooth(.055,.105,x);
    const armD=Math.max(0,d-.125), curlT=smooth(.08,.155,d), tipT=smooth(.11,.24,d);
    const curl=(thMax,m)=>{
      const th=thMax*curlT*m, s=Math.sin(th), c=Math.cos(th);
      return [-.10*x*curlT*m, armD*(1-c)+z*s, armD*s+z*(c-1)];
    };
    const pose=(key,dx,dy,dz)=>result.morphAttributes.position[morphs[key]].setXYZ(i,side*dx,dy,dz);
    // Wide fan from the knuckles so gaps survive at normal showcase size
    // (mirrors blender/tools/halo_cats/upgrade_halo_paw.py).
    const fan=smooth(.07,.17,d);
    pose("Buka",(-.046*wThumb-.030*wIdx+.010*wMid+.044*wPinky)*fan+.010*x*t,-.015*tipT*(wFing+.4*wThumb),-.006*curlT*wFing);
    const [kdx,kdy,kdz]=curl(1.25,wFing);
    pose("Kepal",kdx+.072*wThumb,kdy+.012*wThumb,kdz+.052*wThumb);
    const [gdx,gdy,gdz]=curl(0.90,wFing);
    pose("Genggam",gdx+.048*wThumb,gdy+.008*wThumb,gdz+.050*wThumb);
    const [tdx,tdy,tdz]=curl(1.22,wMidPinky);
    pose("Tunjuk",tdx+.062*wThumb-.008*wIdx*curlT,tdy+.010*wThumb-.022*wIdx*tipT,tdz+.044*wThumb+.005*wIdx*curlT);
  });
  result.setIndex(indices);
  result.computeVertexNormals();
  result.computeBoundingBox();
  result.computeBoundingSphere();
  mesh.geometry=result;
  return true;
}

// Compute concavity-based finger crease attribute directly on rest geometry.
export function markPawCreases(T, geometry, { yMax = 0.78 } = {}) {
  const idx = geometry?.index;
  const pos = geometry?.attributes?.position;
  if (!idx || !pos) return false;

  const smoothstep = (e0, e1, v) => {
    const u = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return u * u * (3 - 2 * u);
  };

  const vCount = pos.count;
  const wid = new Int32Array(vCount);
  const keyToId = new Map();
  const wPos = [];
  for (let i = 0; i < vCount; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const key = `${Math.round(x * 1e4)}:${Math.round(y * 1e4)}:${Math.round(z * 1e4)}`;
    let id = keyToId.get(key);
    if (id === undefined) {
      id = wPos.length;
      keyToId.set(key, id);
      wPos.push([x, y, z]);
    }
    wid[i] = id;
  }

  const wCount = wPos.length;
  const nbrs = Array.from({ length: wCount }, () => new Set());
  const normAttr = geometry.attributes.normal;
  const wNorm = Array.from({ length: wCount }, () => [0, 0, 0]);
  const arr = idx.array;

  for (let t = 0; t < arr.length; t += 3) {
    const wa = wid[arr[t]], wb = wid[arr[t + 1]], wc = wid[arr[t + 2]];
    if (wa !== wb) { nbrs[wa].add(wb); nbrs[wb].add(wa); }
    if (wb !== wc) { nbrs[wb].add(wc); nbrs[wc].add(wb); }
    if (wc !== wa) { nbrs[wc].add(wa); nbrs[wa].add(wc); }
    if (!normAttr && wa !== wb && wb !== wc && wc !== wa) {
      const a = wPos[wa], b = wPos[wb], c = wPos[wc];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const wi of [wa, wb, wc]) {
        wNorm[wi][0] += nx; wNorm[wi][1] += ny; wNorm[wi][2] += nz;
      }
    }
  }

  if (normAttr) {
    for (let i = 0; i < vCount; i++) {
      const wi = wid[i];
      wNorm[wi][0] += normAttr.getX(i);
      wNorm[wi][1] += normAttr.getY(i);
      wNorm[wi][2] += normAttr.getZ(i);
    }
  }

  const wCrease = new Float32Array(wCount);
  for (let wi = 0; wi < wCount; wi++) {
    const p = wPos[wi];
    if (p[1] >= yMax || nbrs[wi].size === 0) continue;
    const n = wNorm[wi];
    const nLen = Math.hypot(n[0], n[1], n[2]);
    if (nLen < 1e-6) continue;
    const nx = n[0] / nLen, ny = n[1] / nLen, nz = n[2] / nLen;
    let mx = 0, my = 0, mz = 0, eSum = 0;
    for (const ni of nbrs[wi]) {
      const q = wPos[ni];
      const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
      mx += q[0]; my += q[1]; mz += q[2];
      eSum += Math.hypot(dx, dy, dz);
    }
    const inv = 1 / nbrs[wi].size;
    const eMean = eSum * inv;
    if (eMean < 1e-6) continue;
    const lx = mx * inv - p[0], ly = my * inv - p[1], lz = mz * inv - p[2];
    const c = (lx * nx + ly * ny + lz * nz) / eMean;
    wCrease[wi] = smoothstep(0.05, 0.18, c);
  }

  const out = new Float32Array(vCount);
  for (let i = 0; i < vCount; i++) out[i] = wCrease[wid[i]];
  geometry.setAttribute("pawCrease", new T.BufferAttribute(out, 1));
  return true;
}

// Shade finger separation on the paw. Two layers:
// 1. Concavity creases from markPawCreases() (soft groove shading).
// 2. Continuous separator lines drawn per-fragment in paw-local
//    coordinates (lateral x: thumb -x .. pinky +x; d: wrist->fingertip,
//    recovered from the baked placement x = side*(0.433+lateral),
//    y = 0.875-0.94*d). Per-fragment interpolation keeps the line thin
//    and unbroken at normal showcase size, where the sparse vertex
//    attribute alone speckled into dots and the fingers merged into
//    one lobe. Bind-pose coordinates ride along with morphs/skinning,
//    and the line wraps front and back so it reads at 3/4 too.
export function pawCreases(material) {
  const compile=material.onBeforeCompile;
  material.customProgramCacheKey=()=>"halo-paw-5";
  material.onBeforeCompile=(shader,renderer)=>{
    compile.call(material,shader,renderer);
    shader.vertexShader="attribute float pawCrease;\nvarying float vPawCrease;\nvarying vec2 vPawLocal;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
      vPawCrease = pawCrease;
      float pawD = (0.875 - position.y) / 0.94;
      vPawLocal = vec2(abs(position.x) - 0.433 + 0.016 * clamp(pawD / 0.105, 0.0, 1.0), pawD);`);
    shader.fragmentShader="varying float vPawCrease;\nvarying vec2 vPawLocal;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      float pawLat = vPawLocal.x;
      float pawD = vPawLocal.y;
      float pawFade = smoothstep(0.115, 0.150, pawD);
      float pawLine = 0.0;
      pawLine = max(pawLine, exp(-pow((pawLat + 0.098) / ${FINGER_INK.pawSigma.toFixed(4)}, 2.0))
        * (1.0 - smoothstep(0.185, 0.215, pawD)));
      pawLine = max(pawLine, exp(-pow((pawLat + 0.008) / ${FINGER_INK.pawSigma.toFixed(4)}, 2.0))
        * (1.0 - smoothstep(0.225, 0.252, pawD)));
      pawLine = max(pawLine, exp(-pow((pawLat - 0.088) / ${FINGER_INK.pawSigma.toFixed(4)}, 2.0))
        * (1.0 - smoothstep(0.215, 0.242, pawD)));
      pawLine *= pawFade;
      float pawShade = max(pawLine * ${FINGER_INK.pawLine.toFixed(4)}, smoothstep(0.30, 0.85, vPawCrease) * ${FINGER_INK.pawCrease.toFixed(4)});
      diffuseColor.rgb *= mix(vec3(1.0), vec3(${FINGER_INK.pawTint.map(v=>v.toFixed(3)).join(', ')}), pawShade);`);
  };
}
