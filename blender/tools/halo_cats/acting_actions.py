"""Popo Wave 4 subtle acting, gaze-lead & dialogue studies (8 actions, 24 fps).

Completes the full 71/71 catalog in docs/bluey-reference/gerak-65/latihan.json:
  1. #10 prone_follow_ball     (56f) — Mata mengikuti bola saat badan rebah
  2. #11 hold_doubt_gaze       (60f) — Menahan tatapan ketika ragu
  3. #22 explain_to_hip        (80f) — Menjelaskan lalu bertolak pinggang
  4. #30 balustrade_turn       (72f) — Menoleh di balik pagar tangga
  5. #33 focus_art_and_person  (72f) — Berganti fokus antara gambar dan orang
  6. #41 plead_hands_cheek     (68f) — Memohon sambil menempelkan tangan ke pipi
  7. #51 redirect_invite_lr    (76f) — Mengalihkan ajakan dari kiri ke kanan
  8. #65 seated_answer         (72f) — Menjawab sambil tetap duduk
Total: 8 actions / 556 frames (23.17 s at 24 fps).

Partner cast (loaded cleanly as copies without altering source packs):
- ARM_Bobol (scale 0.94 in #33, 0.86 in #51)
- ARM_Ido   (scale 0.78 in #51)
"""
from math import cos, pi, radians, sin
import bpy
from mathutils import Vector
from interaction_actions import InteractionShot, PartnerShot
from locomotion_actions import _smoothstep


class ActingShot(InteractionShot):
    """Popo acting shot helper with bone-following hand IK and asymmetric brow control."""

    def lock_hand_to_bone(
        self,
        bone_name,
        side,
        samples,
        local_wrist,
        local_dir,
        pose="Buka",
        weight=0.65,
        elbow=None,
    ):
        """Drive IK_Hand to follow an animated bone (e.g. Head for cheek touch, Hips for akimbo)."""
        name = "IK_Hand" + side
        rest = self.b[name].bone.matrix_local
        ori = rest.to_3x3()
        for t, mix in samples:
            bpy.context.scene.frame_set(self.frame(t))
            ref = self.b[bone_name]
            transform = ref.matrix @ ref.bone.matrix_local.inverted()
            wrist_world = transform @ Vector(local_wrist)
            dir_world = (transform.to_3x3() @ Vector(local_dir)).normalized()
            q = ori.col[1].rotation_difference(dir_world)
            rot = ori.transposed() @ q.to_matrix() @ ori
            self.key(t, name, "location", rest.inverted() @ wrist_world)
            self.key(t, name, "rotation_euler", rot.to_euler("XYZ"))
            self.key(t, name, "IK", mix)
            for pname in ("Kepal", "Buka", "Tunjuk", "Genggam"):
                self.key(t, "Hand" + side, pname, weight if pname == pose else 0.0)
            if elbow is not None:
                self.move(t, "Pole_Elbow" + side, *elbow)

    def brows_asym(self, t, left_y=0.0, right_y=0.0, left_rot=0.0, right_rot=0.0):
        """Set independent eyebrow lift (in mm-equivalent *0.001) and tilt (deg)."""
        self.move(t, "Brow.L", 0.0, left_y * 0.001)
        self.rot(t, "Brow.L", z=left_rot)
        self.move(t, "Brow.R", 0.0, right_y * 0.001)
        self.rot(t, "Brow.R", z=right_rot)


# ============================================================================
# 1. #10 — Mata mengikuti bola saat badan rebah (56f)
# ============================================================================

def prone_follow_ball(p, prop):
    """#10 — Mata mengikuti bola saat badan rebah (56f).

    Markers: F1 dagu rendah -> F16 mata setengah turun -> F24 benda masuk dari kanan ->
    F32 bola lewat tepat di depan wajah -> F47 mata terbuka dan tatapan turun -> F56 settle.
    Arahan: Kunci pipi terhadap lantai, geser pupil mengikuti tepi bola.
    Beri kelopak sedikit jeda saat sasaran lewat.
    """
    rug = prop.sub("rug")
    rug(1, (0.0, 0.15, 0.0))
    rug(56, (0.0, 0.15, 0.0))

    # Ball rolls smoothly across the floor in front of Popo's face (+X right -> -X left)
    # Radius = 0.349 * 0.78 = 0.2722; y = -1.56 clears Popo's nose/paws cleanly without clipping.
    R = 0.349 * 0.78
    ball_y = -1.56

    def ball_x(t):
        if t <= 16:
            return 3.15
        if t <= 48:
            u = _smoothstep((t - 16) / 32.0)
            # Linear-ish roll across face so F24 ~ +1.55 (enters right), F32 ~ 0.0 (front of face), F42 ~ -1.80
            v = 0.35 * u + 0.65 * ((t - 16) / 32.0)
            return 3.15 - 5.95 * v
        u = _smoothstep((t - 48) / 8.0)
        return -2.80 - 0.25 * u

    for t in range(1, 57):
        bx = ball_x(t)
        prop(t, (bx, ball_y, R))
        prop.rot(t, (0.0, bx / R, 0.0))

    # Popo lies prone on the floor (z=0.0) with right cheek/chin locked steady against floor.
    # Hips z=0.40, pitch=84 deg -> belly/chin low on floor, head stays anchored (deviation < 0.05).
    quad_rows = []
    for t in range(1, 57):
        breath = 0.008 * sin(2.0 * pi * (t - 1) / 32.0)
        tail_sw = 10.0 * sin(2.0 * pi * (t - 1) / 40.0)
        # Keep Head nod/turn/tilt rock-steady so cheek/chin remains locked to floor throughout!
        quad_rows.append((
            t, 0.0, 0.30, 0.42 + breath, 84.0 - 0.8 * breath * 50.0,
            10.0, -24.0, 22.0, 6.0 + 4.0 * sin(2.0 * pi * t / 36.0), tail_sw,
        ))
    p.quad_posture(quad_rows)

    # Hind feet rest naturally flat on floor behind Popo (lift=0.01 -> Foot.z ~ 0.22 > 0.175)
    for side, s in ((".L", 1), (".R", -1)):
        for t in (1, 28, 56):
            p.foot(t, side, s * 0.12, 0.01, -0.34, s * 14.0)
            p.move(t, "Pole_Knee" + side, s * 0.42, 0.0, 0.05)

    # Forepaws rest flat on floor beside cheeks/chin (z=0.17 clears floor surface cleanly)
    for t in (1, 28, 56):
        p.paw(t, ".L", 1.0, (0.44, -0.76, 0.18), (-0.12, -0.92, -0.36), 0.30)
        p.paw(t, ".R", 1.0, (-0.42, -0.74, 0.18), (0.14, -0.92, -0.36), 0.30)
        p.move(t, "Pole_Elbow.L", 0.44, -0.32, 0.30)
        p.move(t, "Pole_Elbow.R", -0.44, -0.32, 0.30)

    # Gaze leads & tracks ball edge across screen (+X -> 0 -> -X), with eyelid pause at F31-35!
    p.eyes(1, 24, -44, top=0.20, brow=4)
    p.eyes(16, 18, -52, top=0.46, low=0.08, brow=2)       # F16: mata setengah turun
    p.eyes(21, 92, -16, top=0.18, brow=10)                # F21: pupil mendahului sebelum bola masuk F24!
    p.eyes(24, 88, -14, top=0.10, brow=12)                # F24: bola masuk dari kanan (+X)
    p.eyes(28, 48, -12, top=0.14, brow=10)
    p.eyes(32, 0, -10, top=0.34, low=0.10, brow=8)        # F32: bola tepat di depan wajah + jeda kelopak!
    p.eyes(35, -36, -14, top=0.28, brow=8)                # jeda kelopak singkat saat melintas
    p.eyes(40, -82, -20, top=0.08, brow=10)               # pupil mengikuti ke tepi kiri
    p.eyes(47, -64, -56, top=0.04, brow=6)                # F47: mata terbuka & tatapan turun
    p.eyes(56, -48, -62, top=0.06, brow=4)

    # Quiet subdued mouth
    p.mouth((1, 0.0), (24, 0.05), (32, 0.10), (42, 0.04), (56, 0.0))

    # Subtle ear response as ball rolls past right -> left
    p.ear_wave(
        [(1, -8, -12), (16, -12, -14), (24, 4, -8), (32, 6, -4), (42, -6, 2), (56, -10, -12)],
        56,
    )


