import unittest
from tools.halo_cats.dialog_acting import acting, ease, emotion, envelope, CATS
from tools.halo_cats.dialog_plan import schedule, ROOT


class DialogActingTest(unittest.TestCase):
    def test_question_and_answer(self):
        self.assertEqual(emotion("Oh.", "Mau ikut?"),"warm")
        self.assertEqual(emotion("Jangan!"),"worried")
        self.assertEqual(emotion("Eh, bola?"),"surprise")
        self.assertEqual(emotion("Hore!"),"joy")
        self.assertEqual(emotion("Di mana?"),"curious")
        self.assertEqual((ease(-1),ease(.5),ease(2)),(0,.5,1))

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
