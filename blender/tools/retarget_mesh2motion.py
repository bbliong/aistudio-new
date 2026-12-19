#!/usr/bin/env python3
"""Retarget motion Mesh2Motion (CC0) ke rig Naoki / Popo, bake jadi Action,
ekspor GLB klip armature-only (pola halo_clips_all / katalog200).

Jalankan headless dari root repo:
  blender -b --python blender/tools/retarget_mesh2motion.py -- \
      --char naoki --clips walk-happy,dance-simple \
      --out shared/animations/mesh2motion_naoki.glb \
      --manifest shared/animations/mesh2motion_manifest.json

Metode: rotasi dunia tulang sumber disalin ke tulang target (sumbu tulang
kedua rig sama-sama Y=arah tulang; lengan/tangan/kaki Naoki perlu flip
180 derajat di sumbu Y karena konvensi X/Z-nya terbalik dari Mesh2Motion).
Spine Popo memakai delta dari rest agar badan tetap tegak (fox quadruped).
Translasi Hips = rest target + delta sumber terskala, drift horizontal
dibuang (klip in-place untuk preview).
"""
import argparse
import hashlib
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LIB = os.path.join(REPO, "blender/library/motion-library/mesh2motion")

FLIP_Y = Matrix.Diagonal((-1.0, 1.0, -1.0, 1.0))  # rotasi 180 di sumbu tulang

# mode: "copy" rotasi dunia langsung, "flip" copy+flip Y, "delta" delta rest
HUMAN_MAP = {
    "pelvis": ("Hips", "copy"),
    "spine_01": ("Spine", "copy"),
    "spine_03": ("Chest", "copy"),
    "neck_01": ("Neck", "delta"),
    "head": ("Head", "delta"),
}
for side, S in (("l", "L"), ("r", "R")):
    HUMAN_MAP[f"clavicle_{side}"] = (f"Shoulder.{S}", "copy")
    HUMAN_MAP[f"upperarm_{side}"] = (f"UpperArm.{S}", "flip")
    HUMAN_MAP[f"lowerarm_{side}"] = (f"Forearm.{S}", "flip")
    HUMAN_MAP[f"hand_{side}"] = (f"Hand.{S}", "flip")
    HUMAN_MAP[f"thigh_{side}"] = (f"Thigh.{S}", "copy")
    HUMAN_MAP[f"calf_{side}"] = (f"Shin.{S}", "copy")
    HUMAN_MAP[f"foot_{side}"] = (f"Foot.{S}", "flip")
    for src, dst in (("thumb", "FingerThumb"), ("index", "FingerIndex"),
                     ("middle", "FingerMiddle"), ("pinky", "FingerPinky")):
        HUMAN_MAP[f"{src}_01_{side}"] = (f"{dst}1.{S}", "flip")
        HUMAN_MAP[f"{src}_02_{side}"] = (f"{dst}2.{S}", "flip")

FOX_MAP = {
    "hips": ("Hips", "delta"),
    "spine_2": ("Spine", "delta"),
    "chest": ("Chest", "delta"),
    "head": ("Head", "delta"),
    "tail_1": ("Tail.01", "copy"),
    "tail_2": ("Tail.02", "copy"),
    "tail_3": ("Tail.03", "copy"),
    "tail_4": ("Tail.04", "copy"),
}
for side, S in (("l", "L"), ("r", "R")):
    FOX_MAP[f"front_leg_shoulder_{side}"] = (f"Shoulder.{S}", "copy")
    FOX_MAP[f"front_leg_upper_{side}"] = (f"UpperArm.{S}", "copy")
    FOX_MAP[f"front_leg_lower_{side}"] = (f"Forearm.{S}", "copy")
    FOX_MAP[f"front_leg_foot_{side}"] = (f"Hand.{S}", "copy")
    FOX_MAP[f"back_leg_upper_{side}"] = (f"Thigh.{S}", "copy")
    FOX_MAP[f"back_leg_lower_{side}"] = (f"Shin.{S}", "copy")
    FOX_MAP[f"back_leg_foot_{side}"] = (f"Foot.{S}", "copy")
    FOX_MAP[f"ear_1_{side}"] = (f"Ear.{S}", "copy")
    FOX_MAP[f"ear_2_{side}"] = (f"EarTip.{S}", "copy")


