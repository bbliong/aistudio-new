"""Small GLB adapter for the project's float animation tracks and unlit skins."""

import json
from pathlib import Path
import struct

import numpy as np

SHARED = Path(__file__).resolve().parents[3] / "shared"
NAOKI = SHARED / "characters/naoki"
UNIT = 1 / 400


class Source:
    def __init__(self, path):
        raw = path.read_bytes()
        end = 20 + struct.unpack_from("<I", raw, 12)[0]
        self.doc = json.loads(raw[20:end])
        self.data = raw[end + 8 :]

    def read(self, index):
        a = self.doc["accessors"][index]
        v = self.doc["bufferViews"][a["bufferView"]]
        assert a["componentType"] == 5126 and "byteStride" not in v
        width = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}[a["type"]]
        offset = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(self.data, "<f", a["count"] * width, offset).reshape(-1, width)


class Asset:
    def __init__(self, rest):
        # Keep the production human hierarchy, including Neck and the IK controls.
        src = Source(NAOKI / "naoki_2d.glb").doc
        nodes = src["nodes"]
        ids = src["skins"][0]["joints"]
        self.names = [nodes[i]["name"] for i in ids]
        self.rest = rest
        self.parents = {}
        self.bin = bytearray()
        self.doc = dict(
            asset=dict(version="2.0", generator="Puppet Studio Naoki"),
            nodes=[],
            meshes=[],
            materials=[],
            accessors=[],
            bufferViews=[],
            extensionsUsed=["KHR_materials_unlit"],
            animations=[],
            scenes=[dict(nodes=[0])],
            scene=0,
        )
        inv = []
        for i in ids:
            name = nodes[i]["name"]
            obj = dict(name=name)
            if "children" in nodes[i]:
                obj["children"] = [ids.index(c) for c in nodes[i]["children"]]
                for c in nodes[i]["children"]:
                    self.parents[nodes[c]["name"]] = name
            self.doc["nodes"].append(obj)
            pos = np.array(rest[name]) * UNIT
            parent = rest[self.parents.get(name, "Root")]
            obj["translation"] = (pos - np.array(parent) * UNIT).tolist()
            mat = np.eye(4)
            mat[3, :3] = -pos
            inv.append(mat.flatten())
        self.doc["skins"] = [
            dict(joints=list(range(len(ids))), skeleton=0, inverseBindMatrices=self.access(inv, "MAT4"))
        ]

    def access(self, values, kind, integer=False, target=None):
        data = np.asarray(values, dtype="<u2" if integer else "<f4")
        assert np.isfinite(data).all()
        views = self.doc["bufferViews"]
        views.append(dict(buffer=0, byteOffset=len(self.bin), byteLength=data.nbytes))
        if target is not None:
            views[-1]["target"] = target
        self.bin.extend(data.tobytes())
        self.bin.extend(bytes(-len(self.bin) % 4))
        a = dict(
            bufferView=len(views) - 1, count=len(data), type=kind, componentType=5123 if integer else 5126
        )
        if kind in ("VEC3", "SCALAR"):
            a.update(min=data.min(axis=0).reshape(-1).tolist(), max=data.max(axis=0).reshape(-1).tolist())
        self.doc["accessors"].append(a)
        return len(self.doc["accessors"]) - 1

    def mesh(self, name, color, binding, points, faces, shapes=None):
        xyz = np.array(points) * UNIT
        joints, weights = [], []
        for p in points:
            v = binding(p) if callable(binding) else {binding: 1}
            joints.append(([self.names.index(k) if w else 0 for k, w in v.items()] + [0] * 4)[:4])
            weights.append((list(v.values()) + [0] * 4)[:4])

        # glTF ARRAY_BUFFER and ELEMENT_ARRAY_BUFFER usages apply to geometry only.
        def attribute(values, kind, integer=False):
            return self.access(values, kind, integer, target=34962)

        attrs = dict(
            POSITION=attribute(xyz, "VEC3"),
            JOINTS_0=attribute(joints, "VEC4", True),
            WEIGHTS_0=attribute(weights, "VEC4"),
        )
        mats = self.doc["materials"]
        if not any(m["name"] == color for m in mats):
            rgb = [(n / 255) ** 2.2 for n in bytes.fromhex(color)]
            mats.append(
                dict(
                    name=color,
                    doubleSided=True,
                    extensions={"KHR_materials_unlit": {}},
                    pbrMetallicRoughness=dict(baseColorFactor=rgb + [1], metallicFactor=0),
                )
            )
        prim = dict(
            attributes=attrs,
            indices=self.access(np.ravel(faces), "SCALAR", True, target=34963),
            material=next(i for i, m in enumerate(mats) if m["name"] == color),
        )
        mesh = dict(name=name, primitives=[prim])
        if shapes:
            mesh["extras"] = dict(targetNames=list(shapes))
            prim["targets"] = [
                dict(POSITION=attribute(np.array(ps) * UNIT - xyz, "VEC3")) for ps in shapes.values()
            ]
        self.doc["scenes"][0]["nodes"].append(len(self.doc["nodes"]))
        self.doc["nodes"].append(dict(name=name, mesh=len(self.doc["meshes"]), skin=0))
        self.doc["meshes"].append(mesh)

    def write(self):
        self.doc["buffers"] = [dict(byteLength=len(self.bin))]
        raw = json.dumps(self.doc, separators=(",", ":"), allow_nan=False).encode()
        raw += b" " * (-len(raw) % 4)
        header = struct.pack("<4sIII4s", b"glTF", 2, 28 + len(raw) + len(self.bin), len(raw), b"JSON")
        (NAOKI / "naoki_showcase.glb").write_bytes(
            header + raw + struct.pack("<I4s", len(self.bin), b"BIN\0") + self.bin
        )
