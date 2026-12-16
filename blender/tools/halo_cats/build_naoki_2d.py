"""Build Naoki v2 (characters/naoki/v2/Naoki_Halo.blend) into a WebGL 2D NPR GLB + metadata
(characters/naoki/naoki_2d.glb + naoki_2d_meta.json) and an expressive pastel Blender scene
(out/expressive_cats/naoki_Bluey_Expressive.blend).

Upgrades included:
- Fair creamy-peach skin & dreamy Bluey/living_room.jpg pastel palette (jacket, hair, diaper, warm cocoa ink)
- Fixed inside-out (+Y -> -Y) eye normals + vector-sharp 1024x1024 chestnut iris & catchlights
- Cute 2D toe crease lines (Jari kaki 1/2.L/R) skinned to Foot.L/R
- Full 192-frame lively Bluey Expressive motion world-space retargeted from Popo_Bluey_Expressive.blend
  (with A-pose arm alignment, toddler hip-height scaling, jaw-synced Tertawa mouth, gaze, and smile-lids)

Leaves original characters/naoki/v2/Naoki_Halo.blend untouched.

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/build_naoki_2d.py
"""

from __future__ import annotations

import json
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = ROOT.parent
POPO_EXPR_BLEND = ROOT / "characters" / "popo" / "bluey-motion" / "Popo_Bluey_Expressive.blend"
SRC_BLEND = ROOT / "characters" / "naoki" / "v2" / "Naoki_Halo.blend"
OUT_BLEND = ROOT / "out" / "expressive_cats" / "naoki_Bluey_Expressive.blend"
OUT_GLB = REPO_ROOT / "shared" / "characters" / "naoki" / "naoki_2d.glb"
OUT_META = REPO_ROOT / "shared" / "characters" / "naoki" / "naoki_2d_meta.json"

EXCLUDE_EXPORT_PREFIXES = ("WGT_", "Kamera", "Lantai", "Bayangan", "Jejak")

BEATS = [
    {"frame": 1, "label": "Beat 1 — Lirik & Tekuk"},
    {"frame": 25, "label": "Beat 2 — Tendang Kiri"},
    {"frame": 48, "label": "Beat 3 — Tendang Kanan"},
    {"frame": 68, "label": "Beat 4 — Tunjuk Ceria"},
    {"frame": 101, "label": "Beat 5 — Tertawa Mata Senyum"},
    {"frame": 126, "label": "Beat 6 — Lompat Putar 360"},
    {"frame": 151, "label": "Beat 7 — Lompat Terbuka"},
    {"frame": 177, "label": "Beat 8 — Lambai Senyum"},
]

# Parent-before-child bone mapping shared between ARM_Popo and ARM_Naoki
BONE_PAIRS = [
    ("Hips", "Hips"),
    ("Spine", "Spine"),
    ("Chest", "Chest"),
    ("Head", "Head"),
    ("Shoulder.L", "Shoulder.L"),
    ("UpperArm.L", "UpperArm.L"),
    ("Forearm.L", "Forearm.L"),
    ("Hand.L", "Hand.L"),
    ("Shoulder.R", "Shoulder.R"),
    ("UpperArm.R", "UpperArm.R"),
    ("Forearm.R", "Forearm.R"),
    ("Hand.R", "Hand.R"),
    ("Thigh.L", "Thigh.L"),
    ("Shin.L", "Shin.L"),
    ("Foot.L", "Foot.L"),
    ("Thigh.R", "Thigh.R"),
    ("Shin.R", "Shin.R"),
    ("Foot.R", "Foot.R"),
]

# Arms have a wider A-pose rest angle on Naoki than on Popo -> align world aim axis cleanly
AIM_ALIGN_BONES = {
    "Shoulder.L",
    "UpperArm.L",
    "Forearm.L",
    "Hand.L",
    "Shoulder.R",
    "UpperArm.R",
    "Forearm.R",
    "Hand.R",
}