# Klip Popo yang dimainkan dari pose duduk kucing (bukan berdiri biped).
POPO_SIT_CLIPS = {"idle", "idle-alert", "sit", "sleep", "scratch-ear",
                  "howl", "bark", "bite", "shake-off"}
SIT_BASE = {}  # nama tulang -> (rotasi dunia 3x3, posisi hips) pose duduk


def abduct(rot3, side, max_deg):
    """Geser lengan menjauhi torso: rotasi dunia seputar sumbu Y (depan
    karakter -Y), besar sebanding seberapa mengarah ke bawah lengan itu.
    Mencegah tangan tertutup/menembus badan hoodie Naoki yang lebar."""
    direction = rot3 @ Vector((0.0, 1.0, 0.0))  # sumbu tulang
    down = max(0.0, min(1.0, -direction.z))
    if down <= 0.01:
        return rot3
    sign = -1.0 if side == "L" else 1.0
    fwd = Matrix.Rotation(math.radians(-10.0) * down, 3, "X")
    return fwd @ Matrix.Rotation(sign * math.radians(max_deg) * down, 3, "Y") @ rot3


# Klip yang kedua tangannya rapat di tengah depan dada: didorong ke depan
# saja tidak cukup, tangan tetap tertutup siluet kepala/dada Naoki yang
# besar (berdoa paling parah: kepala menunduk menutupi tangan). Untuk klip
# ini tangan juga digeser keluar ke samping sampai |x| mencapai target,
# siku membuka keluar, pose aslinya tetap terbaca. Tepuk tangan (clapping)
# sengaja tidak masuk: tangannya memang harus bertemu di tengah.
SIDE_PUSH_CLIPS = {
    "pray": 0.48,             # berdoa: tangan rapat, kepala menunduk
                              # (target kecil: rotasi lengan bawah yang
                              #  panjang mengovershoot ke ~0,62 di ekspor)
    "shiver": 0.52,           # menggigil: tangan menyilang rapat di dada
    "sit-ground-crying": 0.52,
    "reject": 0.55,           # menolak: dua tangan mendorong ke depan
    "fishing-reel": 0.50,     # memutar reel rapat di depan perut
    "bow": 0.55,              # membungkuk: tangan rapat di sisi paha
}


