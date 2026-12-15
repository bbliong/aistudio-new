"""Add Bingo/Bluey-style sliding Upper & Lower Eyelids to Popo_Bluey_Expressive.blend.

Instead of only squishing the eyeball, this adds shader-driven upper & lower fur-colored
eyelids with crisp dark eyelid crease lines (covering both the white sclera AND the outer
black rim so no dangling dark arc appears underneath), controlled via Pose Bone Custom
Properties on ARM_Popo -> Head:
  - Kelopak Atas.L / Kelopak Atas.R      (0 = open, 1 = fully lowered)
  - Kelopak Bawah.L / Kelopak Bawah.R    (0 = open, 1 = fully raised)
  - Squint Bawah.L / Squint Bawah.R      (0 = flat cut, 1 = curved cheek arch)

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/add_bingo_eyelids_popo.py
"""

from __future__ import annotations

from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[2]
TARGET_BLEND = ROOT / "characters" / "popo" / "bluey-motion" / "Popo_Bluey_Expressive.blend"

# Exact linear RGB matching Popo's Body.png head fur sRGB (0.996, 0.953, 0.894)
POPO_HEAD_FUR_LINEAR = (0.991, 0.896, 0.776, 1.0)
EYELID_INK_LINEAR = (0.010, 0.005, 0.003, 1.0)


def ensure_head_prop(head_pb: bpy.types.PoseBone, name: str, default: float = 0.0, desc: str = ""):
    if name not in head_pb:
        head_pb[name] = float(default)
    ui = head_pb.id_properties_ui(name)
    ui.update(min=0.0, max=1.0, soft_min=0.0, soft_max=1.0, default=float(default), description=desc)


def add_eye_coord_attributes(mata_obj: bpy.types.Object):
    """Store normalized eye height (-1..+1) and width (-1..+1) as POINT FLOAT attributes."""
    me = mata_obj.data
    # Measure inner sclera (mat 0) Z/X bounds so 0..1 matches visible white eye cleanly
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

    for attr_name in ("Mata_Z_Norm", "Mata_X_Norm"):
        if attr_name in me.attributes:
            me.attributes.remove(me.attributes[attr_name])

    att_z = me.attributes.new(name="Mata_Z_Norm", type="FLOAT", domain="POINT")
    att_x = me.attributes.new(name="Mata_X_Norm", type="FLOAT", domain="POINT")
    for i, v in enumerate(me.vertices):
        att_z.data[i].value = (v.co.z - z_mid) / z_half
        att_x.data[i].value = (v.co.x - x_mid) / x_half


def add_prop_driver(node_input, arm: bpy.types.Object, prop_name: str, expr: str = "v"):
    """Bind a node input default_value to Head custom property via a Blender driver."""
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
    """Remove previously injected BingoLid_* nodes so the script is idempotent."""
    if nt.animation_data and nt.animation_data.drivers:
        for drv in list(nt.animation_data.drivers):
            if "BingoLid_" in drv.data_path:
                nt.animation_data.drivers.remove(drv)
    for n in list(nt.nodes):
        if n.name.startswith("BingoLid_"):
            nt.nodes.remove(n)


def inject_eyelid_nodes(mat: bpy.types.Material, arm: bpy.types.Object, side: str, is_rim: bool):
    """Inject Bingo-style upper & lower eyelid masking right before the Emission node."""
    nt = mat.node_tree
    clear_bingo_lid_nodes(nt)

    emis = next(n for n in nt.nodes if n.type == "EMISSION")
    color_in = emis.inputs["Color"]
    orig_from_socket = color_in.links[0].from_socket if color_in.links else None
    orig_default_color = tuple(color_in.default_value)
    for lnk in list(color_in.links):
        nt.links.remove(lnk)

    # Read eye normalized coordinates
    n_att_z = nt.nodes.new("ShaderNodeAttribute")
    n_att_z.name = "BingoLid_AttrZ"
    n_att_z.attribute_name = "Mata_Z_Norm"

    n_att_x = nt.nodes.new("ShaderNodeAttribute")
    n_att_x.name = "BingoLid_AttrX"
    n_att_x.attribute_name = "Mata_X_Norm"

    # Arch term: 1 - x^2 (clamped 0..1) for curved Bluey/Bingo lower cheek squint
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

    # Effective z_bot = (-1.06 + bot * 1.12) + arch_shift
    # Rim hides slightly further out (-0.015) so border connects cleanly to the horizontal lid line
    n_zbot_base = nt.nodes.new("ShaderNodeValue")
    n_zbot_base.name = "BingoLid_ZBotBase"
    bot_expr = "-1.08 + v * 1.12" if is_rim else "-1.05 + v * 1.10"
    add_prop_driver(n_zbot_base.outputs[0], arm, f"Kelopak Bawah.{side}", bot_expr)

    n_zbot = nt.nodes.new("ShaderNodeMath")
    n_zbot.name = "BingoLid_ZBot"
    n_zbot.operation = "ADD"
    nt.links.new(n_zbot_base.outputs["Value"], n_zbot.inputs[0])
    nt.links.new(n_arch_shift.outputs["Value"], n_zbot.inputs[1])

    # Effective z_top = 1.06 - top * 1.10
    n_ztop = nt.nodes.new("ShaderNodeValue")
    n_ztop.name = "BingoLid_ZTop"
    top_expr = "1.08 - v * 1.12" if is_rim else "1.05 - v * 1.10"
    add_prop_driver(n_ztop.outputs[0], arm, f"Kelopak Atas.{side}", top_expr)

    # Distance into upper lid (positive above z_top) & lower lid (positive below z_bot)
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

    # Gate upper & lower lids so when value == 0 they never show any edge artifact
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

    # Sharp anti-aliased fur mask: cover where d > 0.0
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

    # Disable Bingo-lid masking when Kelopak Senyum is active (> 0.5) so smile-lids remain clean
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
        # On 14 • Tepi mata.L/R, covered rim turns into Popo's creamy-white head fur color
        n_mix_rim = nt.nodes.new("ShaderNodeMix")
        n_mix_rim.name = "BingoLid_MixRim"
        n_mix_rim.data_type = "RGBA"
        n_mix_rim.inputs["A"].default_value = orig_default_color
        n_mix_rim.inputs["B"].default_value = POPO_HEAD_FUR_LINEAR
        if orig_from_socket is not None:
            nt.links.new(orig_from_socket, n_mix_rim.inputs["A"])
        nt.links.new(n_fur_final.outputs["Value"], n_mix_rim.inputs["Factor"])
        nt.links.new(n_mix_rim.outputs["Result"], color_in)
        return

    # On Mata hitam putih.L/R, draw crisp dark eyelid crease band (thickness ~0.06 in norm height)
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

    # First mix eye -> dark eyelid line (for line_final), then -> head fur color (for fur_final)
    n_mix_line = nt.nodes.new("ShaderNodeMix")
    n_mix_line.name = "BingoLid_MixLine"
    n_mix_line.data_type = "RGBA"
    n_mix_line.inputs["A"].default_value = orig_default_color
    n_mix_line.inputs["B"].default_value = EYELID_INK_LINEAR
    if orig_from_socket is not None:
        nt.links.new(orig_from_socket, n_mix_line.inputs["A"])
    nt.links.new(n_line_final.outputs["Value"], n_mix_line.inputs["Factor"])

    n_mix_fur = nt.nodes.new("ShaderNodeMix")
    n_mix_fur.name = "BingoLid_MixFur"
    n_mix_fur.data_type = "RGBA"
    n_mix_fur.inputs["B"].default_value = POPO_HEAD_FUR_LINEAR
    nt.links.new(n_fur_final.outputs["Value"], n_mix_fur.inputs["Factor"])
    nt.links.new(n_mix_line.outputs["Result"], n_mix_fur.inputs["A"])
    nt.links.new(n_mix_fur.outputs["Result"], color_in)