def srgb_to_linear(c: float) -> float:
    c = max(0.0, min(1.0, float(c)))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def orthonormal_frame(primary_vec: Vector, hint_vec: Vector) -> Matrix:
    y = primary_vec.normalized()
    proj = hint_vec - y * hint_vec.dot(y)
    if proj.length < 1e-5:
        fallback = Vector((1.0, 0.0, 0.0)) if abs(y.x) < 0.9 else Vector((0.0, 0.0, 1.0))
        proj = fallback - y * fallback.dot(y)
    z = proj.normalized()
    x = y.cross(z).normalized()
    z = x.cross(y).normalized()
    return Matrix((x, y, z)).transposed()


def capture_popo_expressive_motion(frame_start: int = 1, frame_end: int = 192) -> dict:
    """Sample world-space bone orientations, hips lift, gaze, smile-lids, blink, and jaw from Popo_Bluey_Expressive."""
    bpy.ops.wm.open_mainfile(filepath=str(POPO_EXPR_BLEND))
    scene = bpy.context.scene
    arm = bpy.data.objects.get("ARM_Popo") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
    scale_obj = bpy.data.objects.get("Popo • Skala")
    if scale_obj is not None:
        scale_obj.scale = (1.0, 1.0, 1.0)
        bpy.context.view_layer.update()

    rest_mats = {}
    rest_frames = {}
    for src_name, _ in BONE_PAIRS:
        b = arm.data.bones[src_name]
        rest_mats[src_name] = b.matrix_local.to_3x3().copy()
        rest_frames[src_name] = orthonormal_frame(b.tail_local - b.head_local, Vector((0.0, -1.0, 0.0)))

    hips_rest_head = arm.data.bones["Hips"].head_local.copy()
    hips_rest_z = float(hips_rest_head.z)
    mata_l = bpy.data.objects.get("SM_Mata.L")
    rongga = bpy.data.objects.get("SM_Rongga mulut")

    samples = []
    eye_look_keys = []
    smile_lid_keys = []
    blink_cover_keys = []
    jaw_keys = []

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
        jaw_open = 0.0
        if rongga and rongga.data.shape_keys:
            kbs = rongga.data.shape_keys.key_blocks
            jm = float(kbs["Jaw Mid"].value) if "Jaw Mid" in kbs else 0.0
            jo = float(kbs["Jaw Open"].value) if "Jaw Open" in kbs else 0.0
            jaw_open = min(1.0, jo + jm * 0.55)

        eye_look_keys.append([f, round(-gx * 0.30, 5), round(-gy * 0.34, 5)])
        smile_lid_keys.append([f, round(smile_val, 4)])
        blink_cover_keys.append([f, round(blink_val, 4)])
        jaw_keys.append((f, jaw_open))

        frame_bones = {}
        for src_name, _ in BONE_PAIRS:
            pb = arm.pose.bones[src_name]
            m3 = pb.matrix.to_3x3().copy()
            dir_world = m3 @ Vector((0.0, 1.0, 0.0))
            hint_local = rest_mats[src_name].inverted() @ rest_frames[src_name].col[2]
            hint_world = m3 @ hint_local
            pose_frame = orthonormal_frame(dir_world, hint_world)
            frame_bones[src_name] = {
                "delta": m3 @ rest_mats[src_name].inverted(),
                "pose_frame": pose_frame,
            }

        samples.append(
            {
                "frame": f,
                "hips_delta": (arm.pose.bones["Hips"].head - hips_rest_head).copy(),
                "bones": frame_bones,
            }
        )

    return {
        "hips_rest_z": hips_rest_z,
        "samples": samples,
        "eyeLookKeys": eye_look_keys,
        "smileLidKeys": smile_lid_keys,
        "blinkCoverKeys": blink_cover_keys,
        "jawKeys": jaw_keys,
    }


