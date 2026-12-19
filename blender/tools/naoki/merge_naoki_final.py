#!/usr/bin/env python3
"""Gabung Naoki showcase jadi satu GLB: naoki_final.glb.

Isi: basis rig/animasi naoki_2d_flat.glb + badan Meshy (naoki_meshy.glb)
+ mesh tangan rig jari (dari naoki_showcase.glb) + partner Ido
(ido_showcase.glb, properti peluk). Penggabungan murni level glTF:
geometri, morph, animasi, dan material disalin apa adanya, hanya indeks
bufferView/accessor/material/node yang digeser. Bentuk tidak berubah.
"""
import copy
import json
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
NAOKI = ROOT / "shared/characters/naoki"
OUT = NAOKI / "naoki_final.glb"


def read_glb(path):
    data = Path(path).read_bytes()
    assert data[:4] == b"glTF", path
    ln = struct.unpack("<I", data[12:16])[0]
    gltf = json.loads(data[20:20 + ln])
    off = 20 + ln
    bln = struct.unpack("<I", data[off:off + 4])[0]
    assert data[off + 4:off + 8] == b"BIN\x00"
    return gltf, data[off + 8:off + 8 + bln]


class Merger:
    def __init__(self, base_gltf, base_bin):
        self.g = copy.deepcopy(base_gltf)
        self.bin = bytearray(base_bin)
        self._bv_cache = {}
        self._acc_cache = {}
        for key in ("bufferViews", "accessors", "materials", "textures",
                    "images", "samplers", "meshes", "nodes", "skins"):
            self.g.setdefault(key, [])

    def append_bytes(self, chunk):
        while len(self.bin) % 4:
            self.bin.append(0)
        off = len(self.bin)
        self.bin += chunk
        return off

    def copy_buffer_view(self, src, src_bin, idx):
        key = (id(src), idx)
        if key in self._bv_cache:
            return self._bv_cache[key]
        bv = copy.deepcopy(src["bufferViews"][idx])
        start = bv.get("byteOffset", 0)
        bv["byteOffset"] = self.append_bytes(
            src_bin[start:start + bv["byteLength"]])
        bv["buffer"] = 0
        self.g["bufferViews"].append(bv)
        self._bv_cache[key] = len(self.g["bufferViews"]) - 1
        return self._bv_cache[key]

    def copy_accessor(self, src, src_bin, idx):
        key = (id(src), idx)
        if key in self._acc_cache:
            return self._acc_cache[key]
        acc = copy.deepcopy(src["accessors"][idx])
        if "bufferView" in acc:
            acc["bufferView"] = self.copy_buffer_view(
                src, src_bin, acc["bufferView"])
        sparse = acc.get("sparse")
        if sparse:
            for part in ("indices", "values"):
                sparse[part]["bufferView"] = self.copy_buffer_view(
                    src, src_bin, sparse[part]["bufferView"])
        self.g["accessors"].append(acc)
        self._acc_cache[key] = len(self.g["accessors"]) - 1
        return self._acc_cache[key]

    def copy_material(self, src, src_bin, idx, cache):
        if idx in cache:
            return cache[idx]
        mat = copy.deepcopy(src["materials"][idx])

        def remap_texture(tex):
            if not isinstance(tex, dict) or "index" not in tex:
                return
            old = src["textures"][tex["index"]]
            new_tex = copy.deepcopy(old)
            img = copy.deepcopy(src["images"][old["source"]])
            img["bufferView"] = self.copy_buffer_view(
                src, src_bin, img["bufferView"])
            self.g["images"].append(img)
            new_tex["source"] = len(self.g["images"]) - 1
            if "sampler" in old:
                self.g["samplers"].append(
                    copy.deepcopy(src["samplers"][old["sampler"]]))
                new_tex["sampler"] = len(self.g["samplers"]) - 1
            self.g["textures"].append(new_tex)
            tex["index"] = len(self.g["textures"]) - 1

        # Hanya slot tekstur glTF yang dikenal, hindari salah remap.
        pbr = mat.get("pbrMetallicRoughness", {})
        for slot in ("baseColorTexture", "metallicRoughnessTexture"):
            if slot in pbr:
                remap_texture(pbr[slot])
        for slot in ("normalTexture", "occlusionTexture", "emissiveTexture"):
            if slot in mat:
                remap_texture(mat[slot])
        spec = mat.get("extensions", {}).get("KHR_materials_specular", {})
        for slot in ("specularTexture", "specularColorTexture"):
            if slot in spec:
                remap_texture(spec[slot])
        self.g["materials"].append(mat)
        cache[idx] = len(self.g["materials"]) - 1
        return cache[idx]

    def copy_mesh(self, src, src_bin, idx, mat_cache):
        mesh = copy.deepcopy(src["meshes"][idx])
        for prim in mesh["primitives"]:
            for attr in list(prim.get("attributes", {})):
                prim["attributes"][attr] = self.copy_accessor(
                    src, src_bin, prim["attributes"][attr])
            if "indices" in prim:
                prim["indices"] = self.copy_accessor(
                    src, src_bin, prim["indices"])
            for target in prim.get("targets", []):
                for attr in list(target):
                    target[attr] = self.copy_accessor(
                        src, src_bin, target[attr])
            if "material" in prim:
                prim["material"] = self.copy_material(
                    src, src_bin, prim["material"], mat_cache)
            draco = prim.get("extensions", {}).get(
                "KHR_draco_mesh_compression")
            if draco:
                draco["bufferView"] = self.copy_buffer_view(
                    src, src_bin, draco["bufferView"])
        self.g["meshes"].append(mesh)
        return len(self.g["meshes"]) - 1


