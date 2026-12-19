"""Retarget FBX animasi ActorCore (preset Blender) ke rig Naoki kita.

Jalankan (di atas SALINAN master, bukan master langsung):
  blender -b <salinan_Naoki.blend> -P retarget_actorcore.py -- \
      --fbx <motion.fbx> --action AC_Idle --out <hasil.blend>

Cara kerja:
- Impor FBX motion, kenali tulang sumber lewat alias nama ActorCore/CC
  (CC_Base_Hip, CC_Base_L_Upperarm, ...), Mixamo (mixamorig:Hips, ...),
  atau nama rig kita sendiri (Hips, UpperArm.L, ...).
- Tiap frame: rotasi dunia tulang sumber -> delta dari rest sumber ->
  diterapkan ke rest Naoki, urut induk ke anak, lalu di-keyframe sebagai
  Action baru. Constraint IK Naoki dimatikan (influence 0) di file hasil
  supaya Action FK ini yang bermain.
- Koreksi proporsi bayi: translasi Hips diskalakan rasio tinggi pinggul
  Naoki/sumber, jadi langkah/jongkok dewasa tidak membuat Naoki melayang
  atau menembus lantai. Kepala besar Naoki tidak diubah.
- File master tidak disentuh: hasil disimpan ke --out.
"""
import argparse
import math
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

# target Naoki -> alias nama tulang sumber (lowercase, tanpa prefix namespace)
ALIASES = {
    "Hips": ["hips", "hip", "cc_base_hip", "pelvis"],
    "Spine": ["spine", "cc_base_spine01", "spine1"],
    "Chest": ["chest", "cc_base_spine02", "spine2", "upperchest"],
    "Neck": ["neck", "cc_base_necktwist01", "cc_base_neck"],
    "Head": ["head", "cc_base_head"],
    "Shoulder.L": ["shoulder.l", "leftshoulder", "cc_base_l_clavicle", "l_clavicle"],
    "UpperArm.L": ["upperarm.l", "leftarm", "cc_base_l_upperarm", "l_upperarm"],
    "Forearm.L": ["forearm.l", "leftforearm", "cc_base_l_forearm", "l_forearm"],
    "Hand.L": ["hand.l", "lefthand", "cc_base_l_hand", "l_hand"],
    "Shoulder.R": ["shoulder.r", "rightshoulder", "cc_base_r_clavicle", "r_clavicle"],
    "UpperArm.R": ["upperarm.r", "rightarm", "cc_base_r_upperarm", "r_upperarm"],
    "Forearm.R": ["forearm.r", "rightforearm", "cc_base_r_forearm", "r_forearm"],
    "Hand.R": ["hand.r", "righthand", "cc_base_r_hand", "r_hand"],
    "Thigh.L": ["thigh.l", "leftupleg", "cc_base_l_thigh", "l_thigh"],
    "Shin.L": ["shin.l", "leftleg", "cc_base_l_calf", "l_calf"],
    "Foot.L": ["foot.l", "leftfoot", "cc_base_l_foot", "l_foot"],
    "Thigh.R": ["thigh.r", "rightupleg", "cc_base_r_thigh", "r_thigh"],
    "Shin.R": ["shin.r", "rightleg", "cc_base_r_calf", "r_calf"],
    "Foot.R": ["foot.r", "rightfoot", "cc_base_r_foot", "r_foot"],
}
FINGER_ALIASES = {
    "FingerThumb1": ["thumb1", "cc_base_{s}_thumb1"],
    "FingerThumb2": ["thumb2", "cc_base_{s}_thumb2"],
    "FingerIndex1": ["index1", "cc_base_{s}_index1"],
    "FingerIndex2": ["index2", "cc_base_{s}_index2"],
    "FingerMiddle1": ["middle1", "cc_base_{s}_middle1"],
    "FingerMiddle2": ["middle2", "cc_base_{s}_middle2"],
    "FingerPinky1": ["pinky1", "cc_base_{s}_pinky1", "cc_base_{s}_ring1"],
    "FingerPinky2": ["pinky2", "cc_base_{s}_pinky2", "cc_base_{s}_ring2"],
}


