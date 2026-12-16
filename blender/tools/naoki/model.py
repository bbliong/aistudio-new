"""Naoki's illustrated model. Coordinates follow the 450 x 880 standing reference."""

import itertools
from math import copysign, cos, pi, sin, sqrt
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

DATA = bpy.data
ROOT = Path(__file__).resolve().parents[2] / "characters" / "naoki"
SHARED_ROOT = Path(__file__).resolve().parents[3] / "shared" / "characters" / "naoki"
S = 0.0035
SIDES = ((1, ".L"), (-1, ".R"))
TAU = 2 * pi
BIND = []
DRIVERS = []


def point(xyz):
    return Vector(xyz) * S


def rgb(h):
    def linear(v):
        v = int(v, 16) / 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return tuple(linear(h[i : i + 2]) for i in (0, 2, 4)) + (1,)


def group(label):
    c = DATA.collections.new(label)
    bpy.context.scene.collection.children.link(c)
    return c


def material(label, color, ink=False, image=None, shade=True):
    mat = DATA.materials.new(label)
    mat.diffuse_color = rgb(color)
    tree = mat.node_tree
    tree.nodes.clear()

    def node(kind, x, y=0):
        item = tree.nodes.new("ShaderNode" + kind)
        item.location = (x, y)
        return item

    wire = tree.links.new
    emit = node("Emission", 0)
    emit.inputs[0].default_value = rgb(color)
    dest = node("OutputMaterial", 490)
    if image:
        tex = node("TexImage", -820)
        tex.image = image
        tex.extension = "EXTEND"
    if ink:
        mat.use_backface_culling = True
        mx = node("MixShader", 250)
        wire(node("NewGeometry", -60, 260).outputs["Backfacing"], mx.inputs[0])
        wire(emit.outputs[0], mx.inputs[1])
        wire(node("BsdfTransparent", 0, -150).outputs[0], mx.inputs[2])
        wire(mx.outputs[0], dest.inputs[0])
    else:
        if shade:
            dot = node("VectorMath", -840, -340)
            dot.operation = "DOT_PRODUCT"
            dot.inputs[1].default_value = (-0.32, -0.52, 0.79)
            wire(node("NewGeometry", -1050, -340).outputs["Normal"], dot.inputs[0])
            ramp = node("ValToRGB", -610, -300)
            ramp.color_ramp.elements[0].color = (
                (0.79, 0.65, 0.61, 1) if color == "F8BD8E" else (0.68, 0.75, 0.81, 1)
            )
            ramp.color_ramp.elements[1].position = 0.7
            ramp.color_ramp.elements[0].position = 0.04
            ramp.color_ramp.elements.new(0.15).color = (0.91, 0.89, 0.86, 1)
            wire(dot.outputs[1], ramp.inputs[0])
            mix = node("MixRGB", -280)
            mix.blend_type = "MULTIPLY"
            mix.inputs[0].default_value = 1
            mix.inputs[1].default_value = rgb(color)
            if image:
                wire(tex.outputs[0], mix.inputs[1])
            wire(ramp.outputs[0], mix.inputs[2])
            wire(mix.outputs[0], emit.inputs[0])
        elif image:
            wire(tex.outputs[0], emit.inputs[0])
        wire(emit.outputs[0], dest.inputs[0])
    return mat


def setup():
    global \
        skull, \
        face, \
        body, \
        limbs, \
        studio, \
        skin, \
        edge, \
        black, \
        hair, \
        shine, \
        ear, \
        brow, \
        blue, \
        blueink, \
        orange, \
        cloth, \
        pants, \
        lips, \
        tongue, \
        white, \
        pupil, \
        crease
    skull = group("01 • Kepala dan rambut")
    face = group("02 • Ekspresi")
    body = group("03 • Baju dan popok")
    limbs = group("04 • Tangan dan kaki")
    studio = group("05 • Studio")
    skin = material("Kulit", "F8BD8E")
    edge = material("Kontur kulit", "804329", True)
    black = material("Kontur rambut", "19171B", True)
    hair = material("Rambut", "353333")
    shine = material("Pantulan rambut", "514F50")
    ear = material("Telinga dalam", "DD895F")
    brow = material("Alis", "FFDEA3")
    blue = material("Lengan baju", "91C3E9")
    blueink = material("Kontur kaus", "3E5878", True)
    orange = material("Bis oranye", "FFA455")
    image = DATA.images.load(
        str(SHARED_ROOT / "full-rig/10_semua_potongan_master/13_badan_depan.png")
    )
    image.pack()
    image.filepath = "//../../../../shared/characters/naoki/full-rig/10_semua_potongan_master/13_badan_depan.png"
    cloth = material("Kaus • ilustrasi Naoki", "91C3E9", image=image)
    pants = material("Pinggir popok", "798895", True)
    lips = material("Senyum", "71372A", shade=False)
    tongue = material("Lidah", "EF8582", shade=False)
    white = material("Putih mata", "FFFDFB", shade=False)
    pupil = material("Pupil", "191617", shade=False)
    crease = material("Garis hangat", "914D32", shade=False)