# ============================================================================
# 2. #11 — Menahan tatapan ketika ragu (60f)
# ============================================================================

def hold_doubt_gaze(p, prop):
    """#11 — Menahan tatapan ketika ragu (60f).

    Markers: F1 mulut tertutup -> F9 bibir membulat -> F24 bibir mengecil ->
    F39 mulut menutup -> F55 pandangan tetap tinggi -> F60 tatapan lepas tipis setelah rahang tertutup.
    Arahan: Tahan Head dan tinggi alis. Pakai perubahan bukaan mulut sebagai aksen kecil,
    tutup rahang sebelum tatapan lepas.
    """
    prop(1, (0.0, 0.05, 0.0))
    prop(60, (0.0, 0.05, 0.0))

    # Feet firmly planted; tiny hesitant weight shift while Head stays rock-steady F1-54!
    for t in (1, 30, 60):
        p.foot(t, ".L", 0.02, 0.0, 0.0)
        p.foot(t, ".R", -0.02, 0.0, 0.0)

    for t, x, h, bow, lean, twist in [
        (1,  -0.020, -0.042, -2.0,  2.0, -5.0),
        (20, -0.026, -0.048, -2.5,  2.5, -5.0),
        (40, -0.018, -0.045, -2.0,  2.0, -4.5),
        (54, -0.014, -0.046, -1.5,  1.5, -4.0),
        (60,  0.004, -0.052,  1.5, -1.0, -1.0),
    ]:
        p.body_at(t, x, h, bow, lean, twist)

    # Head HELD steady from F1 to F54 (deviation < 1.5 deg), tiny release only at F58-60 after jaw closes!
    for t, nod, turn, tilt in [
        (1,  -5.5, 9.0, 4.0),
        (24, -5.5, 9.0, 4.0),
        (39, -5.5, 9.0, 4.0),
        (54, -5.0, 8.5, 3.5),
        (60,  2.0, 1.0, 1.0),
    ]:
        p.head(t, nod, turn, tilt)

    # Hesitant clasped-front / tucked arms with gentle breathing
    tuck_l = (20, -14, -18, -26, 0, "Genggam", 0.45)
    tuck_r = (20, -14, -18, -26, 0, "Genggam", 0.45)
    p.arms(1, tuck_l, tuck_r)
    p.arms(24, (22, -16, -20, -28, 0, "Genggam", 0.52), (22, -16, -20, -28, 0, "Genggam", 0.52))
    p.arms(45, tuck_l, tuck_r)
    p.arms(60, (16, -8, -12, -18, 0, "Buka", 0.25), (16, -8, -12, -18, 0, "Buka", 0.25))

    # Gaze HELD HIGH (y=+68..+72) & Brow height HELD steady from F1..54!
    # Jaw closes completely at F39 -> Gaze stays high through F54 -> Gaze releases at F57-60!
    p.eyes(1,  36, 70, top=0.14, low=0.06, brow=15)
    p.eyes(9,  38, 72, top=0.12, low=0.06, brow=15)
    p.eyes(24, 36, 70, top=0.14, low=0.08, brow=15)
    p.eyes(39, 36, 70, top=0.16, low=0.08, brow=15)   # Mouth already closed, gaze still high!
    p.eyes(54, 34, 68, top=0.16, low=0.06, brow=15)   # F54-55: pandangan tetap tinggi
    p.eyes(56, 12, 24, top=0.68, brow=12)             # Soft blink begins release
    p.eyes(60, -18, -26, top=0.10, brow=8)            # Tatapan lepas setelah rahang tertutup!
    # Keep worried/doubt brow tilt consistent F1-54 (inner brow up gently)
    for t in (1, 24, 39, 54):
        p.brows_asym(t, left_y=15.0, right_y=15.0, left_rot=-7.5, right_rot=7.5)
    p.brows_asym(60, left_y=8.0, right_y=8.0, left_rot=-2.0, right_rot=2.0)

    # Small mouth accent: closed F1 -> rounded open F9 -> smaller F24 -> CLOSED at F39..60!
    p.mouth(
        (1, 0.0), (5, 0.16), (9, 0.40), (15, 0.34), (24, 0.20),
        (32, 0.08), (39, 0.0), (48, 0.0), (55, 0.0), (60, 0.0),
    )

    p.ear_wave([(1, -8, -8), (18, -10, -9), (39, -9, -10), (54, -8, -8), (60, -3, -3)], 60)
    p.tail_follow(60, [(1, 4, -8), (20, 3, -12), (40, 4, -6), (55, 5, -10), (60, 6, -4)])


# ============================================================================
# 3. #22 — Menjelaskan lalu bertolak pinggang (80f)
# ============================================================================

