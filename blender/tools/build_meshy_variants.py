"""Build Bambang Meshy (2-leg) and Poncat Meshy (2-leg & 4-leg) rigs & 4K Halo palettes.

Reuses the 26-bone Meshy armature convention from `Ido_Meshy.blend` so all 741 actions
in `rig-gambar/tools/ido-meshy/` can be retargeted uniformly across Ido, Poncat, and Bambang.

Usage (Blender 5.3):
  blender -b --factory-startup --python-exit-code 1 \
      -P blender/tools/build_meshy_variants.py -- --chars bambang --qa
  blender -b --factory-startup --python-exit-code 1 \
      -P blender/tools/build_meshy_variants.py -- --chars poncat --qa
"""

from __future__ import annotations

import json
import math
import struct
import sys
from math import cos, pi, radians, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
BLENDER_ROOT = THIS_DIR.parent
REPO_ROOT = BLENDER_ROOT.parent
HALO_CATS_DIR = THIS_DIR / "halo_cats"
if str(HALO_CATS_DIR) not in sys.path:
    sys.path.insert(0, str(HALO_CATS_DIR))

from profiles import palette, profile  # noqa: E402

DOWNLOADS = Path.home() / "Downloads"
MESHY_MODELS = DOWNLOADS / "meshy_models"

MESH_FILES = {
    "ido_2": "meshy_0d64a3c3-5e2c-468f-a970-b681d14b6a42.glb",
    "ido_4": "meshy_768fce07-4372-4f03-8275-6200b85ba1ca.glb",
    "bambang_2": "meshy_bfb8111a-451a-46ce-aa7c-20a101260172.glb",
}


def smooth(a: float, b: float, x: float) -> float:
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3.0 - 2.0 * t)


def linear(x: float) -> float:
    x = x / 255.0
    return x / 12.92 if x < 0.04045 else ((x + 0.055) / 1.055) ** 2.4


def rgb(hex_code: str) -> tuple[float, float, float, float]:
    h = hex_code.lstrip("#")
    return (*tuple(linear(v) for v in bytes.fromhex(h)), 1.0)


def enable_cycles_gpu(scene, samples: int = 8) -> None:
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 2
    pref = bpy.context.preferences.addons["cycles"].preferences
    for dtype in ("OPTIX", "CUDA"):
        try:
            pref.compute_device_type = dtype
            pref.refresh_devices()
            if any(d.type == dtype for d in pref.devices):
                for d in pref.devices:
                    d.use = d.type == dtype
                scene.cycles.device = "GPU"
                return
        except Exception:
            pass


def import_meshy_glb(glb_key: str, apply_khr_uv: bool = True):
    path = DOWNLOADS / MESH_FILES[glb_key]
    assert path.is_file(), f"Missing {path}"
    with path.open("rb") as f:
        size = struct.unpack_from("<I", f.read(20), 12)[0]
        doc = json.loads(f.read(size))
    tr = (
        doc["materials"][0]
        .get("normalTexture", {})
        .get("extensions", {})
        .get("KHR_texture_transform")
    )
    bpy.ops.import_scene.gltf(filepath=str(path))
    obj = next(a for a in bpy.context.selected_objects if a.type == "MESH")
    org = obj.parent
    m = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = Matrix.Identity(4)
    obj.data.transform(m)
    if org:
        bpy.data.objects.remove(org, do_unlink=True)
    floor = min(v.co.z for v in obj.data.vertices)
    for v in obj.data.vertices:
        v.co.z -= floor
    if apply_khr_uv and tr and obj.data.uv_layers.active:
        for loop in obj.data.uv_layers.active.data:
            u, v = loop.uv
            loop.uv = (
                tr["offset"][0] + u * tr["scale"][0],
                1.0 - tr["offset"][1] - (1.0 - v) * tr["scale"][1],
            )
    obj["Meshy"] = path.name
    obj.data.update()
    return obj


def level_stance(obj, n: int) -> None:
    for sign in (1, -1):
        for front in ([1, -1] if n == 4 else [0]):
            part = [
                v
                for v in obj.data.vertices
                if v.co.x * sign > 0 and (not front or v.co.y * front > 0) and v.co.z < 0.16
            ]
            if not part:
                continue
            gap = min(v.co.z for v in part)
            for v in part:
                v.co.z -= gap * (1.0 - smooth(0.036, 0.16, v.co.z))
    obj.data.update()


def attach_pbr_maps(obj, prefix: str, tex_paths: dict[str, Path], embed_imgs: dict[str, object] | None = None):
    mat = bpy.data.materials.new(f"{prefix} | Raw")
    mat.use_nodes = True
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    bs = nodes.get("Principled BSDF")
    bs.inputs["Specular IOR Level"].default_value = 0.08
    out_nodes = {}
    for j, k in enumerate(("color", "metallic", "roughness", "normal")):
        tex = nodes.new("ShaderNodeTexImage")
        if embed_imgs and k in embed_imgs:
            img = embed_imgs[k]
        else:
            p = tex_paths[k]
            img = bpy.data.images.load(str(p))
            img.name = f"{prefix}_{k}"
            if j:
                img.colorspace_settings.name = "Non-Color"
            img.pack()
            img.filepath_raw = f"//textures/{prefix}_{k}{p.suffix}"
        tex.image = img
        tex.location = (-900, 340 - j * 300)
        out_nodes[k] = tex
        if k == "normal":
            nm = nodes.new("ShaderNodeNormalMap")
            nm.location = (-370, -520)
            nm.inputs["Strength"].default_value = 0.42
            link(tex.outputs[0], nm.inputs["Color"])
            link(nm.outputs[0], bs.inputs["Normal"])
        else:
            slot = {"color": "Base Color", "metallic": "Metallic", "roughness": "Roughness"}[k]
            link(tex.outputs[0], bs.inputs[slot])
            if k == "color":
                nodes.active = tex
    return mat, out_nodes


