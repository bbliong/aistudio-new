"""Offline Blender 5.3.0 batch retargeter: Meshy/Mixamo GLB clips -> HALO_BIPED 54-bone rig (Gap #5).

Reads source glTF/GLB animations directly from binary chunks (0.2s load for 688 clips, immune to
animation-only Empty import quirks), evaluates exact world-space rest-delta rotations in topological
parent-to-child order, converts glTF Y-up -> Blender Z-up, applies chibi-cat Hips proportion scaling,
arm-torso clearance damping, and foot floor clamping, then exports a clean animation-only GLB
(`halo_retargeted_anims.glb`) compatible with all 11 Halo cats + per-clip footContact telemetry.

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
    -P blender/tools/production/retarget_meshy_to_halo.py
"""
from __future__ import annotations

import argparse
import bisect
import json
import math
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parents[3]

CURATED_CLIPS = [
    # Dialogue
    "MESHY_Cheer_with_Both_Hands_Up",
    "MESHY_Talk_with_Hands_Open",
    "MESHY_Talk_with_Left_Hand_Raised",
    "MESHY_Talk_Passionately",
    "MESHY_Stand_Talking_Angry",
    # Emotional
    "MESHY_Happy_Sway_Standing",
    "MESHY_Stand_and_Chat",
    "MESHY_Arise",
    # Reaction
    "MESHY_Look_Around_Dumbfounded",
    "MESHY_Stand_Dodge",
    # Cat behavior
    "MESHY_Confused_Scratch",
    # Dance
    "AN_Mixamo_MacarenaDance",
    "AN_Mixamo_GangnamStyle",
    "MESHY_Gangnam_Groove",
    "MESHY_Joyful_Dance_with_Hand_Sway",
    "MESHY_Bubble_Dance",
    # Interaction
    "MESHY_Stand_Wave_and_Sit_Down",
    "MESHY_Push_Forward_and_Stop",
    "MESHY_Long_Breathe_and_Look_Around",
    # Locomotion
    "MESHY_Walking",
    "MESHY_Funky_Walk",
    # Physical comedy
    "MESHY_Backflip_inplace",
    # Transition
    "MESHY_Stand_Up1",
    "MESHY_Sit_Thumbs_Up_Right",
    # Secondary motion / idle
    "AN_Mixamo_Idle16",
]

# Topological parent-before-child bone map: (Mixamo name, Halo 54-bone name, rotation damp for chibi clearance)
BONE_MAP = [
    ("mixamorig:Hips", "Hips", 1.0),
    ("mixamorig:Spine", "Spine", 0.88),
    ("mixamorig:Spine2", "Chest", 0.85),
    ("mixamorig:Head", "Head", 0.85),
    ("mixamorig:LeftShoulder", "Shoulder.L", 0.72),
    ("mixamorig:LeftArm", "UpperArm.L", 0.82),
    ("mixamorig:LeftForeArm", "Forearm.L", 0.86),
    ("mixamorig:LeftHand", "Hand.L", 0.85),
    ("mixamorig:RightShoulder", "Shoulder.R", 0.72),
    ("mixamorig:RightArm", "UpperArm.R", 0.82),
    ("mixamorig:RightForeArm", "Forearm.R", 0.86),
    ("mixamorig:RightHand", "Hand.R", 0.85),
    ("mixamorig:LeftUpLeg", "Thigh.L", 0.90),
    ("mixamorig:LeftLeg", "Shin.L", 0.92),
    ("mixamorig:LeftFoot", "Foot.L", 0.85),
    ("mixamorig:RightUpLeg", "Thigh.R", 0.90),
    ("mixamorig:RightLeg", "Shin.R", 0.92),
    ("mixamorig:RightFoot", "Foot.R", 0.85),
]