def main():
    base, base_bin = read_glb(NAOKI / "naoki_2d_flat.glb")
    meshy, meshy_bin = read_glb(NAOKI / "naoki_meshy.glb")
    showcase, showcase_bin = read_glb(NAOKI / "naoki_showcase.glb")
    ido, ido_bin = read_glb(ROOT / "shared/characters/ido/ido_showcase.glb")

    m = Merger(base, base_bin)
    g = m.g
    scene = g["scenes"][g.get("scene", 0)]

    base_bone = {n.get("name"): i for i, n in enumerate(base["nodes"])}
    base_skin = base["skins"][0]
    base_joint_pos = {base["nodes"][j]["name"]: p
                      for p, j in enumerate(base_skin["joints"])}

    # --- Badan Meshy: mesh + skin baru (joint = node basis, urutan Meshy).
    mat_cache = {}
    body_mesh = m.copy_mesh(meshy, meshy_bin, 0, mat_cache)
    meshy_skin = meshy["skins"][0]
    joint_names = [meshy["nodes"][j]["name"] for j in meshy_skin["joints"]]
    missing = [n for n in joint_names if n not in base_bone]
    if missing:
        sys.exit(f"Tulang Meshy tidak ada di basis: {missing}")
    # IBM basis disusun ulang mengikuti urutan joint Meshy.
    ibm_acc = base["accessors"][base_skin["inverseBindMatrices"]]
    ibm_bv = base["bufferViews"][ibm_acc["bufferView"]]
    ibm_start = ibm_bv.get("byteOffset", 0) + ibm_acc.get("byteOffset", 0)
    ibm = b"".join(
        base_bin[ibm_start + base_joint_pos[n] * 64:
                 ibm_start + (base_joint_pos[n] + 1) * 64]
        for n in joint_names)
    ibm_bv_new = {"buffer": 0, "byteOffset": m.append_bytes(ibm),
                  "byteLength": len(ibm)}
    g["bufferViews"].append(ibm_bv_new)
    g["accessors"].append({
        "bufferView": len(g["bufferViews"]) - 1, "componentType": 5126,
        "count": len(joint_names), "type": "MAT4"})
    g["skins"].append({
        "name": "NaokiMeshySkin",
        "joints": [base_bone[n] for n in joint_names],
        "inverseBindMatrices": len(g["accessors"]) - 1,
        **({"skeleton": base_skin["skeleton"]}
           if "skeleton" in base_skin else {}),
    })
    g["nodes"].append({"name": "NaokiMeshyBody", "mesh": body_mesh,
                       "skin": len(g["skins"]) - 1})
    scene["nodes"].append(len(g["nodes"]) - 1)

    # --- Tangan rig jari dari showcase (mesh donor, diposisikan runtime).
    hand_names = [f"Tangan.{s}" for s in "LR"] + \
        [f"Tangan jari{i}.{s}" for s in "LR" for i in range(4)]
    donor = {n.get("name"): n for n in showcase["nodes"]}
    mat_cache = {}
    for name in hand_names:
        node = donor.get(name)
        if node is None or "mesh" not in node:
            sys.exit(f"Mesh tangan tidak ditemukan: {name}")
        mesh_idx = m.copy_mesh(showcase, showcase_bin, node["mesh"],
                               mat_cache)
        # Nama donor: runtime mencari ^DonorTangan(jari[0-3])?[LR]$
        clean = "Donor" + name.replace(" ", "").replace(".", "")
        g["nodes"].append({"name": clean, "mesh": mesh_idx})
        scene["nodes"].append(len(g["nodes"]) - 1)

    # --- Partner Ido utuh di bawah satu grup.
    node_offset = len(g["nodes"])
    mat_cache = {}
    mesh_map = {}
    for i, node in enumerate(ido["nodes"]):
        new = copy.deepcopy(node)
        if "mesh" in new:
            if new["mesh"] not in mesh_map:
                mesh_map[new["mesh"]] = m.copy_mesh(
                    ido, ido_bin, new["mesh"], mat_cache)
            new["mesh"] = mesh_map[new["mesh"]]
        if "children" in new:
            new["children"] = [c + node_offset for c in new["children"]]
        new.pop("skin", None)
        g["nodes"].append(new)
    for skin in ido.get("skins", []):
        new_skin = {"name": skin.get("name", "IdoSkin"),
                    "joints": [j + node_offset for j in skin["joints"]]}
        if "inverseBindMatrices" in skin:
            new_skin["inverseBindMatrices"] = m.copy_accessor(
                ido, ido_bin, skin["inverseBindMatrices"])
        if "skeleton" in skin:
            new_skin["skeleton"] = skin["skeleton"] + node_offset
        g["skins"].append(new_skin)
    skin_offset = len(g["skins"]) - len(ido.get("skins", []))
    for i, node in enumerate(ido["nodes"]):
        if "skin" in node:
            g["nodes"][node_offset + i]["skin"] = skin_offset + node["skin"]
    ido_roots = ido["scenes"][ido.get("scene", 0)]["nodes"]
    g["nodes"].append({
        "name": "NaokiPartnerIdo",
        "children": [r + node_offset for r in ido_roots]})
    scene["nodes"].append(len(g["nodes"]) - 1)

    # Ekstensi yang dipakai gabungan.
    used = set(g.get("extensionsUsed", []))
    for src in (meshy, showcase, ido):
        used.update(src.get("extensionsUsed", []))
    g["extensionsUsed"] = sorted(used)
    g["buffers"] = [{"byteLength": len(m.bin)}]
    g.setdefault("asset", {})["generator"] = \
        "merge_naoki_final.py (flat+meshy+hands+ido)"

    js = json.dumps(g, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    bin_chunk = bytes(m.bin)
    bin_chunk += b"\x00" * ((4 - len(bin_chunk) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(bin_chunk)
    with open(OUT, "wb") as fh:
        fh.write(struct.pack("<III", 0x46546C67, 2, total))
        fh.write(struct.pack("<II", len(js), 0x4E4F534A))
        fh.write(js)
        fh.write(struct.pack("<II", len(bin_chunk), 0x004E4942))
        fh.write(bin_chunk)
    print(f"{OUT} {total} byte, nodes={len(g['nodes'])} "
          f"meshes={len(g['meshes'])} skins={len(g['skins'])} "
          f"anims={len(g.get('animations', []))}")


if __name__ == "__main__":
    main()
