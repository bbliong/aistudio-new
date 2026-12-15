"""Popo Wave 1 locomotion, acrobatics, pivot, and crawl studies (18 actions, 24 fps).

All actions start at local frame 1 in ARM_Popo armature units and follow the
same conventions as physical_actions.py and cat_actions.py:
- Root/Hips drive global translation, weight shift, and body pitch/yaw.
- IK_Foot.L/R stay floor-locked during stance (checked 1 frame before/after contact).
- Gaze leads Head rotation by 2-3 frames.
- Tail.01..04 and Ear/EarTip follow through with staggered lag.
"""
from math import cos, pi, radians, sin
from mathutils import Matrix
from physical_actions import Shot
from study_actions import FIST, IN, OPEN


def _smoothstep(u):
    u = max(0.0, min(1.0, u))
    return u * u * (3.0 - 2.0 * u)


class LocoShot(Shot):
    """Extended Pose/Shot helper with Root world transforms and locomotion cycles."""

    def root_at(self, t, x=0.0, y=0.0, z=0.0, pitch=0.0, yaw=0.0, roll=0.0):
        # Root local axes: X=+X, Y=+Z(up), Z=-Y(forward)
        self.move(t, "Root", x, z, -y)
        self.rot(t, "Root", pitch, yaw, roll)

    def world_foot(self, t, side, wx, wy, wz, rx, ry, rz, yaw_deg, roll=0.0):
        """Place IK_Foot in world armature coords given Root pose (rx, ry, rz, yaw)."""
        sign = 1.0 if side == ".L" else -1.0
        a = radians(yaw_deg)
        dx_w = wx - rx
        dy_w = wy - ry
        lx = cos(a) * dx_w + sin(a) * dy_w
        ly = -sin(a) * dx_w + cos(a) * dy_w
        lz = wz - rz
        self.foot(t, side, lx - sign * 0.25, lz, -ly, roll)

    def ear_wave(self, keys, end):
        for t, left, right in keys:
            for side, sign, ang in ((".L", 1, left), (".R", -1, right)):
                self.rot(t, "Ear" + side, ang * 0.48, 0, sign * ang)
                self.rot(min(end, t + 2), "EarTip" + side, ang * 0.24, 0, sign * ang * 0.55)

    def quad_posture(self, keys):
        """Four-paw posture with optional lateral x and Root-space y, z, pitch."""
        rest = self.b["Tail.01"].bone.matrix_local.to_3x3()
        for row in keys:
            if len(row) == 9:
                t, y, z, pitch, nod, turn, tilt, tail, sweep = row
                x = 0.0
            else:
                t, x, y, z, pitch, nod, turn, tilt, tail, sweep = row
            self.move(t, "Hips", x, z - 0.745, -y)
            self.rot(t, "Hips", pitch)
            self.head(t, nod - pitch, turn, tilt)
            world = Matrix.Rotation(radians(sweep), 3, "Z") @ Matrix.Rotation(radians(tail), 3, "X")
            local = Matrix.Rotation(-radians(pitch), 3, "X") @ world
            self.key(t, "Tail.01", "rotation_euler", (rest.transposed() @ local @ rest).to_euler())

    def tail_follow(self, end, samples):
        """Staggered 4-segment tail follow-through: samples = [(t, lift_deg, sway_deg), ...]."""
        for t, lift, sway in samples:
            for j, w in enumerate((1.0, 0.58, 0.34, 0.18)):
                f = t if t in (1, end) else min(end, t + j)
                self.rot(f, f"Tail.0{j+1}", lift * w, 0, sway * w)

    def run_track(
        self,
        start,
        end,
        s_fn,
        x0=0.0,
        y0=0.0,
        yaw_deg=0.0,
        step_len=6,
        stance=4,
        lift_h=0.18,
        lean_fwd=15.0,
        arm_amp=46.0,
        phase=0.0,
        is_ido=False,
        head_fn=None,
        eye_fn=None,
        mouth_fn=None,
        plant_before=None,
        plant_after=None,
    ):
        """Biomechanical run cycle with zero-slide locked stance and 2-frame flight."""
        period = 2 * step_len
        a = radians(yaw_deg)
        fx, fy = sin(a), -cos(a)  # forward unit vector in armature XY

        # Precompute contact anchors per foot cycle so stance feet never slide.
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
                # Center stance around 0 so forward/back reach stays <= 0.18
                half_span = 0.5 * (s_fn(min(end, t_c + stance)) - s_fn(max(start, t_c)))
                fwd = max(-0.19, min(0.19, half_span - ds))
                roll = -8.0 * (u / max(1, stance)) + 4.0
                return fwd, 0.0, roll, True
            # Swing phase
            swing_len = period - stance
            v = (u - stance) / swing_len
            t_prev_c = start + k * period - offset
            t_next_c = start + (k + 1) * period - offset
            half_prev = 0.5 * (s_fn(min(end, t_prev_c + stance)) - s_fn(max(start, t_prev_c)))
            half_next = 0.5 * (s_fn(min(end, t_next_c + stance)) - s_fn(max(start, t_next_c)))
            fwd_start = -min(0.19, half_prev)
            fwd_end = min(0.19, half_next)
            fwd = fwd_start + (fwd_end - fwd_start) * _smoothstep(v)
            lift = lift_h * sin(pi * v)
            roll = -12.0 * (1.0 - v) + 9.0 * v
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

            # Vertical hip bounce: absorb on stance, rise slightly on flight
            if plant_before is not None and t <= plant_before:
                h = -0.045
                twist = 0.0
                lean = 0.0
                bow = 2.0
                swing_s = 0.0
            elif plant_after is not None and t >= plant_after:
                h = -0.055
                twist = 0.0
                lean = 0.0
                bow = 4.0
                swing_s = 0.0
            else:
                ang = 2.0 * pi * ((t - start) + phase) / period
                # Bounce at 2x stride frequency: low during mid-stance, higher at flight
                if l_on or r_on:
                    h = -0.095 + 0.025 * cos(2.0 * ang)
                else:
                    h = -0.012
                swing_s = sin(ang)
                twist = 10.0 * swing_s
                lean = -4.5 * swing_s
                bow = lean_fwd + 2.5 * cos(2.0 * ang)

            self.body_at(t, -0.015 * swing_s, h, bow, lean, twist)

            # Opposite arm-leg swing (right arm forward when left foot forward)
            la_sw = -arm_amp * swing_s - 6.0
            ra_sw = arm_amp * swing_s - 6.0
            self.arms(
                t,
                (26 + 10 * abs(swing_s), 16, la_sw, -44 - 8 * max(0.0, -swing_s), 4, "Kepal", 0.75),
                (26 + 10 * abs(swing_s), 16, ra_sw, -44 - 8 * max(0.0, swing_s), 4, "Kepal", 0.75),
            )

            if head_fn:
                nod, turn, tilt = head_fn(t)
                self.head(t, nod, turn, tilt)
            else:
                self.head(t, -bow * 0.45, -twist * 0.35, -lean * 0.4)

            if eye_fn and not is_ido:
                eye_fn(t)
            elif is_ido and t in (start, end):
                self.key(t, "Head", "Blink.L", 0.0)
                self.key(t, "Head", "Blink.R", 0.0)

            if mouth_fn:
                self.key(t, "Head", "Jaw Open", mouth_fn(t))

            if t in (start, end) or (t - start) % 3 == 0:
                ear_keys.append((t, -6.0 * (h + 0.06) * 14.0, -6.0 * (h + 0.06) * 14.0))
                tail_keys.append((t, 12.0 + 35.0 * max(0.0, -h), 16.0 * swing_s))

        self.ear_wave(ear_keys, end)
        self.tail_follow(end, tail_keys)


# ============================================================================
# GROUP A: LOKOMOSI / LANGKAH & LARI (7 exercises)
# ============================================================================

def run_chase(p, prop):
    """#07 — Lari samping dengan ancaman mendekat (48f, yoga ball chasing from behind)."""
    # Popo runs from x=-1.9 to x=+1.7 along +X (yaw=+90 deg); ball closes gap behind her.
    def s_fn(t):
        return 3.6 * (t - 1) / 47.0

    def head_fn(t):
        # Looks ahead, glances back at F27 (gaze leads at F24-25!), snaps forward F36+
        if t < 23:
            return (-6, -4, 2)
        if t < 27:
            u = _smoothstep((t - 23) / 4.0)
            return (-6 + 4 * u, -4 - 62 * u, 2 + 8 * u)
        if t < 34:
            return (-2, -66, 10)
        if t < 39:
            u = _smoothstep((t - 34) / 5.0)
            return (-2 - 6 * u, -66 + 62 * u, 10 - 8 * u)
        return (-8, -4, 2)

    def eye_fn(t):
        # Gaze leads head turn at F24 (3 frames before F27!)
        if t in (1, 12, 21):
            p.eyes(t, 45, 10, brow=12)
        elif t == 24:
            p.eyes(t, -95, 16, brow=18)
        elif t == 27:
            p.eyes(t, -92, 14, brow=19)
        elif t == 33:
            p.eyes(t, 82, 18, brow=18)
        elif t == 36:
            p.eyes(t, 68, 12, brow=16)
        elif t in (41, 48):
            p.eyes(t, 80, 14, brow=19)

    def mouth_fn(t):
        if t < 24:
            return 0.28
        if t < 35:
            return 0.68
        return 0.78

    p.run_track(
        1, 48, s_fn, x0=-1.9, y0=0.0, yaw_deg=90.0,
        step_len=6, stance=4, lift_h=0.19, lean_fwd=16.0, arm_amp=50.0,
        head_fn=head_fn, eye_fn=eye_fn, mouth_fn=mouth_fn,
    )
    # Yoga ball closes gap independently from x=-3.85 to x=+0.82
    for t in range(1, 49, 2):
        u = (t - 1) / 47.0
        bx = -3.85 + 4.67 * (0.85 * u + 0.15 * u * u)
        prop(t, (bx, 0.0, 0.40))
    prop(48, (0.82, 0.0, 0.40))


