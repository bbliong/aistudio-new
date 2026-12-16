"""Popo Wave 2 support, furniture, and object interaction studies (13 actions, 24 fps).

Audited against docs/bluey-reference/gerak-65/latihan.json (71 total catalog exercises):
- Group A: Tumpuan & Keseimbangan (6): #01, #02, #26, #29, #31, #53
- Group B: Benda (7): #03, #27, #28, #40, #44 (menahan benda di meja), #48, #57
Total: 13 actions / 812 frames (33.83 s at 24 fps).

All actions start at local frame 1 in ARM_Popo armature units and follow the same
standards as physical_actions.py, cat_actions.py, and locomotion_actions.py:
- Root/Hips drive global translation, weight transfer, and body lean/yaw.
- IK_Foot.L/R stay surface-locked during stance (checked 1 frame before/after contact).
- IK_Hand.L/R lock onto ball/table/chair/book/board during contact and release cleanly.
- Gaze leads Head rotation by 2-3 frames.
- Tail.01..04 and Ear/EarTip follow through with staggered lag.
"""
from math import cos, pi, radians, sin
from mathutils import Vector
from locomotion_actions import LocoShot, _smoothstep
from study_actions import FIST, IN, OPEN


class PropShot(LocoShot):
    """Extended shot helper with Root-aware world hand IK and zero-slide walking."""

    def world_paw(
        self,
        t,
        side,
        mix,
        world_wrist,
        world_dir,
        rx=0.0,
        ry=0.0,
        rz=0.0,
        yaw_deg=0.0,
        close=0.5,
        elbow=None,
    ):
        """Place IK_Hand in armature-world coords given Root (rx, ry, rz, yaw_deg)."""
        a = radians(yaw_deg)
        wx, wy, wz = world_wrist
        dx_w, dy_w, dz_w = wx - rx, wy - ry, wz - rz
        lx = cos(a) * dx_w + sin(a) * dy_w
        ly = -sin(a) * dx_w + cos(a) * dy_w
        lz = dz_w

        vx, vy, vz = world_dir
        ldx = cos(a) * vx + sin(a) * vy
        ldy = -sin(a) * vx + cos(a) * vy
        ldz = vz

        self.paw(t, side, mix, (lx, ly, lz), (ldx, ldy, ldz), close)
        if elbow is not None:
            self.move(t, "Pole_Elbow" + side, *elbow)

    def walk_track(
        self,
        start,
        end,
        s_fn,
        x0=0.0,
        y0=0.0,
        yaw_deg=0.0,
        step_len=8,
        lift_h=0.13,
        lean_fwd=8.0,
        arm_amp=26.0,
        phase=0.0,
        plant_before=None,
        plant_after=None,
        free_arms=True,
        head_fn=None,
        eye_fn=None,
        mouth_fn=None,
        extra_fn=None,
    ):
        """Zero-slide walk cycle with double support and smooth stance anchors."""
        period = 2 * step_len
        stance = step_len + 2  # 2-frame double support overlap
        a = radians(yaw_deg)
        fx, fy = sin(a), -cos(a)

        def foot_state(t, offset):
            if plant_before is not None and t <= plant_before:
                return 0.0, 0.0, 0.0, True
            if plant_after is not None and t >= plant_after:
                return 0.0, 0.0, 0.0, True
            cyc_t = (t - start) + offset
            k = int(cyc_t // period)
            u = cyc_t - k * period
            if u <= stance:
                t_c = start + k * period - offset
                ds = s_fn(t) - s_fn(t_c)
                half_span = 0.5 * (s_fn(min(end, t_c + stance)) - s_fn(max(start, t_c)))
                fwd = max(-0.18, min(0.18, half_span - ds))
                roll = -6.0 * (u / max(1, stance)) + 3.0
                return fwd, 0.0, roll, True
            swing_len = max(1, period - stance)
            v = (u - stance) / swing_len
            t_prev_c = start + k * period - offset
            t_next_c = start + (k + 1) * period - offset
            half_prev = 0.5 * (s_fn(min(end, t_prev_c + stance)) - s_fn(max(start, t_prev_c)))
            half_next = 0.5 * (s_fn(min(end, t_next_c + stance)) - s_fn(max(start, t_next_c)))
            fwd_start = -min(0.18, half_prev)
            fwd_end = min(0.18, half_next)
            fwd = fwd_start + (fwd_end - fwd_start) * _smoothstep(v)
            lift = lift_h * sin(pi * v)
            roll = -9.0 * (1.0 - v) + 7.0 * v
            return fwd, lift, roll, False

        ear_keys = []
        tail_keys = []
        for t in range(start, end + 1):
            s = s_fn(t)
            rx = x0 + fx * s
            ry = y0 + fy * s
            self.root_at(t, rx, ry, 0.0, 0.0, yaw_deg, 0.0)

            l_fwd, l_lift, l_roll, l_on = foot_state(t, phase)
            r_fwd, r_lift, r_roll, r_on = foot_state(t, phase + step_len)
            self.foot(t, ".L", 0.0, l_lift, l_fwd, l_roll)
            self.foot(t, ".R", 0.0, r_lift, r_fwd, r_roll)

            moving = not (
                (plant_before is not None and t <= plant_before)
                or (plant_after is not None and t >= plant_after)
            )
            if not moving:
                h = -0.045
                twist = 0.0
                lean = 0.0
                bow = lean_fwd * 0.45
                swing_s = 0.0
            else:
                ang = 2.0 * pi * ((t - start) + phase) / period
                h = -0.072 + 0.022 * cos(2.0 * ang)
                swing_s = sin(ang)
                twist = 7.0 * swing_s
                lean = -3.2 * swing_s
                bow = lean_fwd + 1.8 * cos(2.0 * ang)

            self.body_at(t, -0.012 * swing_s, h, bow, lean, twist)

            if free_arms:
                la_sw = -arm_amp * swing_s - 4.0
                ra_sw = arm_amp * swing_s - 4.0
                self.arms(
                    t,
                    (22 + 6 * abs(swing_s), 10, la_sw, -24 - 6 * max(0.0, -swing_s), 2, "Buka", 0.35),
                    (22 + 6 * abs(swing_s), 10, ra_sw, -24 - 6 * max(0.0, swing_s), 2, "Buka", 0.35),
                )

            if head_fn:
                nod, turn, tilt = head_fn(t)
                self.head(t, nod, turn, tilt)
            else:
                self.head(t, -bow * 0.45, -twist * 0.35, -lean * 0.35)

            if eye_fn:
                eye_fn(t)
            if mouth_fn:
                self.key(t, "Head", "Jaw Open", mouth_fn(t))
            if extra_fn:
                extra_fn(t, rx, ry, h, bow, twist)

            if t in (start, end) or (t - start) % 4 == 0:
                ear_keys.append((t, -5.0 * (h + 0.05) * 10.0, -5.0 * (h + 0.05) * 10.0))
                tail_keys.append((t, 8.0 + 26.0 * max(0.0, -h), 12.0 * swing_s))

        self.ear_wave(ear_keys, end)
        self.tail_follow(end, tail_keys)


# ============================================================================
# GROUP A: TUMPUAN & KESEIMBANGAN (6 exercises)
# ============================================================================

def ball_stand(p, prop):
    """#01 — Berdiri dari bola yang menggelinding (48f).

    Markers: F1 duduk membelakangi kamera -> F7 tangan membuka -> F11 mulai berputar ->
    F13 tampak samping -> F18 pinggul naik -> F22 bola bebas di belakang kaki -> F48 settle.
    """
    R = 0.349 * 1.42  # 0.4956; top of resting ball = 0.991

    def ball_x(t):
        # Slight wobble while seated F1-18, then released & rolls freely along -X behind feet.
        if t <= 10:
            return -0.04 + 0.04 * sin(pi * (t - 1) / 9.0)
        if t <= 22:
            u = _smoothstep((t - 10) / 12.0)
            return -0.04 - 0.36 * u
        u = (t - 22) / 26.0
        # Decelerating free roll behind Popo's feet
        return -0.40 - 1.18 * (1.0 - (1.0 - u) ** 2.2)

    def ball_squash(t):
        # Slightly compressed while Popo sits on it F1-18, springs round at F22 release!
        if t <= 16:
            return (1.05, 1.05, 0.91)
        if t <= 22:
            u = _smoothstep((t - 16) / 6.0)
            return (1.05 - 0.07 * u, 1.05 - 0.07 * u, 0.91 + 0.13 * u)
        if t <= 28:
            u = _smoothstep((t - 22) / 6.0)
            return (0.98 + 0.02 * u, 0.98 + 0.02 * u, 1.04 - 0.04 * u)
        return (1.0, 1.0, 1.0)

    for t in range(1, 49):
        bx = ball_x(t)
        sx, sy, sz = ball_squash(t)
        bz = R * sz
        prop(t, (bx, 0.18, bz))
        prop.scale(t, (sx * 1.42, sy * 1.42, sz * 1.42))
        prop.rot(t, (0.0, bx / R, 0.0))

    # Popo sits on ball (yaw=148 back-3/4), opens arms F7, pivots through side profile F13
    # onto planted floor feet, shifts Hips forward F18, rises clean at F22, watches ball roll away.
    for t in range(1, 49):
        if t <= 10:
            u = _smoothstep((t - 1) / 9.0)
            rx = -0.02 + 0.06 * u
            ry = 0.08 - 0.04 * u
            yaw = 148.0 - 14.0 * u
            h = 0.12 - 0.06 * u
            bow = 8.0 + 10.0 * u
            lean = -3.0 + 6.0 * u
            twist = -8.0 * u
        elif t <= 18:
            u = _smoothstep((t - 10) / 8.0)
            rx = 0.04 + 0.44 * u
            ry = 0.04 - 0.14 * u
            yaw = 134.0 - 72.0 * u   # passes side profile (~90 deg) at F13-14!
            h = 0.06 - 0.20 * u      # weight transfers forward & down over feet
            bow = 18.0 + 14.0 * u
            lean = 3.0 + 6.0 * u
            twist = -8.0 + 16.0 * u
        elif t <= 26:
            u = _smoothstep((t - 18) / 8.0)
            rx = 0.48 + 0.24 * u
            ry = -0.10 - 0.06 * u
            yaw = 62.0 - 38.0 * u    # settles to 3/4 front-right (+24 deg)
            h = -0.14 + 0.115 * u    # hips rise cleanly off ball -> standing!
            bow = 32.0 - 28.0 * u
            lean = 9.0 - 9.0 * u
            twist = 8.0 - 8.0 * u
        else:
            u = _smoothstep((t - 26) / 22.0)
            rx = 0.72 + 0.06 * u
            ry = -0.16
            yaw = 24.0 - 16.0 * u    # gently turns toward viewer/ball
            h = -0.025 - 0.015 * sin(pi * u)
            bow = 4.0 - 4.0 * u
            lean = -4.0 * sin(pi * u)
            twist = -12.0 * _smoothstep((t - 28) / 10.0) if t > 28 else 0.0

        p.root_at(t, rx, ry, 0.0, 0.0, yaw, 0.0)
        p.body_at(t, 0.0, h, bow, lean, twist)

        # Feet: tucked snugly against ball sides while seated F1-10 (within 0.52 leg reach!),
        # then plant solidly on floor F13-48 as hips drop forward over feet!
        if t <= 9:
            p.foot(t, ".L", 0.08, 0.25, 0.10, 12.0)
            p.foot(t, ".R", -0.08, 0.23, 0.08, -10.0)
        elif t <= 14:
            u = _smoothstep((t - 9) / 5.0)
            p.foot(t, ".L", 0.08 * (1 - u), 0.25 * (1 - u), 0.10 * (1 - u), 12.0 * (1 - u))
            p.foot(t, ".R", -0.08 * (1 - u), 0.23 * (1 - u), 0.08 * (1 - u), -10.0 * (1 - u))
        elif t <= 24:
            # Step feet solidly to catch weight as Root advances forward
            u = _smoothstep((t - 14) / 10.0)
            l_lift = 0.08 * sin(pi * min(1.0, (t - 14) / 6.0)) if t <= 20 else 0.0
            r_lift = 0.09 * sin(pi * max(0.0, (t - 18) / 6.0)) if t >= 18 else 0.0
            p.foot(t, ".L", 0.02, l_lift, 0.05 * (1 - u), 5.0 * (1 - u))
            p.foot(t, ".R", -0.02, r_lift, -0.04 * (1 - u), -4.0 * (1 - u))
        else:
            p.foot(t, ".L", 0.02, 0.0, 0.0, 0.0)
            p.foot(t, ".R", -0.02, 0.0, 0.0, 0.0)

    # Arms: open wide at F7 for balance -> counterbalance turn F13-18 -> relaxed settle F28-48
    p.arms(1, (28, 6, -12, -20, 0, "Buka", 0.4), (28, 6, -12, -20, 0, "Buka", 0.4))
    p.arms(7, (78, 18, -10, -14, 4, "Buka", 0.88), (76, 18, -10, -14, 4, "Buka", 0.88))
    p.arms(13, (64, 14, -22, -20, 6, "Buka", 0.82), (48, 10, 12, -22, 4, "Buka", 0.72))
    p.arms(20, (54, 12, -16, -24, 4, "Buka", 0.75), (50, 12, -14, -24, 4, "Buka", 0.75))
    p.arms(28, (30, 8, -8, -18, 2, "Buka", 0.45), (30, 8, -8, -18, 2, "Buka", 0.45))
    p.arms(48)

    # Head & Gaze (gaze leads head turn back to look at free ball at F25 -> head F28!)
    for t, nod, turn, tilt in [
        (1, 4, -14, 2), (7, 2, -22, 4), (13, -4, -28, 6), (18, 8, -12, 4),
        (24, -4, -10, 2), (28, 6, -34, -4), (36, 8, -42, -5), (48, 4, -30, -2),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, -20, 4, brow=8)
    p.eyes(5, -55, 8, brow=14)
    p.eyes(12, -62, -10, brow=16)
    p.eyes(21, smile=1, brow=14)
    p.eyes(25, -88, -28, brow=16)   # Gaze leads head turn back to rolling ball!
    p.eyes(32, -78, -32, brow=14)
    p.eyes(42, smile=1, brow=12)
    p.eyes(48, -48, -18, brow=10)
    p.mouth((1, 0.12), (8, 0.34), (15, 0.48), (22, 0.62), (32, 0.35), (48, 0.16))

    # Tail gives ball plenty of clearance on opposite side (+X/sweep)
    p.tail_follow(48, [(1, 14, -26), (10, 24, -36), (18, 32, -22), (26, 20, 14), (36, 12, 18), (48, 6, 8)])
    p.ear_wave([(1, 4, 4), (10, -10, -6), (18, -14, -12), (26, 12, 12), (36, 6, 4), (48, 2, 2)], 48)


def table_peek(p, prop):
    """#02 — Jongkok di belakang meja lalu muncul (88f).

    Markers: F1 kepala di atas meja -> F24 ujung telinga tersisa -> F36 hilang ->
    F59 telinga muncul -> F82 wajah penuh -> F88 ceria.
    Counter top is at z=1.80 (y=-0.65, rear face y=-0.20); Popo crouches cleanly behind at y=+1.15
    so head NEVER clips forward through the cabinet front!
    """
    prop(1, (0.0, -0.65, 0.0))
    prop(88, (0.0, -0.65, 0.0))

    # Popo positioned cleanly behind counter at y=+1.95 (orthographic camera keeps identical scale,
    # giving >2.1 units depth clearance so head NEVER pokes forward through the cabinet front!)
    p.root_at(1, 0.0, 1.95, 0.0, 0.0, 0.0, 0.0)
    p.root_at(88, 0.0, 1.95, 0.0, 0.0, 0.0, 0.0)

    # Feet stay firmly planted on floor behind counter with stable stance width
    for side, s in ((".L", 1), (".R", -1)):
        for t, dx, f in [(1, s * 0.04, 0.0), (24, s * 0.08, 0.02), (36, s * 0.10, 0.02),
                         (58, s * 0.08, 0.02), (82, s * 0.04, 0.0), (88, s * 0.04, 0.0)]:
            p.foot(t, side, dx, 0.0, f)
            p.move(t, "Pole_Knee" + side, s * 0.34, -0.15, 0.0)

    # Vertical crouch choreography behind z=1.80 counter:
    # Standing (F1): Hips z=0.71, pitch=0 -> Head top 2.63, EarTip 3.04 (full head above z=1.80!)
    # F24 (ear tips only): Hips z=0.41, pitch=48 -> EarTips ~1.92 (just ear tips peeking over top!)
    # F36-48 (hidden): Hips z=0.37, pitch=60 -> EarTips ~1.35 (completely hidden behind counter, y > 0.1!)
    # F59 (ears reappear): Hips z=0.42, pitch=46 -> EarTips ~1.96!
    # F72 (eyes peeking): Hips z=0.56, pitch=18 -> Eyes & ears over tabletop!
    # F82-88 (full face): Hips z=0.72, pitch=0 -> Full cheerful face pop!
    posture_keys = [
        # (t, h, hip_pitch, bow_extra, nod, turn, tilt, tail_lift, tail_sway)
        (1,  -0.035,  0.0,  0.0,   0.0,  -4.0,  0.0,  10.0,  6.0),
        (10, -0.095, 10.0,  2.0,   4.0,   8.0,  2.0,  12.0, -4.0),
        (18, -0.220, 26.0,  4.0,   6.0,   4.0,  0.0,  18.0,  6.0),
        (24, -0.325, 48.0,  6.0,   8.0,   0.0,  0.0,  22.0,  8.0),   # Only ear tips peek above z=1.80!
        (32, -0.365, 56.0,  8.0,  10.0,   0.0,  0.0,  24.0,  4.0),
        (36, -0.375, 62.0,  8.0,  12.0,   0.0,  0.0,  20.0,  0.0),   # Completely hidden behind counter!
        (48, -0.375, 62.0,  8.0,  12.0,   0.0,  0.0,  18.0, -4.0),   # Hold hidden suspense
        (56, -0.335, 50.0,  6.0,   8.0,  -4.0,  0.0,  22.0,  6.0),
        (59, -0.315, 45.0,  5.0,   6.0,  -6.0,  2.0,  24.0,  8.0),   # Ears pop back above tabletop!
        (68, -0.185, 18.0,  3.0,  -4.0,   8.0, -2.0,  20.0, -8.0),   # Eyes peek curiously!
        (76, -0.075,  6.0,  1.0,  -6.0,  -6.0,  3.0,  16.0, 12.0),
        (82, -0.020, -2.0,  0.0,  -4.0,   0.0, -2.0,  22.0, 14.0),   # Full cheerful face pop!
        (88, -0.035,  0.0,  0.0,   0.0,  -3.0,  0.0,  12.0,  4.0),
    ]
    for t, h, hpitch, bow, nod, turn, tilt, tlift, tsway in posture_keys:
        p.move(t, "Hips", 0.0, h, 0.0)
        p.rot(t, "Hips", hpitch, 0.0, 0.0)
        p.rot(t, "Spine", bow * 0.5, 0.0, 0.0)
        p.rot(t, "Chest", bow * 0.5, 0.0, 0.0)
        p.head(t, nod, turn, tilt)

    # Paws grip the rear edge of the counter (y = 0.01 in world -> ly = -0.54 in Root space, z = 1.66)
    # when popping up F76-88, and tuck down naturally while crouched F18-68!
    p.arms(1, (26, 8, -14, -22, 0, "Buka", 0.5), (26, 8, -14, -22, 0, "Buka", 0.5))
    p.arms(18, (22, 6, -28, -42, 0, "Genggam", 0.5), (22, 6, -28, -42, 0, "Genggam", 0.5))
    p.arms(48, (18, 4, -32, -46, 0, "Genggam", 0.5), (18, 4, -32, -46, 0, "Genggam", 0.5))
    p.arms(68, (46, 12, -26, -34, 4, "Buka", 0.72), (46, 12, -26, -34, 4, "Buka", 0.72))
    p.arms(82, (82, 22, -16, -18, 4, "Buka", 0.90), (82, 22, -16, -18, 4, "Buka", 0.90))
    p.arms(88, (54, 14, -18, -22, 2, "Buka", 0.70), (54, 14, -18, -22, 2, "Buka", 0.70))

    # Gaze & expressions: playful glance before ducking, sneaky eyes at F66-72, big smile pop at F82!
    p.eyes(1, -18, 4, brow=10)
    p.eyes(8, 68, 8, brow=16)       # Gaze leads look-right at F10
    p.eyes(16, 0, -45, brow=12)     # Looks down as she ducks
    p.eyes(36, 0, -20, top=0.35)
    p.eyes(58, 0, 28, brow=18)
    p.eyes(66, 72, 16, brow=18)     # Peeking glance right
    p.eyes(72, -72, 14, brow=18)    # Peeking glance left
    p.eyes(79, smile=1, brow=16)    # Big joyful peek-a-boo smile!
    p.eyes(85, smile=1, brow=14)
    p.eyes(88, -10, 6, brow=12)

    p.mouth((1, 0.14), (10, 0.06), (24, 0.0), (59, 0.08), (70, 0.24), (82, 0.72), (88, 0.32))
    p.tail_follow(88, [(t, tl, ts) for t, _, _, _, _, _, _, tl, ts in posture_keys])
    p.ear_wave(
        [(1, 4, 4), (18, -12, -12), (24, -16, -16), (36, -24, -24), (48, -22, -22),
         (59, 10, 10), (70, 14, 14), (82, 18, 18), (88, 6, 6)],
        88,
    )


def ball_balance(p, prop):
    """#26 — Menjaga keseimbangan di atas bola (60f).

    Markers: F1 punggung tegak -> F13 tangan di sisi -> F20 ekor mengarah ke bawah ->
    F34 ekor kembali menyamping -> F54 masih duduk -> F60 settle.
    Shown from 3/4 rear angle (Popo yaw=146) so spine counter-lean & tail balance read clearly!
    """
    R = 0.349 * 1.48  # 0.5165; resting top = 1.033

    for t in range(1, 61):
        # Gentle organic ball wobble left-right + micro vertical compression
        ang = 2.0 * pi * (t - 1) / 36.0
        bx = 0.19 * sin(ang)
        by = 0.06 * sin(ang * 0.5)
        sq = 0.92 + 0.025 * cos(2.0 * ang)
        sx = 1.0 / (sq ** 0.5)
        bz = R * sq
        prop(t, (bx, by, bz))
        prop.scale(t, (sx * 1.48, sx * 1.48, sq * 1.48))
        prop.rot(t, (-by / R, bx / R, 0.0))

        # Pelvis rides cleanly atop the ball surface (top = 2*bz)
        p.root_at(t, bx, by, 0.0, 0.0, 146.0 + 5.0 * sin(ang), 0.0)
        # Counter-lean chest opposite to ball drift
        lean = -15.0 * sin(ang)
        bow = 4.0 + 4.0 * cos(2.0 * ang)
        twist = 9.0 * sin(ang)
        h = 0.21 + (2.0 * bz - 0.96) * 0.55
        p.body_at(t, -0.02 * sin(ang), h, bow, lean, twist)

        # Feet hug/brace comfortably beside the big yoga ball (within 0.52 leg reach!)
        l_lift = 0.36 + 0.04 * max(0.0, sin(ang))
        r_lift = 0.36 + 0.04 * max(0.0, -sin(ang))
        p.foot(t, ".L", 0.10, l_lift, 0.12, 12.0 + 5.0 * sin(ang))
        p.foot(t, ".R", -0.10, r_lift, 0.12, -12.0 + 5.0 * sin(ang))

        # Head counter-stabilizes horizon while glancing slightly at balance shifts
        p.head(t, -3.0, -twist * 0.7 - 12.0 * cos(ang), -lean * 0.65)

    # Arms start calm, extend out to sides at F13 for balance, pump subtly with wobble!
    p.arms(1, (38, 12, -10, -20, 2, "Buka", 0.5), (38, 12, -10, -20, 2, "Buka", 0.5))
    p.arms(13, (88, 14, -6, -10, 4, "Buka", 0.88), (86, 14, -6, -10, 4, "Buka", 0.88))
    p.arms(24, (98, 18, -4, -8, 6, "Buka", 0.92), (72, 12, -10, -16, 2, "Buka", 0.82))
    p.arms(36, (72, 12, -10, -16, 2, "Buka", 0.82), (98, 18, -4, -8, 6, "Buka", 0.92))
    p.arms(48, (88, 14, -6, -12, 4, "Buka", 0.86), (88, 14, -6, -12, 4, "Buka", 0.86))
    p.arms(60, (74, 12, -8, -14, 4, "Buka", 0.75), (74, 12, -8, -14, 4, "Buka", 0.75))

    p.eyes(1, -24, 6, brow=10)
    p.eyes(11, 56, 10, brow=16)
    p.eyes(22, -62, 4, brow=16)
    p.eyes(34, 58, 8, brow=14)
    p.eyes(46, smile=1, brow=14)
    p.eyes(54, -22, 6, brow=12)
    p.eyes(60, -18, 4, brow=10)
    p.mouth((1, 0.12), (14, 0.34), (24, 0.22), (38, 0.45), (54, 0.24), (60, 0.16))

    # Signature tail action: drops downward at F20, then sweeps back sideways at F34!
    p.tail_follow(
        60,
        [(1, 8, 10), (10, -6, 18), (20, -34, 4), (27, -18, -22),
         (34, 12, -38), (44, 18, 28), (54, 10, -16), (60, 8, 10)],
    )
    p.ear_wave([(1, 4, 4), (13, 12, -8), (22, -10, 12), (34, 12, -10), (48, -6, 8), (60, 4, 4)], 60)


def chair_ride(p, prop):
    """#29 — Duduk di kursi bergerak dengan tangan merapat (48f).

    Markers: F1 kaki menghadap depan -> F14 mulut membulat, lengan di samping ->
    F28 mulut menutup -> F35 kedua tangan mendekat -> F41 tetap duduk -> F48 settle.
    """
    def chair_x(t):
        # Smooth glide from x=-1.12 to x=+0.82, decelerating smoothly to stop at F32-36.
        if t <= 34:
            u = (t - 1) / 33.0
            # Ease in gently, glide fast, cushioned ease-out stop
            s = _smoothstep(u) * 0.72 + (1.0 - (1.0 - u) ** 2.0) * 0.28
            return -1.12 + 1.94 * s
        return 0.82

    # Chair sits at y=0.50 so Popo's pelvis settles cozily into the seat cushion with wooden backrest framing behind!
    for t in range(1, 49):
        cx = chair_x(t)
        prop(t, (cx, 0.50, 0.0))

        # Root tracks chair X exactly; inertial lag on start & subtle chest sway on stop (F30-38)!
        p.root_at(t, cx, 0.0, 0.0, 0.0, 0.0, 0.0)
        if t <= 12:
            u = _smoothstep((t - 1) / 11.0)
            lean = 8.0 * u          # pushed gently left as chair accelerates right
            bow = -6.0 * u
            h = 0.235 - 0.015 * sin(pi * u)
        elif t <= 28:
            u = (t - 12) / 16.0
            lean = 8.0 - 10.0 * _smoothstep(u)
            bow = -6.0 + 4.0 * u
            h = 0.235 + 0.015 * sin(2.0 * pi * u)
        elif t <= 38:
            # Deceleration follow-through! Torso sways slightly right (+X) then settles!
            u = (t - 28) / 10.0
            lean = -2.0 - 10.0 * sin(pi * u)
            bow = -2.0 + 7.0 * sin(pi * u)
            h = 0.235 - 0.018 * sin(pi * u)
        else:
            u = _smoothstep((t - 38) / 10.0)
            lean = -2.0 * (1.0 - u)
            bow = 2.0 * (1.0 - u)
            h = 0.235

        # Pelvis sits securely on seat cushion (back=+0.34 puts Hips at y=+0.34, well inside cushion)
        p.body_at(t, 0.0, h, bow, lean, 0.0, back=0.34)

        # Legs dangle forward over front edge of seat cushion!
        leg_swing = 0.04 * sin(pi * max(0.0, min(1.0, (t - 28) / 10.0))) if 28 <= t <= 38 else 0.0
        bob_l = 0.03 * sin(2.0 * pi * t / 16.0) if t < 34 else 0.0
        bob_r = -bob_l
        p.foot(t, ".L", 0.04, 0.44 + bob_l, 0.02 + leg_swing, 14.0)
        p.foot(t, ".R", -0.04, 0.44 + bob_r, 0.02 + leg_swing, -14.0)

    # Arms: open at sides during F1-24 -> elbows tuck in FIRST at F30-32 -> paws clasp together at F35-48!
    p.arms(1, (54, 14, -10, -18, 4, "Buka", 0.72), (54, 14, -10, -18, 4, "Buka", 0.72))
    p.arms(14, (64, 18, -8, -16, 4, "Buka", 0.85), (64, 18, -8, -16, 4, "Buka", 0.85))
    p.arms(26, (50, 14, -12, -22, 2, "Buka", 0.65), (50, 14, -12, -22, 2, "Buka", 0.65))
    # Elbows draw inward first (F31) before hands meet neatly in front (F35-48)!
    p.arms(31, (22, -16, -24, -34, 0, "Genggam", 0.45), (22, -16, -24, -34, 0, "Genggam", 0.45))
    p.arms(35, (14, -28, -32, -46, 0, "Genggam", 0.68), (14, -28, -32, -46, 0, "Genggam", 0.68))
    p.arms(41, (14, -28, -32, -46, 0, "Genggam", 0.68), (14, -28, -32, -46, 0, "Genggam", 0.68))
    p.arms(48, (14, -26, -30, -44, 0, "Genggam", 0.62), (14, -26, -30, -44, 0, "Genggam", 0.62))

    # Head & Gaze (gaze leads direction of motion +X, then shifts to viewer as chair stops!)
    for t, nod, turn, tilt in [
        (1, -4, 12, -2), (14, -8, 16, 4), (24, -4, 10, 2),
        (32, 4, -6, -4), (38, -2, -10, 2), (48, 0, -8, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, 56, 10, brow=16)
    p.eyes(10, smile=1, brow=18)
    p.eyes(18, smile=1, brow=16)
    p.eyes(26, 42, 8, brow=14)
    p.eyes(29, -36, 4, brow=12)     # Gaze leads turn toward camera 3 frames before F32!
    p.eyes(36, -18, 6, low=0.22, brow=12)
    p.eyes(48, -14, 4, brow=10)

    # F14 rounded laughing mouth -> F28 closes smoothly -> soft smile F35-48
    p.mouth((1, 0.35), (14, 0.78), (22, 0.55), (28, 0.04), (35, 0.0), (48, 0.08))

    # Tail sweeps cleanly sideways (+X) around the backrest so it never clips through chair!
    p.tail_follow(48, [(1, 8, 42), (14, 14, 48), (28, 12, 46), (34, 22, 52), (41, 14, 46), (48, 10, 44)])
    p.ear_wave([(1, 6, 6), (14, 14, 14), (28, 4, 4), (33, -10, 8), (41, 6, 6), (48, 4, 4)], 48)


def cheek_talk(p, prop):
    """#31 — Berbicara dengan pipi menempel (72f).

    Markers: F1 kepala menyamping -> F20 pipi masih menempel -> F49 mulut terbuka ->
    F68 mata tetap terbuka -> F72 settle.
    Popo lies prone on the pastel mattress (top z=0.36) with her right cheek anchored
    as a stationary pivot on the cushion while jaw, eyes, brows, ears & tail perform!
    """
    # Place mattress shifted slightly so pillow sits to the far side and flat cream top (z=0.36)
    # supports Popo's belly, forearms, and resting right cheek cleanly!
    prop(1, (0.38, 0.05, 0.0))
    prop(72, (0.38, 0.05, 0.0))

    # Prone pose on mattress (top z=0.36): Hips at z=0.66, pitch=86 deg, body extending toward -Y.
    # Head stays anchored on the cheek pivot throughout (tiny breathing micro-motion only!).
    quad_rows = []
    for t in range(1, 73):
        breath = 0.012 * sin(2.0 * pi * (t - 1) / 28.0)
        tail_sw = 18.0 * sin(2.0 * pi * (t - 1) / 36.0)
        # Keep Head nod/turn/tilt rock-steady so right cheek stays planted on mattress surface!
        # Slight jaw-speech nod compensation (< 2 deg) preserves cheek pivot!
        quad_rows.append((
            t, 0.0, 0.22, 0.66 + breath, 86.0 - 1.2 * breath * 50.0,
            18.0, -56.0, 26.0, 10.0 + 6.0 * sin(2.0 * pi * t / 30.0), tail_sw,
        ))
    p.quad_posture(quad_rows)

    # Hind feet rest comfortably on the mattress behind Popo (z=0.40 -> foot lift 0.19 above z=0.21)
    for side, s in ((".L", 1), (".R", -1)):
        for t in (1, 36, 72):
            p.foot(t, side, s * 0.10, 0.20, -0.34, s * 14.0)
            p.move(t, "Pole_Knee" + side, s * 0.42, 0.0, 0.05)

    # Forepaws rest softly flat on mattress surface (z=0.42) framing her resting cheek!
    for t in (1, 24, 49, 72):
        p.paw(t, ".L", 1.0, (0.38, -0.82, 0.43), (-0.12, -0.92, -0.36), 0.35)
        p.paw(t, ".R", 1.0, (-0.34, -0.78, 0.43), (0.18, -0.90, -0.38), 0.35)
        p.move(t, "Pole_Elbow.L", 0.44, -0.36, 0.45)
        p.move(t, "Pole_Elbow.R", -0.44, -0.36, 0.45)

    # Expressive face acting on stationary cheek pivot: gaze shifts, brows, blink at F28, wide open F68!
    p.eyes(1, -24, 6, brow=8)
    p.eyes(12, 32, 12, brow=14)
    p.eyes(20, 28, 8, low=0.14, brow=12)
    p.eyes(27, 24, 6, brow=10)
    p.eyes(29, smile=1, brow=10)     # Soft blink!
    p.eyes(32, -38, 10, brow=15)     # Gaze shifts warmly to listener
    p.eyes(46, -28, 16, brow=18)     # Expressive brow lift for talking phrase!
    p.eyes(56, 22, 10, brow=14)
    p.eyes(68, -16, 8, brow=12)      # Eyes stay open and attentive!
    p.eyes(72, -16, 6, brow=10)

    # Clear speech phrases peaking at F49 ("mulut terbuka")
    p.mouth(
        (1, 0.08), (8, 0.36), (13, 0.14), (20, 0.22), (28, 0.04),
        (36, 0.38), (42, 0.18), (49, 0.68), (54, 0.34), (60, 0.52), (66, 0.14), (72, 0.06),
    )

    # Top ear (.L) twitches subtly with speech; bottom ear (.R) stays pressed gently
    p.ear_wave(
        [(1, 4, -10), (14, 12, -10), (24, 2, -10), (36, 14, -10),
         (49, 18, -10), (60, 8, -10), (72, 4, -10)],
        72,
    )


def low_rise_cross(p, prop):
    """#53 — Bangkit dari posisi rendah lalu melintas (48f).

    Markers: F1 masih rendah -> F13 memejam -> F16 mulai naik -> F20 tegak ->
    F28 melangkah di depan -> F36 keluar -> F48 melintas selesai.
    """
    # Cozy floor cushion sits behind-left at (-0.42, 0.42, 0) as the visual landmark she rises beside & crosses past!
    prop(1, (-0.42, 0.42, 0.0))
    prop(48, (-0.42, 0.42, 0.0))

    # Phase 1 (F1-21): Low squat/kneel at x=-0.68 -> blink at F13 -> shift chest over feet -> stand upright at F20!
    for t in range(1, 22):
        if t <= 12:
            u = _smoothstep((t - 1) / 11.0)
            h = -0.34 + 0.02 * u
            bow = 28.0 + 4.0 * u
            yaw = 18.0 + 6.0 * u
            lean = -4.0 * u
        elif t <= 16:
            u = _smoothstep((t - 12) / 4.0)
            h = -0.32 + 0.09 * u
            bow = 32.0 - 4.0 * u     # chest brings weight forward over planted feet!
            yaw = 24.0 + 18.0 * u
            lean = -4.0 + 4.0 * u
        else:
            u = _smoothstep((t - 16) / 5.0)
            h = -0.23 + 0.19 * u     # smooth rise to full standing by F20-21!
            bow = 28.0 - 20.0 * u
            yaw = 42.0 + 36.0 * u    # turns smoothly toward +X crossing path!
            lean = 0.0

        p.root_at(t, -0.68, -0.10, 0.0, 0.0, yaw, 0.0)
        p.body_at(t, 0.0, h, bow, lean, 0.0)
        p.foot(t, ".L", 0.04, 0.0, 0.04, 0.0)
        p.foot(t, ".R", -0.04, 0.0, -0.04, 0.0)

    p.arms(1, (30, 8, -22, -34, 0, "Buka", 0.5), (30, 8, -22, -34, 0, "Buka", 0.5))
    p.arms(13, (26, 6, -24, -36, 0, "Buka", 0.45), (26, 6, -24, -36, 0, "Buka", 0.45))
    p.arms(18, (42, 10, -14, -24, 2, "Buka", 0.60), (42, 10, -14, -24, 2, "Buka", 0.60))
    p.arms(21, (26, 8, -8, -20, 0, "Buka", 0.40), (26, 8, -8, -20, 0, "Buka", 0.40))

    for t, nod, turn, tilt in [(1, 14, -10, 4), (13, 16, -6, 2), (16, 4, 8, 0), (20, -4, 12, -2)]:
        p.head(t, nod, turn, tilt)

    # Phase 2 (F22-48): Crisp walking stride crossing right across the front of the cushion!
    def s_fn(t):
        u = (t - 22) / 26.0
        return 2.05 * (0.25 * _smoothstep(min(1.0, u * 2.0)) + 0.75 * u)

    p.walk_track(
        22, 48, s_fn, x0=-0.68, y0=-0.10, yaw_deg=78.0,
        step_len=6, lift_h=0.14, lean_fwd=8.0, arm_amp=30.0,
        head_fn=lambda t: (-3.0, 4.0 if t < 38 else -6.0, 0.0),
    )

    # Gaze & Expressions: warm low pose -> blink at F13 -> gaze leads crossing right at F16!
    p.eyes(1, -24, -18, brow=10)
    p.eyes(10, -18, -12, brow=10)
    p.eyes(13, smile=1, brow=10)    # F13 memejam!
    p.eyes(15, 72, 12, brow=16)     # Gaze leads rise & turn right 3 frames ahead!
    p.eyes(20, 62, 10, brow=14)
    p.eyes(32, 48, 6, brow=12)
    p.eyes(44, smile=1, brow=12)
    p.eyes(48, 22, 4, brow=10)
    p.mouth((1, 0.14), (13, 0.04), (18, 0.28), (28, 0.36), (44, 0.26), (48, 0.12))
    p.tail_follow(21, [(1, 6, 12), (13, 14, -10), (18, 22, 14), (21, 16, 8)])
    p.ear_wave([(1, -6, -6), (13, -10, -10), (18, 12, 12), (21, 8, 8)], 21)


# ============================================================================
# GROUP B: BENDA (7 exercises — audited complete including #44 Benda!)
# ============================================================================

def ball_bounce_duo(p, prop):
    """#03 — Pantulan bersama di atas bola (48f).

    Markers: F1 mendatar -> F3 naik -> F5 terangkat dari bayangan -> F9 turun ->
    F13 tertekan -> F18 kembali naik -> F24 turun lagi (2 full bouncy cycles in 48f!).
    Popo rides horizontally belly-down across the yoga ball, chest tracking the ball crown,
    with volume-preserving ball squash/stretch and clear lift-off from floor shadow!
    """
    R = 0.349 * 1.45  # 0.506

    def bounce_state(t):
        # 2 full cycles across 48f: peaks around F5 & F27 & F42, squash impacts at F13 & F33!
        # Anchor keyframes for crisp bounce timing (cycle length ~21f)
        # Returns (ball_center_z, sz_factor)
        kf = [
            (1,  R * 0.96, 0.96),   # F1 mendatar ready
            (3,  R + 0.16, 1.07),   # F3 launch stretch
            (5,  R + 0.34, 1.04),   # F5 apex — clearly lifted off floor shadow!
            (9,  R + 0.08, 1.03),   # F9 descending
            (13, R * 0.78, 0.78),   # F13 deep squash compression!
            (18, R + 0.24, 1.08),   # F18 rebound launch
            (21, R + 0.36, 1.04),   # F21 second apex!
            (25, R + 0.08, 1.03),   # F25 descending
            (29, R * 0.80, 0.80),   # F29 second squash!
            (34, R + 0.22, 1.07),   # F34 third bounce up
            (38, R + 0.30, 1.03),   # F38 apex
            (43, R * 0.86, 0.86),   # F43 soft landing cushion
            (48, R * 0.96, 0.96),   # F48 settle
        ]
        for i in range(len(kf) - 1):
            t0, z0, s0 = kf[i]
            t1, z1, s1 = kf[i + 1]
            if t0 <= t <= t1:
                u = _smoothstep((t - t0) / max(1, t1 - t0))
                return z0 + (z1 - z0) * u, s0 + (s1 - s0) * u
        return R, 1.0

    quad_rows = []
    for t in range(1, 49):
        bz, sz = bounce_state(t)
        sx = 1.0 / (sz ** 0.5)
        prop(t, (0.0, -0.10, bz))
        prop.scale(t, (sx * 1.45, sx * 1.45, sz * 1.45))
        prop.rot(t, (0.06 * sin(2.0 * pi * t / 21.0), 0.0, 0.0))

        # Ball top surface is at bz + R*sz; Popo's chest/belly rides cleanly right atop it!
        top_z = bz + R * sz
        # Slight phase lag on limbs/tail vs ball center sells weight & buoyancy
        vel_hint = 1.0 if sz > 1.0 else -1.0
        hip_z = top_z + 0.14
        pitch = 83.0 - 7.0 * (sz - 0.92) * 3.0
        nod = -14.0 - 8.0 * (sz - 0.92) * 3.0
        quad_rows.append((t, 0.0, 0.32, hip_z, pitch, nod, -14.0, 4.0 * sin(2.0 * pi * t / 24.0),
                          22.0 - 24.0 * (sz - 0.92) * 3.0, 16.0 * sin(2.0 * pi * t / 24.0)))

        # Legs float happily behind in airplane/bounce pose, trailing ball height smoothly within leg reach!
        bz_lag, sz_lag = bounce_state(max(1, t - 1))
        lag_delta = max(-0.08, min(0.08, (bz_lag + R * sz_lag) - top_z))
        leg_z = max(0.36, hip_z - 0.24 + lag_delta)
        for side, s in ((".L", 1), (".R", -1)):
            p.foot(t, side, s * 0.12, leg_z - 0.21, -0.58, s * 16.0)
            p.move(t, "Pole_Knee" + side, s * 0.35, -0.10, 0.20)

    p.quad_posture(quad_rows)

    # Arms spread playfully outward & flap gently in follow-through with each bounce!
    for t, spread, back_sw in [
        (1, 76, -12), (5, 108, -20), (13, 58, -6), (21, 112, -22),
        (29, 58, -6), (38, 104, -18), (43, 68, -10), (48, 76, -12),
    ]:
        p.arms(t, (spread, 16, back_sw, -12, 4, "Buka", 0.90), (spread, 16, back_sw, -12, 4, "Buka", 0.90))

    p.eyes(1, -24, 12, brow=14)
    p.eyes(4, smile=1, brow=18)
    p.eyes(9, -20, 16, brow=16)
    p.eyes(13, smile=1, brow=18)
    p.eyes(19, smile=1, brow=18)
    p.eyes(25, -24, 14, brow=16)
    p.eyes(29, smile=1, brow=18)
    p.eyes(37, smile=1, brow=18)
    p.eyes(44, -22, 10, brow=14)
    p.eyes(48, -18, 8, brow=12)
    p.mouth((1, 0.35), (5, 0.78), (13, 0.45), (21, 0.82), (29, 0.45), (38, 0.76), (48, 0.38))
    p.ear_wave([(1, 4, 4), (6, -16, -16), (14, 16, 16), (22, -16, -16),
                (30, 16, 16), (39, -14, -14), (48, 4, 4)], 48)


def ball_push(p, prop):
    """#27 — Mendorong dan melepas bola (40f).

    Markers: F1 bola di samping -> F4 lengan di belakang bola -> F5 dorongan ->
    F7 bola jelas terpisah -> F12 bola bergulir & tangan terulur -> F17 tangan tertahan.
    Expanded gently to 40f so anticipation -> locked-paw push -> crisp release ->
    follow-through hold -> rolling ball physics read clearly!
    """
    R = 0.349 * 1.12  # 0.391
    rx, ry, yaw = -0.68, 0.0, 86.0

    def ball_x(t):
        # F1-9 stationary at x=-0.02; F9-16 pushed forward to +0.26; F16-40 rolls freely to +2.08!
        if t <= 9:
            return -0.02
        if t <= 16:
            u = (t - 9) / 7.0
            return -0.02 + 0.28 * (u * u * (2.0 - u))  # accelerating push!
        u = (t - 16) / 24.0
        # Released! High initial velocity tapering gently with floor friction
        return 0.26 + 1.82 * (1.0 - (1.0 - u) ** 1.65)

    for t in range(1, 41):
        bx = ball_x(t)
        prop(t, (bx, -0.02, R))
        prop.rot(t, (0.0, (bx + 0.02) / R, 0.0))

    # Popo stands at (-0.68, 0, 0) facing +X (yaw=86), shifting weight from back foot to front foot!
    p.root_at(1, rx, ry, 0.0, 0.0, yaw, 0.0)
    p.root_at(40, rx, ry, 0.0, 0.0, yaw, 0.0)

    # Planted split stance along +X (front foot .L forward, back foot .R bracing!)
    for t in (1, 16, 40):
        p.foot(t, ".L", 0.04, 0.0, 0.16, 0.0)
        p.foot(t, ".R", -0.04, 0.0, -0.15, 0.0)

    body_keys = [
        # (t, h, bow, lean, twist, back) — note: negative back = shift forward along local -Y (+X world)!
        (1,  -0.055,  6.0,  0.0,  -8.0,  0.02),
        (5,  -0.110, 14.0,  4.0, -12.0,  0.04),   # anticipation coil back!
        (9,  -0.195, 28.0,  2.0,  -4.0, -0.06),   # hands meet upper-rear of ball comfortably
        (13, -0.205, 34.0, -2.0,   4.0, -0.14),   # driving push!
        (16, -0.185, 36.0, -3.0,   8.0, -0.19),   # release impulse!
        (20, -0.165, 34.0, -2.0,  10.0, -0.18),   # follow-through hold (ball clearly separated!)
        (28, -0.135, 26.0, -2.0,   8.0, -0.14),   # hand still extended watching ball roll
        (35, -0.065, 12.0,  0.0,   4.0, -0.04),
        (40, -0.045,  4.0,  0.0,   0.0,  0.00),
    ]
    for t, h, bow, lean, twist, back in body_keys:
        p.body_at(t, 0.0, h, bow, lean, twist, back=back)

    # Hand IK: both paws contact rear surface of ball (x = bx - R) at F9..F16,
    # then release at F17 and continue slightly forward in follow-through extension!
    p.arms(1, (32, 10, -12, -24, 0, "Buka", 0.45), (32, 10, -12, -24, 0, "Buka", 0.45))
    p.arms(40)
    for t in range(1, 41):
        bx = ball_x(t)
        if t < 6:
            mix = 0.0
            wx_l, wy_l, wz_l = rx + 0.16, 0.28, 0.92
            wx_r, wy_r, wz_r = rx + 0.12, -0.26, 0.90
            close = 0.35
        elif t <= 9:
            u = _smoothstep((t - 6) / 3.0)
            mix = u
            wx_l, wy_l, wz_l = bx - R + 0.06, 0.19, R + 0.38
            wx_r, wy_r, wz_r = bx - R + 0.06, -0.20, R + 0.38
            close = 0.18
        elif t <= 16:
            # LOCKED onto upper-rear hemisphere of ball during active push!
            mix = 1.0
            wx_l, wy_l, wz_l = bx - R + 0.06, 0.19, R + 0.38
            wx_r, wy_r, wz_r = bx - R + 0.06, -0.20, R + 0.38
            close = 0.12
        elif t <= 28:
            # Released! Hands continue slightly forward along push direction & hold boldly through F28!
            u = _smoothstep((t - 16) / 6.0)
            mix = 1.0 if t <= 26 else 1.0 - (t - 26) / 2.0
            hold_x = 0.26 - R + 0.06 + 0.09 * u
            wx_l, wy_l, wz_l = hold_x, 0.20, R + 0.48 + 0.06 * u
            wx_r, wy_r, wz_r = hold_x, -0.22, R + 0.48 + 0.06 * u
            close = 0.0   # fingers open wide on release!
        elif t <= 34:
            u = _smoothstep((t - 28) / 6.0)
            mix = max(0.0, 1.0 - u)
            wx_l, wy_l, wz_l = -0.08 - 0.28 * u, 0.28, 0.88
            wx_r, wy_r, wz_r = -0.08 - 0.28 * u, -0.28, 0.88
            close = 0.25
        else:
            mix = 0.0
            wx_l, wy_l, wz_l = rx + 0.18, 0.30, 0.86
            wx_r, wy_r, wz_r = rx + 0.18, -0.30, 0.86
            close = 0.35

        if t in (1, 5, 7, 9, 11, 13, 15, 16, 18, 22, 26, 30, 34, 40):
            p.world_paw(t, ".L", mix, (wx_l, wy_l, wz_l), (0.92, -0.15, -0.34), rx, ry, 0.0, yaw, close)
            p.world_paw(t, ".R", mix, (wx_r, wy_r, wz_r), (0.92, 0.15, -0.34), rx, ry, 0.0, yaw, close)

    # Head & gaze track ball eagerly as it accelerates away!
    for t, nod, turn, tilt in [
        (1, 16, 4, 0), (8, 18, 8, -2), (16, 10, 4, -3), (24, 4, 0, -2), (34, -2, -6, 0), (40, 0, -4, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, 20, -48, brow=12)
    p.eyes(7, 32, -42, brow=16)
    p.eyes(14, 54, -24, brow=18)
    p.eyes(20, 74, -12, brow=16)
    p.eyes(30, smile=1, brow=14)
    p.eyes(36, 48, -6, brow=12)
    p.eyes(40, 32, -4, brow=10)
    p.mouth((1, 0.10), (9, 0.24), (15, 0.56), (22, 0.34), (32, 0.52), (40, 0.18))
    p.tail_follow(40, [(1, 8, 8), (6, 20, -16), (16, 28, 18), (26, 16, -8), (40, 8, 4)])
    p.ear_wave([(1, 2, 2), (6, -10, -10), (16, 14, 14), (24, 8, 8), (40, 2, 2)], 40)


def ball_stairs(p, prop):
    """#28 — Bola turun tangga dan memantul di lantai (84f).

    Markers: F1 atas tangga -> F16 dekat tepi -> F24 mulai turun -> F32 pertengahan ->
    F39 memantul -> F51 dasar tangga -> F55 rendah -> F59 naik -> F62 tinggi ->
    F70 di balik sofa -> F78 terlihat lagi -> F84 settle.
    Separated horizontal motion vs parabolic gravity bounce + crisp squash/stretch at impacts!
    """
    sc = 0.78
    R = 0.349 * sc  # 0.2722

    # Static stairs_sofa prop at origin!
    prop.sub("stairs_sofa")(1, (0.0, 0.0, 0.0))
    prop.sub("stairs_sofa")(84, (0.0, 0.0, 0.0))

    # Ball trajectory down the 3 stairs (top z=0.54, mid z=0.36, low z=0.18, floor z=0.0)
    # and bouncing past the sofa (sofa sits at x=-0.22, y=-1.72; ball goes along x=+0.05..+0.35
    # so from camera at deg=64 on -X, the sofa at x=-0.22 naturally occludes the ball at F68-74,
    # and the ball emerges cleanly past the sofa's front edge at y < -2.25 around F78-84!).
    # Parabolic bounce helper between contact times:
    def eval_ball(t):
        # Horizontal Y moves steadily along -Y (down stairs & across floor)
        if t <= 16:
            u = _smoothstep((t - 1) / 15.0)
            y = 0.88 - 0.30 * u            # rolling toward top step edge (y=0.58)
            x = -0.10 + 0.06 * u
        elif t <= 24:
            u = (t - 16) / 8.0
            y = 0.58 - 0.26 * u            # tipping off top edge onto step 2 (y=0.32)
            x = -0.04 + 0.06 * u
        else:
            u = (t - 24) / 60.0
            y = 0.32 - 3.05 * (0.85 * u + 0.15 * _smoothstep(u))  # 0.32 -> -2.73 past sofa!
            x = 0.02 + 0.32 * u

        # Vertical Z + squash sz with exact surface contact at every impact!
        # Step 3 top: 0.54 (y=0.56..1.04)
        # Step 2 top: 0.36 (y=0.08..0.56)
        # Step 1 top: 0.18 (y=-0.40..0.08)
        # Floor:      0.00 (y < -0.40)
        if t <= 18:
            z = 0.54 + R
            sz = 1.0
        elif t <= 24:
            # Rolling off top step edge into first drop
            u = (t - 18) / 6.0
            z = (0.54 + R) - 0.18 * (u * u)
            sz = 1.0 + 0.05 * u
        elif t == 25:
            # Impact on middle step (z=0.36)!
            z = 0.36 + R * 0.82
            sz = 0.82
        elif t <= 33:
            # Hop from step 2 (z=0.36) to step 1 (z=0.18)
            u = (t - 25) / 8.0
            z0, z1 = 0.36 + R, 0.18 + R
            z = z0 + (z1 - z0) * u + 0.24 * 4.0 * u * (1.0 - u)
            sz = 1.08 if u < 0.25 else (1.05 if u > 0.78 else 1.0)
        elif t == 34:
            # Impact on bottom step (z=0.18)!
            z = 0.18 + R * 0.80
            sz = 0.80
        elif t <= 42:
            # Bounce off bottom step (F39 mid-air peak!) down toward floor
            u = (t - 34) / 8.0
            z0, z1 = 0.18 + R, 0.0 + R
            z = z0 + (z1 - z0) * u + 0.30 * 4.0 * u * (1.0 - u)
            sz = 1.09 if u < 0.22 else (1.06 if u > 0.78 else 1.0)
        elif t <= 50:
            # Extra skip bounce arriving at base of stairs F51!
            u = (t - 42) / 8.0
            z = R + 0.24 * 4.0 * u * (1.0 - u)
            sz = 0.82 if t == 43 else (1.06 if u < 0.25 else 1.0)
        elif t in (51, 52):
            # Big floor impact at base of stairs (F51 dasar tangga, F52 squash!)
            z = R * 0.76
            sz = 0.76
        elif t <= 67:
            # Hero high floor bounce! F55 rendah->rising, F59 naik, F62 tinggi apex, F67 landing!
            u = (t - 52) / 15.0
            z = R + 0.68 * 4.0 * u * (1.0 - u)
            sz = 1.12 if u < 0.18 else (1.08 if u > 0.84 else 1.0)
        elif t == 68:
            # Floor impact right as ball passes behind sofa!
            z = R * 0.84
            sz = 0.84
        elif t <= 77:
            # Smaller bounce behind sofa (F70 di balik sofa) -> lands F77!
            u = (t - 68) / 9.0
            z = R + 0.26 * 4.0 * u * (1.0 - u)
            sz = 1.05 if u < 0.2 else 1.0
        else:
            # F78-84: visible again past sofa, rolling smoothly on floor!
            z = R
            sz = 0.92 if t == 78 else 1.0
        return x, y, z, sz

    for t in range(1, 85):
        bx, by, bz, sz = eval_ball(t)
        sx = 1.0 / (sz ** 0.5)
        prop(t, (bx, by, bz))
        prop.scale(t, (sx * sc, sx * sc, sz * sc))
        # Continuous forward roll matching -Y travel
        prop.rot(t, (-(by - 0.88) / R, 0.0, 0.0))

    # Popo stands on the FAR side of the stairs (+X=+1.05, y=0.55) facing toward camera & stairs (-54 deg)
    # so Popo's face & reactions are 100% visible AND the stairs + bouncing ball + sofa are 100% unobstructed!
    rx, ry, yaw = 1.05, 0.55, -54.0
    p.root_at(1, rx, ry, 0.0, 0.0, yaw, 0.0)
    p.root_at(84, rx, ry, 0.0, 0.0, yaw, 0.0)
    for t in (1, 42, 84):
        p.foot(t, ".L", 0.04, 0.0, 0.06, 0.0)
        p.foot(t, ".R", -0.04, 0.0, -0.06, 0.0)

    for t, h, bow, lean, twist in [
        (1,  -0.045,  8.0, -2.0,  14.0),
        (12, -0.085, 16.0,  4.0,   4.0),   # gentle nudge toward top step
        (24, -0.055, 10.0,  0.0,  -4.0),
        (39, -0.070, 14.0, -4.0, -12.0),   # leans to watch mid-stair bounce!
        (51, -0.105, 18.0, -6.0, -18.0),   # dips down empathetically on floor impact!
        (62, -0.025,  4.0, -4.0, -22.0),   # perks up high for the big apex bounce!
        (72, -0.080, 14.0, -8.0, -28.0),   # cranes neck to see behind sofa!
        (80, -0.035,  6.0, -4.0, -30.0),   # spots ball reappearing!
        (84, -0.045,  4.0, -2.0, -24.0),
    ]:
        p.body_at(t, 0.0, h, bow, lean, twist)

    p.arms(1, (28, 8, -10, -22, 0, "Buka", 0.45), (38, 12, -16, -24, 2, "Buka", 0.55))
    p.arms(12, (30, 8, -8, -22, 0, "Buka", 0.45), (62, 16, -24, -18, 4, "Buka", 0.80))
    p.arms(26, (32, 8, -10, -24, 0, "Buka", 0.50), (34, 10, -10, -24, 0, "Buka", 0.50))
    p.arms(62, (62, 16, -12, -18, 4, "Buka", 0.82), (66, 16, -12, -18, 4, "Buka", 0.82))
    p.arms(78, (30, 8, -10, -22, 0, "Buka", 0.45), (56, 14, -18, -20, 4, "Tunjuk", 0.85))
    p.arms(84, (26, 8, -10, -22, 0, "Buka", 0.40), (36, 10, -12, -22, 2, "Buka", 0.50))

    # Head & Gaze track ball height and -Y travel continuously (gaze leads by 2-3 frames!)
    for t, nod, turn, tilt in [
        (1, 8, 18, -2), (16, 10, 4, 0), (32, 14, -10, 2), (51, 22, -20, 4),
        (62, -6, -26, -4), (72, 14, -32, 6), (80, 10, -34, -2), (84, 8, -28, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, 48, -18, brow=12)
    p.eyes(14, 10, -24, brow=14)
    p.eyes(29, -28, -32, brow=16)
    p.eyes(48, -52, -56, brow=18)    # Gaze leads big floor impact at F51!
    p.eyes(59, -68, 34, brow=20)     # Gaze leads high apex at F62!
    p.eyes(69, -78, -22, brow=16)    # Looking behind sofa
    p.eyes(77, smile=1, brow=18)     # Delighted when ball reappears!
    p.eyes(84, -64, -14, brow=12)
    p.mouth((1, 0.12), (24, 0.25), (39, 0.36), (51, 0.58), (62, 0.72), (72, 0.22), (80, 0.62), (84, 0.30))
    p.tail_follow(84, [(1, 8, 8), (14, 16, -12), (32, 14, 14), (51, 24, -18),
                       (62, 30, 18), (72, 14, -10), (80, 22, 16), (84, 10, 6)])
    p.ear_wave([(1, 4, 4), (16, 8, 8), (39, 10, 6), (51, -8, -8), (62, 16, 16),
                (72, 6, -8), (80, 14, 14), (84, 4, 4)], 84)


def ball_peek(p, prop):
    """#40 — Mengintip berulang di atas bola (52f).

    Markers: F1 hanya mata -> F5 wajah & tangan di tepi -> F9 rendah -> F16 tinggi ->
    F20 rendah -> F28 tinggi -> F36 rendah -> F43 tinggi -> F52 settle.
    Huge yoga ball sits directly in front of Popo; both paws stay anchored on the upper rim
    while Popo bobs up and down rhythmically behind the ball!
    """
    sc = 2.15
    R = 0.349 * sc  # 0.7503; resting top = 1.5007

    # Popo stands behind the big yoga ball at y=+0.22; ball sits in front at y=-0.56.
    p.root_at(1, 0.0, 0.22, 0.0, 0.0, 0.0, 0.0)
    p.root_at(52, 0.0, 0.22, 0.0, 0.0, 0.0, 0.0)
    for t in (1, 26, 52):
        p.foot(t, ".L", 0.05, 0.0, 0.0, 0.0)
        p.foot(t, ".R", -0.05, 0.0, 0.0, 0.0)

    # Rhythmic peek-a-boo elevation schedule matching exact reference markers!
    # Low (lvl=0): eyes just barely peek over ball crown z=1.50!
    # High (lvl=1): full cheerful face + cheeks beam above the ball!
    levels = [
        (1,  0.00),  # F1 hanya mata
        (5,  0.95),  # F5 wajah dan tangan di tepi
        (9,  0.05),  # F9 rendah
        (16, 1.00),  # F16 tinggi
        (20, 0.02),  # F20 rendah
        (28, 1.00),  # F28 tinggi
        (36, 0.04),  # F36 rendah
        (43, 1.00),  # F43 tinggi
        (48, 0.75),
        (52, 0.85),
    ]

    def get_lvl(t):
        for i in range(len(levels) - 1):
            t0, l0 = levels[i]
            t1, l1 = levels[i + 1]
            if t0 <= t <= t1:
                u = _smoothstep((t - t0) / max(1, t1 - t0))
                return l0 + (l1 - l0) * u
        return 0.85

    for t in range(1, 53):
        lvl = get_lvl(t)
        # Subtle ball squish when Popo pushes off the rim (high) vs relaxes (low)
        sz = 0.96 + 0.04 * lvl
        sx = 1.0 / (sz ** 0.5)
        bz = R * sz
        prop(t, (0.0, -0.56, bz))
        prop.scale(t, (sx * sc, sx * sc, sz * sc))

        # Body height & forward lean over ball
        h = -0.37 + 0.31 * lvl
        bow = 30.0 - 20.0 * lvl
        lean = 4.0 * sin(2.0 * pi * t / 24.0) * lvl
        p.body_at(t, 0.0, h, bow, lean, 0.0)
        p.head(t, -18.0 + 12.0 * lvl, 8.0 * sin(2.0 * pi * t / 24.0) * lvl, -lean * 0.5)

        # Both paws stay planted on the upper-rear rim of the ball (world y=-0.30, z=ball_top-0.14)!
        rim_z = 2.0 * bz - 0.16
        for side, s in ((".L", 1), (".R", -1)):
            p.world_paw(
                t, side, 1.0,
                (s * 0.44, -0.22, rim_z),
                (-s * 0.18, -0.78, -0.58),
                0.0, 0.22, 0.0, 0.0, close=0.45,
                elbow=(s * 0.36, -0.10, 0.35),
            )

    # Playful peeking eyes & smiles on high beats!
    p.eyes(1, -10, 20, brow=16)
    p.eyes(5, smile=1, brow=18)
    p.eyes(9, 18, 22, brow=16)
    p.eyes(16, smile=1, brow=18)
    p.eyes(20, -28, 20, brow=16)
    p.eyes(28, smile=1, brow=18)
    p.eyes(36, 26, 20, brow=16)
    p.eyes(43, smile=1, brow=18)
    p.eyes(52, -8, 12, brow=14)
    p.mouth((1, 0.05), (5, 0.62), (9, 0.06), (16, 0.72), (20, 0.06),
            (28, 0.76), (36, 0.08), (43, 0.74), (52, 0.32))
    p.tail_follow(52, [(1, 10, 8), (5, 24, -14), (9, 12, 10), (16, 26, 16),
                       (20, 10, -10), (28, 26, -16), (36, 10, 12), (43, 24, 14), (52, 12, 4)])
    p.ear_wave([(1, -6, -6), (5, 16, 16), (9, -8, -8), (16, 18, 18),
                (20, -8, -8), (28, 18, 18), (36, -8, -8), (43, 18, 18), (52, 6, 6)], 52)


def table_hold_talk(p, prop):
    """#44 (Benda) — Menahan benda di meja sambil berbicara (52f).

    Markers: F1 tangan di sisi benda hijau -> F9 dekat tepi -> F16 tangan bebas naik ->
    F20 mengepal -> F24 membuka -> F32 mengepal lagi -> F43 tangan penahan masih dekat benda.
    Audited catalog entry #44 Benda (source frames 0-44), distinct from studi-gerak #44 Interaksi (44-76)!
    """
    # Work table sits in front of Popo at (0.0, -0.52, 0.0); green jar is on top at (-0.34, -0.54, 1.14..1.44)!
    prop(1, (0.0, -0.52, 0.0))
    prop(52, (0.0, -0.52, 0.0))

    # Popo stands behind table at y=+0.18, feet planted firmly on floor
    p.root_at(1, 0.0, 0.18, 0.0, 0.0, 0.0, 0.0)
    p.root_at(52, 0.0, 0.18, 0.0, 0.0, 0.0, 0.0)
    for t in (1, 26, 52):
        p.foot(t, ".L", 0.04, 0.0, 0.0, 0.0)
        p.foot(t, ".R", -0.04, 0.0, 0.0, 0.0)

    # Chest rotates freely while talking — IK keeps .R paw anchored to the green jar on the table!
    for t, x, h, bow, lean, twist in [
        (1,  -0.02, -0.040,  4.0,  2.0,  -6.0),
        (9,  -0.04, -0.055,  7.0,  3.0, -10.0),
        (16,  0.02, -0.032,  2.0, -2.0,   6.0),
        (20,  0.04, -0.050,  5.0, -4.0,  12.0),   # emphatic beat with fist!
        (24,  0.02, -0.028,  1.0, -2.0,   8.0),   # open palm explanation!
        (32,  0.05, -0.052,  6.0, -4.0,  14.0),   # second fist emphasis!
        (43, -0.01, -0.038,  4.0,  1.0,  -4.0),   # check back toward held green object
        (52,  0.00, -0.040,  3.0,  0.0,  -2.0),
    ]:
        p.body_at(t, x, h, bow, lean, twist)

    # Holding paw (.R, IK=1.0 throughout F1-52): rests cleanly against side/edge of green jar
    # Jar world center is (-0.34, -0.54, 1.30); right edge/side is around (-0.50, -0.44, 1.24)
    # Distance from .R shoulder (-0.40, 0.11, 1.45) to (-0.48, -0.34, 1.24) is ~0.50 (< 0.56 reach!)
    for t, wx, wy, wz, grip in [
        (1,  -0.50, -0.33, 1.24, 0.52),
        (9,  -0.46, -0.34, 1.21, 0.44),   # F9 dekat tepi
        (16, -0.48, -0.33, 1.23, 0.48),
        (24, -0.48, -0.33, 1.23, 0.48),
        (32, -0.46, -0.34, 1.22, 0.52),
        (43, -0.49, -0.33, 1.24, 0.50),   # F43 tangan penahan masih dekat benda
        (52, -0.49, -0.33, 1.24, 0.48),
    ]:
        p.world_paw(t, ".R", 1.0, (wx, wy, wz), (0.38, -0.82, -0.42), 0.0, 0.18, 0.0, 0.0, grip,
                    elbow=(-0.38, -0.08, 0.42))

    # Free gesturing hand (.L, FK): rises at F16 -> Kepal at F20 -> Buka at F24 -> Kepal at F32 -> warm open!
    r_idle = (24, 6, -12, -22, 0, "Genggam", 0.5)  # overridden by IK=1.0 on .R
    p.arms(1,  (24, 6, -14, -24, 0, "Buka", 0.45), r_idle)
    p.arms(9,  (28, 8, -16, -26, 0, "Buka", 0.50), r_idle)
    p.arms(16, (68, 22, -22, -32, 4, "Buka", 0.72), r_idle)   # F16 tangan bebas naik!
    p.arms(20, (74, 34, -26, -42, 4, "Kepal", 0.92), r_idle)  # F20 mengepal!
    p.arms(24, (78, 18, -16, -18, 6, "Buka", 0.95), r_idle)   # F24 membuka!
    p.arms(32, (72, 36, -26, -44, 4, "Kepal", 0.90), r_idle)  # F32 mengepal lagi!
    p.arms(40, (62, 20, -18, -24, 4, "Buka", 0.82), r_idle)
    p.arms(46, (38, 12, -16, -24, 2, "Buka", 0.55), r_idle)
    p.arms(52, (28, 8, -14, -24, 0, "Buka", 0.45), r_idle)

    # Head, Gaze (leads turns by 2-3f!), and lively speech jaw
    for t, nod, turn, tilt in [
        (1, 10, -24, 2), (9, 12, -26, 3), (16, -4, 10, -3), (20, 4, 14, -4),
        (24, -6, 12, 3), (32, 4, 16, -4), (43, 8, -18, 2), (52, 2, -6, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, -54, -24, brow=10)
    p.eyes(13, 56, 8, brow=16)       # Gaze leads look up to listener 3f before F16!
    p.eyes(20, 42, 6, brow=18)
    p.eyes(24, 32, 12, brow=16)
    p.eyes(32, 48, 8, brow=18)
    p.eyes(40, -64, -26, brow=12)    # Gaze leads check back to green object 3f before F43!
    p.eyes(47, smile=1, brow=14)
    p.eyes(52, -18, 4, brow=12)

    p.mouth((1, 0.14), (8, 0.36), (16, 0.54), (20, 0.28), (24, 0.64),
            (29, 0.22), (32, 0.58), (38, 0.38), (44, 0.18), (52, 0.12))
    p.tail_follow(52, [(1, 8, 6), (16, 18, -14), (24, 20, 12), (32, 18, -14), (43, 12, 8), (52, 8, 4)])
    p.ear_wave([(1, 2, 2), (16, 12, 10), (20, -4, 8), (24, 12, 12), (32, -4, 8), (43, 6, 4), (52, 2, 2)], 52)


def book_release(p, prop):
    """#48 — Dari memegang bacaan ke tangan bebas (64f).

    Markers: F1 bacaan dipegang -> F28 masih di depan badan -> F35 bacaan diletakkan ->
    F41 kedua tangan bebas -> F61 lengan membuka -> F64 settle.
    Popo holds open storybook with both IK paws, places it down onto side stool at F35-36,
    opens fingers AFTER contact, then opens both arms freely into warm gesture!
    """
    # Static bedside stool to Popo's right-front (-0.64, -0.34, top z=0.78)
    prop.sub("side_stool")(1, (-0.64, -0.34, 0.0))
    prop.sub("side_stool")(64, (-0.64, -0.34, 0.0))

    # Book center trajectory: held before chest F1-28 -> lowered cleanly onto stool F30-36 -> rests flat F36-64!
    def book_pose(t):
        # returns (bx, by, bz, rot_x, rot_y, rot_z)
        if t <= 28:
            sway_x = 0.03 * sin(2.0 * pi * (t - 1) / 24.0)
            sway_z = 0.02 * cos(2.0 * pi * (t - 1) / 18.0)
            return (sway_x, -0.46, 1.18 + sway_z, -0.42, 0.0, 0.0)
        if t <= 36:
            u = _smoothstep((t - 28) / 8.0)
            bx = 0.0 + (-0.60) * u
            by = -0.46 + 0.12 * u
            bz = 1.18 + (0.81 - 1.18) * u + 0.06 * sin(pi * u)
            rx_b = -0.42 + (-1.57 - (-0.42)) * u  # tilts flat onto stool surface!
            rz_b = 0.35 * u
            return (bx, by, bz, rx_b, 0.0, rz_b)
        return (-0.60, -0.34, 0.81, -1.57, 0.0, 0.35)

    for t in range(1, 65):
        bx, by, bz, rxb, ryb, rzb = book_pose(t)
        prop(t, (bx, by, bz))
        prop.rot(t, (rxb, ryb, rzb))

    # Popo stands at (0.04, 0.0, 0.0), twists toward stool to place book cleanly, then opens to viewer!
    p.root_at(1, 0.04, 0.0, 0.0, 0.0, 0.0, 0.0)
    p.root_at(64, 0.04, 0.0, 0.0, 0.0, 0.0, 0.0)
    for t in (1, 32, 64):
        p.foot(t, ".L", 0.04, 0.0, 0.0, 0.0)
        p.foot(t, ".R", -0.04, 0.0, 0.0, 0.0)

    for t, x, h, bow, lean, twist in [
        (1,   0.00, -0.040,  4.0,  0.0,   0.0),
        (14,  0.02, -0.050,  6.0, -2.0,   4.0),
        (28, -0.02, -0.050,  6.0,  2.0,  -4.0),
        (33, -0.14, -0.130, 18.0, 10.0, -24.0),  # reaches comfortably to side stool!
        (36, -0.16, -0.155, 22.0, 12.0, -28.0),  # book lands flat on stool z=0.78!
        (39, -0.12, -0.110, 14.0,  8.0, -18.0),  # fingers open & hands lift off!
        (44,  0.00, -0.035,  2.0,  0.0,   2.0),  # upright free hands!
        (54,  0.02, -0.025, -3.0, -2.0,   6.0),
        (61,  0.00, -0.022, -4.0,  0.0,   0.0),  # F61 open wide arms!
        (64,  0.00, -0.038,  0.0,  0.0,   0.0),
    ]:
        p.body_at(t, x, h, bow, lean, twist)

    # FK arms for the free-hand phase F41-64 (overridden while IK=1 during F1-38)
    p.arms(1,  (30, 10, -20, -32, 0, "Genggam", 0.72), (30, 10, -20, -32, 0, "Genggam", 0.72))
    p.arms(36, (30, 10, -20, -32, 0, "Buka", 0.45), (30, 10, -20, -32, 0, "Buka", 0.45))
    p.arms(41, (44, 14, -14, -22, 2, "Buka", 0.78), (44, 14, -14, -22, 2, "Buka", 0.78))
    p.arms(52, (74, 20, -12, -16, 4, "Buka", 0.90), (74, 20, -12, -16, 4, "Buka", 0.90))
    p.arms(61, (92, 22, -10, -12, 6, "Buka", 0.95), (92, 22, -10, -12, 6, "Buka", 0.95))
    p.arms(64, (78, 18, -12, -16, 4, "Buka", 0.85), (78, 18, -12, -16, 4, "Buka", 0.85))

    # IK hands lock onto left/right edges of book (gap = ±0.28) during F1..36, open fingers F37..38, release F40!
    for t in (1, 10, 20, 28, 32, 35, 36, 37, 38, 40, 41):
        bx, by, bz, _, _, rzb = book_pose(t)
        if t <= 36:
            mix = 1.0
            grip = 0.74
            lift_off = 0.0
        elif t <= 38:
            # Fingers open AFTER book contacts stool!
            mix = 1.0
            grip = 0.05
            lift_off = 0.04 * (t - 36)
        else:
            mix = 0.0 if t >= 41 else 0.35
            grip = 0.0
            lift_off = 0.14
        # Left hand releases slightly earlier at F34 if distance stretches, right hand guides book flat!
        l_mix = 1.0 if t <= 32 else (0.45 if t == 35 else 0.0)
        # Keep wrist offsets strictly within shoulder reach (<= 0.52)
        lx = bx + 0.28 * cos(rzb)
        ly = by + 0.28 * sin(rzb) + 0.06
        rx_w = bx - 0.25 * cos(rzb)
        ry_w = by - 0.25 * sin(rzb) + 0.06
        if t >= 33:
            # Clamp left wrist gently closer to Popo as she reaches right-front
            lx = max(-0.24, bx + 0.34)
            ly = max(-0.34, by + 0.06)
        p.world_paw(t, ".L", l_mix, (lx, ly, bz + lift_off), (-0.32, -0.82, -0.46), 0.04, 0.0, 0.0, 0.0, grip)
        p.world_paw(t, ".R", mix, (rx_w, ry_w, bz + lift_off), (0.28, -0.82, -0.48), 0.04, 0.0, 0.0, 0.0, grip)

    # Head & Gaze (reads book F1-26 -> gaze leads to stool at F26 -> looks back to viewer F39!)
    for t, nod, turn, tilt in [
        (1, 14, 0, 2), (14, 16, 4, -2), (28, 12, -10, 2), (35, 22, -32, 4),
        (42, -4, 4, -2), (54, -6, 6, 3), (61, -8, 0, 0), (64, -2, 0, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, 0, -52, brow=10)
    p.eyes(14, 16, -48, brow=14)
    p.eyes(26, -72, -44, brow=14)    # Gaze leads head turn to side stool 2-3f ahead!
    p.eyes(35, -64, -56, brow=12)
    p.eyes(39, 32, 16, brow=16)      # Gaze leads head back to viewer!
    p.eyes(48, 12, 10, brow=16)
    p.eyes(58, smile=1, brow=18)
    p.eyes(64, smile=1, brow=16)

    p.mouth((1, 0.22), (10, 0.48), (18, 0.20), (26, 0.42), (35, 0.06),
            (44, 0.38), (54, 0.56), (61, 0.72), (64, 0.40))
    p.tail_follow(64, [(1, 8, 8), (16, 12, -10), (35, 18, 22), (44, 16, -12), (61, 24, 14), (64, 12, 6)])
    p.ear_wave([(1, 4, 4), (16, 8, 6), (35, -6, -4), (44, 12, 12), (61, 16, 16), (64, 6, 6)], 64)


def push_chair_board(p, prop):
    """#57 — Mendorong kursi sambil membawa papan (108f).

    Markers (proportionally mapped to 108f): F1 masuk -> F12 mendorong -> F30 melangkah ->
    F48 melambat -> F66 berhenti dengan papan di dada -> F84 papan mulai turun ->
    F92 papan lebih rendah -> F104 badan condong -> F108 settle.
    Two animated props: chair (rotated +90 deg so backrest faces Popo at -X) pushed by .L paw,
    and flat pastel board carried at chest by .R paw then lowered elbow-first after stopping!
    """
    board_prop = prop.sub("board")

    def s_fn(t):
        # Smooth walk & push distance (0 -> 1.65) decelerating cleanly to stop at F64!
        if t <= 64:
            u = (t - 1) / 63.0
            # Steady stride through F48, smooth deceleration F48-64
            return 1.65 * (0.35 * _smoothstep(u) + 0.65 * (1.0 - (1.0 - u) ** 1.75))
        return 1.65

    x0_popo = -1.32
    chair_gap = 0.88  # chair center is 0.88 ahead of Popo; chair backrest (+Y -> -X at rot_z=90) is at x_chair - 0.49!

    # Animate chair moving cleanly along +X with Popo's push!
    for t in range(1, 109):
        cx = x0_popo + s_fn(t) + chair_gap
        prop(t, (cx, 0.08, 0.0))
        prop.rot(t, (0.0, 0.0, pi * 0.5))

    # Walk track F1..66 (decelerating to stop at F64), then stationary standing/lowering phase F67..108!
    def extra_walk(t, rx, ry, h, bow, twist):
        cx = rx + chair_gap
        # .L paw pushes chair backrest frame at (cx - 0.49, 0.36, 1.38)
        p.world_paw(
            t, ".L", 1.0,
            (cx - 0.49, 0.36, 1.38 + h * 0.4),
            (0.92, -0.12, -0.35),
            rx, ry, 0.0, 86.0, close=0.65,
            elbow=(0.30, -0.05, 0.44),
        )
        # .R paw carries colorful pastel board clearly visible on camera-facing right side (-Y)!
        bx = rx + 0.14
        by = -0.56
        bz = 1.24 + h * 0.5
        board_prop(t, (bx, by, bz))
        board_prop.rot(t, (0.0, 0.0, -0.10))
        p.world_paw(
            t, ".R", 1.0,
            (bx - 0.04, by + 0.10, bz - 0.08),
            (0.25, -0.88, -0.38),
            rx, ry, 0.0, 86.0, close=0.72,
            elbow=(-0.34, -0.10, 0.42),
        )

    p.walk_track(
        1, 66, s_fn, x0=x0_popo, y0=0.0, yaw_deg=86.0,
        step_len=8, lift_h=0.13, lean_fwd=14.0, free_arms=False,
        plant_after=64,
        head_fn=lambda t: (-4.0, -8.0 if t < 50 else -18.0, 0.0),
        extra_fn=extra_walk,
    )

    # Phase 2 (F67..108): Stopped! .L releases chair backrest smoothly, .R elbow folds inward FIRST (F74-82),
    # then lowers the board smoothly (F84-96) as Popo leans forward inspecting (F98-108)!
    rx_stop = x0_popo + 1.65
    cx_stop = rx_stop + chair_gap
    p.arms(1,  (36, 10, -18, -28, 0, "Genggam", 0.65), (36, 10, -18, -28, 0, "Genggam", 0.72))
    p.arms(74, (28, 8, -12, -24, 0, "Buka", 0.45), (34, 10, -18, -32, 0, "Genggam", 0.72))
    p.arms(108, (24, 6, -10, -20, 0, "Buka", 0.40), (30, 8, -16, -28, 0, "Genggam", 0.70))

    for t in range(67, 109):
        p.root_at(t, rx_stop, 0.0, 0.0, 0.0, 86.0, 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.04, 0.0)
        p.foot(t, ".R", 0.0, 0.0, -0.04, 0.0)

        if t <= 82:
            # Settling upright with board held clearly at chest; elbow folds inward before lowering!
            u = _smoothstep((t - 67) / 15.0)
            h = -0.045 + 0.005 * u
            bow = 8.0 - 4.0 * u
            lean = -2.0 * u
            twist = -8.0 * u
            bx, by, bz = rx_stop + 0.14 - 0.02 * u, -0.56 + 0.02 * u, 1.24 - 0.02 * u
            b_pitch = 0.0
            elbow_r = (-0.34 + 0.10 * u, -0.16, 0.36)  # elbow tucks inward before lowering!
        elif t <= 96:
            # F84 papan mulai turun -> F92 papan lebih rendah!
            u = _smoothstep((t - 82) / 14.0)
            h = -0.040 - 0.065 * u
            bow = 4.0 + 14.0 * u
            lean = -2.0 - 4.0 * u
            twist = -8.0 - 6.0 * u
            bx = rx_stop + 0.12 + 0.04 * u
            by = -0.54 - 0.02 * u
            bz = 1.22 - 0.36 * u          # lowers clearly from 1.22 -> 0.86!
            b_pitch = 0.20 * u
            elbow_r = (-0.26, -0.14, 0.30)
        else:
            # F98-108 badan condong forward inspecting/presenting!
            u = _smoothstep((t - 96) / 12.0)
            h = -0.105 - 0.025 * u
            bow = 18.0 + 8.0 * u
            lean = -6.0
            twist = -14.0
            bx = rx_stop + 0.16 + 0.03 * u
            by = -0.56
            bz = 0.86 - 0.05 * u
            b_pitch = 0.20 + 0.06 * u
            elbow_r = (-0.26, -0.14, 0.28)

        p.body_at(t, 0.0, h, bow, lean, twist)

        # .L paw releases chair backrest cleanly F67-76
        if t <= 76:
            u_rel = _smoothstep((t - 67) / 9.0)
            l_mix = max(0.0, 1.0 - u_rel)
            p.world_paw(
                t, ".L", l_mix,
                (cx_stop - 0.49 - 0.14 * u_rel, 0.36, 1.36 - 0.20 * u_rel),
                (0.86, -0.15, -0.48),
                rx_stop, 0.0, 0.0, 86.0, close=0.65 * (1.0 - u_rel),
            )
        elif t == 77:
            p.world_paw(t, ".L", 0.0, (rx_stop + 0.20, 0.38, 0.96), (0.5, 0.0, -0.86),
                        rx_stop, 0.0, 0.0, 86.0, close=0.30)

        # Board & .R paw stay locked cleanly together through F108!
        board_prop(t, (bx, by, bz))
        board_prop.rot(t, (b_pitch, 0.0, -0.10))
        p.world_paw(
            t, ".R", 1.0,
            (bx - 0.04, by + 0.10, bz - 0.06),
            (0.25, -0.88, -0.38),
            rx_stop, 0.0, 0.0, 86.0, close=0.72,
            elbow=elbow_r,
        )

        # Head follows board down and leans forward attentively
        if t in (67, 76, 84, 92, 102, 108):
            nod_map = {67: -2.0, 76: 2.0, 84: 12.0, 92: 18.0, 102: 12.0, 108: 10.0}
            turn_map = {67: -18.0, 76: -24.0, 84: -28.0, 92: -26.0, 102: -20.0, 108: -18.0}
            p.head(t, nod_map[t], turn_map[t], -3.0)

    # Gaze leads every beat: ahead while pushing -> down to board at F81 (3f before F84!) -> forward lean!
    p.eyes(1, 36, 4, brow=12)
    p.eyes(24, 42, 6, brow=14)
    p.eyes(48, 22, 4, brow=12)
    p.eyes(64, -24, 4, brow=12)
    p.eyes(81, -42, -46, brow=14)    # Gaze leads lowering board 3f ahead!
    p.eyes(92, -36, -52, brow=14)
    p.eyes(100, -18, -16, brow=16)
    p.eyes(108, -14, -10, brow=14)
    p.mouth((1, 0.14), (24, 0.24), (56, 0.12), (68, 0.06), (88, 0.18), (104, 0.34), (108, 0.20))
    p.tail_follow(108, [(67, 12, 10), (78, 10, -8), (88, 16, 12), (100, 20, -10), (108, 12, 4)])
    p.ear_wave([(67, 4, 4), (78, 6, 6), (88, -6, -4), (102, 10, 10), (108, 4, 4)], 108)


# ============================================================================
# SHOT REGISTRY, PROPS, & CAMERA PRESETS (13 exercises / 812 frames)
# Tuple format: (func, title, length, ref_clips, local_qa_frames)
# ============================================================================

SHOTS = [
    # Group A: Tumpuan & Keseimbangan (6)
    (ball_stand,       "Berdiri dari bola menggelinding",   48, [1],  [1, 10, 18, 24, 34, 46]),
    (table_peek,       "Jongkok belakang meja lalu muncul", 88, [2],  [1, 24, 38, 58, 72, 86]),
    (ball_balance,     "Menjaga keseimbangan di atas bola", 60, [26], [1, 13, 20, 34, 46, 58]),
    (chair_ride,       "Duduk di kursi bergerak",           48, [29], [1, 14, 24, 30, 36, 46]),
    (cheek_talk,       "Berbicara dengan pipi menempel",    72, [31], [1, 16, 28, 49, 60, 70]),
    (low_rise_cross,   "Bangkit dari rendah lalu melintas", 48, [53], [1, 13, 18, 24, 34, 44]),
    # Group B: Benda (7 — audited complete including #44 Benda)
    (ball_bounce_duo,  "Pantulan bersama di atas bola",     48, [3],  [1, 5, 13, 21, 33, 44]),
    (ball_push,        "Mendorong dan melepas bola",        40, [27], [1, 8, 13, 18, 26, 38]),
    (ball_stairs,      "Bola turun tangga dan memantul",    84, [28], [1, 18, 32, 51, 62, 78]),
    (ball_peek,        "Mengintip berulang di atas bola",   52, [40], [1, 5, 9, 16, 28, 43]),
    (table_hold_talk,  "Menahan benda di meja sambil bicara", 52, [44], [1, 9, 16, 20, 24, 43]),
    (book_release,     "Dari memegang bacaan ke tangan bebas", 64, [48], [1, 16, 28, 36, 44, 60]),
    (push_chair_board, "Mendorong kursi sambil bawa papan", 108, [57], [1, 16, 36, 66, 88, 104]),
]

# Per-action primary prop spec: (kind, scale, has_shadow)
PROPS = {
    ball_stand:       ("ball",       1.42, True),
    table_peek:       ("counter",    1.00, False),
    ball_balance:     ("ball",       1.48, True),
    chair_ride:       ("chair",      1.00, False),
    cheek_talk:       ("mattress",   1.00, False),
    low_rise_cross:   ("cushion",    1.00, False),
    ball_bounce_duo:  ("ball",       1.45, True),
    ball_push:        ("ball",       1.12, True),
    ball_stairs:      ("ball",       0.78, True),
    ball_peek:        ("ball",       2.15, True),
    table_hold_talk:  ("work_table", 1.00, False),
    book_release:     ("book",       1.00, False),
    push_chair_board: ("chair",      1.00, False),
}

# Optional secondary props per action: {func: [(key_name, kind, scale, has_shadow), ...]}
EXTRA_PROPS = {
    ball_stairs:      [("stairs_sofa", "stairs_sofa", 1.00, False)],
    book_release:     [("side_stool",  "side_stool",  1.00, False)],
    push_chair_board: [("board",       "board",       1.00, False)],
}

# Per-action camera specification: (azimuth_deg, cam_z, ortho_scale, look_x, look_y, look_z)
CAMERAS = {
    ball_stand:       (28,  2.05, 4.65, -0.05,  0.00, 1.20),
    table_peek:       (8,   2.15, 4.25,  0.00,  0.00, 1.36),
    ball_balance:     (22,  2.15, 4.25,  0.00,  0.00, 1.42),
    chair_ride:       (20,  2.05, 4.70, -0.12,  0.10, 1.32),
    cheek_talk:       (34,  1.50, 3.25,  0.00, -0.25, 0.72),
    low_rise_cross:   (16,  1.95, 4.65,  0.22,  0.05, 1.18),
    ball_bounce_duo:  (46,  2.00, 4.40,  0.00,  0.00, 1.32),
    ball_push:        (14,  1.90, 4.95,  0.22,  0.00, 1.12),
    ball_stairs:      (60,  2.15, 5.55,  0.10, -0.45, 1.12),
    ball_peek:        (6,   1.90, 3.95,  0.00, -0.20, 1.38),
    table_hold_talk:  (20,  1.95, 4.05, -0.06, -0.15, 1.32),
    book_release:     (20,  1.95, 4.15, -0.14, -0.12, 1.26),
    push_chair_board: (14,  2.05, 5.40,  0.15,  0.00, 1.22),
}

# Hero summary frame (1-based local frame) per action for Ringkas.png
HERO_FRAMES = {
    ball_stand:       18,
    table_peek:       72,
    ball_balance:     20,
    chair_ride:       14,
    cheek_talk:       49,
    low_rise_cross:   24,
    ball_bounce_duo:  5,
    ball_push:        18,
    ball_stairs:      62,
    ball_peek:        16,
    table_hold_talk:  24,
    book_release:     36,
    push_chair_board: 36,
}
