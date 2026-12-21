// Run from repository root with the path to the Meshy remesh.
import { read, writer } from "./ido-meshy/glb.mjs";
const base = "shared/characters/naoki/";
const src = read(process.argv[2]),
  dst = read("blender/characters/naoki/mixamo/naoki_mixamo.glb");
const d = dst.doc,
  s = src.doc,
  node = d.nodes.find((n) => n.name === "NaokiMeshyBody");
const mesh = d.meshes[node.mesh],
  old = mesh.primitives[0].attributes;
const [p, j, w] = ["POSITION", "JOINTS_0", "WEIGHTS_0"].map((k) =>
  dst.array(old[k]),
);
const raw = s.meshes[0].primitives[0];
const pos = Float32Array.from(
  src.array(raw.attributes.POSITION),
  (v, i) => ((v - [4171, 0, 3575][i % 3]) * 2) / 16383,
);
const joints = new Uint8Array((pos.length / 3) * 4),
  weights = new Float32Array(joints.length);
const cells = new Map();
const key = (x, y, z) => x * 10000 + y * 100 + z;
for (let i = 0; i < p.length; i += 3) {
  const id = key(
    Math.floor(p[i] * 10),
    Math.floor(p[i + 1] * 10),
    Math.floor(p[i + 2] * 10),
  );
  if (!cells.has(id)) cells.set(id, []);
  cells.get(id).push(i);
}
// Interpolate nearby skin influences in bind space, ignoring UV boundaries.
function smooth(t) {
  t = Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}
// Follow connected sleeve surfaces below the fused armpit, welding UV seams.
const indices = src.array(raw.indices);
const edges = new Map();
const point = i => pos.slice(i,i+3).join(',');
for(let i=0;i<indices.length;i++){
  const a=indices[i]*3,b=indices[i%3===2?i-2:i+1]*3;
  if(pos[a+1]>.62 || pos[b+1]>.62) continue;
  const id=point(a);
  if(!edges.has(id)) edges.set(id,[]);
  edges.get(id).push(b);
}
const arms=new Set();
for(let i=0;i<pos.length;i+=3) if(Math.abs(pos[i])>.46 && pos[i+1]<.59) arms.add(point(i));
for(const id of arms) for(const b of edges.get(id)||[]) arms.add(point(b));

for (let i = 0; i < pos.length; i += 3) {
  const x = pos[i],
    y = pos[i + 1],
    z = pos[i + 2],
    near = [];
  // Keep the baked expression rigid. The original scan has an open mouth.
  if (y > 1.01) {
    joints[(i / 3) * 4] = 5;
    weights[(i / 3) * 4] = 1;
    continue;
  }
  // The donor's wrist ends at the cuff. Keep the scan's own fingers on
  // the hand and blend the fused underarm progressively into the chest.
  const side = Math.abs(x);
  if (side > .20 && y > .30 && y < .96 && (y > .49 || side > .32)) {
    const arm = x > 0 ? 10 : 14;
    const edge = .298-.080*smooth((y-.62)/.26);
    const span = .063+.105*smooth((y-.62)/.20);
    const sleeve = y <= .62 ? Number(arms.has(point(i))) : smooth(.5+(side-edge)/span)*smooth((.965-y)/.13);
    const elbow = smooth((.775-y)/.145);
    const wrist = smooth((.59-y)/.095);
    const waist = smooth((.76-y)/.15);
    const k = i/3*4;
    if (wrist > 0) {
      joints.set([arm+1,arm+2,2,1],k);
      weights.set([sleeve*(1-wrist),sleeve*wrist,(1-sleeve)*.7,(1-sleeve)*.3],k);
    } else {
      joints.set([arm,arm+1,3,2],k);
      weights.set([sleeve*(1-elbow),sleeve*elbow,(1-sleeve)*(1-waist),(1-sleeve)*waist],k);
    }
    continue;
  }
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (let c = -1; c <= 1; c++) {
        const cell = cells.get(
          key(
            Math.floor(x * 10) + a,
            Math.floor(y * 10) + b,
            Math.floor(z * 10) + c,
          ),
        );
        if (cell)
          for (const k of cell)
            near.push([
              k,
              (x - p[k]) ** 2 + (y - p[k + 1]) ** 2 + (z - p[k + 2]) ** 2,
            ]);
      }
  if (!near.length)
    for (let k = 0; k < p.length; k += 3)
      near.push([
        k,
        (x - p[k]) ** 2 + (y - p[k + 1]) ** 2 + (z - p[k + 2]) ** 2,
      ]);
  const scores = new Map();
  for (const [k, r] of near.sort((a, b) => a[1] - b[1]).slice(0, 12)) {
    for (let l = (k / 3) * 4; l < (k / 3) * 4 + 4; l++)
      scores.set(j[l], (scores.get(j[l]) || 0) + w[l] / (0.00005 + r));
  }
  const best = [...scores].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const sum = best.reduce((s, v) => s + v[1], 0);
  if (!sum) throw Error("Unbound vertex " + [x, y, z]);
  best.forEach(([id, v], k) => {
    joints[(i / 3) * 4 + k] = id;
    weights[(i / 3) * 4 + k] = v / sum;
  });
}
const parts = [dst.bin];
let offset = dst.bin.length;
function view(arr) {
  const bytes = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  const id =
    d.bufferViews.push({
      buffer: 0,
      byteOffset: offset,
      byteLength: bytes.length,
    }) - 1;
  const pad = (4 - (bytes.length % 4)) % 4;
  parts.push(bytes, Buffer.alloc(pad));
  offset += bytes.length + pad;
  return id;
}
function attr(data, type, componentType = 5126) {
  const count = data.length / { VEC3: 3, VEC2: 2, VEC4: 4, SCALAR: 1 }[type];
  const a = { bufferView: view(data), type, count, componentType };
  if (type === "VEC3") {
    const axes = [0, 1, 2].map((k) => pos.filter((_, i) => i % 3 === k));
    a.min = axes.map((v) => Math.min(...v));
    a.max = axes.map((v) => Math.max(...v));
  }
  return d.accessors.push(a) - 1;
}
const mat = s.materials[raw.material];
for (const map of [
  mat.pbrMetallicRoughness.baseColorTexture,
  mat.pbrMetallicRoughness.metallicRoughnessTexture,
  mat.normalTexture,
]) {
  const img =
    s.images[s.textures[map.index].extensions.EXT_texture_webp.source];
  const v = s.bufferViews[img.bufferView],
    start = v.byteOffset || 0;
  const source =
    d.images.push({
      ...img,
      bufferView: view(src.bin.subarray(start, start + v.byteLength)),
    }) - 1;
  map.index =
    d.textures.push({ extensions: { EXT_texture_webp: { source } } }) - 1;
}
d.extensionsUsed.push("EXT_texture_webp");
d.extensionsRequired = [
  ...new Set([...(d.extensionsRequired || []), "EXT_texture_webp"]),
];



