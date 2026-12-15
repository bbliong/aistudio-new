"""Check Popo's exported timeline and the local viewer without starting Blender."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "characters/popo/gerak-fisik"


class GerakFisik(unittest.TestCase):
    def setUp(self):
        self.shots = json.loads((FOLDER / "gerak.json").read_text(encoding="utf8"))

    def test_timeline_dan_frame_pilihan(self):
        cursor = 1
        for shot in self.shots:
            self.assertEqual(shot["start"],cursor)
            poses = shot["qaFrames"]
            self.assertEqual(poses,sorted(set(poses)))
            self.assertTrue(cursor <= poses[0] < poses[-1] <= shot["end"])
            cursor = shot["end"] + 1
        self.assertEqual(cursor,519)
        self.assertEqual(len({s["action"] for s in self.shots}),6)
        animal = self.shots[-1]
        self.assertEqual(animal["action"],"AN_Popo_feline")
        self.assertEqual(animal["end"]-animal["start"]+1,6*24)

    def test_pemutar_portabel(self):
        template = ROOT / "tools/halo_cats/physical_player.html.in"
        page = template.read_text(encoding="utf8").replace("__SHOTS__",json.dumps(self.shots))
        self.assertEqual((FOLDER / "index.html").read_text(encoding="utf8"),page)
        for name in ["Popo_Fisik.blend","Popo_Fisik.mp4","Popo_Empat_Kaki.mp4",
                     "Pose.png","Empat_Kaki.png"]:
            self.assertGreater((FOLDER / name).stat().st_size,0)

    def test_rangkaian_kucing(self):
        folder = FOLDER.parent / "gerak-kucing"
        shots = json.loads((folder / "gerak.json").read_text(encoding="utf8"))
        self.assertEqual([s["action"] for s in shots],
                         ["AN_Popo_wake","AN_Popo_stretch","AN_Popo_wash","AN_Popo_pounce"])
        cursor = 1
        for shot in shots:
            self.assertEqual(shot["start"],cursor)
            frames = shot["qaFrames"]
            self.assertEqual(frames,sorted(set(frames)))
            self.assertEqual(len(frames),6)
            self.assertTrue(cursor <= frames[0] < frames[-1] <= shot["end"])
            cursor = shot["end"]+1
        self.assertEqual(cursor-1,13*24)
        self.assertEqual(shots[-1]["prop"],"Bola mini")
        page = (folder / "index.html").read_text(encoding="utf8")
        self.assertIn("const shots="+json.dumps(shots)+";",page)
        self.assertNotIn("Popo_Fisik",page)
        for name in ["Popo_Kucing.mp4","Popo_Kucing.blend","Pose.png","Ringkas.png"]:
            self.assertGreater((folder / name).stat().st_size,0)