def explain_to_hip(p, prop):
    """#22 — Menjelaskan lalu bertolak pinggang (80f).

    Markers: F1 tangan di sisi -> F14 melihat ke atas -> F28 kelopak turun ->
    F42 dua tangan di depan dada -> F58 tangan turun -> F72 satu tangan di pinggang (kiri bebas).
    Arahan: Angkat siku untuk memberi ruang di depan dada. Saat turun, satu tangan kembali ke
    pinggang dan satu dibiarkan bebas.
    """
    prop(1, (0.0, 0.05, 0.0))
    prop(80, (0.0, 0.05, 0.0))

    for t in (1, 40, 80):
        p.foot(t, ".L", 0.02, 0.0, 0.0)
        p.foot(t, ".R", -0.02, 0.0, 0.0)

    # Body weight shifts: neutral -> thoughtful lean -> open explain -> confident hip-shift!
    for t, x, h, bow, lean, twist in [
        (1,   0.000, -0.036,  0.0,  0.0,   4.0),
        (14,  0.022, -0.030, -3.5, -2.5,   8.0),
        (28,  0.015, -0.055,  3.0, -1.5,   6.0),
        (42,  0.000, -0.034,  4.0,  1.0,  -4.0),
        (50, -0.018, -0.042,  3.5,  2.0,  -6.0),
        (58, -0.025, -0.056,  2.0,  2.5,   0.0),
        (66, -0.048, -0.038, -1.5,  5.5,  -8.0),
        (74, -0.052, -0.040, -1.5,  6.0,  -8.0),
        (80, -0.050, -0.040, -1.5,  5.5,  -8.0),
    ]:
        p.body_at(t, x, h, bow, lean, twist)

    # Head follows gaze: looks up thoughtfully F14 -> dips F28 -> animated explain F42 -> confident F72
    for t, nod, turn, tilt in [
        (1,   0.0,  4.0,  0.0),
        (14, -12.0, 12.0, -4.0),
        (24, -10.0, 10.0, -3.0),
        (29,  5.0,  2.0,  3.0),
        (36, -2.0, -8.0, -3.0),
        (44, -4.0, -6.0,  4.0),
        (52,  1.0, -2.0, -2.0),
        (58,  4.0,  4.0,  2.0),
        (68, -2.0, 14.0, -4.0),
        (80, -2.0, 13.0, -3.5),
    ]:
        p.head(t, nod, turn, tilt)

    # Arms: F1 at sides -> F36-50 raised elbows creating clear open chest space ->
    # F58 hands drop -> F64-80 right hand locked to hip via IK, left hand stays relaxed & free!
    p.arms(1)
    p.arms(14, (16, 4, -8, -10, 0, "Buka", 0.25), (16, 4, -8, -10, 0, "Buka", 0.25))
    p.arms(28, (26, 10, -14, -18, 0, "Buka", 0.35), (26, 10, -14, -18, 0, "Buka", 0.35))
    # Elbows lifted high & out for open space in front of chest!
    p.arms(36, (62, 32, -28, -42, 6, "Buka", 0.88), (60, 30, -26, -40, 6, "Buka", 0.88))
    p.arms(42, (72, 36, -32, -46, 8, "Buka", 0.94), (70, 34, -30, -44, 8, "Buka", 0.94))
    p.arms(48, (58, 28, -24, -36, 4, "Buka", 0.82), (72, 34, -30, -44, 8, "Buka", 0.92))
    # Both hands drop cleanly at F58 before right hand places on waist
    p.arms(58, (22, 6, -12, -16, 0, "Buka", 0.35), (24, 6, -10, -14, 0, "Buka", 0.30))
    # Left arm stays FREE & relaxed with soft expressive sway at F66-80!
    p.arm(66, ".L", 22, 8, -12, -16, 4, "Buka", 0.45)
    p.arm(74, ".L", 26, 10, -14, -18, 4, "Buka", 0.50)
    p.arm(80, ".L", 20, 6, -10, -14, 2, "Buka", 0.40)

    # Right hand IK locked firmly to Popo's right waist/hip on F66-80 with clear akimbo elbow triangle!
    p.key(1, "IK_Hand.R", "IK", 0.0)
    p.key(58, "IK_Hand.R", "IK", 0.0)
    p.key(1, "IK_Hand.L", "IK", 0.0)
    p.key(80, "IK_Hand.L", "IK", 0.0)
    p.lock_hand_to_bone(
        "Hips", ".R",
        [(62, 0.65)] + [(t, 1.0) for t in range(65, 81)],
        local_wrist=(-0.42, -0.05, 0.96),
        local_dir=(0.76, -0.25, -0.58),
        pose="Kepal",
        weight=0.65,
        elbow=(-1.15, -0.18, 0.34),
    )

    # Gaze leads every head shift: up at F11 -> front at F33 -> confident eye contact F62!
    p.eyes(1,  18, 6, brow=8)
    p.eyes(11, 46, 76, brow=16)                           # Gaze leads looking up (3f before F14)
    p.eyes(23, 42, 72, brow=14)
    p.eyes(28, 12, -18, top=0.52, low=0.14, brow=8)       # F28: kelopak turun
    p.eyes(33, -36, 14, top=0.04, brow=14)                # Gaze leads back to listener before F36
    p.eyes(42, -26, 18, brow=16)
    p.eyes(54, 10, 8, brow=12)
    p.eyes(62, 48, 16, low=0.18, curve=0.45, brow=14)     # Gaze leads confident hip-pose
    p.eyes(74, 44, 14, low=0.22, curve=0.58, brow=15)
    p.eyes(80, 42, 12, low=0.20, curve=0.52, brow=14)

    # Speech cadence during explanation, closing cleanly into confident smile
    p.mouth(
        (1, 0.06), (14, 0.14), (24, 0.04), (32, 0.0), (37, 0.42),
        (42, 0.64), (47, 0.24), (52, 0.50), (58, 0.12), (65, 0.04), (74, 0.14), (80, 0.08),
    )

    p.ear_wave([(1, 2, 2), (14, 10, 8), (28, -6, -6), (42, 12, 12), (58, -4, -4), (68, 10, 6), (80, 6, 4)], 80)
    p.tail_follow(80, [(1, 8, 4), (16, 10, 12), (30, 6, -4), (44, 14, -14), (58, 8, 8), (70, 14, 18), (80, 12, 14)])


# ============================================================================
# 4. #30 — Menoleh di balik pagar tangga (72f)
# ============================================================================

def balustrade_turn(p, prop):
    """#30 — Menoleh di balik pagar tangga (72f).

    Markers: F1 kepala miring -> F14 mata setengah tertutup -> F26 menoleh (pupil F23 dulu!) ->
    F48 menahan pandangan -> F64 mata terbuka -> F72 settle.
    Arahan: Tentukan titik pandang di sela pagar. Dahulukan pupil, putar kepala lalu tahan dagu
    pada tinggi yang menjaga mata terbaca.
    """
    prop(1, (0.0, 0.0, 0.0))
    prop(72, (0.0, 0.0, 0.0))

    # Popo sits on the rear stair landing (top z=0.56, y=+0.08..+0.96) behind balustrade (y=-0.82).
    # Hips lifted onto step (h=+0.15 -> Hips.z ~ 0.88; Head eyes sit cleanly at z ~ 2.25 in railing gap!).
    for t in range(1, 73):
        if t <= 24:
            u = _smoothstep((t - 1) / 23.0)
            twist = -10.0 - 2.0 * u
            lean = 4.0 + 1.5 * u
            bow = 2.0
        elif t <= 38:
            u = _smoothstep((t - 24) / 14.0)
            twist = -12.0 + 22.0 * u
            lean = 5.5 - 8.5 * u
            bow = 2.0 - 3.0 * u
        else:
            u = _smoothstep((t - 38) / 34.0)
            twist = 10.0 - 1.5 * u
            lean = -3.0 + 1.0 * u
            bow = -1.0 + 0.5 * u
        p.body_at(t, 0.02, 0.14, bow, lean, twist, back=0.38)

    # Feet rest naturally on step behind lower panel (within 0.44 leg reach of Hips back=0.38, h=0.14)
    for t in (1, 36, 72):
        p.foot(t, ".L", 0.05, 0.36, -0.06, 12.0)
        p.foot(t, ".R", -0.05, 0.36, -0.06, -12.0)

    # Arms rest relaxed on knees / step behind panel
    p.arms(1, (22, -10, -22, -30, 0, "Buka", 0.30), (22, -10, -22, -30, 0, "Buka", 0.30))
    p.arms(26, (26, -6, -18, -26, 0, "Buka", 0.35), (20, -10, -22, -28, 0, "Buka", 0.30))
    p.arms(48, (28, -4, -16, -24, 0, "Buka", 0.40), (22, -8, -20, -26, 0, "Buka", 0.32))
    p.arms(72, (24, -6, -18, -26, 0, "Buka", 0.35), (22, -8, -20, -26, 0, "Buka", 0.32))

    # Head: tilted left F1-24 -> turns RIGHT at F26-36 (3f AFTER Gaze leads at F23!)
    # Chin height kept level (nod in [-4, +4]) so eyes stay cleanly framed in balustrade gap!
    for t, nod, turn, tilt in [
        (1,   3.0, -18.0, 10.0),
        (14,  4.0, -20.0, 11.0),
        (24,  3.5, -18.0,  9.5),   # Head still left at F24 while Gaze already shifted right at F23!
        (30, -1.0,   6.0, -1.0),
        (36, -2.5,  22.0, -4.5),   # Turn completed, chin level
        (48, -2.0,  22.0, -4.0),   # Menahan pandangan
        (64, -3.0,  18.0, -2.5),
        (72, -2.0,  16.0, -2.0),
    ]:
        p.head(t, nod, turn, tilt)

    # Gaze LEADS head turn! F14 half-closed -> F23 pupils dart right (+86) before head turns F26!
    p.eyes(1,  -44,  4, top=0.14, brow=6)
    p.eyes(14, -48, -6, top=0.48, low=0.10, brow=2)       # F14: mata setengah tertutup
    p.eyes(20, -42, -4, top=0.40, low=0.08, brow=4)
    p.eyes(23,  86, 12, top=0.10, brow=12)                # F23: PUPIL MENDAHULUI 3f sebelum kepala menoleh!
    p.eyes(30,  62, 10, top=0.04, brow=14)
    p.eyes(38,  46, 10, top=0.04, brow=12)
    p.eyes(48,  44, 10, top=0.06, brow=12)                # F48: menahan pandangan
    p.eyes(55,  42, 10, smile=1.0, brow=10)               # Natural blink
    p.eyes(58,  44, 12, top=0.02, brow=14)
    p.eyes(64,  38, 12, top=0.0, brow=15)                 # F64: mata terbuka penuh
    p.eyes(72,  34, 10, top=0.02, brow=12)

    p.mouth((1, 0.0), (24, 0.06), (34, 0.12), (48, 0.04), (64, 0.14), (72, 0.06))
    p.ear_wave([(1, -4, 4), (14, -8, -4), (25, 10, 8), (36, 12, 10), (50, 8, 6), (64, 10, 10), (72, 6, 6)], 72)
    p.tail_follow(72, [(1, 10, -24), (24, 8, -28), (36, 14, 18), (54, 12, 12), (72, 10, 10)])


