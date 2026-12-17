"""Naoki's turnaround in sheet units. +Y up, +Z towards camera, origin at soles."""

from math import sin, cos, pi, sqrt
import numpy as np

SKIN, BLUSH, HAIR = "f7c182", "f39b9e", "272734"
BLUE, TRIM, WHITE = "9bd0ef", "ffa34e", "fffdfc"
INK, BROW = "663829", "ad734a"
SIDES = [(1, ".L"), (-1, ".R")]


def skeleton():
    rest = dict(
        Root=(0, 0, 0),
        Hips=(0, 254, 0),
        Spine=(0, 322, 0),
        Chest=(0, 410, 0),
        Neck=(0, 485, 0),
        Head=(0, 513, 0),
        Gaze=(0, 710, 265),
    )
    for s, side in SIDES:
        for joint, x, y, z in [
            ("Brow", 80, 815, 174),
            ("Shoulder", 43, 454, 0),
            ("UpperArm", 131, 458, 0),
            ("Forearm", 131, 346, 0),
            ("Hand", 131, 244, 0),
            ("IK_Hand", 131, 244, 0),
            ("Thigh", 71, 254, 0),
            ("Shin", 71, 145, 0),
            ("Foot", 71, 45, 0),
            ("IK_Foot", 71, 45, 0),
            ("Pole_Elbow", 284, 344, -160),
            ("Pole_Knee", 71, 145, 240),
        ]:
            rest[joint + side] = (s * x, y, z)
    return rest


def grid(rows, cols, wrap=False):
    for i in range(rows - 1):
        for j in range(cols if wrap else cols - 1):
            a, b = i * cols + j, i * cols + (j + 1) % cols
            yield (a, b, a + cols)
            yield (b, b + cols, a + cols)


def shell(asset, name, col, bone, rings, n=32, morphs=None):
    # Horizontal cross sections (height, radius X/Z, centre X/Z).
    def verts(sections):
        return [
            (x + w * sin(i * 2 * pi / n), y, z + d * cos(i * 2 * pi / n))
            for y, w, d, x, z in sections
            for i in range(n)
        ]

    shapes = {k: verts(r) for k, r in (morphs or {}).items()}
    asset.mesh(name, col, bone, verts(rings), list(grid(len(rings), n, True)), shapes)


def oval(asset, name, col, bone, center, size, steps=16, **kwargs):
    x, y, z = center
    w, h, d = size
    ts = np.linspace(-pi / 2, pi / 2, steps + 1)
    shell(asset, name, col, bone, [(y + h * sin(t), w * cos(t), d * cos(t), x, z) for t in ts], **kwargs)


def skin(a, b, center, span):
    def blend(p):
        u = min(1, max(0, 0.5 + (p[1] - center) / span))
        return {a: 1 - u, b: u}

    return blend