def push_hands_out(target_arm, desired, clip=""):
    """Geser tangan Naoki yang masuk volume badan ke depan badan.

    Pose tangan di depan dada/perut (main gitar, hormat, berdoa, drum)
    hasil retarget sering berada di dalam jaket (setengah lebar 0,53,
    permukaan depan y=-0,32) atau rambut (0,50 / y=-0,37) sehingga
    tertutup badan di preview. Lengan atas diputar seputar sumbu dunia
    X (ke depan) dan Y (ke luar) secara iteratif sampai tangan berada
    di depan permukaan badan; rotasi dunia forearm/tangan dipertahankan
    supaya orientasi telapak tidak berubah. Tangan istirahat di sisi
    badan (|x|>=0,60) dan yang jauh di belakang (y>=0,35) tidak disentuh.
    Klip di SIDE_PUSH_CLIPS tangannya juga digeser keluar ke samping.
    """
    side_target = SIDE_PUSH_CLIPS.get(clip, 0.0)
    offset_bones = set()
    for side in ("L", "R"):
        upper = f"UpperArm.{side}"
        if upper not in desired or f"Hand.{side}" not in desired:
            continue
        sign = 1.0 if side == "L" else -1.0
        # Posisi playback ditentukan rantai parent (location anak tidak
        # di-keyframe), jadi nolkan location rantai lengan dan terapkan
        # ulang rotasi desired sebelum mengukur posisi tangan.
        for bone in (upper, f"Forearm.{side}", f"Hand.{side}"):
            pb = target_arm.pose.bones[bone]
            pb.location = (0.0, 0.0, 0.0)
            bpy.context.view_layer.update()
            pb.matrix = (Matrix.Translation(pb.matrix.translation.copy())
                         @ desired[bone])
            bpy.context.view_layer.update()
        bpy.context.view_layer.update()
        head_zone = target_arm.pose.bones[f"Hand.{side}"].matrix.translation.z > 1.35
        for _ in range(4):
            bpy.context.view_layer.update()
            p = target_arm.pose.bones[f"Hand.{side}"].matrix.translation.copy()
            y_front = -0.37 if p.z > 1.1 else -0.32
            in_body = (abs(p.x) < 0.60 and -0.40 < p.y < 0.35
                       and 0.65 < p.z < 1.85 and p.y > y_front - 0.03)
            # Tangan rapat di tengah dada klip SIDE_PUSH: walau sudah di
            # depan permukaan jaket, tetap tertutup siluet kepala/dada.
            side_push = (side_target and abs(p.x) < side_target
                         and -0.75 < p.y < 0.10 and 0.55 < p.z < 1.85)
            if not (in_body or side_push):
                break
            target_y = y_front - 0.10
            target_x = p.x
            if head_zone and abs(p.x) < 0.58:
                target_x = sign * 0.62  # zona kepala: keluar dari rambut
            if side_push:
                target_x = sign * side_target
                target_y = min(p.y, y_front - 0.16)
            delta = Vector((target_x - p.x, target_y - p.y))
            if delta.length < 0.02:
                break
            base_rot = desired[upper].to_3x3()
            fore = f"Forearm.{side}"
            base_fore = desired[fore].to_3x3() if fore in desired else None
            upper_pb = target_arm.pose.bones[upper]
            upper_pos = upper_pb.matrix.translation.copy()

            def apply(a, b):
                rot = (Matrix.Rotation(b, 3, "Y")
                       @ Matrix.Rotation(a, 3, "X") @ base_rot)
                upper_pb.location = (0.0, 0.0, 0.0)
                bpy.context.view_layer.update()
                upper_pb.matrix = (Matrix.Translation(
                    upper_pb.matrix.translation.copy()) @ rot.to_4x4())
                bpy.context.view_layer.update()
                for bone in (f"Forearm.{side}", f"Hand.{side}"):
                    pb = target_arm.pose.bones[bone]
                    pb.location = (0.0, 0.0, 0.0)
                    bpy.context.view_layer.update()
                    bone_rot = desired[bone]
                    if bone == fore and base_fore is not None:
                        # Rotasi yang sama ke forearm: tangan bergeser
                        # mengelilingi bahu, bukan hanya siku yang pindah.
                        bone_rot = (Matrix.Rotation(b, 3, "Y")
                                    @ Matrix.Rotation(a, 3, "X")
                                    @ base_fore).to_4x4()
                    pb.matrix = (Matrix.Translation(pb.matrix.translation.copy())
                                 @ bone_rot)
                    bpy.context.view_layer.update()
                # Nilai posisi playback sebenarnya: location anak tidak
                # di-keyframe, jadi nolkan sebelum mengukur tangan.
                for bone in (upper, f"Forearm.{side}", f"Hand.{side}"):
                    target_arm.pose.bones[bone].location = (0.0, 0.0, 0.0)
                bpy.context.view_layer.update()
                return target_arm.pose.bones[f"Hand.{side}"].matrix.translation.copy()

            p0 = apply(0.0, 0.0)
            eps = 0.05
            pa = apply(eps, 0.0)
            pb_ = apply(0.0, eps)
            ja = Vector(((pa.x - p0.x) / eps, (pa.y - p0.y) / eps))
            jb = Vector(((pb_.x - p0.x) / eps, (pb_.y - p0.y) / eps))
            det = ja.x * jb.y - ja.y * jb.x
            if abs(det) < 1e-4:
                apply(0.0, 0.0)
                break
            a = (delta.x * jb.y - delta.y * jb.x) / det
            b = (ja.x * delta.y - ja.y * delta.x) / det
            a = max(-0.5, min(0.5, a))
            b = max(-0.5, min(0.5, b))
            apply(a, b)
            desired[upper] = (Matrix.Rotation(b, 3, "Y")
                              @ Matrix.Rotation(a, 3, "X")
                              @ base_rot).to_4x4()
            if base_fore is not None:
                desired[fore] = (Matrix.Rotation(b, 3, "Y")
                                 @ Matrix.Rotation(a, 3, "X")
                                 @ base_fore).to_4x4()
        # Rotasi saja sering tidak cukup (tangan drum/berdoa tetap di
        # dalam jaket): geser bahu ke depan (tulang lengan connected,
        # location forearm/tangan dikunci parent; bahu tidak connected),
        # location bahu di-keyframe supaya ikut ter-ekspor.
        bpy.context.view_layer.update()
        p = target_arm.pose.bones[f"Hand.{side}"].matrix.translation.copy()
        y_front = -0.37 if p.z > 1.1 else -0.32
        in_body = (abs(p.x) < 0.60 and -0.40 < p.y < 0.35
                   and 0.65 < p.z < 1.85 and p.y > y_front - 0.03)
        side_push = (side_target and abs(p.x) < side_target
                     and -0.75 < p.y < 0.10 and 0.55 < p.z < 1.85)
        if in_body or side_push:
            off_y = min(0.22, p.y - (y_front - 0.10)) if in_body else 0.0
            off_x = (sign * min(0.18, side_target - abs(p.x))
                     if side_push else 0.0)
            if off_y > 0.02 or abs(off_x) > 0.02:
                for bone, frac in ((f"Shoulder.{side}", 1.0),):
                    if bone not in desired:
                        continue
                    pb = target_arm.pose.bones[bone]
                    pb.matrix = (Matrix.Translation(
                        pb.matrix.translation.copy()
                        + Vector((off_x * frac, -off_y * frac, 0.0)))
                        @ desired[bone])
                    bpy.context.view_layer.update()
                    offset_bones.add(bone)
    return offset_bones