# ============================================================================
# 5. #33 — Berganti fokus antara gambar dan orang (72f)
# ============================================================================

def focus_art_and_person(p, prop):
    """#33 — Berganti fokus antara gambar dan orang (72f).

    Markers: F1 melihat ke samping dekat kertas -> F13 mendongak -> F24 mulut terbuka ->
    F47 tatapan turun ke kertas -> F70 tatapan naik kembali -> F72 settle.
    Arahan: Beri dua target Gaze. Batasi kemiringan Head ke bawah agar mata tidak tertutup
    moncong saat kembali membaca.
    Partner: ARM_Bobol (scale=0.94) stands attentively at right (+X = +1.18).
    """
    rug = prop.sub("rug")
    rug(1, (0.25, 0.0, 0.0))
    rug(72, (0.25, 0.0, 0.0))
    rug.scale(1, (1.18, 1.12, 1.0))
    rug.scale(72, (1.18, 1.12, 1.0))

    # Drawing desk sits cleanly in front of seated Popo with comfortable clearance from Bobol
    prop(1, (-0.54, -0.78, 0.0))
    prop(72, (-0.54, -0.78, 0.0))
    prop.rot(1, (0.0, 0.0, 0.12))
    prop.rot(72, (0.0, 0.0, 0.12))

    # Popo sits comfortably on the rug at x=-0.72, y=+0.08 facing slightly right (+12 deg)
    for t in range(1, 73):
        p.root_at(t, -0.72, 0.08, 0.0, 0.0, 12.0, 0.0)
        if t <= 12:
            bow, lean, twist = 12.0, 2.0, -4.0
        elif t <= 38:
            u = _smoothstep((t - 12) / 10.0)
            bow = 12.0 - 10.0 * u
            lean = 2.0 - 5.0 * u
            twist = -4.0 + 18.0 * u
        elif t <= 64:
            u = _smoothstep((t - 38) / 10.0)
            bow = 2.0 + 10.0 * u
            lean = -3.0 + 5.0 * u
            twist = 14.0 - 16.0 * u
        else:
            u = _smoothstep((t - 64) / 7.0)
            bow = 12.0 - 9.0 * u
            lean = 2.0 - 4.5 * u
            twist = -2.0 + 15.0 * u
        p.body_at(t, 0.0, -0.26, bow, lean, twist)

    # Seated legs tucked on rug (lift=0.04 -> Foot.z ~ 0.25 > 0.175)
    for t in (1, 36, 72):
        p.foot(t, ".L", 0.16, 0.05, 0.16, 22.0)
        p.foot(t, ".R", -0.16, 0.05, 0.16, -22.0)
        p.move(t, "Pole_Knee.L", 0.36, -0.18, 0.18)
        p.move(t, "Pole_Knee.R", -0.36, -0.18, 0.18)

    # Right hand rests directly on the low drawing desk beside the paper (z=0.73 wrist, palm flush on z=0.52!)
    for t in (1, 24, 48, 72):
        p.world_paw(
            t, ".R", 1.0,
            (-1.00, -0.34, 0.73),
            (0.28, -0.62, -0.73),
            rx=-0.72, ry=0.08, rz=0.0, yaw_deg=12.0, close=0.25,
            elbow=(-0.38, -0.10, 0.36),
        )
    p.key(1, "IK_Hand.L", "IK", 0.0)
    p.key(72, "IK_Hand.L", "IK", 0.0)
    p.arm(1,  ".L", 28, -8, -26, -34, 0, "Buka", 0.45)
    p.arm(14, ".L", 40, 14, -22, -26, 4, "Buka", 0.65)
    p.arm(24, ".L", 58, 22, -24, -28, 6, "Buka", 0.85)    # Showing/explaining drawing to Bobol!
    p.arm(36, ".L", 44, 16, -20, -24, 2, "Buka", 0.70)
    p.arm(48, ".L", 26, -8, -26, -34, 0, "Tunjuk", 0.75)  # Pointing subtly at detail on sheet
    p.arm(62, ".L", 28, -6, -24, -32, 0, "Buka", 0.45)
    p.arm(70, ".L", 50, 18, -22, -26, 4, "Buka", 0.80)

    # Head pitch downward STRICTLY CAPPED <= 14 deg so eyes are NEVER occluded by muzzle!
    # Target 1 (drawing): nod=+13, turn=-6; Target 2 (Bobol): nod=-10, turn=+26
    for t, nod, turn, tilt in [
        (1,   13.0, -6.0,  3.0),   # Reading drawing (capped downward pitch!)
        (10,  12.5, -5.0,  2.5),   # Still down at F10 while Gaze leads up at F10!
        (14,  -9.0, 24.0, -5.0),   # F13-14: mendongak menatap Bobol
        (24, -10.5, 26.0, -6.0),   # Talking excitedly to Bobol
        (38,  -8.5, 24.0, -4.5),
        (44,  -6.5, 20.0, -3.5),   # Still up at F44 while Gaze leads down at F44!
        (48,  13.5, -4.0,  3.0),   # F47-48: kembali ke gambar (capped <= 14 deg!)
        (64,  13.0, -3.0,  2.5),
        (67,  12.0, -2.5,  2.0),   # Still on paper at F67 while Gaze leads up at F66!
        (70,  -9.5, 25.0, -5.0),   # F70: mendongak kembali ke Bobol!
        (72,  -9.5, 25.0, -5.0),
    ]:
        p.head(t, nod, turn, tilt)

    # TWO distinct Gaze targets, each LEADING Head by 3 frames!
    p.eyes(1,  -22, -76, top=0.06, brow=8)                 # Target 1: drawing sheet
    p.eyes(8,  -20, -72, top=0.06, brow=8)
    p.eyes(10,  78,  48, top=0.02, brow=16)                # GAZE LEADS UP to Bobol (3f before F13)!
    p.eyes(14,  72,  46, top=0.0, brow=16)
    p.eyes(24,  70,  48, low=0.16, curve=0.40, brow=18)    # Warm animated gaze at Bobol
    p.eyes(38,  68,  44, brow=14)
    p.eyes(44, -24, -80, top=0.08, brow=8)                 # GAZE LEADS DOWN to paper (3f before F47)!
    p.eyes(48, -22, -78, top=0.06, brow=10)
    p.eyes(63, -20, -74, top=0.06, brow=10)
    p.eyes(66,  80,  50, top=0.0, brow=16)                 # GAZE LEADS UP back to Bobol (4f before F70)!
    p.eyes(70,  74,  48, low=0.18, curve=0.45, brow=18)
    p.eyes(72,  72,  46, low=0.18, curve=0.45, brow=16)

    p.mouth(
        (1, 0.04), (13, 0.14), (20, 0.42), (24, 0.62), (30, 0.28),
        (35, 0.48), (42, 0.08), (48, 0.02), (62, 0.04), (70, 0.34), (72, 0.24),
    )
    p.ear_wave([(1, 4, 2), (14, 14, 12), (26, 16, 14), (48, 4, 2), (60, 6, 4), (70, 14, 12)], 72)
    p.tail_follow(72, [(1, 10, -14), (16, 16, 12), (32, 18, -8), (50, 10, -16), (70, 16, 14)])