def finalize_halo_pbr_shader(mat, base_socket, name: str):
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    bs = nodes.get("Principled BSDF")
    bs.inputs["Specular IOR Level"].default_value = 0.0
    link(base_socket, bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = 0.70
    mult = nodes.new("ShaderNodeMix")
    mult.data_type = "RGBA"
    mult.blend_type = "MULTIPLY"
    mult.inputs[0].default_value = 1.0
    mult.inputs[7].default_value = (0.28, 0.28, 0.28, 1.0)
    mult.location = (-350, 340)
    link(base_socket, mult.inputs[6])
    link(mult.outputs[2], bs.inputs["Base Color"])
    mat.name = name


def bake_color_socket_to_atlas(obj, mat, color_socket, img_name: str, keep_nodes: set, scene, uv_name: str | None = None, width: int = 4096):
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    bs = nodes.get("Principled BSDF")
    surface = next(a for a in nodes if a.type == "OUTPUT_MATERIAL").inputs["Surface"]

    if uv_name and obj.data.uv_layers.get(uv_name):
        obj.data.uv_layers.active = obj.data.uv_layers[uv_name]
        obj.data.uv_layers[uv_name].active_render = True

    bake = nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.new(img_name, width=width, height=width, alpha=False)
    img.colorspace_settings.name = "sRGB"
    bake.image = img
    emit = nodes.new("ShaderNodeEmission")
    link(color_socket, emit.inputs[0])
    link(emit.outputs[0], surface)
    for a in nodes:
        a.select = False
    nodes.active = bake
    bake.select = True
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    prev_samples = scene.cycles.samples
    scene.cycles.samples = 1
    bpy.ops.object.bake(type="EMIT", margin=24, margin_type="EXTEND", use_clear=True)
    scene.cycles.samples = prev_samples
    img.file_format = "PNG"
    img.filepath_raw = f"//textures/{img_name}.png"
    img.pack()

    for a in list(nodes):
        if a not in keep_nodes and a != bake:
            nodes.remove(a)
    bake.location = (-712, 338)
    bake.label = img_name
    nodes.active = bake
    link(bs.outputs[0], surface)
    return bake


def cleanup_unused_raw_nodes(mat, keep_imgs: set[str]):
    """Remove unused source TexImage nodes so glTF export emits zero multi-texture warnings."""
    nodes = mat.node_tree.nodes
    for n in list(nodes):
        if n.type == "TEX_IMAGE" and (not n.image or n.image.name not in keep_imgs):
            nodes.remove(n)


# ---------------------------------------------------------------------------
# Shader Builder Helpers (Node Graph DSL)
# ---------------------------------------------------------------------------
class ShaderDSL:
    def __init__(self, mat):
        self.nodes = mat.node_tree.nodes
        self.link = mat.node_tree.links.new

    def node(self, t: str):
        return self.nodes.new("ShaderNode" + t)

    def assign(self, sock, val):
        if isinstance(val, bpy.types.NodeSocket):
            self.link(val, sock)
        else:
            sock.default_value = val

    def calc(self, op: str, x, y=0.0):
        m = self.node("Math")
        m.operation = op
        self.assign(m.inputs[0], x)
        self.assign(m.inputs[1], y)
        return m.outputs[0]

    def smooth(self, x, a: float, b: float):
        m = self.node("MapRange")
        m.interpolation_type = "SMOOTHSTEP"
        self.assign(m.inputs[0], x)
        m.inputs[1].default_value = a
        m.inputs[2].default_value = b
        return m.outputs[0]

    def mix(self, x, y, a):
        m = self.node("MixRGB")
        for k, v in enumerate((a, x, y)):
            self.assign(m.inputs[k], rgb(v) if isinstance(v, str) else v)
        return m.outputs[0]

    def sep_xyz(self, sock):
        m = self.node("SeparateXYZ")
        self.link(sock, m.inputs[0])
        return m.outputs[:3]

    def sep_rgb(self, sock):
        m = self.node("SeparateColor")
        self.link(sock, m.inputs[0])
        return m.outputs[:3]

    def pos_xyz(self):
        tc = self.node("TexCoord")
        return self.sep_xyz(tc.outputs["Object"])


def dist2_ellipse_nodes(d: ShaderDSL, x, cx: float, rx: float, y, cy: float, ry: float, blur: float = 0.06):
    """Smooth 0..1 mask inside normalized ellipse ((x-cx)/rx)^2 + ((y-cy)/ry)^2 <= 1."""
    dx = d.calc("DIVIDE", d.calc("SUBTRACT", x, cx), rx)
    dy = d.calc("DIVIDE", d.calc("SUBTRACT", y, cy), ry)
    r2 = d.calc("ADD", d.calc("MULTIPLY", dx, dx), d.calc("MULTIPLY", dy, dy))
    return d.smooth(r2, 1.0 + blur, 1.0 - blur)


def paint_halo_oval_eyes(
    d: ShaderDSL,
    base,
    ox,
    oy,
    oz,
    in_body_uv,
    fur_hex: str,
    eye_x: float = 0.155,
    eye_z: float = 1.402,
    heterochromia: bool = False,
    sclera_hex: str = "FFF7F0",
    ring_hex: str = "1E191A",
    pupil_hex: str = "221D1E",
    outer_halo_hex: str | None = None,
    wipe_old: bool = True,
):
    """Paint canonical Halo tall-oval eyes (dark oval ring + white/blue sclera + vertical oval pupil)."""
    center_x = d.calc("ABSOLUTE", ox)
    front_mask = d.calc("MULTIPLY", d.smooth(oy, -0.30, -0.39), in_body_uv)
    if wipe_old:
        old_zone = d.calc("MULTIPLY", dist2_ellipse_nodes(d, center_x, eye_x + 0.010, 0.150, oz, 1.385, 0.168, blur=0.14), front_mask)
        base = d.mix(base, fur_hex, old_zone)

    if outer_halo_hex:
        halo_outer = dist2_ellipse_nodes(d, center_x, eye_x, 0.114, oz, eye_z, 0.145, blur=0.045)
        base = d.mix(base, outer_halo_hex, d.calc("MULTIPLY", halo_outer, front_mask))

    # Crisp dark oval outline ring (#1E191A)
    ring_mask = d.calc("MULTIPLY", dist2_ellipse_nodes(d, center_x, eye_x, 0.106, oz, eye_z, 0.136, blur=0.04), front_mask)
    base = d.mix(base, ring_hex, ring_mask)

    # Tall oval sclera fill inside ring
    sclera_mask = d.calc("MULTIPLY", dist2_ellipse_nodes(d, center_x, eye_x, 0.092, oz, eye_z, 0.122, blur=0.04), front_mask)
    if heterochromia:
        is_right_eye = d.smooth(ox, -0.02, -0.05)
        eye_blue = d.calc("MULTIPLY", sclera_mask, is_right_eye)
        eye_white = d.calc("MULTIPLY", sclera_mask, d.calc("SUBTRACT", 1.0, is_right_eye))
        base = d.mix(base, "C1DEEA", eye_blue)
        base = d.mix(base, sclera_hex, eye_white)
    else:
        base = d.mix(base, sclera_hex, sclera_mask)

    # Crisp vertical oval dark pupil (#221D1E), centered cleanly like Halo default eyes
    pupil_mask = d.calc("MULTIPLY", dist2_ellipse_nodes(d, center_x, eye_x - 0.006, 0.031, oz, eye_z - 0.003, 0.053, blur=0.05), sclera_mask)
    base = d.mix(base, pupil_hex, pupil_mask)
    return base


# ---------------------------------------------------------------------------
# Shared Rigging, Facial Patches, Animation & QA Helpers
# ---------------------------------------------------------------------------
def build_26_bone_rig(
    char_id: str,
    prefix: str,
    body_obj,
    n: int,
    scale: float,
    tail_pts: list[tuple[float, float, float]],
    arm_pts: tuple[tuple[float, float, float], tuple[float, float, float], tuple[float, float, float]] | None = None,
    face_cfg: dict | None = None,
    head_z_start: float = 0.79,
    col_obj_prefix: str | None = None,
    tail_vg_map: dict | None = None,
):
    quad = n == 4
    cap = char_id.capitalize()
    scene = bpy.context.scene
    arm = bpy.data.armatures.new(f"{prefix}_{n}_Rig")
    rig = bpy.data.objects.new(f"ARM_{prefix}_{n}", arm)
    col = bpy.data.collections.new(f"{cap} | {n} kaki")
    scene.collection.children.link(col)
    col.objects.link(rig)
    for c in list(body_obj.users_collection):
        c.objects.unlink(body_obj)
    col.objects.link(body_obj)

    prof = profile(char_id)
    rig["defaultScale"] = scale
    rig["profile"] = f"{cap} | {'Betina' if prof['gender']=='female' else 'Jantan'} | {prof.get('sizeClass','Small')}"
    arm.display_type = "STICK"

    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")

    def bone(name, a, b, parent=None):
        item = arm.edit_bones.new(name)
        item.head = Vector(a) * scale
        item.tail = Vector(b) * scale
        if parent:
            item.parent = arm.edit_bones[parent]
        return item

    mid = -0.31 if quad else -0.16
    bone("Root", (0, 0, 0), (0, 0, 0.16))
    bone("Hips", (0, 0.30 if quad else -0.10, 0.26), (0, 0.04 if quad else -0.14, 0.46), "Root")
    bone("Chest", (0, 0.04 if quad else -0.14, 0.46), (0, mid, 0.91), "Hips")
    bone("Head", (0, mid, 0.91), (0, mid, 1.60), "Chest")

    for i in range(3):
        bone(f"Tail{i+1}", tail_pts[i], tail_pts[i + 1], "Hips" if not i else f"Tail{i}")

    for sign, side in ((1, ".L"), (-1, ".R")):
        x = 0.191 * sign
        ear_y = -0.255 if quad else -0.06
        bone("Ear" + side, (x, ear_y, 1.57), (sign * 0.32, ear_y, 1.86), "Head")
        if not quad:
            sh, el, ha = arm_pts or ((0.32, -0.212, 0.835), (0.485, -0.229, 0.676), (0.58, -0.224, 0.60))
            bone("UpperArm" + side, (sh[0] * sign, sh[1], sh[2]), (el[0] * sign, el[1], el[2]), "Chest")
            bone("Hand" + side, (el[0] * sign, el[1], el[2]), (ha[0] * sign, ha[1], ha[2]), "UpperArm" + side)
        for is_front in ([True, False] if quad else [False]):
            nm = ("UpperArm" if is_front else "Thigh") + side
            if quad:
                y_paw = (-0.378 if sign == 1 else -0.162) if is_front else (0.49 if sign == 1 else 0.26)
                origin = -0.29 if is_front else 0.345
                bone(nm, (x, origin, 0.31), (x, y_paw, 0.092), "Hips")
                bone(("Hand" if is_front else "Foot") + side, (x, y_paw, 0.092), (x, y_paw - 0.092, 0.051), nm)
            else:
                bone(nm, (x, -0.11, 0.31), (x, -0.11, 0.092), "Hips")
                bone("Foot" + side, (x, -0.11, 0.092), (x, -0.202, 0.051), nm)

    bpy.ops.object.mode_set(mode="OBJECT")

    # Initial body vertex groups (tail overrides if tail_vg_map provided)
    groups = {b.name: body_obj.vertex_groups.new(name=b.name) for b in arm.bones}
    for v in body_obj.data.vertices:
        x, y, z = v.co
        side = ".L" if x > 0 else ".R"
        ax = abs(x)
        chest = smooth(0.32, 0.75, z) if not quad else max(smooth(0.12, -0.22, y), smooth(0.64, 0.94, z))
        if quad:
            chest *= smooth(0.16, 0.41, z)
        head = smooth(head_z_start, head_z_start + 0.24, z) * (1.0 - smooth(0.06, 0.34, y) if quad else 1.0)
        ear = smooth(1.60, 1.74, z) * smooth(0.115, 0.205, ax)
        weights = {"Hips": (1.0 - chest) * (1.0 - head), "Chest": chest * (1.0 - head), "Head": head * (1.0 - ear), "Ear" + side: ear * head}

        def region(a, name, b=None, r=0.0):
            if not a:
                return
            for k in weights:
                weights[k] *= 1.0 - a
            weights[name] = a * (1.0 - r)
            if b:
                weights[b] = a * r

        if not quad:
            region(smooth(0.305, 0.445, ax) * smooth(0.95, 0.79, z) * smooth(0.45, 0.58, z) * smooth(-0.04, -0.15, y), "UpperArm" + side, "Hand" + side, smooth(0.438, 0.54, ax))
        front_leg = quad and y < 0
        leg = smooth(0.365, 0.127, z) * smooth(0.028, 0.13, ax)
        if quad:
            leg *= smooth(0.01, 0.15, abs(y))
        region(leg, ("UpperArm" if front_leg else "Thigh") + side, ("Hand" if front_leg else "Foot") + side, smooth(0.155, 0.063, z))

        if tail_vg_map is not None:
            tv = tail_vg_map.get(v.index)
            if tv:
                tw, t1, t2, t3 = tv
                for k in weights:
                    weights[k] *= 1.0 - tw
                if t1:
                    weights["Tail1"] = tw * t1
                if t2:
                    weights["Tail2"] = tw * t2
                if t3:
                    weights["Tail3"] = tw * t3
        else:
            if quad:
                a = smooth(0.43, 0.557, y) * smooth(0.64, 0.857, z) * smooth(0.16, 0.09, ax)
                b = smooth(0.79, 0.96, z)
                c = smooth(0.985, 1.16, z)
            else:
                a = smooth(0.21, 0.34, y) * smooth(0.20, 0.09, ax) * smooth(0.80, 0.62, z)
                b = smooth(0.32, 0.46, y)
                c = smooth(0.34, 0.52, z)
            region(a, "Tail1", "Tail2", b)
            region(a * c, "Tail3")

        pairs = sorted(weights.items(), key=lambda it: -it[1])[:4]
        total = sum(w for _, w in pairs)
        for k, w in pairs:
            if w > 0.0 and total > 0.0:
                groups[k].add([v.index], w / total, "REPLACE")

    body_obj.data.transform(Matrix.Scale(scale, 4))
    body_obj.parent = rig
    body_obj.modifiers.new(prefix, "ARMATURE").object = rig

    # Split UpperArm->Forearm->Hand and Thigh->Shin->Foot + add Jaw, Lid.L/R, Brow.L/R bones (matching prepare.py!)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    for part, middle, tip in [("UpperArm", "Forearm", "Hand"), ("Thigh", "Shin", "Foot")]:
        for side in (".L", ".R"):
            a = bones.get(part + side)
            b = bones.get(tip + side)
            if not a or not b:
                continue
            h, t = a.head.copy(), a.tail.copy()
            mid_b = bones.new(middle + side)
            mid_b.head = h.lerp(t, 0.55)
            mid_b.tail = t
            a.tail = mid_b.head
            mid_b.parent = a
            b.parent = mid_b
            g = body_obj.vertex_groups[part + side]
            m_vg = body_obj.vertex_groups.new(name=middle + side)
            dir_v = (t - h) / (t - h).length_squared
            for v in body_obj.data.vertices:
                w = next((g0.weight for g0 in v.groups if g0.group == g.index), 0.0)
                if not w:
                    continue
                frac = smooth(0.25, 0.87, (v.co - h).dot(dir_v))
                if frac > 0:
                    m_vg.add([v.index], w * frac, "REPLACE")
                    g.add([v.index], w * (1.0 - frac), "REPLACE")

    fc = face_cfg or {}
    eye_x = fc.get("eye_x", 0.155 if not quad else 0.162)
    eye_z = fc.get("eye_z", 1.402 if not quad else 1.382)
    brow_z = fc.get("brow_z", 1.556 if not quad else 1.532)
    jaw_z = fc.get("jaw_z", 1.184 if not quad else 1.160)
    mouth_base = fc.get("mouth_base", 1.243 - 0.033 * quad)

    for name in ("Jaw", "Lid.L", "Lid.R", "Brow.L", "Brow.R"):
        sign = 1 if name.endswith(".L") else -1 if name.endswith(".R") else 0
        b = bones.new(name)
        b.parent = bones["Head"]
        bz = brow_z if "Brow" in name else (eye_z if sign else jaw_z)
        by = (-0.60 if quad else -0.44) if sign else (-0.74 if quad else -0.59)
        b.head = Vector((sign * eye_x, by, bz)) * scale
        b.tail = b.head + Vector((0, 0, 0.044 * scale))

    bpy.ops.object.mode_set(mode="OBJECT")

    # Enforce max 4 weights per vertex
    for v in body_obj.data.vertices:
        ws = sorted([(g.weight, g.group) for g in v.groups], reverse=True)
        if len(ws) > 4:
            for _, gi in ws[4:]:
                body_obj.vertex_groups[gi].remove([v.index])
            s4 = sum(a for a, _ in ws[:4])
            if s4 > 1e-8:
                for w, gi in ws[:4]:
                    body_obj.vertex_groups[gi].add([v.index], w / s4, "REPLACE")

    bpy.context.view_layer.update()

    # Ray-projected face patches (Smile, Kelopak, LidLine, Brow, Mulut, Lidah; NO Blush/Lash for males)
    pal = palette(char_id)
    obj_pref = col_obj_prefix or f"{prefix}_{n}_"

    def make_patch_mat(matkey: str, hex_col: str, strength: float = 0.75):
        mat = bpy.data.materials.get(matkey)
        if mat:
            return mat
        c = rgb(hex_col)
        mat = bpy.data.materials.new(matkey)
        mat.use_nodes = True
        mat.diffuse_color = c
        bs = mat.node_tree.nodes.get("Principled BSDF")
        bs.inputs["Emission Color"].default_value = c
        bs.inputs["Emission Strength"].default_value = strength
        bs.inputs["Base Color"].default_value = tuple(v * 0.24 for v in c[:3]) + (1.0,)
        bs.inputs["Specular IOR Level"].default_value = 0.0
        bs.inputs["Roughness"].default_value = 1.0
        mat.use_backface_culling = False
        return mat

    def add_patch(name: str, bone_name: str, point_fn, matkey: str, hex_col: str, steps: int = 36, rows: int = 28):
        vs, fs = [], []
        for i in range(rows + 1):
            for j in range(steps + 1):
                px, pz, depth = point_fn(2 * j / steps - 1, 2 * i / rows - 1)
                ok, p, _, _ = body_obj.ray_cast(Vector((px * scale, -1.5 * scale, pz * scale)), Vector((0, 1, 0)))
                assert ok, f"Ray cast missed {obj_pref}{name} at ({px:.3f}, {pz:.3f})"
                p.y += depth * scale
                vs.append(tuple(p))
                k = len(vs) - 1
                if i * j:
                    fs.append((k - steps - 2, k - steps - 1, k, k - 1))
        me = bpy.data.meshes.new(name)
        me.from_pydata(vs, [], fs)
        ob = bpy.data.objects.new(obj_pref + name, me)
        col.objects.link(ob)
        me.materials.append(make_patch_mat(matkey, hex_col))
        for p in me.polygons:
            p.use_smooth = True
        ob.parent = rig
        ob.vertex_groups.new(name=bone_name).add(list(range(len(vs))), 1.0, "REPLACE")
        ob.modifiers.new("Skin", "ARMATURE").object = rig

    def add_band(name: str, fx, width: float, matkey: str, hex_col: str, depth: float = -0.0025):
        coords, faces = [], []
        for i in range(33):
            t = i / 32.0
            x0, z0 = fx(t)
            a, b = fx(t + 0.001)
            dx, dz = a - x0, b - z0
            s_w = width * (0.03 + 0.97 * (sin(pi * t) ** 0.43)) / max(1e-6, math.hypot(dx, dz))
            coords.extend([(x0 - dz * s_w, z0 + dx * s_w), (x0 + dz * s_w, z0 - dx * s_w)])
            if i:
                faces.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
        vs = []
        for px, pz in coords:
            ok, p, _, _ = body_obj.ray_cast(Vector((px * scale, -1.5 * scale, pz * scale)), Vector((0, 1, 0)))
            assert ok, f"Ray cast missed {obj_pref}{name} at ({px:.3f}, {pz:.3f})"
            vs.append(p + Vector((0, depth * scale, 0)))
        me = bpy.data.meshes.new(name)
        me.from_pydata(vs, [], faces)
        ob = bpy.data.objects.new(obj_pref + name, me)
        col.objects.link(ob)
        me.materials.append(make_patch_mat(matkey, hex_col, 0.70))
        for p in me.polygons:
            p.use_smooth = True
        ob.parent = rig
        ob.vertex_groups.new(name="Head").add(list(range(len(vs))), 1.0, "REPLACE")
        ob.modifiers.new("Skin", "ARMATURE").object = rig

    prof = profile(char_id)
    lid_hex = fc.get("lid_hex", pal["fur"])
    lid_hex_l = fc.get("lid_hex_l", lid_hex)
    lid_hex_r = fc.get("lid_hex_r", lid_hex)
    brow_hex = fc.get("brow_hex", pal["brow"])
    smile_hex = fc.get("smile_hex", pal["smile"])
    lid_line_hex = fc.get("lid_line_hex", "1E191A")
    pupil_x_off = fc.get("pupil_x_off", -0.006)
    pupil_z_off = fc.get("pupil_z_off", -0.003)
    for side, sign in ((".L", 1), (".R", -1)):
        add_patch(
            "Pupil" + side,
            "Head",
            lambda u, v, s=sign: (
                (eye_x + pupil_x_off) * s + 0.031 * u * math.sqrt(max(0.001, 1.0 - v * v)),
                eye_z + pupil_z_off + 0.053 * v,
                -0.0022 - 0.0004 * (1.0 - u * u),
            ),
            f"Pupil {cap}",
            "1E191A",
            28,
            20,
        )
        side_lid_hex = lid_hex_l if sign > 0 else lid_hex_r
        side_lid_key = f"Kelopak {cap}" + (f" {side}" if lid_hex_l != lid_hex_r else "")
        add_patch(
            "Kelopak" + side,
            "Lid" + side,
            lambda u, v, s=sign: (
                eye_x * s + 0.120 * u * math.sqrt(max(0.001, 1.0 - 0.80 * v * v)),
                eye_z + 0.152 * v,
                0.0035 + 0.0095 * (1.0 - v),
            ),
            side_lid_key,
            side_lid_hex,
        )
        add_patch(
            "LidLine" + side,
            "Lid" + side,
            lambda u, v, s=sign: (
                eye_x * s + 0.098 * u,
                eye_z - 0.056 + 0.022 * u * u + v * 0.0055,
                0.0145,
            ),
            f"Garis mata {cap}",
            lid_line_hex,
            32,
            3,
        )
        add_patch(
            "Brow" + side,
            "Brow" + side,
            lambda u, v, s=sign: (
                eye_x * s + 0.071 * u,
                brow_z + 0.006 + 0.021 * (1.0 - u * u) + v * 0.008 * (1.0 - 0.75 * u * u),
                -0.005,
            ),
            f"Alis {cap}",
            brow_hex,
            28,
            4,
        )
        if prof.get("blush", False):
            add_band(
                "Blush" + side,
                lambda t, s=sign: (s * (0.194 + 0.095 * t), mouth_base - 0.068 + 0.008 * sin(pi * t)),
                0.014,
                f"Blush {cap}",
                fc.get("blush_hex", "E08678"),
            )
        if prof.get("eyelashes", False):
            lw0 = 0.0095 if fc.get("extra_lash") else 0.0072
            lw1 = 0.0085 if fc.get("extra_lash") else 0.0064
            add_band(
                "Lash0" + side,
                lambda t, s=sign: (s * (eye_x + 0.078 + 0.038 * t), eye_z + 0.072 + 0.015 * t),
                lw0,
                f"Lash {cap}",
                "1E191A",
                depth=-0.0055,
            )
            add_band(
                "Lash1" + side,
                lambda t, s=sign: (s * (eye_x + 0.088 + 0.038 * t), eye_z + 0.046 + 0.013 * t),
                lw1,
                f"Lash {cap}",
                "1E191A",
                depth=-0.0055,
            )
            if fc.get("extra_lash"):
                add_band(
                    "Lash2" + side,
                    lambda t, s=sign: (s * (eye_x + 0.062 + 0.035 * t), eye_z + 0.096 + 0.018 * t),
                    0.0085,
                    f"Lash {cap}",
                    "1E191A",
                    depth=-0.0055,
                )
        add_band(
            "Smile" + side,
            lambda t, s=sign: (s * 0.088 * t, mouth_base - 0.038 * sin(pi * t)),
            0.006,
            f"Smile {cap}",
            smile_hex,
        )
    add_band("Smile", lambda t: (0.0, mouth_base + 0.026 * t), 0.005, f"Smile {cap}", smile_hex)
    add_patch(
        "MouthFrown",
        "Head",
        lambda u, v: (
            0.088 * u,
            mouth_base - 0.018 - 0.024 * u * u + v * 0.0055,
            0.026,
        ),
        f"Frown {cap}",
        "1E191A",
        28,
        3,
    )
    for side, sign in ((".L", 1), (".R", -1)):
        add_patch(
            "LowerLid" + side,
            "Head",
            lambda u, v, s=sign: (
                eye_x * s + 0.116 * u * math.sqrt(max(0.001, 1.0 - 0.72 * v * v)),
                eye_z - 0.055 + 0.088 * v,
                0.026,
            ),
            side_lid_key,
            lid_hex_l if sign > 0 else lid_hex_r,
        )
        add_patch(
            "LowerLidArc" + side,
            "Head",
            lambda u, v, s=sign: (
                eye_x * s + 0.102 * u,
                eye_z + 0.026 - 0.034 * u * u + v * 0.006,
                0.025,
            ),
            f"Garis senyum mata {cap}",
            "1E191A",
            32,
            3,
        )
        add_patch(
            "Tears" + side,
            "Head",
            lambda u, v, s=sign: (
                (eye_x + 0.072) * s + 0.028 * u * (1.0 - 0.65 * (v + 1.0) * 0.5),
                eye_z - 0.135 + 0.044 * v,
                0.025,
            ),
            f"Air mata {cap}",
            "7CE0FF",
            20,
            18,
        )
    add_band(
        "AngerMark0",
        lambda t: (0.218 + 0.032 * t, 1.488 + 0.034 * t),
        0.0065,
        f"Marah {cap}",
        "E04A44",
        depth=0.025,
    )
    add_band(
        "AngerMark1",
        lambda t: (0.250 - 0.032 * t, 1.488 + 0.034 * t),
        0.0065,
        f"Marah {cap}",
        "E04A44",
        depth=0.025,
    )
    add_patch(
        "Mulut",
        "Jaw",
        lambda u, v: (
            0.112 * u * math.sqrt(max(0.001, 1.0 - v * v)),
            mouth_base - 0.078 + 0.070 * v,
            0.012 + 0.005 * (1.0 - v) + 0.003 * u * u,
        ),
        f"Mulut {cap}",
        "2E1418",
        28,
        22,
    )
    add_patch(
        "Gigi",
        "Jaw",
        lambda u, v: (
            0.076 * u * math.sqrt(max(0.001, 1.0 - 0.55 * v * v)),
            mouth_base - 0.022 + 0.013 * v,
            0.010 + 0.001 * u * u,
        ),
        f"Gigi {cap}",
        "FFFFFF",
        20,
        8,
    )
    add_patch(
        "Lidah",
        "Jaw",
        lambda u, v: (
            0.068 * u * math.sqrt(max(0.001, 1.0 - v * v)),
            mouth_base - 0.112 + 0.024 * v,
            0.009 + 0.001 * u * u,
        ),
        f"Lidah {cap}",
        "DE6E75",
        24,
        10,
    )

    # Animate Menoleh 96f
    for f, turn_d, tilt_d, nod_d, tail_d, lift_d, ear_d in [
        (1, 0, 0, 0, 0, 0, 0),
        (10, -2, 0, 1, 7, 1, 0),
        (19, -11, -3, 0, 12, 4, -9),
        (26, -10, -5, -3, 8, 6, 2),
        (36, -10, -4, -2, -6, 5, 0),
        (48, 0, 0, 3, -12, 0, 0),
        (56, 8, 3, -2, -6, 0, 0),
        (68, 8, 3, -1, 9, 0, -5),
        (77, 6, 2, 2, 12, 0, 0),
        (86, 1, 0, 1, 2, 0, 0),
        (97, 0, 0, 0, 0, 0, 0),
    ]:
        def rotate(bname: str, rx=0.0, ry=0.0, rz=0.0):
            pb = rig.pose.bones[bname]
            q_b = pb.bone.matrix_local.to_quaternion()
            pb.rotation_quaternion = (
                q_b.inverted()
                @ Quaternion((0, 0, 1), radians(rz))
                @ Quaternion((0, 1, 0), radians(ry))
                @ Quaternion((1, 0, 0), radians(rx))
                @ q_b
            )
            pb.keyframe_insert("rotation_quaternion", frame=f, group=bname)

        rotate("Head", nod_d, tilt_d, turn_d)
        rotate("Ear.R", 0, ear_d)
        rotate("Ear.L", 0, -ear_d * 0.45)
        rotate("Chest", 0.52 * sin(4 * pi * (f - 1) / 96), 0, turn_d * 0.12)
        for k in range(1, 4):
            rotate(f"Tail{k}", tail_d * 0.1, tail_d * 0.5, tail_d * 0.45)
        if not quad:
            rotate("UpperArm.R", 0, lift_d * 3, -lift_d)
            rotate("Hand.R", 0, lift_d * 2, 0)
    rig.animation_data.action.name = f"{cap}_{n}_Menoleh"
    return rig, col


# ---------------------------------------------------------------------------
# 1. BAMBANG MESHY (2 kaki)
# ---------------------------------------------------------------------------
def build_bambang(save_blend: bool = True, render_qa: bool = True, rest_dir: Path | None = None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end, scene.render.fps = 1, 96, 24
    enable_cycles_gpu(scene, 8)

    obj = import_meshy_glb("bambang_2", apply_khr_uv=True)
    level_stance(obj, 2)
    obj.name = obj.data.name = "Bambang_2_Body"

    tex_paths = {
        "color": MESHY_MODELS / "Orange_Cat_2_Feet_Quad_Remesh_color.webp",
        "metallic": MESHY_MODELS / "Orange_Cat_2_Feet_Quad_Remesh_metallic.png",
        "roughness": MESHY_MODELS / "Orange_Cat_2_Feet_Quad_Remesh_roughness.png",
        "normal": MESHY_MODELS / "Orange_Cat_2_Feet_Quad_Remesh_normal.png",
    }
    mat, tnodes = attach_pbr_maps(obj, "Bambang_2", tex_paths)
    keep = set(mat.node_tree.nodes)

    # Recolor Orange_Cat to Bambang's canonical Halo palette
    d = ShaderDSL(mat)
    r, g, b = d.sep_rgb(tnodes["color"].outputs[0])
    rg, _, _ = d.sep_rgb(tnodes["roughness"].outputs[0])
    mt, _, _ = d.sep_rgb(tnodes["metallic"].outputs[0])
    ox, oy, oz = d.pos_xyz()
    center_x = d.calc("ABSOLUTE", ox)

    # Base orange (#F2B782) & cream (#FFF1DF / #FFE8D1)
    min_rgb = d.calc("MINIMUM", r, d.calc("MINIMUM", g, b))
    max_rgb = d.calc("MAXIMUM", r, d.calc("MAXIMUM", g, b))
    sat = d.calc("SUBTRACT", max_rgb, min_rgb)
    # Light fur/white regions: high min_rgb
    is_white = d.smooth(min_rgb, linear(145), linear(200))
    # Light cream tail tip / brows (tan desaturated warm)
    is_cream_accent = d.calc("MULTIPLY", d.smooth(r, linear(170), linear(210)), d.smooth(b, linear(85), linear(130)))
    base = d.mix("F2B782", "FFE8D1", is_cream_accent)
    base = d.mix(base, "FFF1DF", is_white)

    # Pink inner ears (z > 1.48, pink tint)
    is_pink = d.calc("MULTIPLY", d.smooth(b, linear(115), linear(155)), d.smooth(sat, 0.08, 0.22))
    base = d.mix(base, "F7B8A7", d.calc("MULTIPLY", is_pink, d.smooth(oz, 1.45, 1.56)))

    # Dark brown collar band (tightened z in 0.885..0.975 so it never bleeds up onto white cheeks)
    is_dark = d.calc("SUBTRACT", 1.0, d.smooth(max_rgb, linear(60), linear(125)))
    collar_band = d.calc("MULTIPLY", d.smooth(oz, 0.885, 0.905), d.smooth(oz, 0.975, 0.955))
    base = d.mix(base, "5C3126", d.calc("MULTIPLY", collar_band, d.calc("SUBTRACT", 1.0, is_white)))

    # Red bell (#D94C42) across whole spherical bell below clasp; tiny gold clasp only above z=0.895
    bell_zone = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", d.smooth(center_x, 0.12, 0.07), d.smooth(oy, -0.51, -0.57)),
        d.calc("MULTIPLY", d.smooth(oz, 0.73, 0.77), d.smooth(oz, 0.915, 0.89)),
    )
    bell_sat = d.smooth(d.calc("SUBTRACT", r, b), 0.18, 0.40)
    bell_body = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", bell_zone, bell_sat),
        d.calc("SUBTRACT", 1.0, is_white),
    )
    base = d.mix(base, "D94C42", bell_body)
    clasp_zone = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", d.smooth(center_x, 0.045, 0.025), d.smooth(oy, -0.52, -0.57)),
        d.calc("MULTIPLY", d.smooth(oz, 0.89, 0.905), d.smooth(oz, 0.94, 0.92)),
    )
    base = d.mix(base, "F2B75B", d.calc("MULTIPLY", clasp_zone, d.smooth(mt, 0.25, 0.65)))

    # Dark brown nose (#482F29) on snout tip
    nose_zone = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", d.smooth(center_x, 0.048, 0.024), d.smooth(oy, -0.60, -0.635)),
        d.calc("MULTIPLY", d.smooth(oz, 1.245, 1.265), d.smooth(oz, 1.315, 1.295)),
    )
    nose_warm = d.smooth(d.calc("SUBTRACT", r, b), 0.04, 0.14)
    base = d.mix(base, "482F29", d.calc("MULTIPLY", nose_zone, nose_warm))

    # Canonical Halo tall-oval eyes + dark whiskers to tip
    base = paint_halo_oval_eyes(d, base, ox, oy, oz, 1.0, "F2B782", eye_x=0.155, eye_z=1.402, wipe_old=True)
    whisker_zone = d.calc(
        "MULTIPLY",
        d.calc("MULTIPLY", d.smooth(center_x, 0.14, 0.17), d.smooth(oy, -0.30, -0.38)),
        d.calc("MULTIPLY", d.smooth(oz, 1.12, 1.15), d.smooth(oz, 1.35, 1.30)),
    )
    base = d.mix(base, "2B1D19", d.calc("MULTIPLY", is_dark, whisker_zone))

    bake_img = bake_color_socket_to_atlas(obj, mat, base, "Bambang_2_Halo", keep, scene)
    finalize_halo_pbr_shader(mat, bake_img.outputs[0], "Bambang 2 | Halo")
    # Remove unused raw color node cleanly (keep metallic, roughness, normal, and baked color)
    for n_raw in list(mat.node_tree.nodes):
        if n_raw == tnodes["color"]:
            mat.node_tree.nodes.remove(n_raw)

    # Setup 26-bone rig at canonical Bambang scale 1.18
    pal = palette("bambang")
    rig, col = build_26_bone_rig(
        "bambang",
        "Bambang",
        obj,
        2,
        1.18,
        tail_pts=[(0, 0.25, 0.22), (0, 0.42, 0.20), (0, 0.56, 0.36), (0, 0.62, 0.56)],
        arm_pts=((0.34, -0.20, 0.80), (0.48, -0.25, 0.71), (0.58, -0.295, 0.65)),
        face_cfg={
            "eye_x": 0.155,
            "eye_z": 1.402,
            "brow_z": 1.592,
            "jaw_z": 1.195,
            "mouth_base": 1.238,
            "lid_hex": pal["fur"],
            "brow_hex": pal["brow"],
            "smile_hex": pal["smile"],
        },
        head_z_start=0.95,  # keeps brown collar & bell locked cleanly on Chest!
    )

    if save_blend:
        out_dir = BLENDER_ROOT / "characters" / "bambang" / "meshy"
        out_dir.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(out_dir / "Bambang_Meshy.blend"), compress=True, relative_remap=False)
        print("[bambang] Saved Bambang_Meshy.blend")

    if rest_dir:
        rest_dir.mkdir(parents=True, exist_ok=True)
        bpy.ops.object.select_all(action="DESELECT")
        for ob in col.objects:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = rig
        for n_img in obj.active_material.node_tree.nodes:
            if n_img.type == "TEX_IMAGE" and n_img.image and n_img.image.colorspace_settings.name == "Non-Color":
                n_img.image.scale(1536, 1536)
        bpy.ops.export_scene.gltf(
            filepath=str(rest_dir / "rest2.glb"),
            use_selection=True,
            export_format="GLB",
            export_animation_mode="ACTIVE_ACTIONS",
            export_frame_range=True,
            export_anim_slide_to_zero=True,
            export_force_sampling=True,
            export_image_format="AUTO",
            export_extras=True,
        )
        print(f"[bambang] Exported {rest_dir / 'rest2.glb'}")

    if render_qa:
        render_meshy_qa("bambang", [(rig, col, 2)], scale=1.18)


