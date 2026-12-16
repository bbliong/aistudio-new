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

    def test_rangkaian_lari_gelombang1(self):
        folder = FOLDER.parent / "gerak-lari"
        shots = json.loads((folder / "gerak.json").read_text(encoding="utf8"))
        expected_actions = [
            "AN_Popo_run_chase",
            "AN_Popo_stairs_hesitate",
            "AN_Popo_delayed_chase",
            "AN_Popo_run_to_cam",
            "AN_Popo_hallway_duo",
            "AN_Popo_run_front_read",
            "AN_Popo_start_sprint",
            "AN_Popo_spin_star",
            "AN_Popo_side_dodge",
            "AN_Popo_bed_glide",
            "AN_Popo_air_float",
            "AN_Popo_prone_land",
            "AN_Popo_kick_pivot",
            "AN_Popo_spin_brake",
            "AN_Popo_back_to_side",
            "AN_Popo_high_arm_sway",
            "AN_Popo_walk_to_crawl",
            "AN_Popo_crawl_to_stand",
        ]
        self.assertEqual([s["action"] for s in shots], expected_actions)
        expected_clips = [[7],[8],[23],[38],[54],[55],[59],[13],[54],[63],[64],[64],[14],[16],[19],[24],[9],[20]]
        self.assertEqual([s["clips"] for s in shots], expected_clips)
        cursor = 1
        for shot in shots:
            self.assertEqual(shot["start"], cursor)
            frames = shot["qaFrames"]
            self.assertEqual(frames, sorted(set(frames)))
            self.assertEqual(len(frames), 6)
            self.assertTrue(cursor <= frames[0] < frames[-1] <= shot["end"])
            cursor = shot["end"] + 1
        self.assertEqual(cursor - 1, 924)
        props_by_action = {s["action"]: s["prop"] for s in shots}
        for act in ("AN_Popo_run_chase", "AN_Popo_stairs_hesitate", "AN_Popo_delayed_chase",
                    "AN_Popo_hallway_duo", "AN_Popo_side_dodge", "AN_Popo_bed_glide",
                    "AN_Popo_prone_land", "AN_Popo_walk_to_crawl", "AN_Popo_crawl_to_stand"):
            self.assertIsNotNone(props_by_action[act], f"Missing prop/partner on {act}")
        page = (folder / "index.html").read_text(encoding="utf8")
        self.assertIn("const shots=" + json.dumps(shots) + ";", page)
        self.assertIn("Popo_Lari.mp4", page)
        self.assertNotIn("Popo_Fisik", page)
        for name in ["Popo_Lari.blend", "Popo_Lari.mp4", "Pose.png", "Ringkas.png",
                     "gerak.json", "index.html", "README.md"]:
            self.assertGreater((folder / name).stat().st_size, 0, f"Empty/missing {name}")

    def test_rangkaian_benda_gelombang2(self):
        folder = FOLDER.parent / "gerak-benda"
        shots = json.loads((folder / "gerak.json").read_text(encoding="utf8"))
        expected_actions = [
            "AN_Popo_ball_stand",
            "AN_Popo_table_peek",
            "AN_Popo_ball_balance",
            "AN_Popo_chair_ride",
            "AN_Popo_cheek_talk",
            "AN_Popo_low_rise_cross",
            "AN_Popo_ball_bounce_duo",
            "AN_Popo_ball_push",
            "AN_Popo_ball_stairs",
            "AN_Popo_ball_peek",
            "AN_Popo_table_hold_talk",
            "AN_Popo_book_release",
            "AN_Popo_push_chair_board",
        ]
        self.assertEqual([s["action"] for s in shots], expected_actions)
        expected_clips = [[1], [2], [26], [29], [31], [53], [3], [27], [28], [40], [44], [48], [57]]
        self.assertEqual([s["clips"] for s in shots], expected_clips)
        cursor = 1
        for shot in shots:
            self.assertEqual(shot["start"], cursor)
            frames = shot["qaFrames"]
            self.assertEqual(frames, sorted(set(frames)))
            self.assertEqual(len(frames), 6)
            self.assertTrue(cursor <= frames[0] < frames[-1] <= shot["end"])
            self.assertIsNotNone(shot["prop"], f"Missing prop on {shot['action']}")
            cursor = shot["end"] + 1
        self.assertEqual(cursor - 1, 812)
        page = (folder / "index.html").read_text(encoding="utf8")
        self.assertIn("const shots=" + json.dumps(shots) + ";", page)
        self.assertIn("Popo_Benda.mp4", page)
        self.assertNotIn("Popo_Fisik", page)
        for name in ["Popo_Benda.blend", "Popo_Benda.mp4", "Pose.png", "Ringkas.png",
                     "gerak.json", "index.html", "README.md"]:
            self.assertGreater((folder / name).stat().st_size, 0, f"Empty/missing {name}")

    def test_rangkaian_interaksi_gelombang3(self):
        folder = FOLDER.parent / "gerak-interaksi"
        shots = json.loads((folder / "gerak.json").read_text(encoding="utf8"))
        expected_actions = [
            "AN_Popo_carry_to_prone",
            "AN_Popo_swing_child",
            "AN_Popo_lift_from_ball",
            "AN_Popo_chair_to_hug",
            "AN_Popo_eye_level_talk",
            "AN_Popo_wait_left_behind",
            "AN_Popo_laugh_together",
            "AN_Popo_kneel_touch_shoulder",
            "AN_Popo_head_pat_receive",
            "AN_Popo_door_peek_turns",
            "AN_Popo_palms_respond",
            "AN_Popo_let_runner_pass",
            "AN_Popo_hug_two_stairs",
            "AN_Popo_join_group_huddle",
        ]
        self.assertEqual([s["action"] for s in shots], expected_actions)
        expected_clips = [[3], [4], [4], [64], [21], [32], [35], [36], [39], [42], [50], [58], [61], [62]]
        self.assertEqual([s["clips"] for s in shots], expected_clips)
        cursor = 1
        for shot in shots:
            self.assertEqual(shot["start"], cursor)
            frames = shot["qaFrames"]
            self.assertEqual(frames, sorted(set(frames)))
            self.assertEqual(len(frames), 6)
            self.assertTrue(cursor <= frames[0] < frames[-1] <= shot["end"])
            self.assertIsNotNone(shot["prop"], f"Missing prop on {shot['action']}")
            cursor = shot["end"] + 1
        self.assertEqual(cursor - 1, 860)
        page = (folder / "index.html").read_text(encoding="utf8")
        self.assertIn("const shots=" + json.dumps(shots) + ";", page)
        self.assertIn("Popo_Interaksi.mp4", page)
        self.assertNotIn("Popo_Fisik", page)
        for name in ["Popo_Interaksi.blend", "Popo_Interaksi.mp4", "Pose.png", "Ringkas.png",
                     "gerak.json", "index.html", "README.md"]:
            self.assertGreater((folder / name).stat().st_size, 0, f"Empty/missing {name}")

    def test_rangkaian_akting_gelombang4(self):
        folder = FOLDER.parent / "gerak-akting"
        shots = json.loads((folder / "gerak.json").read_text(encoding="utf8"))
        expected_actions = [
            "AN_Popo_prone_follow_ball",
            "AN_Popo_hold_doubt_gaze",
            "AN_Popo_explain_to_hip",
            "AN_Popo_balustrade_turn",
            "AN_Popo_focus_art_and_person",
            "AN_Popo_plead_hands_cheek",
            "AN_Popo_redirect_invite_lr",
            "AN_Popo_seated_answer",
        ]
        self.assertEqual([s["action"] for s in shots], expected_actions)
        expected_clips = [[10], [11], [22], [30], [33], [41], [51], [65]]
        self.assertEqual([s["clips"] for s in shots], expected_clips)
        cursor = 1
        for shot in shots:
            self.assertEqual(shot["start"], cursor)
            frames = shot["qaFrames"]
            self.assertEqual(frames, sorted(set(frames)))
            self.assertEqual(len(frames), 6)
            self.assertTrue(cursor <= frames[0] < frames[-1] <= shot["end"])
            self.assertIsNotNone(shot["prop"], f"Missing prop on {shot['action']}")
            cursor = shot["end"] + 1
        self.assertEqual(cursor - 1, 556)
        page = (folder / "index.html").read_text(encoding="utf8")
        self.assertIn("const shots=" + json.dumps(shots) + ";", page)
        self.assertIn("Popo_Akting.mp4", page)
        self.assertNotIn("Popo_Fisik", page)
        for name in ["Popo_Akting.blend", "Popo_Akting.mp4", "Pose.png", "Ringkas.png",
                     "gerak.json", "index.html", "README.md"]:
            self.assertGreater((folder / name).stat().st_size, 0, f"Empty/missing {name}")
