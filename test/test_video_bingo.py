"""Verify the 2-minute short film package 'Masalah Bagus Popo' (Bingo Beat Recreate)."""

import json
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PKG_DIR = ROOT / "characters" / "popo" / "video-bingo"
STORYBOARD_DOC = ROOT / "docs" / "VIDEO-BINGO-RECREATE.md"
ALLOWED_CAST = {"popo", "bambang", "belang", "bobol", "ido"}


class VideoBingoRecreate(unittest.TestCase):
    def test_storyboard_doc_lengkap_dan_bebas_karakter_referensi(self):
        self.assertTrue(STORYBOARD_DOC.is_file(), f"Missing {STORYBOARD_DOC}")
        text = STORYBOARD_DOC.read_text(encoding="utf-8")
        self.assertIn("Masalah Bagus Popo", text)
        self.assertIn("2880", text)
        for sid in [f"S{i:02d}" for i in range(1, 17)]:
            self.assertIn(f"`{sid}`", text, f"Missing shot {sid} in storyboard doc")
        for cname in ("Popo", "Bambang", "Belang", "Bobol", "Ido"):
            self.assertIn(cname, text)
        self.assertIn("masalah bagus", text.lower())
        self.assertIn("180", text)

    def test_paket_video_lengkap_dan_shot_json_valid(self):
        self.assertTrue(PKG_DIR.is_dir(), f"Missing {PKG_DIR}")
        for fname in ("Bingo_Recreate.blend", "shot.json", "subtitles.srt", "README.md", "Ringkas.png", "Pose.png", "Bingo_Recreate.mp4"):
            p = PKG_DIR / fname
            self.assertTrue(p.is_file(), f"Missing package file: {p}")
            self.assertGreater(p.stat().st_size, 200, f"Empty package file: {p}")

        blend_mb = (PKG_DIR / "Bingo_Recreate.blend").stat().st_size / (1024 * 1024)
        self.assertGreater(blend_mb, 1.0)
        self.assertLess(blend_mb, 15.0, f"Bingo_Recreate.blend too large: {blend_mb:.2f} MB")

        meta = json.loads((PKG_DIR / "shot.json").read_text(encoding="utf-8"))
        self.assertEqual(meta["fps"], 24)
        self.assertEqual(meta["totalFrames"], 2880)
        self.assertGreaterEqual(meta["durationSec"], 60.0)
        self.assertLessEqual(meta["durationSec"], 180.0)
        self.assertEqual(meta["shotCount"], 16)
        self.assertEqual(len(meta["shots"]), 16)

        # Verify ONLY our Halo cat cast is used (no bluey/bingo assets)
        self.assertEqual(set(meta["cast"].keys()), ALLOWED_CAST)
        for cid, cinfo in meta["cast"].items():
            src = cinfo["source"].lower()
            self.assertNotIn("bluey", src)
            self.assertNotIn("bingo", src)

        # Load canonical 71 Popo action catalog from Bambang's verified manifest
        catalog_meta = json.loads(
            (ROOT / "characters" / "bambang" / "gerak-popo" / "gerak.json").read_text(encoding="utf-8")
        )
        catalog_actions = {a["action"] for a in catalog_meta["actions"]}
        self.assertGreaterEqual(len(meta["usedCatalogActions"]), 18)
        for act in meta["usedCatalogActions"]:
            self.assertIn(act, catalog_actions, f"Action {act} not in 71-action Popo catalog")

        # Verify contiguous 1..2880 timeline, camera per shot, QA frames, and Indonesian dialog
        cursor = 1
        dialog_lines = []
        for s in meta["shots"]:
            self.assertEqual(s["start"], cursor)
            self.assertEqual(s["end"], s["start"] + s["length"] - 1)
            self.assertTrue(s["start"] <= s["qaFrame"] <= s["end"])
            self.assertTrue(s["camera"].startswith("Kamera_"))
            for cid in s["characters"]:
                self.assertIn(cid, ALLOWED_CAST)
            for d in s["dialog"]:
                self.assertTrue(s["start"] <= d["start"] < d["end"] <= s["end"])
                self.assertGreater(len(d["text"].strip()), 8)
                self.assertNotIn("bluey", d["text"].lower())
                self.assertNotIn("bingo", d["text"].lower())
                dialog_lines.append(d["text"])
            cursor = s["end"] + 1
        self.assertEqual(cursor - 1, meta["totalFrames"])
        self.assertGreaterEqual(len(dialog_lines), 15)
        joined = " ".join(dialog_lines).lower()
        self.assertIn("masalah bagus", joined)
        self.assertIn("puzzle", joined)
        self.assertIn("semut", joined)

        # Verify SRT subtitle file is populated & matches subtitle count
        srt = (PKG_DIR / "subtitles.srt").read_text(encoding="utf-8")
        self.assertGreaterEqual(srt.count("-->"), len(meta["subtitles"]))
        self.assertGreaterEqual(len(meta["poseQaFrames"]), 8)

    def test_mp4_terverifikasi_ffprobe(self):
        mp4 = PKG_DIR / "Bingo_Recreate.mp4"
        self.assertTrue(mp4.is_file(), f"Missing {mp4}")
        out = subprocess.check_output(
            [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration:stream=codec_name,width,height,r_frame_rate,nb_frames",
                "-of", "json",
                str(mp4),
            ],
            text=True,
        )
        info = json.loads(out)
        dur = float(info["format"]["duration"])
        self.assertGreaterEqual(dur, 60.0)
        self.assertLessEqual(dur, 180.0)
        vstream = info["streams"][0]
        self.assertEqual(vstream["codec_name"], "h264")
        self.assertEqual(int(vstream["width"]), 404)
        self.assertEqual(int(vstream["height"]), 302)
        self.assertEqual(vstream["r_frame_rate"], "24/1")
        self.assertEqual(int(vstream["nb_frames"]), 2880)


if __name__ == "__main__":
    unittest.main()
