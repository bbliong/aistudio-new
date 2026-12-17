"""Splice the articulated open paw from `shared/characters/halo-paw.json` directly into
`SM_Lengan.L` and `SM_Lengan.R` inside Blender master `.blend` files (`blender/characters/<cat>/<Cat>.blend`).

Preserves:
- All arm geometry above the wrist ring (`arm_z >= 0.894`) untouched.
- Manifold stitch to the 32-vertex wrist ring at `arm_z ≈ 0.895`.
- All 5 vertex groups (`Tinta`, `Hand.L/R`, `Forearm.L/R`, `UpperArm.L/R`, `Shoulder.L/R`).
- Both UV layers (`Popo UV`, `Cat • unik`) using each cat's frontal atlas coordinates.
- Both materials (`01 • Bulu | UV`, `02 • Kontur | UV`) and all 3 modifiers (`ARMATURE`, `SUBSURF`, `SOLIDIFY`).
- All 5 shape keys (`Santai`, `Kepal`, `Buka`, `Tunjuk`, `Genggam`) + all 4 `Hand.L/R` drivers.

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P blender/tools/halo_cats/upgrade_halo_paw.py -- --cats popo --check --render-qa --gpu
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import tempfile
import shutil
import subprocess
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
BLENDER_ROOT = THIS_DIR.parents[1]
REPO_ROOT = BLENDER_ROOT.parent
PAW_JSON = REPO_ROOT / "shared" / "characters" / "halo-paw.json"

ALL_HALO_CATS = [
    "popo",
    "cupi",
    "bambang",
    "belang",
    "bobol",
    "ido",
    "ireng",
    "pobi",
    "pobo",
    "poncat",
    "pontu",
]


def clamp01(x: float) -> float:
    return max(0.0, min(1.0, float(x)))


def upgrade_arm_object(arm, obj, paw: dict, side_str: str) -> dict:
    """Replace vertices below the wrist ring (`arm_z < 0.894`) with `halo-paw.json` geometry."""
    me = obj.data
    m = arm.matrix_world.inverted() @ obj.matrix_world
    m_inv = m.inverted()
    side = 1.0 if side_str == ".L" else -1.0

    # 1. Inspect original vertices, vertex groups, shape keys, and UV coords
    ordered_vg_names = [g.name for g in obj.vertex_groups]
    vg_names = {g.index: g.name for g in obj.vertex_groups}
    vg_by_name = {g.name: g.index for g in obj.vertex_groups}

    # Capture driver info BEFORE touching mesh/shape keys so we can verify/restore 100%
    orig_sk = me.shape_keys
    assert orig_sk is not None, f"{obj.name} missing shape_keys"
    key_names = [kb.name for kb in orig_sk.key_blocks]
    for req in ("Santai", "Kepal", "Buka", "Tunjuk", "Genggam"):
        assert req in key_names, f"{obj.name} missing shape key {req}"

    orig_uv_names = [uv.name for uv in me.uv_layers]
    assert len(orig_uv_names) >= 1, f"{obj.name} missing UV layer"

    # Extract original loop UVs per vertex (for vertices >= 0.894 we preserve per-loop UVs!)
    loop_uvs = []
    for uv_layer in me.uv_layers:
        loop_uvs.append([tuple(d.uv) for d in uv_layer.data])

    # Identify vertices to keep (arm_z >= 0.894) and the 32-vert wrist ring (|arm_z - 0.895| < 0.002)
    keep_indices = []
    remap = {}
    ring_raw = []
    arm_coords = []
    for v in me.vertices:
        aco = m @ v.co
        arm_coords.append(aco)
        if aco.z >= 0.894:
            if abs(aco.z - 0.895) < 0.002:
                ring_raw.append(v.index)
            remap[v.index] = len(keep_indices)
            keep_indices.append(v.index)

    assert len(ring_raw) == 32, f"{obj.name}: expected 32 wrist ring verts, got {len(ring_raw)}"

    # Map wrist ring indices 0..31 using the exact same angular parameterization as halo_paw.js
    # glTF: angle = atan2(side * X_g - 0.435, 0.185 - Z_g), and Y_b = -Z_g => 0.185 + Y_b
    rows = {}
    for vi in ring_raw:
        aco = arm_coords[vi]
        angle = math.atan2(side * aco.x - 0.435, 0.185 + aco.y)
        slot = (round(32.0 * angle / (2.0 * math.pi)) + 32) % 32
        rows[slot] = remap[vi]
    assert len(rows) == 32, f"{obj.name}: ring slot collision, only {len(rows)}/32 unique slots"

    # Find UV0 center u/v at wrist ring slot 0 (or wrist centroid) for seamless texture mapping
    v0_old = keep_indices[rows[0]]
    uv_ring_samples = [[] for _ in range(len(me.uv_layers))]
    for poly in me.polygons:
        for li in poly.loop_indices:
            if me.loops[li].vertex_index == v0_old:
                for uvi in range(len(me.uv_layers)):
                    uv_ring_samples[uvi].append(loop_uvs[uvi][li])
    uv0_center = uv_ring_samples[0][0] if uv_ring_samples[0] else (0.5, 0.8)
    uv1_center = uv_ring_samples[1][0] if len(uv_ring_samples) > 1 and uv_ring_samples[1] else None

    # Record per-vertex weights on kept vertices
    kept_weights = []
    for old_vi in keep_indices:
        v = me.vertices[old_vi]
        kept_weights.append({vg_names[g.group]: float(g.weight) for g in v.groups})

    # Record relative shape-key deltas on kept vertices
    basis_kb = orig_sk.key_blocks[0]
    kept_sk_deltas = {}
    for kb in orig_sk.key_blocks:
        if kb == basis_kb:
            continue
        kept_sk_deltas[kb.name] = [
            (kb.data[old_vi].co - basis_kb.data[old_vi].co).copy()
            for old_vi in keep_indices
        ]

    # Collect kept polygons (all corners in `remap`), preserving material_index & per-loop UVs
    kept_polys = []
    for poly in me.polygons:
        vs = [me.loops[li].vertex_index for li in poly.loop_indices]
        if all(vi in remap for vi in vs):
            kept_polys.append(
                {
                    "verts": [remap[vi] for vi in vs],
                    "mat": poly.material_index,
                    "smooth": poly.use_smooth,
                    "uvs": [
                        [loop_uvs[uvi][li] for li in poly.loop_indices]
                        for uvi in range(len(me.uv_layers))
                    ],
                }
            )

    # 2. Compute new paw positions, weights, UVs, and shape-key deltas
    paw_pts = paw["points"]
    paw_indices = paw["indices"]
    n_keep = len(keep_indices)
    n_paw = len(paw_pts)
    total_verts = n_keep + n_paw

    new_coords_local = [me.vertices[vi].co.copy() for vi in keep_indices]
    paw_weights = []
    paw_uvs_0 = []
    paw_uvs_1 = []
    paw_sk_deltas = {name: list(kept_sk_deltas[name]) for name in kept_sk_deltas}

    hand_vg = f"Hand{side_str}"
    fore_vg = f"Forearm{side_str}"

    def smoothstep(edge0: float, edge1: float, val: float) -> float:
        u = clamp01((val - edge0) / (edge1 - edge0))
        return u * u * (3.0 - 2.0 * u)

    def to_bl(dx_g: float, dy_g: float, dz_g: float) -> Vector:
        return Vector((side * dx_g, -dz_g, dy_g))

    for x, d, z in paw_pts:
        t = clamp01(d / 0.105)
        y_g = 0.875 - 0.94 * d
        lateral = x - 0.016 * t
        x_b = side * (0.433 + lateral)
        y_b = -(0.188 + 0.014 * t + z)
        z_b = y_g

        local_co = m_inv @ Vector((x_b, y_b, z_b))
        new_coords_local.append(local_co)

        # Clean cartoon Tinta outline: full 1.0 at wrist, crisp 0.78 on silhouette/back/tips,
        # suppressed smoothly (~0.14) inside concave inner-palm & wrist-palm pockets so Solidify never smudges the palm.
        palm_valley = (
            smoothstep(0.005, 0.045, z)
            * (1.0 - smoothstep(0.085, 0.130, abs(x)))
            * smoothstep(0.020, 0.055, d)
            * (1.0 - smoothstep(0.175, 0.220, d))
        )
        tinta_w = (1.0 - 0.22 * smoothstep(0.03, 0.09, d)) * (1.0 - 0.82 * palm_valley)
        fore_w = 0.42 * (1.0 - clamp01(d / 0.055))
        paw_weights.append({"Tinta": tinta_w, fore_vg: fore_w, hand_vg: 1.0 - fore_w})

        # UVs: front-atlas mapping (side * lateral outward in U, downward in V)
        u0 = uv0_center[0] + (side * lateral) / 5.12
        v0 = uv0_center[1] - (0.895 - z_b) / 5.12
        paw_uvs_0.append((u0, v0))
        if uv1_center is not None:
            paw_uvs_1.append((0.0, 0.0))

        # Per-finger masks in local (x<0 inward thumb .. x>0 outward pinky, d=0..0.25)
        w_thumb = (1.0 - smoothstep(-0.115, -0.065, x)) * smoothstep(0.065, 0.125, d)
        w_fingers = smoothstep(-0.095, -0.055, x)
        w_index = smoothstep(-0.095, -0.055, x) * (1.0 - smoothstep(-0.015, 0.015, x))
        w_mid_pinky = smoothstep(-0.025, 0.015, x)
        w_middle = w_mid_pinky * (1.0 - smoothstep(0.055, 0.105, x))
        w_pinky = smoothstep(0.055, 0.105, x)

        # Volume-preserving rigid X-axis hinge rotation around knuckle (d_k = 0.125, z_k = 0)
        v_d = max(0.0, d - 0.125)
        v_z = z
        curl_t = smoothstep(0.08, 0.155, d)
        tip_t = smoothstep(0.11, 0.24, d)

        def finger_curl(theta_max: float, mask: float) -> tuple[float, float, float]:
            th = theta_max * curl_t * mask
            s, c = math.sin(th), math.cos(th)
            dx = -0.10 * x * curl_t * mask
            dy = v_d * (1.0 - c) + v_z * s
            dz = v_d * s + v_z * (c - 1.0)
            return dx, dy, dz

        # Buka: clear finger spread + extension, thumb fanned inward.
        # Spread is wide enough that gaps between lobes survive at normal
        # showcase size (mirrored in rig-gambar/engine/halo_paw.js).
        fan = smoothstep(0.07, 0.17, d)
        buka_dx = ((-0.046 * w_thumb - 0.030 * w_index + 0.010 * w_middle
                    + 0.044 * w_pinky) * fan + 0.010 * x * t)
        buka_dy = -0.015 * tip_t * (w_fingers + 0.4 * w_thumb)
        buka_dz = -0.006 * curl_t * w_fingers
        paw_sk_deltas["Buka"].append(to_bl(buka_dx, buka_dy, buka_dz))

        # Kepal: 4 plump fingers curled smoothly (~72 deg) + thumb tucked cleanly across front
        k_dx, k_dy, k_dz = finger_curl(1.25, w_fingers)
        paw_sk_deltas["Kepal"].append(
            to_bl(
                k_dx + 0.072 * w_thumb,
                k_dy + 0.012 * w_thumb,
                k_dz + 0.052 * w_thumb,
            )
        )

        # Genggam: ~52 deg plump C-grip around held object + opposed thumb
        g_dx, g_dy, g_dz = finger_curl(0.90, w_fingers)
        paw_sk_deltas["Genggam"].append(
            to_bl(
                g_dx + 0.048 * w_thumb,
                g_dy + 0.008 * w_thumb,
                g_dz + 0.050 * w_thumb,
            )
        )

        # Tunjuk: Index extended straight & cleanly, Middle/Pinky curled roundly, Thumb tucked
        t_dx, t_dy, t_dz = finger_curl(1.22, w_mid_pinky)
        paw_sk_deltas["Tunjuk"].append(
            to_bl(
                t_dx + 0.062 * w_thumb - 0.008 * w_index * curl_t,
                t_dy + 0.010 * w_thumb - 0.022 * w_index * tip_t,
                t_dz + 0.044 * w_thumb + 0.005 * w_index * curl_t,
            )
        )

    def map_paw_idx(i: int) -> int:
        return rows[i] if i < 32 else (n_keep + i - 32)

    paw_tris = []
    for i in range(0, len(paw_indices), 3):
        a = map_paw_idx(paw_indices[i])
        b = map_paw_idx(paw_indices[i + 1])
        c = map_paw_idx(paw_indices[i + 2])
        if len({a, b, c}) < 3:
            continue
        if side > 0:
            paw_tris.append((a, b, c))
        else:
            paw_tris.append((a, c, b))

    # 3. Rebuild mesh geometry cleanly in place (keeping same Mesh datablock & materials, or replacing geometry)
    # Capture driver expressions before removing shape keys
    saved_drivers = []
    if orig_sk.animation_data:
        for fcu in orig_sk.animation_data.drivers:
            drv = fcu.driver
            vars_info = []
            for var in drv.variables:
                t0 = var.targets[0]
                vars_info.append((var.name, t0.id, t0.data_path))
            saved_drivers.append((fcu.data_path, drv.type, drv.expression, vars_info))

    # Remove old shape keys so from_pydata works cleanly
    for kb in reversed(list(orig_sk.key_blocks)):
        obj.shape_key_remove(kb)

    all_faces = [p["verts"] for p in kept_polys] + [list(t) for t in paw_tris]
    me.clear_geometry()
    me.from_pydata(new_coords_local, [], all_faces)
    me.update(calc_edges=True)

    # Restore material_index, smooth shading, and UV layers
    uv_layers = []
    for uname in orig_uv_names:
        uv_layers.append(me.uv_layers.get(uname) or me.uv_layers.new(name=uname))

    for pi, pinfo in enumerate(kept_polys):
        poly = me.polygons[pi]
        poly.material_index = pinfo["mat"]
        poly.use_smooth = pinfo["smooth"]
        for uvi in range(len(uv_layers)):
            for li_off, li in enumerate(poly.loop_indices):
                uv_layers[uvi].data[li].uv = pinfo["uvs"][uvi][li_off]

    n_kept_polys = len(kept_polys)
    for pj in range(len(paw_tris)):
        poly = me.polygons[n_kept_polys + pj]
        poly.material_index = 0
        poly.use_smooth = True
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            if vi < n_keep:
                # Ring vertex: reuse UV from wrist
                uv_layers[0].data[li].uv = uv0_center
                if len(uv_layers) > 1 and uv1_center is not None:
                    uv_layers[1].data[li].uv = uv1_center
            else:
                pi_paw = vi - n_keep
                uv_layers[0].data[li].uv = paw_uvs_0[pi_paw]
                if len(uv_layers) > 1 and uv1_center is not None:
                    uv_layers[1].data[li].uv = paw_uvs_1[pi_paw]

    # Fix normals on the new paw faces so they point strictly outward (important for SOLIDIFY!)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    # Select only paw faces & recalc normals consistently with kept arm faces
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()

    # Recreate any vertex groups dropped by clear_geometry()/bmesh.to_mesh() in original order
    for gname in ordered_vg_names:
        if gname not in obj.vertex_groups:
            obj.vertex_groups.new(name=gname)
    vg_by_name = {g.name: g.index for g in obj.vertex_groups}

    # Clear & reassign all vertex weights across all vertex groups
    for vg in obj.vertex_groups:
        vg.remove(list(range(total_verts)))

    for vi, wmap in enumerate(kept_weights):
        for gname, w in wmap.items():
            if gname in vg_by_name and w > 0.0:
                obj.vertex_groups[gname].add([vi], w, "REPLACE")

    for k, wmap in enumerate(paw_weights):
        vi = n_keep + k
        for gname, w in wmap.items():
            if gname in vg_by_name and w > 0.0:
                obj.vertex_groups[gname].add([vi], w, "REPLACE")

    # Recreate Basis + all 4 pose shape keys & restore exact drivers
    obj.shape_key_add(name="Santai", from_mix=False)
    sk_new = me.shape_keys
    sk_new.use_relative = True
    basis_new = sk_new.key_blocks["Santai"]
    for name in ("Kepal", "Buka", "Tunjuk", "Genggam"):
        kb = obj.shape_key_add(name=name, from_mix=False)
        deltas = paw_sk_deltas[name]
        for vi in range(total_verts):
            kb.data[vi].co = basis_new.data[vi].co + deltas[vi]

    # Restore drivers (matching exact original expressions & targets)
    if saved_drivers:
        for data_path, drv_type, expr, vars_info in saved_drivers:
            # Extract key_block name
            kname = data_path.split('"')[1]
            kb = sk_new.key_blocks[kname]
            fcu = kb.driver_add("value")
            drv = fcu.driver
            drv.type = drv_type
            drv.expression = expr
            for vname, tid, tpath in vars_info:
                var = drv.variables.new()
                var.name = vname
                var.targets[0].id = tid
                var.targets[0].data_path = tpath
    else:
        # Fallback if no drivers existed: attach canonical Hand.L/R drivers
        for kname in ("Kepal", "Buka", "Tunjuk", "Genggam"):
            kb = sk_new.key_blocks[kname]
            fcu = kb.driver_add("value")
            drv = fcu.driver
            drv.type = "SCRIPTED"
            low = kname.lower()
            drv.expression = f"{low}/max(1,kepal+buka+tunjuk+genggam)"
            for pname in ("Kepal", "Buka", "Tunjuk", "Genggam"):
                var = drv.variables.new()
                var.name = pname.lower()
                var.targets[0].id = arm
                var.targets[0].data_path = f'pose.bones["Hand{side_str}"]["{pname}"]'

    # Note: Disable SUBSURF on triangulated scan paw or check? Leave SUBSURF on for first Popo test so we see if it's crisp or needs adjustment.
    obj["halo_paw_baked"] = True
    me.update()
    return {"verts": total_verts, "faces": len(me.polygons), "pawVerts": n_paw, "drivers": len(saved_drivers)}


def upgrade_cat(cat_id: str, paw: dict, force: bool = False) -> dict:
    cap = cat_id.capitalize()
    blend_path = BLENDER_ROOT / "characters" / cat_id / f"{cap}.blend"
    assert blend_path.is_file(), f"Missing {blend_path}"

    bpy.ops.wm.open_mainfile(filepath=str(blend_path))
    arm = bpy.data.objects.get(f"ARM_{cap}") or next(o for o in bpy.data.objects if o.type == "ARMATURE")

    # Reset armature to rest pose so world_matrix transforms are clean
    if arm.animation_data:
        arm.animation_data.use_nla = False
        arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
        for k in list(pb.keys()):
            if isinstance(pb[k], float):
                pb[k] = 0.0
    bpy.context.view_layer.update()

    # Already-baked cats are skipped unless --force re-bakes them from the
    # current halo-paw.json. Re-baking is safe: upgrade_arm_object keeps
    # everything above the wrist ring and splices the paw in again.
    l_obj = bpy.data.objects["SM_Lengan.L"]
    if l_obj.get("halo_paw_baked") and not force:
        print(f"[skip] {cat_id}: SM_Lengan already has halo_paw_baked=True (use --force to re-bake)", flush=True)
        return check_cat(cat_id, already_open=True)

    stats = {}
    for side_str in (".L", ".R"):
        obj = bpy.data.objects[f"SM_Lengan{side_str}"]
        stats[side_str] = upgrade_arm_object(arm, obj, paw, side_str)

    # Restore NLA & default frame 1
    if arm.animation_data:
        arm.animation_data.use_nla = True
    bpy.context.scene.frame_set(1)
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    print(f"[upgrade] {cat_id:8s} -> {blend_path.name} ({blend_path.stat().st_size/1024/1024:.2f} MB) | L={stats['.L']} | R={stats['.R']}", flush=True)
    return check_cat(cat_id, already_open=False)


def check_cat(cat_id: str, already_open: bool = False) -> dict:
    cap = cat_id.capitalize()
    blend_path = BLENDER_ROOT / "characters" / cat_id / f"{cap}.blend"
    if not already_open:
        bpy.ops.wm.open_mainfile(filepath=str(blend_path))
    arm = bpy.data.objects.get(f"ARM_{cap}") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
    sc = bpy.context.scene

    for side_str in (".L", ".R"):
        obj = bpy.data.objects[f"SM_Lengan{side_str}"]
        me = obj.data
        assert obj.get("halo_paw_baked"), f"{cat_id} SM_Lengan{side_str} missing halo_paw_baked"
        assert len(me.vertices) >= 680, f"{cat_id} SM_Lengan{side_str} vertex count {len(me.vertices)} too low"
        sk = me.shape_keys
        assert sk is not None
        knames = [k.name for k in sk.key_blocks]
        assert knames == ["Santai", "Kepal", "Buka", "Tunjuk", "Genggam"], f"Unexpected shape keys: {knames}"
        assert sk.animation_data and len(sk.animation_data.drivers) == 4, f"{cat_id} SM_Lengan{side_str} missing 4 drivers"
        # Verify all vertices have skin weights (Hand or Forearm or UpperArm or Shoulder) > 0.99
        vg_names = {g.index: g.name for g in obj.vertex_groups}
        for v in me.vertices:
            deform_w = sum(g.weight for g in v.groups if vg_names[g.group] != "Tinta")
            assert deform_w > 0.98, f"{cat_id} SM_Lengan{side_str} v{v.index} missing deform weight ({deform_w})"
        # Check UV finiteness
        for uv_l in me.uv_layers:
            for d in uv_l.data:
                assert math.isfinite(d.uv[0]) and math.isfinite(d.uv[1])

    # Verify packed textures
    unp = [i.name for i in bpy.data.images if i.source == "FILE" and i.packed_file is None]
    assert not unp, f"{cat_id} unpacked textures: {unp}"

    # Verify Cupi heterochromia preserved
    if cat_id == "cupi":
        ml = bpy.data.objects["SM_Mata.L"].data.materials[0]
        mr = bpy.data.objects["SM_Mata.R"].data.materials[0]
        assert ml.name != mr.name, "Cupi heterochromia lost!"

    # Verify all 4 hand pose drivers drive nonzero shape keys
    ad = arm.animation_data
    was_nla = ad.use_nla if ad else False
    if ad:
        ad.use_nla = False
    for pname in ("Kepal", "Buka", "Tunjuk", "Genggam"):
        for s in ("Hand.L", "Hand.R"):
            for k in ("Kepal", "Buka", "Tunjuk", "Genggam"):
                arm.pose.bones[s][k] = 1.0 if k == pname else 0.0
        sc.frame_set(1)
        arm.update_tag()
        bpy.context.view_layer.update()
        deps = bpy.context.evaluated_depsgraph_get()
        for side_str in (".L", ".R"):
            oe = bpy.data.objects[f"SM_Lengan{side_str}"].evaluated_get(deps)
            kb = oe.data.shape_keys.key_blocks[pname]
            assert abs(kb.value - 1.0) < 1e-4, f"{cat_id} {side_str} driver {pname} evaluated to {kb.value}"
    for s in ("Hand.L", "Hand.R"):
        for k in ("Kepal", "Buka", "Tunjuk", "Genggam"):
            arm.pose.bones[s][k] = 0.0
    if ad:
        ad.use_nla = was_nla

    print(f"[check] PASS {cat_id:8s} (L/R verts={len(bpy.data.objects['SM_Lengan.L'].data.vertices)}, 4 drivers OK, packed OK)", flush=True)
    return {"cat": cat_id, "verts": len(bpy.data.objects["SM_Lengan.L"].data.vertices)}


def render_popo_qa(out_dir: Path, use_gpu: bool):
    """Render 5x2 contact sheet (5 hand poses x [Front | 3/4 View]) for Popo close-up paw inspection."""
    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(BLENDER_ROOT / "characters" / "popo" / "Popo.blend"))
    sc = bpy.context.scene
    arm = bpy.data.objects["ARM_Popo"]
    arm.animation_data.use_nla = False
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
        for k in list(pb.keys()):
            if isinstance(pb[k], float):
                pb[k] = 0.0
    # Slightly raise arms forward-outward so palms/fingers are clearly readable against neutral bg
    arm.pose.bones["UpperArm.L"].rotation_euler = (0.0, 0.0, math.radians(-18.0))
    arm.pose.bones["UpperArm.R"].rotation_euler = (0.0, 0.0, math.radians(18.0))
    arm.pose.bones["Forearm.L"].rotation_euler = (math.radians(-28.0), 0.0, 0.0)
    arm.pose.bones["Forearm.R"].rotation_euler = (math.radians(-28.0), 0.0, 0.0)

    sc.render.engine = "CYCLES"
    sc.cycles.samples = 8
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.render.resolution_x = 480
    sc.render.resolution_y = 360
    sc.render.resolution_percentage = 100
    if sc.world and sc.world.use_nodes:
        bg = sc.world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs["Color"].default_value = (0.85, 0.91, 0.88, 1.0)
    if use_gpu:
        pref = bpy.context.preferences.addons["cycles"].preferences
        for dtype in ("OPTIX", "CUDA"):
            try:
                pref.compute_device_type = dtype
                pref.refresh_devices()
                if any(d.type == dtype for d in pref.devices):
                    for d in pref.devices:
                        d.use = (d.type == dtype)
                    sc.cycles.device = "GPU"
                    break
            except Exception:
                pass

    cam_data = bpy.data.cameras.new("PawQA_Cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 1.65
    cam = bpy.data.objects.new("PawQA_Cam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam

    work = Path(tempfile.mkdtemp(prefix="paw_qa_"))
    try:
        tiles = []
        for pose in ("Santai", "Buka", "Kepal", "Tunjuk", "Genggam"):
            for s in ("Hand.L", "Hand.R"):
                for k in ("Kepal", "Buka", "Tunjuk", "Genggam"):
                    arm.pose.bones[s][k] = 1.0 if k == pose else 0.0
            for vtag, yaw_deg in (("Depan", 0.0), ("3/4", 34.0)):
                rad = math.radians(yaw_deg)
                dist = 6.0
                target = Vector((0.0, 0.0, 0.72))
                cam.location = target + Vector((dist * math.sin(rad), -dist * math.cos(rad), 0.12))
                cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
                sc.frame_set(1)
                arm.update_tag()
                bpy.context.view_layer.update()
                png = work / f"{pose}_{vtag.replace('/', '')}.png"
                sc.render.filepath = str(png)
                bpy.ops.render.render(write_still=True)
                tiles.append({"src": str(png), "label": f"{pose} ({vtag})"})

        # Compose 2x5 contact sheet via PowerShell System.Drawing on Windows
        ps1 = work / "sheet.ps1"
        mf = work / "sheet.json"
        out_png = out_dir / "popo_paw_qa.png"
        mf.write_text(json.dumps({"out": str(out_png), "tiles": tiles}), encoding="utf-8")
        ps1.write_text(
            r"""
