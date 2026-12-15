"""Materials in rest space so markings follow skin deformation."""

import bpy
import model as m


def paint(title, color, spots=(), atlas=None):
    mat = bpy.data.materials.new(title)
    mat.diffuse_color = m.rgb(color)
    tree = mat.node_tree
    bs = tree.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value = 0.65
    bs.inputs["Specular IOR Level"].default_value = 0.22
    wire = tree.links.new

    def node(kind, x, y=0):
        n = tree.nodes.new("ShaderNode" + kind)
        n.location = (x, y)
        return n

    base = bs.inputs["Base Color"]
    base.default_value = m.rgb(color)
    if not spots and not atlas:
        return mat
    coord = node("Attribute", -1700)
    coord.attribute_name = "Rest"
    last = None
    for i, (center, scale, tint, soft) in enumerate(spots):
        y = -400 * i
        delta = node("VectorMath", -1450, y)
        delta.operation = "SUBTRACT"
        delta.inputs[1].default_value = center
        wire(coord.outputs["Vector"], delta.inputs[0])
        size = node("VectorMath", -1230, y)
        size.operation = "DIVIDE"
        size.inputs[1].default_value = scale
        wire(delta.outputs[0], size.inputs[0])
        length = node("VectorMath", -1010, y)
        length.operation = "LENGTH"
        wire(size.outputs[0], length.inputs[0])
        ramp = node("MapRange", -790, y)
        wire(length.outputs[1], ramp.inputs[0])
        ramp.inputs[1].default_value = 1 - soft
        ramp.inputs[2].default_value = 1
        mix = node("MixRGB", -510 + i * 75, y)
        wire(ramp.outputs[0], mix.inputs[0])
        mix.inputs[1].default_value = m.rgb(tint)
        mix.inputs[2].default_value = m.rgb(color)
        if last:
            wire(last, mix.inputs[2])
        last = mix.outputs[0]
    if atlas:
        tex = node("TexImage", -820, 440)
        tex.image = atlas
        if spots:
            # Use the original turquoise stripe as the mask for the zip.
            split = node("SeparateColor", -600, 440)
            wire(tex.outputs[0], split.inputs[0])
            remap = node("MapRange", -390, 440)
            wire(split.outputs[0], remap.inputs[0])
            remap.inputs[1].default_value = 0.06
            remap.inputs[2].default_value = 0.60
            stripe = node("MixRGB", -160, 440)
            stripe.inputs[1].default_value = m.rgb("28629A")
            wire(remap.outputs[0], stripe.inputs[0])
            wire(last, stripe.inputs[2])
            wire(stripe.outputs[0], base)
            return mat
        tint = node("MixRGB", -400, 440)
        tint.inputs[0].default_value = 0.28
        tint.inputs[1].default_value = m.rgb(color)
        wire(tex.outputs[0], tint.inputs[2])
        last = tint.outputs[0]
    wire(last, base)
    return mat


def palette(atlas):
    skin = paint(
        "Aprikot",
        "FFAE77",
        [((s * 100, -105, 491), (55, 80, 39), "F68D68", 1) for s, _ in m.SIDES],
    )
    hair = paint("Rambut • arang", "302B35")
    ear = paint("Telinga", "E77855", atlas=atlas)
    jacket = paint(
        "Jaket • langit",
        "73B8F0",
        [
            ((0, -119, 189), (108, 108, 138), "D6F1FF", 0.015),
            ((-115, -110, 236), (15, 95, 21), "FF9F30", 0.09),
            ((-94, -110, 216), (8, 60, 11), "FFAC2D", 0.09),
            ((-123, -104, 196), (16, 160, 26), "344780", 0.07),
        ],
        atlas,
    )
    orange = paint("Kerah • jeruk", "FFA342")
    sleeves = paint(
        "Lengan • bis jeruk",
        "73B8F0",
        [((0, 0, 180), (2400, 2400, 92), "FFA443", 0.018)],
    )
    return {
        8: jacket,
        14: orange,
        16: sleeves,
        17: sleeves,
        20: orange,
        0: skin,
        2: hair,
        4: hair,
        6: skin,
        7: skin,
        22: skin,
        23: skin,
        88: ear,
        90: ear,
    }
