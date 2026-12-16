import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.halo_cats.dialog_acting import CATS, EXTREME_EMOTIONS
PKG_DIR = ROOT / "characters" / "popo" / "ekspresi-ekstrem"


class EkspresiEkstremTest(unittest.TestCase):
    def test_paket_metadata_dan_fase(self):
        meta_path = PKG_DIR / "ekspresi.json"
        self.assertTrue(meta_path.is_file(), f"Missing {meta_path}")
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        self.assertEqual(meta["fps"], 24)
        self.assertEqual(meta["totalFrames"], 270)
        self.assertEqual(set(meta["compatibleCats"]), CATS)

        em_ids = [e["id"] for e in meta["emotions"]]
        self.assertEqual(tuple(em_ids), EXTREME_EMOTIONS)
        for e in meta["emotions"]:
            ph = e["phases"]
            self.assertEqual(set(ph.keys()), {"sebelum", "puncak", "pulih"})
            self.assertLess(ph["sebelum"]["qaFrame"], ph["puncak"]["qaFrame"])
            self.assertLess(ph["puncak"]["qaFrame"], ph["pulih"]["qaFrame"])

        cast_ids = [c["id"] for c in meta["cast"]]
        self.assertEqual(cast_ids, ["popo", "cupi", "bambang", "ido"])
        cupi = next(c for c in meta["cast"] if c["id"] == "cupi")
        self.assertIn("heterokromia", cupi["note"].lower())

    def test_berkas_keluaran_lengkap(self):
        for fname in (
            "Ekspresi_Ekstrem.blend",
            "ekspresi.json",
            "README.md",
            "Sebelum_Puncak_Pulih_Popo.png",
            "Sebelum_Puncak_Pulih_Cupi.png",
            "Ringkas.png",
            "Ekspresi_Ekstrem.mp4",
        ):
            p = PKG_DIR / fname
            self.assertTrue(p.is_file() and p.stat().st_size > 1000, f"Output missing/empty: {p}")