# glTF Y-up -> Blender Z-up rotation: (x, y, z)_gltf -> (x, -z, y)_blender = Rx(+90 deg)
GLTF_TO_BLENDER_3 = Matrix.Rotation(math.radians(90.0), 3, "X")
GLTF_TO_BLENDER_4 = GLTF_TO_BLENDER_3.to_4x4()


class GlbReader:
    TYPE_COUNTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
    COMP_FMTS = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}

    def __init__(self, path: Path):
        raw = path.read_bytes()
        magic, _ver, _length = struct.unpack_from("<III", raw, 0)
        if magic != 0x46546C67:
            raise ValueError(f"Not a GLB file: {path}")
        pos = 12
        self.json = None
        self.bin = b""
        while pos < len(raw):
            clen, ctype = struct.unpack_from("<II", raw, pos)
            chunk = raw[pos + 8 : pos + 8 + clen]
            if ctype == 0x4E4F534A:
                self.json = json.loads(chunk.decode("utf-8"))
            elif ctype == 0x004E4942:
                self.bin = chunk
            pos += 8 + clen
        self._acc_cache = {}
        self.parents = {}
        for i, n in enumerate(self.json.get("nodes", [])):
            for c in n.get("children", []):
                self.parents[c] = i
        self.node_by_name = {n.get("name", ""): i for i, n in enumerate(self.json.get("nodes", []))}

    def read_accessor(self, idx: int):
        if idx in self._acc_cache:
            return self._acc_cache[idx]
        acc = self.json["accessors"][idx]
        bv = self.json["bufferViews"][acc["bufferView"]]
        cnt = acc["count"]
        ncomp = self.TYPE_COUNTS[acc["type"]]
        fmt_c = self.COMP_FMTS[acc["componentType"]]
        item_size = struct.calcsize(f"<{ncomp}{fmt_c}")
        stride = bv.get("byteStride") or item_size
        base = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        out = []
        for i in range(cnt):
            vals = struct.unpack_from(f"<{ncomp}{fmt_c}", self.bin, base + i * stride)
            out.append(vals[0] if ncomp == 1 else vals)
        self._acc_cache[idx] = out
        return out

    def node_local_trs(self, idx: int):
        n = self.json["nodes"][idx]
        t = Vector(n.get("translation", (0.0, 0.0, 0.0)))
        r_xyzw = n.get("rotation", (0.0, 0.0, 0.0, 1.0))
        q = Quaternion((r_xyzw[3], r_xyzw[0], r_xyzw[1], r_xyzw[2])).normalized()
        s = Vector(n.get("scale", (1.0, 1.0, 1.0)))
        return t, q, s

    def compute_world_matrices(self, overrides: dict[int, tuple[Vector, Quaternion, Vector]]):
        world = {}
        nodes = self.json["nodes"]

        def get_w(idx: int) -> Matrix:
            if idx in world:
                return world[idx]
            t, q, s = overrides.get(idx) or self.node_local_trs(idx)
            loc = Matrix.LocRotScale(t, q, s)
            p = self.parents.get(idx)
            w = get_w(p) @ loc if p is not None else loc
            world[idx] = w
            return w

        for i in range(len(nodes)):
            get_w(i)
        return world


def sample_track(times, values, t: float, is_quat: bool):
    if not times:
        return Quaternion((1, 0, 0, 0)) if is_quat else Vector((0, 0, 0))
    if t <= times[0]:
        v = values[0]
        return Quaternion((v[3], v[0], v[1], v[2])).normalized() if is_quat else Vector(v)
    if t >= times[-1]:
        v = values[-1]
        return Quaternion((v[3], v[0], v[1], v[2])).normalized() if is_quat else Vector(v)
    hi = bisect.bisect_right(times, t)
    lo = max(0, hi - 1)
    t0, t1 = times[lo], times[hi]
    u = (t - t0) / max(1e-6, t1 - t0)
    if is_quat:
        v0, v1 = values[lo], values[hi]
        q0 = Quaternion((v0[3], v0[0], v0[1], v0[2])).normalized()
        q1 = Quaternion((v1[3], v1[0], v1[1], v1[2])).normalized()
        return q0.slerp(q1, u)
    return Vector(values[lo]).lerp(Vector(values[hi]), u)