param([string]$M)
Add-Type -AssemblyName System.Drawing
$d = [System.IO.File]::ReadAllText($M, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
$cols = 2; $tw = 480; $th = 360; $pad = 6; $hdr = 34; $cap = 22
$rows = [Math]::Ceiling($d.tiles.Count / $cols)
$bmp = New-Object System.Drawing.Bitmap(($cols*$tw+($cols+1)*$pad), ($hdr+$rows*($th+$cap+$pad)+$pad))
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(32,28,26))
$hf = New-Object System.Drawing.Font('Segoe UI', 16, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$cf = New-Object System.Drawing.Font('Segoe UI', 13, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$wb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$g.DrawString("Popo Blender Paw Upgrade - 5 Pose x (Depan | 3/4)", $hf, $wb, $pad, 7)
for ($i=0; $i -lt $d.tiles.Count; $i++) {
  $r = [Math]::Floor($i/$cols); $c = $i % $cols
  $x = $pad + $c*($tw+$pad); $y = $hdr + $r*($th+$cap+$pad)
  $im = [System.Drawing.Image]::FromFile($d.tiles[$i].src)
  $g.DrawImage($im, $x, $y, $tw, $th); $im.Dispose()
  $g.DrawString($d.tiles[$i].label, $cf, $wb, $x+4, $y+$th+3)
}
$g.Dispose(); $bmp.Save($d.out, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
""",
            encoding="utf-8",
        )
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps1), str(mf)], check=True)
        print(f"[qa] Wrote {out_png}", flush=True)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def render_all_cats_qa(out_dir: Path, use_gpu: bool):
    """Render a 4x3 QA sheet across all 11 Halo cats in Buka pose to confirm colors, outlines, and wrist joins."""
    out_dir.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix="all_paw_qa_"))
    try:
        tiles = []
        for cat_id in ALL_HALO_CATS:
            cap = cat_id.capitalize()
            bpy.ops.wm.open_mainfile(filepath=str(BLENDER_ROOT / "characters" / cat_id / f"{cap}.blend"))
            sc = bpy.context.scene
            arm = bpy.data.objects.get(f"ARM_{cap}") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
            scale = float(arm.parent.scale.z) if arm.parent else 1.0
            arm.animation_data.use_nla = False
            for pb in arm.pose.bones:
                pb.matrix_basis.identity()
                for k in list(pb.keys()):
                    if isinstance(pb[k], float):
                        pb[k] = 0.0
            arm.pose.bones["UpperArm.L"].rotation_euler = (0.0, 0.0, math.radians(-22.0))
            arm.pose.bones["UpperArm.R"].rotation_euler = (0.0, 0.0, math.radians(22.0))
            for s in ("Hand.L", "Hand.R"):
                arm.pose.bones[s]["Buka"] = 1.0

            sc.render.engine = "CYCLES"
            sc.cycles.samples = 6
            sc.cycles.use_denoising = False
            sc.cycles.max_bounces = 0
            sc.render.resolution_x = 420
            sc.render.resolution_y = 315
            sc.render.resolution_percentage = 100
            if sc.world and sc.world.use_nodes:
                bg = sc.world.node_tree.nodes.get("Background")
                if bg:
                    bg.inputs["Color"].default_value = (0.85, 0.91, 0.88, 1.0)
            if use_gpu:
                pref = bpy.context.preferences.addons["cycles"].preferences
                for dtype in ("OPTIX", "CUDA"):
                    try:
                        pref.compute_device_type = dtype
                        pref.refresh_devices()
                        if any(d.type == dtype for d in pref.devices):
                            for d in pref.devices:
                                d.use = (d.type == dtype)
                            sc.cycles.device = "GPU"
                            break
                    except Exception:
                        pass

            cam_data = bpy.data.cameras.new("AllPawQA")
            cam_data.type = "ORTHO"
            cam_data.ortho_scale = 2.6 * scale
            cam = bpy.data.objects.new("AllPawQA", cam_data)
            sc.collection.objects.link(cam)
            sc.camera = cam
            rad = math.radians(20.0)
            target = Vector((0.0, 0.0, 1.15 * scale))
            cam.location = target + Vector((8.0 * math.sin(rad), -8.0 * math.cos(rad), 0.25 * scale))
            cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
            sc.frame_set(1)
            arm.update_tag()
            bpy.context.view_layer.update()
            png = work / f"{cat_id}.png"
            sc.render.filepath = str(png)
            bpy.ops.render.render(write_still=True)
            tiles.append({"src": str(png), "label": f"{cap} ({scale:.2f}) · Buka"})

        ps1 = work / "sheet.ps1"
        mf = work / "sheet.json"
        out_png = out_dir / "all_cats_paw_qa.png"
        mf.write_text(json.dumps({"out": str(out_png), "tiles": tiles}), encoding="utf-8")
        ps1.write_text(
            r"""
param([string]$M)
Add-Type -AssemblyName System.Drawing
$d = [System.IO.File]::ReadAllText($M, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
$cols = 4; $tw = 420; $th = 315; $pad = 6; $hdr = 34; $cap = 22
$rows = [Math]::Ceiling($d.tiles.Count / $cols)
$bmp = New-Object System.Drawing.Bitmap(($cols*$tw+($cols+1)*$pad), ($hdr+$rows*($th+$cap+$pad)+$pad))
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.Clear([System.Drawing.Color]::FromArgb(32,28,26))
$hf = New-Object System.Drawing.Font('Segoe UI', 16, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$cf = New-Object System.Drawing.Font('Segoe UI', 13, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$wb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$g.DrawString("11 Kucing Halo - Blender Paw & Wrist Join QA (Pose Buka)", $hf, $wb, $pad, 7)
for ($i=0; $i -lt $d.tiles.Count; $i++) {
  $r = [Math]::Floor($i/$cols); $c = $i % $cols
  $x = $pad + $c*($tw+$pad); $y = $hdr + $r*($th+$cap+$pad)
  $im = [System.Drawing.Image]::FromFile($d.tiles[$i].src)
  $g.DrawImage($im, $x, $y, $tw, $th); $im.Dispose()
  $g.DrawString($d.tiles[$i].label, $cf, $wb, $x+4, $y+$th+3)
}
$g.Dispose(); $bmp.Save($d.out, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
""",
            encoding="utf-8",
        )
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps1), str(mf)], check=True)
        print(f"[qa] Wrote {out_png}", flush=True)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--cats", default="popo", help="Comma-separated cat IDs or 'all'")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--check-only", action="store_true")
    parser.add_argument("--render-qa", action="store_true")
    parser.add_argument("--render-all-qa", action="store_true")
    parser.add_argument("--gpu", action="store_true")
    parser.add_argument("--force", action="store_true",
                        help="Re-bake cats that already have halo_paw_baked=True")
    args = parser.parse_args(argv)

    cats = ALL_HALO_CATS if args.cats.strip().lower() == "all" else [c.strip().lower() for c in args.cats.split(",") if c.strip()]
    paw = json.loads(PAW_JSON.read_text(encoding="utf-8"))

    for cid in cats:
        if cid not in ALL_HALO_CATS:
            raise ValueError(f"Unknown Halo cat: {cid}")
        if args.check_only:
            check_cat(cid)
        else:
            upgrade_cat(cid, paw, force=args.force)

    qa_dir = BLENDER_ROOT / "out" / "paw_qa"
    if args.render_qa:
        render_popo_qa(qa_dir, args.gpu)
    if args.render_all_qa:
        render_all_cats_qa(qa_dir, args.gpu)


if __name__ == "__main__":
    main()
