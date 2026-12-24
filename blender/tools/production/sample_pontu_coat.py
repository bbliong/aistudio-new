"""Generate Pontu's coat and wrist sample from sealed r003. Run with NumPy from repo root."""
import copy
import hashlib
import json
from pathlib import Path
import struct
import zlib
import numpy as np

src = Path("production/candidates/pontu/r003/pontu_showcase.glb")
raw = src.read_bytes()
assert hashlib.sha256(raw).hexdigest() == "ae9792b9f5a9a1dc099b580c968d0c8db1959d15d3018af6d1d8d929fef6d0b9"
end = 20 + struct.unpack_from("<I", raw, 12)[0]
g = json.loads(raw[20:end])
data = bytearray(raw[end + 8:])
body = next(m for m in g["meshes"] if "Tubuh menyatu" in m["name"])["primitives"][0]
attrs = body["attributes"]


def array(idx):
    a = g["accessors"][idx]
    v = g["bufferViews"][a["bufferView"]]
    return np.frombuffer(
        data,
        {5126: "<f4", 5123: "<u2", 5121: "u1", 5125: "<u4"}[a["componentType"]],
        count=a["count"] * dict(VEC3=3, VEC4=4, SCALAR=1)[a["type"]],
        offset=v["byteOffset"] + a.get("byteOffset", 0),
    ).reshape(a["count"], -1)


def read_sparse_vec3(accessor):
    sp = accessor["sparse"]

    def sparse_part(part, dtype, width):
        item = sp[part]
        offset = g["bufferViews"][item["bufferView"]]["byteOffset"] + item.get("byteOffset", 0)
        return np.frombuffer(data, dtype, sp["count"] * width, offset)

    ix = sparse_part("indices", {5121: "u1", 5123: "<u2", 5125: "<u4"}[sp["indices"]["componentType"]], 1)
    vals = sparse_part("values", "<f4", 3).reshape(-1, 3)
    return ix, vals


def ramp(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


names = [g["nodes"][j]["name"] for j in g["skins"][0]["joints"]]
xyz = array(attrs["POSITION"])
weights = array(attrs["WEIGHTS_0"])
bones = array(attrs["JOINTS_0"])

# Weld UV duplicates for topological normal/weight filtering.
_, ids = np.unique(xyz, axis=0, return_inverse=True)
ids = ids.ravel()
n_unique = int(ids.max()) + 1
tri_raw = array(body["indices"]).ravel().reshape(-1, 3)
tri = ids[tri_raw]
e_src, e_dst = np.vstack((tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]])).T
e_src, e_dst = np.r_[e_src, e_dst], np.r_[e_dst, e_src]
degree = np.maximum(1, np.bincount(e_dst, minlength=n_unique))

# Unique rest positions (float64 for accurate cross products).
pos_u = np.zeros((n_unique, 3), dtype=np.float64)
pos_u[ids] = xyz


def compute_welded_normals(vertices_u):
    fn = np.cross(
        vertices_u[tri[:, 1]] - vertices_u[tri[:, 0]],
        vertices_u[tri[:, 2]] - vertices_u[tri[:, 0]],
    )
    n_u = np.zeros((n_unique, 3), dtype=np.float64)
    np.add.at(n_u, tri[:, 0], fn)
    np.add.at(n_u, tri[:, 1], fn)
    np.add.at(n_u, tri[:, 2], fn)
    lens = np.maximum(1e-12, np.linalg.norm(n_u, axis=1, keepdims=True))
    return n_u / lens


def soften_u(values_u, steps, alpha=0.50):
    out = values_u.copy()
    for _ in range(steps):
        avg = np.zeros_like(out)
        if out.ndim == 1:
            avg = np.bincount(e_dst, weights=out[e_src], minlength=n_unique) / degree
        else:
            for c in range(out.shape[1]):
                avg[:, c] = np.bincount(e_dst, weights=out[e_src, c], minlength=n_unique) / degree
        out += alpha * (avg - out)
    return out


def soften(values, steps, alpha=0.52):
    counts = np.maximum(1, np.bincount(ids, minlength=n_unique))
    out = np.bincount(ids, weights=values, minlength=n_unique) / counts
    out = soften_u(out, steps, alpha=alpha)
    return out[ids]


