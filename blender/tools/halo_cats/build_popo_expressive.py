"""Rebuild Popo's WebGL 2D GLB + metadata from Popo_Bluey_Expressive.blend.

Bakes NLA + IK bone transforms and driver-driven shape keys (articulated fingers,
smile/blink lids, jaw) across frames 1..192 so Three.js plays the full expressive
8-second choreography faithfully.

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_popo_expressive.py
"""

from __future__ import annotations

import json
import statistics
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = ROOT.parent
SRC_BLEND = ROOT / "characters" / "popo" / "bluey-motion" / "Popo_Bluey_Expressive.blend"
OUT_GLB = REPO_ROOT / "shared" / "characters" / "popo" / "popo_2d.glb"
OUT_META = REPO_ROOT / "shared" / "characters" / "popo" / "popo_2d_meta.json"

EXCLUDE_EXPORT_PREFIXES = ("WGT_", "Kamera", "SM_Bayangan", "SM_Kontak")

BEATS = [
    {"frame": 1, "label": "Beat 1 — Lirik & Tekuk"},
    {"frame": 25, "label": "Beat 2 — Tendang Kiri"},
    {"frame": 48, "label": "Beat 3 — Tendang Kanan"},
    {"frame": 68, "label": "Beat 4 — Tunjuk Jari"},
    {"frame": 101, "label": "Beat 5 — Tertawa Mata Senyum"},
    {"frame": 126, "label": "Beat 6 — Lompat Putar 360"},
    {"frame": 151, "label": "Beat 7 — Lompat Terbuka"},
    {"frame": 177, "label": "Beat 8 — Lambai Senyum"},
]


def bake_driven_shape_keys(frame_start: int, frame_end: int):
    """Sample all driven shape key values across frames and convert them to explicit keyframes."""
    sk_targets = []
    for obj in bpy.data.objects:
        if obj.type != "MESH" or not obj.data.shape_keys:
            continue
        sk = obj.data.shape_keys
        if not sk.animation_data or not sk.animation_data.drivers:
            continue
        driven_names = set()
        for drv in sk.animation_data.drivers:
            # data_path looks like: key_blocks["Tunjuk"].value
            if 'key_blocks["' in drv.data_path:
                kb_name = drv.data_path.split('key_blocks["', 1)[1].split('"]', 1)[0]
                driven_names.add(kb_name)
        if driven_names:
            sk_targets.append((obj, sk, sorted(driven_names)))

    # Sample values at every frame
    sampled = {id(sk): {k: [] for k in names} for _, sk, names in sk_targets}
    scene = bpy.context.scene
    for f in range(frame_start, frame_end + 1):
        scene.frame_set(f)
        bpy.context.view_layer.update()
        for _, sk, names in sk_targets:
            for k in names:
                sampled[id(sk)][k].append((f, float(sk.key_blocks[k].value)))

    # Remove drivers and write explicit keyframes
    for obj, sk, names in sk_targets:
        for drv in list(sk.animation_data.drivers):
            sk.animation_data.drivers.remove(drv)
        for k in names:
            kb = sk.key_blocks[k]
            for f, val in sampled[id(sk)][k]:
                kb.value = val
                kb.keyframe_insert(data_path="value", frame=f)


def sample_eye_tracks(arm: bpy.types.Object, frame_start: int, frame_end: int):
    """Sample Gaze UV offset, Kelopak Senyum, and Blink.L cover across frames 1..192."""
    scene = bpy.context.scene
    mata_l = bpy.data.objects.get("SM_Mata.L")
    eye_look_keys = []
    smile_lid_keys = []
    blink_cover_keys = []

    for f in range(frame_start, frame_end + 1):
        scene.frame_set(f)
        bpy.context.view_layer.update()
        gaze_pb = arm.pose.bones.get("Gaze")
        gx = float(gaze_pb.location.x) if gaze_pb else 0.0
        gy = float(gaze_pb.location.y) if gaze_pb else 0.0
        head_pb = arm.pose.bones.get("Head")
        smile_val = float(head_pb.get("Kelopak Senyum", 0.0)) if head_pb else 0.0
        blink_val = (
            float(mata_l.data.shape_keys.key_blocks["Blink.L"].value)
            if mata_l and mata_l.data.shape_keys and "Blink.L" in mata_l.data.shape_keys.key_blocks
            else 0.0
        )
        eye_look_keys.append([f, round(-gx * 0.33, 5), round(-gy * 0.39, 5)])
        smile_lid_keys.append([f, round(smile_val, 4)])
        blink_cover_keys.append([f, round(blink_val, 4)])

    return eye_look_keys, smile_lid_keys, blink_cover_keys


