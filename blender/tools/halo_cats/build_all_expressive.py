"""Build upgraded expressive 2D GLB + metadata (and expressive .blend) for all 10 other Halo cats
using Popo_Bluey_Expressive.blend's 4-finger articulated hands, 192-frame native Halo Bluey motion,
and mouth/eye/finger shape-key animations — while preserving each cat's own fur/outline/eye textures,
original Popo UV eye calibration, per-side calico eyelid colors, and crisp solid mouth/brow swatches.

Leaves Popo untouched (popo_2d.glb is managed by build_popo_expressive.py).

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_all_expressive.py
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_all_expressive.py -- belang ireng cupi
"""

from __future__ import annotations

import json
import statistics
import sys
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = ROOT.parent
SHARED_CHARS = REPO_ROOT / "shared" / "characters"
POPO_EXPR_BLEND = ROOT / "characters" / "popo" / "bluey-motion" / "Popo_Bluey_Expressive.blend"
OUT_EXPRESSIVE_DIR = ROOT / "out" / "expressive_cats"

CAT_IDS = [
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

EXCLUDE_EXPORT_PREFIXES = ("WGT_", "Kamera", "SM_Bayangan", "SM_Kontak", "Jari tangan")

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

SK_OBJECTS = (
    "SM_Lengan.L",
    "SM_Lengan.R",
    "SM_Mata.L",
    "SM_Mata.R",
    "Lash 1.L",
    "Lash 1.R",
    "Lash 2.L",
    "Lash 2.R",
    "SM_Rongga mulut",
)


def srgb_to_linear(c: float) -> float:
    c = max(0.0, min(1.0, float(c)))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def assign_action(id_data, act: bpy.types.Action):
    """Assign a Blender 5.x slotted Action cleanly to an Object or ShapeKey ID."""
    if id_data.animation_data is None:
        id_data.animation_data_create()
    ad = id_data.animation_data
    for tr in list(ad.nla_tracks):
        ad.nla_tracks.remove(tr)
    ad.action = act
    if hasattr(act, "slots") and len(act.slots) > 0:
        try:
            ad.action_slot = act.slots[0]
        except Exception:
            pass


def sample_head_fur_srgb(side: str) -> list[float]:
    """Sample median sRGB head-fur color on SM_Kepala directly around SM_Mata.{L|R}."""
    kep = bpy.data.objects.get("SM_Kepala")
    mobj = bpy.data.objects.get(f"SM_Mata.{side}")
    if kep is None or mobj is None or not kep.data.materials:
        return [0.996, 0.953, 0.894]
    mat = kep.data.materials[0]
    img = (
        next((n.image for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
        if mat and mat.node_tree
        else None
    )
    if img is None or img.size[0] == 0 or img.size[1] == 0:
        return [0.996, 0.953, 0.894]
    w, h = img.size[0], img.size[1]
    pixels = list(img.pixels)
    uv = kep.data.uv_layers.active
    if uv is None:
        return [0.996, 0.953, 0.894]
    v_uv = {}
    for poly in kep.data.polygons:
        for li in poly.loop_indices:
            vi = kep.data.loops[li].vertex_index
            if vi not in v_uv:
                v_uv[vi] = uv.data[li].uv.copy()
    pts = [mobj.matrix_world @ v.co for v in mobj.data.vertices]
    if not pts:
        return [0.996, 0.953, 0.894]
    center = sum(pts, Vector((0.0, 0.0, 0.0))) / len(pts)
    mw_k = kep.matrix_world
    dists = sorted(
        (((mw_k @ v.co - center).length, i) for i, v in enumerate(kep.data.vertices)),
        key=lambda x: x[0],
    )
    rs, gs, bs = [], [], []
    for _, vi in dists[:28]:
        if vi not in v_uv:
            continue
        u, v_coord = v_uv[vi].x, v_uv[vi].y
        px = max(0, min(w - 1, int((u % 1.0) * w)))
        py = max(0, min(h - 1, int((v_coord % 1.0) * h)))
        idx = (py * w + px) * 4
        rs.append(pixels[idx])
        gs.append(pixels[idx + 1])
        bs.append(pixels[idx + 2])
    if not rs:
        return [0.996, 0.953, 0.894]
    return [
        round(float(statistics.median(rs)), 4),
        round(float(statistics.median(gs)), 4),
        round(float(statistics.median(bs)), 4),
    ]


def bake_combxyz_swatch_materials():
    """Convert Blender COMBXYZ -> TEX_IMAGE solid-swatch materials (09 Alis, 10 Senyum, 11 Jari, 12 Bintik)
    into exact solid linear Emission colors in memory so glTF export never wraps Body.png over mouth/brows."""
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


def linear_to_srgb_np(arr: np.ndarray) -> np.ndarray:
    a = np.clip(arr, 0.0, 1.0)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(a, 1.0 / 2.4) - 0.055)


def srgb_to_linear_np(arr: np.ndarray) -> np.ndarray:
    a = np.clip(arr, 0.0, 1.0)
    return np.where(a <= 0.04045, a / 12.92, np.power((a + 0.055) / 1.055, 2.4))


def bake_color_ramp_to_image(tex_node, ramp_node, baked_name: str):
    """Evaluate TEX_IMAGE -> VALTORGB (e.g. Cupi heterochromia eyes) into a baked sRGB Blender Image for glTF."""
    img = tex_node.image
    if img is None or img.size[0] == 0 or img.size[1] == 0:
        return None
    w, h = img.size[0], img.size[1]
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    rgba = buf.reshape((h, w, 4))
    # Blender Image Texture outputs Scene Linear into Color Ramp Factor (Rec.709 luminance)
    lin_rgb = srgb_to_linear_np(rgba[..., :3])
    fac = 0.2126 * lin_rgb[..., 0] + 0.7152 * lin_rgb[..., 1] + 0.0722 * lin_rgb[..., 2]

    elems = sorted(ramp_node.color_ramp.elements, key=lambda e: e.position)
    pos = np.array([e.position for e in elems], dtype=np.float32)
    out_lin = np.empty_like(lin_rgb)
    for ch in range(3):
        vals = np.array([e.color[ch] for e in elems], dtype=np.float32)
        out_lin[..., ch] = np.interp(fac, pos, vals)

    out_rgba = np.empty_like(rgba)
    out_rgba[..., :3] = linear_to_srgb_np(out_lin)
    out_rgba[..., 3] = rgba[..., 3]

    if baked_name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[baked_name])
    new_img = bpy.data.images.new(baked_name, width=w, height=h, alpha=True)
    new_img.colorspace_settings.name = "sRGB"
    new_img.pixels.foreach_set(out_rgba.ravel())
    new_img.pack()
    return new_img


def prepare_eyes_preserve_uv0():
    """Preserve original Popo UV (uv0) untouched so pupils match Blender exactly,
    write (Lengkung senyum, Mata_Z_Norm) into uv1, bake Color Ramp tints (e.g. Cupi heterochromia),
    and bypass BingoLid_* Mix nodes in memory for glTF."""
    for side in ("L", "R"):
        obj = bpy.data.objects.get(f"SM_Mata.{side}")
        if obj is None or obj.type != "MESH" or len(obj.data.vertices) == 0:
            continue
        me = obj.data
        verts_m0 = {vi for p in me.polygons if p.material_index == 0 for vi in p.vertices}
        if not verts_m0:
            verts_m0 = set(range(len(me.vertices)))

        xs = [me.vertices[i].co.x for i in verts_m0]
        zs = [me.vertices[i].co.z for i in verts_m0]
        cx = 0.5 * (min(xs) + max(xs))
        cz = 0.5 * (min(zs) + max(zs))
        x_half = max(1e-4, 0.5 * (max(xs) - min(xs)))
        z_half = max(1e-4, 0.5 * (max(zs) - min(zs)))

        while len(me.uv_layers) < 2:
            me.uv_layers.new(name="UVMap_Senyum")
        uv1 = me.uv_layers[1]
        uv1.name = "UVMap_Senyum"

        att_s = me.attributes.get("Lengkung senyum")
        att_z = me.attributes.get("Mata_Z_Norm")
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                v = me.vertices[vi]
                zn = float(att_z.data[vi].value) if att_z is not None else (v.co.z - cz) / z_half
                xn = (v.co.x - cx) / x_half
                sn = float(att_s.data[vi].value) if att_s is not None else 0.35 * (zn - (0.14 - 0.32 * (xn * xn)))
                uv1.data[li].uv = (sn, zn)

        for mat in me.materials:
            if mat is None or not mat.node_tree:
                continue
            nt = mat.node_tree
            src_node = nt.nodes.get("BingoLid_MixLine") or nt.nodes.get("BingoLid_MixRim")
            emis = next((n for n in nt.nodes if n.type == "EMISSION"), None)
            if emis is None:
                continue
            if src_node is not None:
                orig_sock = src_node.inputs["A"].links[0].from_socket if src_node.inputs["A"].links else None
                orig_col = tuple(src_node.inputs["A"].default_value)
                for lnk in list(emis.inputs["Color"].links):
                    nt.links.remove(lnk)
                if orig_sock is not None:
                    nt.links.new(orig_sock, emis.inputs["Color"])
                else:
                    emis.inputs["Color"].default_value = orig_col

            # If Emission.Color comes from a Color Ramp (VALTORGB) driven by TEX_IMAGE (like Cupi's heterochromia),
            # bake the Color Ramp directly into an sRGB image so glTF preserves the distinct left/right eye colors!
            color_links = emis.inputs["Color"].links
            if color_links and color_links[0].from_node.type == "VALTORGB":
                ramp_node = color_links[0].from_node
                fac_links = ramp_node.inputs["Fac"].links
                if fac_links and fac_links[0].from_node.type == "TEX_IMAGE":
                    tex_node = fac_links[0].from_node
                    baked_img = bake_color_ramp_to_image(tex_node, ramp_node, f"Eye_RampBaked_{side}")
                    if baked_img is not None:
                        baked_tex = nt.nodes.new("ShaderNodeTexImage")
                        baked_tex.image = baked_img
                        for lnk in list(emis.inputs["Color"].links):
                            nt.links.remove(lnk)
                        nt.links.new(baked_tex.outputs["Color"], emis.inputs["Color"])


def build_template_from_popo(template_blend: Path) -> dict:
    """Bake Popo_Bluey_Expressive.blend once and save articulated 4-finger arm meshes + baked actions."""
    bpy.ops.wm.open_mainfile(filepath=str(POPO_EXPR_BLEND))
    scene = bpy.context.scene
    frame_start, frame_end = 1, 192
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

    # 1. Sample Gaze, Kelopak Senyum, and Blink across 1..192
    mata_l = bpy.data.objects.get("SM_Mata.L")
    eye_look_keys, smile_lid_keys, blink_cover_keys = [], [], []
    sk_targets = []
    for obj_name in SK_OBJECTS:
        obj = bpy.data.objects.get(obj_name)
        if obj is None or obj.type != "MESH" or not obj.data.shape_keys:
            continue
        sk = obj.data.shape_keys
        if not sk.animation_data or not sk.animation_data.drivers:
            continue
        driven = set()
        for drv in sk.animation_data.drivers:
            if 'key_blocks["' in drv.data_path:
                driven.add(drv.data_path.split('key_blocks["', 1)[1].split('"]', 1)[0])
        if driven:
            sk_targets.append((obj_name, sk, sorted(driven)))

    sampled_sk = {name: {k: [] for k in keys} for name, _, keys in sk_targets}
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
        for obj_name, sk, keys in sk_targets:
            for k in keys:
                sampled_sk[obj_name][k].append((f, float(sk.key_blocks[k].value)))

    # Write explicit shape-key keyframes and name each action predictably
    sk_action_map = {}
    for obj_name, sk, keys in sk_targets:
        for drv in list(sk.animation_data.drivers):
            sk.animation_data.drivers.remove(drv)
        for k in keys:
            kb = sk.key_blocks[k]
            for f, val in sampled_sk[obj_name][k]:
                kb.value = val
                kb.keyframe_insert(data_path="value", frame=f)
        act = sk.animation_data.action
        act.name = f"TPL_SK_{obj_name}"
        act.use_fake_user = True
        sk_action_map[obj_name] = act.name

    # Record vertex group order on Popo's 4-finger arms and tag mesh datablocks
    arm_vg_order = {}
    for side in ("L", "R"):
        lobj = bpy.data.objects[f"SM_Lengan.{side}"]
        arm_vg_order[side] = [vg.name for vg in lobj.vertex_groups]
        lobj.data.name = f"TPL_Mesh_Lengan.{side}"
        lobj.data.use_fake_user = True

    # 2. Bake ARM_Popo NLA + IK into single clean FK action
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

    baked_arm_act = arm.animation_data.action
    baked_arm_act.name = "TPL_ARM_Expressive_Baked"
    baked_arm_act.use_fake_user = True

    bpy.ops.wm.save_as_mainfile(filepath=str(template_blend))
    print(f"[template] Saved baked Popo template -> {template_blend.name} | sk_actions={list(sk_action_map.keys())}")
    return {
        "arm_action": baked_arm_act.name,
        "sk_action_map": sk_action_map,
        "arm_vg_order": arm_vg_order,
        "eyeLookKeys": eye_look_keys,
        "smileLidKeys": smile_lid_keys,
        "blinkCoverKeys": blink_cover_keys,
    }


def build_cat_expressive(cat_id: str, template_blend: Path, tpl_info: dict):
    cat_title = cat_id.capitalize()
    char_dir = ROOT / "characters" / cat_id
    mh_dir = char_dir / "halo-mata-hitam"
    halo_dir = char_dir / "halo"
    if (mh_dir / f"{cat_title}_Halo.blend").exists():
        src_dir = mh_dir
        src_rel_dir = "halo-mata-hitam"
    else:
        src_dir = halo_dir
        src_rel_dir = "halo"
    src_blend = src_dir / f"{cat_title}_Halo.blend"
    if not src_blend.exists():
        print(f"[{cat_id}] SKIP: missing {src_blend}")
        return

    bpy.ops.wm.open_mainfile(filepath=str(src_blend))
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 192
    scene.render.fps = 24

    arm = bpy.data.objects.get(f"ARM_{cat_title}") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
    if bpy.context.mode != "OBJECT":
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="OBJECT")

    # Sample exact per-side head fur color before modifying anything
    eyelid_colors = {
        "L": sample_head_fur_srgb("L"),
        "R": sample_head_fur_srgb("R"),
    }

    # Append 4-finger arm meshes + baked arm/shapekey actions from Popo template
    needed_meshes = ["TPL_Mesh_Lengan.L", "TPL_Mesh_Lengan.R"]
    needed_actions = [tpl_info["arm_action"]] + list(tpl_info["sk_action_map"].values())
    with bpy.data.libraries.load(str(template_blend), link=False) as (data_from, data_to):
        data_to.meshes = [m for m in needed_meshes if m in data_from.meshes]
        data_to.actions = [a for a in needed_actions if a in data_from.actions]

    # 1. Swap SM_Lengan.L/R to Popo's 4-finger articulated mesh, preserving each cat's own materials & weights!
    for side in ("L", "R"):
        obj = bpy.data.objects.get(f"SM_Lengan.{side}")
        tpl_mesh = bpy.data.meshes.get(f"TPL_Mesh_Lengan.{side}")
        if obj is None or tpl_mesh is None:
            continue
        cat_mats = list(obj.data.materials)
        # Reorder vertex groups BEFORE swapping obj.data so Blender never wipes deform weights on new_mesh!
        want_vgs = tpl_info["arm_vg_order"][side]
        if [vg.name for vg in obj.vertex_groups] != want_vgs:
            obj.vertex_groups.clear()
            for vg_name in want_vgs:
                obj.vertex_groups.new(name=vg_name)
        new_mesh = tpl_mesh.copy()
        new_mesh.name = f"Lengan.{side}_Expressive"
        new_mesh.materials.clear()
        for m in cat_mats:
            new_mesh.materials.append(m)
        obj.data = new_mesh
        weighted = sum(1 for v in obj.data.vertices if len(v.groups) > 0)
        assert weighted == len(obj.data.vertices), f"[{cat_id}] SM_Lengan.{side} lost skin weights ({weighted}/{len(obj.data.vertices)})"

    # Hide old drawn-on mitten-finger crease curves (replaced by real 4-finger sculpted hands)
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Jari tangan"):
            obj.hide_viewport = True
            obj.hide_render = True

    # 2. Clear IK/Copy constraints on ARM_<Cat> and apply the baked 192-frame native Halo FK action
    for pb in arm.pose.bones:
        for con in list(pb.constraints):
            pb.constraints.remove(con)
    arm_act = bpy.data.actions[tpl_info["arm_action"]].copy()
    arm_act.name = f"AN_{cat_title}_Expressive_Baked"
    assign_action(arm, arm_act)

    # 3. Assign baked shape-key actions (4-finger hands, eyes, lashes, open mouth jaw!)
    keep_actions = {arm_act}
    for obj_name, tpl_act_name in tpl_info["sk_action_map"].items():
        obj = bpy.data.objects.get(obj_name)
        tpl_act = bpy.data.actions.get(tpl_act_name)
        if obj is None or tpl_act is None or not obj.data.shape_keys:
            continue
        sk = obj.data.shape_keys
        if sk.animation_data and sk.animation_data.drivers:
            for drv in list(sk.animation_data.drivers):
                sk.animation_data.drivers.remove(drv)
        sk_act = tpl_act.copy()
        sk_act.name = f"{obj_name}Action"
        assign_action(sk, sk_act)
        keep_actions.add(sk_act)

    # Remove unused actions so Blender & glTF stay super clean
    for act in list(bpy.data.actions):
        if act not in keep_actions:
            bpy.data.actions.remove(act)

    # Save an expressive Blender scene file (with intact BingoLid_* shaders + 4-finger hands!)
    OUT_EXPRESSIVE_DIR.mkdir(parents=True, exist_ok=True)
    out_blend = OUT_EXPRESSIVE_DIR / f"{cat_id}_Bluey_Expressive.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))

    # 4. Prepare in-memory export for WebGL GLB (normalize scale, fix swatches, preserve eye uv0, apply head SUBSURF)
    scale_obj = bpy.data.objects.get(f"{cat_title} • Skala")
    if scale_obj is not None:
        scale_obj.scale = (1.0, 1.0, 1.0)
        bpy.context.view_layer.update()

    prepare_eyes_preserve_uv0()
    bake_combxyz_swatch_materials()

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

    out_shared_dir = SHARED_CHARS / cat_id
    out_shared_dir.mkdir(parents=True, exist_ok=True)
    glb_path = out_shared_dir / f"{cat_id}_2d.glb"
    meta_path = out_shared_dir / f"{cat_id}_2d_meta.json"

    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_skins=True,
        export_morph=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_draco_mesh_compression_enable=True,
        export_yup=True,
    )

    outline_file = "Body_Outline.png" if (src_dir / "Body_Outline.png").exists() else "Body.png"
    meta = {
        "id": f"{cat_id}_2d",
        "title": f"{cat_title} · Expressive Bluey Motion",
        "rigType": "halo_cat",
        "defaultScene": "intro_clip",
        "eyeShader": "halo_expressive",
        "eyelidColors": eyelid_colors,
        "glb": f"/shared/characters/{cat_id}/{cat_id}_2d.glb",
        "outlineTexture": f"/blender/characters/{cat_id}/{src_rel_dir}/{outline_file}",
        "fps": 24,
        "frameCount": 192,
        "duration": 8.0,
        "npr": {
            "cameraLensMm": 150,
            "steppedFps": 12,
            "eyebrowOutline": False,
            "outlinePx": 3.0,
        },
        "eyeLookKeys": tpl_info["eyeLookKeys"],
        "smileLidKeys": tpl_info["smileLidKeys"],
        "blinkCoverKeys": tpl_info["blinkCoverKeys"],
        "beats": BEATS,
    }
    meta_path.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(f"[{cat_id}] Exported expressive GLB -> {glb_path.name} (192f, 4-finger hands, fixed eye UV, solid mouth/brows)")


def main():
    raw_args = [a for a in sys.argv[sys.argv.index("--") + 1 :]] if "--" in sys.argv else []
    args = [a.lower() for a in raw_args if not a.startswith("--")]
    targets = args if args else CAT_IDS

    with tempfile.TemporaryDirectory() as tmpdir:
        template_blend = Path(tmpdir) / "popo_expressive_template.blend"
        tpl_info = build_template_from_popo(template_blend)
        for cat_id in targets:
            build_cat_expressive(cat_id, template_blend, tpl_info)


if __name__ == "__main__":
    main()
