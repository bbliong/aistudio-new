"""Painted expressions projected onto the smoothed head."""

import bpy
import model as m
from features import morph
from mathutils.bvhtree import BVHTree
from math import cos, sin
from fabric import paint


CONTROL = "Tatapan tajam"
channels = []


def target(obj, points, fade=None):
    if not obj.data.shape_keys:
        obj.shape_key_add(name="Basis")
    block = obj.shape_key_add(name=CONTROL, from_mix=False)
    for v, co in zip(block.data, points, strict=True):
        v.co = m.point(co)
    channels.append((block, "value", fade))


def connect(r):
    head = r.pb["Head"]
    r.prop(
        head,
        CONTROL,
        1.0,
        0.0,
        1.0,
        "0 untuk mata bulat, 1 untuk mata menyipit dan alis miring",
    )
    for obj, field, fade in channels:
        controls = [("sharp", head.path_from_id('["' + CONTROL + '"]'))]
        if fade:
            controls.append(("fade", head.path_from_id('["' + fade + '"]')))
        r.driven(obj.driver_add(field), controls, "sharp*(1-fade)" if fade else "sharp")
    r.rig.update_tag()
    r.update()


def attach(head):
    bvh = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())

    def surface(x, z):
        hit = bvh.ray_cast(m.point((x, -390, z)), (0, 1, 0))[0]
        assert hit is not None, (x, z)
        return hit.y / m.S

    m.surface = surface
    m.pupil = m.material("Bulu mata", "2D1A22", shade=False)
    m.lips = m.material("Senyum", "6A2426", shade=False)
    m.tongue = m.material("Lidah", "FF857C", shade=False)
    brow = paint("Alis", "482E2F")
    nose = paint("Hidung", "FFAC7C")
    m.oval("Hidung", (0, surface(0, 499), 499), (10, 7, 6), m.face, nose, "Head")
    for s, sf in m.SIDES:
        curve = []
        for i in range(17):
            t = i / 8 - 1
            x = s * (77 + 28 * t)
            z = 626 - 10 * t * t - 3 * t
            curve.append((x, surface(x, z) - 6, z, 1 + 5 * (1 - t * t) ** 0.6, 4))
        ob = m.sweep("Alis" + sf, curve, m.face, brow, "Brow" + sf)
        angled = []
        for vert in ob.data.vertices:
            step, k = divmod(vert.index, 16)
            t = step / 8 - 1
            a = m.TAU * k / 16
            x = s * (75 + 46 * t)
            z = 606 + 20 * t + 3 * (1 - t * t)
            radius = (13 - 3 * t) * (0.55 if step in (0, 16) else 1)
            angled.append((x, surface(x, z) - 9 + 5 * sin(a), z + s * radius * cos(a)))
        target(ob, angled)
    eye = m.material("Mata • arah pandang", "FFFFFF", shade=False)
    tree = eye.node_tree
    link = tree.links.new
    tex = tree.nodes.new("ShaderNodeTexCoord")
    tex.location = (-1240, 0)
    shift = tree.nodes.new("ShaderNodeVectorMath")
    shift.operation = "SUBTRACT"
    shift.location = (-1000, 0)
    # Blend two pupil projections independently of the blinking lid.
    narrow = tree.nodes.new("ShaderNodeUVMap")
    narrow.uv_map = "Tatapan"
    narrow.location = (-1490, 320)
    proj = tree.nodes.new("ShaderNodeMixRGB")
    proj.location = (-1230, 350)
    link(tex.outputs["UV"], proj.inputs[1])
    link(narrow.outputs[0], proj.inputs[2])
    channels.append((proj.inputs[0], "default_value", None))
    link(proj.outputs[0], shift.inputs[0])
    shift.inputs[1].default_value = (0.5, 0.5, 0)
    for i in range(2):
        m.DRIVERS.append((shift.inputs[1], "default_value", i))
    mul = tree.nodes.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = (3.45, 3.13, 0)
    mul.location = (-800, 0)
    link(shift.outputs[0], mul.inputs[0])
    dist = tree.nodes.new("ShaderNodeVectorMath")
    dist.operation = "LENGTH"
    dist.location = (-585, 0)
    link(mul.outputs[0], dist.inputs[0])
    ramp = tree.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-370, 0)
    ramp.color_ramp.elements[0].position = 0.958
    ramp.color_ramp.elements[0].color = m.rgb("161417")
    ramp.color_ramp.elements[1].color = m.rgb("FFFEFC")
    link(dist.outputs[1], ramp.inputs[0])
    ramp.color_ramp.elements[0].color = m.rgb("271928")
    ramp.color_ramp.elements.new(0.78).color = m.rgb("794330")
    ramp.color_ramp.elements.new(0.54).color = m.rgb("211725")
    last = ramp.outputs[0]
    for j, (cx, cy, size) in enumerate([(-0.1, 0.147, 0.068), (0.114, -0.11, 0.027)]):
        delta = tree.nodes.new("ShaderNodeVectorMath")
        delta.operation = "DISTANCE"
        delta.location = (-750, 330 + j * 340)
        delta.inputs[1].default_value = (cx, cy, 0)
        link(shift.outputs[0], delta.inputs[0])
        mask = tree.nodes.new("ShaderNodeMath")
        mask.operation = "LESS_THAN"
        mask.location = (-520, 330 + j * 340)
        mask.inputs[1].default_value = size
        link(delta.outputs[1], mask.inputs[0])
        blend = tree.nodes.new("ShaderNodeMixRGB")
        blend.location = (-220, 330 + j * 340)
        blend.inputs[2].default_value = (1.5, 1.5, 1.5, 1)
        link(mask.outputs[0], blend.inputs[0])
        link(last, blend.inputs[1])
        last = blend.outputs[0]
    link(last, next(n for n in tree.nodes if n.type == "EMISSION").inputs[0])
    for sign, sf in m.SIDES:
        vs = []
        closed = []
        uv = []
        sharp = []
        coords = []
        n = 96
        rings = (0.0001, 0.15, 0.35, 0.55, 0.73, 0.87, 0.91, 0.92, 0.95, 1)
        for r in rings:
            for i in range(n):
                u, v = r * cos(m.TAU * i / n), r * sin(m.TAU * i / n)
                x = 77 * sign + 43 * u
                z = 551 + 48 * v - 3 * u * u
                vs.append((x, m.surface(x, z) - 5 - 7 * (1 - r * r), z))
                zz = 551 - 13 * u * u + 1.5 * v
                closed.append((x, m.surface(x, zz) + 1.1, zz))
                # A rounded trapezoid with a nearly straight descending upper lid.
                scale = (abs(u) ** 6 + abs(v) ** 6) ** (1 / 6)
                p, q = r * u / scale, r * v / scale
                if q < 0:
                    p *= 1 - 0.10 * q * q
                    q *= 1 - 0.16 * p * p
                sx = 77 * sign + 49 * p
                sz = 542 + 6 * sign * p + 27 * q + 3 * p * p
                if q > 0:
                    sz -= q * (6 + 3 * p * p)
                    if r < 0.92:
                        sz -= q * 5
                if r >= 0.92 and q < 0:
                    sz += (-q) * min(1, (r - 0.92) / 0.08) * 1.1
                sharp.append((sx, surface(sx, sz) - 5 - 4 * (1 - r * r), sz))
                coords.append((0.5 + (sx - 58 * sign) / 36, 0.5 + (sz - 553) / 36))
                uv.append(((0.5 + u * 0.5 + sign * 0.072) * 532, (0.5 - v * 0.5) * 518))
        ob = m.mesh(
            "Mata" + sf,
            vs,
            m.sides(len(rings), n, False),
            m.face,
            eye,
            "Head",
            sub=1,
            uv=uv,
            closed=False,
        )
        layer = ob.data.uv_layers.new(name="Tatapan")
        for loop in ob.data.loops:
            layer.data[loop.index].uv = coords[loop.vertex_index]
        ob.data.uv_layers[0].active_render = True
        ob.data.materials.append(m.pupil)
        for poly in ob.data.polygons:
            if poly.index >= n * 6:
                poly.material_index = 1
        morph(ob, closed, "Kedip" + sf, "Blink" + sf)
        target(ob, sharp, "Blink" + sf)
        arc = []
        for step in range(21):
            t = step / 10 - 1
            x = 77 * sign + 42 * t
            z = 551 - 13 * t * t
            r = 0.35 + 3.4 * (1 - t * t) ** 0.55
            arc.append((x, m.surface(x, z) + 16, z, r, 2))
        lid = m.sweep("Kelopak" + sf, arc, m.face, m.pupil, "Head")
        morph(
            lid,
            [
                (v.co.x / m.S, v.co.y / m.S - 22, v.co.z / m.S)
                for v in lid.data.vertices
            ],
            "Pejam" + sf,
            "Blink" + sf,
        )

    def mouth(t):
        coords = []
        for v in [0, 0.08, 0.16, 0.31, 0.48, 0.61, 0.72, 0.86, 0.92, 1]:
            for i in range(65):
                u = i / 32 - 1
                x = (34 + t * 6) * u
                base = 1 - u * u
                z = 479 - (13 - 16 * t) * base - (5 + 34 * t * base**0.68) * v + 2
                if v == 0.61:
                    z += t * (5 - 12 * u * u)
                coords.append((x, m.surface(x, z) - 3.7, z))
        return coords

    faces = []
    for j in range(9):
        for i in range(j * 65, j * 65 + 64):
            faces.append((i, i + 65, i + 66, i + 1))
    ob = m.mesh(
        "Mulut • senyum dan tawa",
        mouth(0),
        faces,
        m.face,
        m.lips,
        "Head",
        sub=1,
        closed=False,
    )
    ob.data.materials.append(m.tongue)
    ob.data.materials.append(m.material("Bibir", "602A21", shade=False))
    for poly in ob.data.polygons:
        j, k = divmod(poly.index, 64)
        poly.material_index = 2 if j in (0, 8) or k < 2 or k >= 62 else int(j >= 5)
    morph(ob, mouth(1), "Tertawa", "Jaw Open")
    smirk = []
    for i, (x, y, z) in enumerate(mouth(0)):
        u = x / 34
        x = u * 32
        z = 473 + 5 * u + 3 * u * u - (i // 65) * 0.52
        smirk.append((x, surface(x, z) - 4, z))
    target(ob, smirk, "Jaw Open")
