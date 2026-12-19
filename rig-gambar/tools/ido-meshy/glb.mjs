// Offline GLB adapter for the studio's packed animation libraries.
import fs from "node:fs";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Quaternion, Vector3 } from "three";
await MeshoptDecoder.ready;

export function read(file) {
  const bytes = fs.readFileSync(file);
  const end = 20 + bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, end));
  const bin = bytes.subarray(end + 8);
  const cache = new Map();
  function array(index) {
    const a = doc.accessors[index],
      v = doc.bufferViews[a.bufferView];
    const ext = v.extensions?.EXT_meshopt_compression;
    if (ext && !cache.has(v)) {
      const dst = new Uint8Array(ext.count * ext.byteStride);
      MeshoptDecoder.decodeGltfBuffer(
        dst,
        ext.count,
        ext.byteStride,
        bin.subarray(ext.byteOffset || 0, (ext.byteOffset || 0) + ext.byteLength),
        ext.mode,
        ext.filter,
      );
      cache.set(v, dst);
    }
    const buf = ext ? cache.get(v) : bin;
    const Ctor = {
      5126: Float32Array,
      5122: Int16Array,
      5123: Uint16Array,
      5121: Uint8Array,
      5120: Int8Array,
    }[a.componentType];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const stride =
      (v.byteStride || ext?.byteStride || size * Ctor.BYTES_PER_ELEMENT) / Ctor.BYTES_PER_ELEMENT;
    const start = buf.byteOffset + (ext ? 0 : v.byteOffset || 0) + (a.byteOffset || 0);
    const data = new Ctor(buf.buffer, start, (a.count - 1) * stride + size);
    const divisor = a.normalized ? { 5122: 32767, 5123: 65535, 5121: 255, 5120: 127 }[a.componentType] : 1;
    if (stride === size && divisor === 1) return data;
    return Float32Array.from(
      { length: a.count * size },
      (_, i) => data[Math.floor(i / size) * stride + (i % size)] / divisor,
    );
  }
  return { doc, bin, array };
}

export function skeleton(asset) {
  const { doc, array } = asset;
  const bones = {},
    order = [];
  function walk(index, parent) {
    const n = doc.nodes[index];
    const name = n.name;
    if (n.mesh != null || Object.hasOwn(bones, name)) return;
    const pos = new Vector3(...(n.translation || [])),
      rot = new Quaternion(...(n.rotation || [])).normalize();
    const b = {
      name,
      index,
      parent,
      pos,
      rot,
      p: pos.clone(),
      q: rot.clone(),
      wp: new Vector3(),
      wq: new Quaternion(),
    };
    bones[name] = b;
    order.push(b);
    for (const child of n.children || []) walk(child, b);
  }
  for (const i of doc.scenes[doc.scene || 0].nodes) walk(i, null);
  function fk() {
    for (const b of order) {
      b.wp.copy(b.p);
      b.wq.copy(b.q);
      if (b.parent) {
        b.wp.applyQuaternion(b.parent.wq).add(b.parent.wp);
        b.wq.premultiply(b.parent.wq);
      }
    }
  }
  fk();
  for (const b of order) {
    b.rest = b.wq.clone();
    b.origin = b.wp.clone();
  }
  function clip(animation) {
    let duration = 0;
    const tracks = [];
    for (const { sampler, target } of animation.channels) {
      const b = bones[doc.nodes[target.node].name];
      if (b?.index !== target.node || !["translation", "rotation"].includes(target.path)) continue;
      const s = animation.samplers[sampler],
        t = array(s.input),
        values = array(s.output);
      duration = Math.max(duration, t.at(-1));
      const rotation = target.path === "rotation";
      const value = rotation ? b.q : b.p,
        other = value.clone(),
        width = rotation ? 4 : 3;
      let i = 0;
      tracks.push((time) => {
        while (i + 1 < t.length && t[i + 1] <= time) i++;
        value.fromArray(values, width * i);
        if (i + 1 < t.length && time > t[i] && s.interpolation !== "STEP") {
          const k = (time - t[i]) / (t[i + 1] - t[i]);
          other.fromArray(values, width * (i + 1));
          if (rotation) value.slerp(other, k);
          else value.lerp(other, k);
        }
        if (rotation) value.normalize();
      });
    }
    for (const b of order) {
      b.q.copy(b.rot);
      b.p.copy(b.pos);
    }
    return {
      duration,
      sample(time) {
        for (const track of tracks) track(time);
        fk();
      },
    };
  }
  return { bones, order, fk, clip };
}

// Keep the original mesh, embedded textures, skin and the initial Menoleh action.
export function writer({ doc, bin }) {
  const chunks = [bin];
  let offset = bin.length;
  function add(data, size, type) {
    const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    const view = doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: b.length }) - 1;
    chunks.push(b);
    offset += b.length;
    const a = { bufferView: view, componentType: 5126, type, count: data.length / size };
    if (size === 1) {
      a.min = [data[0]];
      a.max = [data.at(-1)];
    }
    return doc.accessors.push(a) - 1;
  }
  function append(name, times, tracks, extras) {
    const anim = { name, extras, channels: [], samplers: [] };
    const input = add(times, 1, "SCALAR");
    for (const { index, path, data } of tracks) {
      const rotate = path === "rotation",
        size = rotate ? 4 : 3;
      const output = add(data, size, rotate ? "VEC4" : "VEC3");
      const sampler = anim.samplers.push({ input, output }) - 1;
      anim.channels.push({ sampler, target: { node: index, path } });
    }
    doc.animations.push(anim);
  }
  function save(path) {
    doc.buffers[0].byteLength = offset;
    const json = Buffer.from(JSON.stringify(doc));
    const padded = Buffer.alloc((json.length + 3) & ~3, 32);
    json.copy(padded);
    const header = Buffer.from(
      new Uint32Array([0x46546c67, 2, 28 + padded.length + offset, padded.length, 0x4e4f534a]).buffer,
    );
    const binary = Buffer.from(new Uint32Array([offset, 0x004e4942]).buffer);
    fs.writeFileSync(path, Buffer.concat([header, padded, binary, ...chunks]));
  }
  return { append, save };
}
