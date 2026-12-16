import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.halo_cats.dialog_plan import catalog, choose, schedule


class DialogTest(unittest.TestCase):
    def test_catalog(self):
        items = catalog()
        self.assertEqual(len(items),71)
        self.assertEqual(sum(a["soloClean"] for a in items.values()),25)
        beats = schedule({"lines":[{"action":i} for i in range(1,72)]})
        self.assertEqual(beats[-1]["end"],4388)
        self.assertEqual(beats[43]["motion"]["sourceStart"],413)
        self.assertTrue(all(a["end"]+1==b["start"] for a,b in zip(beats,beats[1:])))

    def test_choices(self):
        self.assertEqual(choose("Tolong!"),69)
        self.assertEqual(choose("Jangan lihat!"),65)
        result = schedule({"lines":[{"speaker":"ido","text":"Apa?"},{"cue":"dorong bola"},
                                    {"action":"AN_Popo_leap"}]})
        self.assertEqual([b["motion"]["index"] for b in result],[4,44,9])

    def test_reject_incompatible(self):
        for row in [{"speaker":"popo","text":"Halo","action":44},
                    {"speaker":"ido","text":"Apa?","cue":"lari"},{"text":"Halo"}]:
            with self.assertRaises(ValueError):
                schedule({"lines":[row]})
