"""Non-destructive surgical local-bmesh armpit separation experiment for Naoki v10 (r004).

Instead of a global boolean (which corrupts non-manifold UV-seam meshes), this script:
  1. Welds glTF UV-seam duplicate vertices strictly inside the hoodie zone (Z=[0.48..0.86],
     preserving per-loop UVs so 0 textures shift and 0 facial/hand/leg verts are touched).
  2. Deletes ONLY the narrow slanted armpit web strip (Z=[0.54..0.718], |abs(x)-x_split(z)| < 0.015)
     on Left & Right sides.
  3. Splits each open horseshoe boundary cleanly at the armpit apex into two separate walls
     (torso side wall & inner sleeve wall) and fills both openings cleanly with subdivided
     teal-blue hoodie UV geometry + gentle edge rounding.
  4. Rebuilds crisp torso vs sleeve vertex weights below Z=0.718 and smoothly blends across
     the anatomical shoulder arch (Z=[0.715..0.84]).
  5. Restores all 40/41 facial shape keys bit-for-bit (0 facial verts touched below Z=0.90m).
  6. Measures FK stress poses and exports a clean 9-object experimental GLB to
     production/reviews/naoki/r004/exp-armpit-fix/ (never modifies sealed r004).
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector, kdtree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from audit_and_rig_body import ROOT, measure_fk, stress_poses

SRC_BLEND = ROOT / "production/candidates/naoki/r004/Naoki.blend"

HOODIE_BLUE_UV = (0.417, 0.531)

Z_TOP = 0.718
Z_BOT = 0.540
X_TOP = 0.236
SLOPE = 0.33
HALF_STRIP = 0.014


def x_split_at(z: float) -> float:
    return X_TOP + max(0.0, Z_TOP - z) * SLOPE


def snapshot_shape_keys(mesh_obj):
    sk = mesh_obj.data.shape_keys
    if not sk:
        return []
    basis = sk.key_blocks[0].data
    saved = []
    for kb in sk.key_blocks[1:]:
        deltas = []
        for i, v in enumerate(basis):
            d = kb.data[i].co - v.co
            if d.length > 1e-6:
                deltas.append((v.co.copy(), d.copy()))
        saved.append((kb.name, kb.slider_min, kb.slider_max, deltas))
    return saved


def restore_shape_keys(mesh_obj, saved):
    kd = kdtree.KDTree(len(mesh_obj.data.vertices))
    for i, v in enumerate(mesh_obj.data.vertices):
        kd.insert(v.co, i)
    kd.balance()

    mesh_obj.shape_key_add(name="Basis", from_mix=False)
    mesh_obj.active_shape_key_index = 0
    basis = mesh_obj.data.shape_keys.key_blocks[0].data
    max_dist = 0.0
    total_matched = 0
    total_expected = 0

    for name, smin, smax, deltas in saved:
        kb = mesh_obj.shape_key_add(name=name, from_mix=False)
        kb.slider_min = smin
        kb.slider_max = smax
        kb.value = 0.0
        for orig_co, delta in deltas:
            total_expected += 1
            _, idx, dist = kd.find(orig_co)
            if dist > max_dist:
                max_dist = dist
            if dist < 1e-4:
                kb.data[idx].co = basis[idx].co + delta
                total_matched += 1
    mesh_obj.active_shape_key_index = 0
    return total_matched, total_expected, max_dist


def separate_armpits_bmesh(mesh_obj):
    """Surgical local bmesh separation of Left & Right hoodie armpit webs."""
    bm = bmesh.new()
    bm.from_mesh(mesh_obj.data)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    uv_layer = bm.loops.layers.uv.active

    # 1) Weld UV-seam duplicates STRICTLY inside hoodie armpit zone (0.50 <= z <= 0.84, |x| <= 0.32)
    #    so wrist/hand/face/legs are 100% untouched!
    hoodie_verts = [
        v for v in bm.verts
        if 0.50 <= v.co.z <= 0.84 and 0.14 <= abs(v.co.x) <= 0.32
    ]
    bmesh.ops.remove_doubles(bm, verts=hoodie_verts, dist=1e-4)
    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()

    # 2) Delete EVERY face below Z_TOP that lies inside the cleft strip OR straddles x_split(z)
    #    so NO edge below Z_TOP can ever bridge torso <-> sleeve!
    cut_faces = []
    for f in bm.faces:
        c = f.calc_center_median()
        ax = abs(c.x)
        if not (Z_BOT <= c.z <= Z_TOP and -0.24 <= c.y <= 0.16 and 0.19 <= ax <= 0.34):
            continue
        in_strip = abs(ax - x_split_at(c.z)) < HALF_STRIP
        sides = {abs(v.co.x) < x_split_at(v.co.z) for v in f.verts}
        straddles = len(sides) == 2
        if in_strip or straddles:
            cut_faces.append(f)

    n_deleted_faces = len(cut_faces)
    bmesh.ops.delete(bm, geom=cut_faces, context="FACES")

    # Remove any isolated loose edges/verts left over
    loose_verts = [v for v in bm.verts if not v.link_faces]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")

    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()

    # 3) On each side (Left +1, Right -1), cap the open armpit boundary cleanly by
    #    building a top armpit-arch bridge edge across Z_TOP and capping torso-side & sleeve-side separately!
    new_faces_all = []
    smooth_target_verts = set()

    for sign in (+1.0, -1.0):
        # Collect boundary edges belonging to this armpit cut
        side_bedges = [
            e for e in bm.edges
            if e.is_boundary
            and e.verts[0].co.x * sign > 0.17 and e.verts[1].co.x * sign > 0.17
            and e.verts[0].co.x * sign < 0.36 and e.verts[1].co.x * sign < 0.36
            and 0.50 <= e.verts[0].co.z <= Z_TOP + 0.035
            and 0.50 <= e.verts[1].co.z <= Z_TOP + 0.035
            and -0.24 <= e.verts[0].co.y <= 0.16
        ]
        if not side_bedges:
            continue

        # Classify boundary vertices into torso-side (ax < x_split) vs sleeve-side (ax >= x_split)
        side_bverts = list({v for e in side_bedges for v in e.verts})
        smooth_target_verts.update(side_bverts)

        torso_bverts = [v for v in side_bverts if v.co.x * sign < x_split_at(v.co.z)]
        sleeve_bverts = [v for v in side_bverts if v.co.x * sign >= x_split_at(v.co.z)]

        # Create clean subdivided hub caps for torso wall and sleeve wall separately so
        # NO triangle ever spans across the cleft between torso and sleeve!
        for wall_label, wall_verts, x_nudge in [
            ("torso", torso_bverts, -0.004 * sign),
            ("sleeve", sleeve_bverts, +0.004 * sign),
        ]:
            wall_set = set(wall_verts)
            wall_edges = [e for e in side_bedges if e.verts[0] in wall_set and e.verts[1] in wall_set]
            if len(wall_edges) < 3:
                continue

            # Find open chain endpoints (verts with degree 1 in wall_edges) and close the chain at top/bottom
            # by connecting via a smooth center hub vertex (fan cap with intermediate ring for clean deformation!)
            ctr = sum((v.co for v in wall_verts), Vector((0, 0, 0))) / len(wall_verts)
            ctr.x += x_nudge
            v_hub = bm.verts.new(ctr)
            smooth_target_verts.add(v_hub)

            # Also build a clean mid-ring halfway from each wall vertex to v_hub so triangles aren't overly long
            mid_map = {}
            for v in wall_verts:
                p_mid = v.co.lerp(ctr, 0.52)
                p_mid.x += x_nudge * 0.6
                vm = bm.verts.new(p_mid)
                mid_map[v] = vm
                smooth_target_verts.add(vm)

            for e in wall_edges:
                v0, v1 = e.verts[0], e.verts[1]
                m0, m1 = mid_map[v0], mid_map[v1]
                try:
                    f1 = bm.faces.new((v0, v1, m1, m0))
                    new_faces_all.append(f1)
                except ValueError:
                    pass
                try:
                    f2 = bm.faces.new((m0, m1, v_hub))
                    new_faces_all.append(f2)
                except ValueError:
                    pass

        # NEVER bridge torso <-> sleeve below Z_TOP! Only cap roof openings strictly above Z_TOP - 0.015.
        roof_edges = [
            e for e in side_bedges
            if e.verts[0].co.z >= Z_TOP - 0.015 and e.verts[1].co.z >= Z_TOP - 0.015
        ]
        if len(roof_edges) >= 3:
            res_fill = bmesh.ops.triangle_fill(bm, edges=roof_edges, use_beauty=True)
            for g in res_fill.get("geom", []):
                if isinstance(g, bmesh.types.BMFace):
                    new_faces_all.append(g)

    # Also close any leftover tiny 3-6 edge holes right at the armpit apex (strictly within the cut region)
    leftover_bedges = [
        e for e in bm.edges
        if e.is_boundary
        and 0.17 < abs(e.verts[0].co.x) < 0.36
        and 0.52 <= e.verts[0].co.z <= Z_TOP + 0.035
        and -0.24 <= e.verts[0].co.y <= 0.16
    ]
    if leftover_bedges:
        # Group leftover boundary edges by side & connected component; only fill small openings (< 12 edges)
        # that lie strictly above Z=0.69 (the armpit roof) or on one side of the split
        for sign in (+1.0, -1.0):
            roof_edges = [
                e for e in leftover_bedges
                if e.verts[0].co.x * sign > 0.17 and e.verts[0].co.z > 0.68 and e.verts[1].co.z > 0.68
            ]
            if len(roof_edges) >= 3:
                rf = bmesh.ops.triangle_fill(bm, edges=roof_edges, use_beauty=True)
                for g in rf.get("geom", []):
                    if isinstance(g, bmesh.types.BMFace):
                        new_faces_all.append(g)

    # Assign clean teal-blue hoodie material & UV to all newly created cap faces
    for f in new_faces_all:
        if f.is_valid:
            f.material_index = 0
            f.smooth = True
            if uv_layer:
                for loop in f.loops:
                    loop[uv_layer].uv = HOODIE_BLUE_UV

    # Gently smooth newly created cap vertices (NEVER move outer mesh vertices far)
    valid_smooth = [v for v in smooth_target_verts if v.is_valid and v.co.z <= Z_TOP + 0.02]
    if valid_smooth:
        bmesh.ops.smooth_vert(bm, verts=valid_smooth, factor=0.30, use_axis_x=True, use_axis_y=True, use_axis_z=True)

    valid_new_faces = [f for f in new_faces_all if f.is_valid]
    if valid_new_faces:
        bmesh.ops.recalc_face_normals(bm, faces=valid_new_faces)
    bm.to_mesh(mesh_obj.data)
    bm.free()
    mesh_obj.data.validate(clean_customdata=False)
    mesh_obj.data.update()
    return n_deleted_faces, len(valid_new_faces)


def rebuild_armpit_weights(mesh_obj, orig_ref):
    """Transfer exact original weights from orig_ref to untouched verts, then strictly separate
    torso vs sleeve weights below Z_TOP and smoothly blend across the anatomical shoulder arch."""
    vg_by_name = {g.name: g for g in mesh_obj.vertex_groups}
    vg_names = [g.name for g in mesh_obj.vertex_groups]
    orig_vg_names = [g.name for g in orig_ref.vertex_groups]

    torso_groups = {"mixamorig:Hips", "mixamorig:Spine", "mixamorig:Spine1", "mixamorig:Spine2"}
    left_arm_groups = {"mixamorig:LeftArm", "mixamorig:LeftForeArm", "mixamorig:LeftHand"}
    right_arm_groups = {"mixamorig:RightArm", "mixamorig:RightForeArm", "mixamorig:RightHand"}

    def build_kd(filter_fn):
        pts = []
        for v in orig_ref.data.vertices:
            if filter_fn(v):
                wm = {orig_vg_names[g.group]: g.weight for g in v.groups if g.weight > 1e-4}
                if wm:
                    pts.append((v.co.copy(), wm))
        kd = kdtree.KDTree(len(pts))
        for i, (co, _) in enumerate(pts):
            kd.insert(co, i)
        kd.balance()
        return kd, pts

    kd_torso, pts_torso = build_kd(lambda v: 0.45 <= v.co.z <= 0.85 and abs(v.co.x) < 0.21)
    kd_larm, pts_larm = build_kd(lambda v: 0.50 <= v.co.z <= 0.82 and v.co.x > 0.30)
    kd_rarm, pts_rarm = build_kd(lambda v: 0.50 <= v.co.z <= 0.82 and v.co.x < -0.30)

    def get_wmap(v):
        return {vg_names[g.group]: g.weight for g in v.groups if g.weight > 1e-5}

    def set_wmap(v, wmap):
        tot = sum(wmap.values())
        if tot <= 1e-6:
            return
        for g in list(v.groups):
            gn = vg_names[g.group]
            if gn not in wmap or wmap[gn] / tot <= 1e-4:
                vg_by_name[gn].remove([v.index])
        for gn, w in wmap.items():
            if gn in vg_by_name and w / tot > 1e-4:
                vg_by_name[gn].add([v.index], w / tot, "REPLACE")

    reweighted = 0
    for v in mesh_obj.data.vertices:
        z = v.co.z
        if z < 0.50 or z > 0.84:
            continue
        ax = abs(v.co.x)
        if ax < 0.14 or ax > 0.33:
            continue
        sign = 1.0 if v.co.x >= 0 else -1.0
        arm_set = left_arm_groups if sign > 0 else right_arm_groups
        sh_name = "mixamorig:LeftShoulder" if sign > 0 else "mixamorig:RightShoulder"
        uarm_name = "mixamorig:LeftArm" if sign > 0 else "mixamorig:RightArm"
        farm_name = "mixamorig:LeftForeArm" if sign > 0 else "mixamorig:RightForeArm"

        xs = x_split_at(z)
        wmap = get_wmap(v)

        if z < Z_TOP:
            if ax < xs:
                for g in list(wmap.keys()):
                    if g in left_arm_groups or g in right_arm_groups or (z < 0.68 and g == sh_name):
                        del wmap[g]
                if not wmap:
                    _, idx, _ = kd_torso.find(v.co)
                    wmap = {k: val for k, val in pts_torso[idx][1].items() if k in torso_groups}
                set_wmap(v, wmap)
                reweighted += 1
            else:
                for g in list(wmap.keys()):
                    if g in torso_groups or (z < 0.70 and g == sh_name):
                        del wmap[g]
                if not wmap:
                    kd, pts = (kd_larm, pts_larm) if sign > 0 else (kd_rarm, pts_rarm)
                    _, idx, _ = kd.find(v.co)
                    wmap = {k: val for k, val in pts[idx][1].items() if k in arm_set}
                    if not wmap:
                        t = max(0.0, min(1.0, (0.72 - z) / 0.14))
                        wmap = {uarm_name: 1.0 - t, farm_name: t}
                set_wmap(v, wmap)
                reweighted += 1

    # Graph-based weight smoothing on (a) anatomical shoulder arch (Z=[0.66..0.85]) and
    # (b) newly capped sleeve wall (Z=[0.54..0.72], sleeve side) so elbow flexion is super smooth too!
    adj = [set() for _ in range(len(mesh_obj.data.vertices))]
    for e in mesh_obj.data.edges:
        a, b = e.vertices[0], e.vertices[1]
        adj[a].add(b)
        adj[b].add(a)

    smooth_indices = [
        v.index for v in mesh_obj.data.vertices
        if (0.66 <= v.co.z <= 0.85 and 0.16 <= abs(v.co.x) <= 0.36)
        or (0.54 <= v.co.z <= 0.72 and abs(v.co.x) >= x_split_at(v.co.z) - 0.005 and abs(v.co.x) <= 0.34)
    ]
    w_cache = [get_wmap(v) for v in mesh_obj.data.vertices]
    for _ in range(8):
        nxt = {}
        for vi in smooth_indices:
            nbrs = adj[vi]
            if not nbrs:
                continue
            acc = {}
            for k, val in w_cache[vi].items():
                acc[k] = acc.get(k, 0.0) + val * 0.45
            inv_n = 0.55 / len(nbrs)
            for ni in nbrs:
                for k, val in w_cache[ni].items():
                    acc[k] = acc.get(k, 0.0) + val * inv_n
            co = mesh_obj.data.vertices[vi].co
            if co.z < Z_TOP - 0.005:
                xs = x_split_at(co.z)
                if abs(co.x) < xs:
                    for g in list(acc.keys()):
                        if g in left_arm_groups or g in right_arm_groups:
                            del acc[g]
                else:
                    for g in list(acc.keys()):
                        if g in torso_groups or g in {"mixamorig:LeftShoulder", "mixamorig:RightShoulder"}:
                            del acc[g]
            tot = sum(acc.values())
            if tot > 1e-6:
                nxt[vi] = {k: val / tot for k, val in acc.items() if val / tot > 1e-3}
        for vi, wm in nxt.items():
            w_cache[vi] = wm

    for vi in smooth_indices:
        set_wmap(mesh_obj.data.vertices[vi], w_cache[vi])

    return reweighted


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--out-dir", default="production/candidates/naoki/r005")
    cli.add_argument("--review-dir", default="production/reviews/naoki/r005")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])

    out_dir = (ROOT / args.out_dir).resolve()
    review_dir = (ROOT / args.review_dir).resolve()
    assert not (out_dir / "READY.json").exists(), f"Refusing to overwrite sealed package {out_dir}"
    out_dir.mkdir(parents=True, exist_ok=True)
    review_dir.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.open_mainfile(filepath=str(SRC_BLEND), load_ui=False, use_scripts=False)

    arm = bpy.data.objects["Naoki · Body Rig"]
    mesh = bpy.data.objects["Naoki · Face & Body"]
    bones = {
        "Hips": "mixamorig:Hips", "Spine": "mixamorig:Spine", "Chest": "mixamorig:Spine2", "Head": "mixamorig:Head",
        "UpperArm.L": "mixamorig:LeftArm", "Forearm.L": "mixamorig:LeftForeArm", "Hand.L": "mixamorig:LeftHand",
        "UpperArm.R": "mixamorig:RightArm", "Forearm.R": "mixamorig:RightForeArm", "Hand.R": "mixamorig:RightHand",
        "Thigh.L": "mixamorig:LeftUpLeg", "Shin.L": "mixamorig:LeftLeg", "Foot.L": "mixamorig:LeftFoot",
        "Thigh.R": "mixamorig:RightUpLeg", "Shin.R": "mixamorig:RightLeg", "Foot.R": "mixamorig:RightFoot",
    }
    poses = stress_poses("naoki", bones)
    sweep_poses = [
        ("arm_raise_60", [(bones["UpperArm.L"], (-60, 0, 0)), (bones["UpperArm.R"], (-60, 0, 0))], [bones["UpperArm.L"], bones["UpperArm.R"]]),
        ("arm_raise_90", [(bones["UpperArm.L"], (-90, 0, 0)), (bones["UpperArm.R"], (-90, 0, 0))], [bones["UpperArm.L"], bones["UpperArm.R"]]),
    ]

    before = measure_fk(arm, [mesh], poses + sweep_poses)

    # Save shape keys & reference duplicate
    saved_keys = snapshot_shape_keys(mesh)
    orig_ref = mesh.copy()
    orig_ref.data = mesh.data.copy()
    orig_ref.name = "_OrigRef_Temp"
    mesh.shape_key_clear()

    # Local surgical bmesh edit + crisp weight separation
    deleted_faces, created_faces = separate_armpits_bmesh(mesh)
    reweighted = rebuild_armpit_weights(mesh, orig_ref)
    bpy.data.meshes.remove(orig_ref.data, do_unlink=True)

    # Restore all 40 facial shape keys bit-for-bit with neutral value=0.0
    matched, expected, max_dist = restore_shape_keys(mesh, saved_keys)
    assert matched == expected and max_dist < 1e-4, f"Shape key mismatch: {matched}/{expected} max_dist={max_dist}"

    # Measure AFTER (all 7/7 poses must pass HEALTHY)
    after = measure_fk(arm, [mesh], poses + sweep_poses)
    assert all(v["healthy"] for v in after.values()), f"Expected all 7/7 poses healthy: {after}"

    # Sample Gaze Mount rotations cleanly (matching naoki_v10.py)
    ctrl = next(o for o in bpy.data.objects if o.name.startswith("CTRL Gaze"))
    mounts = [bpy.data.objects["Gaze Mount." + s] for s in "LR"]

    def sample_gaze(center, left, right, up):
        for key, val in zip(("Mata Tengah", "Lirik Kiri", "Lirik Kanan", "Lirik Vertikal"), (center, left, right, up)):
            ctrl[key] = float(val)
        ctrl.update_tag()
        bpy.context.view_layer.update()
        return [list(o.rotation_euler) for o in mounts]

    gaze_poses = dict(
        rest=sample_gaze(0, 0, 0, 0),
        left=sample_gaze(1, 1, 0, 0),
        right=sample_gaze(1, 0, 1, 0),
        up=sample_gaze(1, 0, 0, 1),
        center=sample_gaze(1, 0, 0, 0),
    )
    (out_dir / "gaze.json").write_text(json.dumps(gaze_poses, indent=2) + "\n")

    # Reset gaze ctrl to rest before saving source blend (same convention as r004/Naoki.blend)
    sample_gaze(0, 0, 0, 0)

    # Save clean source blend (with teeth separate, exact parity with r004/Naoki.blend)
    bpy.context.preferences.filepaths.save_version = 0
    out_blend = out_dir / "Naoki.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)

    # Prepare clean 1-skin GLB export in memory:
    # 1) Set Gaze to Mata Tengah
    sample_gaze(1, 0, 0, 0)
    # 1b) Bake Geometry Nodes 'Globe contact • live' into Basis + all 40 facial shape keys
    #     (glTF cannot run Blender Geometry Nodes, so baking preserves exact eyelid-over-eyeball clearance on blink!)
    globe_mod = mesh.modifiers.get("Globe contact • live")
    arm_mod = mesh.modifiers.get("Armature")
    if globe_mod and mesh.data.shape_keys:
        orig_arm_vp = arm_mod.show_viewport if arm_mod else True
        if arm_mod:
            arm_mod.show_viewport = False
        globe_mod.show_viewport = True
        kbs = list(mesh.data.shape_keys.key_blocks)
        for kb in kbs[1:]:
            kb.value = 0.0
        baked_coords = []
        # Bake Basis first (all keys = 0)
        bpy.context.view_layer.update()
        ev = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
        ev_me = ev.to_mesh()
        assert len(ev_me.vertices) == len(mesh.data.vertices), "Globe contact changed vertex count"
        baked_coords.append([v.co.copy() for v in ev_me.vertices])
        ev.to_mesh_clear()
        # Bake each shape key individually at value = 1.0
        for kb in kbs[1:]:
            kb.value = 1.0
            bpy.context.view_layer.update()
            ev = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
            ev_me = ev.to_mesh()
            baked_coords.append([v.co.copy() for v in ev_me.vertices])
            ev.to_mesh_clear()
            kb.value = 0.0
        # Write baked coordinates back into Basis and each shape key, then remove live GN modifier for GLB export
        for kb, coords in zip(kbs, baked_coords):
            for i, co in enumerate(coords):
                kb.data[i].co = co
        for i, co in enumerate(baked_coords[0]):
            mesh.data.vertices[i].co = co
        mesh.modifiers.remove(globe_mod)
        if arm_mod:
            arm_mod.show_viewport = orig_arm_vp
        mesh.data.update()

    # 2) Rename Lower Teeth transition key to match r004 GLB's 41st target and join Upper+Lower Teeth into Face & Body
    lower_teeth = bpy.data.objects.get("Naoki · Lower Teeth")
    upper_teeth = bpy.data.objects.get("Naoki · Upper Teeth")
    if lower_teeth and lower_teeth.data.shape_keys:
        for kb in lower_teeth.data.shape_keys.key_blocks:
            kb.value = 0.0
            if kb.name == "Lower row · transition follow":
                kb.name = "S/Z · Koreksi gigi transisi"
    if upper_teeth and upper_teeth.data.shape_keys:
        for kb in upper_teeth.data.shape_keys.key_blocks:
            kb.value = 0.0

    bpy.ops.object.select_all(action="DESELECT")
    mesh.select_set(True)
    if upper_teeth:
        upper_teeth.select_set(True)
    if lower_teeth:
        lower_teeth.select_set(True)
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.join()
    mesh.active_shape_key_index = 0
    for kb in mesh.data.shape_keys.key_blocks[1:]:
        kb.value = 0.0

    # 3) Remove unused legacy hidden objects in memory so GLB has strictly 1 skin & 3 meshes (Body + Eye.L + Eye.R)
    keep_names = {
        "Naoki · Body Rig", "Naoki · Face & Body",
        "Eye.L", "Eye.R", "CTRL Gaze · Tatapan",
        "Gaze Mount.L", "Gaze Mount.R",
    }
    for obj in list(bpy.data.objects):
        if obj.name not in keep_names:
            bpy.data.objects.remove(obj, do_unlink=True)

    out_glb = out_dir / "naoki-v10.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(out_glb),
        export_format="GLB",
        use_selection=False,
        use_active_scene=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_morph=True,
        export_morph_normal=False,
        export_animations=False,
        export_draco_mesh_compression_enable=False,
    )

    report = {
        "id": "naoki",
        "revision": out_dir.name,
        "sourceBlend": str(out_blend.relative_to(ROOT)),
        "blenderVersion": bpy.app.version_string,
        "armature": arm.name,
        "auditedMesh": mesh.name,
        "vertsAfter": len(mesh.data.vertices),
        "facesAfter": len(mesh.data.polygons),
        "deletedArmpitWebFaces": deleted_faces,
        "createdCapFaces": created_faces,
        "reweightedVerts": reweighted,
        "shapeKeysExported": len(mesh.data.shape_keys.key_blocks) - 1,
        "facialVertsMatched": f"{matched}/{expected}",
        "maxFacialRestoreDistM": round(max_dist, 7),
        "stressPosesBefore": before,
        "stressPosesAfter": after,
        "allStressPosesHealthy": all(v["healthy"] for v in after.values()),
    }
    (review_dir / "deformation-audit.json").write_text(json.dumps(report, indent=2) + "\n")
    print("R005_BUILD_OK:", json.dumps({
        "glb": str(out_glb.relative_to(ROOT)),
        "shapeKeysExported": report["shapeKeysExported"],
        "allHealthy": report["allStressPosesHealthy"],
        "after": {k: {"p99": v["p99EdgeStretchRatio"], "severe": v["severeStretchEdges"], "healthy": v["healthy"]} for k, v in after.items()},
    }, indent=2))


if __name__ == "__main__":
    main()