def smooth(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


def segment(a, b, t):
    return {a: 1 - smooth(t), b: smooth(t)}


def trunk(x, y, z):
    if z < 330:
        return segment("Hips", "Spine", (z - 238) / 92)
    return segment("Spine", "Chest", (z - 330) / 71)


def finish(ob, sub, ink, width):
    if sub:
        mod = ob.modifiers.new("Permukaan", "SUBSURF")
        mod.levels = 1
        mod.render_levels = sub
    if ink:
        ob.data.materials.append(ink)
        mod = ob.modifiers.new("Garis luar", "SOLIDIFY")
        mod.thickness = -width * S
        mod.offset = -1
        mod.use_flip_normals = True
        mod.use_rim = False
        mod.material_offset = 1


def mesh(name, vs, fs, col, mat, bind, ink=None, width=4, sub=1, uv=None, closed=True):
    data = DATA.meshes.new(name)
    data.from_pydata([point(v) for v in vs], [], fs)
    data.update()
    if closed:
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if bm.calc_volume(signed=True) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        bm.to_mesh(data)
        bm.free()
    assert not data.validate(), name
    ob = DATA.objects.new(name, data)
    col.objects.link(ob)
    data.materials.append(mat)
    for poly in data.polygons:
        poly.use_smooth = True
    if uv:
        layer = data.uv_layers.new(name="Ilustrasi")
        for loop in data.loops:
            u, v = uv[loop.vertex_index]
            layer.data[loop.index].uv = (u / 532, 1 - v / 518)
    finish(ob, sub, ink, width)
    if bind:
        BIND.append((ob, bind))
    return ob


def sides(rows, n, cap=True):
    faces = []
    for j in range(rows - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    if cap:
        faces.extend(
            [tuple(reversed(range(n))), tuple(range((rows - 1) * n, rows * n))]
        )
    return faces


def loft(name, rows, col, mat, bind, ink=None, width=4, n=40, power=1, tex=None, sub=1):
    vs = []
    uv = []
    for j, (z, x, y, w, h) in enumerate(rows):
        for k in range(n):
            t = TAU * k / n
            a, b = sin(t), cos(t)
            a = copysign(abs(a) ** power, a)
            b = copysign(abs(b) ** power, b)
            vs.append((x + w * a, y - h * b, z))
            if tex:
                uv.append(tex(j, a, b))
    return mesh(name, vs, sides(len(rows), n), col, mat, bind, ink, width, sub, uv)


def oval(name, center, size, col, mat, bind, ink=None, width=3, n=24):
    x, y, z = center
    w, h, r = size
    return loft(
        name,
        [
            (z + r * sin(t), x, y, w * cos(t), h * cos(t))
            for t in [pi * (i / 12 - 0.5) * 0.995 for i in range(13)]
        ],
        col,
        mat,
        bind,
        ink,
        width,
        n,
    )


def sweep(name, path, col, mat, bind, ink=None, width=3, n=16, axis=(0, 1, 0), sub=1):
    vs = []
    for i, (x, y, z, r, h) in enumerate(path):
        tangent = (
            Vector(path[min(i + 1, len(path) - 1)][:3])
            - Vector(path[max(i - 1, 0)][:3])
        ).normalized()
        u = tangent.cross(Vector(axis)).normalized()
        v = u.cross(tangent)
        for k in range(n):
            a = TAU * k / n
            vs.append(Vector((x, y, z)) + u * (r * cos(a)) + v * (h * sin(a)))
    return mesh(name, vs, sides(len(path), n), col, mat, bind, ink, width, sub)


HEAD = [
    (485, 15, 22),
    (489, 45, 49),
    (502, 91, 87),
    (521, 119, 108),
    (542, 134, 122),
    (567, 139, 129),
    (603, 141, 133),
    (650, 143, 134),
    (700, 145, 133),
    (743, 139, 126),
    (785, 122, 109),
    (824, 85, 77),
    (842, 46, 43),
    (846, 8, 6),
]


def surface(x, z):
    for (a, w, d), (b, r, h) in itertools.pairwise(HEAD):
        if a <= z <= b:
            t = (z - a) / (b - a)
            return -(d + (h - d) * t) * max(
                0.01, 1 - abs(x / (w + (r - w) * t)) ** 2.35
            ) ** (1 / 2.35)
    return -24


def head_model():
    loft(
        "Kepala",
        [(z, 0, 0, w, d) for z, w, d in HEAD],
        skull,
        skin,
        "Head",
        edge,
        4.2,
        64,
        0.851,
    )
    for sign, sf in SIDES:
        oval(
            "Telinga" + sf,
            (sign * 149, 0, 607),
            (35, 21, 42),
            skull,
            skin,
            "Head",
            edge,
            4,
        )
        oval(
            "Daun telinga" + sf, (sign * 155, -19, 610), (17, 5, 24), skull, ear, "Head"
        )
        sweep(
            "Lipatan telinga" + sf,
            [
                (sign * x, -25, z, w, w)
                for x, z, w in [
                    (142, 608, 1),
                    (151, 629, 2.8),
                    (166, 625, 2.1),
                    (168, 616, 0.4),
                ]
            ],
            skull,
            crease,
            "Head",
        )
        sweep(
            "Alis" + sf,
            [
                (sign * x, surface(x, z) - 6, z, r, 4)
                for x, z, r in [
                    (48, 720, 2),
                    (50, 722, 8),
                    (64, 723, 10),
                    (80, 719, 9),
                    (95, 709, 6),
                    (100, 705, 1),
                ]
            ],
            face,
            brow,
            "Brow" + sf,
            edge,
            3,
        )
    oval("Hidung", (0, -131, 595), (18, 13, 14), face, skin, "Head")
    sweep(
        "Lekuk hidung",
        [
            (x, y, z, w, w)
            for x, y, z, w in [
                (-8, -139, 583, 0.5),
                (-20, -140, 593, 2.8),
                (-16, -142, 606, 2.5),
                (-4, -143, 610, 2),
                (8, -141, 607, 0.5),
            ]
        ],
        face,
        crease,
        "Head",
    )
    oval("Kilau hidung", (-4, -144, 600), (6, 1.3, 2.6), face, brow, "Head")
    hair_model()


def hair_model():
    n = 96
    vs = []
    for j in range(15):
        for k in range(n):
            t = k * TAU / n
            lower = 568 + 187 * smooth((cos(t) + 0.14) / 0.84)
            phi = (pi / 2 - 0.004) * (j / 14)
            z = lower + (851 - lower) * sin(phi)
            f = sqrt(max(0.0001, 1 - ((z - 695) / 157) ** 2))
            vs.append((166 * f * sin(t), -149 * f * cos(t) + 12, z))
    mesh("Rambut • dasar", vs, sides(15, n), skull, hair, "Head", black, 3.5)
    locks = [
        [
            (-68, -60, 792, 12, 16),
            (-37, -87, 829, 41, 36),
            (13, -72, 840, 34, 34),
            (62, -53, 843, 14, 15),
            (94, -29, 866, 1, 1),
        ],
        [
            (94, -10, 777, 7, 6),
            (59, -23, 802, 45, 36),
            (-1, -38, 827, 36, 38),
            (-62, -32, 842, 20, 22),
            (-119, -14, 859, 2, 2),
        ],
        [
            (10, 2, 791, 15, 12),
            (-61, -18, 814, 43, 39),
            (-137, -5, 780, 30, 33),
            (-182, 5, 803, 1, 1),
        ],
        [
            (-49, -10, 790, 7, 9),
            (-114, -29, 768, 50, 39),
            (-171, -26, 732, 22, 27),
            (-188, -15, 694, 1, 1),
        ],
        [
            (69, 0, 798, 15, 9),
            (127, -12, 760, 44, 45),
            (175, -18, 739, 23, 27),
            (183, -3, 690, 1, 1),
        ],
        [
            (39, 12, 813, 11, 14),
            (20, 4, 846, 26, 32),
            (-2, 0, 858, 13, 18),
            (-11, 2, 879, 1, 1),
        ],
        [(86, -5, 779, 12, 14), (116, -22, 811, 19, 24), (116, 0, 846, 1, 1)],
        [(95, -24, 787, 19, 13), (142, -19, 810, 19, 24), (173, -7, 787, 1, 1)],
    ]
    for i, path in enumerate(locks):
        sweep(f"Jambul {i:02d}", path, skull, hair, "Head", black, 3, 24)
    for sign, sf in SIDES:
        sweep(
            "Pelipis" + sf,
            [
                (sign * x, y, z, w, d)
                for x, y, z, w, d in [
                    (115, -42, 775, 14, 22),
                    (138, -49, 735, 34, 42),
                    (150, -44, 682, 23, 36),
                    (143, -38, 630, 11, 22),
                    (138, -35, 613, 1, 3),
                ]
            ],
            skull,
            hair,
            "Head",
            black,
            3.4,
            24,
        )
    for i, (x, y, start, end, w) in enumerate(
        [
            (-53, -127, 815, 744, 30),
            (-19, -54, 823, 739, 27),
            (39, -30, 839, 728, 42),
            (66, 30, 822, 746, 26),
            (60, 114, 824, 733, 31),
            (88, 149, 806, 741, 23),
        ]
    ):
        path = []
        for t, r in [
            (0, 0.5),
            (0.23, 1),
            (0.52, 0.92),
            (0.81, 0.49),
            (0.97, 0.12),
            (1, 0.018),
        ]:
            u = x + (y - x) * t**1.4
            z = start + (end - start) * t
            depth = surface(u, z) - 12 + 36 * (1 - t) ** 2
            path.append((u, depth, z, w * r, 32 * r))
        sweep(f"Poni {i:02d}", path, skull, hair, "Head", black, 3, 24)
    for i, (x, y, z) in enumerate(
        [(-101, -116, 789), (-87, -126, 790), (129, -102, 758)]
    ):
        sweep(
            f"Kilau rambut {i}",
            [
                (x + dx, y, z + dz, r, 2)
                for dx, dz, r in [(-10, -10, 0.1), (-2, 1, 4), (12, 10, 0.1)]
            ],
            skull,
            shine,
            "Head",
        )


def clothes():
    loft(
        "Leher",
        [
            (423, 0, 0, 53, 49),
            (454, 0, 0, 56, 52),
            (490, 0, 0, 56, 51),
            (530, 0, 0, 58, 54),
        ],
        body,
        skin,
        "Chest",
        edge,
        3,
    )
    shirt = [
        (249, 129, 99, 352, 178),
        (251, 132, 101, 353, 179),
        (261, 132, 102, 341, 178),
        (311, 126, 101, 271, 164),
        (369, 116, 92, 182, 152),
        (417, 111, 83, 117, 141),
        (451, 107, 73, 69, 122),
        (468, 90, 64, 33, 106),
        (479, 68, 59, 14, 88),
        (481, 56, 53, 13, 85),
    ]

    def motif(j, a, b):
        _z, _w, _h, v, r = shirt[j]
        if b < 0:
            return (283, 111)
        if j >= 6:
            return (275 + a * 43, 98)
        return (266 + a * r, v - (a * a * 35 if j < 3 else 0))

    loft(
        "Kaus • depan",
        [(z, 0, -3, w, h) for z, w, h, v, r in shirt],
        body,
        cloth,
        trunk,
        blueink,
        4.5,
        64,
        tex=motif,
    )
    diaper = [
        (145, 24, 39, 507, 41),
        (151, 57, 68, 499, 86),
        (175, 102, 86, 465, 134),
        (205, 123, 98, 415, 169),
        (235, 126, 99, 384, 179),
        (268, 121, 94, 371, 175),
        (283, 115, 93, 364, 167),
    ]

    def patch(j, a, b):
        _z, _w, _h, v, r = diaper[j]
        return (
            (266 + a * r, v - a * a * (42 if j < 4 else 23)) if b >= 0 else (267, 424)
        )

    loft(
        "Popok",
        [(z, 0, 0, w, h) for z, w, h, v, r in diaper],
        body,
        cloth,
        "Hips",
        pants,
        4.6,
        64,
        tex=patch,
    )
    for label, color, outline, radius, depth, z, height, width, bow in [
        ("Kerah", orange, edge, 68, 86, 478, 10, 10, 34),
        ("Jahitan", material("Benang", "425F7F"), None, 131, 102, 254, 3, 3, 5),
    ]:
        vs = []
        for j in range(65):
            a = TAU * j / 64
            for k in range(16):
                t = TAU * k / 16
                vs.append(
                    (
                        (radius + width * cos(t)) * sin(a),
                        -(depth + width * cos(t)) * cos(a) - 3,
                        z - bow * max(0, cos(a)) ** 2 + height * sin(t),
                    )
                )
        mesh(label, vs, sides(65, 16, False), body, color, trunk, outline, 2.4)
    loft(
        "Leher • atas",
        [
            (444, 0, -4, 26, 65),
            (451, 0, -4, 54, 88),
            (464, 0, -3, 69, 88),
            (478, 0, 0, 64, 76),
            (487, 0, 0, 58, 53),
            (505, 0, 0, 48, 45),
        ],
        body,
        skin,
        "Chest",
        edge,
        2.4,
        n=48,
        power=0.74,
    )
