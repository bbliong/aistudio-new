#!/usr/bin/env python3
"""Retarget animasi Meshy AI (GLB, skeleton biped Mixamo) ke rig Naoki.

Sumber: file GLB animate hasil ekspor Meshy (mis. model "Grumpy Little Knight"
berisi klip Running, Walking, Heavy_Hammer_Swing). File sumber bisa berisi
beberapa animasi sekaligus; semua/`--clips` diproses ke satu Action per klip
dengan awalan `MESHY_`.

Metode sama dengan `retarget_mixamo.py`: delta rotasi dunia dari rest Mixamo
diterapkan ke rest Naoki, arah tulang lengan/kaki disamakan ke sumber, lengan
dijauhkan sedikit dari torso hoodie, translasi Hips diskalakan rasio tinggi
dan drift horizontal di-detrend linear (klip in-place). Sumber 24 fps
(glTF mengonversi waktu ke frame sesuai fps scene), output 24 fps.

Jalankan headless dari root repo:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P blender/tools/retarget_meshy.py -- \
      --source blender/library/motion-library/meshy-cute/Grumpy_Little_Knight_animate.glb \
      --clips Running,Walking,Heavy_Hammer_Swing \
      --out shared/animations/meshy_naoki.glb \
      --manifest shared/animations/meshy_manifest.json

Proof visual (PNG per klip di folder output):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P blender/tools/retarget_meshy.py -- --proof-dir out/meshy-proof

CATATAN LISENSI: file sumber berasal dari akun Meshy Pro (lisensi komersial,
bukan CC0). Simpan file mentah hanya di folder library lokal; yang dipublish
ke repo adalah hasil retarget pada rig Naoki milik proyek.
"""
import argparse
import hashlib
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from retarget_mixamo import (  # noqa: E402
    ARM,
    BLEND,
    MAP,
    OUT_FPS,
    REPO,
    abduct,
    export_glb,
    render_proof,
    rest_world,
)

DEFAULT_SOURCE = os.path.join(
    REPO, "blender/library/motion-library/meshy-cute/Grumpy_Little_Knight_animate.glb"
)
PREFIX = "MESHY_"

LABELS = {
    "Running": "Berlari (Meshy AI)",
    "Walking": "Berjalan (Meshy AI)",
    "Heavy_Hammer_Swing": "Ayunan Palu Berat (Meshy AI)",
}

# clip source -> slug manifest/evaluasi
SLUGS = {
    "Running": "meshy-running",
    "Walking": "meshy-walking",
    "Heavy_Hammer_Swing": "meshy-heavy-hammer-swing",
}


