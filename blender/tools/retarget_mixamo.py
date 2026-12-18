#!/usr/bin/env python3
"""Retarget motion Mixamo (FBX Without Skin, 30fps) ke rig Naoki, bake jadi
Action, ekspor GLB klip armature-only untuk preview-motion.

Jalankan headless dari root repo:
  blender -b --python blender/tools/retarget_mixamo.py -- \
      --clips Happy_Walk,Silly_Dancing \
      --out shared/animations/mixamo_naoki.glb \
      --manifest shared/animations/mixamo_manifest.json
  blender -b --python blender/tools/retarget_mixamo.py -- \
      --clips Happy_Walk --proof-dir /tmp/mixamo-proof

Metode: delta rotasi dunia dari rest Mixamo diterapkan ke rest Naoki
(twist terjaga), lalu arah tulang lengan/tangan/jari/kaki disamakan ke
arah tulang sumber (rest Naoki lengan turun, Mixamo T-pose — delta murni
membuat lengan menembus badan). Lengan dijauhkan sedikit dari torso
hoodie lebar. Translasi Hips: rest target + delta sumber terskala rasio
tinggi hips, drift horizontal di-detrend linear (klip in-place).
Sumber 30fps di-resample ke 24fps (pola preview-motion).
CATATAN LISENSI: FBX mentah Mixamo tidak boleh disebar ulang; yang
dipublish hanya GLB hasil retarget di karakter kita untuk preview project.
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
LIB = os.path.join(REPO, "blender/library/motion-library/mixamo")
BLEND = os.path.join(REPO, "blender/characters/naoki/Naoki.blend")
ARM = "ARM_Naoki"
SRC_FPS = 30.0
OUT_FPS = 24.0

LABELS = {
    "Angry": "Marah", "Blow_A_Kiss": "Tiup cium", "Bored": "Bosan",
    "Cheering": "Bersorak", "Chicken_Dance": "Dance ayam",
    "Clapping": "Tepuk tangan", "Crawling": "Merangkak",
    "Crying": "Menangis", "Drinking": "Minum",
    "Excited": "Kegirangan", "Falling_Down": "Jatuh",
    "Getting_Up": "Bangun berdiri", "Goalkeeper_Catch": "Menangkap bola",
    "Happy_Idle": "Diam ceria", "Happy_Walk": "Jalan ceria",
    "Head_Nod_Yes": "Mengangguk ya", "Hip_Hop_Dancing": "Dance hip hop",
    "Jumping": "Melompat", "Kicking": "Menendang",
    "Laughing": "Tertawa", "Looking_Around": "Melihat sekeliling",
    "Pointing": "Menunjuk", "Running": "Berlari",
    "Sad_Idle": "Diam sedih", "Sad_Walk": "Jalan sedih",
    "Shaking_Head_No": "Menggeleng tidak", "Shrugging": "Mengangkat bahu",
    "Silly_Dancing": "Dance lucu", "Sitting": "Duduk",
    "Sitting_Clap": "Duduk tepuk tangan", "Sitting_Idle": "Duduk santai",
    "Sitting_Laughing": "Duduk tertawa", "Sneaking_Forward": "Mengendap",
    "Standing_Idle": "Diam berdiri", "Standing_Up": "Berdiri dari duduk",
    "Talking": "Bicara", "Throwing": "Melempar",
    "Walking": "Berjalan", "Waving": "Melambai",
}

# tulang sumber -> (tulang target, samakan arah tulang?)
MAP = {
    "mixamorig:Hips": ("Hips", False),
    "mixamorig:Spine1": ("Spine", False),
    "mixamorig:Spine2": ("Chest", False),
    "mixamorig:Neck": ("Neck", False),
    "mixamorig:Head": ("Head", False),
}
for src_side, S in (("Left", "L"), ("Right", "R")):
    MAP[f"mixamorig:{src_side}Shoulder"] = (f"Shoulder.{S}", False)
    MAP[f"mixamorig:{src_side}Arm"] = (f"UpperArm.{S}", True)
    MAP[f"mixamorig:{src_side}ForeArm"] = (f"Forearm.{S}", True)
    MAP[f"mixamorig:{src_side}Hand"] = (f"Hand.{S}", True)
    MAP[f"mixamorig:{src_side}UpLeg"] = (f"Thigh.{S}", True)
    MAP[f"mixamorig:{src_side}Leg"] = (f"Shin.{S}", True)
    MAP[f"mixamorig:{src_side}Foot"] = (f"Foot.{S}", True)
    for src, dst in (("Thumb", "FingerThumb"), ("Index", "FingerIndex"),
                     ("Middle", "FingerMiddle"), ("Pinky", "FingerPinky")):
        MAP[f"mixamorig:{src_side}Hand{src}1"] = (f"{dst}1.{S}", True)
        MAP[f"mixamorig:{src_side}Hand{src}2"] = (f"{dst}2.{S}", True)


def abduct(rot3, side, max_deg):
    """Jauhkan lengan dari torso hoodie lebar (pola retarget_mesh2motion)."""
    direction = rot3 @ Vector((0.0, 1.0, 0.0))
    down = max(0.0, min(1.0, -direction.z))
    if down <= 0.01:
        return rot3
    sign = -1.0 if side == "L" else 1.0
    fwd = Matrix.Rotation(math.radians(-8.0) * down, 3, "X")
    return fwd @ Matrix.Rotation(sign * math.radians(max_deg) * down, 3, "Y") @ rot3


def rest_world(arm_obj, bone_name):
    return arm_obj.matrix_world @ arm_obj.data.bones[bone_name].matrix_local


def bake_clip(clip, target_arm):
    """Impor satu FBX Mixamo, bake ke Action baru di target_arm."""
    src_path = os.path.join(LIB, clip + ".fbx")
    if not os.path.exists(src_path):
        return None, f"file tidak ada: {src_path}"
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=src_path)
    new_objs = [o for o in bpy.data.objects if o not in before]
    src_arm = next((o for o in new_objs if o.type == "ARMATURE"), None)
    if src_arm is None:
        for o in new_objs:
            bpy.data.objects.remove(o, do_unlink=True)
        return None, "tidak ada armature di FBX sumber"

    mapping = {s: t for s, t in MAP.items()
               if s in src_arm.data.bones and t[0] in target_arm.data.bones}
    order = sorted(mapping.items(),
                   key=lambda kv: len(target_arm.data.bones[kv[1][0]].parent_recursive))
    # rotasi rest ternormalisasi (skala armature sumber 0.01, target ~0.68)
    src_rest = {s: rest_world(src_arm, s).to_3x3().normalized() for s in mapping}
    tgt_rest = {t[0]: rest_world(target_arm, t[0]).to_3x3().normalized()
                for t in mapping.values()}
    hips_src = "mixamorig:Hips"
    src_hips_rest = rest_world(src_arm, hips_src).translation.copy()
    tgt_hips_rest = rest_world(target_arm, "Hips").translation.copy()
    scale = tgt_hips_rest.z / max(0.01, src_hips_rest.z)

    act_src = src_arm.animation_data.action if src_arm.animation_data else None
    f0, f1 = (1.0, 1.0)
    if act_src:
        f0, f1 = act_src.frame_range[0], act_src.frame_range[1]
    length = max(2, int(round((f1 - f0) * OUT_FPS / SRC_FPS)) + 1)

    scene = bpy.context.scene
    # posisi hips sumber awal/akhir untuk detrend drift horizontal
    def src_hips_at(frame_float):
        scene.frame_set(int(math.floor(frame_float)),
                        subframe=frame_float - math.floor(frame_float))
        bpy.context.view_layer.update()
        return (src_arm.matrix_world
                @ src_arm.pose.bones[hips_src].matrix).translation.copy()

    hips_start = src_hips_at(f0)
    hips_end = src_hips_at(f1)
    drift = hips_end - hips_start
    drift.z = 0.0

    act = bpy.data.actions.new(name=f"MIX_{clip}")
    act.use_fake_user = True
    if not target_arm.animation_data:
        target_arm.animation_data_create()
    target_arm.animation_data.use_nla = False
    target_arm.animation_data.action = act
    if act.slots:
        target_arm.animation_data.action_slot = act.slots[0]
    for pb in target_arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)

    for i in range(length):
        src_frame = f0 + (f1 - f0) * i / max(1, length - 1)
        scene.frame_set(int(math.floor(src_frame)),
                        subframe=src_frame - math.floor(src_frame))
        bpy.context.view_layer.update()
        desired = {}
        for s, (t, align) in mapping.items():
            src_world = (src_arm.matrix_world
                         @ src_arm.pose.bones[s].matrix).to_3x3().normalized()
            delta = src_world @ src_rest[s].inverted()
            rot = delta @ tgt_rest[t]
            if align:
                y_cur = (rot @ Vector((0.0, 1.0, 0.0))).normalized()
                y_src = (src_world @ Vector((0.0, 1.0, 0.0))).normalized()
                if y_cur.dot(y_src) < 0.9999:
                    rot = y_cur.rotation_difference(y_src).to_matrix() @ rot
            if t.startswith(("UpperArm.", "Forearm.")):
                rot = abduct(rot, t[-1], 26.0 if t.startswith("UpperArm") else 10.0)
            desired[t] = rot.to_4x4()
        src_hips = (src_arm.matrix_world
                    @ src_arm.pose.bones[hips_src].matrix).translation
        delta_pos = (src_hips - hips_start
                     - drift * (i / max(1, length - 1))) * scale
        hips_pos = tgt_hips_rest + delta_pos
        hips_pos.z = max(0.03, hips_pos.z)
        for s, (t, align) in order:
            pb = target_arm.pose.bones[t]
            bpy.context.view_layer.update()
            pos = hips_pos if t == "Hips" else pb.matrix.translation.copy()
            pb.matrix = Matrix.Translation(pos) @ desired[t]
            bpy.context.view_layer.update()
            pb.keyframe_insert("rotation_quaternion", frame=i + 1)
            if t == "Hips":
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


def render_proof(target_arm, actions, proof_dir):
    """Render beberapa frame tiap klip untuk contact sheet QA visual."""
    os.makedirs(proof_dir, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "TEXTURE"
    scene.render.resolution_x = 360
    scene.render.resolution_y = 360
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    if scene.world:
        scene.world.color = (0.96, 0.90, 0.80)
    cam_data = bpy.data.cameras.new("ProofCam")
    cam = bpy.data.objects.new("ProofCam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (0.0, -3.4, 0.85)
    cam.rotation_euler = (math.radians(90), 0, 0)
    cam_data.lens = 50
    scene.camera = cam
    # tampilkan lagi mesh, sembunyikan objek non-mesh (props/kamera master)
    for obj in bpy.data.objects:
        obj.hide_viewport = False
        if obj.type not in ("MESH", "ARMATURE") and obj is not cam:
            obj.hide_render = True
    ad = target_arm.animation_data
    ad.use_nla = False
    for name, (act, length) in actions.items():
        ad.action = act
        if act.slots:
            ad.action_slot = act.slots[0]
        for j, frac in enumerate((0.05, 0.35, 0.65, 0.95)):
            scene.frame_set(max(1, int(round(1 + (length - 1) * frac))))
            scene.render.filepath = os.path.join(
                proof_dir, f"{name}_{j}.png")
            bpy.ops.render.render(write_still=True)
            print(f"[mix] proof {name} frame {scene.frame_current}", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--clips", required=True, help="daftar klip pisah koma, tanpa .fbx")
    ap.add_argument("--out", default="")
    ap.add_argument("--manifest", default="")
    ap.add_argument("--proof-dir", default="")
    args = ap.parse_args(argv)
    clips = [c.strip() for c in args.clips.split(",") if c.strip()]

    bpy.ops.wm.open_mainfile(filepath=BLEND)
    bpy.context.scene.render.fps = int(OUT_FPS)
    target_arm = bpy.data.objects[ARM]
    if not args.proof_dir:
        # depsgraph master penuh mesh membuat bake lambat; master tak disimpan
        for obj in list(bpy.data.objects):
            if obj is not target_arm:
                bpy.data.objects.remove(obj, do_unlink=True)
    else:
        # proof: mesh disembunyikan dari depsgraph selama bake (jauh lebih
        # cepat), ditampilkan lagi di render_proof
        for obj in bpy.data.objects:
            if obj is not target_arm:
                obj.hide_viewport = True
    actions, failed = {}, []
    for clip in clips:
        result, err = bake_clip(clip, target_arm)
        if err:
            failed.append({"clip": clip, "error": err})
            print(f"[mix] GAGAL {clip}: {err}", flush=True)
        else:
            act, length = result
            actions[act.name] = (act, length)
            print(f"[mix] OK {clip} -> {act.name} {length} frame", flush=True)
    if args.proof_dir:
        render_proof(target_arm, actions, args.proof_dir)
        return
    out_path = args.out if os.path.isabs(args.out) else os.path.join(REPO, args.out)
    export_glb(target_arm, actions, out_path)
    print(f"[mix] ekspor {len(actions)} klip -> {out_path} "
          f"({os.path.getsize(out_path) / 1024:.0f} KB), gagal {len(failed)}", flush=True)
    if args.manifest:
        mpath = (args.manifest if os.path.isabs(args.manifest)
                 else os.path.join(REPO, args.manifest))
        manifest = {"naoki": {
            "glb": "/shared/animations/" + os.path.basename(out_path),
            "glbHash": hashlib.sha256(open(out_path, "rb").read()).hexdigest()[:12],
            "source": "Mixamo",
            "fps": int(OUT_FPS),
            "clips": [{"action": name,
                       "clip": "mix-" + name[4:].lower().replace("_", "-"),
                       "label": LABELS.get(name[4:], name[4:].replace("_", " ")),
                       "frames": length,
                       "durationSec": round(length / OUT_FPS, 3),
                       "source": "Mixamo"}
                      for name, (act, length) in actions.items()],
            "failed": failed,
        }}
        with open(mpath, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=1, ensure_ascii=False)
            f.write("\n")
        print(f"[mix] manifest -> {mpath}", flush=True)


if __name__ == "__main__":
    main()