def focus_art_and_person_bobol(p):
    """Partner ARM_Bobol (scale=0.94) listens warmly from right (+X=+1.38), nodding & glancing at art (#33)."""
    scale = 0.94
    for t in range(1, 73):
        p.p_root(t, 1.38, 0.10, 0.0, scale, 0.0, -30.0, 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)
        lean = 4.0 + 2.5 * sin(2.0 * pi * (t - 1) / 48.0)
        p.body_at(t, 0.0, -0.045, 7.0, lean, -8.0)

    p.p_arms(1,  (22, 8, -14, -18, 0), (20, 6, -12, -16, 0))
    p.p_arms(26, (30, 12, -18, -24, 2), (26, 10, -14, -20, 0))
    p.p_arms(50, (24, 8, -16, -20, 0), (22, 8, -14, -18, 0))
    p.p_arms(72, (32, 12, -18, -24, 2), (24, 8, -14, -18, 0))

    # Bobol looks at Popo -> glances down at paper when Popo points -> nods warmly at Popo
    for t, nod, turn, tilt in [
        (1,  12.0, -18.0,  4.0),
        (16,  8.0, -22.0, -4.0),
        (26, 12.0, -22.0, -6.0),   # Friendly nod listening
        (36,  7.0, -20.0, -3.0),
        (50, 18.0, -24.0,  4.0),   # Glances down toward drawing sheet
        (66,  9.0, -22.0, -4.0),
        (72,  8.0, -22.0, -4.0),
    ]:
        p.head(t, nod, turn, tilt)

    p.p_eyes(1,  -68, -42, brow=10)
    p.p_eyes(14, -74, -22, brow=14)
    p.p_eyes(28, -72, -18, blink=0.0, brow=16)
    p.p_eyes(32, -72, -18, blink=1.0, brow=16)
    p.p_eyes(35, -72, -20, blink=0.0, brow=14)
    p.p_eyes(48, -76, -64, brow=12)
    p.p_eyes(68, -72, -20, brow=16)
    p.mouth((1, 0.08), (28, 0.24), (40, 0.14), (52, 0.10), (70, 0.28), (72, 0.22))
    p.ear_wave([(1, 4, 4), (24, 12, 10), (50, 6, 6), (70, 12, 10)], 72)
    p.tail_follow(72, [(1, 10, 6), (26, 14, -10), (50, 10, 8), (72, 14, -6)])


# ============================================================================
# 6. #41 — Memohon sambil menempelkan tangan ke pipi (68f)
# ============================================================================

def plead_hands_cheek(p, prop):
    """#41 — Memohon sambil menempelkan tangan ke pipi (68f).

    Markers: F1 tangan ke pipi -> F20 alis dalam naik -> F39 pandangan tetap ke atas ->
    F68 pose masih tertahan.
    Arahan: Buat target IK_Hand mengikuti tulang kepala. Pertahankan jarak telapak ke pipi
    ketika alis naik dan kepala mendongak.
    """
    prop(1, (0.0, 0.05, 0.0))
    prop(68, (0.0, 0.05, 0.0))

    for t in (1, 34, 68):
        p.foot(t, ".L", 0.03, 0.0, 0.0)
        p.foot(t, ".R", -0.03, 0.0, 0.0)

    # Gentle forward pleading posture; shoulders lift slightly so arms reach cheeks naturally
    for t in range(1, 69):
        u_in = _smoothstep((t - 1) / 22.0)
        breath = 0.008 * sin(2.0 * pi * (t - 1) / 34.0)
        p.body_at(t, 0.015 * sin(2.0 * pi * t / 44.0), -0.048 + breath, 5.0 + 2.5 * u_in, 2.5 * u_in, 3.0)
        p.rot(t, "Shoulder.L", -6.0, 0.0, -10.0)
        p.rot(t, "Shoulder.R", -6.0, 0.0,  10.0)

    # Head tilts gently and looks UP progressively (F1 -4 deg -> F20 -11 deg -> F39-68 -14 deg)
    for t, nod, turn, tilt in [
        (1,   -4.0, 4.0, 5.0),
        (12,  -7.5, 4.5, 6.5),
        (20, -11.5, 5.0, 8.0),   # F20: alis dalam naik & kepala mendongak
        (39, -14.0, 5.0, 7.5),   # F39: pandangan tetap ke atas
        (54, -13.5, 4.5, 7.0),
        (68, -13.0, 4.5, 6.5),   # F68: pose masih tertahan
    ]:
        p.head(t, nod, turn, tilt)

    # BOTH IK_Hands follow Head bone transform every frame so palm-to-cheek distance stays CONSTANT!
    all_frames = [(t, 1.0) for t in range(1, 69)]
    p.lock_hand_to_bone(
        "Head", ".L", all_frames,
        local_wrist=(0.48, -0.37, 1.77),
        local_dir=(-0.22, -0.18, 0.96),
        pose="Buka",
        weight=0.62,
        elbow=(0.34, -0.26, 0.20),
    )
    p.lock_hand_to_bone(
        "Head", ".R", all_frames,
        local_wrist=(-0.48, -0.37, 1.77),
        local_dir=(0.22, -0.18, 0.96),
        pose="Buka",
        weight=0.62,
        elbow=(-0.34, -0.26, 0.20),
    )

    # Pleading eyes: Gaze leads up early, inner brows rise high at F20 & stay held through F68!
    p.eyes(1,  6, 56, top=0.0, low=0.10, curve=0.28, brow=12)
    p.eyes(15, 6, 76, top=0.0, low=0.14, curve=0.35, brow=18)   # Gaze leads up ahead of F20 peak
    p.eyes(20, 6, 80, top=0.0, low=0.16, curve=0.40, brow=22)   # F20: alis dalam naik tinggi!
    p.eyes(30, 6, 80, top=0.0, low=0.16, curve=0.40, brow=22)
    p.eyes(32, 6, 80, smile=1.0, brow=22)                       # Cute pleading blink
    p.eyes(35, 6, 82, top=0.0, low=0.16, curve=0.42, brow=23)
    p.eyes(39, 6, 82, top=0.0, low=0.18, curve=0.44, brow=23)   # F39: pandangan tetap ke atas
    p.eyes(54, 6, 80, top=0.0, low=0.18, curve=0.44, brow=22)
    p.eyes(68, 6, 80, top=0.0, low=0.18, curve=0.42, brow=22)   # F68: pose masih tertahan
    # Pronounced inner-brow-up pleading tilt (Brow.L tilted -, Brow.R tilted +)
    for t, by, rot in [(1, 12.0, 6.0), (15, 19.0, 11.0), (20, 23.0, 14.0), (39, 24.0, 15.0), (68, 23.0, 14.0)]:
        p.brows_asym(t, left_y=by, right_y=by, left_rot=-rot, right_rot=rot)

    p.mouth((1, 0.08), (16, 0.18), (24, 0.26), (34, 0.12), (48, 0.20), (60, 0.14), (68, 0.14))
    p.ear_wave([(1, -8, -8), (20, -14, -14), (39, -12, -12), (54, -14, -14), (68, -12, -12)], 68)
    p.tail_follow(68, [(1, 8, -10), (18, 12, 14), (36, 10, -14), (54, 12, 12), (68, 10, -8)])