# ---------------------------------------------------------------------------
# 2. PONCAT MESHY (2 kaki & 4 kaki with fluffy tufted tail from Bambang!)
# ---------------------------------------------------------------------------
def extract_bambang_tail_bmesh() -> bmesh.types.BMesh:
    """Import Bambang Meshy and extract only its fluffy upward-tufted tail cleanly without any torso wall."""
    b_obj = import_meshy_glb("bambang_2", apply_khr_uv=True)
    bm = bmesh.new()
    bm.from_mesh(b_obj.data)
    bm.verts.ensure_lookup_table()
    # Keep only the fluffy tail: tight upper puff/tip (y > 0.38) + lower tail stem (y > 0.30, z < 0.31), |x| < 0.115
    for v in list(bm.verts):
        in_tail = abs(v.co.x) < 0.115 and (
            (v.co.y > 0.38 and v.co.z < 0.69) or (v.co.y > 0.30 and v.co.z < 0.31)
        )
        if not in_tail:
            bm.verts.remove(v)
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    for v in list(bm.verts):
        if not v.link_faces:
            bm.verts.remove(v)
    bpy.data.objects.remove(b_obj, do_unlink=True)
    return bm


def clean_whiskers_bmesh(bm: bmesh.types.BMesh, quad: bool) -> None:
    """Remove disconnected cheek whisker islands and tuck attached 4-leg cheek bristles inside cheek shell."""
    seen = set()
    remove_whisker = set()
    for v in bm.verts:
        if v.index in seen:
            continue
        comp = [v]
        seen.add(v.index)
        for cur in comp:
            for e in cur.link_edges:
                u = e.other_vert(cur)
                if u.index not in seen:
                    seen.add(u.index)
                    comp.append(u)
        if len(comp) < 160:
            max_cx = max(abs(x.co.x) for x in comp)
            cx = sum(abs(x.co.x) for x in comp) / len(comp)
            cy = sum(x.co.y for x in comp) / len(comp)
            cz = sum(x.co.z for x in comp) / len(comp)
            if max_cx > 0.385 and cx > 0.25 and cy < -0.22 and 1.00 < cz < 1.36:
                remove_whisker.update(comp)
        elif quad and len(comp) < 950 and max(x.co.z for x in comp) < 1.70:
            for v in comp:
                if 1.02 < v.co.z < 1.32 and v.co.y < -0.42 and abs(v.co.x) > 0.315:
                    v.co.x = math.copysign(0.295, v.co.x)
                    v.co.y = max(v.co.y, -0.46)
    for v in remove_whisker:
        if v.is_valid:
            bm.verts.remove(v)