def norm(name):
    return name.split(":")[-1].strip().lower()


def build_map(src_arm, tgt_arm):
    src_by_norm = {}
    for b in src_arm.data.bones:
        src_by_norm.setdefault(norm(b.name), b.name)
    mapping = {}
    for tgt, aliases in ALIASES.items():
        if tgt not in tgt_arm.pose.bones:
            continue
        for a in aliases:
            if a in src_by_norm:
                mapping[tgt] = src_by_norm[a]
                break
    for side, s in (("L", "l"), ("R", "r")):
        for base, aliases in FINGER_ALIASES.items():
            tgt = f"{base}.{side}"
            if tgt not in tgt_arm.pose.bones:
                continue
            for a in aliases:
                cand = a.format(s=s)
                for key, real in src_by_norm.items():
                    if cand in key and (f"_{s}_" in key or key.endswith(f".{s}")
                                        or f"{s}hand" in key):
                        mapping[tgt] = real
                        break
                if tgt in mapping:
                    break
    return mapping


def rest_world_rot(arm, bone_name):
    m = arm.matrix_world @ arm.data.bones[bone_name].matrix_local
    return m.to_quaternion()



def abduct_quat(q, side, max_deg):
    """Geser lengan menjauhi torso (sama seperti retarget Mesh2Motion)."""
    direction = q @ Vector((0.0, 1.0, 0.0))
    down = max(0.0, min(1.0, -direction.z))
    if down <= 0.01:
        return q
    sign = -1.0 if side == "L" else 1.0
    fwd = Quaternion(Vector((1.0, 0.0, 0.0)), math.radians(-14.0) * down)
    return fwd @ Quaternion(Vector((0.0, 1.0, 0.0)),
                            sign * math.radians(max_deg) * down) @ q

