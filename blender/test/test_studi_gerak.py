"""Run from blender/ with python3 -B -m unittest discover -s test -p test_studi_gerak.py."""
import csv
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.studi_gerak import STUDY, exercises, export_csv, preview, timeline


class StudiGerak(unittest.TestCase):
    def setUp(self):
        data = json.loads((STUDY / "klip.json").read_text(encoding="utf-8"))
        self.clips = data["clips"]
        self.fps = data["fps"]
        self.study = json.loads((STUDY / "latihan.json").read_text(encoding="utf-8"))

    def test_latihan_dan_potongan_ulang(self):
        rows = exercises(self.clips, self.study)
        self.assertEqual({r["id"] for r in rows}, set(range(1, 66)))
        self.assertEqual(len({(r["id"], r["judul"]) for r in rows}), len(rows))
        self.assertEqual([r["pose"][0][0] for r in rows if r["id"] == 64], [66, 104, 135])
        jump = next(r for r in rows if r["id"] == 15)
        self.assertEqual(jump["pose"][0][0], 80)
        self.assertIn("klip 16", jump["irisan"])
        self.assertEqual(rows[1]["pose"], self.clips[1]["pose"])
        self.assertNotIn("batas", self.clips[0])

    def test_tolak_irisan_dan_penanda_di_luar_klip(self):
        with self.assertRaises(ValueError):
            exercises(self.clips, dict(self.study, irisan=[[1, 0, 3, 2, 0, 2]]))
        self.study["latihan"][0]["pose"][-1][0] = self.clips[0]["n"]
        with self.assertRaises(ValueError):
            exercises(self.clips, self.study)

    def test_ekspor_pertahankan_dua_pose_satu_frame(self):
        rows = exercises(self.clips, self.study)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "latihan.csv"
            export_csv(path, rows, self.fps, 24, 101)
            with path.open(encoding="utf-8-sig", newline="") as f:
                lines = list(csv.DictReader(f))
        self.assertEqual(len(lines), sum(len(r["pose"]) for r in rows))
        same = [r for r in lines if r["klip"] == "52" and r["frame_blender"] == "113"]
        self.assertEqual([r["frame_sumber"] for r in same], ["130", "131"])
        self.assertTrue(all(r["frame_bersama"] == "ya" for r in same))

    def test_pencarian_tanpa_video(self):
        self.assertEqual(self.fps, 25)
        self.assertEqual([c["id"] for c in self.clips], list(range(1, 66)))
        self.assertEqual(len({c["file"] for c in self.clips}), 65)
        self.assertEqual(sum(c["n"] for c in self.clips), 8739)
        for clip in self.clips:
            with self.subTest(id=clip["id"]):
                frames = [p[0] for p in clip["pose"]]
                self.assertEqual(frames, sorted(set(frames)))
                self.assertGreaterEqual(len(frames), 3)
                self.assertTrue(0 <= frames[0] < frames[-1] < clip["n"])
                self.assertTrue(all(note.strip() for _, note in clip["pose"]))
                self.assertTrue(clip["arahan"].strip())

    def test_tunjuk_24fps(self):
        keys = timeline(self.clips[46], self.fps, 24, 101)
        self.assertEqual([target for _, target, _ in keys], [101, 105, 109, 120, 124, 128])

    def test_preview_tanpa_render(self):
        with tempfile.TemporaryDirectory() as folder:
            self.assertIsNone(preview(Path(folder)))

    def test_popo_sesuai_timeline(self):
        reel = preview()
        self.assertIsNotNone(reel)
        self.assertEqual(reel["fps"], 24)
        studies = reel["studies"]
        self.assertEqual(len({s["action"] for s in studies}), len(studies))
        self.assertEqual(len({s["id"] for s in studies}), len(studies))
        cursor = 1
        for s in studies:
            clip = self.clips[s["id"] - 1]
            keys = timeline(clip, self.fps, reel["fps"], cursor)
            self.assertEqual(s["source"], [keys[0][0], keys[-1][0]])
            self.assertEqual((s["start"], s["end"]), (cursor, keys[-1][1]))
            cursor = s["end"] + 1
        self.assertEqual(cursor - 1, 406)

    def test_konversi_tanpa_akumulasi_pembulatan(self):
        source = {"pose": [(i, str(i)) for i in range(101)]}
        keys = timeline(source, 25, 30, 1)
        self.assertEqual(keys[-1], (100, 121, "100"))
        self.assertEqual(keys[25], (25, 31, "25"))