// Partition by connected sleeve below the armpit and by shoulder plane above it.
const sideOf = i => {
  const x=Math.abs(pos[i]), y=pos[i+1];
  if(y<=.62) return arms.has(point(i)) ? 1 : -1;
  return Math.min(x-(.286-.29*(y-.64)),.886-y)*30;
};
const border=new Map(), faces=[];
for(let k=0;k<indices.length;k+=3){
  const tri=Array.from(indices.slice(k,k+3));
  const sleeve=tri.reduce((s,v)=>s+sideOf(v*3),0)>0;
  faces.push({tri,sleeve});
  if(!sleeve) continue;
  tri.forEach((a,i)=>{
    const b=tri[(i+1)%3], u=point(a*3),v=point(b*3);
    if(!border.delete(v+'|'+u))border.set(u+'|'+v,[a,b]);
  });
}

// Split shared vertices and close both surfaces with a rounded inset ring.
// Sample an unmarked blue area of the jacket for the new interior faces.
const P=[...pos], N=[...src.array(raw.attributes.NORMAL)], U=[...src.array(raw.attributes.TEXCOORD_0)];
const J=[...joints], W=[...weights], T=[];
const copies=new Map(), owners=new Map();
function bind(i,sleeve){
  const x=P[i*3],y=P[i*3+1],k=i*4;
  if(Math.abs(x)<.17 || y<.49 || y>.96) return;
  if(sleeve){
    const arm=x>0?10:14, elbow=smooth((.775-y)/.145),wrist=smooth((.59-y)/.095);
    const anchor=smooth((y-.69)/.16)*smooth((.36-Math.abs(x))/.14);
    J.splice(k,4,arm,arm+1,arm+2,3);
    W.splice(k,4,(1-elbow)*(1-anchor),(elbow-wrist)*(1-anchor),wrist,anchor);
  }else{
    const t=smooth((y-.61)/.15);
    J.splice(k,4,2,3,0,0);
    W.splice(k,4,1-t,t,0,0);
  }
}
for(const {tri,sleeve} of faces)for(const v of tri){
  if(!owners.has(v)){owners.set(v,sleeve);bind(v,sleeve)}
  if(owners.get(v)===sleeve){T.push(v);continue}
  if(!copies.has(v)){
    const i=P.length/3; copies.set(v,i);
    P.push(...pos.slice(v*3,v*3+3));N.push(...N.slice(v*3,v*3+3));U.push(...U.slice(v*2,v*2+2));
    J.push(0,0,0,0);W.push(0,0,0,0);bind(i,sleeve);
  }
  T.push(copies.get(v));
}
for(const sleeve of [true,false])for(const sign of [-1,1]){
  const center=[sign*(sleeve?.217:.298),.775,.033];
  const ring=new Map();
  function vertex(p){
    const i=P.length/3;
    P.push(...p);N.push(sign*(sleeve?-1:1),0,0);U.push(.0265+(p[2]-.03)*.003,.029+(p[1]-.775)*.003);
    J.push(0,0,0,0);W.push(0,0,0,0);bind(i,sleeve);
    return i;
  }
  const hub=vertex(center);
  function loop(v){
    const key=point(v*3);
    if(!ring.has(key)){
      const p=Array.from(pos.slice(v*3,v*3+3));
      ring.set(key,[vertex(p),vertex(p.map((x,k)=>x+(center[k]-x)*(k===0?.72:.38)))]);
    }
    return ring.get(key);
  }
  for(const [a,b] of border.values()){
    if(Math.sign(pos[a*3])!==sign)continue;
    const [i,j]=loop(sleeve?b:a),[k,l]=loop(sleeve?a:b);
    T.push(i,k,l,i,l,j,j,l,hub);
  }
}
mesh.name = "Cute_Big_Head_Baby_Remeshed";
mesh.primitives = [{
 attributes:{POSITION:attr(Float32Array.from(P),"VEC3"),NORMAL:attr(Float32Array.from(N),"VEC3"),
 TEXCOORD_0:attr(Float32Array.from(U),"VEC2"),JOINTS_0:attr(Uint8Array.from(J),"VEC4",5121),WEIGHTS_0:attr(Float32Array.from(W),"VEC4")},
 indices:attr(Uint16Array.from(T),"SCALAR",5123),material:d.materials.push(mat)-1
}];
console.log(P.length/3,T.length);
writer({doc:d,bin:Buffer.concat(parts)}).save(base+"naoki_remesh.glb");
