"""Geometri tambahan Naoki v2 Flat (revisi r3): blush, tudung, resleting, perekat, air mata.

Semua mesh baru ditempel ke rig yang sudah ada (JOINTS_0/WEIGHTS_0 diinterpolasi
pada segitiga permukaan atau ditambatkan ke Chest) sehingga ikut 76 klip + Dance tanpa mengubah satu pun
bufferView geometri v2. Decal diproyeksikan dengan sinar ke permukaan v2 hasil
dekode Draco (`draco_dump.cjs`, butuh `node`), jadi pas mengikuti pipi/dada/popok.

Nama mesh mengikuti `resolveHaloMeshRole` (rig-gambar/engine/three_2d_stage.js):
- `Naoki • tudung` -> bagian berkontur (id 0.65) agar tepi tudung bergaris tegas.
- `Blush.*`, `Air mata*.*`, `Resleting*`, `Perekat popok biru*.*` -> overlay datar.
"""

import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent

# palet (turnaround user 16:10) ------------------------------------------------
BLUSH = (0xFF, 0xA8, 0x9E)  # r9: blush lebih tipis/lembut dari #FF8A80
TRIM_YELLOW = (0xFF, 0xD5, 0x4F)
HOODIE_BLUE = (0x64, 0xB5, 0xF6)
TAB_EDGE = (0x2F, 0x6F, 0xB3)  # tepi perekat biru lebih tua
ZIP_DARK = (0x2E, 0x5C, 0x8E)  # resleting biru tua
TEAR_FILL = (0xB3, 0xE5, 0xFC)  # air mata biru muda flat
TEAR_EDGE = (0x4F, 0xA8, 0xE8)
BOLT = (0xFF, 0xD5, 0x4F)  # r11 petir kuning terang kontras di rambut gelap
BOLT_EDGE = (0x2D, 0x23, 0x22)  # tepi petir cokelat tua tegas ala 2D
DIMPLE = (0xA5, 0x66, 0x3F)  # r11 lesung pipit cokelat lembut


def srgb_to_linear(c):
    v = c / 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def make_material(name, srgb):
    return {
        "doubleSided": True,
        "emissiveFactor": [round(srgb_to_linear(c), 6) for c in srgb],
        "name": name,
        "pbrMetallicRoughness": {"baseColorFactor": [0, 0, 0, 1]},
    }


# --- permukaan v2 (dekode Draco lewat node) -----------------------------------


def load_geometry(src_glb):
    with tempfile.TemporaryDirectory(prefix="naoki-geo-") as tmp:
        out = Path(tmp) / "geo.json"
        subprocess.run(
            ["node", str(HERE / "draco_dump.cjs"), str(src_glb), str(out)],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        return json.loads(out.read_text())["meshes"]


class Surface:
    """Segitiga + bobot kulit gabungan dari beberapa mesh v2."""

    def __init__(self, geo, names):
        pos, tris, joints, weights = [], [], [], []
        base = 0
        for name in names:
            for prim in geo[name]:
                p = np.array(prim["pos"], dtype=np.float64).reshape(-1, 3)
                pos.append(p)
                tris.append(np.array(prim["idx"], dtype=np.int64).reshape(-1, 3) + base)
                joints.append(np.array(prim["j"], dtype=np.float64).reshape(-1, 4))
                weights.append(np.array(prim["w"], dtype=np.float64).reshape(-1, 4))
                base += len(p)
        self.pos = np.vstack(pos)
        self.tris = np.vstack(tris)
        self.joints = np.vstack(joints).astype(np.int64)
        self.weights = np.vstack(weights)

    def cast(self, origins, direction):
        """Sinar sejajar `direction`; kembalikan titik, sendi, bobot, valid."""
        d = np.asarray(direction, dtype=np.float64)
        d = d / np.linalg.norm(d)
        a = self.pos[self.tris[:, 0]]
        e1 = self.pos[self.tris[:, 1]] - a
        e2 = self.pos[self.tris[:, 2]] - a
        h = np.cross(d, e2)  # (T,3)
        det = (e1 * h).sum(axis=1)
        ok_t = np.abs(det) > 1e-12
        inv = np.zeros_like(det)
        inv[ok_t] = 1.0 / det[ok_t]
        pts = np.full((len(origins), 3), np.nan)
        joints = np.zeros((len(origins), 4), dtype=np.uint8)
        weights = np.zeros((len(origins), 4))
        for i, o in enumerate(origins):
            s = o - a
            u = (s * h).sum(axis=1) * inv
            q = np.cross(s, e1)
            v = (q * d).sum(axis=1) * inv
            t = (q * e2).sum(axis=1) * inv
            hit = ok_t & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > 0)
            if not hit.any():
                continue
            idx = np.flatnonzero(hit)
            k = idx[np.argmin(t[idx])]
            pts[i] = o + d * t[k]
            # Interpolasi barycentric mencegah patahan resleting saat badan menekuk.
            tri = self.tris[k]
            bary = np.array([1 - u[k] - v[k], u[k], v[k]]).clip(0, 1)
            totals = np.bincount(self.joints[tri].ravel(),
                                 (bary[:, None] * self.weights[tri]).ravel(), minlength=4)
            top = totals.argsort()[::-1][:4]
            joints[i] = np.where(totals[top] > 0, top, 0)
            weights[i] = totals[top]
        return pts, joints, weights, ~np.isnan(pts[:, 0])


