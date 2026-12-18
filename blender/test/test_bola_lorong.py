import importlib.util
import json
import sys
import unittest
from decimal import Decimal
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools/halo_cats"))
from lorong_timing import runner_path, smooth, track

SKILL = ROOT.parent / ".agents/skills/halo-scene"
spec = importlib.util.spec_from_file_location("halo_scene_make", SKILL / "scripts/make.py")
make = importlib.util.module_from_spec(spec)
spec.loader.exec_module(make)
plan_spec = importlib.util.spec_from_file_location("halo_scene_plan", SKILL / "scripts/plan.py")
plan = importlib.util.module_from_spec(plan_spec)
plan_spec.loader.exec_module(plan)


class HaloSceneSkill(unittest.TestCase):
    def test_custom_scene_clock(self):
        seconds = list(map(Decimal, ("1.5", ".5", "1.25", ".75")))
        self.assertEqual(plan.timeline(seconds, 24), [(1, 36), (37, 48), (49, 78), (79, 96)])
        # Rounding each span separately would lose a frame here.
        self.assertEqual(plan.timeline([Decimal(".1")] * 3, 24)[-1], (6, 7))
        with self.assertRaises(ValueError):
            plan.timeline([Decimal(".001")], 24)

    def test_plan_without_media(self):
        args = ["plan.py", "sejuk", "1", "2", "--fps", "30", "--contact", "45"]
        with patch.object(sys, "argv", args), patch("builtins.print") as output:
            plan.main()
            output.assert_any_call("Frame uji awal", [1, 30, 31, 44, 45, 46, 90])

    def test_palette_and_cast(self):
        morning = json.loads((SKILL / "assets/pagi.json").read_text())
        dusk = json.loads((SKILL / "assets/senja.json").read_text())
        self.assertEqual(make.validate(morning), {})
        self.assertEqual(make.validate(dusk)["FFF0BC"], "FFE4CB")
        self.assertEqual(make.validate(dusk)["FFD49D"], "F5CDA4")
        for change in ({"id": "../x"}, {"lead": morning["partner"]}, {"lead": "Naoki"},
                       {"palette": {"wall": "red"}}, {"palette": {"floor": ["FFFFFF"]}},
                       {"palette": {"typo": "AABBCC"}}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                make.validate({**morning, **change})

    def test_no_render_by_default(self):
        with patch.object(sys, "argv", ["make.py", str(SKILL / "assets/pagi.json")]), \
                patch.object(make.subprocess, "run") as run, patch("builtins.print"):
            make.main()
            run.assert_not_called()

    def test_preview_frames_and_sheet(self):
        self.assertTrue({43, 44, 45, 52, 53, 135, 136}.issubset(make.STILLS["qa"]))
        self.assertTrue(all(f in range(1, 193, 2) for f in make.MOVIE_POSES))
        with patch.object(Path, "is_file", return_value=True), patch.object(make.subprocess, "run") as run:
            make.encode("ffmpeg", ROOT, "movie", "sample")
            movie, sheet = [call.args[0] for call in run.call_args_list]
            self.assertEqual(movie[-1], "sample.mp4")
            self.assertEqual(sheet[-1], "Pose.png")
            self.assertIn("tile=3x4", sheet[sheet.index("-vf")+1])


class BolaLorong(unittest.TestCase):
    def test_eased_holds_and_eye_opening(self):
        self.assertEqual([smooth(t) for t in (-1, .5, 2)], [0, .5, 1])
        keys = [(55, 0), (59, 1), (74, 1), (75, 0)]
        self.assertEqual([track(f, *keys) for f in (1, 57, 72, 74, 75, 90)],
                         [0, .5, 1, 1, 0, 0])

    def test_accelerate_run_and_stop_without_reversing(self):
        for pop, end in [(True, -12.21), (False, -14.17)]:
            start, stop, x = runner_path(pop)
            self.assertEqual(x(1), x(start))
            self.assertAlmostEqual(x(stop), end)
            self.assertEqual(x(stop), x(192))
            self.assertTrue(all(x(f) > x(f+1) for f in range(start, stop)))

    def test_profile_separation_and_front_camera(self):
        _, _, popo = runner_path(True)
        _, _, ido = runner_path(False)
        self.assertGreater(popo(51) - ido(51), .9)
        self.assertLess(abs(popo(85) - ido(85)), .4)
        self.assertTrue((ROOT / "scenes/bola-lorong/Bola_Lorong.blend").is_file())
