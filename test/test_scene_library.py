"""Verify the Bluey-style Scene Library package 'Peta Bintang Ruang Tamu' (Stage 5)."""

import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG_DIR = ROOT / "characters" / "popo" / "scene-library"
DOC_PATH = ROOT / "docs" / "SCENE-LIBRARY.md"
GEN_PATH = ROOT / "tools" / "halo_cats" / "build_scene_library.py"

ALLOWED_CAST = {"popo", "cupi", "bambang", "bobol"}
REQUIRED_FRAMINGS = {"Wide", "Long", "Medium", "MCU", "CU", "Insert"}
REQUIRED_ANGLES = {"eye_level", "low_angle", "high_angle"}


class PopoSceneLibraryTest(unittest.TestCase):
    def test_berkas_paket_dan_dokumentasi_lengkap(self):
        self.assertTrue(GEN_PATH.is_file(), f"Missing generator {GEN_PATH}")
        self.assertTrue(DOC_PATH.is_file(), f"Missing doc {DOC_PATH}")
        self.assertTrue(PKG_DIR.is_dir(), f"Missing package dir {PKG_DIR}")

        for fname in ("Scene_Library.blend", "shot.json", "Ringkas.png", "Pose.png", "README.md"):
            p = PKG_DIR / fname
            self.assertTrue(p.is_file(), f"Missing package file: {p}")
            self.assertGreater(p.stat().st_size, 200, f"Empty package file: {p}")

        blend_mb = (PKG_DIR / "Scene_Library.blend").stat().st_size / (1024 * 1024)
        self.assertGreater(blend_mb, 1.0)
        self.assertLess(blend_mb, 15.0, f"Scene_Library.blend too large: {blend_mb:.2f} MB")

        doc = DOC_PATH.read_text(encoding="utf-8")
        self.assertIn("Peta Bintang Ruang Tamu", doc)
        self.assertIn("180", doc)
        self.assertIn("Eyeline", doc)
        for i in range(1, 17):
            self.assertIn(f"`S{i:02d}`", doc, f"Missing S{i:02d} in {DOC_PATH}")
        for framing in ("Wide", "Long", "Medium", "MCU", "CU", "Insert"):
            self.assertIn(framing, doc)
        for angle_id in ("Sejajar Mata", "Rendah", "Tinggi"):
            self.assertIn(angle_id, doc)

    def test_kelengkapan_framing_angle_cast_dan_katalog_71_gerak(self):
        meta = json.loads((PKG_DIR / "shot.json").read_text(encoding="utf-8"))
        self.assertEqual(meta["fps"], 24)
        self.assertGreaterEqual(meta["shotCount"], 12)
        self.assertLessEqual(meta["shotCount"], 18)
        self.assertEqual(meta["shotCount"], len(meta["shots"]))
        self.assertEqual(meta["shotCount"], 16)

        # Only our Halo cats (zero bluey/bingo references in assets or dialog)
        self.assertEqual(set(meta["cast"].keys()), ALLOWED_CAST)
        for cid, cinfo in meta["cast"].items():
            src = cinfo["source"].lower()
            self.assertNotIn("bluey", src)
            self.assertNotIn("bingo", src)

        # All 6 required framings & all 3 required angles must be present
        got_framings = {s["framing"] for s in meta["shots"]}
        got_angles = {s["angle"] for s in meta["shots"]}
        self.assertTrue(
            REQUIRED_FRAMINGS.issubset(got_framings),
            f"Missing framings: {REQUIRED_FRAMINGS - got_framings}",
        )
        self.assertTrue(
            REQUIRED_ANGLES.issubset(got_angles),
            f"Missing angles: {REQUIRED_ANGLES - got_angles}",
        )

        # Every used action must belong to the verified 71-action Popo catalog
        catalog = json.loads(
            (ROOT / "characters" / "bambang" / "gerak-popo" / "gerak.json").read_text(encoding="utf-8")
        )
        catalog_actions = {a["action"] for a in catalog["actions"]}
        self.assertGreaterEqual(len(meta["usedCatalogActions"]), 14)
        for act in meta["usedCatalogActions"]:
            self.assertIn(act, catalog_actions, f"Action {act} not in 71-action Popo catalog")

        # Contiguous timeline, valid camera metadata, clean Indonesian dialog
        cursor = 1
        dialog_count = 0
        for s in meta["shots"]:
            self.assertEqual(s["start"], cursor)
            self.assertEqual(s["end"], s["start"] + s["length"] - 1)
            self.assertTrue(s["start"] <= s["qaFrame"] <= s["end"])
            self.assertTrue(s["camera"].startswith("Kamera_"))
            self.assertEqual(len(s["cameraPos"]), 3)
            self.assertEqual(len(s["targetPos"]), 3)
            for cid in s["characters"]:
                self.assertIn(cid, ALLOWED_CAST)
            for d in s["dialog"]:
                self.assertTrue(s["start"] <= d["start"] < d["end"] <= s["end"])
                self.assertNotIn("bluey", d["text"].lower())
                self.assertNotIn("bingo", d["text"].lower())
                dialog_count += 1
            cursor = s["end"] + 1
        self.assertEqual(cursor - 1, meta["totalFrames"])
        self.assertGreaterEqual(dialog_count, 10)
        self.assertGreaterEqual(len(meta["poseQaFrames"]), 8)

    def test_kontinuitas_sumbu_180_angle_pitch_dan_eyeline_match(self):
        meta = json.loads((PKG_DIR / "shot.json").read_text(encoding="utf-8"))
        axis_y = float(meta["axis180"]["lineY"])
        by_id = {s["id"]: s for s in meta["shots"]}

        # 1. Every camera stays strictly on the south (-Y) side of the 180-degree line
        for s in meta["shots"]:
            self.assertEqual(s["axisSide"], "south_minus_y")
            self.assertLess(
                s["cameraPos"][1],
                axis_y - 1.5,
                f"{s['id']} crossed 180-deg line: camY={s['cameraPos'][1]} vs axisY={axis_y}",
            )
            self.assertLessEqual(abs(s["azimuthDeg"]), 35.0, f"{s['id']} azimuth too extreme")

            # 2. Angle label must match real 3D pitch & camera Z elevation
            pitch = float(s["pitchDeg"])
            cam_z = float(s["cameraPos"][2])
            tgt_z = float(s["targetPos"][2])
            if s["angle"] == "low_angle":
                self.assertGreaterEqual(pitch, 10.0, f"{s['id']} low_angle pitch={pitch}")
                self.assertLess(cam_z, tgt_z - 0.5, f"{s['id']} low_angle camera not below target")
            elif s["angle"] == "high_angle":
                self.assertLessEqual(pitch, -14.0, f"{s['id']} high_angle pitch={pitch}")
                self.assertGreater(cam_z, tgt_z + 1.0, f"{s['id']} high_angle camera not above target")
            else:
                self.assertTrue(-5.0 <= pitch <= 5.0, f"{s['id']} eye_level pitch={pitch}")

        # 3. Verify paired Shot/Reverse-Shot eyeline matches have opposite screen sides & look directions
        pairs = {p["pairId"]: p for p in meta["eyelinePairs"]}
        for pid in ("pair_A", "pair_B", "pair_C"):
            self.assertIn(pid, pairs)

        # Pair A (S04 Popo left->right <-> S05 Cupi right->left)
        s04, s05 = by_id["S04"], by_id["S05"]
        self.assertEqual(s04["eyeline"]["screenSide"], "left")
        self.assertEqual(s04["eyeline"]["lookDir"], "screen_right")
        self.assertEqual(s05["eyeline"]["screenSide"], "right")
        self.assertEqual(s05["eyeline"]["lookDir"], "screen_left")
        self.assertGreater(s04["actorStaging"]["popo"]["screenRightDot"], 0.15)
        self.assertLess(s05["actorStaging"]["cupi"]["screenRightDot"], -0.15)

        # Pair B (S08 Bambang low right->left_down <-> S09 Popo low left->right_up <-> S10 Bambang high right->left_down)
        s08, s09, s10 = by_id["S08"], by_id["S09"], by_id["S10"]
        self.assertEqual(s08["eyeline"]["lookDir"], "screen_left_down")
        self.assertEqual(s09["eyeline"]["lookDir"], "screen_right_up")
        self.assertEqual(s10["eyeline"]["lookDir"], "screen_left_down")
        self.assertEqual(s08["angle"], "low_angle")
        self.assertEqual(s09["angle"], "low_angle")
        self.assertEqual(s10["angle"], "high_angle")
        self.assertLess(s08["actorStaging"]["bambang"]["screenRightDot"], -0.15)
        self.assertGreater(s09["actorStaging"]["popo"]["screenRightDot"], 0.15)
        self.assertLess(s10["actorStaging"]["bambang"]["screenRightDot"], -0.15)

        # Pair C (S13 Bobol left->right <-> S14 Cupi low right->left)
        s13, s14 = by_id["S13"], by_id["S14"]
        self.assertEqual(s13["eyeline"]["lookDir"], "screen_right")
        self.assertEqual(s14["eyeline"]["lookDir"], "screen_left")
        self.assertGreater(s13["actorStaging"]["bobol"]["screenRightDot"], 0.15)
        self.assertLess(s14["actorStaging"]["cupi"]["screenRightDot"], -0.15)


if __name__ == "__main__":
    unittest.main()
