import sys
import unittest
from pathlib import Path
from unittest.mock import Mock

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools/halo_cats"))
from draw_act import act
from lorong_timing import track


class Sketsa(unittest.TestCase):
    def test_gesture(self):
        poses = {}
        for f in range(1,201):
            p = Mock()
            act(p,f,track)
            self.assertEqual(p.foot.call_count,2)
            self.assertEqual(p.paw.call_count,2)
            self.assertTrue(0 <= p.mouth.call_args.args[0][1] <= 1)
            poses[f] = (p.eyes.call_args.kwargs, p.paw.call_args.args[3][2])
        self.assertGreater(poses[78][0]["top"],.45)
        self.assertGreater(poses[115][1],poses[78][1]+.5)
        self.assertLess(poses[135][0]["y"],0)
        self.assertGreater(poses[180][0]["y"],0)
        self.assertLess(poses[180][1],1)