def stairs_hesitate(p, prop):
    """#08 — Menuruni tangga lalu ragu (72f, 3 pastel steps, pause & hesitate at middle step)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(72, (0.0, 0.0, 0.0))
    # Steps along -Y (compact child-sized treads so IK leg reach stays well within 0.53):
    # Top landing: y=0.80, z=0.54
    # Step 1 (middle): y=0.32, z=0.36
    # Step 2 (lower): y=-0.16, z=0.18
    # Floor: y=-0.64, z=0.00
    root_keys = [
        (1, 0.80, 0.54), (12, 0.80, 0.54),
        (18, 0.60, 0.44), (24, 0.40, 0.36),
        (30, 0.32, 0.36), (36, 0.32, 0.36),
        (44, 0.34, 0.36), (50, 0.32, 0.36),
        (56, 0.04, 0.24), (62, -0.26, 0.12),
        (68, -0.56, 0.01), (72, -0.64, 0.0),
    ]

    def interp_root(t):
        for i in range(len(root_keys) - 1):
            t0, y0, z0 = root_keys[i]
            t1, y1, z1 = root_keys[i + 1]
            if t0 <= t <= t1:
                u = _smoothstep((t - t0) / max(1, t1 - t0))
                return y0 + (y1 - y0) * u, z0 + (z1 - z0) * u
        return root_keys[-1][1], root_keys[-1][2]

    # World foot targets (wy, wz, roll) per frame
    def foot_r(t):
        if t <= 12:
            return (0.80, 0.54, 0.0)
        if t <= 22:
            u = _smoothstep((t - 12) / 10.0)
            return (0.80 - 0.48 * u, 0.54 - 0.18 * u + 0.12 * sin(pi * u), 8.0 * sin(pi * u))
        if t <= 56:
            return (0.32, 0.36, 0.0)
        if t <= 63:
            u = _smoothstep((t - 56) / 7.0)
            return (0.32 - 0.48 * u, 0.36 - 0.18 * u + 0.11 * sin(pi * u), 8.0 * sin(pi * u))
        if t <= 70:
            u = _smoothstep((t - 63) / 7.0)
            return (-0.16 - 0.48 * u, 0.18 - 0.18 * u + 0.11 * sin(pi * u), 7.0 * sin(pi * u))
        return (-0.64, 0.0, 0.0)

    def foot_l(t):
        if t <= 22:
            return (0.80, 0.54, 0.0)
        if t <= 32:
            u = _smoothstep((t - 22) / 10.0)
            return (0.80 - 0.48 * u, 0.54 - 0.18 * u + 0.12 * sin(pi * u), -8.0 * sin(pi * u))
        if t <= 48:
            return (0.32, 0.36, 0.0)
        if t <= 56:
            u = _smoothstep((t - 48) / 8.0)
            return (0.32 - 0.48 * u, 0.36 - 0.18 * u + 0.12 * sin(pi * u), -9.0 * sin(pi * u))
        if t <= 62:
            return (-0.16, 0.18, 0.0)
        if t <= 71:
            u = _smoothstep((t - 62) / 9.0)
            return (-0.16 - 0.48 * u, 0.18 - 0.18 * u + 0.11 * sin(pi * u), -6.0 * sin(pi * u))
        return (-0.64, 0.0, 0.0)

    for t in range(1, 73):
        ry, rz = interp_root(t)
        p.root_at(t, 0.0, ry, rz, 0.0, 0.0, 0.0)
        ly, lz, lroll = foot_l(t)
        r_y, r_z, rroll = foot_r(t)
        mid_y = 0.5 * (ly + r_y)
        low_z = min(lz, r_z)
        hips_h = max(-0.24, min(-0.045, (low_z - rz) - 0.11))
        hips_back = max(-0.24, min(0.24, mid_y - ry))
        bow = 12.0 if (13 <= t <= 25 or 49 <= t <= 66) else (6.0 if 34 <= t <= 48 else 4.0)
        lean = 5.0 if 14 <= t <= 22 else (-5.0 if 24 <= t <= 32 else (4.0 if 38 <= t <= 46 else 0.0))
        p.body_at(t, -lean * 0.008, hips_h, bow, lean, 0.0, back=hips_back)
        p.world_foot(t, ".L", 0.25, ly, lz, 0.0, ry, rz, 0.0, lroll)
        p.world_foot(t, ".R", -0.25, r_y, r_z, 0.0, ry, rz, 0.0, rroll)

    # Arms: cautious balance out while descending, tucked in during hesitation F36-F48
    p.arms(1)
    p.arms(16, (44, 14, -18, -20, 4, "Buka", 0.75), (42, 12, 10, -24, 4, "Buka", 0.75))
    p.arms(28, (36, 10, 12, -22, 4, "Buka", 0.7), (46, 14, -16, -20, 4, "Buka", 0.7))
    p.arms(38, IN, IN)
    p.arms(47, (24, 12, -20, -34, 0, "Genggam", 0.5), (24, 12, -20, -34, 0, "Genggam", 0.5))
    p.arms(56, OPEN, (44, 10, -18, -22, 4, "Buka", 0.8))
    p.arms(66, (42, 12, 12, -22, 4, "Buka", 0.75), OPEN)
    p.arms(72)

    # Head & Gaze (gaze leads head by 2-3 frames!)
    p.eyes(1, 0, -25, brow=8)
    p.eyes(6, -15, -88, brow=14)   # Gaze down ahead of F9 head nod
    p.eyes(22, -10, -80, brow=12)
    p.eyes(35, 32, -72, brow=16)   # Hesitation glance
    p.eyes(41, 0, 0, top=0.95)     # Nervous blink
    p.eyes(44, -22, -88, brow=15)
    p.eyes(52, 0, -78, brow=10)
    p.eyes(64, 0, -52, brow=12)
    p.eyes(70, smile=1)
    p.eyes(72, smile=1)

    for t, nod, turn, tilt in [
        (1, 4, -6, 0), (9, 22, -4, 3), (24, 18, 2, -2),
        (36, 14, 10, 6), (44, 8, -14, -5), (53, 20, -2, 2),
        (65, 14, 0, 0), (72, -2, -6, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0), (36, 0.14), (45, 0.05), (56, 0.25), (69, 0.42), (72, 0.2))
    p.ear_wave([(1, 2, 2), (16, -6, -4), (30, 5, 4), (42, -10, -8), (56, 8, 6), (72, 2, 2)], 72)
    p.tail_follow(72, [(1, 8, 0), (18, 18, -14), (32, 12, 12), (44, 6, -8), (58, 20, 15), (72, 8, 0)])


def delayed_chase(p, prop):
    """#23 — Berangkat disusul setelah jeda (64f, Popo watches partner leave, crouches, sprints)."""
    # F1-F34: Popo stands at x=-1.75 watching partner depart toward +X
    # F35-F44: Anticipation crouch & lean forward (F44 low)
    # F45-F64: Explosive sprint chasing toward +X
    def s_fn(t):
        if t <= 44:
            return 0.0
        u = (t - 44) / 20.0
        return 2.45 * (0.35 * u * u + 0.65 * u)

    # Planted observation & anticipation F1-F44
    for t, x, h, bow, lean, twist in [
        (1, 0.0, -0.04, 0, 0, 0),
        (14, 0.02, -0.045, 4, -2, 8),
        (28, 0.03, -0.055, 7, -3, 10),
        (36, 0.02, -0.09, 12, -2, 6),
        (42, -0.02, -0.22, 24, 0, 4),
        (44, 0.02, -0.23, 26, 0, 2),
    ]:
        p.root_at(t, -1.75, 0.0, 0.0, 0.0, 90.0, 0.0)
        p.body_at(t, x, h, bow, lean, twist)
        p.foot(t, ".L", 0.0, 0.0, 0.04)
        p.foot(t, ".R", 0.0, 0.0, -0.04)

    p.arms(1)
    p.arms(18, (22, 6, -12, -16, 0, "Buka", 0.4), (24, 6, -12, -16, 0, "Buka", 0.4))
    p.arms(35, IN, IN)
    p.arms(44, (36, 12, 34, -46, 0, "Kepal", 0.8), (36, 12, -28, -50, 0, "Kepal", 0.8))

    # Gaze watches partner move right (+X = Popo's forward!), leads head
    p.eyes(1, 15, 5, brow=6)
    p.eyes(11, 52, 8, brow=12)
    p.eyes(26, 70, 12, brow=16)
    p.eyes(38, 80, 10, top=0.2, brow=18)
    p.eyes(44, 88, 12, brow=19)

    for t, nod, turn, tilt in [
        (1, 0, -14, 0), (14, -2, 0, 2), (28, -4, 4, 4), (39, -10, 4, 2), (44, -14, 2, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0), (22, 0.16), (35, 0.06), (44, 0.45), (54, 0.62), (64, 0.48))

    # Sprint phase F45-F64
    p.run_track(
        45, 64, s_fn, x0=-1.75, y0=0.0, yaw_deg=90.0,
        step_len=5, stance=3, lift_h=0.20, lean_fwd=19.0, arm_amp=54.0,
        eye_fn=lambda t: p.eyes(t, 62, 10, brow=16) if t in (46, 54, 62) else None,
        mouth_fn=lambda t: 0.62 if t < 60 else 0.48,
    )
    p.ear_wave([(1, 0, 0), (18, -4, -4), (36, 8, 8), (44, -14, -12), (52, 10, 10), (64, -6, -6)], 64)
    p.tail_follow(64, [(1, 6, 0), (24, 10, -8), (44, 24, 12), (54, 14, -16), (64, 18, 14)])


def delayed_chase_partner(p):
    """Ido leaves first during #23 (F1-F64) while Popo watches then chases."""
    def s_fn(t):
        if t <= 7:
            return 0.0
        u = (t - 7) / 57.0
        return 4.6 * _smoothstep(min(1.0, u * 1.15))

    p.run_track(
        1, 64, s_fn, x0=-0.65, y0=0.55, yaw_deg=90.0,
        step_len=7, stance=5, lift_h=0.14, lean_fwd=9.0, arm_amp=34.0,
        is_ido=True, plant_before=7,
    )


