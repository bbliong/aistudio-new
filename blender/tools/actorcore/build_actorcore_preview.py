#!/usr/bin/env python3
"""Bake 10 motion gratis ActorCore ke rig Naoki, ekspor GLB klip
armature-only + manifest untuk halaman preview-motion.

Jalankan headless dari root repo:
  blender -b --python blender/tools/actorcore/build_actorcore_preview.py

Sumber FBX mentah (lisensi Reallusion) di
blender/library/motion-library/actorcore/source/ — tidak di-commit.
Walk dan Catwalk memakai segmen loop supaya preview berputar mulus;
segmen start/end tidak dipakai. Semua klip in-place @24fps.
Master Naoki.blend hanya dibaca, tidak pernah disimpan.
"""
import hashlib
import importlib.util
import json
import os
import sys

import bpy

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SRC = os.path.join(REPO, "blender/library/motion-library/actorcore/source")
OUT_GLB = os.path.join(REPO, "shared/animations/actorcore_naoki.glb")
OUT_MANIFEST = os.path.join(REPO, "shared/animations/actorcore_manifest.json")
OUT_BLEND = "/tmp/Naoki_ActorCore_actions.blend"

CLIPS = [
    # (file sumber, nama action, slug, label Indonesia)
    ("male-idle_279398.fbx", "AC_idle", "ac-idle", "Diam santai (ActorCore)"),
    ("walk-2loop-379004.fbx", "AC_walk", "ac-walk", "Jalan (ActorCore)"),
    ("stand-talk-378997.fbx", "AC_stand-talk", "ac-stand-talk",
     "Bicara sambil berdiri (ActorCore)"),
    ("dance-graceful-378939.fbx", "AC_dance-graceful", "ac-dance-graceful",
     "Dance anggun (ActorCore)"),
    ("sit-talk-378925.fbx", "AC_sit-talk", "ac-sit-talk",
     "Bicara sambil duduk (ActorCore)"),
    ("stand-to-sit-378902.fbx", "AC_stand-to-sit", "ac-stand-to-sit",
     "Berdiri lalu duduk (ActorCore)"),
    ("relax-378947.fbx", "AC_relax", "ac-relax",
     "Rileks (ActorCore)"),
    ("catwalk-loop-378982.fbx", "AC_catwalk", "ac-catwalk",
     "Jalan catwalk (ActorCore)"),
    ("aerobic-dance_315220.fbx", "AC_aerobic-dance", "ac-aerobic-dance",
     "Dance aerobik (ActorCore)"),
    ("f_h_magespellcast_05.fbx", "AC_spell-cast", "ac-spell-cast",
     "Mantra sihir (ActorCore)"),
]


def load_retarget():
    path = os.path.join(os.path.dirname(__file__), "retarget_actorcore.py")
    spec = importlib.util.spec_from_file_location("retarget_actorcore", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def export_glb(target_arm, actions, out_path):
    """Pola sama dengan retarget_mesh2motion.export_glb."""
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
    rt = load_retarget()
    bpy.ops.wm.open_mainfile(
        filepath=os.path.join(REPO, "blender/characters/naoki/Naoki.blend"))
    tgt = bpy.data.objects["ARM_Naoki"]
    # Buang objek lain dari memori supaya bake per-frame cepat.
    for obj in list(bpy.data.objects):
        if obj is not tgt:
            bpy.data.objects.remove(obj, do_unlink=True)
    actions, entries = {}, []
    for fname, action_name, slug, label in CLIPS:
        act, frames = rt.bake_action(
            tgt, os.path.join(SRC, fname), action_name,
            out_fps=24, in_place=True)
        actions[action_name] = (act, frames)
        entries.append({"action": action_name, "clip": slug, "label": label,
                        "frames": frames,
                        "durationSec": round(frames / 24, 3),
                        "source": "ActorCore (gratis)"})
        print(f"[ac] OK {slug} -> {action_name} {frames} frame", flush=True)
    # Simpan salinan armature+actions untuk QA render / gabung master nanti.
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    export_glb(tgt, actions, OUT_GLB)
    print(f"[ac] ekspor {len(actions)} klip -> {OUT_GLB} "
          f"({os.path.getsize(OUT_GLB) / 1024:.0f} KB)", flush=True)
    manifest = {"naoki": {"glb": "/shared/animations/actorcore_naoki.glb",
                          "glbHash": hashlib.sha256(
                              open(OUT_GLB, "rb").read()).hexdigest()[:12],
                          "source": "ActorCore (gratis)", "fps": 24,
                          "clips": entries}}
    with open(OUT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print(f"[ac] manifest -> {OUT_MANIFEST}", flush=True)


if __name__ == "__main__":
    main()