def body(asset):
    shirt = skin("Spine", "Chest", 380, 128)
    shell(
        asset,
        "Torso",
        BLUE,
        shirt,
        [
            (y, w, d, 0, 0)
            for y, w, d in [
                (291, 0, 0),
                (294, 125, 96),
                (301, 146, 114),
                (312, 151, 117),
                (340, 150, 117),
                (400, 143, 107),
                (451, 140, 99),
                (476, 128, 90),
                (493, 100, 78),
                (507, 57, 56),
                (509, 0, 0),
            ]
        ],
    )
    shell(
        asset,
        "Torso trim",
        TRIM,
        shirt,
        [
            (y, w, d, 0, 0)
            for y, w, d in [
                (453, 0, 0),
                (464, 74, 95),
                (480, 92, 96),
                (498, 94, 85),
                (510, 70, 68),
                (513, 0, 0),
            ]
        ],
    )
    oval(asset, "Leher", SKIN, "Neck", (0, 510, 0), (70, 40, 76))
    shell(
        asset,
        "Popok",
        WHITE,
        "Hips",
        [
            (y, w, d, 0, 0)
            for y, w, d in [
                (177, 0, 0),
                (181, 54, 59),
                (194, 93, 85),
                (217, 124, 102),
                (243, 140, 110),
                (275, 144, 112),
                (315, 137, 105),
                (326, 0, 0),
            ]
        ],
    )
    for s, side in SIDES:
        for color, extra in [("7798ac", 4), ("c5e5fa", 0)]:
            # Curved nappy fasteners follow the waist instead of a floating decal.
            pts = []
            for t in np.linspace(-1, 1, 9):
                for u in np.linspace(-1, 1, 17):
                    x = 96 + u * (28 + extra - 4 * t**6)
                    y = 267 + t * (12 + extra) + u * 4
                    z = 112 * sqrt(1 - (x / 144) ** 2) + 4 - extra * 0.6
                    pts.append((s * x, y, z))
            asset.mesh("Perekat" + side + color, color, "Hips", pts, list(grid(9, 17)))
        x = 71 * s
        leg = skin("Shin" + side, "Thigh" + side, 145, 85)
        shell(
            asset,
            "Kaki" + side,
            SKIN,
            leg,
            [
                (y, w, d, x, 0)
                for y, w, d in [
                    (21, 0, 0),
                    (32, 47, 48),
                    (64, 49, 49),
                    (110, 48, 47),
                    (130, 49, 48),
                    (145, 50, 49),
                    (162, 50, 49),
                    (187, 51, 50),
                    (222, 54, 54),
                    (249, 52, 50),
                    (268, 37, 35),
                    (280, 0, 0),
                ]
            ],
        )
        shell(
            asset,
            "Kaki telapak" + side,
            SKIN,
            "Foot" + side,
            [
                (y, w, d, x + s * u, z)
                for y, w, d, u, z in [
                    (0, 0, 0, 4, 29),
                    (1, 49, 68, 5, 30),
                    (6, 60, 79, 6, 31),
                    (18, 64, 82, 6, 32),
                    (33, 63, 80, 6, 31),
                    (46, 59, 72, 5, 24),
                    (57, 54, 62, 2, 14),
                    (70, 45, 45, 0, 0),
                    (78, 0, 0, 0, 0),
                ]
            ],
        )
        arm(asset, s, side)


def arm(asset, s, side):
    x = 131 * s
    upper, lower, hand = [b + side for b in ("UpperArm", "Forearm", "Hand")]
    shell(
        asset,
        "Lengan" + side,
        SKIN,
        skin(lower, upper, 346, 82),
        [
            (y, w, w, x, 0)
            for y, w in [
                (223, 0),
                (231, 34),
                (248, 39),
                (305, 39),
                (329, 40),
                (346, 41),
                (364, 41),
                (397, 42),
                (453, 42),
                (475, 0),
            ]
        ],
    )
    shell(
        asset,
        "Lengan kaus" + side,
        BLUE,
        upper,
        [
            (y, w, w, x, 0)
            for y, w in [
                (371, 0),
                (373, 54),
                (390, 56),
                (439, 56),
                (458, 54),
                (476, 49),
                (489, 36),
                (498, 19),
                (500, 0),
            ]
        ],
    )
    shell(
        asset,
        "Lengan lis" + side,
        TRIM,
        upper,
        [(y, w, w, x, 0) for y, w in [(365, 0), (367, 55), (372, 57), (389, 57), (391, 55), (392, 0)]],
    )
    # Rollout rig jari v2: telapak lebih lebar + jari chubby terbuka megar
    # di pose netral (mengikuti target ekspektasi user), morph per mesh jari
    # tetap jadi kontrol tekuk tiap jari di showcase.
    oval(asset, "Tangan" + side, SKIN, skin(hand, lower, 244, 42), (x, 221, 0), (57, 50, 38))
    for i, (dx, dz, length, radius) in enumerate(
        [(-46, 14, 54, 19), (-30, 0, 78, 19), (3, 0, 86, 20), (36, 0, 76, 18)]
    ):

        def finger(spread, curl):
            rings = []
            for t in np.linspace(-pi / 2, pi / 2, 15):
                u = (sin(t) + 1) / 2
                r = radius * min(1, cos(t) * 1.32)
                shift = dx * (-0.33 + u * (0.55 + spread)) if i else -u * (16 + spread * 24)
                rings.append(
                    (
                        234 - u * length + curl * u * u * length * 0.55,
                        r,
                        r,
                        x + s * (dx + shift),
                        dz + curl * u * 36,
                    )
                )
            return rings

        shell(
            asset,
            f"Tangan jari{i}{side}",
            SKIN,
            hand,
            finger(0.28, 0),
            n=16,
            morphs={
                "Kepal": finger(-0.23, 1),
                "Buka": finger(0.53, 0),
                "Tunjuk": finger(-0.15, 0 if i == 1 else 0.95),
                "Genggam": finger(-0.18, 0.64),
            },
        )


