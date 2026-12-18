"""Fit the supplied Brown Calico remesh to Ido's showcase bind pose.

Run with Python 3, numpy and Pillow. The optional argument is the original ido.glb.
"""
import hashlib
import io
import json
from pathlib import Path
import struct
import sys

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
IDO = ROOT / "shared/characters/ido"
SOURCE = "0793d28b2566e320cb7908a0453ec0e9bafb8379aa934905e8178f304bfd6175"


def unpack(raw):
    size = struct.unpack_from("<I", raw, 12)[0]
    return json.loads(raw[20:20+size]), bytearray(raw[28+size:])


def shell(raw):
    # This export uses interleaved quantized positions and split UV seams.
    if hashlib.sha256(raw).hexdigest() != SOURCE:
        raise ValueError("Expected the original Brown Calico ido.glb")
    doc, data = unpack(raw)
    pos, idx = (doc["bufferViews"][i] for i in (3, 7))
    xyz = np.ndarray((6842, 3), "<u2", data, pos["byteOffset"], (8, 2))
    vertices, remap = np.unique(xyz, axis=0, return_inverse=True)
    points = vertices * doc["nodes"][0]["scale"] + doc["nodes"][0]["translation"]
    faces = remap.ravel()[np.frombuffer(data, "<u2", 30000, idx["byteOffset"])].reshape(-1, 3)
    # Cut above the fused feet and tail root. Keep the connected head/body.
    faces = faces[points[faces, 1].min(1) > -.635]
    keep = np.zeros(len(points), bool)
    keep[points[:, 1].argmax()] = True
    while True:
        hit = keep[faces]
        if np.all(hit.min(1) == hit.max(1)):
            break
        keep[faces[hit.any(1)]] = True
    points = points[keep]
    faces = keep.cumsum()[faces[hit.all(1)]] - 1
    edges = {(a, b) for f in faces for a, b in zip(f, f[[1, 2, 0]])}
    rim = [(b, a, len(points)) for a, b in sorted(edges) if (b, a) not in edges]
    assert max(points[a, 1] for a, _, _ in rim) < -.45
    # Round off the cut and relax remesh noise, especially along the old paws.
    points[[a for a, _, _ in rim], 1] = -.63
    src, dst = np.array(sorted(edges)).T
    count = np.bincount(src)[:, None]
    for _ in range(4):
        sums = np.zeros_like(points)
        np.add.at(sums, src, points[dst])
        points += .45 * (sums/count - points)
    points = np.vstack([points, [-.07, -.76, .06]])
    return points, np.vstack([faces, rim])


def fit(points):
    x, y, z = points.T
    # Center the slightly turned scan, tuck the fused forepaws inside the
    # torso, and flatten the baked eyes under the animated face layers.
    x = x + .066 - .07 * (z - .06)
    z = z - .065 + .07 * x
    height = np.interp(y, [-.76, -.62, -.32, .05, .32, .5, .71, .95],
                       [.54, .66, 1.03, 1.6, 1.98, 2.22, 2.65, 2.99])
    radius = np.interp(y, [-.76, -.62, -.4, -.12, .1, .4, .65], [.1,.36,.44,.41,.41,.43,.46])
    tuck = np.maximum(1, np.hypot(x, z*1.14) / radius)
    x = x / tuck * np.interp(y, [-.6, -.2, .15, .52, .95], [1.23,1.18,1.45,1.68,1.6])
    z = z / tuck * np.interp(y, [-.5,.05,.32,.56,.95], [1.25,1.38,1.64,1.46,1.3])
    return np.column_stack([x, height, z])


def skin(points, names):
    # Linear blends across the spine, with a rigid face and mobile ear tips.
    x, h, _ = points.T
    joints = np.zeros((len(h), 4), dtype=np.uint16)
    weight = np.zeros_like(joints, dtype=float)
    for i, name in enumerate(["Hips", "Spine", "Chest", "Head"]):
        joints[:, i] = names.index(name)
        weight[:, i] = np.interp(h, [.74, 1.04, 1.36, 1.83], np.eye(4)[i])
    for sign, side in [(1, "L"), (-1, "R")]:
        ear = (h > 2.53) & (sign*x > .105)
        joints[ear, :3] = [names.index(n) for n in ("Head", "Ear."+side, "EarTip."+side)]
        weight[ear] = np.array([np.interp(h[ear], [2.53,2.73,2.97], row)
                                for row in np.eye(3,4).T]).T
    return joints, weight


