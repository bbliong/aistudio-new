"""Slim and smooth Popo's upper arm (elbow to shoulder) for r014.

Run from repo root on r013/Popo.blend:
  blender -b production/candidates/popo/r013/Popo.blend --disable-autoexec -P blender/tools/production/slim_popo_upperarms.py

Design goals (matching figur-karakter-v2.glb):
- Keep elbow-to-wrist, palm, fingers, and all 4 paw morphs 100% untouched.
- Replace the bulky/muscular upper-arm profile (r012/r013 deltoid/bicep bulge)
  with a slim, uniform, round plushie-cartoon tube centered on the UpperArm bone.
- Eliminate the +6.1 cm trapezius hump and 19 cm SpriteAxilla bulge so arms stay
  slim and cute across neutral, mid-raise, T-pose, acting, Gangnam, and Buka poses.
"""
from pathlib import Path
import json
import shutil
import struct
import bpy
import numpy as np
from mathutils import Quaternion, Vector
from mathutils.kdtree import KDTree


base = Path("production/candidates/popo/r013").resolve()
assert Path(bpy.data.filepath).resolve() == base / "Popo.blend", f"Expected {base / 'Popo.blend'}, got {bpy.data.filepath}"
out = base.parent / "r014"
out.mkdir(exist_ok=True)

rig = bpy.data.objects["ARM_Popo"]
body = bpy.data.objects["SM_Tubuh menyatu"]
mesh = body.data
keys = mesh.shape_keys.key_blocks

V0 = np.array([v.co[:] for v in mesh.vertices], dtype=np.float64)
edges = np.array([e.vertices[:] for e in mesh.edges], dtype=np.int64)
ea, eb = edges.ravel(), edges[:, ::-1].ravel()
degree = np.maximum(1, np.bincount(eb, minlength=len(V0)))[:, None]

vg_names = [g.name for g in body.vertex_groups]
weights = np.zeros((len(V0), len(vg_names)), dtype=np.float64)
for vert in mesh.vertices:
    for g in vert.groups:
        weights[vert.index, g.group] = g.weight

def w_prefix(prefixes):
    idx = [i for i, n in enumerate(vg_names) if n.startswith(prefixes)]
    return weights[:, idx].sum(axis=1) if idx else np.zeros(len(V0))

w_arm = w_prefix(("UpperArm", "Forearm", "Hand", "Finger"))
w_ua = w_prefix(("UpperArm",))
w_fa = w_prefix(("Forearm",))
w_distal = w_prefix(("Hand", "Finger"))
w_shoulder = w_prefix(("Shoulder",))