# ============================================================================
# 7. #51 — Mengalihkan ajakan dari kiri ke kanan (76f)
# ============================================================================

def redirect_invite_lr(p, prop):
    """#51 — Mengalihkan ajakan dari kiri ke kanan (76f).

    Markers: F1 mata setengah tertutup -> F18 melirik kiri sambil membuka tangan ->
    F36 telapak rendah & mulut terbuka -> F54 tatapan ke kanan & tangan naik ->
    F72 tangan turun & mata melirik kiri -> F76 settle.
    Arahan: Pindah Gaze lebih dulu. Arahkan telapak terbuka sedikit ke atas saat tangan naik,
    kemudian turunkan saat berpindah lawan bicara.
    Partners: ARM_Ido at screen-left (-X=-1.52), ARM_Bobol at screen-right (+X=+1.52).
    """
    prop(1, (0.0, 0.05, 0.0))
    prop(76, (0.0, 0.05, 0.0))
    prop.scale(1, (1.28, 1.10, 1.0))
    prop.scale(76, (1.28, 1.10, 1.0))

    for t in (1, 38, 76):
        p.foot(t, ".L", 0.02, 0.0, 0.0)
        p.foot(t, ".R", -0.02, 0.0, 0.0)

    # Graceful torso redirection: center -> left (Ido) -> center transition -> right (Bobol) -> slight left check
    for t, x, h, bow, lean, twist in [
        (1,   0.000, -0.036, 1.0,  0.0,   0.0),
        (10, -0.015, -0.042, 2.0,  1.5,  -4.0),
        (18, -0.052, -0.034, 3.0,  4.0, -16.0),   # Inviting left (Ido)
        (28, -0.046, -0.038, 2.5,  3.5, -14.0),
        (36, -0.008, -0.052, 3.5,  0.5,  -2.0),   # Transition center, hands low, speaking
        (46,  0.014, -0.046, 2.0, -1.5,   4.0),
        (54,  0.054, -0.034, 3.0, -4.0,  16.0),   # Inviting right (Bobol)
        (64,  0.046, -0.038, 2.5, -3.5,  14.0),
        (72, -0.010, -0.046, 2.0,  1.0,  -4.0),   # Hands drop, glancing back left
        (76, -0.014, -0.044, 1.5,  1.5,  -6.0),
    ]:
        p.body_at(t, x, h, bow, lean, twist)

    # Head follows Gaze with 3-4 frame lag on EVERY left <-> right switch!
    for t, nod, turn, tilt in [
        (1,   2.0,   0.0,  0.0),
        (13,  2.0,  -3.0,  1.0),   # Still nearly centered at F13 while Gaze already went LEFT (-90)!
        (18, -2.0, -24.0,  5.0),   # Turned left toward Ido
        (28, -1.0, -22.0,  4.0),
        (36,  3.0,  -4.0,  0.0),   # Passing through center while talking
        (47,  2.0,   2.0, -1.0),   # Still nearly centered at F47 while Gaze already went RIGHT (+90)!
        (54, -2.0,  25.0, -5.0),   # Turned right toward Bobol
        (64, -1.0,  22.0, -4.0),
        (69,  1.0,  14.0, -2.0),   # Still right at F69 while Gaze already glances back LEFT (-82)!
        (73,  1.0, -10.0,  2.5),
        (76,  1.0, -12.0,  3.0),
    ]:
        p.head(t, nod, turn, tilt)

    # Arms: screen-left = Hand.R (-X); screen-right = Hand.L (+X).
    # Open palm tilted slightly upward (wrist=-18, Buka=0.92) when inviting, lowered during transition!
    invite_palm = (66, 24, -28, -26, -18, "Buka", 0.92)
    soft_assist = (28, 12, -16, -20, -6,  "Buka", 0.55)
    low_talk    = (22, 10, -16, -22, -8,  "Buka", 0.50)
    rest_arm    = (16,  4, -10, -14,  0,  "Buka", 0.30)

    p.arms(1,  rest_arm,    rest_arm)
    p.arms(12, rest_arm,    (32, 14, -18, -20, -8, "Buka", 0.60))
    p.arms(18, soft_assist, invite_palm)          # F18: right arm (-X, screen-left) raised open palm up!
    p.arms(26, soft_assist, invite_palm)
    p.arms(36, low_talk,    low_talk)             # F36: palms lowered during speaker switch
    p.arms(45, (30, 12, -18, -20, -8, "Buka", 0.58), rest_arm)
    p.arms(54, invite_palm, soft_assist)          # F54: left arm (+X, screen-right) raised open palm up!
    p.arms(62, invite_palm, soft_assist)
    p.arms(72, low_talk,    rest_arm)             # F72: hand lowered again
    p.arms(76, rest_arm,    rest_arm)

    # GAZE ALWAYS LEADS: F1 half-closed -> F13 left -> F47 right -> F69 back left!
    p.eyes(1,   0,   2, top=0.42, low=0.08, brow=6)       # F1: mata setengah tertutup
    p.eyes(9,  -8,   4, top=0.34, low=0.06, brow=8)
    p.eyes(13, -90, 12, top=0.04, brow=14)                # F13: GAZE LEADS LEFT (5f ahead of F18 peak)
    p.eyes(18, -74, 14, low=0.18, curve=0.45, brow=16)
    p.eyes(28, -68, 12, low=0.14, curve=0.35, brow=14)
    p.eyes(36, -12,  6, top=0.10, brow=12)                # Transition speaking
    p.eyes(43,  16,  8, top=0.10, brow=12)
    p.eyes(47,  92, 14, top=0.02, brow=15)                # F47: GAZE LEADS RIGHT (7f ahead of F54 peak)
    p.eyes(54,  76, 14, low=0.18, curve=0.48, brow=16)
    p.eyes(64,  68, 12, low=0.14, curve=0.35, brow=14)
    p.eyes(69, -84, 10, top=0.06, brow=13)                # F69: GAZE LEADS BACK LEFT before F72-73!
    p.eyes(76, -68, 10, low=0.14, curve=0.32, brow=12)

    p.mouth(
        (1, 0.04), (16, 0.34), (24, 0.46), (32, 0.22), (36, 0.56),
        (44, 0.14), (52, 0.42), (58, 0.52), (66, 0.16), (72, 0.08), (76, 0.04),
    )
    p.ear_wave([(1, 0, 0), (18, 8, 12), (36, 4, 4), (54, 12, 8), (72, 4, 6), (76, 4, 4)], 76)
    p.tail_follow(76, [(1, 8, 0), (18, 14, 18), (36, 8, 2), (54, 14, -18), (72, 10, 12), (76, 8, 8)])


