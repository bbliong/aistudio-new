import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.halo_cats.popo_plan import plan


class TestPopoPlan(unittest.TestCase):
    def test_story(self):
        beats = plan({"lines": [{"pause":3}, {"text":"Apa?"}, {"text":"Ambil!"},
                                {"text":"Wah!"}, {"text":"Taruh!"}, {"text":"Hore!"}]})
        self.assertEqual([b["action"] for b in beats],
                         ["garuk","bicara","ambil","bicara","taruh","lompat"])
        self.assertEqual([b["held"] for b in beats],[False,False,False,True,True,False])
        self.assertEqual(beats[1]["mood"],"penasaran")
        self.assertEqual(beats[3]["mood"],"senang")

    def test_invalid(self):
        for lines in ([], [{"text":"Taruh!"}], [{"text":"Ambil!"}]*2,
                      [{"text":"Ambil!"},{"text":"Lompat!"}], [{"action":"typo"}]):
            with self.assertRaises(ValueError):
                plan({"lines":lines})

    def test_override(self):
        beats = plan({"lines":[{"text":"Jangan ambil!"},{"text":"Hore!", "action":"diam"}]})
        self.assertEqual([b["action"] for b in beats],["bicara","diam"])
