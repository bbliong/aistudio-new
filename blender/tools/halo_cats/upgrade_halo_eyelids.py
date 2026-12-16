"""Upgrade all Halo cat Blender rigs (<Cat>_Halo.blend) with Bingo/Bluey-style
sliding Upper & Lower Eyelids matched to each cat's exact left/right head-fur color,
plus curved happy-smile lid support (Lengkung senyum) and eyelash tracking.

Automatically backs up each <Cat>_Halo.blend -> <Cat>_Halo_backup.blend once before modifying.

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/upgrade_halo_eyelids.py
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/upgrade_halo_eyelids.py -- belang ireng cupi
"""

from __future__ import annotations

import shutil
import statistics
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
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


def srgb_to_linear(c: float) -> float:
    c = max(0.0, min(1.0, float(c)))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def sample_head_fur_srgb(cat_side: str) -> tuple[float, float, float]:
    """Sample median sRGB head-fur color on SM_Kepala directly around SM_Mata.{L|R}."""
    kep = bpy.data.objects.get("SM_Kepala")
    mobj = bpy.data.objects.get(f"SM_Mata.{cat_side}")
    if kep is None or mobj is None or not kep.data.materials:
        return (0.996, 0.953, 0.894)

    mat = kep.data.materials[0]
    img = (
        next((n.image for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
        if mat and mat.use_nodes and mat.node_tree
        else None
    )
    if img is None or img.size[0] == 0 or img.size[1] == 0:
        return (0.996, 0.953, 0.894)

    w, h = img.size[0], img.size[1]
    pixels = list(img.pixels)
    uv = kep.data.uv_layers.active
    if uv is None:
        return (0.996, 0.953, 0.894)

    v_uv = {}
    for poly in kep.data.polygons:
        for li in poly.loop_indices:
            vi = kep.data.loops[li].vertex_index
            if vi not in v_uv:
                v_uv[vi] = uv.data[li].uv.copy()

    pts = [mobj.matrix_world @ v.co for v in mobj.data.vertices]
    if not pts:
        return (0.996, 0.953, 0.894)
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
        return (0.996, 0.953, 0.894)
    return (
        round(float(statistics.median(rs)), 4),
        round(float(statistics.median(gs)), 4),
        round(float(statistics.median(bs)), 4),
    )


def ensure_head_prop(head_pb: bpy.types.PoseBone, name: str, default: float = 0.0, desc: str = ""):
    if name not in head_pb:
        head_pb[name] = float(default)
    ui = head_pb.id_properties_ui(name)
    ui.update(min=0.0, max=1.0, soft_min=0.0, soft_max=1.0, default=float(default), description=desc)


def add_eye_coord_attributes(mata_obj: bpy.types.Object):
    """Store normalized eye height (-1..+1), width (-1..+1), and happy smile arch as POINT FLOAT attributes."""
    me = mata_obj.data
    verts_m0 = {vi for p in me.polygons if p.material_index == 0 for vi in p.vertices}
    if not verts_m0:
        verts_m0 = set(range(len(me.vertices)))

    zs = [me.vertices[i].co.z for i in verts_m0]
    xs = [me.vertices[i].co.x for i in verts_m0]
    z_min, z_max = min(zs), max(zs)
    x_min, x_max = min(xs), max(xs)
    z_mid = 0.5 * (z_min + z_max)
    z_half = max(1e-4, 0.5 * (z_max - z_min))
    x_mid = 0.5 * (x_min + x_max)
    x_half = max(1e-4, 0.5 * (x_max - x_min))

    for attr_name in ("Mata_Z_Norm", "Mata_X_Norm", "Lengkung senyum"):
        if attr_name in me.attributes:
            me.attributes.remove(me.attributes[attr_name])

    att_z = me.attributes.new(name="Mata_Z_Norm", type="FLOAT", domain="POINT")
    att_x = me.attributes.new(name="Mata_X_Norm", type="FLOAT", domain="POINT")
    att_s = me.attributes.new(name="Lengkung senyum", type="FLOAT", domain="POINT")
    for i, v in enumerate(me.vertices):
        zn = (v.co.z - z_mid) / z_half
        xn = (v.co.x - x_mid) / x_half
        att_z.data[i].value = zn
        att_x.data[i].value = xn
        # Happy arched closed-eye curve (centered slightly above eye midline, arching down at sides)
        att_s.data[i].value = 0.35 * (zn - (0.14 - 0.32 * (xn * xn)))


def add_prop_driver(node_input, arm: bpy.types.Object, prop_name: str, expr: str = "v"):
    fc = node_input.driver_add("default_value")
    drv = fc.driver
    drv.type = "SCRIPTED"
    drv.expression = expr
    var = drv.variables.new()
    var.name = "v"
    var.type = "SINGLE_PROP"
    tgt = var.targets[0]
    tgt.id_type = "OBJECT"
    tgt.id = arm
    tgt.data_path = f'pose.bones["Head"]["{prop_name}"]'


def add_two_prop_driver(node_input, arm: bpy.types.Object, prop_a: str, prop_b: str, expr: str):
    fc = node_input.driver_add("default_value")
    drv = fc.driver
    drv.type = "SCRIPTED"
    drv.expression = expr
    for vname, pname in (("a", prop_a), ("b", prop_b)):
        var = drv.variables.new()
        var.name = vname
        var.type = "SINGLE_PROP"
        tgt = var.targets[0]
        tgt.id_type = "OBJECT"
        tgt.id = arm
        tgt.data_path = f'pose.bones["Head"]["{pname}"]'


def clear_bingo_lid_nodes(nt: bpy.types.NodeTree):
    if nt.animation_data and nt.animation_data.drivers:
        for drv in list(nt.animation_data.drivers):
            if "BingoLid_" in drv.data_path:
                nt.animation_data.drivers.remove(drv)
    for n in list(nt.nodes):
        if n.name.startswith("BingoLid_"):
            nt.nodes.remove(n)


def find_color_output_node(nt: bpy.types.NodeTree):
    """Find Emission or Principled BSDF node feeding the Material Output."""
    for n in nt.nodes:
        if n.type == "EMISSION":
            return n, n.inputs["Color"]
    for n in nt.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return n, n.inputs["Base Color"]
    return None, None


def inject_eyelid_nodes(
    mat: bpy.types.Material,
    arm: bpy.types.Object,
    side: str,
    is_rim: bool,
    fur_srgb: tuple[float, float, float],
):
    nt = mat.node_tree
    if nt is None:
        return
    clear_bingo_lid_nodes(nt)

    _, color_in = find_color_output_node(nt)
    if color_in is None:
        return

    fur_lin = (
        srgb_to_linear(fur_srgb[0]),
        srgb_to_linear(fur_srgb[1]),
        srgb_to_linear(fur_srgb[2]),
        1.0,
    )
    luma = 0.2126 * fur_srgb[0] + 0.7152 * fur_srgb[1] + 0.0722 * fur_srgb[2]
    ink_lin = (0.004, 0.003, 0.003, 1.0) if luma < 0.30 else (0.010, 0.005, 0.003, 1.0)

    orig_from_socket = color_in.links[0].from_socket if color_in.links else None
    orig_default_color = tuple(color_in.default_value)
    for lnk in list(color_in.links):
        nt.links.remove(lnk)

    n_att_z = nt.nodes.new("ShaderNodeAttribute")
    n_att_z.name = "BingoLid_AttrZ"
    n_att_z.attribute_name = "Mata_Z_Norm"

    n_att_x = nt.nodes.new("ShaderNodeAttribute")
    n_att_x.name = "BingoLid_AttrX"
    n_att_x.attribute_name = "Mata_X_Norm"

    n_x2 = nt.nodes.new("ShaderNodeMath")
    n_x2.name = "BingoLid_X2"
    n_x2.operation = "MULTIPLY"
    nt.links.new(n_att_x.outputs["Fac"], n_x2.inputs[0])
    nt.links.new(n_att_x.outputs["Fac"], n_x2.inputs[1])

    n_arch = nt.nodes.new("ShaderNodeMath")
    n_arch.name = "BingoLid_Arch"
    n_arch.operation = "SUBTRACT"
    n_arch.use_clamp = True
    n_arch.inputs[0].default_value = 1.0
    nt.links.new(n_x2.outputs["Value"], n_arch.inputs[1])

    n_squint_val = nt.nodes.new("ShaderNodeValue")
    n_squint_val.name = "BingoLid_SquintVal"
    add_prop_driver(n_squint_val.outputs[0], arm, f"Squint Bawah.{side}", "v * 0.24")

    n_arch_shift = nt.nodes.new("ShaderNodeMath")
    n_arch_shift.name = "BingoLid_ArchShift"
    n_arch_shift.operation = "MULTIPLY"
    nt.links.new(n_arch.outputs["Value"], n_arch_shift.inputs[0])
    nt.links.new(n_squint_val.outputs["Value"], n_arch_shift.inputs[1])

    n_zbot_base = nt.nodes.new("ShaderNodeValue")
    n_zbot_base.name = "BingoLid_ZBotBase"
    bot_expr = "-1.08 + v * 1.12" if is_rim else "-1.05 + v * 1.10"
    add_prop_driver(n_zbot_base.outputs[0], arm, f"Kelopak Bawah.{side}", bot_expr)

    n_zbot = nt.nodes.new("ShaderNodeMath")
    n_zbot.name = "BingoLid_ZBot"
    n_zbot.operation = "ADD"
    nt.links.new(n_zbot_base.outputs["Value"], n_zbot.inputs[0])
    nt.links.new(n_arch_shift.outputs["Value"], n_zbot.inputs[1])

    n_ztop = nt.nodes.new("ShaderNodeValue")
    n_ztop.name = "BingoLid_ZTop"
    top_expr = "1.08 - v * 1.12" if is_rim else "1.05 - v * 1.10"
    add_prop_driver(n_ztop.outputs[0], arm, f"Kelopak Atas.{side}", top_expr)

    n_dtop = nt.nodes.new("ShaderNodeMath")
    n_dtop.name = "BingoLid_DTop"
    n_dtop.operation = "SUBTRACT"
    nt.links.new(n_att_z.outputs["Fac"], n_dtop.inputs[0])
    nt.links.new(n_ztop.outputs["Value"], n_dtop.inputs[1])

    n_dbot = nt.nodes.new("ShaderNodeMath")
    n_dbot.name = "BingoLid_DBot"
    n_dbot.operation = "SUBTRACT"
    nt.links.new(n_zbot.outputs["Value"], n_dbot.inputs[0])
    nt.links.new(n_att_z.outputs["Fac"], n_dbot.inputs[1])

    n_top_on = nt.nodes.new("ShaderNodeValue")
    n_top_on.name = "BingoLid_TopOn"
    add_prop_driver(n_top_on.outputs[0], arm, f"Kelopak Atas.{side}", "1.0 if v > 0.005 else 0.0")

    n_bot_on = nt.nodes.new("ShaderNodeValue")
    n_bot_on.name = "BingoLid_BotOn"
    add_two_prop_driver(
        n_bot_on.outputs[0],
        arm,
        f"Kelopak Bawah.{side}",
        f"Squint Bawah.{side}",
        "1.0 if (a > 0.005 or b > 0.005) else 0.0",
    )

    def make_sharp_step(prefix: str, dist_socket, offset: float, gate_socket):
        m = nt.nodes.new("ShaderNodeMath")
        m.name = f"BingoLid_{prefix}_Step"
        m.operation = "MULTIPLY_ADD"
        m.use_clamp = True
        m.inputs[1].default_value = 90.0
        m.inputs[2].default_value = offset * 90.0
        nt.links.new(dist_socket, m.inputs[0])

        g = nt.nodes.new("ShaderNodeMath")
        g.name = f"BingoLid_{prefix}_Gated"
        g.operation = "MULTIPLY"
        g.use_clamp = True
        nt.links.new(m.outputs["Value"], g.inputs[0])
        nt.links.new(gate_socket, g.inputs[1])
        return g.outputs["Value"]

    top_fur = make_sharp_step("TopFur", n_dtop.outputs["Value"], 0.0, n_top_on.outputs["Value"])
    bot_fur = make_sharp_step("BotFur", n_dbot.outputs["Value"], 0.0, n_bot_on.outputs["Value"])

    n_fur_mask = nt.nodes.new("ShaderNodeMath")
    n_fur_mask.name = "BingoLid_FurMask"
    n_fur_mask.operation = "MAXIMUM"
    n_fur_mask.use_clamp = True
    nt.links.new(top_fur, n_fur_mask.inputs[0])
    nt.links.new(bot_fur, n_fur_mask.inputs[1])

    n_not_smile = nt.nodes.new("ShaderNodeValue")
    n_not_smile.name = "BingoLid_NotSmile"
    add_prop_driver(n_not_smile.outputs[0], arm, "Kelopak Senyum", "max(0.0, 1.0 - v * 2.0)")

    n_fur_final = nt.nodes.new("ShaderNodeMath")
    n_fur_final.name = "BingoLid_FurFinal"
    n_fur_final.operation = "MULTIPLY"
    n_fur_final.use_clamp = True
    nt.links.new(n_fur_mask.outputs["Value"], n_fur_final.inputs[0])
    nt.links.new(n_not_smile.outputs["Value"], n_fur_final.inputs[1])

    if is_rim:
        n_mix_rim = nt.nodes.new("ShaderNodeMix")
        n_mix_rim.name = "BingoLid_MixRim"
        n_mix_rim.data_type = "RGBA"
        n_mix_rim.inputs["A"].default_value = orig_default_color
        n_mix_rim.inputs["B"].default_value = fur_lin
        if orig_from_socket is not None:
            nt.links.new(orig_from_socket, n_mix_rim.inputs["A"])
        nt.links.new(n_fur_final.outputs["Value"], n_mix_rim.inputs["Factor"])
        nt.links.new(n_mix_rim.outputs["Result"], color_in)
        return

    top_border_outer = make_sharp_step("TopLine", n_dtop.outputs["Value"], 0.060, n_top_on.outputs["Value"])
    bot_border_outer = make_sharp_step("BotLine", n_dbot.outputs["Value"], 0.060, n_bot_on.outputs["Value"])

    n_line_outer = nt.nodes.new("ShaderNodeMath")
    n_line_outer.name = "BingoLid_LineOuter"
    n_line_outer.operation = "MAXIMUM"
    n_line_outer.use_clamp = True
    nt.links.new(top_border_outer, n_line_outer.inputs[0])
    nt.links.new(bot_border_outer, n_line_outer.inputs[1])

    n_line_final = nt.nodes.new("ShaderNodeMath")
    n_line_final.name = "BingoLid_LineFinal"
    n_line_final.operation = "MULTIPLY"
    n_line_final.use_clamp = True
    nt.links.new(n_line_outer.outputs["Value"], n_line_final.inputs[0])
    nt.links.new(n_not_smile.outputs["Value"], n_line_final.inputs[1])

    n_mix_line = nt.nodes.new("ShaderNodeMix")
    n_mix_line.name = "BingoLid_MixLine"
    n_mix_line.data_type = "RGBA"
    n_mix_line.inputs["A"].default_value = orig_default_color
    n_mix_line.inputs["B"].default_value = ink_lin
    if orig_from_socket is not None:
        nt.links.new(orig_from_socket, n_mix_line.inputs["A"])
    nt.links.new(n_line_final.outputs["Value"], n_mix_line.inputs["Factor"])

    n_mix_fur = nt.nodes.new("ShaderNodeMix")
    n_mix_fur.name = "BingoLid_MixFur"
    n_mix_fur.data_type = "RGBA"
    n_mix_fur.inputs["B"].default_value = fur_lin
    nt.links.new(n_fur_final.outputs["Value"], n_mix_fur.inputs["Factor"])
    nt.links.new(n_mix_line.outputs["Result"], n_mix_fur.inputs["A"])
    nt.links.new(n_mix_fur.outputs["Result"], color_in)


def bind_lash_follow_top_lid(arm: bpy.types.Object):
    for side in ("L", "R"):
        for idx in (1, 2):
            obj = bpy.data.objects.get(f"Lash {idx}.{side}")
            if obj is None:
                continue
            if obj.animation_data and obj.animation_data.drivers:
                for drv in list(obj.animation_data.drivers):
                    if drv.data_path == "location" and drv.array_index == 2:
                        obj.animation_data.drivers.remove(drv)
            base_z = obj.get("BingoLid_BaseZ")
            if base_z is None:
                base_z = float(obj.location.z)
                obj["BingoLid_BaseZ"] = base_z
            fc = obj.driver_add("location", 2)
            drv = fc.driver
            drv.type = "SCRIPTED"
            drv.expression = f"{base_z:.5f} - v * 0.17"
            var = drv.variables.new()
            var.name = "v"
            var.type = "SINGLE_PROP"
            tgt = var.targets[0]
            tgt.id_type = "OBJECT"
            tgt.id = arm
            tgt.data_path = f'pose.bones["Head"]["Kelopak Atas.{side}"]'


def upgrade_cat_blend(cat_id: str):
    cat_title = cat_id.capitalize()
    blend_path = ROOT / "characters" / cat_id / "halo" / f"{cat_title}_Halo.blend"
    if not blend_path.exists():
        print(f"[{cat_id}] SKIP: missing {blend_path}")
        return

    backup_path = blend_path.with_name(f"{cat_title}_Halo_backup.blend")
    if not backup_path.exists():
        shutil.copy2(blend_path, backup_path)
        print(f"[{cat_id}] Backed up -> {backup_path.name}")

    bpy.ops.wm.open_mainfile(filepath=str(blend_path))
    arm = bpy.data.objects.get(f"ARM_{cat_title}") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
    head_pb = arm.pose.bones["Head"]

    ensure_head_prop(head_pb, "Kelopak Senyum", 0.0, "Tutup mata senyum 2D (0=buka, 1=tutup)")
    for side in ("L", "R"):
        ensure_head_prop(head_pb, f"Kelopak Atas.{side}", 0.0, "Turunkan kelopak mata atas ala Bingo/Bluey")
        ensure_head_prop(head_pb, f"Kelopak Bawah.{side}", 0.0, "Naikkan kelopak mata bawah ala Bingo/Bluey")
        ensure_head_prop(head_pb, f"Squint Bawah.{side}", 0.0, "Lengkungkan kelopak bawah (senyum/curiga)")

    sampled = {}
    for side in ("L", "R"):
        mata = bpy.data.objects.get(f"SM_Mata.{side}")
        if mata is None:
            continue
        fur_srgb = sample_head_fur_srgb(side)
        sampled[side] = fur_srgb
        add_eye_coord_attributes(mata)

        # Ensure slot 0 (eye sclera/iris) and slot 1 (14 • Tepi mata) are unique per side (.L / .R)
        for slot_idx in range(min(2, len(mata.data.materials))):
            mat = mata.data.materials[slot_idx]
            if mat is None:
                continue
            is_rim = (slot_idx == 1) or ("Tepi mata" in mat.name)
            suffix = f".{side}"
            if not mat.name.endswith(suffix):
                target_name = f"{mat.name}{suffix}"
                side_mat = bpy.data.materials.get(target_name)
                if side_mat is None:
                    side_mat = mat.copy()
                    side_mat.name = target_name
                mata.data.materials[slot_idx] = side_mat
                mat = side_mat
            inject_eyelid_nodes(mat, arm, side, is_rim=is_rim, fur_srgb=fur_srgb)

    bind_lash_follow_top_lid(arm)

    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    print(f"[{cat_id}] Upgraded {blend_path.name} | fur L={sampled.get('L')} R={sampled.get('R')}")


def main():
    raw_args = [a for a in sys.argv[sys.argv.index("--") + 1 :]] if "--" in sys.argv else []
    args = [a.lower() for a in raw_args if not a.startswith("--")]
    targets = args if args else CAT_IDS
    for cat_id in targets:
        upgrade_cat_blend(cat_id)


if __name__ == "__main__":
    main()
