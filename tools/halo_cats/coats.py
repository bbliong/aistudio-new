"""Bake matching coat and ink atlases from flat emission geometry in Blender."""

from math import cos, pi, sin

import bpy
from profiles import palette, rgba


# Coordinates are expressed in a 1024-unit paint chart. Each region is
# projected from rest geometry, so markings travel with the weighted mesh.
def paint_uv(name, x, y, z):
    side = 1 if name.endswith(".L") else -1
    if name.startswith("SM_Telinga"):
        return 200 + side * 105 + (x - side * 70), 94 + 548 - z
    if name.startswith(("SM_Kepala", "SM_Pipi")):
        return 200 + 1.13 * x, 305 + 1.13 * (440 - z)
    if name.startswith("SM_Lengan"):
        return 535 + side * 65 + (x - side * 84), 156 + 225 - z
    if name.startswith("SM_Kaki"):
        return 815 + side * 72 + (x - side * 50), 128 + 84 - z
    if name.startswith("SM_Ekor"):
        return 443 + 1.26 * ((-x - 22) * 0.69 + (y - 53) * 0.72), 435 + 144 - z
    if name == "SM_Torso":
        return 184 + x * 1.26, 675 + (222 - z) * 1.26
    if name.startswith("SM_Rumbai"):
        return 464 + x, 713 + 266 - z
    if name == "SM_Hidung":
        return 640 + x, 675 + 402 - z
    raise ValueError(name)