def apply_retargeted_motion_to_naoki(arm: bpy.types.Object, motion: dict):
    """Apply Popo's 192f world-space expressive motion cleanly onto ARM_Naoki (pure-matrix, no slow updates)."""
    for pb in arm.pose.bones:
        for con in list(pb.constraints):
            pb.constraints.remove(con)

    if not arm.animation_data:
        arm.animation_data_create()
    for tr in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(tr)

    act = bpy.data.actions.new("AN_Naoki_Expressive_192f")
    arm.animation_data.action = act

    for pb in arm.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.scale = (1.0, 1.0, 1.0)

    dst_rest_mats = {}
    dst_rest_frames = {}
    for _, dst_name in BONE_PAIRS:
        if dst_name not in arm.data.bones:
            continue
        b = arm.data.bones[dst_name]
        dst_rest_mats[dst_name] = b.matrix_local.to_3x3().copy()
        dst_rest_frames[dst_name] = orthonormal_frame(b.tail_local - b.head_local, Vector((0.0, -1.0, 0.0)))

    naoki_hips_z = float(arm.data.bones["Hips"].head_local.z)
    hips_scale = naoki_hips_z / max(1e-4, motion["hips_rest_z"])

    for s_idx, sample in enumerate(motion["samples"]):
        f = sample["frame"]

        hips_pb = arm.pose.bones["Hips"]
        hips_delta_arm = sample["hips_delta"] * hips_scale
        hips_pb.location = dst_rest_mats["Hips"].inverted() @ hips_delta_arm
        hips_pb.keyframe_insert(data_path="location", frame=f)

        computed_world = {}
        for src_name, dst_name in BONE_PAIRS:
            if dst_name not in arm.pose.bones:
                continue
            pb = arm.pose.bones[dst_name]
            b_data = sample["bones"][src_name]

            if dst_name in AIM_ALIGN_BONES:
                target_world = b_data["pose_frame"] @ dst_rest_frames[dst_name].inverted() @ dst_rest_mats[dst_name]
            else:
                target_world = b_data["delta"] @ dst_rest_mats[dst_name]

            if pb.parent is not None:
                parent_rest = pb.parent.bone.matrix_local.to_3x3()
                anc = pb.parent
                while anc is not None and anc.name not in computed_world:
                    anc = anc.parent
                if anc is not None:
                    anc_rest = anc.bone.matrix_local.to_3x3()
                    parent_world = computed_world[anc.name] @ anc_rest.inverted() @ parent_rest
                else:
                    parent_world = parent_rest
            else:
                parent_rest = Matrix.Identity(3)
                parent_world = Matrix.Identity(3)

            rest_rel = parent_rest.inverted() @ dst_rest_mats[dst_name]
            local_rot = (rest_rel.inverted() @ parent_world.inverted() @ target_world).to_quaternion()

            if s_idx > 0 and local_rot.dot(pb.rotation_quaternion) < 0.0:
                local_rot = -local_rot
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = local_rot
            computed_world[dst_name] = target_world
            pb.keyframe_insert(data_path="rotation_quaternion", frame=f)

    # Clear drivers on Naoki's facial shape keys & animate Tertawa (mouth open) across 1..192
    for obj in bpy.data.objects:
        if obj.type != "MESH" or not obj.data.shape_keys:
            continue
        sk = obj.data.shape_keys
        if sk.animation_data and sk.animation_data.drivers:
            for drv in list(sk.animation_data.drivers):
                sk.animation_data.drivers.remove(drv)
        for kb in sk.key_blocks:
            if kb.name != "Basis":
                kb.value = 0.0

    mulut = bpy.data.objects.get("Mulut • senyum dan tawa")
    if mulut and mulut.data.shape_keys and "Tertawa" in mulut.data.shape_keys.key_blocks:
        kb = mulut.data.shape_keys.key_blocks["Tertawa"]
        for f, jv in motion["jawKeys"]:
            # Give Naoki a warm slight happy open smile during energetic beats and full open laugh on laugh beats
            kb.value = jv
            kb.keyframe_insert(data_path="value", frame=f)

    return act