# Full cheek below a gently tapered forehead. Front surface also carries the expression meshes.
PROFILE = np.array(
    [
        (491, 0, 0, 14),
        (495, 48, 64, 14),
        (505, 91, 104, 13),
        (520, 128, 132, 13),
        (541, 155, 157, 12),
        (570, 178, 176, 9),
        (600, 189, 185, 7),
        (632, 190, 189, 5),
        (660, 185, 189, 4),
        (703, 181, 187, 3),
        (756, 183, 187, 2),
        (799, 180, 182, 1),
        (830, 171, 174, 0),
        (865, 149, 155, 0),
        (900, 111, 122, 0),
        (940, 0, 0, 0),
    ]
)


def front(x, y, lift=0):
    w, d, z = [np.interp(y, PROFILE[:, 0], col) for col in PROFILE.T[1:]]
    return (x, y, z + d * sqrt(max(0, 1 - (x / w) ** 2)) + lift)


def hair(asset):
    # A continuous cap with an asymmetric hairline, dipping behind both ears.
    n = 96
    fringe = [
        (-180, 550),
        (-120, 588),
        (-85, 655),
        (-68, 635),
        (-57, 832),
        (-45, 860),
        (-32, 866),
        (-14, 907),
        (8, 865),
        (33, 893),
        (55, 846),
        (56, 812),
        (70, 637),
        (88, 658),
        (120, 586),
        (180, 550),
    ]
    pts = []
    for u in np.linspace(0, 1, 31):
        for angle in np.linspace(-180, 180, n, endpoint=False):
            a = angle * pi / 180
            lo = np.interp(angle, *zip(*fringe))
            b = np.arcsin((lo - 752) / 237)
            t = b + u * (pi / 2 - b)
            pts.append((226 * sin(a) * cos(t), 752 + 237 * sin(t), -19 + 245 * cos(a) * cos(t)))
    asset.mesh("Rambut", HAIR, "Head", pts, list(grid(31, n, True)))
    # Swept locks taper to rounded tips. Their intersections share the same ink mask.
    locks = [
        ((85, 911, 12), (-22, 1049, 15), (-155, 1030, 13), 73, 115),
        ((126, 913, -10), (74, 1034, -10), (-7, 1071, -10), 57, 106),
        ((134, 896, -20), (192, 962, -15), (172, 1001, -10), 46, 68),
        ((117, 869, 5), (219, 923, 3), (255, 886, 4), 55, 85),
        ((153, 849, 0), (238, 840, -3), (260, 773, -4), 55, 83),
        ((-90, 890, 15), (-202, 958, 7), (-248, 901, 2), 59, 91),
        ((-150, 842, 0), (-229, 864, 5), (-246, 789, 4), 53, 82),
        ((-25, 914, 119), (-120, 894, 130), (-163, 823, 126), 64, 68),
        ((66, 920, 118), (5, 856, 171), (-49, 830, 188), 62, 55),
        ((84, 907, 103), (113, 846, 145), (143, 810, 137), 54, 47),
    ]
    for i, (p, q, r, w, d) in enumerate(locks):
        p, q, r = map(np.array, (p, q, r))
        sections = []
        for u in np.linspace(0, 1, 19):
            c = p * (1 - u) ** 2 + 2 * q * u * (1 - u) + r * u * u
            v = (q - p) * (1 - u) + (r - q) * u
            normal = np.array([-v[1], v[0], 0])
            normal /= np.linalg.norm(normal)
            radius = (1 - u) ** 0.56
            for t in np.linspace(0, 2 * pi, 28, endpoint=False):
                sections.append(c + radius * (normal * w * sin(t) + np.array([0, 0, d * cos(t)])))
        asset.mesh(f"Jambul{i}", HAIR, "Head", sections, list(grid(19, 28, True)))


