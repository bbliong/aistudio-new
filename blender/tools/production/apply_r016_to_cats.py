"""Transfer Popo r016's clean mirrored, inward-pronated, 16-finger-rigged body/arms
(SM_Tubuh menyatu + SM_GarisTelapak.L/R + arm/hand/finger bones + zero-stretch
SpriteVolume.Forearm + bilateral fit_normals) onto other Halo cats while preserving
each cat's own head, face, ears, tail, chest fluff, collar, custom width/height
proportions, and Body.png fur textures/stripes/patches via barycentric UV transfer.

Usage:
  blender -b --disable-autoexec --python-exit-code 1 -P blender/tools/production/apply_r016_to_cats.py -- belang poncat
  blender -b --disable-autoexec --python-exit-code 1 -P blender/tools/production/apply_r016_to_cats.py -- all
"""
import json
import math
import struct
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

CAT_SPEC = {
    "ido":     ("r003", "r004"),
    "bambang": ("r002", "r003"),
    "belang":  ("r002", "r003"),
    "bobol":   ("r002", "r003"),
    "cupi":    ("r002", "r003"),
    "ireng":   ("r002", "r003"),
    "pobi":    ("r002", "r003"),
    "pobo":    ("r002", "r003"),
    "poncat":  ("r002", "r003"),
    "pontu":   ("r002", "r003"),
}

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not args or args == ["all"]:
    target_cats = list(CAT_SPEC.keys())
else:
    target_cats = [a.strip().lower() for a in args if a.strip().lower() in CAT_SPEC]
assert target_cats, f"No valid cat ids in {args}"

REPO = Path.cwd().resolve()
POPO_BLEND = REPO / "production/candidates/popo/r016/Popo.blend"
assert POPO_BLEND.exists(), f"Missing {POPO_BLEND}"


def smootherstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def ramp(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=1)[:, None], 1e-9)


# ---------------------------------------------------------------------------
# 1. Extract Popo r016 reference skeleton & geometry metrics once
# ---------------------------------------------------------------------------
bpy.ops.wm.open_mainfile(filepath=str(POPO_BLEND))
popo_rig = bpy.data.objects["ARM_Popo"]
popo_body = bpy.data.objects["SM_Tubuh menyatu"]
popo_uL_head = np.array(popo_rig.data.bones["UpperArm.L"].head_local[:], dtype=np.float64)
popo_thigh_head = np.array(popo_rig.data.bones["Thigh.L"].head_local[:], dtype=np.float64)

ARM_BONES = [
    "UpperArm", "Forearm", "Hand",
    "FingerThumb1", "FingerThumb2",
    "FingerIndex1", "FingerIndex2",
    "FingerMiddle1", "FingerMiddle2",
    "FingerPinky1", "FingerPinky2",
]

# Capture Popo r016 arm/hand/finger bone rest data (head, tail, z_axis for roll, use_connect)
popo_bones_data = {}
for side in ("L", "R"):
    for bbase in ARM_BONES:
        bn = f"{bbase}.{side}"
        b = popo_rig.data.bones.get(bn)
        if b:
            z_ax = np.array(b.matrix_local.to_3x3().col[2][:], dtype=np.float64)
            popo_bones_data[bn] = {
                "head": np.array(b.head_local[:], dtype=np.float64),
                "tail": np.array(b.tail_local[:], dtype=np.float64),
                "z_axis": z_ax,
                "use_connect": b.use_connect,
            }

# Capture Popo r016 torso Y center & span for proportional belly depth
popo_pts = np.array([v.co[:] for v in popo_body.data.vertices], dtype=np.float64)
popo_arm_gs = {g.index for g in popo_body.vertex_groups if g.name.startswith(("UpperArm", "Forearm", "Hand", "Finger"))}
popo_arm_w = np.zeros(len(popo_pts))
for v in popo_body.data.vertices:
    for g in v.groups:
        if g.group in popo_arm_gs:
            popo_arm_w[v.index] += g.weight
popo_torso_pts = popo_pts[(popo_arm_w < 0.05) & (popo_pts[:, 2] > 0.70) & (popo_pts[:, 2] < 1.55)]
popo_cy_torso = float(popo_torso_pts[:, 1].mean())
popo_y_span = float(np.percentile(popo_torso_pts[:, 1], 95) - np.percentile(popo_torso_pts[:, 1], 5))
print(f"Popo r016 ref: uL={np.round(popo_uL_head,3)}, thighL={np.round(popo_thigh_head,3)}, cy_torso={popo_cy_torso:.3f}, y_span={popo_y_span:.3f}")


def build_uv_bvh(objs):
    """Build triangulated BVHTree + per-triangle (v0,v1,v2) and (uv0,uv1,uv2) in world/armature space."""
    all_verts = []
    all_tris = []
    tri_uvs = []
    vert_offset = 0
    for obj in objs:
        me = obj.data
        uv_layer = me.uv_layers.active or (me.uv_layers[0] if len(me.uv_layers) else None)
        if not uv_layer:
            continue
        me.calc_loop_triangles()
        mw = obj.matrix_world
        v_cos = [mw @ v.co for v in me.vertices]
        all_verts.extend(v_cos)
        for lt in me.loop_triangles:
            vi = [vert_offset + v for v in lt.vertices]
            all_tris.append(tuple(vi))
            uvs = [uv_layer.data[li].uv.copy() for li in lt.loops]
            tri_uvs.append(uvs)
        vert_offset += len(v_cos)
    if not all_tris:
        return None, None, None
    bvh = BVHTree.FromPolygons(all_verts, all_tris, all_triangles=True)
    return bvh, (all_verts, all_tris), tri_uvs