def add_naoki_toe_creases(arm: bpy.types.Object):
    """Add 2 subtle curved 2D toe-crease lines on the front of each bare toddler foot, skinned to Foot.L/R."""
    ink_mat = bpy.data.materials.get("Naoki_Jari_Ink")
    if ink_mat is None:
        ink_mat = bpy.data.materials.new("Naoki_Jari_Ink")
        ink_mat.use_nodes = True
        nt = ink_mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        emis = nt.nodes.new("ShaderNodeEmission")
        # Soft warm cocoa-terracotta ink matching Naoki's living_room outline
        emis.inputs["Color"].default_value = (
            srgb_to_linear(0.56),
            srgb_to_linear(0.40),
            srgb_to_linear(0.33),
            1.0,
        )
        nt.links.new(emis.outputs["Emission"], out.inputs["Surface"])

    # Measured Kaki.L front toe tip: X=[0.111..0.289], Y_min=-0.172, Z=[0.000..0.055]
    for side, sign in (("L", 1.0), ("R", -1.0)):
        for idx, x_off in ((1, 0.168), (2, 0.222)):
            name = f"Jari kaki {idx}.{side}"
            if name in bpy.data.objects:
                bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
            cd = bpy.data.curves.new(name, type="CURVE")
            cd.dimensions = "3D"
            cd.bevel_depth = 0.0048
            cd.bevel_resolution = 2
            cd.resolution_u = 6
            sp = cd.splines.new("POLY")
            sp.points.add(2)
            # Gentle tiny vertical toe crease hugging the rounded front toe surface
            x = sign * x_off
            sp.points[0].co = (x, -0.1735, 0.011, 1.0)
            sp.points[1].co = (x, -0.1765, 0.026, 1.0)
            sp.points[2].co = (x, -0.1715, 0.041, 1.0)
            obj = bpy.data.objects.new(name, cd)
            bpy.context.collection.objects.link(obj)
            obj.data.materials.append(ink_mat)

            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.convert(target="MESH")

            # Skin 100% to Foot.L / Foot.R so toe creases move seamlessly with the foot
            vg = obj.vertex_groups.new(name=f"Foot.{side}")
            vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
            mod = obj.modifiers.new(name="Armature", type="ARMATURE")
            mod.object = arm


def grade_image_pastel(img: bpy.types.Image, mode: str) -> list[float]:
    """Harmonize a baked sRGB image into fair, soft Bluey/living_room.jpg pastel palette."""
    w, h = img.size[0], img.size[1]
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    rgba = buf.reshape((h, w, 4))
    rgb = np.clip(rgba[..., :3], 0.0, 1.0)
    valid_mask = (rgb[..., 0] + rgb[..., 1] + rgb[..., 2]) > 0.4
    luma = (0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2])[..., None]

    if mode == "skin":
        desat = luma + (rgb - luma) * 0.62
        fair = desat * 0.42 + np.array([1.0, 0.935, 0.892], dtype=np.float32) * 0.58
        graded = np.clip(fair, 0.0, 1.0)
    else:
        desat = luma + (rgb - luma) * 0.72
        pastel = desat * 0.64 + np.array([0.992, 0.965, 0.925], dtype=np.float32) * 0.36
        graded = np.clip(pastel, 0.0, 1.0)

    rgba[..., :3] = graded
    img.pixels.foreach_set(rgba.ravel())
    img.pack()

    valid = graded[valid_mask]
    if len(valid) == 0:
        return [0.958, 0.837, 0.756]
    return [round(float(np.median(valid[:, c])), 4) for c in range(3)]


def set_solid_emission_srgb(mat_name: str, srgb: tuple[float, float, float]):
    mat = bpy.data.materials.get(mat_name)
    if not mat or not mat.node_tree:
        return
    nt = mat.node_tree
    emis = next((n for n in nt.nodes if n.type == "EMISSION"), None)
    if emis is None:
        return
    for lnk in list(emis.inputs["Color"].links):
        nt.links.remove(lnk)
    emis.inputs["Color"].default_value = (
        srgb_to_linear(srgb[0]),
        srgb_to_linear(srgb[1]),
        srgb_to_linear(srgb[2]),
        1.0,
    )


def convert_bsdf_to_emission(mat: bpy.types.Material):
    if not mat or not mat.node_tree:
        return
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
    if bsdf is None or out is None:
        return
    emis = nt.nodes.new("ShaderNodeEmission")
    emis.inputs["Strength"].default_value = 1.0
    bc = bsdf.inputs["Base Color"]
    if bc.links:
        nt.links.new(bc.links[0].from_socket, emis.inputs["Color"])
    else:
        emis.inputs["Color"].default_value = tuple(bc.default_value)
    for lnk in list(out.inputs["Surface"].links):
        nt.links.remove(lnk)
    nt.links.new(emis.outputs["Emission"], out.inputs["Surface"])