def bake_action(tgt, fbx_path, action_name, out_fps=24, in_place=True,
                max_seconds=0):
    """Impor FBX motion, bake jadi Action di rig target, kembalikan
    (action, jumlah_frame_output). Objek impor dibersihkan."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=fbx_path)
    imported = [o for o in bpy.data.objects if o not in before]
    src = next((o for o in imported if o.type == "ARMATURE"), None)
    if src is None:
        raise SystemExit(f"FBX tidak berisi armature: {fbx_path}")
    src_fps = bpy.context.scene.render.fps or 60
    mapping = build_map(src, tgt)
    missing = [t for t in ALIASES if t not in mapping]
    print("MAPPED", len(mapping), "MISSING", missing, flush=True)
    if "Hips" not in mapping or len(mapping) < 10:
        raise SystemExit(f"Pemetaan tulang terlalu sedikit: {mapping}")

    src_action = src.animation_data.action if src.animation_data else None
    if src_action:
        f0, f1 = (int(round(v)) for v in src_action.frame_range)
    else:
        f0, f1 = bpy.context.scene.frame_start, bpy.context.scene.frame_end
    if max_seconds:
        f1 = min(f1, f0 + int(round(max_seconds * src_fps)) - 1)
    out_frames = max(2, int(round((f1 - f0) * out_fps / src_fps)) + 1)
    print("FRAMES", f0, f1, "src_fps", src_fps, "->", out_frames,
          "frame @", out_fps, flush=True)

    for pb in tgt.pose.bones:
        for con in pb.constraints:
            con.influence = 0.0
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector()
    if not tgt.animation_data:
        tgt.animation_data_create()
    old = bpy.data.actions.get(action_name)
    if old:
        bpy.data.actions.remove(old)
    action = bpy.data.actions.new(action_name)
    action.use_fake_user = True
    tgt.animation_data.action = action

    src_rest = {t: rest_world_rot(src, s) for t, s in mapping.items()}
    tgt_rest = {t: rest_world_rot(tgt, t) for t in mapping}
    src_hip_z = (src.matrix_world @ src.data.bones[mapping["Hips"]].head_local).z
    tgt_hip_z = (tgt.matrix_world @ tgt.data.bones["Hips"].head_local).z
    hip_ratio = tgt_hip_z / src_hip_z if src_hip_z else 1.0
    print("HIP_RATIO", round(hip_ratio, 3), flush=True)

    ordered = sorted(mapping, key=lambda t: len(tgt.data.bones[t].parent_recursive))
    tgt_inv = tgt.matrix_world.inverted()
    tgt_rest_local = {t: tgt.data.bones[t].matrix_local for t in mapping}
    for i in range(out_frames):
        src_frame = f0 + i * src_fps / out_fps
        whole = int(math.floor(src_frame))
        bpy.context.scene.frame_set(whole, subframe=src_frame - whole)
        dg = bpy.context.evaluated_depsgraph_get()
        src_eval = src.evaluated_get(dg)
        want_local = {}
        for t in ordered:
            s = mapping[t]
            src_world = src_eval.matrix_world @ src_eval.pose.bones[s].matrix
            delta = src_world.to_quaternion() @ src_rest[t].inverted()
            want_world_rot = delta @ tgt_rest[t]
            if t.startswith(("UpperArm.", "Forearm.")):
                want_world_rot = abduct_quat(
                    want_world_rot, t[-1],
                    44.0 if t.startswith("UpperArm") else 20.0)
            pb = tgt.pose.bones[t]
            head_world = tgt.matrix_world @ tgt.data.bones[t].head_local
            if t in ("Neck", "Head"):
                head_world = head_world.copy()
                head_world.z += 0.035
            if t == "Hips":
                src_head = src_world.translation
                src_rest_head = src.matrix_world @ src.data.bones[s].head_local
                offset = (src_head - src_rest_head) * hip_ratio
                if in_place:
                    offset.x = 0.0
                    offset.y = 0.0
                head_world = head_world + offset
            want = Matrix.Translation(head_world) @ want_world_rot.to_matrix().to_4x4()
            want_local[t] = tgt_inv @ want
            parent = tgt.data.bones[t].parent
            if parent and parent.name in want_local:
                rest_rel = tgt_rest_local[parent.name].inverted() @ tgt_rest_local[t]
                basis = rest_rel.inverted() @ want_local[parent.name].inverted() @ want_local[t]
            elif parent:
                rest_rel = parent.matrix_local.inverted() @ tgt_rest_local[t]
                basis = rest_rel.inverted() @ parent.matrix_local.inverted() @ want_local[t]
            else:
                basis = tgt_rest_local[t].inverted() @ want_local[t]
            pb.rotation_quaternion = basis.to_quaternion()
            if t in ("Hips", "Neck", "Head"):
                pb.location = basis.translation
            pb.keyframe_insert("rotation_quaternion", frame=i + 1)
            if t in ("Hips", "Root", "Neck", "Head"):
                pb.keyframe_insert("location", frame=i + 1)

    for o in imported:
        bpy.data.objects.remove(o, do_unlink=True)
    for act in list(bpy.data.actions):
        if act is not action and act.users == 0 and "|" in act.name:
            bpy.data.actions.remove(act)
    bpy.context.scene.render.fps = out_fps
    bpy.context.scene.frame_set(1)
    return action, out_frames


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    p = argparse.ArgumentParser()
    p.add_argument("--fbx", required=True)
    p.add_argument("--action", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--target", default="ARM_Naoki")
    p.add_argument("--out-fps", type=int, default=24)
    p.add_argument("--max-seconds", type=float, default=0)
    p.add_argument("--keep-drift", action="store_true",
                   help="jangan buang drift horizontal Hips (default in-place)")
    args = p.parse_args(argv)
    tgt = bpy.data.objects[args.target]
    action, frames = bake_action(tgt, args.fbx, args.action,
                                 out_fps=args.out_fps,
                                 in_place=not args.keep_drift,
                                 max_seconds=args.max_seconds)
    bpy.ops.wm.save_as_mainfile(filepath=args.out)
    print("RETARGET_DONE", args.action, "frames", frames, "->", args.out)


if __name__ == "__main__":
    main()