def bake_clip(src_arm, src_action, clip_name, target_arm):
    """Bake satu Action GLB sumber ke Action `MESHY_<clip>` pada ARM_Naoki."""
    mapping = {s: t for s, t in MAP.items()
               if s in src_arm.data.bones and t[0] in target_arm.data.bones}
    if not mapping:
        return None, "tidak ada tulang Mixamo yang cocok di armature sumber"
    order = sorted(mapping.items(),
                   key=lambda kv: len(target_arm.data.bones[kv[1][0]].parent_recursive))

    src_rest = {s: rest_world(src_arm, s).to_3x3().normalized() for s in mapping}
    tgt_rest = {t[0]: rest_world(target_arm, t[0]).to_3x3().normalized()
                for t in mapping.values()}
    hips_src = "mixamorig:Hips"
    src_hips_rest = rest_world(src_arm, hips_src).translation.copy()
    tgt_hips_rest = rest_world(target_arm, "Hips").translation.copy()
    scale = tgt_hips_rest.z / max(0.01, src_hips_rest.z)

    # Sumber dan target sama-sama 24 fps; frame_range GLB sudah hasil konversi
    # glTF importer berdasarkan durasi detik.
    scene = bpy.context.scene
    src_ad = src_arm.animation_data or src_arm.animation_data_create()
    src_ad.use_nla = False
    src_ad.action = src_action
    if hasattr(src_action, "slots") and src_action.slots:
        src_ad.action_slot = src_action.slots[0]

    f0, f1 = src_action.frame_range[0], src_action.frame_range[1]
    length = max(2, int(round(f1 - f0)) + 1)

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

    act_name = f"{PREFIX}{clip_name}"
    old = bpy.data.actions.get(act_name)
    if old is not None:
        bpy.data.actions.remove(old)
    act = bpy.data.actions.new(name=act_name)
    act.use_fake_user = True
    if not target_arm.animation_data:
        target_arm.animation_data_create()
    tad = target_arm.animation_data
    tad.use_nla = False
    tad.action = act
    if hasattr(act, "slots") and act.slots:
        tad.action_slot = act.slots[0]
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
        for _s, (t, _align) in order:
            pb = target_arm.pose.bones[t]
            bpy.context.view_layer.update()
            pos = hips_pos if t == "Hips" else pb.matrix.translation.copy()
            pb.matrix = Matrix.Translation(pos) @ desired[t]
            bpy.context.view_layer.update()
            pb.keyframe_insert("rotation_quaternion", frame=i + 1)
            if t == "Hips":
                pb.keyframe_insert("location", frame=i + 1)
    act.use_frame_range = True
    act.frame_start = 1.0
    act.frame_end = float(length)
    return (act, length), None


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=DEFAULT_SOURCE, help="path GLB animate Meshy")
    ap.add_argument("--clips", default="", help="daftar klip pisah koma; kosong = semua")
    ap.add_argument("--out", default="shared/animations/meshy_naoki.glb")
    ap.add_argument("--manifest", default="shared/animations/meshy_manifest.json")
    ap.add_argument("--proof-dir", default="")
    args = ap.parse_args(argv)

    source = args.source if os.path.isabs(args.source) else os.path.join(REPO, args.source)
    if not os.path.exists(source):
        raise SystemExit(f"file sumber tidak ditemukan: {source}")

    bpy.ops.wm.open_mainfile(filepath=BLEND)
    bpy.context.scene.render.fps = int(OUT_FPS)
    target_arm = bpy.data.objects[ARM]

    if args.proof_dir:
        for obj in bpy.data.objects:
            if obj is not target_arm:
                obj.hide_viewport = True
    else:
        # Bake lebih cepat tanpa depsgraph mesh Naoki; master tidak disimpan.
        for obj in list(bpy.data.objects):
            if obj is not target_arm:
                bpy.data.objects.remove(obj, do_unlink=True)

    before_objs = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=source)
    new_objs = [o for o in bpy.data.objects if o not in before_objs]
    src_arm = next((o for o in new_objs if o.type == "ARMATURE"), None)
    if src_arm is None:
        raise SystemExit("armature tidak ditemukan di GLB sumber")
    # Buang mesh/objek sumber (termasuk Icosphere bawaan) agar rig Naoki bersih.
    for o in new_objs:
        if o is not src_arm:
            bpy.data.objects.remove(o, do_unlink=True)

    # Action hasil impor GLB terpasang sebagai NLA track / action aktif armature sumber.
    src_actions = {}
    src_ad = src_arm.animation_data
    if src_ad:
        for tr in src_ad.nla_tracks:
            for st in tr.strips:
                if st.action is not None:
                    src_actions[st.action.name] = st.action
        if src_ad.action is not None:
            src_actions[src_ad.action.name] = src_ad.action
    if not src_actions:
        raise SystemExit("tidak ada Action di GLB sumber")

    if args.clips.strip():
        clips = [c.strip() for c in args.clips.split(",") if c.strip()]
    else:
        clips = sorted(src_actions.keys())

    actions, failed = {}, []
    for clip in clips:
        src_act = src_actions.get(clip)
        if src_act is None:
            failed.append({"clip": clip, "error": "action tidak ada di GLB sumber"})
            print(f"[meshy] GAGAL {clip}: action tidak ada di GLB sumber", flush=True)
            continue
        result, err = bake_clip(src_arm, src_act, clip, target_arm)
        if err:
            failed.append({"clip": clip, "error": err})
            print(f"[meshy] GAGAL {clip}: {err}", flush=True)
            continue
        act, length = result
        actions[act.name] = (act, length)
        print(f"[meshy] OK {clip} -> {act.name} {length} frame", flush=True)

    if args.proof_dir:
        proof_dir = args.proof_dir if os.path.isabs(args.proof_dir) else os.path.join(REPO, args.proof_dir)
        render_proof(target_arm, actions, proof_dir)
        print(f"[meshy] proof -> {proof_dir}", flush=True)
        return

    # Buang armature sumber & action sumber sebelum ekspor.
    for tr in list(src_arm.animation_data.nla_tracks):
        src_arm.animation_data.nla_tracks.remove(tr)
    src_arm.animation_data.action = None
    bpy.data.objects.remove(src_arm, do_unlink=True)
    for name, act in list(src_actions.items()):
        if name not in actions and act.users == 0:
            bpy.data.actions.remove(act)

    out_path = args.out if os.path.isabs(args.out) else os.path.join(REPO, args.out)
    export_glb(target_arm, actions, out_path)
    print(f"[meshy] ekspor {len(actions)} klip -> {out_path} "
          f"({os.path.getsize(out_path) / 1024:.0f} KB), gagal {len(failed)}", flush=True)

    if args.manifest:
        mpath = args.manifest if os.path.isabs(args.manifest) else os.path.join(REPO, args.manifest)
        manifest = {"naoki": {
            "glb": "/shared/animations/" + os.path.basename(out_path),
            "glbHash": hashlib.sha256(open(out_path, "rb").read()).hexdigest()[:12],
            "source": "Meshy AI",
            "sourceFile": os.path.basename(source),
            "license": "Meshy Pro (commercial output; not CC0)",
            "fps": int(OUT_FPS),
            "clips": [{
                "action": name,
                "clip": SLUGS.get(name[len(PREFIX):], name[len(PREFIX):].lower().replace("_", "-")),
                "label": LABELS.get(name[len(PREFIX):], name[len(PREFIX):].replace("_", " ")),
                "frames": length,
                "durationSec": round(length / OUT_FPS, 3),
                "source": "Meshy AI",
            } for name, (act, length) in actions.items()],
            "failed": failed,
        }}
        os.makedirs(os.path.dirname(mpath), exist_ok=True)
        with open(mpath, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=1, ensure_ascii=False)
            f.write("\n")
        print(f"[meshy] manifest -> {mpath}", flush=True)


if __name__ == "__main__":
    main()