def redirect_invite_lr_ido(p):
    """Partner ARM_Ido (scale=0.78) at screen-left (-X=-1.86) responds happily when invited at F18-36 (#51)."""
    scale = 0.78
    for t in range(1, 77):
        p.p_root(t, -1.86, -0.10, 0.0, scale, 0.0, 32.0, 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)
        excite = _smoothstep((t - 16) / 10.0) * (1.0 - 0.5 * _smoothstep((t - 38) / 14.0))
        p.body_at(t, 0.0, -0.04 + 0.02 * excite, 4.0 * excite, -3.0 * excite, 6.0 * excite)

    p.p_arms(1,  (18, 6, -10, -14, 0), (18, 6, -10, -14, 0))
    p.p_arms(22, (42, 14, -20, -24, 4), (36, 12, -16, -20, 2))
    p.p_arms(44, (22, 8, -12, -16, 0), (22, 8, -12, -16, 0))
    p.p_arms(76, (28, 10, -14, -18, 2), (24, 8, -12, -16, 0))

    for t, nod, turn, tilt in [
        (1,  0.0, 16.0,  0.0), (22, -6.0, 20.0, -6.0), (30, 5.0, 18.0, 4.0),
        (54, -2.0, 26.0, -2.0), (74, -4.0, 18.0, -4.0),
    ]:
        p.head(t, nod, turn, tilt)

    p.p_eyes(1,  56, 12, brow=10)
    p.p_eyes(22, 64, 18, brow=18)
    p.p_eyes(27, 64, 18, blink=1.0, brow=18)
    p.p_eyes(30, 64, 18, blink=0.0, brow=16)
    p.p_eyes(54, 72, 14, brow=12)
    p.p_eyes(74, 62, 16, brow=16)
    p.mouth((1, 0.08), (24, 0.42), (38, 0.14), (56, 0.10), (74, 0.28))
    p.ear_wave([(1, 4, 4), (24, 14, 14), (54, 6, 6), (74, 10, 10)], 76)
    p.tail_follow(76, [(1, 10, -6), (24, 18, 16), (48, 10, -8), (74, 14, 10)])


def redirect_invite_lr_bobol(p):
    """Partner ARM_Bobol (scale=0.86) at screen-right (+X=+1.86) perks up when invited at F54-68 (#51)."""
    scale = 0.86
    for t in range(1, 77):
        p.p_root(t, 1.86, -0.10, 0.0, scale, 0.0, -32.0, 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)
        excite = _smoothstep((t - 48) / 10.0) * (1.0 - 0.35 * _smoothstep((t - 68) / 8.0))
        p.body_at(t, 0.0, -0.04 + 0.02 * excite, 4.0 * excite, 3.0 * excite, -6.0 * excite)

    p.p_arms(1,  (18, 6, -10, -14, 0), (18, 6, -10, -14, 0))
    p.p_arms(40, (20, 6, -10, -14, 0), (20, 6, -10, -14, 0))
    p.p_arms(58, (38, 12, -18, -22, 2), (44, 14, -22, -26, 4))
    p.p_arms(76, (26, 8, -14, -18, 0), (28, 10, -14, -18, 0))

    for t, nod, turn, tilt in [
        (1,  0.0, -16.0, 0.0), (22, -2.0, -24.0, 2.0), (50, -4.0, -18.0, 4.0),
        (58, -6.0, -20.0, 6.0), (65, 5.0, -18.0, -4.0), (76, -2.0, -20.0, 2.0),
    ]:
        p.head(t, nod, turn, tilt)

    p.p_eyes(1,  -56, 10, brow=10)
    p.p_eyes(22, -70, 12, brow=12)
    p.p_eyes(54, -64, 18, brow=18)
    p.p_eyes(60, -64, 18, blink=1.0, brow=18)
    p.p_eyes(63, -64, 18, blink=0.0, brow=16)
    p.p_eyes(76, -60, 14, brow=14)
    p.mouth((1, 0.06), (24, 0.12), (56, 0.44), (66, 0.24), (76, 0.16))
    p.ear_wave([(1, 4, 4), (24, 6, 6), (56, 14, 14), (76, 8, 8)], 76)
    p.tail_follow(76, [(1, 10, 6), (26, 10, -6), (58, 18, -16), (76, 12, 8)])


# ============================================================================
# 8. #65 — Menjawab sambil tetap duduk (72f)
# ============================================================================

