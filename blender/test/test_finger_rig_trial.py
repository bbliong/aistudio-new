"""Uji matematika bobot rig jari trial (tanpa Blender).

Jalankan: python3 -m unittest blender.test.test_finger_rig_trial
atau:     python3 blender/test/test_finger_rig_trial.py
"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools" / "halo_cats"))
from finger_rig_trial import (  # noqa: E402
    CREASE_POINTS,
    FINGERS,
    HAND_PARTS,
    armature_to_paw,
    finger_weights,
    paw_to_armature,
)


def total(fracs):
    return sum(w1 + w2 for w1, w2 in fracs.values())


class FingerWeights(unittest.TestCase):
    def test_total_tidak_pernah_lebih_dari_satu(self):
        for xi in range(-22, 21):
            for di in range(-2, 30):
                fracs = finger_weights(xi / 100.0, di / 100.0)
                self.assertLessEqual(total(fracs), 1.0 + 1e-9, (xi, di, fracs))
                for w1, w2 in fracs.values():
                    self.assertGreaterEqual(w1, 0.0)
                    self.assertGreaterEqual(w2, 0.0)

    def test_telapak_dan_pergelangan_tetap_hand(self):
        # Dekat pergelangan / tengah telapak: bobot jari ~0, Hand utuh.
        self.assertLess(total(finger_weights(0.0, 0.02)), 0.01)
        self.assertLess(total(finger_weights(-0.085, 0.05)), 0.05)

    def test_ujung_jari_didominasi_ruas_ujung_jari_yang_benar(self):
        cases = {"Thumb": (-0.172, 0.182), "Index": (-0.085, 0.292),
                 "Middle": (0.0, 0.306), "Pinky": (0.085, 0.274)}
        for finger, (x, d) in cases.items():
            fracs = finger_weights(x, d)
            self.assertGreater(fracs[finger][1], 0.6, (finger, fracs))
            for other, (w1, w2) in fracs.items():
                if other != finger:
                    self.assertLess(w1 + w2, 0.25, (finger, other, fracs))

    def test_pangkal_jari_didominasi_ruas_pangkal(self):
        fracs = finger_weights(-0.085, 0.19)
        self.assertGreater(fracs["Index"][0], fracs["Index"][1])

    def test_pemetaan_paw_armature_bolak_balik(self):
        for side in (1.0, -1.0):
            for finger, pts in FINGERS.items():
                for x, d, z in pts:
                    xb, yb, zb = paw_to_armature(side, x, d, z)
                    x2, d2, z2 = armature_to_paw(side, xb, yb, zb)
                    self.assertAlmostEqual(x, x2, places=6, msg=finger)
                    self.assertAlmostEqual(d, d2, places=6, msg=finger)
                    self.assertAlmostEqual(z, z2, places=6, msg=finger)


class HandGeometry(unittest.TestCase):
    def test_thumb_is_outside_and_fingertips_are_independent(self):
        for side in (-1, 1):
            tips = [side * paw_to_armature(side, *pts[-1])[0] for pts in FINGERS.values()]
            self.assertEqual(tips, sorted(tips, reverse=True))
        for name, (_, _, (x, d, _)) in FINGERS.items():
            self.assertGreater(finger_weights(x, d)[name][1], 0.98)

    def test_lobus_megar_terpisah(self):
        # Pusat lobus telunjuk/tengah/kelingking berjarak >= 0,08 dengan
        # lebar lobus <= 0,07: ada celah antar-lobus (megar, bukan blob).
        centers = [HAND_PARTS[i][0][0] for i in (2, 3, 4)]
        widths = [2 * HAND_PARTS[i][1][0] for i in (2, 3, 4)]
        for a, b in zip(centers, centers[1:]):
            self.assertGreaterEqual(b - a, 0.08)
        for w in widths:
            self.assertLessEqual(w, 0.07)
        # Revisi v2: lobus jari lebih panjang mendekati target (rd >= 0,068).
        for i in (2, 3, 4):
            self.assertGreaterEqual(HAND_PARTS[i][1][1], 0.068)
        # Ibu jari diagonal di sisi negatif, ujungnya di luar telapak.
        thumb = HAND_PARTS[5][0]
        self.assertLess(thumb[0], -0.10)
        # Garis lekukan telapak di depan permukaan telapak (z > 0,04) dan
        # miring asimetris (turun monoton dari sisi ibu jari), bukan busur
        # simetris yang terbaca seperti senyum.
        for _x, _d, z in CREASE_POINTS:
            self.assertGreater(z, 0.04)
        ds = [d for _x, d, _z in CREASE_POINTS]
        self.assertEqual(ds, sorted(ds, reverse=True))
        self.assertGreater(ds[0] - ds[-1], 0.025)


if __name__ == "__main__":
    unittest.main()
