"""Naoki r11. Morph koreksi di atas Draco v2, lalu lukis warna cel dalam pose bind."""

import numpy as np

if __package__:
    from .naoki_extras import HOODIE_BLUE, TRIM_YELLOW, ZIP_DARK
else:
    from naoki_extras import HOODIE_BLUE, TRIM_YELLOW, ZIP_DARK

SKIN = (249, 215, 184)  # #F9D7B8 r7: tengah antara #FCE4D6 (terlalu putih) dan #F4C7A1 (terlalu coklat)
PEACH = (240, 190, 152)  # #F0BE98 bayangan kulit proporsional r7
SKIN_SHADE = (247, 209, 176)  # bayangan dahi lembut r7, anti belang
HOODIE_PALE = (187, 222, 251)
BLUE_SHADE = (73, 152, 218)
GOLD_SHADE = (239, 168, 58)
GOLD_INK = (155, 96, 43)
SEAM = (62, 118, 164)
HEAD = "Naoki • kepala dan telinga"
JACKET = "Naoki • jaket"
HANDS = "Naoki • tangan"


def face_delta(name, points):
    """Dagu membulat di bawah pipi. Mata, tinta dan kelopak berbagi pusat oval."""
    x, y, z = points.T
    delta = np.zeros_like(points)
    if name == HEAD:
        lower = np.clip((1.205 - y) / .205, 0, 1)
        lower = lower**2 * (3 - 2 * lower)
        # Sisakan bibir dan bagian belakang leher pada sambungan aslinya.
        jaw = lower * np.clip((z + .25) / .21, 0, 1) * np.clip((abs(x) - .04) / .22, 0, 1)
        # r8: dagu masih terlalu besar -> rahang bawah dipersempit lagi dan
        # diangkat, pipi chubby di atasnya tetap.
        delta[:, 0] = -.42 * x * jaw
        delta[:, 1] = .026 * jaw
        # Ratakan ujung di tengah bawah dagu pada sambungan leher.
        delta[:, 1] += np.maximum(1.052 - y, 0) * np.clip((z - .02) / .09, 0, 1)
        # r9: kuping kurang naik -> angkat tonjolan telinga (|x| besar, pita
        # y pipi-mata) sejajar mata ala referensi; kepala/pipi tidak ikut.
        ear_side = np.clip((np.abs(x) - .355) / .07, 0, 1)
        ear_band = np.clip((y - 1.06) / .10, 0, 1) * np.clip((1.50 - y) / .12, 0, 1)
        ear = ear_side**2 * (3 - 2 * ear_side) * ear_band
        delta[:, 1] += .058 * ear
        # r12 referensi crop user: muka bulat lebar pipi chubby penuh,
        # kuping bulat menonjol keluar sejajar mata-hidung.
        cheek = (np.clip((np.abs(x) - .16) / .20, 0, 1)
                 * np.clip((y - 1.02) / .12, 0, 1) * np.clip((1.42 - y) / .14, 0, 1)
                 * np.clip((z + .22) / .24, 0, 1))
        delta[:, 0] += .045 * x * cheek
        delta[:, 0] += .065 * np.sign(x) * ear
        delta[:, 1] += .28 * (y - 1.30) * ear
        delta[:, 2] += .16 * (z + .03) * ear
    elif name == "Naoki \u2022 rambut":
        # r6: angkat rambut sisi (sideburn) agar batas pipi chubby terbaca.
        side = np.clip((np.abs(x) - .27) / .16, 0, 1)
        low = np.clip((1.52 - y) / .46, 0, 1)
        front = np.clip((z + .18) / .25, 0, 1)
        lift = side**2 * (3 - 2 * side) * low * front
        delta[:, 1] = .23 * lift
        delta[:, 0] = .07 * np.sign(x) * lift
        # r11 mullet: sisi kanan-kiri lebih tipis/pendek rapi (ditarik masuk
        # ke kepala + tepi bawah sisi diangkat di atas kuping), belakang
        # lebih panjang menjuntai. Poni/atas dan wajah tidak diubah.
        thin = np.clip((np.abs(x) - .30) / .14, 0, 1)
        thin = thin**2 * (3 - 2 * thin)
        thin *= np.clip((1.80 - y) / .45, 0, 1) * np.clip((z + .32) / .30, 0, 1)
        delta[:, 0] -= .060 * np.sign(x) * thin
        delta[:, 1] += .11 * thin * np.clip((1.58 - y) / .38, 0, 1)
        back = np.clip((-.16 - z) / .22, 0, 1) * np.clip((1.52 - y) / .42, 0, 1)
        # Tengah belakang paling panjang, ujung bergelombang khas mullet.
        taper = (1 - .38 * np.clip(np.abs(x) / .42, 0, 1)) * (.88 + .12 * np.cos(x * 34))
        delta[:, 1] -= .22 * back * taper
        delta[:, 2] -= .035 * back
    else:
        side = 1 if name.endswith(".L") else -1
        dx = x - side * .183
        # r8: mata bakpao ala referensi - lebih bulat lebar, tidak lonjong
        # vertikal (rasio tinggi:lebar r7 1,25 -> ~1,01). Pusat dan posisi
        # naik r6 dipertahankan.
        delta[:, 0] = .05 * dx
        delta[:, 1] = -.05 * (y - 1.311) + .049
        # Kurangi pula kemiringan bidang supaya tepi luar tidak tertelan pipi.
        delta[:, 2] = .065 * side * dx + .002
    return delta


