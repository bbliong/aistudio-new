"""Export unified Showcase assets for the realtime Three.js Character Evaluation Studio:

1. `shared/characters/<cat>/<cat>_showcase.glb` + `<cat>_showcase_meta.json` for all 11 Halo cats:
   - Built from the latest approved master `blender/characters/<cat>/<Cat>.blend` (read-only).
   - Preserves all 38 bones, 4-finger morph targets, eye morphs, AND all 20 speech/expression
     morph targets on `SM_Rongga mulut` (`Mouth A..TD`, `Smile`, `Grin`, `Laugh`, `Frown`,
     `Quiver`, `Snarl`, `Smirk.L/R`, `Jaw Mid`, `Jaw Open`).
   - Bakes Cupi's Color Ramp heterochromia to packed sRGB textures & bakes COMBXYZ swatches to solid colors.
   - Leaves existing `<cat>_2d.glb` files untouched for 100% backwards compatibility.

2. `shared/animations/halo_clips_all.glb` + `shared/animations/halo_clips_manifest.json`:
   - Animation-only skeleton GLB containing ALL 71 Popo catalog Actions + 5 Extreme Expression
     3-phase clips (`EX_laugh`, `EX_cry`, `EX_angry`, `EX_fear`, `EX_shy`) baked at step=2 (12fps).
   - Directly playable on ALL 11 Halo cats in Three.js via identical 38-bone skeleton!

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P blender/tools/halo_cats/export_showcase_assets.py
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
BLENDER_ROOT = THIS_DIR.parents[1]
REPO_ROOT = BLENDER_ROOT.parent
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

import build_all_expressive as expr_mod
import build_popo_speech as speech_mod
from dialog_acting import EXTREME_EMOTIONS, EXTREME_LABELS

ALL_HALO_CATS = [
    "popo",
    "bambang",
    "belang",
    "bobol",
    "cupi",
    "ido",
    "ireng",
    "pobi",
    "pobo",
    "poncat",
    "pontu",
]

EXCLUDE_EXPORT_PREFIXES = (
    "WGT_",
    "Kamera",
    "Master Preview",
    "Lantai",
    "Bayangan",
    "SM_Bayangan",
    "SM_Kontak",
    "Jejak",
    "Jari tangan",
    "QA_",
    "Prop_",
    "Studio_",
    "SM_TanganKontur",
)

MOUTH_SHAPES = [k for k in speech_mod.POSES.keys() if k != "Basis"]


def bypass_bingo_lid_nodes():
    """Bypass BingoLid_* Mix nodes in memory so eye sclera/pupil textures export cleanly to glTF."""
    for mat in bpy.data.materials:
        if not mat.use_nodes or not mat.node_tree:
            continue
        nt = mat.node_tree
        lids = [n for n in nt.nodes if n.name.startswith("BingoLid_")]
        if not lids:
            continue
        em = next((n for n in nt.nodes if n.type == "EMISSION"), None)
        if not em:
            continue
        # Walk back to the first non-BingoLid color source feeding the chain
        src_sock = None
        for nd in nt.nodes:
            if nd.name == "BingoLid_MixTop" and nd.inputs[6].is_linked:
                src_sock = nd.inputs[6].links[0].from_socket
                break
        if src_sock is None:
            tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None)
            if tex:
                src_sock = tex.outputs["Color"]
        if src_sock is not None:
            for lk in list(em.inputs["Color"].links):
                nt.links.remove(lk)
            nt.links.new(src_sock, em.inputs["Color"])
        for n in lids:
            nt.nodes.remove(n)


def add_eye_norm_uv1():
    """Preserve existing UV0 (`Popo UV`) untouched and write normalized [0..1] eye UV1 for sliding eyelids."""
    for obj in bpy.data.objects:
        if obj.type != "MESH" or not obj.name.startswith("SM_Mata"):
            continue
        me = obj.data
        uv1 = me.uv_layers.get("UVMap_EyeNorm") or me.uv_layers.new(name="UVMap_EyeNorm")
        xs = [v.co.x for v in me.vertices]
        zs = [v.co.z for v in me.vertices]
        if not xs:
            continue
        xmin, xmax = min(xs), max(xs)
        zmin, zmax = min(zs), max(zs)
        dx = max(1e-5, xmax - xmin)
        dz = max(1e-5, zmax - zmin)
        for poly in me.polygons:
            for li in poly.loop_indices:
                v = me.vertices[me.loops[li].vertex_index]
                uv1.data[li].uv = ((v.co.x - xmin) / dx, (v.co.z - zmin) / dz)


def export_one_cat_showcase(cat_id: str):
    cap = cat_id.capitalize()
    src_blend = BLENDER_ROOT / "characters" / cat_id / f"{cap}.blend"
    out_dir = REPO_ROOT / "shared" / "characters" / cat_id
    out_glb = out_dir / f"{cat_id}_showcase.glb"
    out_meta = out_dir / f"{cat_id}_showcase_meta.json"
    existing_meta_path = out_dir / f"{cat_id}_2d_meta.json"

    bpy.ops.wm.open_mainfile(filepath=str(src_blend))
    scene = bpy.context.scene
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    root_empty = arm.parent

    # Preserve canonical scale metadata, then normalize armature root scale to (1,1,1)
    # to match halo_clips_all.glb and build_all_expressive.py
    scale = round(float(root_empty.scale.z), 4) if root_empty else 1.0
    l_arm = bpy.data.objects.get("SM_Lengan.L")
    paw_baked = bool(l_arm and l_arm.get("halo_paw_baked"))

    # Sample exact per-side head fur sRGB color BEFORE modifying materials (for sliding eyelids)
    eyelid_colors = {
        "L": expr_mod.sample_head_fur_srgb("L"),
        "R": expr_mod.sample_head_fur_srgb("R"),
    }

    if root_empty is not None:
        root_empty.scale = (1.0, 1.0, 1.0)
        root_empty.location = (0.0, 0.0, 0.0)
        root_empty.rotation_euler = (0.0, 0.0, 0.0)
    arm.location = (0.0, 0.0, 0.0)
    arm.rotation_euler = (0.0, 0.0, 0.0)
    arm.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()

    # Clear all animations/NLA so character GLB is pure rest-pose rig + morph targets (lightweight!)
    for obj in bpy.data.objects:
        if obj.animation_data:
            obj.animation_data.use_nla = False
            obj.animation_data.action = None
            for tr in list(obj.animation_data.nla_tracks):
                obj.animation_data.nla_tracks.remove(tr)
            for drv in list(obj.animation_data.drivers):
                obj.animation_data.drivers.remove(drv)
        if obj.type == "MESH" and obj.data.shape_keys and obj.data.shape_keys.animation_data:
            ad = obj.data.shape_keys.animation_data
            ad.action = None
            for drv in list(ad.drivers):
                ad.drivers.remove(drv)
            for kb in obj.data.shape_keys.key_blocks:
                kb.value = 0.0

    # Reset armature bones to pure rest pose
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
        for k in list(pb.keys()):
            if isinstance(pb[k], float):
                pb[k] = 0.0
    if "Head" in arm.pose.bones:
        arm.pose.bones["Head"]["Mulut Manual"] = 1.0
    bpy.context.view_layer.update()

    # Showcase uses black pupils and neutral white on Cupi's left. Keep the
    # right eye's original blue and the master .blend's warm palette on disk.
    if cat_id == "cupi":
        for side in ("L", "R"):
            mat = bpy.data.objects[f"SM_Mata.{side}"].data.materials[0]
            ramp = next(n.color_ramp for n in mat.node_tree.nodes if n.type == "VALTORGB")
            ramp.elements[0].color = (0, 0, 0, 1)
            if side == "L":
                ramp.elements[-1].color = (1, 1, 1, 1)

    # Preserve Popo UV0, write UVMap_Senyum (uv1), bypass BingoLid_*, bake Cupi heterochromia & COMBXYZ swatches
    expr_mod.prepare_eyes_preserve_uv0()
    expr_mod.bake_combxyz_swatch_materials()

    # Ensure OBJECT mode before modifying/selecting objects
    bpy.context.view_layer.objects.active = arm
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    # Collect clean exportable character hierarchy (including Kepala/Badan/Ekor EMPTYs & facial CURVEs!)
    curve_objs = []
    export_objs = []
    for obj in list(bpy.data.objects):
        if any(obj.name.startswith(p) for p in EXCLUDE_EXPORT_PREFIXES):
            continue
        if obj.type in ("CAMERA", "LIGHT"):
            continue
        if obj.hide_render:
            continue
        if obj.type == "CURVE":
            curve_objs.append(obj)
        if obj.type in ("MESH", "CURVE", "ARMATURE", "EMPTY"):
            export_objs.append(obj)

    for obj in export_objs:
        obj.hide_viewport = False
        obj.hide_set(False)
        for mod in list(obj.modifiers):
            if mod.type == "SOLIDIFY":
                obj.modifiers.remove(mod)

    # Apply SUBSURF only on static non-shape-key facial meshes for smooth silhouettes (matching build_all_expressive.py)
    for obj in list(export_objs):
        if obj.type != "MESH" or obj.data.shape_keys is not None:
            continue
        if not obj.name.startswith(("SM_Kepala", "SM_Pipi", "SM_Hidung")):
            continue
        for mod in list(obj.modifiers):
            if mod.type == "SUBSURF":
                bpy.ops.object.select_all(action="DESELECT")
                obj.select_set(True)
                bpy.context.view_layer.objects.active = obj
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                except Exception:
                    pass

    # Convert facial/detail CURVE objects (Alis, Mulut, Bintik, Jari kaki, Kilau hidung) to MESH
    for cobj in curve_objs:
        bpy.ops.object.select_all(action="DESELECT")
        cobj.select_set(True)
        bpy.context.view_layer.objects.active = cobj
        bpy.ops.object.convert(target="MESH")

    bpy.ops.object.select_all(action="DESELECT")
    for obj in export_objs:
        if obj.name in bpy.data.objects:
            obj.select_set(True)

    # Remove all actions so glTF doesn't waste space exporting unused actions inside each character GLB
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(out_glb),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_skins=True,
        export_morph=True,
        export_morph_normal=False,
        export_animations=False,
        export_draco_mesh_compression_enable=True,
        export_yup=True,
    )

    # Build showcase metadata preserving calibrated eyelidColors & outlineTexture
    outline_file = "Body_Outline.png" if (BLENDER_ROOT / "characters" / cat_id / "Body_Outline.png").exists() else "Body.png"

    meta = {
        "id": f"{cat_id}_showcase",
        "characterId": cat_id,
        "title": f"{cap} · Full Showcase (71 Aksi + 21 Viseme + Ekspresi Ekstrem)",
        "rigType": "halo_cat",
        "defaultScene": "intro_clip",
        "eyeShader": "popo_expressive" if cat_id == "popo" else "halo_expressive",
        "eyelidColors": eyelid_colors,
        "pawBaked": paw_baked,
        "glb": f"/shared/characters/{cat_id}/{cat_id}_showcase.glb",
        "outlineTexture": f"/blender/characters/{cat_id}/{outline_file}",
        "scale": scale,
        "fps": 24,
        "frameCount": 192,
        "duration": 8.0,
        "mouthShapes": MOUTH_SHAPES,
        "handShapes": ["Kepal", "Buka", "Tunjuk", "Genggam"],
        "fingerRig": arm.get("finger_rig"),
        "fingerBones": [f"Finger{f}{seg}{side}" for side in (".L", ".R")
                        for f in ("Thumb", "Index", "Middle", "Pinky") for seg in (1, 2)],
        "fingerPresets": ["Santai", "Terbuka", "Melambai", "Menunjuk", "Mengepal", "Menggenggam"],
        "npr": {
            "cameraLensMm": 150,
            "steppedFps": 12,
            "eyebrowOutline": False,
            "outlinePx": 3.0,
        },
        "eyeLookKeys": [],
    }
    out_meta.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"[showcase-cat] {cat_id:8s} -> {out_glb.name} ({out_glb.stat().st_size / 1024:.0f} KB) scale={scale}", flush=True)


def export_hand_tracks(actions, out_path):
    """Save the per-hand custom properties that the GLB exporter drops.

    Sample in sync with the 12 fps body bake. Each channel starts at frame
    one. Omit unused channels and compact constant poses to one value.
    """
    tracks = {}
    for name, (act, length) in actions.items():
        curves = {fc.data_path: fc for layer in act.layers for strip in layer.strips
                  for bag in strip.channelbags for fc in bag.fcurves}
        tracks[name] = {}
        for side in ("L", "R"):
            channels = {}
            for key in ("Buka", "Kepal", "Tunjuk", "Genggam"):
                fc = curves.get(f'pose.bones["Hand.{side}"]["{key}"]')
                if fc is None:
                    continue
                values = [round(min(1.0, max(0.0, fc.evaluate(i))), 3)
                          for i in range(1, length + 1, 2)]
                if any(values):
                    channels[key] = values[:1] if min(values) == max(values) else values
            tracks[name][side] = channels
    out_path.write_text(json.dumps({"fps": 12, "clips": tracks}, separators=(",", ":")) + "\n",
                        encoding="utf-8")


def export_shared_animation_library(hands_only=False):
    """Export ALL 71 Popo catalog actions + 5 Extreme Expression clips into one shared animation-only GLB."""
    anim_dir = REPO_ROOT / "shared" / "animations"
    anim_dir.mkdir(parents=True, exist_ok=True)
    out_glb = anim_dir / "halo_clips_all.glb"
    out_manifest = anim_dir / "halo_clips_manifest.json"

    # Load Popo.blend (contains ARM_Popo + all 71 Actions in NLA track 'Gerak Popo')
    bpy.ops.wm.open_mainfile(filepath=str(BLENDER_ROOT / "characters" / "popo" / "Popo.blend"))
    scene = bpy.context.scene
    arm = bpy.data.objects["ARM_Popo"]

    # Read canonical catalog from ido/gerak.json (71 actions with titles, packs, soloClean, etc.)
    ido_meta = json.loads((BLENDER_ROOT / "characters" / "ido" / "gerak.json").read_text(encoding="utf-8"))
    catalog_entries = ido_meta["actions"]

    # Collect the 71 actions already in Popo.blend
    keep_actions = {}
    for ent in catalog_entries:
        act = bpy.data.actions.get(ent["action"])
        assert act is not None, f"Missing action {ent['action']} in Popo.blend"
        keep_actions[ent["action"]] = (act, int(ent["length"]))

    export_hand_tracks(keep_actions, anim_dir / "halo_hands.json")
    if hands_only:
        return

    # Also append Ekspresi_Ekstrem_popo from Ekspresi_Ekstrem.blend and split into 5 standalone 54f actions!
    ex_blend = BLENDER_ROOT / "scenes" / "ekspresi-ekstrem" / "Ekspresi_Ekstrem.blend"
    with bpy.data.libraries.load(str(ex_blend), link=False) as (src, dst):
        dst.actions = ["Ekspresi_Ekstrem_popo"]
    ex_src = bpy.data.actions["Ekspresi_Ekstrem_popo"]
    ex_fcurves = ex_src.layers[0].strips[0].channelbags[0].fcurves

    extreme_entries = []
    for idx, mood in enumerate(EXTREME_EMOTIONS):
        f0 = idx * 54 + 1
        f1 = f0 + 53
        aname = f"EX_{mood}"
        act = bpy.data.actions.new(aname)
        arm.animation_data.action = act
        for fc in ex_fcurves:
            # Keep only pose.bones transform fcurves (skip custom properties)
            if not fc.data_path.startswith('pose.bones["') or fc.data_path.endswith('"]'):
                continue
            nfc = act.fcurve_ensure_for_datablock(arm, fc.data_path, index=fc.array_index)
            nfc.keyframe_points.add(54)
            for k in range(54):
                kp = nfc.keyframe_points[k]
                kp.co = (k + 1, fc.evaluate(f0 + k))
                kp.interpolation = "LINEAR"
            nfc.update()
        keep_actions[aname] = (act, 54)
        extreme_entries.append(
            {
                "action": aname,
                "emotion": mood,
                "title": f"Ekspresi Ekstrem · {EXTREME_LABELS[mood]} (Sebelum → Puncak → Pulih)",
                "pack": "ekspresi-ekstrem",
                "length": 54,
                "durationSec": round(54 / 24.0, 3),
                "phases": {"sebelum": [1, 14], "puncak": [15, 38], "pulih": [39, 54]},
                "soloClean": True,
                "requiresProp": None,
                "requiresPartner": None,
            }
        )

    # Remove all non-armature objects (no meshes/textures -> super tiny animation-only GLB!)
    for obj in list(bpy.data.objects):
        if obj is not arm:
            bpy.data.objects.remove(obj, do_unlink=True)
    arm.parent = None
    arm.scale = (1.0, 1.0, 1.0)
    arm.location = (0.0, 0.0, 0.0)
    arm.rotation_euler = (0.0, 0.0, 0.0)

    # Clear existing NLA tracks & push each of the 76 actions onto its own NLA track (frame 1..length)
    ad = arm.animation_data
    ad.action = None
    ad.use_nla = True
    for tr in list(ad.nla_tracks):
        ad.nla_tracks.remove(tr)

    # Remove unneeded actions
    for act in list(bpy.data.actions):
        if act.name not in keep_actions:
            bpy.data.actions.remove(act)

    # Make sure each action has exact frame_range & clean NLA track for glTF NLA_TRACKS export
    for aname, (act, length) in keep_actions.items():
        act.use_frame_range = True
        act.frame_start = 1.0
        act.frame_end = float(length)
        tr = ad.nla_tracks.new()
        tr.name = aname
        strip = tr.strips.new(aname, 1, act)
        strip.action_frame_start = 1.0
        strip.action_frame_end = float(length)
        if hasattr(act, "slots") and act.slots:
            strip.action_slot = act.slots[0]

    bpy.context.view_layer.objects.active = arm
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.data.objects:
        o.select_set(False)
    arm.select_set(True)

    t0 = time.time()
    bpy.ops.export_scene.gltf(
        filepath=str(out_glb),
        export_format="GLB",
        use_selection=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_frame_step=2,  # 12 fps stepped (authentic Bluey on-twos & half file size!)
        export_optimize_animation_size=True,
        export_yup=True,
    )
    print(
        f"[showcase-anim] Exported {len(keep_actions)} clips -> {out_glb.name} "
        f"({out_glb.stat().st_size / 1024 / 1024:.2f} MB) in {time.time() - t0:.1f}s",
        flush=True,
    )

    # Write clean manifest JSON for the HTML showcase UI
    clips_out = []
    for ent in catalog_entries:
        clips_out.append(
            {
                "index": ent["index"],
                "action": ent["action"],
                "title": ent["title"],
                "pack": ent["pack"],
                "clips": ent.get("clips", []),
                "length": ent["length"],
                "durationSec": round(ent["length"] / 24.0, 3),
                "soloClean": bool(ent.get("soloClean", False)),
                "requiresProp": ent.get("requiresProp"),
                "requiresPartner": ent.get("requiresPartner"),
            }
        )

    manifest = {
        "glb": "/shared/animations/halo_clips_all.glb",
        "fps": 24,
        "bakedStep": 2,
        "totalClips": len(clips_out) + len(extreme_entries),
        "catalogCount": len(clips_out),
        "extremeCount": len(extreme_entries),
        "catalog": clips_out,
        "extreme": extreme_entries,
    }
    out_manifest.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if "--hands-only" in argv:
        export_shared_animation_library(hands_only=True)
        return
    cats = list(ALL_HALO_CATS)
    if "--cats" in argv:
        idx = argv.index("--cats")
        if idx + 1 < len(argv):
            raw = argv[idx + 1]
            cats = list(ALL_HALO_CATS) if raw == "all" else [c.strip().lower() for c in raw.split(",") if c.strip()]
    t0 = time.time()
    if "--anim-only" not in argv:
        for cid in cats:
            export_one_cat_showcase(cid)
    if "--cats-only" not in argv:
        export_shared_animation_library()
    print(f"[showcase] ALL DONE in {time.time() - t0:.1f}s", flush=True)


if __name__ == "__main__":
    main()