# 1) Fix corrupted/flipped base normals across the entire welded mesh.
#    Sealed r003 had ~2,609 vertices with inverted normals (dot < 0 vs true outward
#    geometry) across the palm underside (Y 0.53-0.70), elbow, and armpit (Y 0.90-1.38).
#    Replacing them with area-weighted welded outward normals fixes every jagged
#    bright patch without altering geometry or legs.
geo_n_u = compute_welded_normals(pos_u)
arm = np.array([n.startswith(("UpperArm.", "Forearm.", "Hand.")) for n in names])
finger = np.array([n.startswith("Finger") for n in names])
arm_w = (weights * arm[bones]).sum(1)
finger_w = (weights * finger[bones]).sum(1)
y = xyz[:, 1]
ax = np.abs(xyz[:, 0])

# Broad gentle normal-smoothing mask covering shoulder/armpit, upper arm, elbow,
# forearm, wrist, and palm — keeps fingers sharp and legs completely untouched.
arm_region_nrm = (
    ramp((y - 0.50) / 0.08)
    * ramp((1.48 - y) / 0.14)
    * ramp((np.maximum(arm_w, (ax - 0.30) / 0.18 * (y > 0.90) * (y < 1.42)) - 0.08) / 0.45)
    * (1.0 - 0.72 * ramp((finger_w - 0.25) / 0.55))
)
# Stronger smoothing right on the elbow, wrist, and armpit crease where L/R bends peak.
smooth_heavy_u = compute_welded_normals(pos_u)
smooth_heavy_u = soften_u(smooth_heavy_u, 20, alpha=0.46)
smooth_heavy_u /= np.maximum(1e-12, np.linalg.norm(smooth_heavy_u, axis=1, keepdims=True))

# Extra smoothing strictly on the armpit/shoulder fold (keeps chest & head seam clean).
axilla_w = (
    ramp((y - 0.98) / 0.10)
    * ramp((1.42 - y) / 0.12)
    * ramp((ax - 0.28) / 0.10)
    * ramp((0.52 - ax) / 0.12)
)
smooth_axilla_u = soften_u(smooth_heavy_u, 24, alpha=0.46)
smooth_axilla_u /= np.maximum(1e-12, np.linalg.norm(smooth_axilla_u, axis=1, keepdims=True))

# Blend on per-vertex basis, always keeping normals safely outward-facing (dot >= 0.35).
blended = geo_n_u[ids] * (1.0 - arm_region_nrm[:, None]) + smooth_heavy_u[ids] * arm_region_nrm[:, None]
blended = blended * (1.0 - axilla_w[:, None]) + smooth_axilla_u[ids] * axilla_w[:, None]
blended /= np.maximum(1e-12, np.linalg.norm(blended, axis=1, keepdims=True))

# Safety clamp: never allow smoothed normal to flip opposite true geometric outward normal.
dots = (blended * geo_n_u[ids]).sum(axis=1, keepdims=True)
need_clamp = (dots < 0.35).ravel()
if need_clamp.any():
    blended[need_clamp] = 0.55 * geo_n_u[ids[need_clamp]] + 0.45 * blended[need_clamp]
    blended[need_clamp] /= np.maximum(1e-12, np.linalg.norm(blended[need_clamp], axis=1, keepdims=True))

normal = array(attrs["NORMAL"])
normal[:] = blended.astype(np.float32)

# 2) Neutralize stale/inverted morph NORMAL deltas on the arm/wrist/palm/armpit region.
#    Keeping them zeroed inside the arm mask prevents Kepal/Tunjuk/Genggam/SpriteAxilla
#    from injecting corrupted normal spikes when fists curl or elbows bend.
morph_nrm_zero_mask = np.clip(np.maximum(arm_region_nrm, axilla_w), 0.0, 1.0)
# Extend all the way onto wrist/palm/fingers for any morph whose normals were baked against
# the old inverted base normals so curled fists shade strictly from their real geometry.
hand_arm_mask = np.clip(
    ramp((y - 0.50) / 0.04) * ramp((1.48 - y) / 0.10) * ramp(((arm_w + finger_w) - 0.05) / 0.25),
    0.0,
    1.0,
)
morph_kill = np.maximum(morph_nrm_zero_mask, hand_arm_mask)

