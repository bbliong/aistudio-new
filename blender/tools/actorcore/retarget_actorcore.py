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


def main():
    argv = sys.argv[sys.argv.index("--") + 1:]
    p = argparse.ArgumentParser()
    p.add_argument("--fbx", required=True)
    p.add_argument("--action", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--target", default="ARM_Naoki")
    args = p.parse_args(argv)

    tgt = bpy.data.objects[args.target]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=args.fbx)
    imported = [o for o in bpy.data.objects if o not in before]
    src = next((o for o in imported if o.type == "ARMATURE"), None)
    if src is None:
        raise SystemExit("FBX tidak berisi armature")
    print("SRC_ARM", src.name, "bones", len(src.data.bones))
    print("SRC_BONES", [b.name for b in src.data.bones])

    mapping = build_map(src, tgt)
    print("MAPPED", len(mapping), mapping)
    missing = [t for t in ALIASES if t not in mapping]
    print("MISSING", missing)
    if "Hips" not in mapping or len(mapping) < 10:
        raise SystemExit(f"Pemetaan tulang terlalu sedikit: {mapping}")

    # Rentang frame dari action sumber.
    src_action = src.animation_data.action if src.animation_data else None
    if src_action:
        f0, f1 = (int(round(v)) for v in src_action.frame_range)
    else:
        f0, f1 = bpy.context.scene.frame_start, bpy.context.scene.frame_end
    print("FRAMES", f0, f1)

    # Matikan IK target supaya FK hasil retarget yang bermain.
    for pb in tgt.pose.bones:
        for con in pb.constraints:
            con.influence = 0.0
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector()
    if not tgt.animation_data:
        tgt.animation_data_create()
    action = bpy.data.actions.new(args.action)
    tgt.animation_data.action = action

    src_rest = {t: rest_world_rot(src, s) for t, s in mapping.items()}
    tgt_rest = {t: rest_world_rot(tgt, t) for t in mapping}
    # Rasio tinggi pinggul untuk koreksi proporsi bayi.
    src_hip_z = (src.matrix_world @ src.data.bones[mapping["Hips"]].head_local).z
    tgt_hip_z = (tgt.matrix_world @ tgt.data.bones["Hips"].head_local).z
    hip_ratio = tgt_hip_z / src_hip_z if src_hip_z else 1.0
    print("HIP_RATIO", round(hip_ratio, 3), "src_z", round(src_hip_z, 3),
          "tgt_z", round(tgt_hip_z, 3))

    # Urut induk ke anak menurut hierarki target.
    ordered = sorted(mapping, key=lambda t: len(tgt.data.bones[t].parent_recursive))
    tgt_inv = tgt.matrix_world.inverted()

    # Rest lokal target untuk hitung matrix_basis manual (tanpa update
    # depsgraph per tulang, yang sangat lambat dengan mesh besar).
    tgt_rest_local = {t: tgt.data.bones[t].matrix_local for t in mapping}
    for frame in range(f0, f1 + 1):
        bpy.context.scene.frame_set(frame)
        dg = bpy.context.evaluated_depsgraph_get()
        src_eval = src.evaluated_get(dg)
        want_local = {}  # matrix pose target dalam ruang armature
        for t in ordered:
            s = mapping[t]
            src_world = src_eval.matrix_world @ src_eval.pose.bones[s].matrix
            delta = src_world.to_quaternion() @ src_rest[t].inverted()
            want_world_rot = delta @ tgt_rest[t]
            pb = tgt.pose.bones[t]
            # Posisi kepala tulang target tetap dari rest (kecuali Hips).
            head_world = tgt.matrix_world @ tgt.data.bones[t].head_local
            if t == "Hips":
                src_head = src_world.translation
                src_rest_head = src.matrix_world @ src.data.bones[s].head_local
                offset = (src_head - src_rest_head) * hip_ratio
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
            if t == "Hips":
                pb.location = basis.translation
            pb.keyframe_insert("rotation_quaternion", frame=frame - f0 + 1)
            if t in ("Hips", "Root"):
                pb.keyframe_insert("location", frame=frame - f0 + 1)

    # Bersihkan objek impor, simpan hasil.
    for o in imported:
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=args.out)
    print("RETARGET_DONE", args.action, "frames", f1 - f0 + 1, "->", args.out)


main()