def reset_armature(arm):
    for pb in arm.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.scale = (1.0, 1.0, 1.0)


def retarget_clip(glb: GlbReader, anim: dict, tgt_arm, src_rest_world_b, tgt_rest_world_b, hips_scale: float, src_hips_rest_z: float, tgt_foot_rest_z: float):
    # Decode channels for this animation
    channels_by_node = {}
    max_t = 0.0
    for ch in anim.get("channels", []):
        tgt = ch.get("target", {})
        nidx = tgt.get("node")
        path = tgt.get("path")
        if nidx is None or path not in ("translation", "rotation"):
            continue
        samp = anim["samplers"][ch["sampler"]]
        times = glb.read_accessor(samp["input"])
        vals = glb.read_accessor(samp["output"])
        if times:
            max_t = max(max_t, times[-1])
        channels_by_node.setdefault(nidx, {})[path] = (times, vals)

    fps = 30.0
    total_frames = max(2, int(round(max_t * fps)) + 1)
    step = 2 if total_frames > 90 else 1
    frames = list(range(0, total_frames, step))
    if frames[-1] != total_frames - 1:
        frames.append(total_frames - 1)

    tgt_name = f"AN_HaloRetarget_{anim['name']}"
    if tgt_arm.animation_data is None:
        tgt_arm.animation_data_create()
    tgt_action = bpy.data.actions.new(name=tgt_name)
    tgt_arm.animation_data.action = tgt_action

    resolved = []
    for s_name, t_name, damp in BONE_MAP:
        s_idx = glb.node_by_name.get(s_name)
        if s_idx is not None and t_name in tgt_arm.pose.bones:
            resolved.append((s_idx, s_name, t_name, damp))

    src_hips_idx = glb.node_by_name.get("mixamorig:Hips")
    tgt_arm_rot_inv = tgt_arm.matrix_world.inverted().to_3x3().normalized()

    hips_positions = []
    grounded_frames = 0
    min_foot_z = 999.0
    max_arm_angle_deg = 0.0

    for frame in frames:
        t_sec = frame / fps
        overrides = {}
        for nidx, tracks in channels_by_node.items():
            bt, bq, bs = glb.node_local_trs(nidx)
            if "translation" in tracks:
                bt = sample_track(*tracks["translation"], t_sec, is_quat=False)
            if "rotation" in tracks:
                bq = sample_track(*tracks["rotation"], t_sec, is_quat=True)
            overrides[nidx] = (bt, bq, bs)

        src_world_gltf = glb.compute_world_matrices(overrides)
        reset_armature(tgt_arm)

        # 1. Hips vertical proportion transfer (in-place XY)
        if src_hips_idx is not None:
            hips_b = (GLTF_TO_BLENDER_4 @ src_world_gltf[src_hips_idx]).translation
            hips_positions.append(hips_b.copy())
            dz = (hips_b.z - src_hips_rest_z) * hips_scale
            tgt_hips_pb = tgt_arm.pose.bones["Hips"]
            if abs(tgt_hips_pb.bone.matrix_local.col[1].z) > 0.7:
                tgt_hips_pb.location = Vector((0.0, dz, 0.0))
            else:
                tgt_hips_pb.location = Vector((0.0, 0.0, dz))

        # 2. Topological world-delta rotation transfer
        for s_idx, _s_name, t_name, damp in resolved:
            w_pose_b = (GLTF_TO_BLENDER_4 @ src_world_gltf[s_idx]).to_3x3().normalized()
            w_rest_b = src_rest_world_b[s_idx]
            dr_w = w_pose_b @ w_rest_b.transposed()

            if damp < 0.999:
                qd = dr_w.to_quaternion()
                dr_w = Quaternion((1.0, 0.0, 0.0, 0.0)).slerp(qd, damp).to_matrix()

            r_tgt_desired_w = dr_w @ tgt_rest_world_b[t_name]
            r_tgt_desired_arm = tgt_arm_rot_inv @ r_tgt_desired_w
            tgt_pb = tgt_arm.pose.bones[t_name]
            cur_loc = tgt_pb.matrix.translation.copy()
            m = r_tgt_desired_arm.to_4x4()
            m.translation = cur_loc
            tgt_pb.matrix = m
            bpy.context.view_layer.update()
            if t_name in ("UpperArm.L", "UpperArm.R"):
                ang = math.degrees(tgt_pb.rotation_quaternion.angle)
                if ang > max_arm_angle_deg:
                    max_arm_angle_deg = ang

        # 3. Floor contact clamp & telemetry
        fl_z = (tgt_arm.matrix_world @ tgt_arm.pose.bones["Foot.L"].matrix.translation).z
        fr_z = (tgt_arm.matrix_world @ tgt_arm.pose.bones["Foot.R"].matrix.translation).z
        low_z = min(fl_z, fr_z)
        if low_z < tgt_foot_rest_z - 0.01:
            lift = tgt_foot_rest_z - low_z
            tgt_hips_pb = tgt_arm.pose.bones["Hips"]
            if abs(tgt_hips_pb.bone.matrix_local.col[1].z) > 0.7:
                tgt_hips_pb.location.y += lift
            else:
                tgt_hips_pb.location.z += lift
            bpy.context.view_layer.update()
            low_z = tgt_foot_rest_z

        min_foot_z = min(min_foot_z, low_z)
        if low_z <= tgt_foot_rest_z + 0.08:
            grounded_frames += 1

        tgt_arm.pose.bones["Hips"].keyframe_insert(data_path="location", frame=frame + 1)
        for _si, _sn, t_name, _d in resolved:
            tgt_arm.pose.bones[t_name].keyframe_insert(data_path="rotation_quaternion", frame=frame + 1)

    track = tgt_arm.animation_data.nla_tracks.new()
    track.name = tgt_name
    strip = track.strips.new(tgt_name, 1, tgt_action)
    strip.name = tgt_name
    if hasattr(strip, "action_slot") and tgt_action.slots:
        strip.action_slot = tgt_action.slots[0]
    tgt_arm.animation_data.action = None

    root_motion = 0.0
    if len(hips_positions) >= 2:
        d = hips_positions[-1] - hips_positions[0]
        root_motion = math.hypot(d.x, d.y)

    return {
        "name": tgt_name,
        "sourceAction": anim["name"],
        "frameCount": total_frames,
        "sampledKeyframes": len(frames),
        "durationSec": round(max_t, 4),
        "footContact": {
            "groundedRatio": round(grounded_frames / max(1, len(frames)), 3),
            "minFootZ": round(min_foot_z, 4),
            "hasFootPlant": grounded_frames >= max(1, int(len(frames) * 0.4)),
        },
        "sourceRootMotionMeters": round(root_motion, 3),
        "maxArmRotationDeg": round(max_arm_angle_deg, 1),
        "rootMode": "in_place",
    }


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--halo-blend", type=Path, default=ROOT / "production/candidates/ido/r002/Ido.blend")
    cli.add_argument("--source-glb", type=Path, default=ROOT / "project/showcase/animations/naoki_meshy_raw_anims.glb")
    cli.add_argument("--output", type=Path, default=ROOT / "project/showcase/animations/halo_retargeted_anims.glb")
    cli.add_argument("--report", type=Path, default=ROOT / "production/registry/halo-retargeted-report.json")
    cli.add_argument("--all", action="store_true")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])

    # 1. Open Halo canonical skeleton (54-bone HALO_BIPED)
    bpy.ops.wm.open_mainfile(filepath=str(args.halo_blend.resolve()), load_ui=False, use_scripts=False)
    tgt_arm = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    if not tgt_arm:
        raise RuntimeError("Halo armature not found")
    for obj in list(bpy.data.objects):
        if obj != tgt_arm:
            bpy.data.objects.remove(obj, do_unlink=True)
    if tgt_arm.animation_data:
        for tr in list(tgt_arm.animation_data.nla_tracks):
            tgt_arm.animation_data.nla_tracks.remove(tr)
        tgt_arm.animation_data.action = None
    # CRITICAL: Clear IK/Copy constraints on animation-only export armature so FK arm/leg rotations bake freely!
    for pb in tgt_arm.pose.bones:
        for c in list(pb.constraints):
            pb.constraints.remove(c)
    reset_armature(tgt_arm)
    bpy.context.view_layer.update()

    tgt_rest_world_b = {
        b.name: (tgt_arm.matrix_world @ b.matrix_local).to_3x3().normalized()
        for b in tgt_arm.data.bones
    }
    tgt_hips_rest_z = (tgt_arm.matrix_world @ tgt_arm.data.bones["Hips"].head_local).z
    tgt_foot_rest_z = min(
        (tgt_arm.matrix_world @ tgt_arm.data.bones["Foot.L"].head_local).z,
        (tgt_arm.matrix_world @ tgt_arm.data.bones["Foot.R"].head_local).z,
    )

    # 2. Read Meshy/Mixamo GLB directly (instant binary decode)
    glb = GlbReader(args.source_glb.resolve())
    src_rest_gltf = glb.compute_world_matrices({})
    src_rest_world_b = {
        i: (GLTF_TO_BLENDER_4 @ m).to_3x3().normalized()
        for i, m in src_rest_gltf.items()
    }
    src_hips_idx = glb.node_by_name["mixamorig:Hips"]
    src_hips_rest_z = (GLTF_TO_BLENDER_4 @ src_rest_gltf[src_hips_idx]).translation.z
    hips_scale = (tgt_hips_rest_z / max(0.05, src_hips_rest_z)) * 0.72

    anims_by_name = {a["name"]: a for a in glb.json.get("animations", [])}
    selected = glb.json.get("animations", []) if args.all else [anims_by_name[n] for n in CURATED_CLIPS if n in anims_by_name]
    print(f"Retargeting {len(selected)} clips (hips_scale={hips_scale:.3f}, tgt_foot_z={tgt_foot_rest_z:.3f})...")

    results = []
    for anim in selected:
        info = retarget_clip(
            glb, anim, tgt_arm, src_rest_world_b, tgt_rest_world_b,
            hips_scale, src_hips_rest_z, tgt_foot_rest_z,
        )
        results.append(info)

    # 3. Export animation-only GLB on Halo 54-bone armature
    reset_armature(tgt_arm)
    bpy.ops.object.select_all(action="DESELECT")
    tgt_arm.select_set(True)
    bpy.context.view_layer.objects.active = tgt_arm

    args.output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(args.output.resolve()),
        export_format="GLB",
        use_selection=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_optimize_animation_size=True,
        export_yup=True,
    )

    report = {
        "contractVersion": "1.0",
        "sourceGlb": str(args.source_glb.relative_to(ROOT)),
        "outputGlb": str(args.output.relative_to(ROOT)),
        "blenderVersion": bpy.app.version_string,
        "targetRigFamily": "HALO_BIPED",
        "targetBoneCount": len(tgt_arm.data.bones),
        "retargetedClipCount": len(results),
        "clips": results,
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2) + "\n")
    print(f"Exported {args.output.name} ({args.output.stat().st_size} B) with {len(results)} retargeted clips; maxArmDeg samples={[r['maxArmRotationDeg'] for r in results[:5]]}")


if __name__ == "__main__":
    main()