# --- bentuk datar (xy) ---------------------------------------------------------


def disc_xy(cx, cy, radius_fn, rings=4, segs=28):
    """Cakram dengan radius_fn(theta) -> (rx, ry)."""
    verts = [(cx, cy)]
    for r in range(1, rings + 1):
        f = r / rings
        for s in range(segs):
            th = 2 * np.pi * s / segs
            rx, ry = radius_fn(th)
            verts.append((cx + rx * f * np.cos(th), cy + ry * f * np.sin(th)))
    tris = []
    for s in range(segs):
        tris.append((0, 1 + s, 1 + (s + 1) % segs))
    for r in range(1, rings):
        a0, b0 = 1 + (r - 1) * segs, 1 + r * segs
        for s in range(segs):
            s2 = (s + 1) % segs
            tris.append((a0 + s, b0 + s, b0 + s2))
            tris.append((a0 + s, b0 + s2, a0 + s2))
    return np.array(verts), np.array(tris)


def ellipse_fn(rx, ry):
    return lambda th: (rx, ry)


def rounded_rect_fn(hw, hh, power=4.0):
    """Radius persegi-bulat (superelips) per sudut."""

    def fn(th):
        c, s = abs(np.cos(th)), abs(np.sin(th))
        k = (c / hw) ** power + (s / hh) ** power
        r = k ** (-1.0 / power)
        return (r, r)

    return fn


def grid_xy(x0, x1, y0, y1, nx, ny):
    xs = np.linspace(x0, x1, nx + 1)
    ys = np.linspace(y0, y1, ny + 1)
    verts = [(x, y) for y in ys for x in xs]
    tris = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            b, c, d = a + 1, a + nx + 1, a + nx + 2
            tris += [(a, b, d), (a, d, c)]
    return np.array(verts), np.array(tris)


def tear_xy(side, inset):
    """Jejak tipis dari kelopak yang berakhir dengan tetes membulat di pipi."""
    xy, tris = grid_xy(-1, 1, 0, 1, 6, 24)
    x, t = xy.T
    radius = np.interp(t, [0, .10, .52, .73, .84, .92, .98, 1],
                       [.024, .023, .017, .028, .032, .028, .016, .004])
    return np.column_stack((side * (.206 + .004 * t) + x * radius * (1 - inset),
                            1.338 - .172 * t - inset * .027 * (1 - 2 * t))), tris


def bolt_zy(side, scale=1.0):
    """Petir di bidang (z, y) sisi rambut; dicerminkan agar simetris.

    Grid halus di kotak petir, segitiga yang pusatnya di dalam poligon
    petir dipertahankan sehingga decal mengikuti lengkung rambut.
    """
    poly = np.array([(0.075, 0.175), (-0.065, -0.005), (-0.005, -0.005),
                     (-0.055, -0.175), (0.085, 0.015), (0.015, 0.015)])
    poly = poly * scale * 1.12  # r11 iterasi: petir lebih besar terbaca dari depan
    poly[:, 0] *= side  # cermin depan-belakang per sisi
    center = np.array([0.09, 1.68])  # agak ke depan agar terbaca dari depan+profil
    zy, tris = grid_xy(-0.105, 0.105, -0.205, 0.205, 30, 44)
    # titik-di-poligon (ray casting) untuk pusat tiap segitiga
    cents = zy[tris].mean(axis=1)
    inside = np.zeros(len(cents), dtype=bool)
    px, py = poly[:, 0], poly[:, 1]
    for i in range(len(poly)):
        x1, y1 = px[i], py[i]
        x2, y2 = px[(i + 1) % len(poly)], py[(i + 1) % len(poly)]
        crosses = ((y1 > cents[:, 1]) != (y2 > cents[:, 1])) & \
            (cents[:, 0] < (x2 - x1) * (cents[:, 1] - y1) / (y2 - y1) + x1)
        inside ^= crosses
    return zy + center, tris[inside]