def sample_bvh_uv(bvh, geom, tri_uvs, pt):
    loc, _norm, face_idx, _dist = bvh.find_nearest(Vector(pt))
    if face_idx is None:
        return Vector((0.5, 0.5))
    all_verts, all_tris = geom
    i0, i1, i2 = all_tris[face_idx]
    v0, v1, v2 = all_verts[i0], all_verts[i1], all_verts[i2]
    # Barycentric coordinates of loc on triangle (v0, v1, v2)
    e0 = v1 - v0
    e1 = v2 - v0
    e2 = loc - v0
    d00 = e0.dot(e0)
    d01 = e0.dot(e1)
    d11 = e1.dot(e1)
    d20 = e2.dot(e0)
    d21 = e2.dot(e1)
    denom = d00 * d11 - d01 * d01
    if abs(denom) < 1e-12:
        u0, u1, u2 = 1.0, 0.0, 0.0
    else:
        v = (d11 * d20 - d01 * d21) / denom
        w = (d00 * d21 - d01 * d20) / denom
        u = 1.0 - v - w
        u0, u1, u2 = max(0.0, min(1.0, u)), max(0.0, min(1.0, v)), max(0.0, min(1.0, w))
        s = u0 + u1 + u2
        if s > 1e-9:
            u0, u1, u2 = u0 / s, u1 / s, u2 / s
    uv0, uv1, uv2 = tri_uvs[face_idx]
    return uv0 * u0 + uv1 * u1 + uv2 * u2


def build_filtered_uv_bvh(objs, filter_fn):
    """Build triangulated BVHTree containing only triangles passing filter_fn(obj, tri_center, tri_vert_indices)."""
    all_verts = []
    all_tris = []
    tri_uvs = []
    vert_offset = 0
    for obj in objs:
        me = obj.data
        uv_layer = me.uv_layers.active or (me.uv_layers[0] if len(me.uv_layers) else None)
        if not uv_layer:
            continue
        me.calc_loop_triangles()
        mw = obj.matrix_world
        v_cos = [mw @ v.co for v in me.vertices]
        kept = []
        kept_uvs = []
        for lt in me.loop_triangles:
            c = (v_cos[lt.vertices[0]] + v_cos[lt.vertices[1]] + v_cos[lt.vertices[2]]) / 3.0
            if filter_fn(obj, c, lt.vertices):
                kept.append(tuple(vert_offset + v for v in lt.vertices))
                kept_uvs.append([uv_layer.data[li].uv.copy() for li in lt.loops])
        if kept:
            all_verts.extend(v_cos)
            all_tris.extend(kept)
            tri_uvs.extend(kept_uvs)
            vert_offset += len(v_cos)
    if not all_tris:
        return None, None, None
    bvh = BVHTree.FromPolygons(all_verts, all_tris, all_triangles=True)
    return bvh, (all_verts, all_tris), tri_uvs