def bake(key, folder):
    d = bpy.data
    sc = d.scenes.new("Coat UV")
    bpy.context.window.scene = sc
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.view_settings.view_transform = "Standard"
    sc.render.dither_intensity = 0
    sc.render.resolution_x = sc.render.resolution_y = 2048
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    cam = d.cameras.new("Atlas")
    sc.camera = bpy.data.objects.new("Atlas", cam)
    sc.collection.objects.link(sc.camera)
    cam.type = "ORTHO"
    cam.ortho_scale = 1024
    cam.clip_end = 3000
    sc.camera.location = (512, 512, 1200)
    colors = palette(key)
    colors.update(
        black="352C2A", cream="FFEDD3", spot="F7B17D", red="F9A08D", chalk="FFF5E9"
    )
    mats = {}

    def material(c):
        if c not in mats:
            m = d.materials.new("Paint " + c)
            nt = m.node_tree
            nt.nodes.clear()
            em = nt.nodes.new("ShaderNodeEmission")
            nt.links.new(
                em.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs[0]
            )
            em.inputs[0].default_value = rgba(colors[c])
            mats[c] = (m, em)
        return mats[c][0]

    def patch(c, points):
        z = len(sc.objects) * 0.5
        me = d.meshes.new("Patch")
        me.from_pydata(
            [(x, 1024 - y, z) for x, y in points], [], [list(range(len(points)))]
        )
        me.materials.append(material(c))
        sc.collection.objects.link(d.objects.new("UV " + c, me))

    def box(c, x0, y0, x1, y1):
        patch(c, [(x0, y0), (x0, y1), (x1, y1), (x1, y0)])

    def oval(c, x, y, w, h, a=0):
        patch(
            c,
            [
                (
                    x + w * cos(t) * cos(a) - h * sin(t) * sin(a),
                    y + w * cos(t) * sin(a) + h * sin(t) * cos(a),
                )
                for t in [i * pi / 40 for i in range(80)]
            ],
        )

    def painted(c, points):
        # Closed Catmull-Rom paths for the irregular fur edges.
        from mathutils import Vector

        pts = list(map(Vector, points))
        curve = []
        for i in range(len(pts)):
            a, b, f, g = [pts[(i + j) % len(pts)] for j in (-1, 0, 1, 2)]
            for step in range(10):
                t = step / 10
                curve.append(
                    b
                    + (0.5 * t)
                    * (
                        (f - a)
                        + t
                        * ((2 * a - 5 * b + 4 * f - g) + t * (-a + 3 * b - 3 * f + g))
                    )
                )
        patch(c, curve)

    box("fur", -2, -2, 1026, 1026)
    box("bib", 360, 581, 570, 850)
    box("nose", 570, 581, 706, 762)
    box("smile", 737, 610, 829, 713)
    box("brow", 850, 610, 975, 713)
    box("accent", 730, 760, 810, 840)
    if key in ("belang", "bambang", "bobol", "ido", "pobi", "pobo"):
        for x in (470, 600):
            paw = "light" if key not in ("pobo",) else "cream"
            y = {
                "bobol": 206,
                "ido": 217,
                "bambang": 183,
                "belang": 195,
                "pobi": 208,
                "pobo": 209,
            }[key]
            painted(
                paw,
                [
                    (x - 43, y - 6),
                    (x - 18, y + 2),
                    (x + 4, y - 5),
                    (x + 27, y + 2),
                    (x + 40, y - 3),
                    (x + 41, 270),
                    (x - 41, 270),
                ],
            )
        for x in (743, 887):
            if key == "pobo" and x == 743:
                continue
            y = {
                "bambang": 133,
                "belang": 171,
                "bobol": 151,
                "ido": 165,
                "pobi": 171,
                "pobo": 176,
            }[key]
            painted(
                "light" if key != "pobo" else "cream",
                [
                    (x - 53, y),
                    (x - 19, y + 2),
                    (x + 14, y - 6),
                    (x + 52, y + 1),
                    (x + 53, 235),
                    (x - 54, 235),
                ],
            )
    if key in ("bambang", "belang"):
        painted(
            "light",
            [
                (4, 356),
                (108, 359),
                (159, 346),
                (197, 327),
                (226, 335),
                (301, 361),
                (396, 347),
                (385, 452),
                (239, 459),
                (57, 453),
            ],
        )
    if key == "bambang":
        for sign in (-1, 1):
            for x, y in [(131, 310), (140, 334), (120, 362)]:
                oval("cream", 200 + sign * x, y, 53, 16, sign * 0.32)
            oval("fur", 200 + sign * 98, 328, 46, 15, sign * 0.42)
        painted(
            "cream",
            [
                (602, 329),
                (660, 424),
                (639, 410),
                (679, 482),
                (645, 467),
                (678, 543),
                (904, 553),
                (897, 308),
            ],
        )
        painted("light", [(167, 170), (200, 224), (231, 171)])
    if key == "belang":
        painted(
            "light",
            [
                (187, 171),
                (210, 233),
                (244, 292),
                (248, 343),
                (331, 367),
                (370, 221),
                (326, 170),
            ],
        )
        painted(
            "accent",
            [(269, 176), (294, 242), (312, 254), (335, 337), (388, 299), (377, 174)],
        )
        oval("accent", 89, 334, 30, 10, -0.27)
        oval("accent", 460, 158, 31, 15, 0.9)
        oval("accent", 768, 123, 30, 16, 0.48)
        oval("accent", 593, 395, 30, 51, -0.7)
        oval("accent", 750, 443, 23, 53, -0.9)
    if key == "bobol":
        oval("light", 200, 373, 89, 50)
        for sign in (-1, 1):
            for x, y in [(161, 270), (162, 312), (150, 351)]:
                oval("accent", 200 + sign * x, y, 74, 13, sign * 0.39)
            oval("accent", 200 + sign * 39, 203, 13, 47, -sign * 0.47)
        oval("accent", 200, 210, 11, 48)
        for x in (470, 600):
            for y in (124, 168):
                oval("accent", x, y, 54, 15, 0.04)
        for x in (743, 887):
            oval("accent", x, 117, 55, 16)
        for x in (48, 326):
            for y in (631, 686, 743):
                oval("accent", x, y, 74, 15)
        for x in (507, 592, 691):
            oval("accent", x, 437, 27, 138, 0.07)
        box("light", 724, 308, 925, 575)
        painted(
            "light",
            [
                (731, 367),
                (702, 402),
                (712, 429),
                (699, 449),
                (709, 493),
                (750, 491),
                (757, 372),
            ],
        )
    if key == "ido":
        oval("light", 197, 370, 83, 47)
        painted(
            "accent",
            [(231, 177), (223, 256), (242, 327), (268, 335), (353, 307), (344, 187)],
        )
        for x, y in [
            (91, 332),
            (107, 347),
            (448, 157),
            (470, 147),
            (490, 159),
            (619, 396),
            (641, 411),
            (650, 435),
        ]:
            oval("accent", x, y, 23, 10, -0.61)
    if key == "ireng":
        for x in (743, 887):
            box("accent", x - 52, 178, x + 52, 228)
        for x in (470, 600):
            box("accent", x - 47, 223, x + 47, 274)
    if key in ("pobi", "pobo"):
        oval("light", 201, 368, 80, 52)
        if key == "pobi":
            painted(
                "accent",
                [
                    (0, 181),
                    (177, 169),
                    (172, 226),
                    (136, 283),
                    (128, 353),
                    (59, 381),
                    (8, 350),
                ],
            )
            oval("accent", 443, 130, 42, 62, 0.6)
            oval("accent", 588, 406, 100, 75)
            for x, y in [(85, 326), (97, 347)]:
                oval("spot", x, y, 21, 9, -0.52)
        else:
            for sign in (-1, 1):
                for x, y in [(118, 330), (103, 348), (77, 360)]:
                    oval("accent", 200 + sign * x, y, 41, 12, 0.41 * sign)
            for x, y in [(442, 146), (458, 166), (473, 178), (607, 126)]:
                oval("accent", x, y, 23, 9, -0.71)
    if key in ("poncat", "pontu"):
        box("accent", 370, 292, 975, 566)
        box("accent", 679, 20, 810, 171)
        painted(
            "accent",
            [
                (12, 172),
                (142, 176),
                (160, 209),
                (131, 230),
                (103, 246),
                (80, 292),
                (18, 295),
            ],
        )
        if key == "pontu":
            painted(
                "accent", [(235, 175), (255, 207), (302, 218), (354, 254), (366, 170)]
            )
    for sign, x in [(-1, 95), (1, 305)]:
        if key in ("poncat", "pontu") and (sign < 0 or key == "pontu"):
            box("accent", x - 66, 4, x + 66, 173)
        if key in ("pobi", "ido", "belang") and sign > 0:
            box("accent" if key != "pobi" else "light", x - 67, 4, x + 67, 173)
        if key == "pobi" and sign < 0:
            box("accent", x - 66, 4, x + 66, 173)
        if key == "popo":
            for px, py in [(23, 343), (29, 355), (40, 347)]:
                oval("accent", 200 + sign * px, py, 1.4, 1.4)
        painted(
            "pink",
            [
                (x + sign * 2, 46),
                (x + sign * 9, 47),
                (x + sign * 26, 81),
                (x + sign * 34, 132),
                (x + sign * 7, 119),
                (x - sign * 24, 112),
                (x - sign * 14, 80),
            ],
        )

    def render(name):
        sc.render.filepath = str(folder / name)
        bpy.ops.render.render(write_still=True)

    render("Body.png")
    inks = {
        "light": "C19B80",
        "cream": "BC9273",
        "pink": "DA8580",
        "black": "1D1513",
        "nose": "33201E",
        "accent": "67483C",
        "spot": "935F45",
        "chalk": "C5A182",
    }
    if key in ("poncat", "pontu"):
        inks["accent"] = "352D32"
    if key == "ireng":
        inks["accent"] = "29221F"
    if key == "ido":
        inks["light"] = "432C21"
    if key == "pobo":
        inks["light"] = "79635A"
    for label, (_, em) in mats.items():
        em.inputs[0].default_value = rgba(inks.get(label, colors["ink"]))
    render("Body_Outline.png")