# --- penyusun mesh ---------------------------------------------------------------


class ExtraBuilder:
    def __init__(self, doc, app):
        self.doc, self.app = doc, app
        self.report = []

    def material(self, name, srgb):
        mats = self.doc["materials"]
        for i, m in enumerate(mats):
            if m["name"] == name:
                return i
        mats.append(make_material(name, srgb))
        return len(mats) - 1

    def _accessor(self, array, comp, kind, target, minmax=False):
        arr = np.ascontiguousarray(array)
        view = self.app.bytes_(arr.tobytes())
        self.doc["bufferViews"][view]["target"] = target
        acc = dict(
            bufferView=view,
            count=int(arr.shape[0]),
            type=kind,
            componentType=comp,
        )
        if minmax:
            acc["min"] = arr.min(axis=0).astype(float).tolist()
            acc["max"] = arr.max(axis=0).astype(float).tolist()
        self.doc["accessors"].append(acc)
        return len(self.doc["accessors"]) - 1

    def add_mesh(self, name, material, verts, tris, joints, weights):
        verts = np.asarray(verts, dtype="<f4")
        tris = np.asarray(tris)
        used = np.unique(tris.reshape(-1))
        remap = np.full(len(verts), -1, dtype=np.int64)
        remap[used] = np.arange(len(used))
        verts = verts[used]
        joints = np.asarray(joints)[used].astype(np.uint8)
        weights = np.asarray(weights)[used].astype("<f4")
        weights = weights / np.maximum(weights.sum(axis=1, keepdims=True), 1e-9)
        idx = remap[tris].reshape(-1).astype("<u2")
        assert len(verts) < 65535
        attrs = dict(
            POSITION=self._accessor(verts, 5126, "VEC3", 34962, minmax=True),
            JOINTS_0=self._accessor(joints, 5121, "VEC4", 34962),
            WEIGHTS_0=self._accessor(weights, 5126, "VEC4", 34962),
        )
        idx_acc = self._accessor(idx.reshape(-1, 1), 5123, "SCALAR", 34963)
        self.doc["meshes"].append(
            dict(
                name=name,
                primitives=[dict(attributes=attrs, indices=idx_acc, material=material, mode=4)],
            )
        )
        self.doc["nodes"].append(dict(name=name, mesh=len(self.doc["meshes"]) - 1, skin=0))
        self.doc["scenes"][0]["nodes"].append(len(self.doc["nodes"]) - 1)
        self.report.append((name, len(verts), len(tris)))

    def decal(self, name, mat_name, srgb, surf, xy, tris, lift):
        """Proyeksikan ke muka mesh. Offset Z menjaga kontur antar lapisan."""
        origins = np.column_stack((xy, np.full(len(xy), 3.0)))
        pts, joints, weights, ok = surf.cast(origins, (0, 0, -1))
        keep = ok[tris].all(axis=1)
        if not keep.any():
            raise RuntimeError(f"decal {name}: tidak ada vertex yang kena permukaan")
        pts[:, 2] += lift
        self.add_mesh(name, self.material(mat_name, srgb), pts, tris[keep], joints, weights)

    def decal_side(self, name, mat_name, srgb, surf, zy, tris, side, lift):
        """Proyeksikan menyamping (sumbu x) ke permukaan sisi rambut.

        zy = titik (z, y); sinar datang dari luar sisi `side` (+1/-1).
        """
        origins = np.column_stack((np.full(len(zy), side * 3.0), zy[:, 1], zy[:, 0]))
        pts, joints, weights, ok = surf.cast(origins, (-side, 0, 0))
        ok &= pts[:, 0] * side > 0.28  # hanya permukaan sisi luar rambut
        keep = ok[tris].all(axis=1)
        if not keep.any():
            raise RuntimeError(f"decal {name}: tidak ada vertex yang kena permukaan")
        pts[:, 0] += side * lift
        self.add_mesh(name, self.material(mat_name, srgb), pts, tris[keep], joints, weights)

    def hood(self):
        """Cangkang melengkung di punggung, lipatan dan tepian ikut tulang dada."""
        chest = next(i for i, node in enumerate(self.doc["skins"][0]["joints"])
                     if self.doc["nodes"][node]["name"] == "Chest")

        def panel(name, color, span, start, end, offset):
            xy, tris = grid_xy(-span, span, 0, 1, 40, 16)
            phi, t = xy.T
            s = start + (end - start) * t
            # Leher lebih sempit, sisi bawah kembali masuk ke dalam jaket.
            a = np.sin(phi)
            width = np.interp(s, [0, .2, .48, .78, 1], [.19, .295, .325, .313, .268])
            depth = np.interp(s, [0, .18, .40, .64, .82, 1], [.24, .39, .421, .438, .405, .286])
            y = 1.057 - (.318 - .152 * a**2) * s
            verts = np.column_stack((width * a, y, -.092 - (depth - .092 + offset) * np.cos(phi)))
            joints = np.zeros((len(verts), 4), dtype=np.uint8)
            joints[:, 0] = chest
            weights = np.zeros_like(joints, dtype=float)
            weights[:, 0] = 1
            self.add_mesh(name, self.material(name, color), verts, tris, joints, weights)

        panel("Naoki • tudung", TRIM_YELLOW, 1.53, 0, 1, 0)
        panel("Lipatan tudung", (213, 141, 48), .82, .388, .437, .006)
        panel("Tepi tudung", (246, 178, 55), 1.49, .845, 1, .004)
        panel("Jahitan tudung", ZIP_DARK, 1.51, .957, 1, .008)