def srgb_to_linear(c: float) -> float:
    c = max(0.0, min(1.0, float(c)))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def bake_combxyz_swatch_materials():
    """Convert Blender COMBXYZ -> TEX_IMAGE solid-swatch materials (09 Alis, 10 Senyum, 11 Jari, 12 Bintik)
    into pure solid Emission colors in memory so glTF export never stretches Body.png across curve meshes."""
    pixel_cache = {}
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        nt = mat.node_tree
        cxyz = next((n for n in nt.nodes if n.type == "COMBXYZ"), None)
        tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image), None)
        emis = next((n for n in nt.nodes if n.type == "EMISSION"), None)
        if not (cxyz and tex and emis):
            continue
        # Only convert true constant swatches (where Combine XYZ feeds Image Texture directly with no other Vector links)
        vec_links = tex.inputs["Vector"].links
        if not vec_links or vec_links[0].from_node != cxyz:
            continue
        if any(inp.links for inp in cxyz.inputs):
            continue
        img = tex.image
        if img.size[0] == 0 or img.size[1] == 0:
            continue
        if img.name not in pixel_cache:
            pixel_cache[img.name] = (img.size[0], img.size[1], list(img.pixels))
        w, h, pixels = pixel_cache[img.name]
        u = float(cxyz.inputs[0].default_value) % 1.0
        v = float(cxyz.inputs[1].default_value) % 1.0
        px = max(0, min(w - 1, int(u * w)))
        py = max(0, min(h - 1, int(v * h)))
        idx = (py * w + px) * 4
        r, g, b = pixels[idx], pixels[idx + 1], pixels[idx + 2]
        for lnk in list(emis.inputs["Color"].links):
            nt.links.remove(lnk)
        emis.inputs["Color"].default_value = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)


def bypass_bingo_lid_nodes_for_glb():
    """Bypass Blender-only BingoLid_* Mix nodes in memory so glTF exports the eye texture cleanly."""
    for name in ("SM_Mata.L", "SM_Mata.R"):
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            continue
        for mat in obj.data.materials:
            if mat is None or not mat.node_tree:
                continue
            nt = mat.node_tree
            src_node = nt.nodes.get("BingoLid_MixLine") or nt.nodes.get("BingoLid_MixRim")
            if src_node is None:
                continue
            emis = next((n for n in nt.nodes if n.type == "EMISSION"), None)
            if emis is None:
                continue
            orig_sock = src_node.inputs["A"].links[0].from_socket if src_node.inputs["A"].links else None
            orig_col = tuple(src_node.inputs["A"].default_value)
            for lnk in list(emis.inputs["Color"].links):
                nt.links.remove(lnk)
            if orig_sock is not None:
                nt.links.new(orig_sock, emis.inputs["Color"])
            else:
                emis.inputs["Color"].default_value = orig_col


def copy_senyum_attr_to_uv1():
    """Store 'Lengkung senyum' into uv1.x and 'Mata_Z_Norm' into uv1.y for glTF/Three.js shader."""
    for name in ("SM_Mata.L", "SM_Mata.R"):
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            continue
        me = obj.data
        att_s = me.attributes.get("Lengkung senyum")
        att_z = me.attributes.get("Mata_Z_Norm")
        if att_s is None and att_z is None:
            continue
        while len(me.uv_layers) < 2:
            me.uv_layers.new(name="UVMap_Senyum")
        uv1 = me.uv_layers[1]
        uv1.name = "UVMap_Senyum"
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                s_val = float(att_s.data[vi].value) if att_s is not None else 0.0
                z_val = float(att_z.data[vi].value) if att_z is not None else 0.0
                uv1.data[li].uv = (s_val, z_val)