def ramp(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def relax(pos, region, steps, lam=0.46):
    pos = pos.copy()
    r = region[:, None]
    for _ in range(steps):
        avg = np.zeros_like(pos)
        for k in range(3):
            avg[:, k] = np.bincount(eb, weights=pos[ea, k], minlength=len(pos))
        pos += lam * r * (avg / degree - pos)
    return pos


def sample():
    bpy.context.view_layer.update()
    ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return np.array([v.co[:] for v in ev.data.vertices], dtype=np.float64)


def shift_key(key, change):
    buf = np.empty(V0.size, np.float32)
    key.data.foreach_get("co", buf)
    key.data.foreach_set("co", (buf + change.ravel()).astype(np.float32))


def set_key(key, coords):
    key.data.foreach_set("co", coords.astype(np.float32).ravel())


def get_key(key):
    buf = np.empty(V0.size, np.float32)
    key.data.foreach_get("co", buf)
    return buf.reshape(-1, 3).astype(np.float64)


# ---------------------------------------------------------------------------
# 0. Clean stray UpperArm weight bleed off the lower ribcage & neck/trapezius!
# ---------------------------------------------------------------------------
# Diagnosis showed:
# - 68 lower-ribcage vertices (z < 1.15, |x| < 0.51) had up to 0.64 UpperArm weight
#   -> yanked the ribcage sideways into a hanging muscular lat/tricep wing when raising arms!
# - 186 neck/collarbone vertices (z > 1.55, |x| < 0.49) had up to 0.40 UpperArm weight
#   -> pulled the trapezius up into a bodybuilder shoulder slope!
x0, y0, z0 = V0.T
sign_x = np.where(x0 >= 0.0, 1.0, -1.0)
ax0 = np.abs(x0)

idx_chest = body.vertex_groups["Chest"].index
idx_spine = body.vertex_groups["Spine"].index
idx_hips = body.vertex_groups["Hips"].index
w_torso = weights[:, idx_chest] + weights[:, idx_spine] + weights[:, idx_hips]

for sign, side in zip([1, -1], "LR"):
    idx_ua = body.vertex_groups["UpperArm." + side].index
    idx_sh = body.vertex_groups["Shoulder." + side].index
    side_m = (sign * x0 > 0.0)

    # A) Strip UpperArm bleed from ribcage/waist below armpit (z < 1.27, |x| < 0.525, torso-owned)
    rib_bleed = (
        side_m
        & (w_torso > 0.18)
        & (z0 < 1.29)
        & (ax0 < 0.535)
    )
    rib_kill = ramp((1.29 - z0) / 0.10) * ramp((0.535 - ax0) / 0.075) * ramp((w_torso - 0.15) / 0.25)

    # B) Strip UpperArm bleed from neck/collarbone above shoulder (z > 1.51, |x| < 0.49)
    neck_kill = ramp((z0 - 1.51) / 0.08) * ramp((0.495 - ax0) / 0.08) * ramp((w_torso + weights[:, idx_sh] - 0.20) / 0.25)

    kill = np.where(side_m, np.maximum(rib_kill, neck_kill), 0.0)
    removed = weights[:, idx_ua] * kill
    weights[:, idx_ua] -= removed
    # Redistribute removed UpperArm weight proportionally to Chest/Spine/Hips (fallback Chest)
    torso_sum = weights[:, idx_chest] + weights[:, idx_spine] + weights[:, idx_hips]
    has_t = torso_sum > 1e-6
    for t_idx in (idx_chest, idx_spine, idx_hips):
        frac = np.where(has_t, weights[:, t_idx] / np.maximum(torso_sum, 1e-6), 1.0 if t_idx == idx_chest else 0.0)
        weights[:, t_idx] += removed * frac

    # C) Gently smooth weights right across the shoulder socket seam (z in [1.26, 1.54], |x| in [0.40, 0.57])
    seam_w = (
        np.where(side_m, 1.0, 0.0)
        * ramp((ax0 - 0.39) / 0.06) * ramp((0.58 - ax0) / 0.06)
        * ramp((z0 - 1.24) / 0.06) * ramp((1.56 - z0) / 0.06)
    )
    for g_idx in (idx_chest, idx_spine, idx_sh, idx_ua):
        col = weights[:, g_idx].copy()
        for _ in range(8):
            avg = np.bincount(eb, weights=col[ea], minlength=len(col)) / degree[:, 0]
            col += 0.42 * seam_w * (avg - col)
        weights[:, g_idx] = col

# Renormalize and write cleaned vertex group weights back to mesh
row_sums = np.maximum(weights.sum(axis=1), 1e-8)
weights /= row_sums[:, None]
for vert in mesh.vertices:
    vi = vert.index
    for g in vert.groups:
        g.weight = float(weights[vi, g.group])
    # Ensure Chest receives redistributed weight if vertex didn't have Chest group yet
    if weights[vi, idx_chest] > 1e-5 and all(g.group != idx_chest for g in vert.groups):
        body.vertex_groups[idx_chest].add([vi], float(weights[vi, idx_chest]), "REPLACE")

# Recompute helper weight sums after cleanup
w_arm = w_prefix(("UpperArm", "Forearm", "Hand", "Finger"))
w_ua = w_prefix(("UpperArm",))
w_fa = w_prefix(("Forearm",))
w_distal = w_prefix(("Hand", "Finger"))
w_shoulder = w_prefix(("Shoulder",))

# ---------------------------------------------------------------------------
# 1. Measure bone geometry (symmetrical L/R) and build SLIM smooth neutral upper arm
# ---------------------------------------------------------------------------
ua_bone = rig.data.bones["UpperArm.L"]
fa_bone = rig.data.bones["Forearm.L"]
p_sh = np.array(ua_bone.head_local[:], dtype=np.float64)   # (~0.503, -0.087, 1.455)
p_el = np.array(ua_bone.tail_local[:], dtype=np.float64)   # (~0.645, -0.130, 1.163)
p_wr = np.array(fa_bone.tail_local[:], dtype=np.float64)   # (~0.703, -0.234, 0.904)

def centerline_for_z(z_arr):
    t_ua = (p_sh[2] - z_arr) / (p_sh[2] - p_el[2])
    cx_ua = p_sh[0] + t_ua * (p_el[0] - p_sh[0])
    cy_ua = p_sh[1] + t_ua * (p_el[1] - p_sh[1])

    t_fa = (p_el[2] - z_arr) / (p_el[2] - p_wr[2])
    cx_fa = p_el[0] + t_fa * (p_wr[0] - p_el[0])
    cy_fa = p_el[1] + t_fa * (p_wr[1] - p_el[1])

    blend_fa = ramp((p_el[2] + 0.08 - z_arr) / 0.16)
    cx = cx_ua * (1.0 - blend_fa) + cx_fa * blend_fa
    cy = cy_ua * (1.0 - blend_fa) + cy_fa * blend_fa
    return cx, cy

ua_vec = p_el - p_sh
ua_dir = ua_vec / np.linalg.norm(ua_vec)

# Strict upper-arm & shoulder mask in neutral pose:
# 0.0 on wrist, hand, fingers, and lower forearm (z <= 1.02 or distal weight > 0)
not_distal = (1.0 - ramp((w_distal - 0.01) / 0.05)) * ramp((z0 - 1.02) / 0.10)
arm_body = ramp((w_arm + 0.45 * w_shoulder - 0.06) / 0.40)
below_neck = ramp((1.58 - z0) / 0.12)
outside_core = ramp((ax0 - 0.38) / 0.10)

upper_mask = not_distal * arm_body * below_neck * outside_core

# First smooth out lumpy r013 bicep/deltoid ridges
neutral = relax(V0, upper_mask, steps=24, lam=0.45)

# Fit a SLIM, UNIFORM, ROUND cute plushie cylinder centered on the UpperArm bone!
nx, ny, nz = neutral.T.copy()
cx, cy = centerline_for_z(nz)

# Gently tuck upper shoulder centerline inward so shoulders stay cute & narrow (not boxer-wide!)
tuck = 0.026 * ramp((nz - 1.24) / 0.22) * ramp((1.56 - nz) / 0.10)
cx_slim = cx - tuck

cos_tilt = abs(ua_dir[2])
dx = np.abs(nx) - cx_slim
dy = ny - cy
dx_perp = dx * cos_tilt
r_perp = np.maximum(0.035, np.hypot(dx_perp, dy))

# Target perpendicular radius:
# - Matches slim forearm cleanly at elbow (z=1.04 -> 0.126)
# - Slim, cute, non-muscular cartoon tube along entire bicep/upper arm (z=1.22..1.46 -> 0.108!)
r_goal = 0.126 - 0.018 * ramp((nz - 1.06) / 0.18)

tube_fit = (
    not_distal
    * ramp((w_arm - 0.22) / 0.35)
    * ramp((1.50 - nz) / 0.11)
    * ramp((nz - 1.03) / 0.10)
)
scale_r = r_goal / r_perp
neutral[:, 0] += sign_x * tube_fit * dx * (scale_r - 1.0)
neutral[:, 1] += tube_fit * dy * (scale_r - 1.0)

# Trim outer deltoid cap & shoulder-to-elbow swell cleanly
deltoid_trim = (
    not_distal
    * ramp((w_arm + w_shoulder - 0.14) / 0.40)
    * np.exp(-((nz - 1.38) / 0.11) ** 2)
    * ramp((np.abs(neutral[:, 0]) - (cx_slim + 0.075)) / 0.06)
)
neutral[:, 0] -= sign_x * 0.028 * deltoid_trim

smooth_zone = np.maximum(upper_mask * 0.85, tube_fit)
neutral = relax(neutral, smooth_zone, steps=20, lam=0.45)

# Lock distal forearm/hand/fingers strictly to exact V0!
distal_lock = (w_distal > 0.001) | (z0 < 1.01)
neutral[distal_lock] = V0[distal_lock]
delta_neutral = neutral - V0

for key in keys:
    shift_key(key, delta_neutral)
mesh.vertices.foreach_set("co", neutral.astype(np.float32).ravel())

# ---------------------------------------------------------------------------
# 2. Clean SpriteVolume.Forearm on upper bicep/shoulder (keep elbow/forearm/hand smooth!)
# ---------------------------------------------------------------------------
upper_fade = ramp((z0 - 1.24) / 0.18) * (1.0 - ramp((w_distal - 0.01) / 0.04))
for sign, side in zip([1, -1], "LR"):
    k_fa = keys["SpriteVolume.Forearm." + side]
    kv = get_key(k_fa)
    side_m = (sign * x0 > 0)
    d_fa = kv - neutral
    kv[side_m] = neutral[side_m] + d_fa[side_m] * (1.0 - upper_fade[side_m, None])
    set_key(k_fa, kv)
    set_key(keys["SpriteVolume.UpperArm." + side], neutral)

# ---------------------------------------------------------------------------
# 3. Rebuild SpriteAxilla.L/R cleanly on the slim upper arm (ZERO trapezius/tricep bulge!)
# ---------------------------------------------------------------------------
for side in "LR":
    set_key(keys["SpriteAxilla." + side], neutral)

for sign, side in zip([1, -1], "LR"):
    for name, axis, angle, roll in [
        ("UpperArm", (0.239, 0.133, -0.962), 1.11, 0.0),
        ("Forearm", (0.816, 0.365, -0.449), 0.85, 0.62),
        ("Hand", (0.926, 0.04, -0.377), 0.22, 0.48),
    ]:
        bone = rig.pose.bones[name + "." + side]
        ax_v = Vector((sign * axis[0], *axis[1:])).normalized()
        bone.rotation_quaternion = Quaternion(ax_v, sign * angle) @ Quaternion((0, 1, 0), sign * roll)
    keys["Buka." + side].value = 1.0

mesh.update()
body.update_tag()
posed_lbs = sample()

linear = np.zeros((len(V0), 3, 3), dtype=np.float64)
for g in body.vertex_groups:
    bone = rig.pose.bones[g.name]
    mat = bone.matrix @ bone.bone.matrix_local.inverted()
    linear += weights[:, g.index, None, None] * np.array(mat)[:3, :3]

px, py, pz = posed_lbs.T
ax_p = np.abs(px)

# Strictly shoulder-socket & upper-arm zone (never touching forearm/wrist/hand!)
sock_mask = (
    ramp((ax_p - 0.38) / 0.11)
    * (1.0 - ramp((ax_p - 0.68) / 0.09))
    * ramp((w_arm + 0.45 * w_shoulder - 0.06) / 0.28)
    * (1.0 - ramp((w_distal - 0.005) / 0.02))
    * ramp((1.65 - pz) / 0.11)
    * ramp((pz - 1.18) / 0.11)
)

target = relax(posed_lbs, sock_mask, steps=18, lam=0.45)

# Guide raised upper-arm tube to a SLIM, EVEN, CUTE cartoon cylinder (r ≈ 0.116-0.122)
# matching the forearm right next to it and figur-karakter-v2.glb!
tx, ty, tz = target.T.copy()
u = np.abs(tx)
p_sh_w = np.array((rig.pose.bones["UpperArm.L"].head)[:], dtype=np.float64)
p_el_w = np.array((rig.pose.bones["UpperArm.L"].tail)[:], dtype=np.float64)
t_u = np.clip((u - p_sh_w[0]) / max(1e-5, p_el_w[0] - p_sh_w[0]), -0.1, 1.15)
cy_p = p_sh_w[1] + t_u * (p_el_w[1] - p_sh_w[1])
cz_p = p_sh_w[2] + t_u * (p_el_w[2] - p_sh_w[2])

lat_p = ty - cy_p
ver_p = tz - cz_p
rad_p = np.maximum(0.035, np.hypot(lat_p, ver_p))
goal_p = 0.116 + 0.008 * ramp((0.70 - u) / 0.22)  # slim 0.116..0.124!

tube_p = sock_mask * ramp((u - 0.46) / 0.09)
diff_p = tube_p * (goal_p / rad_p - 1.0)
target[:, 1] += lat_p * diff_p
target[:, 2] += ver_p * diff_p

# Clean, soft armpit fillet (keeps underside crisp and tucking gently into chest wall)
pit = (
    np.exp(-((np.abs(target[:, 0]) - 0.50) / 0.085) ** 2 - ((target[:, 2] - 1.29) / 0.08) ** 2)
    * ramp((0.68 - ax_p) / 0.08)
    * ramp((0.16 - np.abs(target[:, 1] - cy_p)) / 0.09)
)
target[:, 0] -= sign_x * 0.012 * pit
target[:, 2] += 0.015 * pit

bevel_mask = (
    ramp((ax_p - 0.37) / 0.09)
    * ramp((0.72 - ax_p) / 0.09)
    * ramp((pz - 1.16) / 0.12)
    * ramp((1.62 - pz) / 0.10)
)
target = relax(target, np.maximum(sock_mask, bevel_mask * 0.70), steps=18, lam=0.42)

locked = (ax_p > 0.74) | distal_lock
target[locked] = posed_lbs[locked]

corr_world = target - posed_lbs
corr_bind = np.linalg.solve(linear, corr_world[:, :, None])[:, :, 0]
corr_norm = np.linalg.norm(corr_bind, axis=1)
over = corr_norm > 0.06
if over.any():
    corr_bind[over] *= (0.06 / corr_norm[over])[:, None]

for sign, side in zip([1, -1], "LR"):
    ax_key = keys["SpriteAxilla." + side]
    val = max(1e-6, ax_key.value)
    set_key(ax_key, neutral + corr_bind * (sign * x0 > 0)[:, None] / val)

mesh.update()
body.update_tag()
final = sample()

error = np.linalg.norm(final - posed_lbs, axis=1)
max_axilla = float(np.linalg.norm(get_key(keys["SpriteAxilla.L"]) - neutral, axis=1).max())
stats = dict(
    lockedVertices=int(locked.sum()),
    maxOpenDelta=float(error[locked].max()),
    maxAxillaDelta=round(max_axilla, 4),
    upperArmGoalNeutral=0.106,
    upperArmGoalRaised=0.116,
)
print("QA", stats)
assert stats["maxOpenDelta"] < 1e-6, f"Distal vertices moved: {stats['maxOpenDelta']}"

# Reset pose to rest before saving .blend & exporting GLB
for side in "LR":
    keys["Buka." + side].value = 0.0
    for name in ("UpperArm", "Forearm", "Hand"):
        rig.pose.bones[name + "." + side].rotation_quaternion.identity()
bpy.context.view_layer.update()

bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out / "Popo.blend"))
bpy.ops.export_scene.gltf(
    filepath=str(out / "popo_showcase.glb"),
    export_animations=False,
    export_try_sparse_sk=True,
)
shutil.copyfile(base / "sprite.json", out / "sprite.json")
(out / "arm-fit.json").write_text(json.dumps(stats, indent=2) + "\n")

