import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.halo_cats.dialog_acting import (
    CATS,
    EXTREME_EMOTIONS,
    acting,
    ease,
    emotion,
    envelope,
    extreme_acting,
    extreme_phase,
)
from tools.halo_cats.dialog_plan import schedule, ROOT


class DialogActingTest(unittest.TestCase):
    def test_question_and_answer(self):
        self.assertEqual(emotion("Oh.", "Mau ikut?"),"warm")
        self.assertEqual(emotion("Jangan!"),"worried")
        self.assertEqual(emotion("Eh, bola?"),"surprise")
        self.assertEqual(emotion("Hore!"),"joy")
        self.assertEqual(emotion("Di mana?"),"curious")
        self.assertEqual(emotion("Hahaha lucu sekali!"),"laugh")
        self.assertEqual(emotion("Huhu aku menangis!"),"cry")
        self.assertEqual(emotion("Aku marah sekali!"),"angry")
        self.assertEqual(emotion("Aku takut gelap!"),"fear")
        self.assertEqual(emotion("Hehe aku malu..."),"shy")
        self.assertEqual((ease(-1),ease(.5),ease(2)),(0,.5,1))

    def test_extreme_three_phases(self):
        self.assertEqual(extreme_phase(9, 54)["phase"], "sebelum")
        self.assertEqual(extreme_phase(26, 54)["phase"], "puncak")
        self.assertEqual(extreme_phase(47, 54)["phase"], "pulih")
        for mood in EXTREME_EMOTIONS:
            seb = extreme_acting(mood, 9, 54)
            pun = extreme_acting(mood, 26, 54)
            pul = extreme_acting(mood, 47, 54)
            self.assertGreater(pun["peak"], 0.9)
            self.assertLess(seb["peak"], 0.25)
            self.assertLess(pul["peak"], 0.25)
            self.assertGreater(sum(pun["mouth"].values()), 0.5)
        self.assertGreater(extreme_acting("laugh", 26, 54)["smileLid"], 0.8)
        self.assertGreater(extreme_acting("cry", 26, 54)["tearAlpha"], 0.9)
        self.assertGreater(extreme_acting("angry", 26, 54)["browRot_L"], 0.3)
        self.assertEqual(extreme_acting("fear", 26, 54)["lidTop_L"], 0.0)
        self.assertGreater(extreme_acting("shy", 26, 54)["blushBoost"], 0.8)

    def test_look_first(self):
        beat = schedule({"lines":[{"speaker":"popo","text":"Lihat bola!"}]})[0]
        first = acting(beat,4,True,1)
        self.assertLess(first["gazeY"],0)
        self.assertEqual(first["pitch"],0)
        self.assertGreater(acting(beat,10,True,1)["pitch"],0)
        self.assertEqual(acting(beat,4,False,-1)["gazeY"],0)

    def test_all_partners(self):
        for name in CATS-{"popo"}:
            b=schedule({"partner":name,"lines":[{"speaker":name,"text":"Eh?"}]})[0]
            self.assertEqual(b["shot"],"wide")
            self.assertTrue((ROOT/f"characters/{name}/gerak-popo/{name.title()}_Gerak_Popo.blend").is_file())

    def test_audio(self):
        path = ROOT/"characters/popo/bicara/contoh.wav"
        values = envelope(path)
        self.assertTrue(0 in values and max(values)>.8)
        b=schedule({"lines":[{"speaker":"ido","text":"Halo","audio":path.name}]},path.parent)[0]
        self.assertEqual(b["end"],len(values)+8)