def capture_sit_base(target_arm):
    """Ambil pose duduk resmi Popo dari Action K200_A01 di master."""
    act = bpy.data.actions.get("K200_A01_DudukTegakMenatapKamera")
    if not act:
        print("[m2m] pose duduk K200_A01 tidak ada, Popo tetap berdiri")
        return
    if not target_arm.animation_data:
        target_arm.animation_data_create()
    target_arm.animation_data.use_nla = False
    target_arm.animation_data.action = act
    if act.slots:
        target_arm.animation_data.action_slot = act.slots[0]
    bpy.context.scene.frame_set(int(act.frame_range[1] // 2))
    bpy.context.view_layer.update()
    for pb in target_arm.pose.bones:
        SIT_BASE[pb.name] = (target_arm.matrix_world @ pb.matrix).to_3x3()
    hips = target_arm.matrix_world @ target_arm.pose.bones["Hips"].head
    SIT_BASE["__hips_pos__"] = hips.copy()
    target_arm.animation_data.action = None
    for pb in target_arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    print("[m2m] pose duduk Popo tertangkap, hips z",
          round(hips.z, 3), flush=True)

CHARS = {
    "naoki": dict(blend="blender/characters/naoki/Naoki.blend", arm="ARM_Naoki",
                  rig="human", mapping=HUMAN_MAP, hips_src="pelvis"),
    "popo": dict(blend="blender/characters/popo/Popo.blend", arm="ARM_Popo",
                 rig="fox", mapping=FOX_MAP, hips_src="hips"),
}


def rest_world(arm_obj, bone_name):
    return arm_obj.matrix_world @ arm_obj.data.bones[bone_name].matrix_local


def bake_clip(char, cfg, clip, target_arm):
    """Impor satu GLB Mesh2Motion, bake ke Action baru di target_arm."""
    src_path = os.path.join(LIB, cfg["rig"], "animations", clip + ".glb")
    if not os.path.exists(src_path):
        return None, f"file tidak ada: {src_path}"
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=src_path)
    new_objs = [o for o in bpy.data.objects if o not in before]
    src_arm = next((o for o in new_objs if o.type == "ARMATURE"), None)
    if src_arm is None:
        for o in new_objs:
            bpy.data.objects.remove(o, do_unlink=True)
        return None, "tidak ada armature di GLB sumber"

    mapping = {s: t for s, t in cfg["mapping"].items()
               if s in src_arm.data.bones and t[0] in target_arm.data.bones}
    # urutan top-down mengikuti hierarki target
    order = sorted(mapping.items(),
                   key=lambda kv: len(target_arm.data.bones[kv[1][0]].parent_recursive))
    src_rest = {s: rest_world(src_arm, s) for s in mapping}
    tgt_rest = {t[0]: rest_world(target_arm, t[0]) for t in mapping.values()}
    hips_src, hips_tgt = cfg["hips_src"], "Hips"
    scale = (tgt_rest[hips_tgt].translation.z /
             max(0.01, src_rest[hips_src].translation.z))
    scale = min(1.2, max(0.25, scale * 1.35))  # bob/naik-turun terasa, tidak tenggelam

    act_src = src_arm.animation_data.action if src_arm.animation_data else None
    f0, f1 = (1, 1)
    if act_src:
        f0, f1 = int(math.floor(act_src.frame_range[0])), int(math.ceil(act_src.frame_range[1]))
    length = max(2, f1 - f0 + 1)

    act = bpy.data.actions.new(name=f"M2M_{clip}")
    act.use_fake_user = True
    if not target_arm.animation_data:
        target_arm.animation_data_create()
    target_arm.animation_data.action = act
    for pb in target_arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)

    sitting = char == "popo" and clip in POPO_SIT_CLIPS and bool(SIT_BASE)
    scene = bpy.context.scene
    for i in range(length):
        scene.frame_set(f0 + i)
        bpy.context.view_layer.update()
        desired = {}
        for s, (t, mode) in mapping.items():
            src_world = src_arm.matrix_world @ src_arm.pose.bones[s].matrix
            if mode == "delta":
                delta = src_world.to_3x3() @ src_rest[s].to_3x3().inverted()
                rot = delta @ tgt_rest[t].to_3x3()
            elif mode == "flip":
                rot = src_world.to_3x3() @ FLIP_Y.to_3x3()
            else:
                rot = src_world.to_3x3()
            if char == "naoki" and t.startswith(("UpperArm.", "Forearm.")):
                rot = abduct(rot, t[-1], 38.0 if t.startswith("UpperArm") else 18.0)
            if sitting and t in SIT_BASE and not t.startswith(("Tail", "Ear")):
                delta = src_world.to_3x3() @ src_rest[s].to_3x3().inverted()
                if t.startswith(("Thigh", "Shin", "Foot")) or t == "Hips":
                    factor = 0.10
                elif t.startswith(("UpperArm", "Forearm", "Hand", "Shoulder")):
                    factor = 0.35
                else:
                    factor = 0.6
                damped = Quaternion().slerp(delta.to_quaternion(), factor)
                rot = damped.to_matrix() @ SIT_BASE[t]
            desired[t] = rot.to_4x4()
        # translasi hips: rest target + delta vertikal sumber terskala
        src_hips = (src_arm.matrix_world @ src_arm.pose.bones[hips_src].matrix).translation
        dz = (src_hips.z - src_rest[hips_src].translation.z) * scale
        hips_pos = tgt_rest[hips_tgt].translation.copy()
        hips_pos.z = max(0.04, hips_pos.z + dz)
        if sitting:
            hips_pos = SIT_BASE["__hips_pos__"].copy()
            hips_pos.z += dz * 0.3
        for s, (t, mode) in order:
            pb = target_arm.pose.bones[t]
            bpy.context.view_layer.update()
            pos = hips_pos if t == hips_tgt else pb.matrix.translation.copy()
            if char == "naoki" and t in ("Neck", "Head"):
                pos = pos.copy()
                pos.z += 0.035 if t == "Neck" else 0.035
            pb.matrix = Matrix.Translation(pos) @ desired[t]
            bpy.context.view_layer.update()
        offset_bones = (push_hands_out(target_arm, desired, clip)
                        if char == "naoki" else set())
        for s, (t, mode) in order:
            pb = target_arm.pose.bones[t]
            pb.keyframe_insert("rotation_quaternion", frame=i + 1)
            if (t == hips_tgt
                    or (char == "naoki" and (t in ("Neck", "Head")
                        or t.startswith("Shoulder.")))):
                pb.keyframe_insert("location", frame=i + 1)
    for o in new_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    if act_src and act_src.users == 0:
        bpy.data.actions.remove(act_src)
    return (act, length), None


