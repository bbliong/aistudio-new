import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"tools/halo_cats"))
from kursi_timing import chair_x, reaction


class KursiTawa(unittest.TestCase):
    def test_acting(self):
        for f in range(1,151):
            jaw,blink,_,_,clasp = reaction(f)
            self.assertTrue(all(0 <= v <= 1 for v in (jaw,blink,clasp)))
        for peak in (34,43):
            self.assertGreater(reaction(peak)[0],reaction(peak-3)[0])
        self.assertEqual(reaction(58)[1],1)
        self.assertEqual(reaction(69)[4],1)

    def test_chair_stays_outside_bedroom_before_entry(self):
        left = 24 - 4.48*950/1080/2
        self.assertEqual(chair_x(81),0)
        self.assertLess(chair_x(133)+1.15,left)
        self.assertGreater(chair_x(150)+1.15,left)