def build_extras(doc, app, geo):
    b = ExtraBuilder(doc, app)

    head = Surface(geo, ["Naoki • kepala dan telinga"])
    hair = Surface(geo, ["Naoki • rambut"])  # posisi hasil morph mullet r11
    jacket = Surface(geo, ["Naoki • jaket"])
    diaper = Surface(geo, ["Naoki • popok"])

    # tudung di punggung
    b.hood()

    # blush dua sisi di pipi; r9: lebih kecil/tipis dan naik mendekati
    # bawah mata ala referensi (pusat 1.157 -> 1.198)
    for side, sx in (("L", 1.0), ("R", -1.0)):
        xy, tris = disc_xy(sx * 0.231, 1.198, ellipse_fn(0.050, 0.029), rings=4, segs=28)
        b.decal(f"Blush.{side}", "Blush", BLUSH, head, xy, tris, 0.006)

    # r8 ala referensi turnaround: TANPA bulu mata menjulur; lingkaran atas
    # mata bakpao dibuat agak tebal (garis kelopak atas tegas mengikuti oval).
    # Pusat mata: x=+-.183, y~1.360, setengah lebar ~.108, puncak oval ~1.463.
    for side, sx in (("L", 1.0), ("R", -1.0)):
        xy, tris = grid_xy(-1, 1, -1, 1, 36, 2)
        u, v = xy.T
        arc = 1.362 + .101 * np.sqrt(np.maximum(0.0, 1 - u**2))
        stroke = .0155 * np.sqrt(np.maximum(0.0, 1 - .82 * u**2))
        path = np.column_stack((sx * (.183 + .112 * u), arc + v * stroke))
        b.decal(f"Garis kelopak atas.{side}", "Garis kelopak atas", (45, 35, 34), head, path, tris, .036)

    # Garis terpejam menggantikan mata oval hanya pada puncak emosi.
    for side, sx in (("L", 1.0), ("R", -1.0)):
        for label, bend in (("tawa", .037), ("tangis", -.027)):
            xy, tris = grid_xy(-1, 1, -1, 1, 24, 2)
            u, v = xy.T
            arc = 1.360 + bend * (1 - u**2)
            stroke = .010 * np.sqrt(1 - .96 * u**2)
            path = np.column_stack((sx * (.182 + .098 * u), arc + v * stroke))
            name = f"Garis {label}"
            b.decal(f"{name}.{side}", name, (56, 32, 28), head, path, tris, .009)

    # Air mata hanya saat menangis. Kilau dan garis tepi mengikuti kulit pipi.
    for side, sx in (("L", 1.0), ("R", -1.0)):
        xy, tris = tear_xy(sx, 0)
        b.decal(f"Air mata tepi.{side}", "Air mata tepi", TEAR_EDGE, head, xy, tris, 0.013)
        xy, tris = tear_xy(sx, .27)
        b.decal(f"Air mata.{side}", "Air mata", TEAR_FILL, head, xy, tris, 0.018)
        xy, tris = disc_xy(sx * .206, 1.149, ellipse_fn(.008, .012), rings=2, segs=16)
        b.decal(f"Air mata kilau.{side}", "Air mata kilau", (255, 255, 255), head, xy, tris, .022)

    # r11: tanda petir kuning bertepi gelap di rambut sisi kanan dan kiri,
    # di atas kuping yang sudah naik; terbaca dari depan dan profil.
    for side, sx in (("L", 1.0), ("R", -1.0)):
        zy, tris = bolt_zy(sx, scale=1.22)
        b.decal_side(f"Petir rambut tepi.{side}", "Petir rambut tepi", BOLT_EDGE,
                     hair, zy, tris, sx, 0.004)
        zy, tris = bolt_zy(sx, scale=1.0)
        b.decal_side(f"Petir rambut.{side}", "Petir rambut", BOLT,
                     hair, zy, tris, sx, 0.009)

    # r11: lesung pipit dua sisi - garis pendek melengkung cokelat lembut
    # di sudut mulut, di bawah-dalam blush yang sudah naik. Statis mengikuti
    # pipi; saat tertawa sudut mulut melebar mendekatinya jadi makin terbaca.
    for side, sx in (("L", 1.0), ("R", -1.0)):
        xy, tris = grid_xy(-1, 1, -1, 1, 2, 20)
        u, t = xy.T
        path = np.column_stack((
            sx * (0.120 + 0.015 * (1 - t**2)) + u * 0.007,
            1.174 + 0.031 * t,
        ))
        b.decal(f"Lesung pipit.{side}", "Lesung pipit", DIMPLE, head, path, tris, 0.007)

    # resleting depan tegas + tarikan
    xy, tris = grid_xy(-0.008, 0.008, 0.529, 0.975, 2, 48)
    b.decal("Resleting", "Jalur resleting", (90, 143, 187), jacket, xy, tris, 0.012)
    xy, tris = disc_xy(0.0, 0.913, rounded_rect_fn(0.032, 0.049), rings=3, segs=24)
    b.decal("Resleting tarikan tepi", "Resleting", ZIP_DARK, jacket, xy, tris, 0.016)
    xy, tris = disc_xy(0.0, 0.913, rounded_rect_fn(0.021, 0.036), rings=3, segs=24)
    b.decal("Resleting tarikan", "Naoki • tudung", TRIM_YELLOW, jacket, xy, tris, 0.021)

    xy, tris = disc_xy(0.0, 0.897, ellipse_fn(.010, .008), rings=2, segs=16)
    b.decal("Lubang tarikan", "Resleting", ZIP_DARK, jacket, xy, tris, .031)

    # Perekat v2 menjadi alas putih agar tidak muncul dua pasang tab bertumpuk.
    cotton = next(i for i, m in enumerate(doc["materials"]) if m["name"] == "Popok • katun")
    for mesh in doc["meshes"]:
        if mesh["name"].startswith("Popok • perekat."):
            for prim in mesh["primitives"]:
                prim["material"] = cotton

    # perekat popok biru dua sisi (di bawah ujung jaket)
    for side, sx in (("L", 1.0), ("R", -1.0)):
        xy, tris = disc_xy(sx * 0.166, 0.427, rounded_rect_fn(0.062, 0.033), rings=3, segs=28)
        b.decal(f"Perekat popok biru tepi.{side}", "Perekat popok tepi", TAB_EDGE, diaper, xy, tris, 0.023)
        xy, tris = disc_xy(sx * 0.166, 0.427, rounded_rect_fn(0.051, 0.023), rings=3, segs=28)
        b.decal(f"Perekat popok biru.{side}", "Popok • perekat", HOODIE_BLUE, diaper, xy, tris, 0.029)

    return b.report