def clean_whiskers(body_obj, n: int) -> None:
    """Clean cheek whiskers on an imported Meshy body mesh without changing its tail or body UVs."""
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.verts.ensure_lookup_table()
    clean_whiskers_bmesh(bm, n == 4)
    bm.to_mesh(body_obj.data)
    bm.free()
    body_obj.data.update()


def replace_poncat_tail(body_obj, n: int, tail_bm_src: bmesh.types.BMesh) -> dict[int, tuple[float, float, float, float]]:
    """Remove Ido's rounded short tail & whiskers, keep body UVs 1:1 unscaled, place fluffy tail UVs in free box [0.922..0.988, 0.340..0.488]."""
    quad = n == 4
    bm = bmesh.new()
    bm.from_mesh(body_obj.data)
    bm.verts.ensure_lookup_table()
    uv_lay = bm.loops.layers.uv.active

    # 1. Clean cheek whiskers
    clean_whiskers_bmesh(bm, quad)

    # 2. Remove old 4-leg protruding tail cleanly; flatten old 2-leg tail flush into rump (avoids octagonal hole!)
    for v in list(bm.verts):
        if quad:
            is_old_tail = (v.co.y > 0.45 and v.co.z > 0.96 and abs(v.co.x) < 0.15) or (
                v.co.y > 0.55 and v.co.z > 0.76 and abs(v.co.x) < 0.15
            )
            if is_old_tail:
                bm.verts.remove(v)
        elif v.co.y > 0.285 and v.co.z < 0.65 and abs(v.co.x) < 0.145:
            t = max(0.0, 1.0 - abs(v.co.x) / 0.145)
            v.co.y = min(v.co.y, 0.285 - 0.015 * t)

    # 3. Clone & transform Bambang's fluffy upward tufted tail onto Poncat's rump
    t_copy = tail_bm_src.copy()
    t_uv = t_copy.loops.layers.uv.active
    t_verts = list(t_copy.verts)
    min_y = min(v.co.y for v in t_verts)
    min_z = min(v.co.z for v in t_verts)
    base_pivot = Vector((0.0, min_y, min_z + 0.11))

    if quad:
        rot = Euler((radians(24.0), 0.0, 0.0), "XYZ").to_matrix().to_4x4()
        target_anchor = Vector((0.0, 0.45, 0.73))
        tail_scale = Matrix.Scale(1.18, 4)
    else:
        rot = Euler((radians(-4.0), 0.0, 0.0), "XYZ").to_matrix().to_4x4()
        target_anchor = Vector((0.0, 0.24, 0.20))
        tail_scale = Matrix.Scale(1.04, 4)

    xf = Matrix.Translation(target_anchor) @ rot @ tail_scale @ Matrix.Translation(-base_pivot)

    vmap = {}
    for tv in t_verts:
        co = xf @ tv.co
        vmap[tv] = bm.verts.new(co)

    tail_faces = []
    for tf in t_copy.faces:
        nverts = [vmap[v] for v in tf.verts]
        if len(set(nverts)) == len(nverts):
            try:
                nf = bm.faces.new(nverts)
                nf.smooth = True
                for nl, ol in zip(nf.loops, tf.loops):
                    u, v = ol[t_uv].uv
                    nl[uv_lay].uv = (0.926 + u * 0.058, 0.348 + v * 0.132)
                tail_faces.append(nf)
            except ValueError:
                pass
    t_copy.free()

    bmesh.ops.recalc_face_normals(bm, faces=tail_faces)
    bm.verts.ensure_lookup_table()
    bm.to_mesh(body_obj.data)
    bm.free()
    body_obj.data.update()

    # Identify fluffy tail vertices cleanly via their free UV box (u > 0.918, 0.335 < v < 0.495)
    bm_chk = bmesh.new()
    bm_chk.from_mesh(body_obj.data)
    uv_l = bm_chk.loops.layers.uv.active
    is_tail_vi = set()
    for f in bm_chk.faces:
        if all(l[uv_l].uv[0] > 0.918 and 0.335 < l[uv_l].uv[1] < 0.495 for l in f.loops):
            for v in f.verts:
                is_tail_vi.add(v.index)
    bm_chk.free()

    tail_vg_map = {}
    for vi in is_tail_vi:
        co = body_obj.data.vertices[vi].co
        if quad:
            t_along = smooth(0.45, 0.92, co.y)
            tw = smooth(0.43, 0.50, co.y)
            w2 = smooth(0.75, 0.95, co.z)
            w3 = smooth(0.95, 1.18, co.z)
        else:
            tw = smooth(0.24, 0.30, co.y)
            w2 = smooth(0.32, 0.48, co.y)
            w3 = smooth(0.36, 0.56, co.z)
        t1 = max(0.0, (1.0 - w2) * (1.0 - w3))
        t2 = max(0.0, w2 * (1.0 - w3))
        t3 = max(0.0, w3)
        s = t1 + t2 + t3 or 1.0
        tail_vg_map[vi] = (tw, t1 / s, t2 / s, t3 / s)
    return tail_vg_map