for ref in {m["NORMAL"] for m in body["targets"] if "NORMAL" in m}:
    a = g["accessors"][ref]
    if "sparse" in a:
        ix, vals = read_sparse_vec3(a)
        vals[:] *= (1.0 - morph_kill[ix, None]).astype(np.float32)
    else:
        arr_n = array(ref)
        arr_n[:] *= (1.0 - morph_kill[:, None]).astype(np.float32)

# 3) Gradual transition from forearm to wrist during pronation (keeps fingers & legs untouched).
weight_mask = (
    ramp((y - 0.69) / 0.10)
    * ramp((1.39 - y) / 0.16)
    * ramp((arm_w - 0.25) / 0.60)
    * (1.0 - ramp((finger_w - 0.05) / 0.25))
)
active = weight_mask > 0
w = np.zeros((len(ids), len(names)), dtype=np.float32)
np.add.at(w, (np.arange(len(ids))[:, None], bones), weights)
for j in np.flatnonzero(arm):
    w[:, j] += weight_mask * (soften(w[:, j], 22) - w[:, j])
top = np.argsort(-w[active])[:, :4]
blend = np.take_along_axis(w[active], top, axis=1)
bones[active] = top
weights[active] = blend / np.maximum(1e-12, blend.sum(1, keepdims=True))

data = bytearray(data)


def append(blob, **options):
    data.extend(bytes(-len(data) % 4))
    g["bufferViews"].append(dict(buffer=0, byteOffset=len(data), byteLength=len(blob), **options))
    data.extend(blob)
    return len(g["bufferViews"]) - 1


def chunk(tag, blob):
    return struct.pack(">I", len(blob)) + tag + blob + struct.pack(">I", zlib.crc32(tag + blob))


# Continuous rest-space palette coordinates (preserves approved dark right leg & white paws exactly).
pos = g["accessors"][attrs["POSITION"]]
view = g["bufferViews"][pos["bufferView"]]
uv = bytearray()
for i in range(pos["count"]):
    x, y_val, _z = struct.unpack_from("<fff", data, view["byteOffset"] + i * 12)
    uv.extend(struct.pack("<ff", 0.5 + x / 1.6, y_val / 1.6))
attrs["TEXCOORD_0"] = len(g["accessors"])
g["accessors"].append(
    dict(bufferView=append(uv, target=34962), componentType=5126, count=pos["count"], type="VEC2")
)

size = 512
rows = bytearray()
for j_row in range(size):
    rows.append(0)
    for i_col in range(size):
        x, y_val = ((i_col + 0.5) / size - 0.5) * 1.6, (j_row + 0.5) / size * 1.6
        sock = x < 0 and 0.205 < y_val < 0.49 + 0.048 * (1 - ((x + 0.228) / 0.205) ** 2)
        rows.extend((84, 75, 79) if sock else (255, 246, 239))
png = (
    b"\x89PNG\r\n\x1a\n"
    + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    + chunk(b"IDAT", zlib.compress(rows))
    + chunk(b"IEND", b"")
)
tex = len(g["textures"])
g["textures"].append(dict(source=len(g["images"]), sampler=0))
g["images"].append(dict(bufferView=append(png), mimeType="image/png"))
mat = copy.deepcopy(g["materials"][body["material"]])
mat["doubleSided"] = False
mat["name"] = "Pontu - ivory and charcoal"
mat["pbrMetallicRoughness"]["baseColorTexture"] = mat["emissiveTexture"] = {"index": tex}
body["material"] = len(g["materials"])
g["materials"].append(mat)
g["buffers"][0]["byteLength"] = len(data)
data.extend(bytes(-len(data) % 4))
doc = json.dumps(g, separators=(",", ":")).encode()
doc += b" " * (-len(doc) % 4)
result = (
    struct.pack("<4sIII4s", b"glTF", 2, 28 + len(doc) + len(data), len(doc), b"JSON")
    + doc
    + struct.pack("<I4s", len(data), b"BIN\0")
    + data
)
out = Path("production/reviews/pontu/r003/coat/pontu.glb")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_bytes(result)
sha = hashlib.sha256(result).hexdigest()
out.with_suffix(".json").write_text(json.dumps(dict(glb=out.as_posix(), sha256=sha)))
print("WROTE", out, "bytes=", len(result), "sha256=", sha)
