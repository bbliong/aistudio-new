// Dekode mesh Draco GLB -> JSON (posisi, indeks, JOINTS_0/WEIGHTS_0) untuk generator.
//   node draco_dump.cjs <in.glb> <out.json>
// Memakai decoder Draco milik studio (project/showcase/studio/draco) tanpa dependensi npm.
const fs = require("fs");
const path = require("path");
const dir = path.resolve(__dirname, "../../../project/showcase/studio/draco");
const file = path.join(dir, "draco_decoder.js");
const mod = { exports: {} };
// package.json project/showcase bertipe module, jadi muat sebagai skrip klasik.
new Function("module", "exports", "__filename", "__dirname", "require", fs.readFileSync(file, "utf8"))(
  mod, mod.exports, file, dir, require,
);
const glb = fs.readFileSync(process.argv[2]);
const jl = glb.readUInt32LE(12);
const doc = JSON.parse(glb.slice(20, 20 + jl));
const head = 20 + jl + ((4 - (jl % 4)) % 4);
const bin = glb.slice(head + 8);
mod.exports({ locateFile: (f) => path.join(dir, f) }).then((dr) => {
  const out = { meshes: {} };
  for (const m of doc.meshes) {
    out.meshes[m.name] = m.primitives.map((p) => {
      const e = p.extensions.KHR_draco_mesh_compression;
      const bv = doc.bufferViews[e.bufferView];
      const buf = new Uint8Array(bin.buffer, bin.byteOffset + (bv.byteOffset || 0), bv.byteLength);
      const db = new dr.DecoderBuffer();
      db.Init(buf, buf.length);
      const dec = new dr.Decoder();
      const mesh = new dr.Mesh();
      const st = dec.DecodeBufferToMesh(db, mesh);
      if (!st.ok()) throw new Error(st.error_msg());
      const get = (id) => {
        const a = dec.GetAttributeByUniqueId(mesh, id);
        const arr = new dr.DracoFloat32Array();
        dec.GetAttributeFloatForAllPoints(mesh, a, arr);
        const o = [];
        for (let i = 0; i < arr.size(); i++) o.push(+arr.GetValue(i).toFixed(5));
        dr.destroy(arr);
        return o;
      };
      const res = { mat: p.material, pos: get(e.attributes.POSITION) };
      if (e.attributes.TEXCOORD_0 !== undefined) res.uv = get(e.attributes.TEXCOORD_0);
      if (e.attributes.JOINTS_0 !== undefined) res.j = get(e.attributes.JOINTS_0);
      if (e.attributes.WEIGHTS_0 !== undefined) res.w = get(e.attributes.WEIGHTS_0);
      const ia = new dr.DracoInt32Array();
      res.idx = [];
      for (let f = 0; f < mesh.num_faces(); f++) {
        dec.GetFaceFromMesh(mesh, f, ia);
        res.idx.push(ia.GetValue(0), ia.GetValue(1), ia.GetValue(2));
      }
      dr.destroy(ia);
      dr.destroy(mesh);
      dr.destroy(dec);
      dr.destroy(db);
      return res;
    });
  }
  fs.writeFileSync(process.argv[3], JSON.stringify(out));
  console.log("draco_dump ok:", Object.keys(out.meshes).length, "mesh");
});