def bind_lash_follow_top_lid(arm: bpy.types.Object):
    """Make eyelashes gently follow Kelopak Atas.L/R downward when upper lid closes."""
    for side in ("L", "R"):
        for idx in (1, 2):
            obj = bpy.data.objects.get(f"Lash {idx}.{side}")
            if obj is None:
                continue
            # Remove any old BingoLid driver on location Z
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
            drv.expression = f"{base_z:.6f} - top * (1.0 - smile) * 0.24"
            for vname, pname in (("top", f"Kelopak Atas.{side}"), ("smile", "Kelopak Senyum")):
                var = drv.variables.new()
                var.name = vname
                var.type = "SINGLE_PROP"
                tgt = var.targets[0]
                tgt.id_type = "OBJECT"
                tgt.id = arm
                tgt.data_path = f'pose.bones["Head"]["{pname}"]'


def main():
    bpy.ops.wm.open_mainfile(filepath=str(TARGET_BLEND))
    arm = bpy.data.objects["ARM_Popo"]
    head_pb = arm.pose.bones["Head"]

    ensure_head_prop(head_pb, "Kelopak Atas.L", 0.0, "Kelopak atas kiri gaya Bluey/Bingo (0=terbuka, 1=tertutup)")
    ensure_head_prop(head_pb, "Kelopak Atas.R", 0.0, "Kelopak atas kanan gaya Bluey/Bingo (0=terbuka, 1=tertutup)")
    ensure_head_prop(head_pb, "Kelopak Bawah.L", 0.0, "Kelopak bawah kiri gaya Bluey/Bingo (0=terbuka, 1=naik penuh)")
    ensure_head_prop(head_pb, "Kelopak Bawah.R", 0.0, "Kelopak bawah kanan gaya Bluey/Bingo (0=terbuka, 1=naik penuh)")
    ensure_head_prop(head_pb, "Squint Bawah.L", 0.0, "Lengkungan pipi kelopak bawah kiri")
    ensure_head_prop(head_pb, "Squint Bawah.R", 0.0, "Lengkungan pipi kelopak bawah kanan")

    base_rim_mat = bpy.data.materials.get("14 • Tepi mata")

    for side in ("L", "R"):
        mata_obj = bpy.data.objects[f"SM_Mata.{side}"]
        add_eye_coord_attributes(mata_obj)

        # Split outer eye rim material per side so L/R upper & lower lids work independently
        rim_name = f"14 • Tepi mata.{side}"
        rim_mat = bpy.data.materials.get(rim_name)
        if rim_mat is None:
            rim_mat = base_rim_mat.copy()
            rim_mat.name = rim_name
        mata_obj.material_slots[1].material = rim_mat

        eye_mat = mata_obj.material_slots[0].material
        inject_eyelid_nodes(eye_mat, arm, side, is_rim=False)
        inject_eyelid_nodes(rim_mat, arm, side, is_rim=True)

    bind_lash_follow_top_lid(arm)

    bpy.ops.wm.save_as_mainfile(filepath=str(TARGET_BLEND))
    print(f"Added Bingo-style upper & lower eyelids to {TARGET_BLEND}")


if __name__ == "__main__":
    main()