def coat():
    # Front projection, matching the canonical Body palette.
    y, x = np.mgrid[3.1:.4:1024j, -.85:.85:640j]
    pixels = np.full((*x.shape, 3), [52,46,48], dtype=np.uint8)

    def spot(cx, cy, w, h, color, tilt=0):
        dx, dy = x-cx, y-cy
        pixels[((dx+tilt*dy)/w)**2 + ((dy-tilt*dx)/h)**2 < 1+tilt**2] = color

    orange = [225,146,69]
    spot(.41,2.28,.27,.39,orange,.27)
    spot(0,1.91,.31,.176,[94,69,57])
    for cx, cy in [(-.50,2.04),(-.38,1.27),(.44,.83)]:
        for a, b in [(-.06,.015),(.01,0),(.075,-.025)]:
            spot(cx+a,cy+b,.10,.038,orange,.66)
    for side in [-1,1]:
        pixels[(y>2.66) & (y<2.91) & (abs(x*side-.404-.17*(y-2.62)) < (2.91-y)*.39)] = [218,146,134]
    out = io.BytesIO()
    Image.fromarray(pixels).save(out, "PNG")
    return out.getvalue()


def build(source):
    points, faces = shell(source)
    points = fit(points)
    doc, data = unpack((IDO/"ido_showcase.glb").read_bytes())
    nodes = doc["nodes"]
    names = [nodes[i]["name"] for i in doc["skins"][0]["joints"]]
    joints, weights = skin(points, names)

    def view(blob):
        doc["bufferViews"].append(dict(buffer=0, byteOffset=len(data), byteLength=len(blob)))
        data.extend(blob)
        data.extend(bytes(-len(data)%4))
        return len(doc["bufferViews"])-1

    def accessor(array, integer=False):
        array = array.astype("<u2" if integer else "<f4")
        kind = "SCALAR" if array.ndim == 1 else "VEC"+str(array.shape[1])
        entry = dict(bufferView=view(array.tobytes()), componentType=5123 if integer else 5126,
                     count=len(array), type=kind)
        if kind == "VEC3":
            entry.update(min=array.min(0).tolist(), max=array.max(0).tolist())
        doc["accessors"].append(entry)
        return len(doc["accessors"])-1

    doc["images"].append(dict(bufferView=view(coat()), mimeType="image/png"))
    doc["textures"].append(dict(source=len(doc["images"])-1))
    doc["materials"].append(dict(name="Ido Calico", doubleSided=True,
        pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(doc["textures"])-1), metallicFactor=0)))
    x, h, z = points.T
    uv = np.column_stack([(x+.85)/1.7, (3.1-h)/2.7])
    # Split UVs at the back, so triangles never interpolate across the face.
    back = z[faces].mean(1) < -.035
    duplicate, indices = np.unique(faces[back], return_inverse=True)
    faces[back] = len(points) + indices.reshape(-1, 3)
    points = np.vstack([points, points[duplicate]])
    joints = np.vstack([joints, joints[duplicate]])
    weights = np.vstack([weights, weights[duplicate]])
    uv = np.vstack([uv, np.tile([.02, .98], (len(duplicate), 1))])
    attrs = dict(POSITION=accessor(points), TEXCOORD_0=accessor(uv),
                 JOINTS_0=accessor(joints, True), WEIGHTS_0=accessor(weights))
    by_name = {n["name"]: n for n in nodes}
    # The scan has a shallower forehead than the spherical Halo head.
    for node in nodes:
        if node["name"].startswith(("SM_Mata.", "Lash ")):
            node["translation"][2] -= .024
    mesh = doc["meshes"][by_name["SM_Torso"]["mesh"]]
    mesh.update(name="Ido Calico", extras=dict(sourceSha256=SOURCE),
                primitives=[dict(attributes=attrs, indices=accessor(faces.ravel(), True),
                                 material=len(doc["materials"])-1)])
    for node in nodes:
        if node["name"] in ("SM_Kepala", "SM_Telinga.L", "SM_Telinga.R"):
            del node["mesh"]
            node.pop("skin", None)
    doc["buffers"][0]["byteLength"] = len(data)
    meta = json.dumps(doc, separators=(",", ":")).encode()
    meta += b" " * (-len(meta)%4)
    return (struct.pack("<4sIII4s", b"glTF", 2, 28+len(meta)+len(data), len(meta), b"JSON")
            + meta + struct.pack("<I4s", len(data), b"BIN\0") + data)


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/".agent-handoff/incoming-ido/ido.glb"
    (IDO/"ido_puppet_showcase.glb").write_bytes(build(path.read_bytes()))
