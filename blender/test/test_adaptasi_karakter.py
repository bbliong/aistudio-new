"""Verify adapted Popo motion + speech packages for all 10 compatible Halo cats."""

import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPATIBLE_CATS = [
    ("bambang", 1.18),
    ("belang", 0.98),
    ("bobol", 0.72),
    ("cupi", 0.96),
    ("ido", 0.70),
    ("ireng", 1.00),
    ("pobi", 0.70),
    ("pobo", 0.70),
    ("poncat", 0.70),
    ("pontu", 0.70),
]
INCOMPATIBLE_CATS = ["naoki", "babi", "cimpuis", "gemas", "kukka", "maung"]
EXPECTED_PACKS = {
    "studi-gerak": 8,
    "gerak-fisik": 6,
    "gerak-kucing": 4,
    "gerak-lari": 18,
    "gerak-benda": 13,
    "gerak-interaksi": 14,
    "gerak-akting": 8,
}


class AdaptasiKarakter(unittest.TestCase):
    def test_dokumen_audit_lengkap(self):
        doc = (ROOT / "docs/ADAPTASI-KARAKTER.md").read_text(encoding="utf-8")
        for cid, _ in COMPATIBLE_CATS:
            self.assertIn(f"`{cid}`", doc)
        for cid in INCOMPATIBLE_CATS:
            self.assertIn(f"`{cid}`", doc)
        self.assertIn("ARM_Naoki", doc)
        self.assertIn("TIDAK KOMPATIBEL", doc)

    def test_tidak_ada_paket_di_karakter_tidak_kompatibel(self):
        for cid in INCOMPATIBLE_CATS:
            self.assertFalse(
                (ROOT / "characters" / cid / "gerak.json").exists(),
                f"Incompatible character {cid} must not have gerak.json",
            )

    def test_semua_paket_karakter_kompatibel(self):
        ref_actions = None
        for cid, expected_scale in COMPATIBLE_CATS:
            cap = cid.capitalize()
            folder = ROOT / "characters" / cid
            self.assertTrue(folder.is_dir(), f"Missing {folder}")

            blend = folder / f"{cap}.blend"
            self.assertTrue(blend.is_file(), f"Missing {blend}")
            size_mb = blend.stat().st_size / (1024 * 1024)
            self.assertGreater(size_mb, 0.5, f"{blend} too small")
            # Master cat blends include 305 embedded actions (~12.7-13.0 MB after ad019a5); guard against >15 MB bloat
            self.assertLess(size_mb, 15.0, f"{blend} too large ({size_mb:.2f} MB)")

            readme = folder / "README.md"
            self.assertTrue(readme.is_file() and readme.stat().st_size > 200)

            ringkas = folder / "Ringkas.png"
            self.assertTrue(ringkas.is_file() and ringkas.stat().st_size > 10_000, f"Missing/empty {ringkas}")

            meta = json.loads((folder / "gerak.json").read_text(encoding="utf-8"))
            self.assertEqual(meta["character"], cid)
            self.assertEqual(meta["armature"], f"ARM_{cap}")
            self.assertAlmostEqual(meta["scale"], expected_scale, places=2)
            self.assertEqual(meta["fps"], 24)
            self.assertEqual(meta["actionCount"], 71)
            self.assertEqual(len(meta["actions"]), 71)

            # Verify contiguous timeline & all 7 Popo packs preserved
            cursor = 1
            pack_counts = {}
            action_names = []
            for ent in meta["actions"]:
                self.assertTrue(ent["action"].startswith("AN_Popo_"))
                self.assertEqual(ent["start"], cursor)
                self.assertEqual(ent["end"], cursor + ent["length"] - 1)
                self.assertTrue(ent["start"] <= ent["qaFrame"] <= ent["end"])
                pack_counts[ent["pack"]] = pack_counts.get(ent["pack"], 0) + 1
                action_names.append(ent["action"])
                cursor = ent["end"] + 1
            self.assertEqual(cursor - 1, meta["totalFrames"])
            self.assertEqual(pack_counts, EXPECTED_PACKS)

            if ref_actions is None:
                ref_actions = action_names
            else:
                self.assertEqual(action_names, ref_actions)

            # Verify speech/viseme metadata
            sp = meta["speech"]
            self.assertEqual(sp["mesh"], "SM_Rongga mulut")
            self.assertEqual(sp["mouthManualProp"], "Mulut Manual")
            self.assertEqual(sp["shapeKeyCount"], 21)
            self.assertEqual(len(sp["visemes"]), 10)
            self.assertEqual(len(sp["expressions"]), 8)

            # Verify QA contact sheet plan covers >=12 motion poses + >=1 viseme across all 7 packs
            qa = meta["qaContactSheet"]
            action_tiles = [q for q in qa if q["kind"] == "action"]
            viseme_tiles = [q for q in qa if q["kind"] == "viseme"]
            self.assertGreaterEqual(len(action_tiles), 12)
            self.assertGreaterEqual(len(viseme_tiles), 1)
            self.assertEqual({q["pack"] for q in action_tiles}, set(EXPECTED_PACKS.keys()))


if __name__ == "__main__":
    unittest.main()