def shape_face(doc, app, geo):
    for mesh in doc["meshes"]:
        name = mesh["name"]
        if name != HEAD and name != "Naoki \u2022 rambut" and not name.startswith(("Mata.", "Kelopak.", "Alis.")):
            continue
        mesh.setdefault("extras", {}).setdefault("targetNames", []).append(
            "Dagu bulat" if name == HEAD else
            "Rambut mullet" if name == "Naoki \u2022 rambut" else "Mata oval naik")
        mesh.setdefault("weights", []).append(1)
        for prim, src in zip(mesh["primitives"], geo[name]):
            pos = np.array(src["pos"]).reshape(-1, 3)
            delta = face_delta(name, pos)
            prim.setdefault("targets", []).append({"POSITION": app.floats(delta, "VEC3", 34962)})
            # Proyeksi blush, garis terpejam dan air mata harus mengikuti pipi baru.
            src["pos"] = (pos + delta).ravel()


def cel_colors(part, group, points):
    """Warna per titik permukaan. Setiap bahan punya satu tingkat bayangan."""
    x, y, z = points.T
    u = abs(x)
    rgb = np.empty((len(x), 3), dtype=np.uint8)
    if part == HEAD:
        rgb[:] = SKIN
        # Siluet poni v2 bergeser sedikit ke bawah untuk bayangan di dahi.
        fringe = np.interp(x,
            [-.39, -.34, -.323, -.287, -.243, -.164, -.153, -.034, .035, .051,
             .116, .196, .207, .344, .35, .395],
            [1.39, 1.48, 1.563, 1.54, 1.601, 1.679, 1.597, 1.738, 1.594, 1.68,
             1.606, 1.543, 1.593, 1.49, 1.58, 1.401])
        jaw = 1.056 + .57 * x**2 + .014 * x + .16 * np.maximum(.17 - z, 0)
        ear = (z < -.078) & (u > .389) & (y < 1.3)
        rgb[(y < jaw) | ear] = PEACH
        rgb[(y > fringe) & (z > .075)] = SKIN_SHADE
        # r10: garis dalam kuping tegas cokelat tua ala gambar 2D referensi.
        # Elips di bidang (y,z) pada permukaan samping kuping; isi dalamnya
        # peach lebih dalam agar kuping terbaca berlapis, bukan bidang polos.
        ear_r = np.sqrt(((y - 1.335) / .082) ** 2 + ((z + .052) / .072) ** 2)
        ear_zone = (u > .388) & (z < .05) & (y > 1.18) & (y < 1.50)
        rgb[ear_zone & (ear_r < .78)] = (238, 183, 143)
        rgb[ear_zone & (np.abs(ear_r - .88) < .17)] = (74, 47, 36)
    elif part == HANDS:
        rgb[:] = SKIN
        rgb[(y > .55 + .28 * (u - .47)) | (z < -.114)] = PEACH
    elif group == 0:  # depan dan belakang badan
        rgb[:] = HOODIE_BLUE
        edge = .34 - .67 * (y - .65)**2
        side = u > edge
        sleeve_seam = (abs(u - edge) < .006) & (y < .881)
        hood = (z < -.10) & (y > .694 + 1.57 * x**2) & (u < .32)
        collar = (z > -.10) & (y > .913 + .46 * x**2)
        rgb[side | hood | collar] = BLUE_SHADE
        rgb[sleeve_seam] = ZIP_DARK
        belly = np.hypot(x, y - .544)
        rgb[(z > .12) & (belly < .231)] = HOODIE_PALE
        rgb[(z > .12) & (abs(belly - .231) < .005)] = SEAM
        hem = y - .023 * x**2 - .025 * (.31 - z)
        rgb[abs(hem - .563) < .005] = SEAM
        rgb[hem < .542] = ZIP_DARK
        rgb[(z > .10) & (abs(x) < .019)] = ZIP_DARK
        rgb[(z > .10) & (abs(x) < .007)] = SEAM
        rgb[(z > -.1) & (abs(y - .954 - .28 * x**2) < .009)] = ZIP_DARK
    elif group == 1:  # kerah dan tarikan resleting v2
        rgb[:] = TRIM_YELLOW
        rgb[y > 1.005 + .25 * x**2] = GOLD_SHADE
        rgb[y < .974 + .24 * x**2] = ZIP_DARK
        rgb[(z > 0) & (abs(u - .92 * (y - .951)) < .009)] = ZIP_DARK
        rgb[(u < .032) & (y < .957)] = ZIP_DARK
    else:  # lengan dan manset, sepanjang sumbu miring lengan
        rgb[:] = HOODIE_BLUE
        inside = u < .416 - .42 * (y - .64)
        rgb[inside | (z < -.147)] = BLUE_SHADE
        # Biarkan garis sambungan pada badan agar siku terangkat tetap bersih.
        cuff = y - .37 * (u - .45)
        rgb[cuff < .647] = TRIM_YELLOW
        rgb[(cuff < .647) & inside] = GOLD_SHADE
        rgb[(abs(cuff - .647) < .007) | (cuff < .588)] = GOLD_INK
    return rgb


