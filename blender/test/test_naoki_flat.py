"""Run from blender/ with python3 -B -m unittest discover -s test -p test_naoki_flat.py.

Verifikasi aset Naoki v2 Flat (naoki_2d_flat.glb + meta): buffer Draco v2 tetap
byte-identik, morph r4 dan tekstur cel mengikuti palet pengguna (hoodie biru #64B5F6
trim kuning #FFD54F, kulit #FCE4D6, blush #FF8A80, mata putih pupil hitam),
material polos pindah ke palet user, 20 morph mulut baru, dan 76 klip
retarget terkonversi ke bind v2.
"""
import json
import struct
import sys
import unittest
import zlib
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.naoki_showcase.flatten_v2 import (  # noqa: E402
    MOUTH_NAMES,
    accessor_data,
    read_glb,
)

SHARED = Path(__file__).resolve().parents[2] / "shared"
NAOKI = SHARED / "characters/naoki"


def png_pixels(doc, data, image_index):
    view = doc["bufferViews"][doc["images"][image_index]["bufferView"]]
    off = view.get("byteOffset", 0)
    raw = bytes(data[off : off + view["byteLength"]])
    assert raw[:8] == b"\x89PNG\r\n\x1a\n"
    pos, idat, w = 8, b"", None
    while pos < len(raw):
        ln = int.from_bytes(raw[pos : pos + 4], "big")
        kind = raw[pos + 4 : pos + 8]
        body = raw[pos + 8 : pos + 8 + ln]
        pos += ln + 12
        if kind == b"IHDR":
            w = int.from_bytes(body[0:4], "big")
            color = body[9]
        elif kind == b"IDAT":
            idat += body
    assert color == 2 or color == 6
    bpp = 4 if color == 6 else 3
    stride = w * bpp
    flat = zlib.decompress(idat)
    # Atlas R4 memakai filter Up di setiap baris.
    raw = np.frombuffer(flat, np.uint8).reshape(-1, stride + 1)
    if np.all(raw[:, 0] == 2):
        return np.cumsum(raw[:, 1:], axis=0, dtype=np.uint8), bpp
    rows = []
    prev = bytes(stride)
    p = 0
    for _ in range(len(flat) // (stride + 1)):
        f = flat[p]
        line = bytearray(flat[p + 1 : p + 1 + stride])
        p += stride + 1
        if f == 1:
            for i in range(bpp, stride):
                line[i] = (line[i] + line[i - bpp]) & 255
        elif f == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 255
        elif f == 3:
            for i in range(stride):
                left = line[i - bpp] if i >= bpp else 0
                line[i] = (line[i] + ((left + prev[i]) >> 1)) & 255
        elif f == 4:
            for i in range(stride):
                a = line[i - bpp] if i >= bpp else 0
                b = prev[i]
                c = prev[i - bpp] if i >= bpp else 0
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        rows.append(bytes(line))
        prev = bytes(line)
    return np.frombuffer(b"".join(rows), np.uint8).reshape(-1, stride), bpp


class NaokiFlat(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.doc, cls.data = read_glb(NAOKI / "naoki_2d_flat.glb")
        cls.src, cls.sdata = read_glb(NAOKI / "naoki_2d.glb")
        cls.meta = json.loads((NAOKI / "naoki_2d_flat_meta.json").read_text())
        cls.live_meta = json.loads((NAOKI / "naoki_2d_meta.json").read_text())
        cls.manifest = json.loads((SHARED / "animations/halo_clips_manifest.json").read_text())

    def test_meta_flat_2d(self):
        self.assertEqual(self.meta["outlineColor"], [0.20, 0.09, 0.05])  # r10 tinta lebih tegas
        self.assertGreater(self.meta["npr"]["outlineGain"], 1.0)
        self.assertGreater(self.meta["npr"]["browSadGain"], 1.0)
        self.assertEqual(self.meta["npr"]["steppedFps"], 0)
        self.assertEqual(self.meta["npr"]["outlinePx"], 1.5)
        self.assertEqual(self.meta["defaultClip"], "AN_Naoki_Expressive_192f")
        self.assertEqual(self.meta["mouthShapes"], MOUTH_NAMES)
        self.assertEqual(self.meta["handShapes"], [])
        self.assertEqual(self.meta["eyeShader"], self.live_meta["eyeShader"])
        self.assertEqual(self.meta["eyeLookKeys"], self.live_meta["eyeLookKeys"])
        # kelopak senada kulit r7 #F9D7B8 (ruang sRGB seperti meta live)
        self.assertEqual([round(c, 3) for c in self.meta["eyelidColors"]["L"]], [0.977, 0.843, 0.722])
        self.assertEqual([round(c, 3) for c in self.meta["eyelidColors"]["R"]], [0.977, 0.843, 0.722])
        self.assertIn("Hoodie User", self.meta["title"])

    def test_glb_buffer_covers_all_views(self):
        length = self.doc["buffers"][0]["byteLength"]
        self.assertIn(len(self.data) - length, range(4))
        for view in self.doc["bufferViews"]:
            self.assertLessEqual(view.get("byteOffset", 0) + view["byteLength"], length)

    def test_draco_dan_bind_v2_tidak_berubah(self):
        self.assertEqual(self.doc["meshes"][0], self.src["meshes"][0])
        for fm, lm in zip(self.doc["meshes"], self.src["meshes"]):
            self.assertEqual(fm["name"], lm["name"])
            self.assertEqual(len(fm["primitives"]), len(lm["primitives"]))
            for fp, lp in zip(fm["primitives"], lm["primitives"]):
                if fm["name"].startswith("Mulut"):
                    continue  # r7 bind mulut digeser, lepas Draco
                fd = fp["extensions"]["KHR_draco_mesh_compression"]
                ld = lp["extensions"]["KHR_draco_mesh_compression"]
                self.assertEqual(fd["bufferView"], ld["bufferView"], fm["name"])
                vb = fd["bufferView"]
                view = self.doc["bufferViews"][vb]
                sview = self.src["bufferViews"][vb]
                self.assertEqual(
                    bytes(self.data[view["byteOffset"] : view["byteOffset"] + view["byteLength"]]),
                    bytes(self.sdata[sview["byteOffset"] : sview["byteOffset"] + sview["byteLength"]]),
                    fm["name"],
                )
        self.assertEqual(self.doc["skins"][0]["joints"], self.src["skins"][0]["joints"])
        ibm = self.doc["accessors"][self.doc["skins"][0]["inverseBindMatrices"]]["bufferView"]
        sibm = self.src["accessors"][self.src["skins"][0]["inverseBindMatrices"]]["bufferView"]
        self.assertEqual(
            bytes(self.data[
                self.doc["bufferViews"][ibm]["byteOffset"] :
                self.doc["bufferViews"][ibm]["byteOffset"] + self.doc["bufferViews"][ibm]["byteLength"]
            ]),
            bytes(self.sdata[
                self.src["bufferViews"][sibm]["byteOffset"] :
                self.src["bufferViews"][sibm]["byteOffset"] + self.src["bufferViews"][sibm]["byteLength"]
            ]),
        )

    def test_mesh_r3_tambahan(self):
        names = [m["name"] for m in self.doc["meshes"]]
        v2 = [m["name"] for m in self.src["meshes"]]
        self.assertEqual(names[: len(v2)], v2)
        extra = names[len(v2) :]
        for need in (
            "Lipatan tudung", "Tepi tudung", "Garis tawa.L", "Garis tawa.R",
            "Garis tangis.L", "Garis tangis.R", "Air mata kilau.L", "Air mata kilau.R",
            "Naoki • tudung", "Blush.L", "Blush.R", "Air mata.L", "Air mata.R",
            "Air mata tepi.L", "Air mata tepi.R", "Resleting", "Resleting tarikan",
            "Perekat popok biru.L", "Perekat popok biru.R",
            "Petir rambut.L", "Petir rambut.R", "Petir rambut tepi.L", "Petir rambut tepi.R",
            "Lesung pipit.L", "Lesung pipit.R",
        ):
            self.assertIn(need, extra)
        # semua mesh baru terikat ke skin yang sama sehingga ikut 76 klip
        for node in self.doc["nodes"]:
            if node.get("name") in extra and "mesh" in node:
                self.assertEqual(node["skin"], 0, node["name"])
        hood = next(m for m in self.doc["meshes"] if m["name"] == "Naoki • tudung")
        mat = self.doc["materials"][hood["primitives"][0]["material"]]
        self.assertEqual([round(c, 3) for c in mat["emissiveFactor"]], [1.0, 0.665, 0.078])

    def test_r3_skin_and_colors(self):
        from tools.naoki_showcase.flatten_v2 import srgb_to_linear
        expected = {
            "Blush": (255, 168, 158),  # r9 lebih tipis
            "Petir rambut": (255, 213, 79),  # r11 petir kuning
            "Lesung pipit": (165, 102, 63),  # r11 cokelat lembut
            "Naoki • tudung": (255, 213, 79),
            "Air mata": (179, 229, 252), "Popok • perekat": (100, 181, 246),
        }
        slots = self.doc["skins"][0]["joints"]
        for mesh in self.doc["meshes"][len(self.src["meshes"]):]:
            prim = mesh["primitives"][0]
            mat = self.doc["materials"][prim["material"]]
            if mat["name"] in expected:
                np.testing.assert_allclose(mat["emissiveFactor"],
                    [srgb_to_linear(c) for c in expected[mat["name"]]], atol=1e-6)
            attrs = prim["attributes"]
            pos = accessor_data(self.doc, attrs["POSITION"], self.data)
            weights = accessor_data(self.doc, attrs["WEIGHTS_0"], self.data)
            acc = self.doc["accessors"][attrs["JOINTS_0"]]
            view = self.doc["bufferViews"][acc["bufferView"]]
            joints = np.frombuffer(self.data, np.uint8, len(pos) * 4, view["byteOffset"]).reshape(-1, 4)
            self.assertTrue(np.isfinite(pos).all(), mesh["name"])
            self.assertTrue((joints < len(slots)).all())
            self.assertTrue((weights >= 0).all())
            np.testing.assert_allclose(weights.sum(axis=1), 1, atol=1e-6)
            if mesh["name"].startswith(("Air mata", "Blush", "Garis ", "Petir rambut", "Lesung pipit")):
                self.assertEqual({self.doc["nodes"][slots[j]]["name"] for j in joints[weights > 0]}, {"Head"})
            if "tudung" in mesh["name"]:
                self.assertEqual({self.doc["nodes"][slots[j]]["name"] for j in joints[weights > 0]}, {"Chest"})
                self.assertLess(pos[:, 2].min(), -.28 if mesh["name"] == "Jahitan tudung" else -.35)

    def test_r3_surface_projection(self):
        from tools.naoki_showcase.naoki_extras import Surface, disc_xy, ellipse_fn, rounded_rect_fn, tear_xy
        geo = {"patch": [dict(pos=[0, 0, 1, 1, 0, 1, 0, 1, 1], idx=[0, 1, 2],
                              j=[1, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0], w=[1, 0, 0, 0] * 3)]}
        points, joints, weights, hit = Surface(geo, ["patch"]).cast([[.2, .3, 2], [2, 2, 2]], [0, 0, -1])
        np.testing.assert_array_equal(hit, [True, False])
        np.testing.assert_allclose(points[0], [.2, .3, 1])
        np.testing.assert_allclose(np.bincount(joints[0], weights[0]), [0, .5, .2, .3])
        for shape in (ellipse_fn(.06, .04), rounded_rect_fn(.06, .04)):
            pts, tris = disc_xy(0, 0, shape)
            np.testing.assert_allclose(pts.max(axis=0), [.06, .04])
            self.assertLess(tris.max(), len(pts))
        for side in (-1, 1):
            outer, tris = tear_xy(side, 0)
            inner, _ = tear_xy(side, .27)
            self.assertLess(tris.max(), len(outer))
            self.assertTrue((side * outer[:, 0] > 0).all())
            self.assertTrue((np.ptp(outer, axis=0) > np.ptp(inner, axis=0)).all())

    def test_tekstur_bake_rata(self):
        flats = [i["name"] for i in self.doc["images"] if i["name"].endswith("_Flat")]
        self.assertEqual(
            set(flats),
            {"Naoki_Mata_Baked_Flat", "Naoki_Jaket_Baked_Flat", "Naoki_Kepala_Baked_Flat",
             "Naoki_Tangan_Baked_Flat", "Kulit • aprikot_Flat", "Popok • katun_Flat",
             "Rambut • arang_Flat"},
        )
        for mat in self.doc["materials"]:
            tex = mat.get("emissiveTexture")
            if tex is None:
                continue
            img = self.doc["images"][self.doc["textures"][tex["index"]]["source"]]
            self.assertTrue(img["name"].endswith("_Flat"), mat["name"])

        from tools.naoki_showcase.flatten_v2 import (  # noqa: E402
            PEACH,
            EYE_WHITE,
            HOODIE_BLUE,
            HOODIE_PALE,
            PUPIL,
            SKIN,
            TRIM_YELLOW,
        )

        def color_set(image_name):
            idx = next(i for i, im in enumerate(self.doc["images"]) if im["name"] == image_name)
            rows, bpp = png_pixels(self.doc, self.data, idx)
            pixels = np.asarray(rows, dtype=np.uint8).reshape(-1, bpp)[:, :3]
            keys = pixels.astype(np.uint32) @ np.array([65536, 256, 1], dtype=np.uint32)
            colors, counts = np.unique(keys, return_counts=True)
            return {(c >> 16, c >> 8 & 255, c & 255): count for c, count in zip(colors, counts)}

        # Mata flat: sklera putih + pupil hitam + kilau putih — tepat 2 warna.
        mata = color_set("Naoki_Mata_Baked_Flat")
        self.assertEqual(set(mata), {EYE_WHITE, PUPIL})
        self.assertGreater(mata[PUPIL], 40_000, "pupil hitam besar")

        # Blush mengikuti permukaan pipi melalui decal r3.
        # r10: + isi kuping peach dalam + garis dalam kuping cokelat tua
        self.assertEqual(set(color_set("Naoki_Kepala_Baked_Flat")),
                         {SKIN, PEACH, (247, 209, 176), (238, 183, 143), (74, 47, 36)})
        for name in ("Naoki_Tangan_Baked_Flat", "Kulit \u2022 aprikot_Flat"):
            self.assertEqual(set(color_set(name)), {SKIN, PEACH})
        self.assertEqual(set(color_set("Popok • katun_Flat")), {(255, 255, 255), (201, 223, 235)})
        from tools.naoki_showcase.naoki_cel import BLUE_SHADE, SEAM, GOLD_INK, GOLD_SHADE, ZIP_DARK
        jaket = color_set("Naoki_Jaket_Baked_Flat")
        self.assertEqual(set(jaket), {HOODIE_BLUE, TRIM_YELLOW, HOODIE_PALE, BLUE_SHADE,
                                      SEAM, GOLD_INK, GOLD_SHADE, ZIP_DARK})
        for color in jaket:
            self.assertGreater(jaket[color], 1000)
        self.assertGreater(jaket[TRIM_YELLOW], 10_000)
        self.assertGreater(jaket[HOODIE_BLUE], 100_000)
        self.assertGreater(jaket[HOODIE_PALE], 2_000)

    def test_r4_face_shape(self):
        from tools.naoki_showcase.naoki_cel import HEAD, face_delta
        from tools.naoki_showcase.naoki_extras import load_geometry
        geo = load_geometry(NAOKI / "naoki_2d.glb")
        for mesh in self.doc["meshes"]:
            name = mesh["name"]
            if name != HEAD and not name.startswith(("Mata.", "Kelopak.")):
                continue
            self.assertEqual(mesh["weights"][-1], 1)
            self.assertEqual(mesh["extras"]["targetNames"][-1], "Dagu bulat" if name == HEAD else "Mata oval naik")
            for src, prim in zip(geo[name], mesh["primitives"]):
                pos = np.array(src["pos"]).reshape(-1, 3)
                delta = accessor_data(self.doc, prim["targets"][-1]["POSITION"], self.data)
                np.testing.assert_allclose(delta, face_delta(name, pos), atol=1e-6)
                new = pos + delta
                if name == HEAD:
                    # wajah tengah atas tidak berubah; kuping r9 naik di sisi
                    mid = (pos[:, 1] >= 1.21) & (np.abs(pos[:, 0]) < .30)
                    np.testing.assert_array_equal(new[mid], pos[mid])
                    ear = (np.abs(pos[:, 0]) > .42) & (pos[:, 1] > 1.15) & (pos[:, 1] < 1.42)
                    if ear.any():
                        self.assertGreater(float(delta[ear, 1].max()), .04)
                    jaw = (pos[:, 1] < 1.09) & (pos[:, 2] > 0)
                    if jaw.any():
                        # r8: dagu dikecilkan lagi, lebar rahang bawah <80% asal
                        self.assertLess(np.ptp(new[jaw, 0]), .80 * np.ptp(pos[jaw, 0]))
                elif name.startswith("Mata."):
                    width, height, _ = np.ptp(new, axis=0)
                    # r8: mata bakpao ala referensi, rasio tinggi:lebar ~1,01
                    self.assertGreater(height / width, .92)
                    self.assertLess(height / width, 1.12)

    def test_r4_cel_boundaries(self):
        from tools.naoki_showcase.naoki_cel import (
            BLUE_SHADE, HEAD, JACKET, PEACH, SKIN, HOODIE_BLUE, SEAM,
            cel_colors, paint_atlas, shadow_distance,
        )
        # Dagu, sisi badan, bawah tudung, kelim, bawah lengan.
        points = np.array([[0, 1.14, .31], [0, 1.035, .23]])
        np.testing.assert_array_equal(cel_colors(HEAD, 0, points), [SKIN, PEACH])
        coat = np.array([[.2, .8, .22], [.36, .65, .01], [0, .72, -.3], [0, .58, -.29]])
        np.testing.assert_array_equal(cel_colors(JACKET, 0, coat), [HOODIE_BLUE, BLUE_SHADE, BLUE_SHADE, SEAM])
        np.testing.assert_array_equal(cel_colors(JACKET, 2, np.array([[.39, .68, 0]])), [BLUE_SHADE])
        triangle = dict(pos=[0, 1.035, .23, .02, 1.035, .23, 0, 1.14, .31],
                        uv=[0, 0, 1, 0, 0, 1], idx=[0, 1, 2])
        atlas = paint_atlas(HEAD, [triangle], 32)
        np.testing.assert_array_equal(atlas[[1, 22], 1], [PEACH, SKIN])
        for name in ("Naoki • popok", "Naoki • kaki.L", "Naoki • kaki.R"):
            prim = next(m for m in self.doc["meshes"] if m["name"] == name)["primitives"][0]
            uv = accessor_data(self.doc, prim["attributes"]["TEXCOORD_0"], self.data)
            self.assertLess(uv[:, 0].min(), .5)
            self.assertGreater(uv[:, 0].max(), .5)
            self.assertIn("emissiveTexture", self.doc["materials"][prim["material"]])
        self.assertGreater(shadow_distance("Naoki • popok", np.array([[0, .26, 0]]))[0], 0)
        self.assertLess(shadow_distance("Naoki • kaki.L", np.array([[.2, .2, 0]]))[0], 0)

    def test_material_polos_palet_user(self):
        from tools.naoki_showcase.flatten_v2 import srgb_to_linear  # noqa: E402

        expected = {
            "Kulit • aprikot": (0xF9, 0xD7, 0xB8),
            "Rambut • arang": (0x2D, 0x23, 0x22),
            "Alis": (0x2D, 0x23, 0x22),
            "Popok • katun": (0xFF, 0xFF, 0xFF),
            "Popok • pinggang": (0xBB, 0xDE, 0xFB),
            "Popok • perekat": (0x64, 0xB5, 0xF6),
        }
        mats = {m["name"]: m for m in self.doc["materials"]}
        for name, srgb in expected.items():
            got = mats[name]["emissiveFactor"]
            want = [round(srgb_to_linear(c), 4) for c in srgb]
            self.assertTrue(
                all(abs(g - w) <= 0.002 for g, w in zip(got, want)),
                f"{name}: {got} != {want}",
            )
        # hidung lengkung kecil: kulit sedikit lebih gelap, proporsional v2
        hidung = mats["Hidung"]["emissiveFactor"]
        kulit = mats["Kulit • aprikot"]["emissiveFactor"]
        self.assertLessEqual(hidung[0], kulit[0])
        self.assertLess(hidung[1], kulit[1])
        self.assertLess(hidung[2], kulit[2])

    def test_r8_shading_rambut(self):
        # Rambut cel 3 tingkat: highlight mahkota, base, shadow bawah/sisi.
        mesh = next(m for m in self.doc["meshes"] if m["name"] == "Naoki \u2022 rambut")
        for prim in mesh["primitives"]:
            mat = self.doc["materials"][prim["material"]]
            self.assertEqual(mat["name"], "Rambut \u2022 arang_Flat")
            self.assertEqual(mat["emissiveTexture"]["texCoord"], 1)
            uv = accessor_data(self.doc, prim["attributes"]["TEXCOORD_1"], self.data)
            self.assertEqual({round(float(v), 2) for v in uv[:, 0]}, {.17, .5, .83})

    def test_r11_mullet_petir_lesung(self):
        from tools.naoki_showcase.naoki_cel import face_delta
        from tools.naoki_showcase.naoki_extras import bolt_zy, load_geometry
        geo = load_geometry(NAOKI / "naoki_2d.glb")
        pos = np.array(geo["Naoki \u2022 rambut"][0]["pos"]).reshape(-1, 3)
        new = pos + face_delta("Naoki \u2022 rambut", pos)
        # belakang mullet lebih panjang dari r10 (ymin lama 1.064)
        back = pos[:, 2] < -0.3
        self.assertLess(float(new[back, 1].min()), 0.98)
        # sisi lebih tipis: lebar sisi depan-samping menyusut
        side = (np.abs(pos[:, 0]) > 0.38) & (pos[:, 1] < 1.75) & (pos[:, 2] > -0.2)
        self.assertLess(float(np.abs(new[side, 0]).max()), float(np.abs(pos[side, 0]).max()))
        # poni depan tidak ikut berubah bentuk mullet
        fringe = (pos[:, 2] > 0.25) & (np.abs(pos[:, 0]) < 0.2)
        np.testing.assert_allclose(new[fringe], pos[fringe], atol=1e-9)
        mesh = next(m for m in self.doc["meshes"] if m["name"] == "Naoki \u2022 rambut")
        self.assertEqual(mesh["extras"]["targetNames"][-1], "Rambut mullet")
        # petir dua sisi di atas kuping, lesung pipit di sudut mulut
        for name, sx in (("Petir rambut.L", 1), ("Petir rambut.R", -1)):
            m = next(m for m in self.doc["meshes"] if m["name"] == name)
            p = accessor_data(self.doc, m["primitives"][0]["attributes"]["POSITION"], self.data)
            self.assertTrue((p[:, 0] * sx > 0.3).all(), name)
            self.assertGreater(float(p[:, 1].min()), 1.42, name)  # di atas kuping
            self.assertGreater(float(np.ptp(p[:, 1])), 0.25, name)  # petir memanjang
        for name, sx in (("Lesung pipit.L", 1), ("Lesung pipit.R", -1)):
            m = next(m for m in self.doc["meshes"] if m["name"] == name)
            p = accessor_data(self.doc, m["primitives"][0]["attributes"]["POSITION"], self.data)
            self.assertTrue((p[:, 0] * sx > 0.09).all(), name)
            self.assertLess(float(np.abs(p[:, 0]).max()), 0.17, name)  # dalam blush
            self.assertGreater(float(p[:, 1].min()), 1.12, name)
            self.assertLess(float(p[:, 1].max()), 1.23, name)
        for sx in (1, -1):
            zy, tris = bolt_zy(sx)
            self.assertGreater(len(tris), 100)
            self.assertLess(tris.max(), len(zy))

    def test_morph_mulut(self):
        mouth = next(m for m in self.doc["meshes"] if m["name"].startswith("Mulut"))
        self.assertEqual(
            mouth["extras"]["targetNames"],
            ["Tertawa", "Tatapan tajam"] + MOUTH_NAMES,
        )
        for prim in mouth["primitives"]:
            self.assertEqual(len(prim["targets"]), 22)
        # viseme kunci benar-benar menggeser bibir
        target = {n: i for i, n in enumerate(mouth["extras"]["targetNames"])}
        width = self.doc["accessors"][mouth["primitives"][0]["targets"][target["Laugh"]]["POSITION"]]["count"]
        for name in ("Mouth A", "Mouth O", "Laugh", "Frown"):
            peaks = []
            for prim in mouth["primitives"]:
                acc = self.doc["accessors"][prim["targets"][target[name]]["POSITION"]]
                view = self.doc["bufferViews"][acc["bufferView"]]
                arr = np.frombuffer(
                    self.data, "<f4", acc["count"] * 3, view["byteOffset"]
                )
                peaks.append(float(np.abs(arr).max()))
            self.assertGreater(max(peaks), 0.001, name)

    def test_animasi_retarget(self):
        expected = {c["action"] for c in self.manifest["catalog"]} | {
            c["action"] for c in self.manifest["extreme"]
        }
        names = {a["name"] for a in self.doc["animations"]}
        self.assertEqual(len(self.doc["animations"]), 78)
        self.assertTrue(expected <= names, f"klip hilang: {sorted(expected - names)}")
        joints = self.doc["skins"][0]["joints"]
        for anim in self.doc["animations"]:
            if anim["name"] not in expected:
                continue
            bones = set()
            for ch in anim["channels"]:
                bone = self.doc["nodes"][ch["target"]["node"]]["name"]
                path = ch["target"]["path"]
                self.assertIn(ch["target"]["node"], joints)
                self.assertTrue(path == "rotation" or (path == "translation" and bone in ("Root", "Hips")))
                bones.add(bone)
            self.assertGreater(len(bones), 1, anim["name"])
        # klip bicara & presentasi siap dipakai viewer
        self.assertIn("AN_Popo_43_explain", names)
        self.assertIn("AN_Popo_49_present", names)

    def test_dance_tetap_dari_v2(self):
        dance = next(a for a in self.doc["animations"] if a["name"] == "AN_Naoki_Expressive_192f")
        src_dance = next(a for a in self.src["animations"] if a["name"] == "AN_Naoki_Expressive_192f")
        self.assertEqual(len(dance["channels"]), len(src_dance["channels"]) + 1, "kanal weights mulut harus melekat")
        weights = [c for c in dance["channels"] if c["target"]["path"] == "weights"]
        self.assertEqual(len(weights), 1)


if __name__ == "__main__":
    unittest.main()
