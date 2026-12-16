"""Naoki's neck, waist, feet and fitted diaper."""

from math import sin, cos, pi
import bpy
import model as m
from fabric import paint


def fuse(items, name, skin, bind):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in items:
        ob.select_set(True)
        ob.modifiers.clear()
    ob = items[0]
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.join()
    ob.name = ob.data.name = name
    ob.data.remesh_voxel_size = m.S * 3.6
    bpy.ops.object.voxel_remesh()
    smooth = ob.modifiers.new("Permukaan kulit", "SMOOTH")
    smooth.factor = 0.95
    smooth.iterations = 6
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    ob.data.materials.clear()
    ob.data.materials.append(skin)
    for f in ob.data.polygons:
        f.material_index = 0
        f.use_smooth = True
    reduce = ob.modifiers.new("Retopologi", "DECIMATE")
    reduce.ratio = 0.22
    bpy.ops.object.modifier_apply(modifier=reduce.name)
    m.finish(ob, 1, None, 0)
    m.BIND.append((ob, bind))
    return ob


def lower(x, y, z):
    side = ".L" if x > 0 else ".R"
    if z < 58:
        return m.segment("Foot" + side, "Shin" + side, (z - 20) / 30)
    if z < 125:
        return m.segment("Shin" + side, "Thigh" + side, (z - 62) / 56)
    return m.segment("Thigh" + side, "Hips", (z - 125) / 58)


def build():
    skin = paint("Kulit • aprikot", "FFAE77")

    def loft(rows):
        return m.loft("Volume", rows, m.body, skin, None, sub=0)

    m.loft(
        "Naoki • leher",
        [(373, 0, 10, 64, 50), (401, 0, 10, 68, 61), (442, 0, 12, 65, 62)],
        m.body,
        skin,
        "Neck",
    )
    m.loft(
        "Naoki • pinggang",
        [(197, 0, 6, 99, 89), (227, 0, 6, 118, 100), (268, 0, 5, 109, 94)],
        m.body,
        skin,
        "Hips",
    )
    for sign, sf in m.SIDES:
        legs = [
            loft(
                [
                    (z, x * sign, y, w, h)
                    for z, x, y, w, h in [
                        (14, 83, 19, 27, 25),
                        (33, 84, 17, 32, 35),
                        (59, 85, 13, 35, 40),
                        (84, 84, 6, 39, 44),
                        (103, 82, 7, 41, 46),
                        (129, 78, 10, 48, 56),
                        (156, 73, 11, 54, 62),
                        (175, 68, 12, 52, 66),
                        (196, 63, 12, 36, 54),
                    ]
                ]
            )
        ]
        legs.append(
            loft(
                [
                    (z, x * sign, y, w, h)
                    for z, x, y, w, h in [
                        (0, 85, -3, 37, 52),
                        (3, 85, -4, 41, 56),
                        (11, 85, -5, 43, 58),
                        (18, 84, -4, 42, 57),
                        (27, 84, 4, 38, 48),
                        (38, 83, 13, 27, 31),
                    ]
                ]
            )
        )
        for j in range(5):
            legs.append(
                m.oval(
                    "Jari",
                    (sign * (56 + 15 * j), -59 + 1.1 * j * j, 11),
                    (10.8 - j * 0.75, 15 - j, 11 - j * 0.8),
                    m.body,
                    skin,
                    None,
                    n=14,
                )
            )
        foot = fuse(legs, "Naoki • kaki" + sf, skin, lower)
        floor = min(v.co.z for v in foot.data.vertices)
        for v in foot.data.vertices:
            v.co.z -= floor
    diaper()


def diaper():
    cotton = paint("Popok • katun", "FFFDF6")
    edge = paint("Popok • pinggang", "E4F6FF")
    tab = paint("Popok • perekat", "90C7F2")

    def attach(x, y, z):
        side = ".L" if x > 0 else ".R"
        return m.segment(
            "Hips",
            "Thigh" + side,
            0.57 * m.smooth((185 - z) / 52) * m.smooth((abs(x) - 16) / 62),
        )

    # Each section wraps from the front waist, under the padding, to the back waist.
    profile = [
        (-0.89, 1),
        (-0.98, 0.99),
        (-1, 0.83),
        (-1.01, 0.63),
        (-0.93, 0.35),
        (-0.75, 0.14),
        (-0.4, 0.025),
        (0, 0),
        (0.4, 0.025),
        (0.76, 0.13),
        (0.95, 0.33),
        (1.01, 0.58),
        (1, 0.88),
        (0.98, 0.99),
        (0.89, 1),
        (0.62, 0.9),
        (0, 0.88),
        (-0.62, 0.90),
    ]
    vs = []
    rows = 49
    for j in range(rows):
        a = (j / (rows - 1) - 0.5) * pi * 0.998
        x = 138 * sin(a)
        low = 106 + 61 * m.smooth((abs(x) - 17) / 100)
        for v, t in profile:
            vs.append(
                (
                    x * (1 - 0.08 * t**4 - 0.086 * (1 - t) ** 4),
                    6 + v * 116 * cos(a),
                    low + (221 - low) * t,
                )
            )
    m.mesh(
        "Naoki • popok", vs, m.sides(rows, len(profile)), m.body, cotton, attach, sub=2
    )
    m.loft(
        "Popok • karet pinggang",
        [
            (204, 0, 6, 126, 107),
            (206, 0, 6, 133, 115),
            (212, 0, 6, 134, 115),
            (223, 0, 6, 132, 114),
            (227, 0, 6, 129, 111),
            (225, 0, 6, 120, 102),
        ],
        m.body,
        edge,
        "Hips",
        sub=2,
    )
    for sign, sf in m.SIDES:
        paths = []
        for j in range(13):
            a = 0.50 + j * 0.060
            paths.append(
                (
                    sign * 136 * sin(a),
                    6 - 117 * cos(a),
                    197 + 4 * j / 12,
                    min(10, 2 + 7 * j, 2 + 7 * (12 - j)),
                    4,
                )
            )
        m.sweep(
            "Popok • perekat" + sf,
            paths,
            m.body,
            tab,
            "Hips",
            axis=(0.75 * sign, -0.66, 0),
            sub=2,
        )
