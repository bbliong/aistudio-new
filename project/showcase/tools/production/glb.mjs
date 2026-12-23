import { readFileSync } from "node:fs";
import { localFile, sha256 } from "./workspace.mjs";

export function check(condition, reason) {
  if (!condition) throw new Error(reason);
}

export function at(list, index, what) {
  check(Number.isInteger(index) && index >= 0 && list?.[index] != null, `Invalid ${what} index ${index}`);
  return list[index];
}

// Read GLB 2 containers without loading embedded images or executing external URIs.
export function parseGlb(bytes) {
  check(bytes.length >= 20 && bytes.toString("ascii",0,4) === "glTF", "Invalid GLB header");
  check(bytes.readUInt32LE(4) === 2 && bytes.readUInt32LE(8) === bytes.length, "Invalid GLB version or length");
  let doc, bin;
  for (let offset = 12; offset < bytes.length;) {
    check(offset + 8 <= bytes.length, "Truncated chunk");
    const size = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset+4);
    const end = offset + 8 + size;
    check(size % 4 === 0 && end <= bytes.length, "Invalid chunk size");
    const chunk = bytes.subarray(offset+8,end);
    if (offset === 12) {
      check(type === 0x4e4f534a, "Expected JSON chunk");
      doc = JSON.parse(new TextDecoder("utf8",{fatal:true}).decode(chunk));
      check(doc?.asset?.version === "2.0", "Invalid glTF version");
    } else if (type === 0x004e4942) {
      check(!bin,"Duplicate binary chunk");
      bin = chunk;
    } else check(type !== 0x4e4f534a, "Duplicate JSON chunk");
    offset = end;
  }
  for (const [index,buffer] of (doc.buffers ?? []).entries()) {
    check(!buffer.uri && index === 0 && Number.isInteger(buffer.byteLength) && buffer.byteLength > 0 &&
      bin && bin.length >= buffer.byteLength && bin.length-buffer.byteLength <= 3, "Invalid or external binary buffer");
  }
  for (const view of doc.bufferViews ?? []) {
    const start = view.byteOffset ?? 0;
    check(Number.isInteger(start) && start >= 0 && Number.isInteger(view.byteLength) && view.byteLength > 0 &&
      start + view.byteLength <= at(doc.buffers,view.buffer,"buffer").byteLength,"Invalid bufferView bounds");
  }
  return {doc,bin,bytes:bytes.length,sha256:sha256(bytes)};
}

export function loadGlb(spec) {
  const glb = parseGlb(readFileSync(localFile(spec.path)));
  check(spec.sha256 === glb.sha256, "SHA-256 mismatch: "+spec.path);
  return glb;
}

// Production animation streams use dense float accessors. Fail explicitly on unsupported encodings.
function samples({doc,bin}, index, type, time) {
  const acc = at(doc.accessors,index,"animation accessor");
  const width = {SCALAR:1,VEC3:3,VEC4:4}[type];
  check(acc.componentType === 5126 && acc.type === type && !acc.sparse &&
    Number.isInteger(acc.count) && acc.count > 0, "Invalid or unsupported animation accessor "+index);
  const view = at(doc.bufferViews,acc.bufferView,"bufferView");
  const stride = view.byteStride ?? width*4;
  const offset = acc.byteOffset ?? 0;
  check(Number.isInteger(offset) && offset >= 0 && stride >= width*4 && stride%4 === 0 &&
    offset+(acc.count-1)*stride+width*4 <= view.byteLength, "Animation accessor outside view");
  const base = (view.byteOffset ?? 0)+offset;
  let previous = -1, constant = true;
  for (let i=0;i<acc.count;i++) {
    for (let j=0;j<width;j++) {
      const x = bin.readFloatLE(base+i*stride+j*4);
      check(Number.isFinite(x), "Non-finite animation sample");
      if (time) check(x >= 0 && x > previous, "Animation times must increase");
      if (x !== bin.readFloatLE(base+j*4)) constant = false;
      previous = x;
    }
  }
  return {count:acc.count,last:previous,constant};
}

export function clips(glb, meshes) {
  const {doc} = glb, cache = new Map();
  function read(idx,type,time=false) {
    const key = [idx,type,time].join("/");
    if (!cache.has(key)) cache.set(key,samples(glb,idx,type,time));
    return cache.get(key);
  }
  return (doc.animations ?? []).map(({name,channels,samplers},index) => {
    check(channels?.length,"Empty clip "+index);
    const targets = new Set();
    let duration = 0;
    const tracks = channels.map(({sampler,target}) => {
      const {node,path} = target;
      const obj = at(doc.nodes,node,"animation node");
      const {input,output,interpolation="LINEAR"} = at(samplers,sampler,"sampler");
      check(["LINEAR","CUBICSPLINE","STEP"].includes(interpolation), "Unknown interpolation");
      const type = {translation:"VEC3",scale:"VEC3",rotation:"VEC4",weights:"SCALAR"}[path];
      check(typeof type === "string" && !targets.has(node+"/"+path),"Invalid or duplicate track "+node+"/"+path);
      targets.add(node+"/"+path);
      const times = read(input,"SCALAR",true);
      const values = read(output,type);
      const weights = path === "weights" ? at(meshes,obj.mesh,"weight mesh").targetCount : 1;
      check(values.count === times.count * weights * (interpolation === "CUBICSPLINE" ? 3 : 1),"Track size mismatch "+node+"/"+path);
      duration = Math.max(duration,times.last);
      return {node,path,input,output,keys:times.count,interpolation,constant:values.constant};
    });
    return {index,name:name ?? null,duration,tracks};
  });
}