def stroke(asset, name, color, path, width, project=front, shapes=None):
    def surface(curve):
        pts = []
        for t in np.linspace(0, 1, 28):
            x, y = curve(t)
            dx, dy = np.subtract(curve(t + 0.001), curve(t - 0.001))
            r = width * min(1, 0.28 + sin(pi * t) * 3) / np.hypot(dx, dy)
            for s in [-1, 1]:
                pts.append(project(x + s * dy * r, y - s * dx * r, 6))
        return pts

    asset.mesh(
        name,
        color,
        "Head",
        surface(path),
        list(grid(28, 2)),
        {k: surface(p) for k, p in (shapes or {}).items()},
    )


def head(asset):
    shell(asset, "Kepala", SKIN, "Head", [(y, w, d, 0, z) for y, w, d, z in PROFILE], n=96)
    hair(asset)
    for s, side in SIDES:
        oval(asset, "Telinga" + side, SKIN, "Head", (s * 190, 635, 57), (50, 60, 43))

        def ear(x, y, lift):
            return (
                s * x,
                y,
                57 + 43 * sqrt(max(0, 1 - ((x - 190) / 50) ** 2 - ((y - 635) / 60) ** 2)) + lift,
            )

        def profile_ear(x, y, lift):
            return (
                s * (190 + 50 * sqrt(max(0, 1 - ((x - 57) / 43) ** 2 - ((y - 635) / 60) ** 2)) + 2),
                y,
                x,
            )

        stroke(
            asset,
            "Daun" + side,
            INK,
            lambda t: (54 + 20 * cos(1.2 + 3.9 * t), 635 + 30 * sin(1.2 + 3.9 * t)),
            2.7,
            profile_ear,
        )
        stroke(
            asset,
            "Lipatan" + side,
            INK,
            lambda t: (213 + 18 * cos(2.8 * t + 0.5), 630 + 27 * sin(2.8 * t + 0.5)),
            2.8,
            ear,
        )
        stroke(asset, "Lekuk" + side, INK, lambda t: (195 + 15 * sin(2.5 * t), 636 - 29 * t), 2.6, ear)

        def brow(h, tilt):
            return lambda t: (s * (43 + 66 * t), h + 14 * sin(pi * t) + tilt * (t - 0.5))

        stroke(
            asset,
            "Alis" + side,
            BROW,
            brow(799, -7),
            4,
            shapes={"Angry": brow(760, 44), "Worry": brow(800, -39), "Happy": brow(812, -8)},
        )
        eye(asset, s, side)
    oval(asset, "Hidung", SKIN, "Head", (0, 641, 189), (17, 15, 18))
    stroke(
        asset,
        "Lengkung",
        BROW,
        lambda t: (-17 * cos(t * 2.2), 639 + 13 * sin(t * 2.2)),
        2.9,
        lambda x, y, z: (x, y, 191 + 18 * sqrt(max(0, 1 - (x / 17) ** 2 - ((y - 641) / 15) ** 2)) + 2),
    )
    mouth(asset)


def patch(asset, name, col, fn, shapes=None, cols=32, rows=9):
    def surface(f):
        return [
            f(sin(t), cos(t), v)
            for v in np.linspace(-1, 1, rows)
            for t in np.linspace(-pi / 2, pi / 2, cols)
        ]

    asset.mesh(
        name,
        col,
        "Head",
        surface(fn),
        list(grid(rows, cols)),
        {k: surface(p) for k, p in (shapes or {}).items()},
    )