def transfer_to_cat(cid):
    base_rev, out_rev = CAT_SPEC[cid]
    cap = cid[0].upper() + cid[1:]
    in_blend = REPO / f"production/candidates/{cid}/{base_rev}/{cap}.blend"
    out_dir = REPO / f"production/candidates/{cid}/{out_rev}"
    out_dir.mkdir(parents=True, exist_ok=True)
    assert in_blend.exists(), f"Missing {in_blend}"

    print(f"\n================ {cid.upper()} ({base_rev} -> {out_rev}) ================")
    bpy.ops.wm.open_mainfile(filepath=str(in_blend))

    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    # Reset rig pose cleanly
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion.identity()
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()

    # Measure cat's exact custom width/chubbiness from its armature!
    cat_uL = np.array(rig.data.bones["UpperArm.L"].head_local[:], dtype=np.float64)
    cat_thighL = np.array(rig.data.bones["Thigh.L"].head_local[:], dtype=np.float64)
    w_ratio = float(cat_uL[0] / popo_uL_head[0])
    thigh_ratio = float(cat_thighL[0] / popo_thigh_head[0])

    # Identify all original body/arm/hand/leg objects to sample UVs from and replace
    old_body_objs = []
    old_garis_L = bpy.data.objects.get("SM_GarisTelapak.L")
    old_garis_R = bpy.data.objects.get("SM_GarisTelapak.R")
    garis_mat_L = old_garis_L.data.materials[0] if (old_garis_L and len(old_garis_L.data.materials)) else None
    garis_mat_R = old_garis_R.data.materials[0] if (old_garis_R and len(old_garis_R.data.materials)) else None

    for obj in list(bpy.data.objects):
        if obj.type != 'MESH':
            continue
        if any(obj.name.startswith(p) for p in ("SM_Tubuh", "SM_Badan", "SM_Torso", "Torso", "SM_Lengan", "SM_Tangan", "SM_Kaki")):
            old_body_objs.append(obj)

    assert old_body_objs, f"No original body meshes found for {cid}"
    # Grab the cat's original fur material & active UV name
    fur_mat = next((o.data.materials[0] for o in old_body_objs if len(o.data.materials) and o.data.materials[0]), None)
    assert fur_mat is not None, f"Missing fur material for {cid}"
    cat_uv_name = old_body_objs[0].data.uv_layers.active.name if old_body_objs[0].data.uv_layers.active else f"{cap} UV"
    cat_coll = old_body_objs[0].users_collection[0]

    # Measure original cat torso Y depth & arm bounds for accurate UV mapping
    orig_torso_ys = []
    orig_arm_z_L = []
    orig_arm_L_w_cache = {}
    orig_arm_R_w_cache = {}
    for obj in old_body_objs:
        me = obj.data
        ag_L = {g.index for g in obj.vertex_groups if g.name.endswith(".L") and g.name.startswith(("UpperArm", "Forearm", "Hand", "Finger"))}
        ag_R = {g.index for g in obj.vertex_groups if g.name.endswith(".R") and g.name.startswith(("UpperArm", "Forearm", "Hand", "Finger"))}
        awL = np.zeros(len(me.vertices))
        awR = np.zeros(len(me.vertices))
        for v in me.vertices:
            for g in v.groups:
                if g.group in ag_L:
                    awL[v.index] += g.weight
                elif g.group in ag_R:
                    awR[v.index] += g.weight
        if obj.name in ("SM_Lengan.L", "SM_Tangan.L"):
            awL[:] = 1.0
        elif obj.name in ("SM_Lengan.R", "SM_Tangan.R"):
            awR[:] = 1.0
        orig_arm_L_w_cache[obj.name] = awL
        orig_arm_R_w_cache[obj.name] = awR
        for v in me.vertices:
            p = obj.matrix_world @ v.co
            if awL[v.index] < 0.05 and awR[v.index] < 0.05 and 0.70 < p.z < 1.55:
                orig_torso_ys.append(p.y)
            if awL[v.index] > 0.5:
                orig_arm_z_L.append(p.z)

    cat_cy_torso = float(np.mean(orig_torso_ys)) if orig_torso_ys else popo_cy_torso
    cat_y_span = float(np.percentile(orig_torso_ys, 95) - np.percentile(orig_torso_ys, 5)) if len(orig_torso_ys) > 20 else popo_y_span
    y_ratio = float(np.clip(cat_y_span / max(popo_y_span, 0.1), 0.70, 1.20))
    # Smooth isotropic arm scale so arms & fingers stay 100% ROUND (never flattened!)
    arm_scale = float(np.clip(1.0 + 0.28 * (w_ratio - 1.0), 0.88, 1.06))
    print(f"  w_ratio={w_ratio:.3f} y_ratio={y_ratio:.3f} thigh_ratio={thigh_ratio:.3f} arm_scale={arm_scale:.3f} mat='{fur_mat.name}' uv='{cat_uv_name}'")

    # Build 3 clean BVH trees on original cat meshes:
    # 1. Torso+Legs (prevents inner-arm UV bleeding from belly!)
    # 2. Left Arm+Hand (for Belang/Ido/Bobol left-sleeve patches!)
    # 3. Right Arm+Hand (for Belang/Ido/Bobol right-sleeve patches!)
    bvh_torso, geom_torso, uvs_torso = build_filtered_uv_bvh(
        old_body_objs,
        lambda o, c, vs: max(orig_arm_L_w_cache[o.name][vs].mean(), orig_arm_R_w_cache[o.name][vs].mean()) < 0.45
    )
    bvh_armL, geom_armL, uvs_armL = build_filtered_uv_bvh(
        old_body_objs,
        lambda o, c, vs: orig_arm_L_w_cache[o.name][vs].mean() >= 0.45
    )
    bvh_armR, geom_armR, uvs_armR = build_filtered_uv_bvh(
        old_body_objs,
        lambda o, c, vs: orig_arm_R_w_cache[o.name][vs].mean() >= 0.45
    )
    bvh_all, geom_all, uvs_all = build_uv_bvh(old_body_objs)

    # Also record original cat's Forearm.L / Hand.L bone centers for normalized arm-to-arm UV lookup
    old_uL = np.array(rig.data.bones["UpperArm.L"].head_local[:], dtype=np.float64)
    old_eL = np.array(rig.data.bones["Forearm.L"].head_local[:], dtype=np.float64)
    old_wL = np.array(rig.data.bones["Hand.L"].head_local[:], dtype=np.float64)
    old_tL = np.array(rig.data.bones["Hand.L"].tail_local[:], dtype=np.float64)

    # Append Popo r016's SM_Tubuh menyatu + SM_GarisTelapak.L/R into this scene
    with bpy.data.libraries.load(str(POPO_BLEND), link=False) as (data_from, data_to):
        data_to.objects = ["SM_Tubuh menyatu", "SM_GarisTelapak.L", "SM_GarisTelapak.R"]
    new_body, new_gL, new_gR = data_to.objects

    # Remove old body & garis objects cleanly (keep all Head/Face/Tail/Rumbai/Collar/Jari kaki!)
    for obj in old_body_objs + ([old_garis_L] if old_garis_L else []) + ([old_garis_R] if old_garis_R else []):
        if obj and obj.name in bpy.data.objects:
            bpy.data.objects.remove(obj, do_unlink=True)

    # Rename cleanly & link into cat's collection
    new_body.name = "SM_Tubuh menyatu"
    new_body.data.name = f"{cap} • Tubuh menyatu"
    new_gL.name = "SM_GarisTelapak.L"
    new_gR.name = "SM_GarisTelapak.R"
    for o in (new_body, new_gL, new_gR):
        cat_coll.objects.link(o)
        o.parent = rig
        o.matrix_parent_inverse.identity()
        o.location = (0.0, 0.0, 0.0)
        o.rotation_euler = (0.0, 0.0, 0.0)
        o.scale = (1.0, 1.0, 1.0)
        for mod in list(o.modifiers):
            if mod.type == 'ARMATURE':
                mod.object = rig
        if not any(m.type == 'ARMATURE' for m in o.modifiers):
            mod = o.modifiers.new("Armature", 'ARMATURE')
            mod.object = rig

    # Assign cat's OWN materials!
    new_body.data.materials.clear()
    new_body.data.materials.append(fur_mat)
    if garis_mat_L:
        new_gL.data.materials.clear()
        new_gL.data.materials.append(garis_mat_L)
    if garis_mat_R:
        new_gR.data.materials.clear()
        new_gR.data.materials.append(garis_mat_R)

    # Deform SM_Tubuh menyatu (Basis + all 17 shape keys!) smoothly to match cat's proportions!
    me = new_body.data
    n_verts = len(me.vertices)
    basis_popo = np.array([v.co[:] for v in me.vertices], dtype=np.float64)

    arm_g_L = {g.index for g in new_body.vertex_groups if g.name.endswith(".L") and g.name.startswith(("UpperArm", "Forearm", "Hand", "Finger"))}
    arm_g_R = {g.index for g in new_body.vertex_groups if g.name.endswith(".R") and g.name.startswith(("UpperArm", "Forearm", "Hand", "Finger"))}
    leg_g_L = {g.index for g in new_body.vertex_groups if g.name.endswith(".L") and g.name.startswith(("Thigh", "Shin", "Foot"))}
    leg_g_R = {g.index for g in new_body.vertex_groups if g.name.endswith(".R") and g.name.startswith(("Thigh", "Shin", "Foot"))}

    aw_L = np.zeros(n_verts)
    aw_R = np.zeros(n_verts)
    lw_L = np.zeros(n_verts)
    lw_R = np.zeros(n_verts)
    for v in me.vertices:
        for g in v.groups:
            if g.group in arm_g_L: aw_L[v.index] += g.weight
            elif g.group in arm_g_R: aw_R[v.index] += g.weight
            elif g.group in leg_g_L: lw_L[v.index] += g.weight
            elif g.group in leg_g_R: lw_R[v.index] += g.weight

    # Smooth, dent-free proportion mapping matching original r002 neck/torso/hip/leg profile:
    # - Neck (z=1.50..1.82) smoothly tapers from w_ratio -> neck_ratio (NO neck dent!)
    # - Belly/Hips (z=0.62..0.92) smoothly blends from thigh_ratio -> w_ratio (NO hip shelf!)
    # - Legs (z<0.62) scale uniformly by thigh_ratio (exact match to original r002 legs!)
    # - Y depth scales smoothly by thigh_ratio (exact match to original r002 Y depth!)
    # - Arms/Hands scale isotropically around shoulder pivot ONLY outside the neck (z<1.55, |x|>0.34)!
    z_p = basis_popo[:, 2]
    ax_p = np.abs(basis_popo[:, 0])
    neck_ratio = float(0.42 * w_ratio + 0.58 * 1.0)
    t_neck = smootherstep(1.44, 1.72, z_p)
    t_hip = smootherstep(0.60, 0.94, z_p)
    sx_body = thigh_ratio * (1.0 - t_hip) + w_ratio * t_hip
    sx_body = sx_body * (1.0 - t_neck) + neck_ratio * t_neck
    sy_body = float(np.clip(thigh_ratio, 0.78, 1.12))

    # Restrict isotropic arm blend strictly below neck/trapezius so neck NEVER gets pinched!
    neck_guard = smootherstep(1.56, 1.44, z_p) * smootherstep(0.34, 0.50, ax_p)
    blend_arm_L = smootherstep(0.08, 0.70, aw_L) * neck_guard
    blend_arm_R = smootherstep(0.08, 0.70, aw_R) * neck_guard

    # Shoulder pivots on Popo vs Cat
    p_sh_L = popo_uL_head
    p_sh_R = np.array([-popo_uL_head[0], popo_uL_head[1], popo_uL_head[2]])
    c_sh_L = np.array([cat_uL[0], cat_cy_torso + (popo_uL_head[1] - popo_cy_torso) * sy_body, popo_uL_head[2]])
    c_sh_R = np.array([-cat_uL[0], c_sh_L[1], popo_uL_head[2]])

    def deform_pts(pts):
        # 1. Unified smooth torso + neck + hips + legs (zero discontinuous step!)
        body_p = pts.copy()
        body_p[:, 0] = pts[:, 0] * sx_body
        body_p[:, 1] = cat_cy_torso + (pts[:, 1] - popo_cy_torso) * sy_body

        # 2. Isotropic arm mapping anchored at shoulder pivot (keeps arms & fingers 100% round!)
        armL = c_sh_L + arm_scale * (pts - p_sh_L)
        armR = c_sh_R + arm_scale * (pts - p_sh_R)

        res = body_p
        res = res * (1.0 - blend_arm_L[:, None]) + armL * blend_arm_L[:, None]
        res = res * (1.0 - blend_arm_R[:, None]) + armR * blend_arm_R[:, None]
        return res

    # Deform Basis and ALL shape keys!
    keys = me.shape_keys.key_blocks
    new_basis = deform_pts(basis_popo)

    # Smooth out any subtle neck/shoulder crease (z in 1.44..1.78) and hip/groin crease (z in 0.52..0.74)
    # so neck and legs are as silky smooth as the original clay sculpt!
    edges_s = np.array([e.vertices[:] for e in me.edges])
    ea_s, eb_s = edges_s.ravel(), edges_s[:, ::-1].ravel()
    deg_s = np.maximum(1, np.bincount(eb_s, minlength=n_verts))[:, None]

    hip_band = (smootherstep(0.50, 0.58, z_p) * smootherstep(0.76, 0.66, z_p) *
                smootherstep(0.56, 0.44, ax_p) * (1.0 - np.maximum(aw_L, aw_R)))
    neck_band = (smootherstep(1.42, 1.52, z_p) * smootherstep(1.80, 1.68, z_p) *
                 (1.0 - smootherstep(0.52, 0.66, ax_p)))
    smooth_w = np.clip(np.maximum(hip_band, neck_band), 0.0, 1.0)

    smoothed_basis = new_basis.copy()
    for _ in range(28):
        avg = np.zeros_like(smoothed_basis)
        for k in range(3):
            avg[:, k] = np.bincount(eb_s, weights=smoothed_basis[ea_s, k], minlength=n_verts)
        smoothed_basis += 0.42 * smooth_w[:, None] * (avg / deg_s - smoothed_basis)
    smooth_delta = smoothed_basis - new_basis

    for kb in keys:
        co = np.array([v.co[:] for v in kb.data], dtype=np.float64)
        kb.data.foreach_set("co", (deform_pts(co) + smooth_delta).astype(np.float32).ravel())
    me.vertices.foreach_set("co", smoothed_basis.astype(np.float32).ravel())
    me.update()
    new_basis = smoothed_basis

    # Deform SM_GarisTelapak.L/R using exact same isotropic arm transform (bake Popo's 0.7 object scale into mesh verts first!)
    for gobj, p_sh, c_sh in [(new_gL, p_sh_L, c_sh_L), (new_gR, p_sh_R, c_sh_R)]:
        gme = gobj.data
        gb = np.array([v.co[:] for v in gme.vertices], dtype=np.float64)
        # Note: in Popo r016, SM_GarisTelapak mesh verts are already in world/armature space at z~0.78 when scale=1,
        # OR at z~1.12 when scale=0.7 — verify & normalize to wrist z~0.79!
        if gb[:, 2].mean() > 0.95:
            gb = gb * 0.7
        g_new = c_sh + arm_scale * (gb - p_sh)
        if gme.shape_keys:
            for kb in gme.shape_keys.key_blocks:
                co = np.array([v.co[:] for v in kb.data], dtype=np.float64)
                if co[:, 2].mean() > 0.95:
                    co = co * 0.7
                kb.data.foreach_set("co", (c_sh + arm_scale * (co - p_sh)).astype(np.float32).ravel())
        gme.vertices.foreach_set("co", g_new.astype(np.float32).ravel())
        gme.update()

    # Update cat's ARM bones (UpperArm, Forearm, Hand, and all 16 Finger* bones) to match exact scaled r016 rig!
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    ebones = rig.data.edit_bones
    for side, p_sh, c_sh in [("L", p_sh_L, c_sh_L), ("R", p_sh_R, c_sh_R)]:
        # Disconnect first so setting endpoints never double-moves connected joints
        for bbase in ARM_BONES:
            eb = ebones.get(f"{bbase}.{side}")
            if eb:
                eb.use_connect = False
        for bbase in ARM_BONES:
            bn = f"{bbase}.{side}"
            eb = ebones.get(bn)
            if not eb or bn not in popo_bones_data:
                continue
            info = popo_bones_data[bn]
            eb.head = Vector(c_sh + arm_scale * (info["head"] - p_sh))
            eb.tail = Vector(c_sh + arm_scale * (info["tail"] - p_sh))
            eb.align_roll(Vector(info["z_axis"]))
        # Restore exact connect flags
        for bbase in ARM_BONES:
            bn = f"{bbase}.{side}"
            eb = ebones.get(bn)
            if eb and bn in popo_bones_data:
                eb.use_connect = popo_bones_data[bn]["use_connect"]
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.update()

    # Transfer cat's EXACT Body.png UVs onto new SM_Tubuh menyatu via separated torso/arm BVH projection!
    # Rename primary UV layer to match cat's UV name
    uv_lay = me.uv_layers.active or me.uv_layers[0]
    uv_lay.name = cat_uv_name
    uv_lay.active = True
    uv_lay.active_render = True

    # New arm bone centers for mapping new arm points -> original cat arm space (prevents A-pose vs down-pose UV drift!)
    new_uL = np.array(rig.data.bones["UpperArm.L"].head_local[:], dtype=np.float64)
    new_eL = np.array(rig.data.bones["Forearm.L"].head_local[:], dtype=np.float64)
    new_wL = np.array(rig.data.bones["Hand.L"].head_local[:], dtype=np.float64)
    new_tL = np.array(rig.data.bones["Hand.L"].tail_local[:], dtype=np.float64)

    def arm_chain_center(z_val, u, e, w, t):
        if z_val >= e[2]:
            f = np.clip((u[2] - z_val) / max(u[2] - e[2], 1e-6), 0.0, 1.0)
            return u + f * (e - u)
        elif z_val >= w[2]:
            f = np.clip((e[2] - z_val) / max(e[2] - w[2], 1e-6), 0.0, 1.0)
            return e + f * (w - e)
        else:
            f = np.clip((w[2] - z_val) / max(w[2] - t[2], 1e-6), 0.0, 1.5)
            return w + f * (t - w)

    def query_uv_at(p, aw_l_val, aw_r_val):
        if aw_l_val >= 0.45 and bvh_armL is not None:
            c_new = arm_chain_center(p[2], new_uL, new_eL, new_wL, new_tL)
            z_frac = np.clip((new_uL[2] - p[2]) / max(new_uL[2] - new_tL[2], 0.1), 0.0, 1.15)
            z_old = old_uL[2] - z_frac * (old_uL[2] - old_tL[2])
            c_old = arm_chain_center(z_old, old_uL, old_eL, old_wL, old_tL)
            return sample_bvh_uv(bvh_armL, geom_armL, uvs_armL, c_old + (p - c_new))
        elif aw_r_val >= 0.45 and bvh_armR is not None:
            p_mir = np.array([-p[0], p[1], p[2]])
            c_new = arm_chain_center(p_mir[2], new_uL, new_eL, new_wL, new_tL)
            z_frac = np.clip((new_uL[2] - p_mir[2]) / max(new_uL[2] - new_tL[2], 0.1), 0.0, 1.15)
            z_old = old_uL[2] - z_frac * (old_uL[2] - old_tL[2])
            c_old = arm_chain_center(z_old, old_uL, old_eL, old_wL, old_tL)
            q_mir = c_old + (p_mir - c_new)
            return sample_bvh_uv(bvh_armR, geom_armR, uvs_armR, np.array([-q_mir[0], q_mir[1], q_mir[2]]))
        elif bvh_torso is not None:
            return sample_bvh_uv(bvh_torso, geom_torso, uvs_torso, p)
        return sample_bvh_uv(bvh_all, geom_all, uvs_all, p)

    vert_uv = [query_uv_at(new_basis[vi], aw_L[vi], aw_R[vi]) for vi in range(n_verts)]

    # Assign per-loop UVs; if any polygon spans across a UV island seam (max UV jump > 0.045),
    # snap all its loops to the polygon centroid's UV so the GPU NEVER streaks across the atlas!
    seam_snapped = 0
    for poly in me.polygons:
        lids = list(poly.loop_indices)
        vids = [me.loops[li].vertex_index for li in lids]
        p_uvs = [vert_uv[vi] for vi in vids]
        max_jump = 0.0
        for a_i in range(len(p_uvs)):
            for b_i in range(a_i + 1, len(p_uvs)):
                d = (p_uvs[a_i] - p_uvs[b_i]).length
                if d > max_jump:
                    max_jump = d
        if max_jump > 0.045:
            c_pos = new_basis[vids].mean(axis=0)
            c_uv = query_uv_at(c_pos, float(aw_L[vids].mean()), float(aw_R[vids].mean()))
            for li in lids:
                uv_lay.data[li].uv = c_uv
            seam_snapped += 1
        else:
            for li, uv_val in zip(lids, p_uvs):
                uv_lay.data[li].uv = uv_val
    print(f"  UV transfer complete (seam_snapped={seam_snapped} polys)")

    # Sync second UV layer ('Cat • unik') if present so shader nodes reading either UV work cleanly
    for uvl in me.uv_layers:
        if uvl != uv_lay:
            for poly in me.polygons:
                for li in poly.loop_indices:
                    uvl.data[li].uv = uv_lay.data[li].uv

    me.update()

    # Save updated cat .blend
    out_blend = out_dir / f"{cap}.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))

    # Export GLB
    out_glb = out_dir / f"{cid}_showcase.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(out_glb),
        export_animations=False,
        export_apply=False,
        export_morph=True,
        export_morph_normal=True,
        export_skins=True,
        export_try_sparse_sk=True,
    )

    # Apply bilateral fit_normals + seams armpit & forearm normal smoothing scaled to this cat!
    neutral = np.array([v.co[:] for v in me.vertices], dtype=np.float64)
    edges = np.array([e.vertices[:] for e in me.edges])
    ea, eb = edges.ravel(), edges[:, ::-1].ravel()
    deg = np.maximum(1, np.bincount(eb, minlength=n_verts))[:, None]

    W = np.zeros((n_verts, len(new_body.vertex_groups)), dtype=np.float64)
    for v in me.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    arm = W[:, [g.index for g in new_body.vertex_groups if g.name.startswith(
        ("UpperArm", "Forearm", "Hand", "Finger"))]].sum(axis=1)

    def relax_n(pos, region, steps):
        pos = pos.copy()
        for _ in range(steps):
            avg = np.zeros_like(pos)
            for k in range(3):
                avg[:, k] = np.bincount(eb, weights=pos[ea, k], minlength=len(pos))
            pos += 0.48 * region[:, None] * (avg / deg - pos)
        return pos

    def calc_normals(pos):
        me.calc_loop_triangles()
        tri = np.array([t.vertices[:] for t in me.loop_triangles])
        i, j, k = tri.T
        face = np.cross(pos[j] - pos[i], pos[k] - pos[i])
        n = np.zeros_like(pos)
        for corner in tri.T:
            np.add.at(n, corner, face)
        return unit(relax_n(unit(n), np.ones(len(n)), 12))

    # Evaluate raised palm pose for fit_normals
    for sign, side in zip([1, -1], "LR"):
        for name, axis, angle, roll in [
            ("UpperArm", (.239, .133, -.962), 1.11, 0),
            ("Forearm", (.816, .365, -.449), .85, -.62),
            ("Hand", (.926, .04, -.377), .22, -.48)
        ]:
            bone = rig.pose.bones[name + "." + side]
            axis_v = Vector((sign * axis[0], *axis[1:])).normalized()
            bone.rotation_quaternion = Quaternion(axis_v, sign * angle) @ Quaternion((0, 1, 0), sign * roll)
        keys["Buka." + side].value = 1.0
    bpy.context.view_layer.update()

    ev = new_body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    final = np.array([v.co[:] for v in ev.data.vertices], dtype=np.float64)
    # Map X accurately into Popo shoulder-anchored coordinates so fit_normals never smudges slim/chubby biceps!
    def to_popo_ax(x_arr):
        abx = np.abs(x_arr)
        return np.where(abx <= cat_uL[0], abx * (popo_uL_head[0] / max(cat_uL[0], 0.1)),
                        popo_uL_head[0] + (abx - cat_uL[0]) / max(arm_scale, 0.5))

    ax = to_popo_ax(final[:, 0])
    nx_norm = to_popo_ax(neutral[:, 0])
    s_sign = np.sign(neutral[:, 0])

    linear = np.zeros((n_verts, 3, 3))
    for g in new_body.vertex_groups:
        if g.name not in rig.pose.bones:
            continue
        bone = rig.pose.bones[g.name]
        mat = bone.matrix @ bone.bone.matrix_local.inverted()
        linear += W[:, g.index, None, None] * np.array(mat)[:3, :3]

    for side in "LR":
        keys["Buka." + side].value = 0.0
        for name in ("UpperArm", "Forearm", "Hand"):
            rig.pose.bones[name + "." + side].rotation_quaternion.identity()
    bpy.context.view_layer.update()

    buf = bytearray(out_glb.read_bytes())
    header_size = struct.unpack_from("<I", buf, 12)[0]
    gltf = json.loads(buf[20:20 + header_size])
    prim_mesh = next(p for p in gltf["meshes"] if "Buka.L" in p.get("extras", {}).get("targetNames", []))
    prim, = prim_mesh["primitives"]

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
        return (attr(ind, {5121: "u1", 5123: "<u2", 5125: "<u4"}[ind["componentType"]], (sp["count"],)),
                attr(sp["values"], "<f4", (sp["count"], 3)))

    _, positions = fetch(prim["attributes"]["POSITION"])
    _, base_normal = fetch(prim["attributes"]["NORMAL"])
    tree = KDTree(n_verts)
    for i, vec in enumerate(neutral):
        tree.insert(vec, i)
    tree.balance()
    ids = np.array([tree.find((u, -w, v))[1] for u, v, w in positions])

    def gl(v):
        return v[ids][:, [0, 2, 1]] * [1, 1, -1]

    mask = (ramp((arm - .03) / .32) * ramp((1.105 - ax) / .122))[ids, None]
    normal = calc_normals(final)
    fx, fy, fz = final.T
    station = to_popo_ax(fx)
    h = np.clip(station - .756, 0, .32)
    slope = -.22 + 3.2 * h
    vertical = fz - (1.436 - .22 * (station - .756) + 1.60 * h * h)
    side_n = unit(np.column_stack((-np.sign(fx) * slope * vertical, fy + .115, vertical)))
    factor = (ramp((station - .43) / .176) * ramp((1.09 - station) / .14))[:, None]
    normal = unit(normal * (1 - factor) + side_n * factor)

    zone = (ramp((ax - .135) / .161) * ramp((.74 - ax) / .15) *
            ramp((final[:, 2] - .91) / .245) * ramp((1.82 - final[:, 2]) / .164))
    mask = np.maximum(mask, zone[ids, None])
    base_n = calc_normals(neutral)
    base_n = unit(relax_n(base_n, zone, 65))
    _, ny, nz = neutral.T
    crease = (ramp((nx_norm - .323) / .10) * ramp((.60 - nx_norm) / .105) *
              ramp((nz - 1.068) / .119) * ramp((1.395 - nz) / .124) *
              ramp((.196 - np.abs(ny + .135)) / .104))[:, None]
    mask = np.maximum(mask, crease[ids])
    zone = np.maximum(zone, crease[:, 0])
    depth = (ny + .11) / .117
    down = unit(np.column_stack((-.38 * s_sign, depth, -.43 * np.ones_like(s_sign))))
    base_n = unit(base_n * (1 - crease) + down * crease)
    forearm_zone = (ramp((arm - 0.5) / 0.35) * ramp((nz - 0.87) / 0.05) * ramp((1.21 - nz) / 0.06))
    # Also smoothly relax base normals across neck/shoulder & hip/groin so lighting is silky smooth!
    smooth_norm_zone = np.maximum(forearm_zone, smooth_w)
    base_n = unit(relax_n(base_n, smooth_norm_zone, 28))
    zone = np.maximum(zone, smooth_norm_zone)
    base_normal[:] = unit(base_normal * (1 - zone[ids, None]) + gl(base_n) * zone[ids, None])
    normal = unit(relax_n(normal, zone, 85))
    up = unit(np.column_stack((.04 * s_sign, depth, -.73 * np.ones_like(s_sign))))
    normal = unit(normal * (1 - crease) + up * crease)

    local_n = unit(np.linalg.solve(linear, normal[:, :, None])[:, :, 0])
    axilla = []
    for name, morph in zip(prim_mesh["extras"]["targetNames"], prim["targets"]):
        if "NORMAL" not in morph:
            continue
        ii, delta_n = fetch(morph["NORMAL"])
        mix = mask[ii]
        delta_n *= 1 - mix
        if name.startswith("SpriteAxilla"):
            axilla.append((name, morph))

    binary = buf[28 + header_size:]
    for name, morph in axilla:
        sign = 1 if name.endswith(".L") else -1
        correction = (gl(local_n) - base_normal) * mask * (sign * positions[:, :1] > 0)
        payload = correction.astype("<f4").tobytes()
        gltf["accessors"][morph["NORMAL"]] = dict(
            bufferView=len(gltf["bufferViews"]),
            componentType=5126,
            count=len(positions),
            type="VEC3",
        )
        gltf["bufferViews"].append(dict(
            buffer=0,
            byteOffset=len(binary),
            byteLength=len(payload),
            target=34962,
        ))
        binary.extend(payload)

    gltf["buffers"][0]["byteLength"] = len(binary)
    doc = json.dumps(gltf, separators=(",", ":")).encode()
    doc += b" " * (-len(doc) % 4)
    out_buf = struct.pack("<4sIII4s", b"glTF", 2, 28 + len(doc) + len(binary), len(doc), b"JSON")
    out_buf += doc + struct.pack("<I4s", len(binary), b"BIN\x00") + binary
    out_glb.write_bytes(out_buf)

    # Write sprite.json for this cat (arm/axilla corrective targets on SM_Tubuh menyatu)
    sprite_json = {
        "version": 1,
        "targets": {
            "SpriteVolume.UpperArm.L": ["SM_Tubuh menyatu"],
            "SpriteVolume.Forearm.L": ["SM_Tubuh menyatu"],
            "SpriteVolume.Hand.L": ["SM_Tubuh menyatu"],
            "SpriteVolume.UpperArm.R": ["SM_Tubuh menyatu"],
            "SpriteVolume.Forearm.R": ["SM_Tubuh menyatu"],
            "SpriteVolume.Hand.R": ["SM_Tubuh menyatu"],
            "SpriteAxilla.L": ["SM_Tubuh menyatu"],
            "SpriteAxilla.R": ["SM_Tubuh menyatu"],
        },
        "joints": [
            {"bone": "UpperArm.L", "target": "SpriteVolume.UpperArm.L", "start": 0.55, "end": 1.75},
            {"bone": "Forearm.L", "target": "SpriteVolume.Forearm.L", "start": 0.04, "end": 1.0},
            {"bone": "Hand.L", "target": "SpriteVolume.Hand.L", "start": 0.24, "end": 1.35},
            {"bone": "UpperArm.R", "target": "SpriteVolume.UpperArm.R", "start": 0.55, "end": 1.75},
            {"bone": "Forearm.R", "target": "SpriteVolume.Forearm.R", "start": 0.04, "end": 1.0},
            {"bone": "Hand.R", "target": "SpriteVolume.Hand.R", "start": 0.24, "end": 1.35},
            {"bone": "UpperArm.L", "target": "SpriteAxilla.L", "start": 0.12, "end": 1.1, "swing": True},
            {"bone": "UpperArm.R", "target": "SpriteAxilla.R", "start": 0.12, "end": 1.1, "swing": True},
        ],
    }
    (out_dir / "sprite.json").write_text(json.dumps(sprite_json, indent=2) + "\n")
    print(f"  DONE {cid} ({out_rev}): {out_glb.name} ({len(out_buf):,} bytes), nodes={len(gltf['nodes'])}")


for cid in target_cats:
    transfer_to_cat(cid)
print("\nALL REQUESTED CATS TRANSFERRED SUCCESSFULLY!")