def build_poncat(save_blend: bool = True, render_qa: bool = True, rest_dir: Path | None = None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end, scene.render.fps = 1, 96, 24
    enable_cycles_gpu(scene, 8)

    tail_bm = extract_bambang_tail_bmesh()
    # Borrow Bambang's tail normal/roughness maps briefly for baking Poncat's tail texture slot if needed,
    # while painting clean Poncat charcoal + fur!
    pal = palette("poncat")
    pairs = []

    for n in (2, 4):
        obj = import_meshy_glb(f"ido_{n}", apply_khr_uv=True)
        level_stance(obj, n)
        obj.name = obj.data.name = f"Poncat_{n}_Body"

        tex_paths = {
            "color": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_color (1).webp",
            "metallic": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_metallic (1).png",
            "roughness": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_roughness (1).png",
            "normal": MESHY_MODELS / f"Cat_{n}_Feet_Quad_Remesh_normal (1).png",
        }
        # Transplant fluffy tufted tail + remap UVs disjointly BEFORE baking!
        tail_vg_map = replace_poncat_tail(obj, n, tail_bm)

        mat, tnodes = attach_pbr_maps(obj, f"Poncat_{n}", tex_paths)
        keep = set(mat.node_tree.nodes)

        d = ShaderDSL(mat)
        r, g, b = d.sep_rgb(tnodes["color"].outputs[0])
        rg, _, _ = d.sep_rgb(tnodes["roughness"].outputs[0])
        ox, oy, oz = d.pos_xyz()
        center_x = d.calc("ABSOLUTE", ox)
        uv_node = d.node("TexCoord")
        uv_u, uv_v, _ = d.sep_xyz(uv_node.outputs["UV"])

        # Fluffy tail UV mask: bounded to free cell [0.922..0.988, 0.335..0.495] so left ear/mouth UVs at u>0.92, v!=0.34..0.48 stay cream!
        is_tail = d.calc(
            "MULTIPLY",
            d.smooth(uv_u, 0.914, 0.920),
            d.calc("MULTIPLY", d.smooth(uv_v, 0.335, 0.343), d.smooth(uv_v, 0.495, 0.487)),
        )
        in_body_uv = d.calc("SUBTRACT", 1.0, is_tail)

        # Base Poncat cream fur (#FFF5ED)
        base = rgb("FFF5ED")

        # 1. Right ear + tight top-corner temple cap (matches turnaround without covering forehead/cheek!)
        ear_cap_metric = d.calc("ADD", oz, d.calc("MULTIPLY", ox, -0.62))
        ear_cap = d.calc(
            "MULTIPLY",
            d.smooth(ear_cap_metric, 1.70, 1.74),
            d.smooth(ox, -0.04, -0.11),
        )
        base = d.mix(rgb("FFF5ED"), "544C4D", ear_cap)

        # 2. Pink inner ears (#FFB4B2)
        blush_ear = d.calc("MULTIPLY", d.smooth(b, linear(103), linear(129)), d.calc("MULTIPLY", d.smooth(oz, 1.42, 1.50), d.smooth(oy, -0.08, 0.06)))
        base = d.mix(base, "FFB4B2", d.calc("MULTIPLY", blush_ear, in_body_uv))

        # 3. 2-leg charcoal gloves (wrist-to-fingers |x|>0.455) & boots; 4-leg charcoal front legs + pink hind pads
        if n == 2:
            gloves = d.smooth(center_x, 0.455, 0.485)
            boots = d.calc(
                "MULTIPLY",
                d.smooth(oz, 0.25, 0.20),
                d.calc("MULTIPLY", d.smooth(oy, 0.16, 0.10), d.smooth(center_x, 0.34, 0.27)),
            )
            base = d.mix(base, "544C4D", gloves)
            base = d.mix(base, "544C4D", boots)
        else:
            leg_sides = d.smooth(center_x, 0.055, 0.125)
            front_legs = d.calc(
                "MULTIPLY",
                d.calc("MULTIPLY", d.smooth(oy, -0.05, -0.14), d.smooth(oz, 0.49, 0.40)),
                leg_sides,
            )
            base = d.mix(base, "544C4D", front_legs)
            hind_pads = d.calc("MULTIPLY", d.smooth(oy, 0.14, 0.22), d.smooth(oz, 0.045, 0.020))
            base = d.mix(base, "FFB4B2", hind_pads)

        # 4. Big oval dark rump patch + fluffy charcoal tail (#544C4D)
        if n == 2:
            rump_dy = d.calc("SUBTRACT", oz, 0.42)
            rump_r = d.calc("ADD", d.calc("MULTIPLY", ox, ox), d.calc("MULTIPLY", rump_dy, rump_dy))
            rump_spot = d.calc("MULTIPLY", d.smooth(rump_r, 0.105, 0.080), d.smooth(oy, 0.08, 0.14))
        else:
            rump_dz = d.calc("SUBTRACT", oz, 0.80)
            rump_r = d.calc("ADD", d.calc("MULTIPLY", ox, ox), d.calc("MULTIPLY", rump_dz, rump_dz))
            rump_spot = d.calc("MULTIPLY", d.smooth(rump_r, 0.105, 0.080), d.smooth(oy, 0.30, 0.38))
        base = d.mix(base, "544C4D", d.calc("MAXIMUM", rump_spot, is_tail))

        # 5. Pink nose (#F29EA0) on snout tip
        nose_tip = d.calc("MULTIPLY", d.smooth(center_x, 0.062, 0.032), d.smooth(r, linear(33), linear(47)))
        nose_mask = d.calc(
            "MULTIPLY",
            d.calc("MULTIPLY", nose_tip, d.calc("MULTIPLY", d.smooth(oz, 1.17, 1.21), d.smooth(oz, 1.31, 1.27))),
            d.smooth(oy, -0.50, -0.54),
        )
        base = d.mix(base, "F29EA0", nose_mask)

        # 6. Canonical Halo tall-oval eyes (black ring + white sclera + vertical oval pupil)
        ex = 0.155 if n == 2 else 0.162
        ez = 1.402 if n == 2 else 1.382
        base = paint_halo_oval_eyes(d, base, ox, oy, oz, in_body_uv, pal["fur"], eye_x=ex, eye_z=ez, wipe_old=False)

        # Bake ONLY Poncat_{n}_Halo 4K color onto intact UVMap, keeping original lossless normal/roughness/metallic intact!
        bake_img = bake_color_socket_to_atlas(obj, mat, base, f"Poncat_{n}_Halo", keep, scene)
        finalize_halo_pbr_shader(mat, bake_img.outputs[0], f"Poncat {n} | Halo")
        if tnodes["color"] in mat.node_tree.nodes.values():
            mat.node_tree.nodes.remove(tnodes["color"])

        tail_pts = (
            [(0, 0.48, 0.72), (0, 0.62, 0.88), (0, 0.64, 1.10), (0, 0.55, 1.30)]
            if n == 4
            else [(0, 0.25, 0.22), (0, 0.42, 0.20), (0, 0.56, 0.36), (0, 0.62, 0.56)]
        )
        rig, col = build_26_bone_rig(
            "poncat",
            "Poncat",
            obj,
            n,
            0.70,
            tail_pts=tail_pts,
            face_cfg={
                "lid_hex": pal["fur"],
                "brow_hex": pal["brow"],
                "smile_hex": pal["smile"],
            },
            tail_vg_map=tail_vg_map,
        )
        pairs.append((rig, col, n))

    tail_bm.free()

    if save_blend:
        out_dir = BLENDER_ROOT / "characters" / "poncat" / "meshy"
        out_dir.mkdir(parents=True, exist_ok=True)
        scene.frame_set(1)
        for rig, _, n in pairs:
            rig.location.x = -0.555 if n == 2 else 0.555
            rig.rotation_euler.z = radians(24 if n == 2 else -34)
        bpy.ops.outliner.orphans_purge(do_recursive=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(out_dir / "Poncat_Meshy.blend"), compress=True, relative_remap=False)
        print("[poncat] Saved Poncat_Meshy.blend")

    if rest_dir:
        rest_dir.mkdir(parents=True, exist_ok=True)
        for rig, col, n in pairs:
            rig.location.x = 0.0
            rig.rotation_euler.z = 0.0
            bpy.ops.object.select_all(action="DESELECT")
            for ob in col.objects:
                ob.select_set(True)
            bpy.context.view_layer.objects.active = rig
            bpy.ops.export_scene.gltf(
                filepath=str(rest_dir / f"rest{n}.glb"),
                use_selection=True,
                export_format="GLB",
                export_animation_mode="ACTIVE_ACTIONS",
                export_frame_range=True,
                export_anim_slide_to_zero=True,
                export_force_sampling=True,
                export_image_format="AUTO",
                export_extras=True,
            )
            print(f"[poncat] Exported {rest_dir / f'rest{n}.glb'}")

    if render_qa:
        render_meshy_qa("poncat", pairs, scale=0.70)


def render_meshy_qa(char_id: str, pairs, scale: float):
    scene = bpy.context.scene
    qa_dir = BLENDER_ROOT / "out" / "meshy_qa"
    qa_dir.mkdir(parents=True, exist_ok=True)
    scene.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("QAStudio")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.56, 0.57, 0.64, 1.0)
    scene.world = w

    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.0001))
    ground = bpy.context.object
    ground.name = "QA_Floor"
    gmat = bpy.data.materials.new("QA_Aprikot")
    gmat.use_nodes = True
    gmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.665, 0.539, 0.44, 1.0)
    ground.data.materials.append(gmat)

    tgt = Vector((0, 0, 0.66 * (scale / 0.70)))
    for pos, energy in [((-2, -3, 4), 147), ((1, 1.4, 2.7), 136), ((2, -1, 2), 48)]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        l = bpy.context.object
        l.data.energy = energy
        l.data.size = 2.8
        l.rotation_euler = (tgt - l.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.object.camera_add(location=(0, -6.0, 1.59 * (scale / 0.70)))
    cam = scene.camera = bpy.context.object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = (2.6 if len(pairs) > 1 else 2.2) * (scale / 0.70)
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()

    for rig, _, n in pairs:
        if len(pairs) == 1:
            rig.location.x = 0.0
            rig.rotation_euler.z = radians(24)
        else:
            rig.location.x = (-0.555 if n == 2 else 0.555) * (scale / 0.70)
            rig.rotation_euler.z = radians(24 if n == 2 else -34)

    scene.frame_set(1)
    scene.cycles.samples = 12
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 720
    scene.render.filepath = str(qa_dir / f"{char_id}_meshy_qa.png")
    bpy.ops.render.render(write_still=True)
    print(f"[qa] Rendered {scene.render.filepath}")
    if char_id == "poncat":
        for rig, _, n in pairs:
            rig.rotation_euler.z = radians(155 if n == 2 else -145)
        scene.render.filepath = str(qa_dir / f"{char_id}_meshy_rear_qa.png")
        bpy.ops.render.render(write_still=True)
        print(f"[qa] Rendered {scene.render.filepath}")
    elif char_id == "bobol":
        for rig, _, n in pairs:
            for bname in (("Lid.L", "Lid.R") if n == 2 else ("Jaw",)):
                rig.pose.bones[bname].location.z = 0.033 * scale
        scene.render.filepath = str(qa_dir / f"{char_id}_meshy_face_qa.png")
        bpy.ops.render.render(write_still=True)
        print(f"[qa] Rendered {scene.render.filepath}")
        for rig, _, n in pairs:
            rig.rotation_euler.z = radians(90 if n == 2 else -90)
        scene.render.filepath = str(qa_dir / f"{char_id}_meshy_side_qa.png")
        bpy.ops.render.render(write_still=True)
        print(f"[qa] Rendered {scene.render.filepath}")


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    chars = ["bambang", "poncat"]
    if "--chars" in argv:
        raw = argv[argv.index("--chars") + 1]
        chars = ["bambang", "poncat"] if raw == "all" else [c.strip().lower() for c in raw.split(",")]
    do_qa = "--qa" in argv
    rest_base = Path(argv[argv.index("--rest") + 1]) if "--rest" in argv else None

    if "bambang" in chars:
        build_bambang(save_blend=True, render_qa=do_qa, rest_dir=(rest_base / "bambang" if rest_base else None))
    if "poncat" in chars:
        build_poncat(save_blend=True, render_qa=do_qa, rest_dir=(rest_base / "poncat" if rest_base else None))


if __name__ == "__main__":
    main()
