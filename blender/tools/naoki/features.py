"""Expression surfaces, articulated limbs and seamless hands and feet."""

from math import cos, sin

import bpy
import model as m


def morph(ob, points, key, control):
    if not ob.data.shape_keys:
        ob.shape_key_add(name="Basis")
    block = ob.shape_key_add(name=key, from_mix=False)
    block.value = 0
    for v, co in zip(block.data, points, strict=True):
        v.co = m.point(co)
    m.DRIVERS.append((block, "value", control))


def eyes():
    eye = m.material("Mata • arah pandang", "FFFFFF", shade=False)
    tree = eye.node_tree
    link = tree.links.new
    tex = tree.nodes.new("ShaderNodeTexCoord")
    tex.location = (-1240, 0)
    shift = tree.nodes.new("ShaderNodeVectorMath")
    shift.operation = "SUBTRACT"
    shift.location = (-1000, 0)
    link(tex.outputs["UV"], shift.inputs[0])
    shift.inputs[1].default_value = (0.5, 0.5, 0)
    for i in range(2):
        m.DRIVERS.append((shift.inputs[1], "default_value", i))
    mul = tree.nodes.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = (5.8, 4.52, 0)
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
    link(ramp.outputs[0], next(n for n in tree.nodes if n.type == "EMISSION").inputs[0])
    for sign, sf in m.SIDES:
        vs = []
        closed = []
        uv = []
        n = 64
        rings = (0.0001, 0.15, 0.35, 0.55, 0.73, 0.87, 0.91, 0.92, 0.95, 1)
        for r in rings:
            for i in range(n):
                u, v = r * cos(m.TAU * i / n), r * sin(m.TAU * i / n)
                x = 66 * sign + 43 * u
                z = 638 + 51 * v - 3 * u * u
                vs.append((x, m.surface(x, z) - 3 - 11 * (1 - r * r), z))
                zz = 638 - 13 * u * u + 2.7 * v
                closed.append((x, m.surface(x, zz) + 5, zz))
                uv.append(((0.5 + u * 0.5 + sign * 0.09) * 532, (0.5 - v * 0.5) * 518))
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
        ob.data.materials.append(m.pupil)
        for poly in ob.data.polygons:
            if poly.index >= n * 6:
                poly.material_index = 1
        morph(ob, closed, "Kedip" + sf, "Blink" + sf)
        arc = []
        for step in range(21):
            t = step / 10 - 1
            x = 66 * sign + 42 * t
            z = 638 - 13 * t * t
            r = 0.35 + 3.4 * (1 - t * t) ** 0.55
            arc.append((x, m.surface(x, z) + 27, z, r, 2))
        lid = m.sweep("Kelopak" + sf, arc, m.face, m.pupil, "Head")
        morph(
            lid,
            [
                (v.co.x / m.S, v.co.y / m.S - 33, v.co.z / m.S)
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
                x = (41 + t * 7) * u
                base = 1 - u * u
                z = 557 - (19 - 22 * t) * base - (5 + 50 * t * base**0.68) * v + 2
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


def merge(name, parts, bind, width):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    ob = bpy.context.object
    ob.name = name
    for mod in list(ob.modifiers):
        ob.modifiers.remove(mod)
    ob.data.remesh_voxel_size = m.S * 3
    bpy.ops.object.voxel_remesh()
    for poly in ob.data.polygons:
        poly.use_smooth = True
    smooth = ob.modifiers.new("Transisi jari", "SMOOTH")
    smooth.factor = 0.75
    smooth.iterations = 3
    m.finish(ob, 0, m.edge, width)
    m.BIND.append((ob, bind))


def hand(sign, sf):
    pieces = [
        m.oval(
            "Telapak" + sf, (sign * 186, -25, 267), (34, 23, 34), m.limbs, m.skin, None
        )
    ]
    for i, (x, z, length, r) in enumerate(
        [(165, 261, 37, 10), (181, 254, 43, 10), (197, 256, 40, 9.5), (211, 262, 34, 9)]
    ):
        offset = (i - 1.4) * 7
        pieces.append(
            m.sweep(
                "Jari",
                [
                    (
                        sign * (x + offset * t),
                        -26 - 6 * t * t,
                        z - 1.18 * length * t,
                        r * f,
                        r * f,
                    )
                    for t, f in [
                        (0, 0.94),
                        (0.38, 0.99),
                        (0.74, 0.92),
                        (0.96, 0.64),
                        (1, 0.1),
                    ]
                ],
                m.limbs,
                m.skin,
                None,
            )
        )
    pieces.append(
        m.sweep(
            "Ibu jari",
            [
                (sign * x, y, z, r, r)
                for x, y, z, r in [
                    (172, -32, 281, 13),
                    (158, -38, 269, 14),
                    (138, -40, 254, 11),
                    (135, -41, 246, 7),
                    (135, -41, 244, 1),
                ]
            ],
            m.limbs,
            m.skin,
            None,
        )
    )
    merge("Telapak tangan" + sf, pieces, "Hand" + sf, 3.6)
    for j in range(3):
        x = 173 + j * 16
        m.sweep(
            f"Ruas {j}{sf}",
            [
                (sign * (x + (j - 1) * 2 * t), -39 + 2 * t, 248 - 19 * t, r, r)
                for t, r in [(0, 0.2), (0.52, 1.35), (1, 0.2)]
            ],
            m.limbs,
            m.crease,
            "Hand" + sf,
        )


def foot(sign, sf):
    parts = [
        m.loft(
            "Telapak kaki" + sf,
            [
                (4, sign * 84, -21, 29, 48),
                (7, sign * 86, -24, 42, 59),
                (16, sign * 87, -26, 49, 62),
                (32, sign * 85, -20, 47, 61),
                (48, sign * 78, -6, 37, 45),
                (64, sign * 76, 0, 32, 34),
                (79, sign * 76, 0, 19, 21),
            ],
            m.limbs,
            m.skin,
            None,
        )
    ]
    for i in range(5):
        x = 58 + i * 19
        parts.append(
            m.oval(
                "Jari kaki",
                (sign * x, -77 + 2 * i * i, 16),
                (15 - 1.05 * i, 20 - i, 13 - 0.9 * i),
                m.limbs,
                m.skin,
                None,
            )
        )
    merge("Kaki" + sf, parts, "Foot" + sf, 3.9)
    for j in range(4):
        x = 69 + j * 18
        z = 22 - j
        m.sweep(
            f"Ruas kaki {j}{sf}",
            [
                (sign * (x + 5 * t), -92 + 2 * j * j + 12 * t, z + 8 * t, r, r)
                for t, r in [(0, 0.3), (0.45, 1.65), (1, 0.1)]
            ],
            m.limbs,
            m.crease,
            "Foot" + sf,
            axis=(1, 0, 0),
        )


def limbs():
    for sign, sf in m.SIDES:

        def leg(x, y, z, sf=sf):
            return m.segment("Shin" + sf, "Thigh" + sf, (z - 85) / 63)

        def arm(x, y, z, sf=sf):
            return m.segment("Forearm" + sf, "UpperArm" + sf, (z - 320) / 63)

        def path(rows, sign=sign):
            return [(sign * x, y, z, w, h) for x, y, z, w, h in rows]

        m.loft(
            "Tungkai" + sf,
            [
                (z, sign * x, y, w, h)
                for z, x, y, w, h in [
                    (34, 76, 0, 26, 26),
                    (50, 76, 0, 33, 33),
                    (77, 76, -6, 35, 34),
                    (98, 76, -10, 38, 36),
                    (112, 75, -13, 37, 37),
                    (127, 75, -13, 39, 38),
                    (153, 75, -9, 44, 41),
                    (187, 74, -4, 47, 44),
                    (204, 74, 0, 42, 41),
                    (222, 74, 0, 22, 23),
                ]
            ],
            m.limbs,
            m.skin,
            leg,
            m.edge,
            4,
        )
        m.sweep(
            "Lengan" + sf,
            path(
                [
                    (114, 0, 450, 22, 21),
                    (126, 1, 422, 34, 34),
                    (138, 4, 395, 34, 35),
                    (150, 4, 366, 31, 32),
                    (157, 3, 349, 30, 32),
                    (161, 0, 336, 30, 31),
                    (171, -8, 310, 29, 30),
                    (181, -19, 285, 25, 26),
                    (186, -25, 266, 21, 21),
                ]
            ),
            m.limbs,
            m.skin,
            arm,
            m.edge,
            4,
            32,
        )
        m.sweep(
            "Lengan kaus" + sf,
            path(
                [
                    (89, 0, 451, 19, 25),
                    (101, 0, 446, 39, 51),
                    (121, 0, 428, 49, 59),
                    (141, 1, 402, 49, 56),
                    (146, 1, 395, 49, 55),
                    (148, 1, 393, 48, 53),
                ]
            ),
            m.body,
            m.blue,
            "UpperArm" + sf,
            m.blueink,
            4,
            40,
        )
        m.sweep(
            "Manset" + sf,
            path(
                [
                    (136, 1, 410, 50, 56),
                    (137, 1, 408, 52, 58),
                    (147, 1, 390, 52, 57),
                    (149, 1, 386, 49, 54),
                ]
            ),
            m.body,
            m.orange,
            "UpperArm" + sf,
            m.blueink,
            2.6,
            40,
        )
        hand(sign, sf)
        foot(sign, sf)