def bake_object_emission(obj: bpy.types.Object, img_name: str, size: int = 1024, uv_layer_name: str | None = None):
    me = obj.data
    if not me.uv_layers:
        return None
    uv_layer = me.uv_layers[uv_layer_name] if (uv_layer_name and uv_layer_name in me.uv_layers) else me.uv_layers[0]
    me.uv_layers.active = uv_layer
    uv_layer.active_render = True

    if img_name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[img_name])
    img = bpy.data.images.new(img_name, width=size, height=size, alpha=False)
    img.colorspace_settings.name = "sRGB"

    temp_nodes = []
    for mat in me.materials:
        if mat is None or not mat.node_tree:
            continue
        convert_bsdf_to_emission(mat)
        nt = mat.node_tree
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img
        for n in nt.nodes:
            n.select = False
        tn.select = True
        nt.nodes.active = tn
        temp_nodes.append((nt, tn))

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False

    disabled_mods = []
    for m in obj.modifiers:
        if m.type == "ARMATURE" and m.show_viewport:
            m.show_viewport = False
            disabled_mods.append(m)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="EMIT", margin=8, use_clear=True)

    for m in disabled_mods:
        m.show_viewport = True

    img.pack()
    for nt, tn in temp_nodes:
        nt.nodes.remove(tn)
    return img


def assign_baked_image_to_slots(obj: bpy.types.Object, img: bpy.types.Image, slot_indices: list[int], mat_name: str):
    baked_mat = bpy.data.materials.new(mat_name)
    baked_mat.use_nodes = True
    nt = baked_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emis = nt.nodes.new("ShaderNodeEmission")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], emis.inputs["Color"])
    nt.links.new(emis.outputs["Emission"], out.inputs["Surface"])
    for idx in slot_indices:
        if idx < len(obj.data.materials):
            obj.data.materials[idx] = baked_mat


def synthesize_naoki_eye_image(img_name: str = "Naoki_Mata_Baked", size: int = 1024):
    lin_u = np.linspace(0.0, 1.0, size, dtype=np.float32)
    lin_v = np.linspace(0.0, 1.0, size, dtype=np.float32)
    uu, vv = np.meshgrid(lin_u, lin_v)
    px = uu - 0.5
    py = vv - 0.5

    r = np.sqrt((px * 3.15) ** 2 + (py * 2.90) ** 2)
    stops_pos = np.array([0.0, 0.50, 0.56, 0.78, 0.90, 0.96, 1.00, 2.0], dtype=np.float32)
    stops_rgb = np.array(
        [
            [0.032, 0.022, 0.028],
            [0.032, 0.022, 0.028],
            [0.245, 0.095, 0.058],
            [0.245, 0.095, 0.058],
            [0.052, 0.030, 0.028],
            [0.052, 0.030, 0.028],
            [1.000, 0.991, 0.973],
            [1.000, 0.991, 0.973],
        ],
        dtype=np.float32,
    )

    out_lin = np.empty((size, size, 3), dtype=np.float32)
    for ch in range(3):
        out_lin[..., ch] = np.interp(r, stops_pos, stops_rgb[:, ch])

    d_big = np.sqrt((px - (-0.095)) ** 2 + (py - 0.135) ** 2)
    d_sml = np.sqrt((px - 0.105) ** 2 + (py - (-0.105)) ** 2)
    hi = np.maximum(
        np.clip((0.068 - d_big) * 140.0, 0.0, 1.0)[..., None],
        np.clip((0.028 - d_sml) * 180.0, 0.0, 1.0)[..., None],
    )
    out_lin = out_lin * (1.0 - hi) + np.array([1.0, 1.0, 1.0], dtype=np.float32) * hi

    a = np.clip(out_lin, 0.0, 1.0)
    srgb = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(a, 1.0 / 2.4) - 0.055)
    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[..., :3] = srgb

    if img_name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[img_name])
    img = bpy.data.images.new(img_name, width=size, height=size, alpha=True)
    img.colorspace_settings.name = "sRGB"
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def setup_naoki_eyes_uv_and_normals():
    for side in ("L", "R"):
        obj = bpy.data.objects.get(f"Mata.{side}")
        if obj is None or obj.type != "MESH":
            continue
        me = obj.data

        m0_polys = [p for p in me.polygons if p.material_index == 0]
        avg_ny = sum((obj.matrix_world.to_3x3() @ p.normal).y for p in m0_polys) / max(1, len(m0_polys))
        if avg_ny > 0.0:
            me.flip_normals()

        verts_m0 = {vi for p in m0_polys for vi in p.vertices}
        if not verts_m0:
            verts_m0 = set(range(len(me.vertices)))
        xs = [me.vertices[i].co.x for i in verts_m0]
        zs = [me.vertices[i].co.z for i in verts_m0]
        cx = 0.5 * (min(xs) + max(xs))
        cz = 0.5 * (min(zs) + max(zs))
        x_half = max(1e-4, 0.5 * (max(xs) - min(xs)))
        z_half = max(1e-4, 0.5 * (max(zs) - min(zs)))
        span = max(max(xs) - min(xs), max(zs) - min(zs), 1e-4) * 1.12

        uv0 = me.uv_layers[0] if len(me.uv_layers) > 0 else me.uv_layers.new(name="UVMap")
        me.uv_layers.active = uv0
        uv0.active_render = True
        while len(me.uv_layers) < 2:
            me.uv_layers.new(name="UVMap_Senyum")
        uv1 = me.uv_layers[1]
        uv1.name = "UVMap_Senyum"

        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                v = me.vertices[vi]
                uv0.data[li].uv = (
                    0.5 + (v.co.x - cx) / span,
                    0.5 + (v.co.z - cz) / span,
                )
                zn = (v.co.z - cz) / z_half
                xn = (v.co.x - cx) / x_half
                sn = 0.22 * (zn - (0.14 - 0.30 * (xn * xn)))
                uv1.data[li].uv = (sn, zn)