def eye(asset, s, side):
    # Identical parameterization across line, sclera and pupil keeps the ink at closure.
    for part, col, w, h, lift in [
        ("Tepi", "150f14", 60, 80, 3),
        ("Putih", "ffffff", 54, 74, 6),
        ("Pupil", "09080d", 20, 32, 9),
    ]:
        pupil = part == "Pupil"

        def contour(openness=1, arc=0, dx=0, dy=0, profile=0):
            def vertex(u, r, v):
                x = s * (79 - (13 if pupil else 0)) + w * u + dx
                y = (
                    696
                    + dy
                    + arc * (1 - u * u)
                    + (h * openness + (1 - openness) * (7 if part == "Tepi" else 0)) * r * v
                )
                # Wrap the visible eye around the temple in profile.
                x += s * profile * (26 - 5 * s * u)
                return front(x, y, lift)

            return vertex

        shapes = {
            "SmileLid": contour(0, 19),
            "Blink": contour(0, -10),
            "Squint": contour(0.55, 5),
            "Profile": contour(profile=1),
        }
        if pupil:
            shapes.update(
                LookLeft=contour(dx=-16),
                LookRight=contour(dx=16),
                LookUp=contour(dy=22),
                LookDown=contour(dy=-22),
            )
        patch(asset, part + side, col, contour(), shapes, rows=17)

    def blush(w, h):
        return lambda u, r, v: front(s * 126 + w * u, 605 + h * r * v, 6)

    patch(asset, "Blush" + side, BLUSH, blush(41, 22), {"Flush": blush(53, 31)})

    def tear(length):
        return lambda u, r, v: front(s * (93 + 9 * u), 659 + length * (v * r - 1), 11)

    patch(asset, "AirMata" + side, "80d6fa", tear(0), {"Tears": tear(51)})


# Width, opening, corner lift, asymmetry, visible upper teeth, tongue.
MOUTH = {
    "Jaw Mid": (40, 30, 3, 0, 0, 0.25),
    "Jaw Open": (42, 62, 2, 0, 0, 0.28),
    "Mouth A": (45, 54, 5, 0, 0.08, 0.37),
    "Mouth I": (54, 15, 7, 0, 0.67, 0),
    "Mouth U": (17, 23, -1, 0, 0, 0.08),
    "Mouth E": (49, 31, 4, 0, 0.26, 0.2),
    "Mouth O": (27, 46, -4, 0, 0, 0.15),
    "Mouth MBP": (35, 0, 0, 0, 0, 0),
    "Mouth FV": (40, 11, -2, 0, 0.85, 0),
    "Mouth SZ": (45, 10, 2, 0, 0.95, 0),
    "Mouth L": (35, 26, 3, 0, 0.12, 0.78),
    "Mouth TD": (39, 18, 0, 0, 0.24, 0.53),
    "Smile": (45, 3, 16, 0, 0, 0),
    "Grin": (59, 34, 16, 0, 0.82, 0),
    "Laugh": (60, 68, 16, 0, 0.04, 0.44),
    "Frown": (37, 1, -15, 0, 0, 0),
    "Quiver": (38, 35, -18, 0, 0, 0.32),
    "Snarl": (49, 26, -12, 5, 0.93, 0),
    "Smirk.L": (35, 2, 9, 10, 0, 0),
    "Smirk.R": (35, 2, 9, -10, 0, 0),
}


def mouth(asset):
    for part, color, z in [
        ("Garis", INK, 5),
        ("Dalam", "391d25", 7),
        ("Gigi", WHITE, 9),
        ("Lidah", "de7376", 10),
    ]:

        def contour(w, h, lift, tilt, teeth, tongue):
            def vertex(u, r, v):
                x = u * (w + (4 if part == "Garis" else 0))
                y = 564 + lift * u * u + tilt * u - h * 0.24
                lo, hi = -h * 0.5, h * 0.5
                if part == "Garis":
                    lo -= 4
                    hi += 4
                if part == "Gigi":
                    lo = hi - teeth * h
                if part == "Lidah":
                    hi = lo + tongue * h * r
                return front(x, y + r * (lo + (hi - lo) * (v + 1) / 2), z)

            return vertex

        patch(
            asset,
            "Mulut" + part,
            color,
            contour(43, 31, 12, 0, 0, 0.39),
            {k: contour(*p) for k, p in MOUTH.items()},
        )