def main(source=SRC_BLEND, glb=OUT_GLB, metadata=OUT_META, frames=192, beats=BEATS,
         extra=None, standalone=False):
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    frame_start = 1
    frame_end = frames
    scene.frame_start = frame_start
    scene.frame_end = frame_end
    scene.render.fps = 24

    arm = bpy.data.objects.get("ARM_Popo") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
    if bpy.context.mode != "OBJECT":
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="OBJECT")

    scale_obj = bpy.data.objects.get("Popo • Skala")
    if scale_obj is not None:
        scale_obj.scale = (1.0, 1.0, 1.0)
        bpy.context.view_layer.update()

    # 1. Sample Gaze, Kelopak Senyum, and Blink before clearing drivers/constraints
    eye_look_keys, smile_lid_keys, blink_cover_keys = sample_eye_tracks(arm, frame_start, frame_end)
    if standalone:
        # Store the unmodified jaw track so switching back from a manual override
        # also works on paused frames where the Three.js mixer skips equal values.
        jaw_keys = []
        for f in range(frame_start, frame_end + 1):
            scene.frame_set(f)
            jaw_keys.append([f, round(arm.pose.bones["Head"]["Jaw Open"], 5)])
        extra = dict(extra or {}, jawKeys=jaw_keys)

    # 2. Bake driven shape keys into explicit keyframes
    bake_driven_shape_keys(frame_start, frame_end)

    # 3. Bake NLA + IK pose animation into a single clean FK action
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.select_all(action="SELECT")
    bpy.ops.nla.bake(
        frame_start=frame_start,
        frame_end=frame_end,
        only_selected=False,
        visual_keying=True,
        clear_constraints=True,
        clear_parents=False,
        use_current_action=False,
        bake_types={"POSE"},
    )
    bpy.ops.object.mode_set(mode="OBJECT")

    baked_act = arm.animation_data.action if arm.animation_data else None
    if baked_act is not None:
        baked_act.name = "AN_Popo_Expressive_Baked"
    for tr in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(tr)

    # Remove unused actions so glTF exports only the baked action + shape key actions
    for act in list(bpy.data.actions):
        if act == baked_act:
            continue
        if act.users == 0 or act.name.startswith(("Popo ", "AN_Popo_Halo", "AN_Popo_Bluey")):
            bpy.data.actions.remove(act)

    # 4. Copy Lengkung senyum + Mata_Z_Norm to UV1, bake COMBXYZ swatch materials, bypass BingoLid nodes
    copy_senyum_attr_to_uv1()
    bake_combxyz_swatch_materials()
    bypass_bingo_lid_nodes_for_glb()

    # 5. Prepare clean renderable meshes (strip Solidify, convert Curves to Mesh)
    curve_objs = []
    export_objs = []
    for obj in list(bpy.data.objects):
        if obj.name.startswith(EXCLUDE_EXPORT_PREFIXES) or obj.type in ("CAMERA", "LIGHT"):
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

    # Apply SUBSURF on non-shapekey head/cheek/nose meshes so facial overlays never sink into flat facets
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
                bpy.ops.object.modifier_apply(modifier=mod.name)

    for cobj in curve_objs:
        bpy.ops.object.select_all(action="DESELECT")
        cobj.select_set(True)
        bpy.context.view_layer.objects.active = cobj
        bpy.ops.object.convert(target="MESH")

    bpy.ops.object.select_all(action="DESELECT")
    for obj in export_objs:
        if obj.name in bpy.data.objects:
            obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=str(glb),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_skins=True,
        export_morph=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_draco_mesh_compression_enable=not standalone,
        export_anim_slide_to_zero=standalone,
        export_yup=True,
    )

    meta = {
        "id": "popo_2d",
        "title": "Popo · Expressive Bluey Motion",
        "rigType": "halo_cat",
        "defaultScene": "intro_clip",
        "eyeShader": "popo_expressive",
        "glb": "/" + glb.relative_to(REPO_ROOT).as_posix(),
        "outlineTexture": "/blender/characters/popo/bluey-motion/Body_Outline.png",
        "fps": 24,
        "frameCount": frame_end,
        "duration": frame_end / 24,
        "npr": {
            "cameraLensMm": 150,
            "steppedFps": 12,
            "eyebrowOutline": False,
            "outlinePx": 3.0,
        },
        "eyeLookKeys": eye_look_keys,
        "smileLidKeys": smile_lid_keys,
        "blinkCoverKeys": blink_cover_keys,
        "beats": beats,
        **(extra or {}),
    }
    metadata.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(f"Built Popo Expressive GLB -> {glb} & meta -> {metadata}")


if __name__ == "__main__":
    main()