def main():
    # 1. Capture Popo's 192-frame expressive Bluey motion once
    motion = capture_popo_expressive_motion(1, 192)

    # 2. Open original Naoki v2 blend
    bpy.ops.wm.open_mainfile(filepath=str(SRC_BLEND))
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 192
    scene.render.fps = 24

    arm = bpy.data.objects.get("ARM_Naoki") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
    if bpy.context.mode != "OBJECT":
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="OBJECT")

    # 3. Retarget 192f lively Bluey motion + jaw laugh onto ARM_Naoki & Mulut
    baked_act = apply_retargeted_motion_to_naoki(arm, motion)

    keep_acts = {baked_act}
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.data.shape_keys and obj.data.shape_keys.animation_data:
            if obj.data.shape_keys.animation_data.action:
                keep_acts.add(obj.data.shape_keys.animation_data.action)
    for act in list(bpy.data.actions):
        if act not in keep_acts:
            bpy.data.actions.remove(act)

    # 4. Bake procedural materials & grade into fair creamy-peach + living_room.jpg pastel palette
    scene.frame_set(1)
    bpy.context.view_layer.update()

    for mat in bpy.data.materials:
        convert_bsdf_to_emission(mat)

    jaket = bpy.data.objects.get("Naoki • jaket")
    if jaket:
        img_j = bake_object_emission(jaket, "Naoki_Jaket_Baked", size=1024, uv_layer_name="UVMap")
        if img_j:
            grade_image_pastel(img_j, "jacket")
            assign_baked_image_to_slots(jaket, img_j, list(range(len(jaket.data.materials))), "Naoki_Jaket_Unlit")

    skin_srgb = [0.958, 0.837, 0.756]
    kep = bpy.data.objects.get("Naoki • kepala dan telinga")
    if kep:
        img_k = bake_object_emission(kep, "Naoki_Kepala_Baked", size=1024, uv_layer_name="UVMap")
        if img_k:
            skin_srgb = grade_image_pastel(img_k, "skin")
            assign_baked_image_to_slots(kep, img_k, list(range(len(kep.data.materials))), "Naoki_Kepala_Unlit")

    tangan = bpy.data.objects.get("Naoki • tangan")
    if tangan:
        img_t = bake_object_emission(tangan, "Naoki_Tangan_Baked", size=512, uv_layer_name="UVMap")
        if img_t:
            grade_image_pastel(img_t, "skin")
            assign_baked_image_to_slots(tangan, img_t, list(range(len(tangan.data.materials))), "Naoki_Tangan_Unlit")

    set_solid_emission_srgb("Kulit • aprikot", tuple(skin_srgb))
    set_solid_emission_srgb(
        "Hidung",
        (min(1.0, skin_srgb[0]), max(0.0, skin_srgb[1] - 0.025), max(0.0, skin_srgb[2] - 0.030)),
    )
    set_solid_emission_srgb("Rambut • arang", (0.345, 0.295, 0.320))
    set_solid_emission_srgb("Alis", (0.380, 0.275, 0.240))
    set_solid_emission_srgb("Bulu mata", (0.285, 0.205, 0.185))
    set_solid_emission_srgb("Bibir", (0.500, 0.285, 0.235))
    set_solid_emission_srgb("Senyum", (0.520, 0.255, 0.235))
    set_solid_emission_srgb("Lidah", (0.960, 0.620, 0.595))
    set_solid_emission_srgb("Popok • katun", (0.996, 0.976, 0.945))
    set_solid_emission_srgb("Popok • pinggang", (0.855, 0.922, 0.968))
    set_solid_emission_srgb("Popok • perekat", (0.640, 0.785, 0.905))

    # 5. Synthesize crisp eyes, fix inverted normals, add cute 2D toe creases
    mata_l = bpy.data.objects.get("Mata.L")
    mata_r = bpy.data.objects.get("Mata.R")
    img_e = synthesize_naoki_eye_image("Naoki_Mata_Baked", size=1024)
    if mata_l:
        assign_baked_image_to_slots(mata_l, img_e, [0], "Naoki_Mata_Unlit.L")
    if mata_r:
        assign_baked_image_to_slots(mata_r, img_e, [0], "Naoki_Mata_Unlit.R")

    for side in ("L", "R"):
        mobj = bpy.data.objects.get(f"Mata.{side}")
        if mobj and len(mobj.data.materials) > 1 and mobj.data.materials[1]:
            rim = mobj.data.materials[1].copy()
            rim.name = f"14 • Tepi mata.{side}"
            mobj.data.materials[1] = rim

    setup_naoki_eyes_uv_and_normals()
    add_naoki_toe_creases(arm)

    # Save clean expressive pastel .blend (without touching original Naoki_Halo.blend!)
    OUT_BLEND.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))

    # 6. Strip SOLIDIFY modifiers and export Draco-compressed GLB
    export_objs = []
    for obj in list(bpy.data.objects):
        if obj.name.startswith(EXCLUDE_EXPORT_PREFIXES) or obj.type in ("CAMERA", "LIGHT"):
            continue
        if obj.hide_render:
            continue
        if obj.type in ("MESH", "ARMATURE", "EMPTY"):
            obj.hide_viewport = False
            obj.hide_set(False)
            for mod in list(obj.modifiers):
                if mod.type == "SOLIDIFY":
                    obj.modifiers.remove(mod)
            export_objs.append(obj)

    bpy.ops.object.select_all(action="DESELECT")
    for obj in export_objs:
        obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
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

    meta = {
        "id": "naoki_2d",
        "title": "Naoki · v2 Pastel Expressive (192f · 2D NPR)",
        "rigType": "halo_cat",
        "defaultScene": "intro_clip",
        "eyeShader": "halo_expressive",
        "eyelidColors": {
            "L": skin_srgb,
            "R": skin_srgb,
        },
        "outlineColor": [0.54, 0.39, 0.32],
        "glb": "/shared/characters/naoki/naoki_2d.glb",
        "outlineTexture": None,
        "fps": 24,
        "frameCount": 192,
        "duration": 8.0,
        "npr": {
            "cameraLensMm": 150,
            "steppedFps": 12,
            "eyebrowOutline": False,
            "outlinePx": 2.8,
        },
        "eyeLookKeys": motion["eyeLookKeys"],
        "smileLidKeys": motion["smileLidKeys"],
        "blinkCoverKeys": motion["blinkCoverKeys"],
        "beats": BEATS,
    }
    OUT_META.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(f"[naoki] Exported expressive 192f GLB -> {OUT_GLB.name} & blend -> {OUT_BLEND.name} | skin_srgb={skin_srgb}")


if __name__ == "__main__":
    main()