def seated_answer(p, prop):
    """#65 — Menjawab sambil tetap duduk (72f).

    Markers: F1 lengan lebar & mata menyipit -> F12 mata terbuka -> F22 kedua lengan tetap terbuka ->
    F42 kelopak turun & mulut terbuka -> F60 mata merem & satu siku turun (lengan lain tetap terbuka!) ->
    F68 mata terbuka -> F72 settle.
    Arahan: Pertahankan tinggi Hips relatif ke kasur. Gerakkan satu siku turun saat mata menutup,
    biarkan lengan lain masih terbuka.
    """
    # Pastel mattress at origin (top surface z=0.36; pillow on -X, folded blanket on +X)
    prop(1, (0.0, 0.10, 0.0))
    prop(72, (0.0, 0.10, 0.0))

    # Hips height stays CONSTANT relative to mattress surface (h = -0.215 -> Hips.z ~ 0.518)!
    # Upper torso breathes & sways expressively while pelvis remains planted on the mattress!
    for t in range(1, 73):
        sway = 5.0 * sin(2.0 * pi * (t - 1) / 36.0)
        if t <= 36:
            bow = 2.0 + 2.0 * sin(2.0 * pi * t / 28.0)
            twist = 6.0 * sin(2.0 * pi * t / 36.0)
        elif t <= 62:
            u = _smoothstep((t - 36) / 22.0)
            bow = 2.0 + 4.0 * u
            twist = 6.0 - 12.0 * u
        else:
            u = _smoothstep((t - 62) / 10.0)
            bow = 6.0 - 4.0 * u
            twist = -6.0 + 8.0 * u
        p.body_at(t, 0.0, -0.215, bow, sway * 0.6, twist)

    # Legs seated comfortably atop mattress (lift=0.19 -> Foot.z ~ 0.40, cleanly above mattress z=0.36)
    for t in (1, 36, 72):
        p.foot(t, ".L", 0.18, 0.19, 0.22, 22.0)
        p.foot(t, ".R", -0.18, 0.19, 0.22, -22.0)
        p.move(t, "Pole_Knee.L", 0.36, -0.16, 0.26)
        p.move(t, "Pole_Knee.R", -0.36, -0.16, 0.26)

    # Arms: BOTH wide open F1-48 -> at F56-62 RIGHT elbow drops while eyes close, LEFT arm stays WIDE OPEN!
    wide_l = (78, 22, -10, -14, 4, "Buka", 0.92)
    wide_r = (78, 22, -10, -14, 4, "Buka", 0.92)
    wide_l_high = (82, 24, -8, -12, 5, "Buka", 0.94)
    drop_r = (18, 6, -12, -18, 0, "Buka", 0.32)

    p.arms(1,  wide_l, wide_r)
    p.arms(12, wide_l_high, (80, 22, -8, -12, 4, "Buka", 0.92))
    p.arms(22, wide_l, wide_r)                              # F22: kedua lengan tetap terbuka!
    p.arms(36, wide_l_high, (76, 20, -10, -14, 4, "Buka", 0.88))
    p.arms(48, wide_l, (72, 18, -12, -16, 3, "Buka", 0.82))
    # One elbow (Right) drops cleanly as eyes close at F58-62; Left stays wide open!
    p.arms(56, wide_l, (34, 10, -12, -18, 1, "Buka", 0.50))
    p.arms(60, wide_l, drop_r)                              # F60: satu siku turun, lengan lain tetap terbuka!
    p.arms(68, (74, 20, -10, -14, 4, "Buka", 0.88), drop_r)
    p.arms(72, (72, 20, -10, -14, 4, "Buka", 0.85), drop_r)

    # Head nods warmly while answering
    for t, nod, turn, tilt in [
        (1,  -4.0,  6.0, -4.0),
        (12, -7.0,  8.0,  3.0),
        (22, -5.0,  2.0, -3.0),
        (36, -3.0, -6.0,  4.0),
        (42,  2.0, -4.0,  5.0),
        (60,  5.0,  6.0, -6.0),
        (68, -4.0,  6.0,  2.0),
        (72, -3.0,  5.0,  1.5),
    ]:
        p.head(t, nod, turn, tilt)

    # Eyes: F1 squinted happy -> F12 open -> F42 eyelids lower + talking -> F60 closed -> F68 open!
    p.eyes(1,  18, 12, top=0.14, low=0.34, curve=0.82, brow=16)  # F1: mata menyipit ceria
    p.eyes(9,  24, 18, top=0.06, low=0.14, curve=0.35, brow=16)  # Gaze brightens before F12
    p.eyes(12, 22, 16, top=0.0,  low=0.04, curve=0.10, brow=18)  # F12: mata terbuka
    p.eyes(22, 12, 14, top=0.0,  low=0.08, curve=0.22, brow=16)
    p.eyes(36, -16, 10, top=0.12, low=0.10, brow=14)
    p.eyes(42, -12,  6, top=0.40, low=0.14, curve=0.32, brow=12) # F42: kelopak turun + mulut terbuka
    p.eyes(52,   8,  8, top=0.26, brow=14)
    p.eyes(58,  18, 10, smile=1.0, brow=16)                      # F58-62: mata merem saat siku kanan turun!
    p.eyes(62,  18, 10, smile=1.0, brow=16)
    p.eyes(66,  22, 14, top=0.14, brow=16)
    p.eyes(68,  20, 14, top=0.0,  low=0.10, curve=0.28, brow=16) # F68: mata terbuka kembali!
    p.eyes(72,  18, 12, top=0.02, low=0.12, curve=0.32, brow=14)

    p.mouth(
        (1, 0.32), (12, 0.22), (22, 0.36), (34, 0.16), (42, 0.66),
        (48, 0.44), (54, 0.24), (60, 0.38), (68, 0.20), (72, 0.14),
    )
    p.ear_wave([(1, 10, 10), (12, 14, 14), (24, 10, 8), (42, 4, 4), (60, -4, 6), (68, 12, 12), (72, 8, 8)], 72)
    p.tail_follow(72, [(1, 12, 14), (22, 16, -14), (42, 10, 12), (60, 14, -10), (72, 12, 8)])


# ============================================================================
# SHOT REGISTRY, PARTNERS, PROPS & CAMERAS
# ============================================================================

SHOTS = [
    (prone_follow_ball,    "Mata mengikuti bola saat badan rebah",     56, [10], [1, 16, 24, 32, 42, 52]),
    (hold_doubt_gaze,      "Menahan tatapan ketika ragu",              60, [11], [1, 9, 24, 39, 52, 59]),
    (explain_to_hip,       "Menjelaskan lalu bertolak pinggang",       80, [22], [1, 14, 28, 42, 58, 74]),
    (balustrade_turn,      "Menoleh di balik pagar tangga",            72, [30], [1, 14, 24, 32, 50, 66]),
    (focus_art_and_person, "Berganti fokus antara gambar dan orang",   72, [33], [1, 13, 24, 36, 48, 70]),
    (plead_hands_cheek,    "Memohon sambil menempelkan tangan pipi",   68, [41], [1, 14, 24, 39, 54, 68]),
    (redirect_invite_lr,   "Mengalihkan ajakan dari kiri ke kanan",    76, [51], [1, 18, 36, 48, 56, 72]),
    (seated_answer,        "Menjawab sambil tetap duduk",              72, [65], [1, 12, 22, 42, 60, 69]),
]

PARTNERS = {
    focus_art_and_person: [("bobol", 0.94, focus_art_and_person_bobol, False)],
    redirect_invite_lr:   [
        ("ido",   0.78, redirect_invite_lr_ido,   False),
        ("bobol", 0.86, redirect_invite_lr_bobol, False),
    ],
}

PROPS = {
    prone_follow_ball:    ("ball",          0.78, True),
    hold_doubt_gaze:      ("rug",           1.00, False),
    explain_to_hip:       ("rug",           1.00, False),
    balustrade_turn:      ("balustrade",    1.00, False),
    focus_art_and_person: ("drawing_sheet", 1.00, False),
    plead_hands_cheek:    ("rug",           1.00, False),
    redirect_invite_lr:   ("rug",           1.00, False),
    seated_answer:        ("mattress",      1.00, False),
}

EXTRA_PROPS = {
    prone_follow_ball:    [("rug", "rug", 1.00, False)],
    focus_art_and_person: [("rug", "rug", 1.00, False)],
}

# Per-action camera specification: (azimuth_deg, cam_z, ortho_scale, look_x, look_y, look_z)
CAMERAS = {
    prone_follow_ball:    (12, 1.35, 3.65,  0.00, -0.55, 0.62),
    hold_doubt_gaze:      (14, 2.05, 2.65,  0.02, -0.10, 1.72),
    explain_to_hip:       (6,  1.95, 3.85, -0.06, -0.05, 1.34),
    balustrade_turn:      (0,  2.20, 3.45,  0.00, -0.20, 1.75),
    focus_art_and_person: (10, 2.00, 4.75,  0.22, -0.18, 1.18),
    plead_hands_cheek:    (10, 2.08, 2.75,  0.00, -0.10, 1.72),
    redirect_invite_lr:   (4,  2.05, 5.55,  0.00, -0.08, 1.32),
    seated_answer:        (14, 1.85, 3.85,  0.00, -0.02, 1.24),
}