def paint_atlas(part, primitives, size):
    """Interpolasi posisi bind pada tiap texel UV. Perluas tinta di tepi pulau untuk mipmap."""
    atlas = np.empty((size, size, 3), dtype=np.uint8)
    atlas[:] = HOODIE_BLUE if part == JACKET else SKIN
    distance = np.full((size, size), -np.inf, dtype=np.float32)
    for group, prim in enumerate(primitives):
        pos = np.asarray(prim["pos"]).reshape(-1, 3)
        uv = np.asarray(prim["uv"]).reshape(-1, 2) * size - .5
        for tri in np.asarray(prim["idx"]).reshape(-1, 3):
            corners = uv[tri]
            a, b, c = corners
            ab, ac = b - a, c - a
            det = ab[0] * ac[1] - ab[1] * ac[0]
            if abs(det) < 1e-7:
                continue
            x0, y0 = np.maximum(0, np.floor(corners.min(0)).astype(int) - 4)
            x1, y1 = np.minimum(size, np.ceil(corners.max(0)).astype(int) + 5)
            yy, xx = np.mgrid[y0:y1, x0:x1]
            s = ((xx - a[0]) * ac[1] - (yy - a[1]) * ac[0]) / det
            t = ((yy - a[1]) * ab[0] - (xx - a[0]) * ab[1]) / det
            bary = np.stack((1 - s - t, s, t), axis=-1)
            # Prioritaskan segitiga yang memuat piksel, baru tepi terdekat.
            edges = np.linalg.norm([b - c, ac, ab], axis=1)
            depth = (bary * (abs(det) / edges)).min(axis=-1)
            take = (depth >= -4) & (depth > distance[yy, xx])
            weights = np.maximum(bary[take], 0)
            points = (weights / weights.sum(axis=1, keepdims=True)) @ pos[tri]
            distance[yy[take], xx[take]] = depth[take]
            atlas[yy[take], xx[take]] = cel_colors(part, group, points)
    return atlas


def shadow_distance(part, points):
    """Jarak bertanda ke batas bayangan pada mesh tanpa UV. Nilai positif gelap."""
    x, y, z = points.T
    if part == "Naoki • popok":
        return np.maximum.reduce([.285 + 1.94 * x**2 - y, y - .477, abs(x) - .288])
    # Bayangan popok di paha, sisi dalam betis dan tumit.
    ankle = .14 - .22 * np.maximum(0, y - .15)
    thigh = .377 - 4.7 * (abs(x) - .253)**2
    return np.maximum.reduce([ankle - abs(x), y - thigh, -.117 - .13 * y - z, .014 - y])
