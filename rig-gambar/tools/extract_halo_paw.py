"""Extract only the open paw of Meshy a5fe6ce7, in Halo left-hand coordinates.

Run with Python 3 and the original GLB path. Indices 0..31 are supplied by
the host wrist, ordered from the back of the wrist towards the outer edge.
"""
import json
import math
import struct
import sys
from collections import Counter
from pathlib import Path


def extract(path):
    data = Path(path).read_bytes()
    end = 20 + struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:end])
    node = next(n for n in doc["nodes"] if "mesh" in n)
    mesh = doc["meshes"][node["mesh"]]["primitives"][0]

    def read(index, fmt):
        acc = doc["accessors"][index]
        assert acc["componentType"] == 5123
        view = doc["bufferViews"][acc["bufferView"]]
        start = end + 8 + view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        stride = view.get("byteStride", struct.calcsize(fmt))
        return [struct.unpack_from(fmt, data, start + stride*i) for i in range(acc["count"])]

    verts = [tuple(a*s+t for a,s,t in zip(v,node["scale"],node["translation"]))
             for v in read(mesh["attributes"]["POSITION"], "<3H")]
    indices = [v for v, in read(mesh["indices"], "<H")]
    # Cut the exposed wrist, welding the scan's numerous texture seams.
    cut = .56
    ids, points, faces = {}, [], []

    def index(v):
        key = tuple(round(x, 7) for x in v)
        if key not in ids:
            ids[key] = len(points) + 32
            points.append(key)
        return ids[key]

    for tri in zip(*[iter(indices)]*3):
        polygon = []
        for k, i in enumerate(tri):
            a, b = verts[tri[k-1]], verts[i]
            if (a[0] > cut) != (b[0] > cut):
                t = (cut-a[0]) / (b[0]-a[0])
                polygon.append(index([x+t*(y-x) for x,y in zip(a,b)]))
            if b[0] > cut:
                polygon.append(index(b))
        for i in range(2,len(polygon)):
            faces.append((polygon[0],polygon[i-1],polygon[i]))

    def boundary():
        edges = Counter(tuple(sorted((f[i-1],f[i]))) for f in faces for i in range(3))
        assert max(edges.values()) == 2
        return {e for e,n in edges.items() if n==1}

    # Rotate the extended paw downward, orient thumb inward (-lx), flatten palm protrusion for 2D NPR,
    # and expand width smoothly for clean Bluey/Popo cartoon finger silhouettes.
    local = []
    for x, y, z in points:
        d = x - cut
        f = min(1.0, d / 0.12)
        sx = 1.15 + 0.25 * f
        sz = 1.12 - 0.32 * f
        lx = -sx * (y + 0.044 - 0.043 * f)
        lz = sz * (z - 0.132 - 0.061 * f)
        local.append((lx, d * (1.0 + 0.04 * f), lz))

    # Flip triangle winding because negating lx mirrors 1 axis
    faces = [(a, c, b) for (a, b, c) in faces]

    def angle(i):
        x, _, z = local[i - 32]
        return math.atan2(x, -z) % math.tau

    rim = sorted({i for e in boundary() for i in e}, key=angle)
    rim_set = set(rim)

    # Taubin smoothing (shrink-free) on interior scan vertices to eliminate concave palm ripples
    nbrs = [set() for _ in range(len(local))]
    for f0, f1, f2 in faces:
        for u, v in ((f0, f1), (f1, f2), (f2, f0)):
            if u >= 32 and v >= 32:
                nbrs[u - 32].add(v - 32)
                nbrs[v - 32].add(u - 32)

    def smooth_pass(pts, lam):
        nxt = list(pts)
        for idx, p in enumerate(pts):
            if (idx + 32) in rim_set or not nbrs[idx]:
                continue
            ns = nbrs[idx]
            inv = 1.0 / len(ns)
            avg = [sum(pts[j][c] for j in ns) * inv for c in range(3)]
            nxt[idx] = tuple(p[c] + lam * (avg[c] - p[c]) for c in range(3))
        return nxt

    for _ in range(3):
        local = smooth_pass(local, 0.42)
        local = smooth_pass(local, -0.39)

    # Stitch two rings with different vertex counts, without a second cap.
    i = j = 0
    while i < 32 or j < len(rim):
        a, b = i % 32, rim[j % len(rim)]
        if j == len(rim) or (
            i < 32
            and math.tau * (i + 1) / 32
            <= angle(rim[(j + 1) % len(rim)]) + math.tau * ((j + 1) // len(rim))
        ):
            faces.append((a, (i + 1) % 32, b))
            i += 1
        else:
            faces.append((a, rim[(j + 1) % len(rim)], b))
            j += 1
    assert boundary() == {tuple(sorted((k, (k + 1) % 32))) for k in range(32)}
    return dict(
        points=[[round(v, 6) for v in p] for p in local],
        indices=[i for face in faces for i in face],
    )


if __name__ == "__main__":
    result = extract(sys.argv[1])
    out = Path(__file__).resolve().parents[2]/"shared/characters/halo-paw.json"
    out.write_text(json.dumps(result,separators=(",",":"))+"\n",encoding="utf-8")
