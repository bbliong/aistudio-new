"""Audit body joint deformations across extreme stress poses and build non-destructive
production animator rigs with volume-preserving corrective shape keys + IK/FK & foot-lock controls.

Preserves sealed production/candidates/<id>/r001 and r002 untouched.
Writes:
  - production/reviews/<id>/r002/deformation-audit.json
  - blender/characters/<id>/<Cap>_production_rig.blend

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
    -P blender/tools/production/audit_and_rig_body.py -- --id ido
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parents[3]


def get_primary_armature_and_meshes(cid: str):
    if cid == "naoki":
        # Prefer Naoki v10 (r004/r005) single-skin rig when present; fallback to legacy r002 SmartRigArmature
        arm = bpy.data.objects.get("Naoki · Body Rig") or bpy.data.objects.get("SmartRigArmature")
        primary_mesh = bpy.data.objects.get("Naoki · Face & Body") or bpy.data.objects.get("Naoki_Senyum")
        meshes = [primary_mesh]
        bones = {
            "Hips": "mixamorig:Hips",
            "Spine": "mixamorig:Spine",
            "Chest": "mixamorig:Spine2",
            "Head": "mixamorig:Head",
            "UpperArm.L": "mixamorig:LeftArm",
            "Forearm.L": "mixamorig:LeftForeArm",
            "Hand.L": "mixamorig:LeftHand",
            "UpperArm.R": "mixamorig:RightArm",
            "Forearm.R": "mixamorig:RightForeArm",
            "Hand.R": "mixamorig:RightHand",
            "Thigh.L": "mixamorig:LeftUpLeg",
            "Shin.L": "mixamorig:LeftLeg",
            "Foot.L": "mixamorig:LeftFoot",
            "Thigh.R": "mixamorig:RightUpLeg",
            "Shin.R": "mixamorig:RightLeg",
            "Foot.R": "mixamorig:RightFoot",
        }
        return arm, [m for m in meshes if m], bones
    arm = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    meshes = [
        o for o in bpy.data.objects
        if o.type == "MESH" and any(o.name.startswith(p) for p in ("SM_Torso", "SM_Lengan", "SM_Kaki", "SM_Ekor"))
    ]
    bones = {
        "Hips": "Hips",
        "Spine": "Spine",
        "Chest": "Chest",
        "Head": "Head",
        "UpperArm.L": "UpperArm.L",
        "Forearm.L": "Forearm.L",
        "Hand.L": "Hand.L",
        "UpperArm.R": "UpperArm.R",
        "Forearm.R": "Forearm.R",
        "Hand.R": "Hand.R",
        "Thigh.L": "Thigh.L",
        "Shin.L": "Shin.L",
        "Foot.L": "Foot.L",
        "Thigh.R": "Thigh.R",
        "Shin.R": "Shin.R",
        "Foot.R": "Foot.R",
        "Tail.01": "Tail.01",
        "Tail.02": "Tail.02",
        "Tail.03": "Tail.03",
        "Tail.04": "Tail.04",
    }
    return arm, meshes, bones


def reset_pose(arm):
    for pb in arm.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()


def set_bone_euler(arm, bname, deg_xyz):
    pb = arm.pose.bones.get(bname)
    if not pb:
        return
    pb.rotation_mode = "XYZ"
    pb.rotation_euler = Euler(tuple(math.radians(a) for a in deg_xyz), "XYZ")


def collect_rest_edge_lengths(meshes):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    rest = {}
    for obj in meshes:
        ev = obj.evaluated_get(depsgraph)
        me = ev.to_mesh()
        lengths = {}
        for e in me.edges:
            v0, v1 = me.vertices[e.vertices[0]].co, me.vertices[e.vertices[1]].co
            d = (v1 - v0).length
            if d > 1e-5:
                lengths[e.index] = d
        rest[obj.name] = lengths
        ev.to_mesh_clear()
    return rest


def measure_deformation(meshes, rest_edges, active_vgroup_names):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    max_stretch = 1.0
    min_compress = 1.0
    severe_stretch_edges = 0
    pinch_edges = 0
    evaluated_edges = 0
    ratios = []

    for obj in meshes:
        vg_indices = {obj.vertex_groups[n].index for n in active_vgroup_names if n in obj.vertex_groups}
        if not vg_indices:
            continue
        ev = obj.evaluated_get(depsgraph)
        me = ev.to_mesh()
        base_lens = rest_edges.get(obj.name, {})
        active_verts = set()
        for v in obj.data.vertices:
            for g in v.groups:
                if g.group in vg_indices and g.weight >= 0.15:
                    active_verts.add(v.index)
                    break
        for e in me.edges:
            if e.vertices[0] not in active_verts and e.vertices[1] not in active_verts:
                continue
            rlen = base_lens.get(e.index)
            if not rlen or rlen < 0.002:
                continue
            dlen = (me.vertices[e.vertices[1]].co - me.vertices[e.vertices[0]].co).length
            ratio = dlen / rlen
            evaluated_edges += 1
            ratios.append(ratio)
            if ratio > max_stretch:
                max_stretch = ratio
            if ratio < min_compress:
                min_compress = ratio
            if ratio > 2.35:
                severe_stretch_edges += 1
            if ratio < 0.22:
                pinch_edges += 1
        ev.to_mesh_clear()

    ratios.sort()
    p99 = ratios[int(len(ratios) * 0.99)] if ratios else 1.0
    p01 = ratios[int(len(ratios) * 0.01)] if ratios else 1.0
    return {
        "evaluatedEdges": evaluated_edges,
        "p99EdgeStretchRatio": round(p99, 3),
        "p01EdgeCompressionRatio": round(p01, 3),
        "maxEdgeStretchRatio": round(max_stretch, 3),
        "minEdgeCompressionRatio": round(min_compress, 3),
        "severeStretchEdges": severe_stretch_edges,
        "pinchEdges": pinch_edges,
        "healthy": bool(ratios) and p99 <= 2.35 and p01 >= 0.25,
    }


def stress_poses(cid: str, bones: dict[str, str]):
    if cid == "naoki":
        # Mixamo local axes: LeftArm local X = world +Y (abduction/raise), ForeArm local Z = elbow flexion
        return [
            ("arm_raise_high", [(bones["UpperArm.L"], (-105, 0, 0)), (bones["UpperArm.R"], (-105, 0, 0))], [bones["UpperArm.L"], bones["UpperArm.R"]]),
            ("elbow_extreme_bend", [(bones["Forearm.L"], (0, 0, 85)), (bones["Forearm.R"], (0, 0, -85))], [bones["UpperArm.L"], bones["Forearm.L"], bones["UpperArm.R"], bones["Forearm.R"]]),
            ("wrist_twist", [(bones["Hand.L"], (0, 55, 0)), (bones["Hand.R"], (0, -55, 0))], [bones["Forearm.L"], bones["Hand.L"], bones["Forearm.R"], bones["Hand.R"]]),
            ("hip_sit_squat", [(bones["Thigh.L"], (-85, 0, 0)), (bones["Thigh.R"], (-85, 0, 0))], [bones["Hips"], bones["Thigh.L"], bones["Thigh.R"]]),
            ("knee_deep_bend", [(bones["Thigh.L"], (-75, 0, 0)), (bones["Shin.L"], (105, 0, 0)), (bones["Thigh.R"], (-75, 0, 0)), (bones["Shin.R"], (105, 0, 0))], [bones["Thigh.L"], bones["Shin.L"], bones["Thigh.R"], bones["Shin.R"]]),
        ]
    poses = [
        ("arm_raise_high", [(bones["UpperArm.L"], (0, 0, 115)), (bones["UpperArm.R"], (0, 0, -115))], [bones["UpperArm.L"], bones["UpperArm.R"]]),
        ("elbow_extreme_bend", [(bones["Forearm.L"], (0, 105, 0)), (bones["Forearm.R"], (0, -105, 0))], [bones["UpperArm.L"], bones["Forearm.L"], bones["UpperArm.R"], bones["Forearm.R"]]),
        ("wrist_twist", [(bones["Hand.L"], (0, 60, 0)), (bones["Hand.R"], (0, -60, 0))], [bones["Forearm.L"], bones["Hand.L"], bones["Forearm.R"], bones["Hand.R"]]),
        ("hip_sit_squat", [(bones["Thigh.L"], (-85, 0, 0)), (bones["Thigh.R"], (-85, 0, 0))], [bones["Hips"], bones["Thigh.L"], bones["Thigh.R"]]),
        ("knee_deep_bend", [(bones["Thigh.L"], (-75, 0, 0)), (bones["Shin.L"], (105, 0, 0)), (bones["Thigh.R"], (-75, 0, 0)), (bones["Shin.R"], (105, 0, 0))], [bones["Thigh.L"], bones["Shin.L"], bones["Thigh.R"], bones["Shin.R"]]),
    ]
    if "Tail.01" in bones:
        poses.append((
            "tail_s_curve",
            [(bones["Tail.01"], (18, 0, 32)), (bones["Tail.02"], (-12, 0, -45)), (bones["Tail.03"], (16, 0, 42)), (bones["Tail.04"], (-10, 0, -28))],
            [bones["Tail.01"], bones["Tail.02"], bones["Tail.03"], bones["Tail.04"]],
        ))
    return poses


def add_corrective_shape_key(obj, arm, key_name, vgroup_a, vgroup_b, driver_bone, axis, trigger_rad, push_scale=0.018):
    if vgroup_a not in obj.vertex_groups or vgroup_b not in obj.vertex_groups:
        return False
    if obj.data.shape_keys is None:
        obj.shape_key_add(name="Basis", from_mix=False)
    if key_name in obj.data.shape_keys.key_blocks:
        obj.shape_key_remove(obj.data.shape_keys.key_blocks[key_name])
    kb = obj.shape_key_add(name=key_name, from_mix=False)
    basis = obj.data.shape_keys.reference_key.data

    ia, ib = obj.vertex_groups[vgroup_a].index, obj.vertex_groups[vgroup_b].index
    # Find vertices blended across the joint boundary (both groups active) and inflate gently along vertex normal
    affected = 0
    for i, v in enumerate(obj.data.vertices):
        wa = wb = 0.0
        for g in v.groups:
            if g.group == ia:
                wa = g.weight
            elif g.group == ib:
                wb = g.weight
        blend = min(wa, wb) * 2.0
        if blend > 0.08:
            kb.data[i].co = basis[i].co + v.normal * (push_scale * blend)
            affected += 1
        else:
            kb.data[i].co = basis[i].co.copy()

    if affected == 0:
        obj.shape_key_remove(kb)
        return False

    kb.value = 0.0
    # Attach Blender rotation driver so corrective volume triggers automatically past 45% of extreme angle
    fcurve = kb.driver_add("value")
    drv = fcurve.driver
    drv.type = "SCRIPTED"
    var = drv.variables.new()
    var.name = "ang"
    var.type = "TRANSFORMS"
    tgt = var.targets[0]
    tgt.id = arm
    tgt.bone_target = driver_bone
    tgt.transform_type = f"ROT_{axis}"
    tgt.transform_space = "LOCAL_SPACE"
    thresh = abs(trigger_rad) * 0.45
    span = max(0.25, abs(trigger_rad) - thresh)
    drv.expression = f"min(1.0, max(0.0, (abs(ang) - {thresh:.3f}) / {span:.3f}))"
    return True


def _wire_prop_driver(target_struct, prop_name: str, arm, arm_prop: str, expr: str = "sw", index: int = -1):
    try:
        target_struct.driver_remove(prop_name, index)
    except TypeError:
        try:
            target_struct.driver_remove(prop_name)
        except Exception:
            pass
    except Exception:
        pass
    fc = target_struct.driver_add(prop_name, index) if index >= 0 else target_struct.driver_add(prop_name)
    drv = fc.driver
    drv.type = "SCRIPTED"
    v = drv.variables.new()
    v.name = "sw"
    v.targets[0].id_type = "OBJECT"
    v.targets[0].id = arm
    v.targets[0].data_path = f'["{arm_prop}"]'
    drv.expression = expr
    return fc


def add_animator_rig_controls(cid: str, arm, bones: dict[str, str]):
    is_halo = cid != "naoki"
    # Add studio universal custom properties on armature object for IK/FK, FootLock, and SquashStretch
    arm["rig_family"] = "NAOKI_HUMAN" if cid == "naoki" else "HALO_BIPED"
    arm["IK_FK_Arm.L"] = 0.0
    arm["IK_FK_Arm.R"] = 0.0
    # Preserve Halo's default IK feet (1.0) and Naoki's default FK feet (0.0)
    arm["IK_FK_Leg.L"] = 1.0 if is_halo else 0.0
    arm["IK_FK_Leg.R"] = 1.0 if is_halo else 0.0
    arm["FootLock.L"] = 1.0
    arm["FootLock.R"] = 1.0
    arm["SquashStretch"] = 1.0

    # Clamp squash/stretch custom prop UI metadata to safe deformation bounds [0.86..1.16]
    ui = arm.id_properties_ui("SquashStretch")
    ui.update(min=0.86, max=1.16, soft_min=0.90, soft_max=1.12)
    for k in ("IK_FK_Arm.L", "IK_FK_Arm.R", "IK_FK_Leg.L", "IK_FK_Leg.R", "FootLock.L", "FootLock.R"):
        arm.id_properties_ui(k).update(min=0.0, max=1.0)

    added_bones = []
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm.data.edit_bones

    def ensure_ctrl_bone(name, head, tail, parent_name=None):
        if name in eb:
            b = eb[name]
        else:
            b = eb.new(name)
            added_bones.append(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        b.use_deform = False
        b.use_connect = False
        if parent_name and parent_name in eb:
            b.parent = eb[parent_name]
        return b

    hips_eb = eb.get(bones["Hips"])
    head_eb = eb.get(bones["Head"])
    root_eb = eb.get("Root")

    if hips_eb:
        ctrl_root = ensure_ctrl_bone("CTRL_ROOT", (0, 0, 0), (0, -0.25, 0))
        if root_eb:
            # Halo hierarchy: CTRL_ROOT -> Root -> CTRL_COG -> Hips (while IK_Hand/IK_Foot stay under Root)
            root_eb.use_connect = False
            root_eb.parent = ctrl_root
            ctrl_cog = ensure_ctrl_bone("CTRL_COG", hips_eb.head, hips_eb.head + Vector((0, -0.22, 0)), "Root")
        else:
            # Naoki hierarchy: CTRL_ROOT -> CTRL_COG -> mixamorig:Hips
            ctrl_cog = ensure_ctrl_bone("CTRL_COG", hips_eb.head, hips_eb.head + Vector((0, -0.22, 0)), "CTRL_ROOT")
        hips_eb.use_connect = False
        hips_eb.parent = ctrl_cog

    # Align CTRL_GazeTarget precisely along Head's forward axis for 0.000 deg rest-pose error
    head_track_axis = "TRACK_Z"
    if head_eb:
        m = head_eb.matrix.to_3x3()
        candidates = {
            "TRACK_X": m @ Vector((1, 0, 0)),
            "TRACK_NEGATIVE_X": m @ Vector((-1, 0, 0)),
            "TRACK_Y": m @ Vector((0, 1, 0)),
            "TRACK_NEGATIVE_Y": m @ Vector((0, -1, 0)),
            "TRACK_Z": m @ Vector((0, 0, 1)),
            "TRACK_NEGATIVE_Z": m @ Vector((0, 0, -1)),
        }
        head_track_axis, head_fwd = max(candidates.items(), key=lambda kv: kv[1].dot(Vector((0, -1, 0))))
        head_fwd = head_fwd.normalized()
        ensure_ctrl_bone(
            "CTRL_GazeTarget",
            head_eb.head + head_fwd * 0.90,
            head_eb.head + head_fwd * 1.05,
            "CTRL_ROOT",
        )

    # Ensure IK foot/hand targets exist (Halo already has IK_Hand/IK_Foot under Root; Naoki gets CTRL_IK_* under CTRL_ROOT)
    ik_map = {}
    for side in ("L", "R"):
        hand_eb = eb.get(bones[f"Hand.{side}"])
        foot_eb = eb.get(bones[f"Foot.{side}"])
        h_target = f"IK_Hand.{side}" if f"IK_Hand.{side}" in eb else f"CTRL_IK_Hand.{side}"
        f_target = f"IK_Foot.{side}" if f"IK_Foot.{side}" in eb else f"CTRL_IK_Foot.{side}"
        if hand_eb and h_target not in eb:
            ensure_ctrl_bone(h_target, hand_eb.head, hand_eb.head + Vector((0, -0.12, 0)), "CTRL_ROOT")
        if foot_eb and f_target not in eb:
            ensure_ctrl_bone(f_target, foot_eb.head, foot_eb.head + Vector((0, -0.14, 0)), "CTRL_ROOT")
        ik_map[f"Hand.{side}"] = h_target
        ik_map[f"Foot.{side}"] = f_target

    bpy.ops.object.mode_set(mode="POSE")

    # 1) Gaze target -> Head DAMPED_TRACK (0 deg at rest, smooth look-at when moved) + Halo Gaze eye target
    head_pb = arm.pose.bones.get(bones["Head"])
    if head_pb:
        for existing in [c for c in head_pb.constraints if c.name == "PROD_GazeHeadTrack"]:
            head_pb.constraints.remove(existing)
        dt = head_pb.constraints.new("DAMPED_TRACK")
        dt.name = "PROD_GazeHeadTrack"
        dt.target = arm
        dt.subtarget = "CTRL_GazeTarget"
        dt.track_axis = head_track_axis
        dt.influence = 0.45

    gaze_pb = arm.pose.bones.get("Gaze")
    if gaze_pb:
        for existing in [c for c in gaze_pb.constraints if c.name == "PROD_GazeEyeFollow"]:
            gaze_pb.constraints.remove(existing)
        cl = gaze_pb.constraints.new("COPY_LOCATION")
        cl.name = "PROD_GazeEyeFollow"
        cl.target = arm
        cl.subtarget = "CTRL_GazeTarget"
        cl.use_x = True
        cl.use_y = False
        cl.use_z = True
        cl.use_offset = True
        cl.target_space = "LOCAL"
        cl.owner_space = "LOCAL"
        cl.influence = 0.25
        # Keep Limit Location last so eye range remains clamped
        gaze_pb.constraints.move(len(gaze_pb.constraints) - 1, 0)

    # 2) Wire IK constraints (existing Halo IK or newly created Naoki PROD_IK) to IK_FK_* custom properties
    for side in ("L", "R"):
        forearm_pb = arm.pose.bones.get(bones[f"Forearm.{side}"])
        if forearm_pb:
            c = next((x for x in forearm_pb.constraints if x.type == "IK"), None)
            if c is None:
                c = forearm_pb.constraints.new("IK")
                c.name = f"PROD_IK_Arm.{side}"
                c.target = arm
                c.subtarget = ik_map[f"Hand.{side}"]
                c.chain_count = 2
            c.influence = float(arm[f"IK_FK_Arm.{side}"])
            _wire_prop_driver(c, "influence", arm, f"IK_FK_Arm.{side}", "max(0.0, min(1.0, sw))")

        shin_pb = arm.pose.bones.get(bones[f"Shin.{side}"])
        if shin_pb:
            c = next((x for x in shin_pb.constraints if x.type == "IK"), None)
            if c is None:
                c = shin_pb.constraints.new("IK")
                c.name = f"PROD_IK_Leg.{side}"
                c.target = arm
                c.subtarget = ik_map[f"Foot.{side}"]
                c.chain_count = 2
            c.influence = float(arm[f"IK_FK_Leg.{side}"])
            _wire_prop_driver(c, "influence", arm, f"IK_FK_Leg.{side}", "max(0.0, min(1.0, sw))")

        # 3) Foot floor lock driven by FootLock.L/R
        ik_foot_pb = arm.pose.bones.get(ik_map[f"Foot.{side}"])
        if ik_foot_pb:
            lim = next((x for x in ik_foot_pb.constraints if x.name == "PROD_FootFloorLock"), None)
            if lim is None:
                lim = ik_foot_pb.constraints.new("LIMIT_LOCATION")
                lim.name = "PROD_FootFloorLock"
            lim.use_min_z = True
            lim.min_z = 0.0
            lim.owner_space = "WORLD"
            lim.influence = float(arm[f"FootLock.{side}"])
            _wire_prop_driver(lim, "influence", arm, f"FootLock.{side}", "max(0.0, min(1.0, sw))")

    # 4) Volume-preserving bounded SquashStretch drivers on Spine & Chest (identity at 1.0, clamped [0.86..1.16])
    for bkey in ("Spine", "Chest"):
        pb = arm.pose.bones.get(bones.get(bkey, ""))
        if pb:
            _wire_prop_driver(pb, "scale", arm, "SquashStretch", "1.0 / (max(0.86, min(1.16, sw)) ** 0.25)", index=0)
            _wire_prop_driver(pb, "scale", arm, "SquashStretch", "max(0.86, min(1.16, sw)) ** 0.5", index=1)
            _wire_prop_driver(pb, "scale", arm, "SquashStretch", "1.0 / (max(0.86, min(1.16, sw)) ** 0.25)", index=2)

    bpy.ops.object.mode_set(mode="OBJECT")
    return {
        "rigFamily": arm["rig_family"],
        "addedControlBones": added_bones,
        "customProperties": ["IK_FK_Arm.L", "IK_FK_Arm.R", "IK_FK_Leg.L", "IK_FK_Leg.R", "FootLock.L", "FootLock.R", "SquashStretch"],
        "ikTargets": ik_map,
        "headTrackAxis": head_track_axis,
    }


def clean_naoki_arm_weight_bleed(obj, arm):
    """Smoothly attenuate automatic-weight bleed between Naoki's hoodie torso (Hips/Spine1/Spine2)
    and outer forearm/hand sleeves (strictly within hoodie Z=[0.48..0.90], zero hip/leg impact).
    """
    def smoothstep(e0, e1, x):
        t = max(0.0, min(1.0, (x - e0) / max(1e-6, e1 - e0)))
        return t * t * (3.0 - 2.0 * t)

    torso_groups = ("mixamorig:Hips", "mixamorig:Spine", "mixamorig:Spine1", "mixamorig:Spine2")
    arm_pairs = [
        (1.0, "mixamorig:LeftArm", "mixamorig:LeftForeArm", "mixamorig:LeftHand"),
        (-1.0, "mixamorig:RightArm", "mixamorig:RightForeArm", "mixamorig:RightHand"),
    ]
    vg_by_name = {g.name: g for g in obj.vertex_groups}
    cleaned_verts = 0

    for v in obj.data.vertices:
        co = v.co
        # Strictly confine to upper-body hoodie sleeve zone; NEVER touch hips/legs/head!
        if co.z < 0.48 or co.z > 0.92:
            continue
        wmap = {obj.vertex_groups[g.group].name: g.weight for g in v.groups if g.weight > 1e-5}
        if not wmap:
            continue
        changed = False
        for sign, arm_name, fa_name, hand_name in arm_pairs:
            lat = co.x * sign
            # Outer sleeve (lat >= 0.26): smoothly attenuate torso bleed to 0 by lat = 0.34
            if lat > 0.26:
                arm_presence = wmap.get(arm_name, 0.0) + wmap.get(fa_name, 0.0) + wmap.get(hand_name, 0.0)
                if arm_presence > 0.20:
                    keep_torso = 1.0 - smoothstep(0.26, 0.34, lat)
                    for tg in torso_groups:
                        if tg in wmap:
                            wmap[tg] *= keep_torso
                            if wmap[tg] < 1e-4:
                                del wmap[tg]
                            changed = True
            # Inner ribcage (lat < 0.20): smoothly attenuate ForeArm/Hand bleed to 0
            if lat < 0.20 and lat > -0.05:
                keep_fa = smoothstep(0.14, 0.20, lat)
                for ag in (fa_name, hand_name):
                    if ag in wmap:
                        wmap[ag] *= keep_fa
                        if wmap[ag] < 1e-4:
                            del wmap[ag]
                        changed = True

        if changed and wmap:
            total = sum(wmap.values())
            if total > 1e-6:
                for g in list(v.groups):
                    gname = obj.vertex_groups[g.group].name
                    if gname not in wmap:
                        vg_by_name[gname].remove([v.index])
                for gname, w in wmap.items():
                    vg_by_name[gname].add([v.index], w / total, "REPLACE")
                cleaned_verts += 1
    return cleaned_verts


def measure_fk(arm, meshes, poses):
    # Evaluate rest and stress in the same FK space. Restore IK even if a bone is missing.
    saved = [(c, c.mute) for b in arm.pose.bones for c in b.constraints if c.type == "IK"]
    result = {}
    try:
        for constraint, _ in saved:
            constraint.mute = True
        reset_pose(arm)
        rest = collect_rest_edge_lengths(meshes)
        for name, rotations, groups in poses:
            reset_pose(arm)
            for bone, degrees in rotations:
                set_bone_euler(arm, bone, degrees)
            bpy.context.view_layer.update()
            evaluated = arm.evaluated_get(bpy.context.evaluated_depsgraph_get())
            errors = {}
            for bone, degrees in rotations:
                b = evaluated.pose.bones[bone]
                local = evaluated.convert_space(pose_bone=b, matrix=b.matrix, from_space='POSE', to_space='LOCAL')
                target = Euler(tuple(map(math.radians, degrees)), 'XYZ').to_quaternion()
                dot = abs(local.to_quaternion().dot(target))
                errors[bone] = round(math.degrees(2 * math.acos(min(1, dot))), 3)
            row = measure_deformation(meshes, rest, groups)
            row["rotationErrorDeg"] = errors
            row["healthy"] = row["healthy"] and max(errors.values()) < 0.2
            result[name] = row
        return result
    finally:
        for constraint, mute in saved:
            constraint.mute = mute
        reset_pose(arm)


def run_character(cid: str, revision: str = "r002"):
    cap = cid.capitalize()
    src = ROOT / f"production/candidates/{cid}/{revision}/{cap}.blend"
    out_rig = ROOT / f"blender/characters/{cid}/{cap}_production_rig.blend"
    out_report = ROOT / f"production/reviews/{cid}/{revision}/deformation-audit.json"

    bpy.ops.wm.open_mainfile(filepath=str(src), load_ui=False, use_scripts=False)
    arm, meshes, bones = get_primary_armature_and_meshes(cid)
    if not arm or not meshes:
        raise RuntimeError(f"Missing armature or body meshes in {src}")

    poses = stress_poses(cid, bones)
    before = measure_fk(arm, meshes, poses)

    # Smoothly attenuate Naoki sleeve/torso bleed only on legacy r002 (skip if already clean e.g. r005)
    weights_cleaned = 0
    if cid == "naoki" and not all(v["healthy"] for v in before.values()):
        for obj in meshes:
            weights_cleaned += clean_naoki_arm_weight_bleed(obj, arm)
    sh_axis = "X" if cid == "naoki" else "Z"
    el_axis = "Z" if cid == "naoki" else "Y"
    correctives_added = []
    corrective_specs = [
        ("Corrective_Shoulder_L", bones["Chest"], bones["UpperArm.L"], bones["UpperArm.L"], sh_axis, math.radians(105)),
        ("Corrective_Shoulder_R", bones["Chest"], bones["UpperArm.R"], bones["UpperArm.R"], sh_axis, math.radians(-105)),
        ("Corrective_Elbow_L", bones["UpperArm.L"], bones["Forearm.L"], bones["Forearm.L"], el_axis, math.radians(95)),
        ("Corrective_Elbow_R", bones["UpperArm.R"], bones["Forearm.R"], bones["Forearm.R"], el_axis, math.radians(-95)),
        ("Corrective_Hip_L", bones["Hips"], bones["Thigh.L"], bones["Thigh.L"], "X", math.radians(-85)),
        ("Corrective_Hip_R", bones["Hips"], bones["Thigh.R"], bones["Thigh.R"], "X", math.radians(-85)),
        ("Corrective_Knee_L", bones["Thigh.L"], bones["Shin.L"], bones["Shin.L"], "X", math.radians(105)),
        ("Corrective_Knee_R", bones["Thigh.R"], bones["Shin.R"], bones["Shin.R"], "X", math.radians(105)),
    ]
    for obj in meshes:
        for kname, vga, vgb, dbone, axis, trig in corrective_specs:
            if add_corrective_shape_key(obj, arm, kname, vga, vgb, dbone, axis, trig, push_scale=0.015):
                correctives_added.append(f"{obj.name}:{kname}")

    rig_controls = add_animator_rig_controls(cid, arm, bones)

    # Re-evaluate all stress poses with corrective shape keys active (in Blender with drivers evaluated)
    after = measure_fk(arm, meshes, poses)

    out_rig.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    out_rig.unlink(missing_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out_rig), compress=True)

    report = {
        "id": cid,
        "sourceBlend": str(src.relative_to(ROOT)),
        "productionRigBlend": str(out_rig.relative_to(ROOT)),
        "blenderVersion": bpy.app.version_string,
        "armature": arm.name,
        "deformBoneCount": sum(1 for b in arm.data.bones if b.use_deform),
        "totalBoneCount": len(arm.data.bones),
        "auditedMeshes": [m.name for m in meshes],
        "weightBleedVerticesRepaired": weights_cleaned,
        "correctiveShapeKeysAdded": correctives_added,
        "animatorRigControls": rig_controls,
        "stressPosesBefore": before,
        "stressPosesAfter": after,
        "allStressPosesHealthy": all(v["healthy"] for v in after.values()),
    }
    out_report.parent.mkdir(parents=True, exist_ok=True)
    out_report.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({
        "id": cid,
        "weightsCleaned": weights_cleaned,
        "correctives": len(correctives_added),
        "controlBones": rig_controls["addedControlBones"],
        "allHealthy": report["allStressPosesHealthy"],
        "poses": {k: {"p99": v["p99EdgeStretchRatio"], "p01": v["p01EdgeCompressionRatio"], "max": v["maxEdgeStretchRatio"], "healthy": v["healthy"]} for k, v in after.items()},
    }, indent=2))


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--id", required=True, nargs="+")
    cli.add_argument("--revision", default="r002")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    for cid in args.id:
        run_character(cid.strip().lower(), args.revision)


if __name__ == "__main__":
    main()