def run_to_cam(p, prop):
    """#38 — Lari ke arah kamera melewati tepi layar (52f, advancing along -Y with mid-run blink)."""
    def s_fn(t):
        # Advance from y=+2.6 toward camera to y=-2.45 (total 5.05 units!)
        u = (t - 1) / 51.0
        return 5.05 * (0.85 * u + 0.15 * u * u)

    def eye_fn(t):
        if t in (1, 13, 24):
            p.eyes(t, 0, 18, brow=16)
        elif t in (27, 29):
            # Mid-run blink / eyes closed at F28 as noted in #38!
            p.eyes(t, 0, 0, smile=1, brow=12)
        elif t == 32:
            p.eyes(t, -12, 22, brow=18)
        elif t in (38, 46, 52):
            p.eyes(t, -18, 25, brow=19)

    p.run_track(
        1, 52, s_fn, x0=0.0, y0=2.6, yaw_deg=0.0,
        step_len=6, stance=4, lift_h=0.20, lean_fwd=17.0, arm_amp=52.0,
        head_fn=lambda t: (-7, -4 * sin(t * 0.4), 3 * cos(t * 0.4)),
        eye_fn=eye_fn,
        mouth_fn=lambda t: 0.55 if 26 <= t <= 42 else 0.32,
    )


def hallway_duo(p, prop):
    """#54 (Langkah) — Dua pelari dalam satu lorong (52f, Popo + Ido phase-offset sprint)."""
    def s_fn(t):
        u = (t - 1) / 51.0
        return 4.35 * u

    def head_fn(t):
        # Looks up slightly around F21 ("kepala menengadah")
        if 16 <= t <= 28:
            u = sin(pi * (t - 16) / 12.0)
            return (-8 - 14 * u, 10 * u, 3 * u)
        return (-6, 6, 0)

    def eye_fn(t):
        if t in (1, 10):
            p.eyes(t, 28, 10, brow=12)
        elif t == 18:
            p.eyes(t, 35, 62, brow=16)  # Gaze lifts ahead of F21 head tilt up
        elif t == 25:
            p.eyes(t, 22, 48, brow=15)
        elif t in (34, 44, 52):
            p.eyes(t, 15, 16, brow=14)

    p.run_track(
        1, 52, s_fn, x0=-0.56, y0=2.3, yaw_deg=0.0,
        step_len=6, stance=4, lift_h=0.19, lean_fwd=15.0, arm_amp=48.0,
        phase=0.0, head_fn=head_fn, eye_fn=eye_fn,
        mouth_fn=lambda t: 0.48 if 18 <= t <= 34 else 0.25,
    )


def hallway_duo_partner(p):
    """Ido runs beside Popo in #54 with offset stride phase and clear silhouette separation."""
    def s_fn(t):
        u = (t - 1) / 51.0
        return 4.15 * u

    p.run_track(
        1, 52, s_fn, x0=0.68, y0=2.55, yaw_deg=0.0,
        step_len=6, stance=4, lift_h=0.18, lean_fwd=14.0, arm_amp=46.0,
        phase=3.5, is_ido=True,
    )


def run_front_read(p, prop):
    """#55 — Membaca fase lari dari depan (52f, clear opposite arm-leg & foot-vs-shadow read)."""
    def s_fn(t):
        u = (t - 1) / 51.0
        return 3.85 * u

    def eye_fn(t):
        if t in (1, 6):
            p.eyes(t, 0, 12, brow=12)
        elif t in (8, 10):
            p.eyes(t, 0, 0, smile=1)  # Blink at F8 per #55 pose marker!
        elif t in (13, 25, 35, 48, 52):
            p.eyes(t, 0, 14, brow=14)

    p.run_track(
        1, 52, s_fn, x0=0.0, y0=2.15, yaw_deg=0.0,
        step_len=6, stance=4, lift_h=0.22, lean_fwd=14.0, arm_amp=54.0,
        head_fn=lambda t: (-5, 4 * sin(t * 0.5), 2 * cos(t * 0.5)),
        eye_fn=eye_fn,
        mouth_fn=lambda t: 0.38 if t > 18 else 0.12,
    )


def start_sprint(p, prop):
    """#59 — Bersiap lalu menyusul dari posisi diam (44f, stillness -> blink -> chest-lead burst)."""
    # F1-F14: Still standing pose facing +X (yaw=+90)
    # F15-F17: Quick blink & focus
    # F18-F21: Short sharp anticipation (chest leads hips forward!)
    # F22-F44: High-cadence sprint off-frame toward +X
    for t, h, bow, lean in [
        (1, -0.04, 0, 0), (11, -0.042, 2, 0), (15, -0.06, 5, 0),
        (18, -0.175, 22, 0), (20, -0.195, 28, 0), (21, -0.11, 24, 0),
    ]:
        p.root_at(t, -1.65, 0.0, 0.0, 0.0, 90.0, 0.0)
        p.body_at(t, 0.0, h, bow, lean, 0.0, back=-0.05 if t >= 18 else 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.08 if t >= 18 else 0.0)
        p.foot(t, ".R", 0.0, 0.0, -0.08 if t >= 18 else 0.0)

    p.arms(1)
    p.arms(15, (20, 4, -8, -12, 0, "Kepal", 0.4), (20, 4, -8, -12, 0, "Kepal", 0.4))
    p.arms(20, (34, 14, 38, -48, 0, "Kepal", 0.85), (34, 14, -36, -52, 0, "Kepal", 0.85))

    p.eyes(1, 25, 4, brow=4)
    p.eyes(11, 68, 8, brow=14)
    p.eyes(15, smile=1)       # F15 mata menutup per #59!
    p.eyes(17, smile=1)
    p.eyes(19, 88, 12, brow=18)

    for t, nod, turn in [(1, 0, -10), (11, -2, 0), (15, 2, 2), (20, -14, 4)]:
        p.head(t, nod, turn, 0)
    p.mouth((1, 0), (15, 0), (20, 0.32), (26, 0.6), (44, 0.42))

    def s_fn(t):
        if t <= 21:
            return 0.0
        u = (t - 21) / 23.0
        return 3.25 * (0.25 * u * u + 0.75 * u)

    p.run_track(
        22, 44, s_fn, x0=-1.65, y0=0.0, yaw_deg=90.0,
        step_len=5, stance=3, lift_h=0.20, lean_fwd=20.0, arm_amp=56.0,
        eye_fn=lambda t: p.eyes(t, 76, 12, brow=17) if t in (24, 34, 44) else None,
        mouth_fn=lambda t: 0.56 if t < 38 else 0.38,
    )
    p.ear_wave([(1, 0, 0), (15, -4, -4), (20, -12, -12), (27, 10, 10), (44, -6, -6)], 44)
    p.tail_follow(44, [(1, 6, 0), (15, 8, 0), (20, 22, -10), (30, 14, 14), (44, 16, -12)])


# ============================================================================
# GROUP B: LOMPATAN & AKROBATIK (5 exercises)
# ============================================================================

