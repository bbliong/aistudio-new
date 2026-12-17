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


def separate_fingers(points):
    """Deepen the webbing notches so fingers read as separate lobes at
    normal showcase size (the raw scan merges into one mitten lobe).

    Local paw space: x = lateral (thumb at -x, pinky at +x),
    d = wrist->fingertip, z = thickness. Separator lines sit between
    thumb/index, index/middle and middle/pinky. Finger lobes drift a
    little away from the separators, notch valleys pull back along d,
    and the surface pinches in z along each separator so the crease
    shading (markPawCreases) and the 3/4 silhouette both show a groove.
    Topology is unchanged; overall hand shape/size is preserved.
    """
    def smooth(a, b, v):
        u = max(0.0, min(1.0, (v - a) / (b - a)))
        return u * u * (3 - 2 * u)

    separators = [(-0.098, 0.018), (-0.008, 0.024), (0.088, 0.022)]
    # Lateral drift knots: (x, dx); zero at each separator, outward at lobes.
    knots = [(-0.20, -0.012), (-0.15, -0.010), (-0.098, 0.0), (-0.04, -0.009),
             (-0.008, 0.0), (0.04, 0.004), (0.088, 0.0), (0.12, 0.011),
             (0.16, 0.013)]

    def drift(x):
        if x <= knots[0][0]:
            return knots[0][1]
        for (x0, y0), (x1, y1) in zip(knots, knots[1:]):
            if x <= x1:
                t = (x - x0) / (x1 - x0)
                return y0 + t * t * (3 - 2 * t) * (y1 - y0)
        return knots[-1][1]

    out = []
    for x, d, z in points:
        nx = x + drift(x) * smooth(0.10, 0.18, d)
        nd, nz = d, z
        for sep, depth in separators:
            g = math.exp(-((x - sep) / 0.014) ** 2)
            nd -= depth * g * smooth(0.14, 0.205, d)
            nz *= 1 - 0.38 * g * smooth(0.12, 0.18, d)
        out.append([round(nx, 6), round(nd, 6), round(nz, 6)])
    return out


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
        points=separate_fingers(local),
        indices=[i for face in faces for i in face],
        fingerSeparation=1,
    )


if __name__ == "__main__":
    out = Path(__file__).resolve().parents[2]/"shared/characters/halo-paw.json"
    if sys.argv[1] == "--separate-existing":
        # Apply separate_fingers() to the committed halo-paw.json in place
        # (the original Meshy GLB is not in the repo). Idempotent.
        result = json.loads(out.read_text(encoding="utf-8"))
        if result.get("fingerSeparation"):
            print("halo-paw.json already finger-separated, nothing to do")
            sys.exit(0)
        result["points"] = separate_fingers(result["points"])
        result["fingerSeparation"] = 1
    else:
        result = extract(sys.argv[1])
    out.write_text(json.dumps(result,separators=(",",":"))+"\n",encoding="utf-8")
    print(f"wrote {out} ({len(result['points'])} points)")