# ---------------------------------------------------------------------------
# 4. Fit silky-smooth shading normals across the slim upper arm & shoulder seam
# ---------------------------------------------------------------------------
def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=1)[:, None], 1e-9)


def compute_normals(pos):
    mesh.calc_loop_triangles()
    tri = np.array([t.vertices[:] for t in mesh.loop_triangles])
    i, j, k = tri.T
    face = np.cross(pos[j] - pos[i], pos[k] - pos[i])
    n = np.zeros_like(pos)
    for corner in tri.T:
        np.add.at(n, corner, face)
    return unit(relax(unit(n), np.ones(len(n)), 10))


def fit_normals(path):
    buf = bytearray(path.read_bytes())
    header_size = struct.unpack_from("<I", buf, 12)[0]
    gltf = json.loads(buf[20 : 20 + header_size])
    prim_mesh = next(p for p in gltf["meshes"] if "Buka.L" in p.get("extras", {}).get("targetNames", []))
    (prim,) = prim_mesh["primitives"]

    def attr(ref, typ, shape):
        view = gltf["bufferViews"][ref["bufferView"]]
        assert "byteStride" not in view
        offset = 28 + header_size + view.get("byteOffset", 0) + ref.get("byteOffset", 0)
        return np.ndarray(shape, dtype=typ, buffer=buf, offset=offset)

    def fetch(idx):
        acc = gltf["accessors"][idx]
        assert acc["type"] == "VEC3" and acc["componentType"] == 5126
        if "sparse" not in acc:
            return np.arange(acc["count"]), attr(acc, "<f4", (acc["count"], 3))
        sp = acc["sparse"]
        ind = sp["indices"]
        return (
            attr(ind, {5121: "u1", 5123: "<u2", 5125: "<u4"}[ind["componentType"]], (sp["count"],)),
            attr(sp["values"], "<f4", (sp["count"], 3)),
        )

    _, positions = fetch(prim["attributes"]["POSITION"])
    _, base_normal = fetch(prim["attributes"]["NORMAL"])
    tree = KDTree(len(neutral))
    for i, vec in enumerate(neutral):
        tree.insert(vec, i)
    tree.balance()
    ids = np.array([tree.find((u, -w, v))[1] for u, v, w in positions])

    def gl(v):
        return v[ids][:, [0, 2, 1]] * [1, 1, -1]

    zone = (
        ramp((ax_p - 0.18) / 0.16)
        * ramp((0.76 - ax_p) / 0.12)
        * ramp((posed_lbs[:, 2] - 0.94) / 0.20)
        * ramp((1.75 - posed_lbs[:, 2]) / 0.16)
    )
    mask = np.maximum(upper_mask * 0.9, zone)
    mask_gl = mask[ids, None]

    base_n = compute_normals(neutral)
    base_n = unit(relax(base_n, mask, 40))
    base_normal[:] = unit(base_normal * (1.0 - mask_gl) + gl(base_n) * mask_gl)

    raised_n = compute_normals(final)
    raised_n = unit(relax(raised_n, mask, 45))
    local_n = unit(np.linalg.solve(linear, raised_n[:, :, None])[:, :, 0])

    axilla_targets = []
    for name, morph in zip(prim_mesh["extras"]["targetNames"], prim["targets"]):
        if "NORMAL" not in morph:
            continue
        ii, delta_n = fetch(morph["NORMAL"])
        delta_n *= 1.0 - mask_gl[ii]
        if name.startswith("SpriteAxilla"):
            axilla_targets.append((name, morph))

    binary = buf[28 + header_size :]
    for name, morph in axilla_targets:
        sgn = 1 if name.endswith(".L") else -1
        correction = (gl(local_n) - base_normal) * mask_gl * (sgn * positions[:, :1] > 0)
        payload = correction.astype("<f4").tobytes()
        gltf["accessors"][morph["NORMAL"]] = dict(
            bufferView=len(gltf["bufferViews"]),
            componentType=5126,
            count=len(positions),
            type="VEC3",
        )
        gltf["bufferViews"].append(
            dict(buffer=0, byteOffset=len(binary), byteLength=len(payload), target=34962)
        )
        binary.extend(payload)

    gltf["buffers"][0]["byteLength"] = len(binary)
    doc = json.dumps(gltf, separators=(",", ":")).encode()
    doc += b" " * (-len(doc) % 4)
    out_buf = struct.pack("<4sIII4s", b"glTF", 2, 28 + len(doc) + len(binary), len(doc), b"JSON")
    out_buf += doc + struct.pack("<I4s", len(binary), b"BIN\x00") + binary
    path.write_bytes(out_buf)


fit_normals(out / "popo_showcase.glb")
print("DONE r014 ->", out / "popo_showcase.glb", (out / "popo_showcase.glb").stat().st_size, "bytes")