def spin_star(p, prop):
    """#13 — Berputar lalu membuka pose bintang (44f, 360+ spin -> crouch gather -> star jump hold -> land)."""
    # F1-F11: Rapid spin (profile -> back -> front -> back -> front) via Root yaw 90 -> 450 -> 720
    # F12-F14: Low gather crouch facing front (yaw=720 == 0!)
    # F15-F29: Explosive jump into wide STAR pose held at apex!
    # F30-F44: Separate designed landing, cushion squash, celebratory settle.
    spin_keys = [
        (1, 90.0, 0.0, -0.05, 6),
        (4, 180.0, 0.0, -0.06, 8),
        (6, 360.0, 0.0, -0.05, 6),
        (8, 540.0, 0.0, -0.06, 8),
        (11, 690.0, 0.0, -0.10, 12),
        (13, 720.0, 0.0, -0.24, 24),   # F13 badan rendah (gather)
        (14, 720.0, 0.02, -0.05, 4),   # F14 kembali ke depan + tolakan
        (16, 720.0, 0.58, -0.03, -8),  # F16 pose bintang!
        (22, 720.0, 0.68, -0.02, -10), # Apex hold
        (29, 720.0, 0.60, -0.03, -8),  # F29 pose masih ditahan
        (33, 720.0, 0.16, -0.04, 2),
        (35, 720.0, 0.0, -0.06, 8),    # Contact
        (38, 720.0, 0.0, -0.21, 20),   # Cushion squash
        (42, 720.0, 0.0, -0.03, -2),
        (44, 720.0, 0.0, -0.04, 0),
    ]
    for t, yaw, rz, h, bow in spin_keys:
        p.root_at(t, 0.0, 0.0, rz, 0.0, yaw, 0.0)
        p.body_at(t, 0.0, h, bow, 0.0, 0.0)

    # Feet: planted during spin & gather, spread wide for STAR pose F16-F29, landed F35+
    for side, s in ((".L", 1), (".R", -1)):
        for t, dx, lift, fwd, roll in [
            (1, 0.0, 0.0, 0.0, 0), (4, 0.0, 0.05 if s > 0 else 0.0, 0.0, 0),
            (8, 0.0, 0.05 if s < 0 else 0.0, 0.0, 0),
            (13, -s * 0.03, 0.0, 0.0, 0),  # Gathered tight
            (14, 0.0, 0.0, 0.0, 0),
            (16, s * 0.22, 0.12, -0.04, s * 22),
            (22, s * 0.26, 0.16, -0.06, s * 26),
            (29, s * 0.24, 0.14, -0.05, s * 24),
            (34, s * 0.05, 0.04, 0.0, s * 6),
            (35, 0.0, 0.0, 0.0, 0),
            (44, 0.0, 0.0, 0.0, 0),
        ]:
            p.foot(t, side, dx, lift, fwd, roll)

    star_arm = (132, 8, -10, -8, 6, "Buka", 0.96)
    tuck_arm = (24, 24, -18, -36, 0, "Kepal", 0.8)
    p.arms(1, (48, 12, -16, -24, 0, "Buka", 0.7), (48, 12, -16, -24, 0, "Buka", 0.7))
    p.arms(8, (54, 10, -14, -20, 0, "Buka", 0.75), (54, 10, -14, -20, 0, "Buka", 0.75))
    p.arms(13, tuck_arm, tuck_arm)
    p.arms(16, star_arm, star_arm)
    p.arms(29, star_arm, star_arm)
    p.arms(35, OPEN, OPEN)
    p.arms(38, IN, IN)
    p.arms(44)

    for t, nod, turn, tilt in [
        (1, 0, 12, 0), (8, 0, 16, 0), (13, 14, 0, 0),
        (16, -10, 0, -4), (22, -12, 0, 4), (29, -10, 0, 0),
        (38, 10, 0, 0), (44, -2, -6, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, 60, 10, brow=12)
    p.eyes(11, 0, 50, brow=16)  # Gaze locks up before star jump!
    p.eyes(15, smile=1, brow=18)
    p.eyes(29, smile=1, brow=18)
    p.eyes(34, 0, -70, brow=14)
    p.eyes(38, smile=1)
    p.eyes(44, 0, 8, brow=10)
    p.mouth((1, 0.2), (13, 0.05), (16, 0.82), (29, 0.78), (36, 0.1), (42, 0.45), (44, 0.22))
    p.ear_wave([(1, 6, 6), (8, 12, 12), (13, -14, -14), (17, 16, 16), (29, 12, 12), (38, -16, -16), (44, 4, 4)], 44)
    p.tail_follow(44, [(1, 10, 26), (8, 12, 32), (13, -8, -12), (17, 26, 0), (29, 22, 8), (38, -12, -14), (44, 8, 0)])


def side_dodge(p, prop):
    """#54 (Lompatan) — Melompat menyamping menghindari bola (44f, diagonal dodge + landing)."""
    # Yoga ball rolls fast down -Y corridor at x=0.0; Popo runs briefly (F1-F6),
    # spots ball & blinks (F3-F5), leans/gathers toward +X (F7-F10), leaps diagonally
    # into air toward (+X, -Y) at F12-F26, lands & cushions at F27-F44!
    for t in range(1, 45, 2):
        u = (t - 1) / 43.0
        by = 3.2 - 6.4 * u
        prop(t, (-0.15, by, 0.42))
    prop(44, (-0.15, -3.2, 0.42))

    # F1-F9: Quick steps & gather crouch facing -Y turning chest toward +X
    dodge_keys = [
        # t, rx, ry, rz, yaw, pitch, roll, h, bow, lean
        (1,  0.00,  0.40, 0.00,  0.0,  0,  0, -0.06, 12,  0),
        (5,  0.04,  0.10, 0.00, 14.0,  0,  0, -0.09, 14, -8),
        (8,  0.08, -0.05, 0.00, 32.0,  0,  0, -0.18, 22, -14),
        (10, 0.12, -0.10, 0.00, 42.0,  0,  0, -0.23, 24, -18),  # Gather (feet flat!)
        (12, 0.25, -0.18, 0.14, 52.0,  6, 12, -0.04,  8, -14),  # Launch!
        (16, 0.68, -0.35, 0.56, 56.0, 18, 22, -0.03,  6, -12),  # Diagonal airborne!
        (21, 1.12, -0.52, 0.72, 54.0, 22, 18, -0.03,  4,  -8),  # Apex clear of ball
        (25, 1.48, -0.66, 0.34, 42.0, 10,  8, -0.04,  8,  -4),
        (28, 1.66, -0.72, 0.00, 28.0,  0,  0, -0.06, 10,   0),  # Contact!
        (32, 1.72, -0.74, 0.00, 20.0,  0,  0, -0.22, 22,   4),  # Cushion squash
        (38, 1.70, -0.74, 0.00, 12.0,  0,  0, -0.03, -2,   0),
        (44, 1.70, -0.74, 0.00,  8.0,  0,  0, -0.04,  0,   0),
    ]
    for t, rx, ry, rz, yaw, pitch, roll, h, bow, lean in dodge_keys:
        p.root_at(t, rx, ry, rz, pitch, yaw, roll)
        p.body_at(t, 0.0, h, bow, lean, 0.0)

    # Feet: planted F1-F11, tucked & trailing diagonally F12-F26, landed F28-F44
    for side, s in ((".L", 1), (".R", -1)):
        for t, dx, lift, fwd, roll in [
            (1, 0.0, 0.0 if s > 0 else 0.12, 0.12 if s > 0 else -0.12, 0),
            (5, 0.0, 0.10 if s > 0 else 0.0, -0.08 if s > 0 else 0.08, 0),
            (8, 0.0, 0.0, 0.0, 0),
            (10, 0.0, 0.0, 0.0, 0),
            (13, -s * 0.06, 0.16, -0.12, -12),
            (18, -s * 0.08, 0.24, -0.18, -18),
            (23, s * 0.06, 0.18, 0.06, 8),
            (28, 0.0, 0.0, 0.0, 0),
            (44, 0.0, 0.0, 0.0, 0),
        ]:
            p.foot(t, side, dx, lift, fwd, roll)

    p.arms(1, (32, 14, -28, -42, 0, "Kepal", 0.7), (32, 14, 24, -44, 0, "Kepal", 0.7))
    p.arms(10, (30, 16, 26, -38, 0, "Kepal", 0.8), (30, 16, 22, -38, 0, "Kepal", 0.8))
    p.arms(16, (112, 16, -24, -14, 6, "Buka", 0.92), (104, 14, -18, -18, 6, "Buka", 0.92))
    p.arms(23, OPEN, OPEN)
    p.arms(32, IN, IN)
    p.arms(44)

    for t, nod, turn, tilt in [
        (1, -4, -6, 0), (7, 4, 26, -6), (11, 8, 22, -8),
        (17, -6, -28, 8), (24, 6, -34, 6), (32, 10, -24, 0), (44, 0, -18, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, -20, 10, brow=16)
    p.eyes(4, smile=1)          # F3-F5 quick flinch blink!
    p.eyes(6, 85, -10, brow=18)  # Gaze locks onto escape direction ahead of F8 lean
    p.eyes(14, -85, -20, brow=19)  # Looks back at ball while flying!
    p.eyes(25, -50, -68, brow=14)
    p.eyes(31, smile=1)
    p.eyes(36, -65, 5, brow=12)
    p.eyes(44, -40, 8, brow=8)
    p.mouth((1, 0.35), (8, 0.12), (15, 0.82), (24, 0.65), (32, 0.08), (40, 0.35), (44, 0.15))
    p.ear_wave([(1, 4, 4), (10, -14, -14), (17, 16, 12), (24, 12, 14), (32, -16, -16), (44, 4, 4)], 44)
    p.tail_follow(44, [(1, 10, 0), (10, -8, -12), (18, 24, -28), (26, 18, -22), (33, -10, 14), (44, 8, 0)])


def bed_glide(p, prop):
    """#63 — Luncuran dibantu dan pendaratan di kasur (48f, launch -> flat glide -> cushion sink -> rebound)."""
    # Mattress centered at (0, -0.75, 0), top surface at z=0.36
    # Cushion compresses when Popo lands at F18-F25 and rebounds F28-F36!
    prop(1, (0.0, -0.75, 0.0))
    prop(16, (0.0, -0.75, 0.0))
    prop(22, (0.0, -0.75, -0.07))  # Cushion depression on impact!
    prop(28, (0.0, -0.75, 0.02))   # Rebound!
    prop(36, (0.0, -0.75, 0.0))
    prop(48, (0.0, -0.75, 0.0))

    # Popo launches from back (+Y=+1.55) into a flat glide over mattress,
    # lands prone on mattress (z~0.36 -> sinks to 0.29 -> rebounds to 0.38 -> settles at 0.36),
    # head rises as mattress recovers!
    glide_keys = [
        # t, y, z, pitch, nod, turn, tilt, tail, sweep
        (1,   1.55, 0.66, 22,  -4, -10,  0,  10,  0),  # F1 still supported/crouched
        (5,   1.48, 0.56, 36,  -8,  -8,  0,  18,  0),  # F5 crouch compression
        (8,   1.18, 0.96, 62, -14,  -6,  0,  26,  4),  # F8 launch extension
        (12,  0.48, 1.32, 82, -18,  -4,  2,  32,  8),  # F12 flat airborne glide!
        (16, -0.18, 1.06, 86, -14,  -2,  2,  28,  4),  # F16 descending to mattress
        (19, -0.58, 0.64, 90, -10,   0,  0,  18,  0),  # F19 contact mattress!
        (23, -0.74, 0.52, 93,   4,  -4,  4,  -8, 12),  # F23 sunk into mattress!
        (27, -0.76, 0.55, 92,   2,  -6,  4, -10, 14),  # F27 hold low
        (31, -0.76, 0.65, 86, -12, -12,  2,  14,  8),  # F31 bounce up!
        (37, -0.76, 0.59, 88, -16, -18,  0,  22,  4),  # F37 head rises proudly
        (48, -0.76, 0.58, 88, -14, -20,  0,  18,  6),
    ]
    p.quad_posture(glide_keys)

    # Forepaws: reach forward during glide (IK=1), brace softly on mattress F19-F48!
    for side, s in ((".L", 1), (".R", -1)):
        for t, x, y, z, aim in [
            (1,  0.34,  1.12, 0.80, (0, -0.9, -0.3)),
            (8,  0.36,  0.38, 1.06, (0, -0.95, 0.25)),
            (12, 0.36, -0.40, 1.24, (0, -0.98, 0.15)),
            (16, 0.36, -1.04, 0.94, (0, -0.95, -0.2)),
            (19, 0.34, -1.36, 0.48, (0, -0.92, -0.35)),
            (23, 0.32, -1.46, 0.38, (0, -0.95, -0.25)),
            (31, 0.32, -1.44, 0.49, (0, -0.92, -0.35)),
            (38, 0.30, -1.42, 0.44, (0, -0.94, -0.30)),
            (48, 0.30, -1.42, 0.44, (0, -0.94, -0.30)),
        ]:
            p.paw(t, side, 1.0, (s * x, y, z), aim, 0.35)
            p.move(t, "Pole_Elbow" + side, s * 0.32, -0.45, 0.25)

        # Hind feet: push off floor, trail in air, land softly on mattress (z ~ 0.36)
        for t, y, lift, xw in [
            (1,  1.55, 0.00, 0.02),
            (5,  1.52, 0.00, 0.02),
            (8,  1.32, 0.36, 0.05),
            (10, 1.12, 0.68, 0.07),
            (12, 0.82, 0.92, 0.08),
            (16, 0.22, 0.68, 0.08),
            (19, -0.18, 0.34, 0.08),
            (23, -0.34, 0.24, 0.10),
            (31, -0.34, 0.32, 0.10),
            (38, -0.34, 0.28, 0.10),
            (48, -0.34, 0.28, 0.10),
        ]:
            p.foot(t, side, s * xw, lift, -y)
            p.move(t, "Pole_Knee" + side, s * 0.22, 0.0, 0.0)

    p.eyes(1, 0, -20, brow=14)
    p.eyes(6, 0, 45, brow=18)
    p.eyes(11, smile=1, brow=18)
    p.eyes(16, 0, -55, brow=16)
    p.eyes(21, smile=1)
    p.eyes(27, smile=1)
    p.eyes(31, -35, 42, brow=16)  # Eyes open & look up as mattress bounces!
    p.eyes(40, smile=1)
    p.eyes(48, -28, 12, brow=12)
    p.mouth((1, 0.1), (8, 0.72), (16, 0.58), (22, 0.08), (31, 0.66), (42, 0.38), (48, 0.2))
    p.ear_wave([(1, 2, 2), (8, -12, -12), (14, 16, 16), (22, -18, -18), (32, 14, 14), (48, 4, 4)], 48)


def air_float(p, prop):
    """#64 (Melayang) — Melayang dari sudut bawah (40f, low-angle camera looking up, soaring superhero glide)."""
    # Low-angle camera looks upward while Popo enters from below-back and soars overhead toward camera!
    for t, rx, ry, rz, pitch, roll, bow in [
        (1,  -0.25,  2.20, 0.55, 66,  -8, -8),
        (8,  -0.12,  1.45, 1.05, 72,  -4, -10),
        (16,  0.00,  0.55, 1.38, 76,   0, -12),
        (24,  0.08, -0.35, 1.44, 78,   5, -10),
        (32,  0.14, -1.15, 1.28, 74,   4,  -8),
        (40,  0.18, -1.75, 1.05, 70,   2,  -6),
    ]:
        p.root_at(t, rx, ry, rz, pitch, 0.0, roll)
        p.body_at(t, 0.0, -0.05, bow, 0.0, 0.0)

    # Arms wide open like flying superhero!
    fly_wide = (122, 12, -26, -10, 6, "Buka", 0.95)
    fly_open = (114, 16, -22, -14, 4, "Buka", 0.90)
    p.arms(1, (82, 18, -18, -22, 4, "Buka", 0.8), (82, 18, -18, -22, 4, "Buka", 0.8))
    p.arms(6, fly_wide, fly_wide)
    p.arms(18, fly_open, fly_wide)
    p.arms(28, fly_wide, fly_open)
    p.arms(40, fly_wide, fly_wide)

    # Feet gently fluttering/trailing behind in local Root space (within leg reach!)
    for side, s in ((".L", 1), (".R", -1)):
        for t, dx, lift, fwd, r in [
            (1,  s * 0.06, 0.06, -0.06, -12),
            (12, s * 0.10, 0.08, -0.08, -16 if s > 0 else -8),
            (24, s * 0.10, 0.08, -0.08, -8 if s > 0 else -16),
            (40, s * 0.08, 0.06, -0.06, -12),
        ]:
            p.foot(t, side, dx, lift, fwd, r)

    for t, nod, turn, tilt in [
        (1, -56, -8, 4), (10, -64, 0, -3), (20, -68, 6, 3), (30, -64, 4, -2), (40, -60, 0, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, 0, 45, brow=16)
    p.eyes(8, smile=1, brow=18)
    p.eyes(22, smile=1, brow=18)
    p.eyes(28, -20, 35, brow=16)
    p.eyes(40, smile=1, brow=16)
    p.mouth((1, 0.45), (8, 0.85), (24, 0.78), (34, 0.65), (40, 0.55))
    p.ear_wave([(1, -8, -8), (10, 14, 10), (22, 10, 16), (32, 14, 12), (40, 8, 8)], 40)
    p.tail_follow(40, [(1, 18, -10), (12, 24, 16), (24, 20, -18), (34, 24, 14), (40, 20, -6)])


def prone_land(p, prop):
    """#64 (Tengkurap) — Tengkurap setelah melayang (36f, decelerate into prone on mattress, head stays up)."""
    prop(1, (0.0, -0.55, 0.0))
    prop(8, (0.0, -0.55, 0.0))
    prop(14, (0.0, -0.55, -0.06))
    prop(22, (0.0, -0.55, 0.01))
    prop(36, (0.0, -0.55, 0.0))

    p.quad_posture([
        (1,  0.15, 0.96, 86, -16, -12,  0, 26,  4),  # F1 hovering just above mattress
        (5, -0.18, 0.72, 90, -12,  -8,  2, 18,  0),  # F5 approaching contact
        (9, -0.45, 0.56, 93,  -8,  -6,  4,  4,  8),  # F9 touchdown prone!
        (14, -0.56, 0.50, 95, -6,  -8,  6, -12, 16), # F14 lowest press (head stays above pad!)
        (21, -0.58, 0.57, 90, -14, -14, 4,  10, 12), # F21 cushion recoil
        (28, -0.58, 0.55, 90, -16, -18, 2,  16,  8),
        (36, -0.58, 0.55, 90, -14, -16, 2,  14, 10),
    ])
    for side, s in ((".L", 1), (".R", -1)):
        for t, x, y, z, aim in [
            (1,  0.38, -0.68, 0.90, (0, -0.95, -0.15)),
            (5,  0.36, -0.98, 0.64, (0, -0.94, -0.28)),
            (9,  0.34, -1.20, 0.44, (0, -0.94, -0.32)),
            (14, 0.30, -1.30, 0.39, (0, -0.96, -0.24)),
            (21, 0.30, -1.28, 0.45, (0, -0.94, -0.30)),
            (36, 0.28, -1.26, 0.43, (0, -0.94, -0.30)),
        ]:
            p.paw(t, side, 1.0, (s * x, y, z), aim, 0.42)
            p.move(t, "Pole_Elbow" + side, s * 0.30, -0.45, 0.24)
        for t, y, lift, xw in [
            (1,  0.54, 0.58, 0.08),
            (5,  0.22, 0.40, 0.08),
            (9, -0.06, 0.28, 0.10),
            (14, -0.16, 0.22, 0.12),
            (21, -0.16, 0.28, 0.12),
            (36, -0.16, 0.26, 0.12),
        ]:
            p.foot(t, side, s * xw, lift, -y)
            p.move(t, "Pole_Knee" + side, s * 0.24, 0.0, 0.0)

    p.eyes(1, -15, -45, brow=16)
    p.eyes(9, smile=1)
    p.eyes(15, smile=1)
    p.eyes(20, -35, 38, brow=14)
    p.eyes(30, -28, 22, brow=10)
    p.eyes(36, smile=1)
    p.mouth((1, 0.52), (9, 0.1), (15, 0.05), (22, 0.48), (36, 0.28))
    p.ear_wave([(1, 14, 14), (10, -16, -14), (18, 12, 12), (28, 4, 6), (36, 2, 2)], 36)


# ============================================================================
# GROUP C: PUTARAN & PIVOT (4 exercises)
# ============================================================================

def kick_pivot(p, prop):
    """#14 — Menendang sambil berpindah poros (64f, alternating pivot kicks through 360°)."""
    # F1-F16: Kick right foot out while pivoting on left, then cross-step switch
    # F17-F32: Quarter turn to profile (yaw=90) -> three-quarter (yaw=135)
    # F33-F48: Pivot to back view (yaw=180 -> 240)
    # F49-F64: Complete full turn so nose appears again (yaw=360 == 0!) with celebratory kick-plant
    yaw_keys = [
        (1, 0.0), (9, 15.0), (16, 45.0), (24, 95.0),
        (32, 145.0), (43, 210.0), (52, 295.0), (59, 352.0), (64, 360.0),
    ]

    def yaw_at(t):
        for i in range(len(yaw_keys) - 1):
            t0, y0 = yaw_keys[i]
            t1, y1 = yaw_keys[i + 1]
            if t0 <= t <= t1:
                return y0 + (y1 - y0) * _smoothstep((t - t0) / max(1, t1 - t0))
        return yaw_keys[-1][1]

    for t in range(1, 65):
        yw = yaw_at(t)
        p.root_at(t, 0.0, 0.0, 0.0, 0.0, yw, 0.0)
        # Weight shift & bounce on each quarter-turn transfer
        if t <= 12:
            h, lean, bow = -0.05, 10 * sin(pi * t / 12.0), -2
        elif t <= 20:
            h, lean, bow = -0.09, -8 * sin(pi * (t - 12) / 8.0), 4
        elif t <= 36:
            h, lean, bow = -0.06, 9 * sin(pi * (t - 20) / 16.0), 2
        elif t <= 50:
            h, lean, bow = -0.08, -9 * sin(pi * (t - 36) / 14.0), 4
        else:
            h, lean, bow = -0.05, 6 * sin(pi * (t - 50) / 14.0), 0
        p.body_at(t, -lean * 0.008, h, bow, lean, 6 * sin(t * 0.35))

    # Alternating pivot foot lock & expressive kicks!
    # Left foot planted F1-F14 (R kicks F1-F11), R planted F15-F30 (L lifts/crosses F16-F28),
    # L planted F31-F46 (R swings F32-F44), R planted F47-F58 (L swings F48-F56), both planted F59-F64
    for t, dx, lift, fwd, r in [
        (1, 0.0, 0.0, 0.0, 0), (14, 0.0, 0.0, 0.0, 0),
        (18, -0.08, 0.18, 0.14, 16), (24, 0.06, 0.14, 0.10, 10),
        (29, 0.0, 0.0, 0.0, 0), (46, 0.0, 0.0, 0.0, 0),
        (51, 0.10, 0.17, 0.12, 14), (58, 0.0, 0.0, 0.0, 0), (64, 0.0, 0.0, 0.0, 0),
    ]:
        p.foot(t, ".L", dx, lift, fwd, r)
    for t, dx, lift, fwd, r in [
        (1, -0.14, 0.22, 0.16, -18), (6, -0.16, 0.24, 0.18, -20),
        (12, 0.0, 0.0, 0.0, 0), (30, 0.0, 0.0, 0.0, 0),
        (36, -0.12, 0.19, 0.15, -16), (44, 0.0, 0.0, 0.0, 0),
        (64, 0.0, 0.0, 0.0, 0),
    ]:
        p.foot(t, ".R", dx, lift, fwd, r)

    p.arms(1, (82, 14, -12, -14, 4, "Buka", 0.8), (44, 8, -10, -16, 4, "Buka", 0.7))
    p.arms(16, (56, 12, -14, -20, 0, "Buka", 0.75), (86, 14, -10, -12, 4, "Buka", 0.85))
    p.arms(32, OPEN, OPEN)
    p.arms(48, (88, 12, -12, -12, 4, "Buka", 0.85), (52, 10, -12, -18, 0, "Buka", 0.7))
    p.arms(59, OPEN, OPEN)
    p.arms(64)

    for t, nod, turn, tilt in [
        (1, -4, 8, 4), (16, 0, 18, -4), (32, -2, 22, 4), (48, 0, 26, -4), (59, -4, -6, 2), (64, 0, -4, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, smile=1, brow=12)
    p.eyes(12, 75, 10, brow=14)
    p.eyes(28, 82, 12, brow=14)
    p.eyes(46, 86, 14, brow=16)
    p.eyes(56, smile=1, brow=16)
    p.eyes(64, -15, 8, brow=12)
    p.mouth((1, 0.45), (16, 0.35), (32, 0.55), (48, 0.42), (59, 0.65), (64, 0.25))
    p.ear_wave([(1, 8, 6), (16, -8, 10), (32, 10, -8), (48, -10, 12), (59, 10, 10), (64, 2, 2)], 64)
    p.tail_follow(64, [(1, 14, 22), (16, 12, 28), (32, 16, 30), (48, 14, 26), (59, 10, -14), (64, 8, 0)])


def spin_brake(p, prop):
    """#16 — Putar berulang lalu rem dengan lengan (40f, 3 fast turns -> arms fling wide to brake & hold)."""
    # Starts facing back (180°), completes 2.5 rapid spins (180 -> 540 -> 900 -> 1080 == front!),
    # brakes hard at F22-F26 with wide arms and settles F27-F40!
    spin_pts = [
        (1, 180.0, -0.05), (5, 270.0, -0.06), (8, 360.0, -0.05),
        (11, 540.0, -0.06), (14, 720.0, -0.05), (17, 900.0, -0.06),
        (21, 1045.0, -0.09), (24, 1094.0, -0.15),  # Slight overshoot on brake!
        (28, 1076.0, -0.07), (33, 1080.0, -0.04), (40, 1080.0, -0.04),
    ]
    for t, yaw, h in spin_pts:
        p.root_at(t, 0.0, 0.0, 0.0, 0.0, yaw, 0.0)
        bow = 14 if t == 24 else (4 if t < 21 else 0)
        twist = 16 if t == 24 else (-6 if t == 28 else 0)
        p.body_at(t, 0.0, h, bow, 0.0, twist)

    # Compact stepping feet during spin, wide braced stance on brake F24-F40!
    for side, s in ((".L", 1), (".R", -1)):
        for t, dx, lift in [
            (1, 0.0, 0.0), (5, 0.0, 0.06 if s > 0 else 0.0),
            (10, 0.0, 0.06 if s < 0 else 0.0), (15, 0.0, 0.06 if s > 0 else 0.0),
            (20, 0.0, 0.0), (24, s * 0.14, 0.0), (40, s * 0.12, 0.0),
        ]:
            p.foot(t, side, dx, lift, 0.0)

    tuck = (32, 34, -22, -42, 0, "Kepal", 0.8)
    brake = (108, 6, -8, -8, 4, "Buka", 0.96)
    p.arms(1, tuck, tuck)
    p.arms(18, tuck, tuck)
    p.arms(23, brake, brake)  # Arms fling wide to brake!
    p.arms(32, brake, brake)
    p.arms(40, (78, 10, -10, -12, 4, "Buka", 0.8), (78, 10, -10, -12, 4, "Buka", 0.8))

    for t, nod, turn, tilt in [
        (1, 0, 18, 0), (18, 0, 22, 0), (24, -6, -12, -5), (30, -2, 4, 2), (40, 0, 0, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, smile=1)
    p.eyes(17, smile=1)
    p.eyes(21, -55, 20, brow=18)  # Gaze spots front ahead of brake!
    p.eyes(26, 0, 12, brow=16)
    p.eyes(34, smile=1, brow=14)
    p.eyes(40, smile=1, brow=14)
    p.mouth((1, 0.35), (18, 0.55), (24, 0.78), (32, 0.52), (40, 0.35))
    p.ear_wave([(1, 10, 10), (14, 16, 16), (24, -18, -14), (30, 12, 12), (40, 2, 2)], 40)
    p.tail_follow(40, [(1, 14, 34), (16, 18, 38), (24, 20, -24), (31, 10, 12), (40, 8, 0)])


def back_to_side(p, prop):
    """#19 — Langkah dari belakang ke samping (44f, back view -> planted pivot through profile -> side step)."""
    # Starts facing away (yaw=180°), holds right foot planted while pivoting through
    # profile (270°) to front (360°), then steps sideways to +X!
    for t, rx, yaw, h, lean, bow in [
        (1,  -0.30, 180.0, -0.05,  0,  2),
        (6,  -0.30, 180.0, -0.08,  6,  4),
        (12, -0.28, 185.0, -0.06, 10,  4),  # F10-12 badan miring
        (18, -0.25, 195.0, -0.07,  6,  2),  # F15-18 ekor menyapu
        (24, -0.22, 225.0, -0.08, -4,  4),  # F24 mulai putar
        (27, -0.18, 272.0, -0.05, -6,  2),  # F27 profil!
        (30, -0.12, 338.0, -0.06, -4,  0),  # F30 depan!
        (34,  0.10, 360.0, -0.09, -8,  2),  # F33-34 bergerak ke samping
        (40,  0.34, 360.0, -0.04, -3,  0),
        (44,  0.38, 360.0, -0.05,  0,  0),
    ]:
        p.root_at(t, rx, 0.0, 0.0, 0.0, yaw, 0.0)
        p.body_at(t, 0.0, h, bow, lean, 0.0)

    # Planted pivot foot (.R) holds during chest rotation F6-F30, then steps out!
    for t, dx, lift, fwd, r in [
        (1, 0.0, 0.08, 0.04, 8), (5, 0.0, 0.0, 0.0, 0),
        (24, 0.0, 0.0, 0.0, 0), (28, 0.08, 0.14, 0.08, 12),
        (33, 0.14, 0.0, 0.0, 0), (38, 0.06, 0.11, 0.04, 6),
        (44, 0.0, 0.0, 0.0, 0),
    ]:
        p.foot(t, ".L", dx, lift, fwd, r)
    for t, dx, lift, fwd, r in [
        (1, 0.0, 0.0, 0.0, 0), (31, 0.0, 0.0, 0.0, 0),
        (36, -0.08, 0.12, 0.05, -8), (41, 0.0, 0.0, 0.0, 0), (44, 0.0, 0.0, 0.0, 0),
    ]:
        p.foot(t, ".R", dx, lift, fwd, r)

    p.arms(1, (38, 12, -12, -18, 0, "Buka", 0.6), (38, 12, -12, -18, 0, "Buka", 0.6))
    p.arms(14, (62, 10, -14, -16, 4, "Buka", 0.75), (30, 8, -10, -18, 0, "Buka", 0.6))
    p.arms(27, OPEN, OPEN)
    p.arms(35, (68, 14, -14, -16, 4, "Buka", 0.8), (42, 10, -10, -18, 0, "Buka", 0.7))
    p.arms(44)

    for t, nod, turn, tilt in [
        (1, 0, 0, 0), (12, 2, -14, 6), (23, 0, 26, -4),
        (28, -2, 18, -3), (33, -4, 10, 0), (44, 0, 6, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.eyes(1, 0, 0, brow=8)
    p.eyes(21, 86, 10, brow=14)  # Gaze leads pivot at F21 (3 frames before F24!)
    p.eyes(28, 72, 12, brow=16)
    p.eyes(34, smile=1, brow=14)
    p.eyes(40, 48, 8, brow=12)
    p.eyes(44, 36, 6, brow=10)
    p.mouth((1, 0.1), (15, 0.25), (27, 0.45), (35, 0.56), (44, 0.22))
    p.ear_wave([(1, 2, 2), (12, 8, -6), (24, -8, 10), (31, 10, 8), (44, 2, 2)], 44)
    p.tail_follow(44, [(1, 8, -10), (15, 16, 30), (26, 18, -24), (34, 14, 20), (44, 8, 4)])


def high_arm_sway(p, prop):
    """#24 — Berayun dengan tangan tetap tinggi (64f, Hips shift L/R, Spine compensates, fists near shoulders)."""
    # Both feet stay planted in a sturdy stance; Hips glide smoothly between them
    # while Spine counter-leans and hands stay high! Blink at F54-56 -> open at F60.
    sway_keys = [
        # t, hx, h, lean(counter), twist, bow
        (1,  -0.11, -0.05,  11, -6, 2),
        (10,  0.00, -0.08,   0,  0, 4),
        (19,  0.12, -0.05, -12,  7, 2),  # F19 pinggul bergeser
        (28,  0.00, -0.08,   0,  0, 4),
        (37, -0.13, -0.05,  13, -8, 2),  # F37 badan condong
        (46,  0.00, -0.08,   0,  0, 4),
        (54,  0.11, -0.05, -11,  6, 2),  # F54 kepalan dekat bahu + blink
        (60,  0.03, -0.04,  -3,  2, 0),
        (64,  0.00, -0.04,   0,  0, 0),
    ]
    for t, hx, h, lean, twist, bow in sway_keys:
        p.root_at(t, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
        p.body_at(t, hx, h, bow, lean, twist)

    for side, s in ((".L", 1), (".R", -1)):
        p.foot(1, side, s * 0.06, 0.0, 0.0)
        p.foot(64, side, s * 0.06, 0.0, 0.0)

    # Hands stay high near shoulders throughout! Subtle rhythmic elbow pump on beats.
    hi_l = (96, -54, -18, -32, 6, "Kepal", 0.85)
    hi_r = (92, -52, -16, -34, 6, "Kepal", 0.85)
    hi_up = (106, -46, -14, -26, 4, "Kepal", 0.85)
    p.arms(1, hi_l, hi_r)
    p.arms(10, hi_up, hi_up)
    p.arms(19, hi_r, hi_l)
    p.arms(28, hi_up, hi_up)
    p.arms(37, hi_l, hi_r)
    p.arms(46, hi_up, hi_up)
    p.arms(54, (84, -66, -22, -44, 6, "Kepal", 0.92), (84, -66, -22, -44, 6, "Kepal", 0.92))
    p.arms(64, hi_l, hi_r)

    for t, nod, turn, tilt in [
        (1, -2, -10, 6), (19, -3, 12, -7), (37, -2, -12, 7),
        (54, 4, 8, -5), (60, -2, 0, 0), (64, 0, -4, 0),
    ]:
        p.head(t, nod, turn, tilt)

    # Gaze leads each head sway by 2-3 frames; eyes close F53-56, open F59!
    p.eyes(1, -48, 10, brow=10)
    p.eyes(16, 62, 12, brow=12)
    p.eyes(34, -62, 12, brow=12)
    p.eyes(50, 48, 8, brow=14)
    p.eyes(53, smile=1, brow=14)
    p.eyes(56, smile=1, brow=14)
    p.eyes(59, 0, 14, brow=12)
    p.eyes(64, -15, 10, brow=10)

    p.mouth((1, 0.35), (19, 0.52), (37, 0.45), (54, 0.2), (60, 0.48), (64, 0.3))
    p.ear_wave([(1, 8, -6), (19, -8, 10), (37, 10, -8), (54, -8, 8), (64, 2, 2)], 64)
    p.tail_follow(64, [(1, 10, -18), (21, 12, 22), (39, 12, -24), (56, 10, 18), (64, 8, 0)])


# ============================================================================
# GROUP D: TRANSISI MERANGKAK / 2 KAKI <-> 4 KAKI (2 exercises)
# ============================================================================

def walk_to_crawl(p, prop):
    """#09 — Dari jalan ke merangkak masuk kolong (68f, bipedal walk -> drop hips before bench -> 4-paw crawl under)."""
    # Bench centered at (0, -0.35, 0), seat underside at z=2.08 (bench depth y=-0.91..+0.21)
    # Standing Popo top=3.07; low crawl top=1.80-1.95 -> fits cleanly under z=2.08!
    prop(1, (0.0, -0.35, 0.0))
    prop(68, (0.0, -0.35, 0.0))

    # Phase 1 (F1-F20): Bipedal walk from y=+1.60 to y=+0.95 (before bench edge y=+0.21)
    # Phase 2 (F21-F36): Hips drop & bow forward BEFORE head crosses bench edge (+0.21), forepaws touch floor (IK=1)!
    # Phase 3 (F37-F68): Low 4-paw crawl under the bench from y=+0.72 to y=-0.38 (ears tucked under z=2.08!)
    rest_tail = p.b["Tail.01"].bone.matrix_local.to_3x3()

    def set_tail(t, pitch, up, sweep):
        world = Matrix.Rotation(radians(sweep), 3, "Z") @ Matrix.Rotation(radians(up), 3, "X")
        local = Matrix.Rotation(-radians(pitch), 3, "X") @ world
        p.key(t, "Tail.01", "rotation_euler", (rest_tail.transposed() @ local @ rest_tail).to_euler())

    # Posture across all 68 frames using Hips (Root stays at origin so coordinates match bench!)
    body_rows = [
        # t, y, z, hip_pitch, spine_bow, nod_world, turn, tilt, tail_up, tail_sw
        (1,   1.60, 0.70,  0,  4,  4, -6,  0, 14,  6),
        (7,   1.42, 0.67,  0,  6,  6, -4,  2, 16, -6),
        (13,  1.22, 0.70,  0,  6, 10, -2, -2, 14,  6),
        (20,  1.02, 0.68,  4, 10, 14,  0,  0, 16,  0),  # F20 upright near bench
        (26,  0.94, 0.56, 36, 14, 18, -4,  2, 22, -4),  # F26-30 bending down BEFORE bench!
        (31,  0.86, 0.52, 68,  8, 12, -2,  0, 26,  4),  # F31-35 paws reach floor
        (36,  0.76, 0.52, 86,  0,  6,  0,  0, 28,  0),  # F36 low 4-paw crawl stance!
        (43,  0.54, 0.50, 90,  0,  8,  2, -2, 24,  8),  # F39-43 entering under bench
        (50,  0.30, 0.49, 91,  0,  6, -4,  2, 20, -8),  # F49-50 head under bench!
        (58,  0.02, 0.49, 91,  0,  4,  2, -2, 18,  8),
        (68, -0.26, 0.49, 91,  0,  2, -6,  0, 16,  0),  # F63-68 tucked under bench!
    ]
    for t, y, z, hp, sb, nod_w, turn, tilt, tu, ts in body_rows:
        p.root_at(t, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
        p.move(t, "Hips", 0.0, z - 0.745, -y)
        p.rot(t, "Hips", hp)
        p.rot(t, "Spine", sb * 0.55)
        p.rot(t, "Chest", sb * 0.45)
        p.head(t, nod_w - hp - sb, turn, tilt)
        set_tail(t, hp, tu, ts)

    # Hind feet: bipedal walk F1-F20, planted during duck F20-F36, alternating 4-paw crawl F37-F68
    for side, s in ((".L", 1), (".R", -1)):
        hind = (
            [(1, 1.60, 0.0), (5, 1.44, 0.11), (10, 1.24, 0.0), (20, 1.24, 0.0),
             (26, 1.04, 0.09), (32, 0.94, 0.0), (38, 0.94, 0.0),
             (43, 0.72, 0.09), (48, 0.50, 0.0), (56, 0.50, 0.0),
             (61, 0.24, 0.09), (66, -0.02, 0.0), (68, -0.02, 0.0)]
            if s > 0 else
            [(1, 1.60, 0.0), (7, 1.60, 0.0), (12, 1.32, 0.11), (18, 1.02, 0.0),
             (36, 1.02, 0.0), (41, 0.84, 0.09), (46, 0.66, 0.0), (50, 0.66, 0.0),
             (55, 0.42, 0.09), (60, 0.18, 0.0), (68, 0.18, 0.0)]
        )
        for t, y, lift in hind:
            p.foot(t, side, s * (0.04 if t >= 34 else 0.0), lift, -y)
        for t, k in [(1, 0.0), (24, 0.06), (36, 0.18), (68, 0.20)]:
            p.move(t, "Pole_Knee" + side, s * k, 0.0, 0.0)

    # Arms: FK swing F1-F24 -> blend to IK floor paws F28-F34 -> alternating crawl paws F35-F68!
    p.arms(1, (18, 8, -14, -18), (18, 8, 12, -18))
    p.arms(12, (18, 8, 12, -18), (18, 8, -14, -18))
    p.arms(22, (48, 12, -32, -20, 0, "Buka", 0.7), (48, 12, -32, -20, 0, "Buka", 0.7))
    p.arms(68, (34, 10, -24, -18, 0, "Buka", 0.6), (34, 10, -24, -18, 0, "Buka", 0.6))

    for side, s in ((".L", 1), (".R", -1)):
        paw_rows = (
            [(1, 0.0, 1.30, 0.72), (24, 0.0, 0.56, 0.52), (30, 0.6, 0.24, 0.30),
             (34, 1.0, 0.10, 0.213), (42, 1.0, 0.10, 0.213),
             (46, 1.0, -0.14, 0.30), (50, 1.0, -0.36, 0.213), (58, 1.0, -0.36, 0.213),
             (62, 1.0, -0.62, 0.30), (66, 1.0, -0.84, 0.213), (68, 1.0, -0.84, 0.213)]
            if s > 0 else
            [(1, 0.0, 1.30, 0.72), (24, 0.0, 0.56, 0.52), (30, 0.6, 0.18, 0.30),
             (34, 1.0, 0.04, 0.213), (38, 1.0, 0.04, 0.213),
             (42, 1.0, -0.18, 0.30), (46, 1.0, -0.40, 0.213), (52, 1.0, -0.40, 0.213),
             (56, 1.0, -0.64, 0.30), (60, 1.0, -0.86, 0.213), (68, 1.0, -0.86, 0.213)]
        )
        for t, mix, y, z in paw_rows:
            p.paw(t, side, mix, (s * 0.35, y, z), (-s * 0.06, -0.88, -0.50), 0.46)
            p.move(t, "Pole_Elbow" + side, s * 0.32, -0.45, 0.22)

    # Gaze looks down under bench at F16 (leading head drop!), ears tuck back under bench!
    p.eyes(1, 0, -10, brow=8)
    p.eyes(16, 0, -78, brow=14)
    p.eyes(30, 0, -56, brow=12)
    p.eyes(44, -22, -25, brow=14)
    p.eyes(58, -42, 18, brow=16)
    p.eyes(68, -48, 22, brow=14)
    p.mouth((1, 0.12), (26, 0), (44, 0.18), (62, 0.32), (68, 0.22))
    # Tuck ears down/back strongly from F34-F68 so ears clear bench underside (z=2.08)!
    p.ear_wave([(1, 2, 2), (20, -4, -4), (32, -22, -22), (46, -28, -28), (60, -26, -26), (68, -24, -24)], 68)


def crawl_to_stand(p, prop):
    """#20 — Keluar dari kolong dan bangun dari jongkok (48f, crawl out -> clear bench -> squat -> stand & look up)."""
    # Bench centered at (0, +0.65, 0) so front edge is at y=+0.09.
    # Popo starts under bench at y=+0.45, crawls out past y=+0.09 by F18, shifts weight
    # from forepaws to feet in squat (F21-F26), stands upright (F32) and looks up proudly (F36-F48)!
    prop(1, (0.0, 0.65, 0.0))
    prop(48, (0.0, 0.65, 0.0))

    rest_tail = p.b["Tail.01"].bone.matrix_local.to_3x3()

    def set_tail(t, pitch, up, sweep):
        world = Matrix.Rotation(radians(sweep), 3, "Z") @ Matrix.Rotation(radians(up), 3, "X")
        local = Matrix.Rotation(-radians(pitch), 3, "X") @ world
        p.key(t, "Tail.01", "rotation_euler", (rest_tail.transposed() @ local @ rest_tail).to_euler())

    rows = [
        # t, y, z, hip_pitch, spine_bow, nod_world, turn, tilt, tail_up, tail_sw
        (1,   0.45, 0.49, 91,  0,   4,  -4,  0, 16,  0),  # F1 under bench
        (7,   0.22, 0.49, 90,  0,   0,  -2,  2, 18,  8),  # F7 head emerging
        (13, -0.08, 0.50, 88,  0,  -4,   2, -2, 22, -8),  # F13 crawling clear
        (18, -0.44, 0.52, 72, 10,  -6,   0,  0, 24,  4),  # F18 chest clears bench edge!
        (22, -0.62, 0.50, 34, 24,   2,  -4,  2, 16, -6),  # F22 low squat (weight onto feet!)
        (26, -0.66, 0.56, 12, 16,  -4,  -6,  0, 12,  4),  # F26 rising from squat
        (31, -0.68, 0.70,  0,  2, -12,  -8,  2, 10,  0),  # F31 standing upright!
        (36, -0.68, 0.71,  0, -4, -22, -10,  4, 14, -6),  # F36 looking up!
        (42, -0.68, 0.69,  0, -2, -20,  -8,  2, 12,  4),
        (48, -0.68, 0.70,  0,  0, -16,  -6,  0, 10,  0),
    ]
    for t, y, z, hp, sb, nod_w, turn, tilt, tu, ts in rows:
        p.root_at(t, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
        p.move(t, "Hips", 0.0, z - 0.745, -y)
        p.rot(t, "Hips", hp)
        p.rot(t, "Spine", sb * 0.55)
        p.rot(t, "Chest", sb * 0.45)
        p.head(t, nod_w - hp - sb, turn, tilt)
        set_tail(t, hp, tu, ts)

    # Hind feet crawl forward then plant securely under Hips at y=-0.68 by F21!
    for side, s in ((".L", 1), (".R", -1)):
        hind = (
            [(1, 0.65, 0.0), (5, 0.42, 0.09), (9, 0.18, 0.0), (13, 0.18, 0.0),
             (17, -0.24, 0.10), (21, -0.64, 0.0), (48, -0.68, 0.0)]
            if s > 0 else
            [(1, 0.50, 0.0), (8, 0.50, 0.0), (12, 0.08, 0.10), (16, -0.30, 0.0),
             (19, -0.50, 0.09), (22, -0.68, 0.0), (48, -0.68, 0.0)]
        )
        for t, y, lift in hind:
            p.foot(t, side, s * (0.04 if t < 22 else 0.0), lift, -y)
        for t, k in [(1, 0.20), (18, 0.18), (24, 0.08), (32, 0.0), (48, 0.0)]:
            p.move(t, "Pole_Knee" + side, s * k, 0.0, 0.0)

    # Forepaws push off floor until F21 then release to FK (IK=0) as Popo stands!
    p.arms(1, (34, 10, -24, -18, 0, "Buka", 0.6), (34, 10, -24, -18, 0, "Buka", 0.6))
    p.arms(21, (44, 14, -26, -24, 0, "Buka", 0.7), (44, 14, -26, -24, 0, "Buka", 0.7))
    p.arms(30, OPEN, OPEN)
    p.arms(38, (46, 12, -12, -16, 4, "Buka", 0.75), (46, 12, -12, -16, 4, "Buka", 0.75))
    p.arms(48)

    for side, s in ((".L", 1), (".R", -1)):
        paw_rows = (
            [(1, 1.0, -0.18, 0.213), (5, 1.0, -0.42, 0.30), (9, 1.0, -0.68, 0.213),
             (14, 1.0, -0.68, 0.213), (18, 1.0, -0.96, 0.213),
             (21, 0.7, -1.04, 0.28), (25, 0.0, -1.04, 0.62), (48, 0.0, -1.04, 0.85)]
            if s > 0 else
            [(1, 1.0, -0.32, 0.213), (9, 1.0, -0.32, 0.213), (13, 1.0, -0.64, 0.30),
             (17, 1.0, -0.90, 0.213), (19, 0.9, -0.90, 0.24),
             (22, 0.4, -0.96, 0.36), (25, 0.0, -1.00, 0.62), (48, 0.0, -1.00, 0.85)]
        )
        for t, mix, y, z in paw_rows:
            p.paw(t, side, mix, (s * 0.34, y, z), (-s * 0.06, -0.88, -0.48), 0.45)
            p.move(t, "Pole_Elbow" + side, s * 0.32, -0.45, 0.22)

    # Gaze leads head upward at F28 (3 frames before standing look-up!)
    p.eyes(1, 0, -12, brow=10)
    p.eyes(10, 0, 12, brow=14)
    p.eyes(20, -18, 36, brow=16)
    p.eyes(28, -22, 82, brow=18)
    p.eyes(36, smile=1, brow=16)
    p.eyes(42, -16, 68, brow=14)
    p.eyes(48, -12, 48, brow=12)
    p.mouth((1, 0.1), (18, 0.25), (28, 0.42), (36, 0.68), (48, 0.3))
    # Ears stay tucked under bench F1-F16, then spring upright as head clears bench!
    p.ear_wave([(1, -24, -24), (14, -20, -20), (22, 4, 4), (32, 12, 12), (40, 4, 4), (48, 2, 2)], 48)


# ============================================================================
# SHOT REGISTRY & CAMERA PRESETS
# Tuple format: (func, title, length, ref_clips, local_qa_frames)
# ============================================================================

SHOTS = [
    # 7 Lokomosi
    (run_chase,       "Lari samping dikejar bola",        48, [7],  [1, 13, 21, 27, 36, 42]),
    (stairs_hesitate, "Menuruni tangga lalu ragu",        72, [8],  [1, 16, 32, 44, 56, 68]),
    (delayed_chase,   "Berangkat disusul setelah jeda",   64, [23], [1, 14, 30, 44, 52, 60]),
    (run_to_cam,      "Lari ke kamera melewati tepi",     52, [38], [1, 13, 28, 36, 44, 50]),
    (hallway_duo,     "Dua pelari dalam satu lorong",     52, [54], [1, 10, 21, 32, 42, 48]),
    (run_front_read,  "Membaca fase lari dari depan",     52, [55], [1, 8, 18, 28, 38, 48]),
    (start_sprint,    "Bersiap lalu menyusul dari diam",  44, [59], [1, 11, 15, 20, 28, 38]),
    # 5 Akrobatik
    (spin_star,       "Berputar lalu buka pose bintang",  44, [13], [1, 6, 13, 18, 28, 40]),
    (side_dodge,      "Melompat menyamping hindari bola", 44, [54], [1, 8, 15, 22, 30, 40]),
    (bed_glide,       "Luncuran dan mendarat di kasur",   48, [63], [1, 8, 14, 22, 31, 42]),
    (air_float,       "Melayang dari sudut bawah",        40, [64], [1, 6, 14, 22, 30, 38]),
    (prone_land,      "Tengkurap setelah melayang",       36, [64], [1, 5, 10, 15, 22, 34]),
    # 4 Putaran / Pivot
    (kick_pivot,      "Menendang sambil berpindah poros", 64, [14], [1, 10, 18, 28, 44, 58]),
    (spin_brake,      "Putar berulang lalu rem lengan",   40, [16], [1, 6, 12, 18, 24, 36]),
    (back_to_side,    "Langkah dari belakang ke samping", 44, [19], [1, 10, 18, 27, 33, 42]),
    (high_arm_sway,   "Berayun dengan tangan tetap tinggi", 64, [24], [1, 14, 28, 42, 54, 62]),
    # 2 Merangkak (2 kaki <-> 4 kaki)
    (walk_to_crawl,   "Dari jalan ke merangkak kolong",   68, [9],  [1, 16, 28, 38, 50, 64]),
    (crawl_to_stand,  "Keluar kolong dan bangun jongkok", 48, [20], [1, 10, 18, 24, 32, 44]),
]

# Per-action camera specification: (azimuth_deg, cam_z, ortho_scale, look_x, look_y, look_z)
# Camera sits at radius 7.0 in armature-scaled world space (Popo parent scale = 0.7).
CAMERAS = {
    run_chase:       (12,  1.85, 5.10, -0.30,  0.00, 1.10),
    stairs_hesitate: (54,  2.20, 4.30,  0.05,  0.12, 1.32),
    delayed_chase:   (14,  1.90, 5.20,  0.00,  0.10, 1.15),
    run_to_cam:      (14,  1.75, 4.40,  0.00,  0.15, 1.12),
    hallway_duo:     (12,  1.95, 4.80,  0.05,  0.20, 1.15),
    run_front_read:  (4,   1.65, 4.20,  0.00,  0.15, 1.08),
    start_sprint:    (14,  1.85, 4.90, -0.15,  0.00, 1.12),
    spin_star:       (18,  2.15, 4.25,  0.00,  0.00, 1.48),
    side_dodge:      (22,  2.00, 4.85,  0.55, -0.25, 1.25),
    bed_glide:       (58,  2.05, 4.45,  0.00,  0.05, 1.12),
    air_float:       (16,  0.28, 4.10,  0.00,  0.10, 1.75),  # Dramatic low-angle looking up!
    prone_land:      (44,  2.55, 3.85,  0.00, -0.45, 0.92),
    kick_pivot:      (20,  1.95, 3.85,  0.00,  0.00, 1.22),
    spin_brake:      (18,  1.95, 3.85,  0.00,  0.00, 1.22),
    back_to_side:    (20,  1.95, 4.00,  0.05,  0.00, 1.22),
    high_arm_sway:   (16,  1.95, 3.75,  0.00,  0.00, 1.24),
    walk_to_crawl:   (66,  2.15, 4.75,  0.00,  0.30, 1.25),
    crawl_to_stand:  (62,  2.15, 4.65,  0.00, -0.10, 1.28),
}

PARTNERS = {
    delayed_chase: delayed_chase_partner,
    hallway_duo:   hallway_duo_partner,
}

PROPS = {
    run_chase:       ("ball",     1.15),
    stairs_hesitate: ("stairs",   1.00),
    side_dodge:      ("ball",     1.15),
    bed_glide:       ("mattress", 1.00),
    prone_land:      ("mattress", 1.00),
    walk_to_crawl:   ("bench",    1.00),
    crawl_to_stand:  ("bench",    1.00),
}