def export_glb(target_arm, actions, out_path):
    """Ekspor armature-only + semua Action retarget (pola katalog200)."""
    for obj in list(bpy.data.objects):
        if obj is not target_arm:
            bpy.data.objects.remove(obj, do_unlink=True)
    target_arm.parent = None
    target_arm.scale = (1.0, 1.0, 1.0)
    target_arm.location = (0.0, 0.0, 0.0)
    target_arm.rotation_euler = (0.0, 0.0, 0.0)
    ad = target_arm.animation_data
    ad.action = None
    ad.use_nla = True
    for tr in list(ad.nla_tracks):
        ad.nla_tracks.remove(tr)
    for act in list(bpy.data.actions):
        if act.name not in actions:
            bpy.data.actions.remove(act)
    for name, (act, length) in actions.items():
        act.use_frame_range = True
        act.frame_start = 1.0
        act.frame_end = float(length)
        tr = ad.nla_tracks.new()
        tr.name = name
        strip = tr.strips.new(name, 1, act)
        strip.action_frame_start = 1.0
        strip.action_frame_end = float(length)
        if hasattr(act, "slots") and act.slots:
            strip.action_slot = act.slots[0]
    bpy.context.view_layer.objects.active = target_arm
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.data.objects:
        o.select_set(False)
    target_arm.select_set(True)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out_path, export_format="GLB", use_selection=True,
        export_animations=True, export_animation_mode="NLA_TRACKS",
        export_force_sampling=True, export_frame_step=1,
        export_optimize_animation_size=True, export_yup=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--char", required=True, choices=sorted(CHARS))
    ap.add_argument("--clips", required=True, help="daftar klip pisah koma, tanpa .glb")
    ap.add_argument("--out", required=True)
    ap.add_argument("--manifest", default="")
    args = ap.parse_args(argv)
    cfg = CHARS[args.char]
    clips = [c.strip() for c in args.clips.split(",") if c.strip()]

    bpy.ops.wm.open_mainfile(filepath=os.path.join(REPO, cfg["blend"]))
    bpy.context.scene.render.fps = 24
    target_arm = bpy.data.objects[cfg["arm"]]
    if args.char == "popo":
        capture_sit_base(target_arm)
    # Buang semua objek lain dari memori: depsgraph master penuh props/mesh
    # membuat bake per-frame sangat lambat. File master tidak pernah disimpan.
    for obj in list(bpy.data.objects):
        if obj is not target_arm:
            bpy.data.objects.remove(obj, do_unlink=True)
    actions, failed = {}, []
    for clip in clips:
        result, err = bake_clip(args.char, cfg, clip, target_arm)
        if err:
            failed.append({"clip": clip, "error": err})
            print(f"[m2m] GAGAL {clip}: {err}", flush=True)
        else:
            act, length = result
            actions[act.name] = (act, length)
            print(f"[m2m] OK {clip} -> {act.name} {length} frame", flush=True)
    out_path = args.out if os.path.isabs(args.out) else os.path.join(REPO, args.out)
    export_glb(target_arm, actions, out_path)
    print(f"[m2m] ekspor {len(actions)} klip -> {out_path} "
          f"({os.path.getsize(out_path) / 1024:.0f} KB), gagal {len(failed)}", flush=True)
    if args.manifest:
        mpath = args.manifest if os.path.isabs(args.manifest) else os.path.join(REPO, args.manifest)
        manifest = {}
        if os.path.exists(mpath):
            manifest = json.loads(open(mpath, encoding="utf-8").read())
        manifest[args.char] = {
            "glb": "/shared/animations/" + os.path.basename(out_path),
            # Hash isi GLB: halaman preview-motion memuat ?v=<hash> supaya
            # build baru tidak tertahan cache browser (max-age 86400).
            "glbHash": hashlib.sha256(open(out_path, "rb").read()).hexdigest()[:12],
            "source": "Mesh2Motion (CC0)",
            "fps": 24,
            "clips": [{"action": name, "clip": name[4:], "frames": length,
                       "durationSec": round(length / 24, 3),
                        "pose": "duduk" if name[4:] in POPO_SIT_CLIPS and args.char == "popo" else "berdiri"}
                      for name, (act, length) in actions.items()],
            "failed": failed,
        }
        with open(mpath, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=1, ensure_ascii=False)
            f.write("\n")
        print(f"[m2m] manifest -> {mpath}", flush=True)


if __name__ == "__main__":
    main()
