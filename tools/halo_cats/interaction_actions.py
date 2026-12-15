"""Popo Wave 3 two/three-character interaction & advanced carry studies (14 actions, 24 fps).

Audited against docs/bluey-reference/gerak-65/latihan.json (71 total catalog exercises):
- Group A: Angkat & Gendong (4):
  #03 carry_to_prone, #04 swing_child, #04 lift_from_ball, #64 chair_to_hug
- Group B: Interaksi Sosial & Reaksi Bersama (10):
  #21 eye_level_talk, #32 wait_left_behind, #35 laugh_together,
  #36 kneel_touch_shoulder, #39 head_pat_receive, #42 door_peek_turns,
  #50 palms_respond, #58 let_runner_pass, #61 hug_two_stairs, #62 join_group_huddle
Total: 14 actions / 860 frames (35.83 s at 24 fps).

Partner cast (loaded cleanly as copies into Popo_Interaksi.blend without altering sources):
- ARM_Ido    (chocolate tabby child, scale 0.48 carry / 0.62-0.68 child / 0.78 runner/group)
- ARM_Bobol  (orange tabby 2nd child / friend, scale 0.62 child / 0.90-0.92 friend)
- ARM_Belang (charcoal & cream adult, scale 1.16-1.26 adult caregiver)
"""
from math import cos, pi, radians, sin
from mathutils import Euler, Matrix, Vector
from locomotion_actions import _smoothstep
from prop_actions import PropShot
from study_actions import IN, OPEN

# Root local axes in Halo cat rigs: local X=+X, local Y=+Z (up), local Z=-Y (forward).
_ROOT_LOCAL = Matrix((
    (1.0,  0.0,  0.0, 0.0),
    (0.0,  0.0, -1.0, 0.0),
    (0.0,  1.0,  0.0, 0.0),
    (0.0,  0.0,  0.0, 1.0),
))
_ROOT_LOCAL_INV = _ROOT_LOCAL.inverted()


def partner_world_point(scale, root_pos, pitch_deg, yaw_deg, roll_deg, local_pt):
    """Map a partner-armature point to ARM_Popo armature space for exact hand targeting."""
    rot = Euler((radians(pitch_deg), radians(yaw_deg), radians(roll_deg)), "XYZ").to_matrix().to_4x4()
    mat = _ROOT_LOCAL @ rot @ _ROOT_LOCAL_INV
    p = mat @ Vector(local_pt)
    rx, ry, rz = root_pos
    return (rx + scale * p.x, ry + scale * p.y, rz + scale * p.z)


def partner_world_dir(pitch_deg, yaw_deg, roll_deg, local_dir):
    """Rotate a direction vector from partner armature space into ARM_Popo armature space."""
    rot = Euler((radians(pitch_deg), radians(yaw_deg), radians(roll_deg)), "XYZ").to_matrix().to_4x4()
    mat = (_ROOT_LOCAL @ rot @ _ROOT_LOCAL_INV).to_3x3()
    v = (mat @ Vector(local_dir)).normalized()
    return (v.x, v.y, v.z)


class InteractionShot(PropShot):
    """Popo shot helper with surface-flush world hand targeting and subtle breathing."""

    def touch_world(
        self,
        t,
        side,
        mix,
        surface_pt,
        approach_dir,
        rx=0.0,
        ry=0.0,
        rz=0.0,
        yaw_deg=0.0,
        close=0.45,
        palm_back=0.14,
        elbow=None,
    ):
        """Place wrist palm_back behind surface_pt so the palm sits flush without clipping."""
        d = Vector(approach_dir).normalized()
        s = Vector(surface_pt)
        wrist = s - d * palm_back
        self.world_paw(
            t, side, mix,
            (wrist.x, wrist.y, wrist.z),
            (d.x, d.y, d.z),
            rx=rx, ry=ry, rz=rz, yaw_deg=yaw_deg,
            close=close, elbow=elbow,
        )


class PartnerShot(InteractionShot):
    """Partner rig helper (ARM_Ido / ARM_Bobol / ARM_Belang) without Popo-only custom props."""

    def p_root(self, t, wx, wy, wz, scale, pitch=0.0, yaw=0.0, roll=0.0):
        self.root_at(t, wx / scale, wy / scale, wz / scale, pitch, yaw, roll)

    def p_eyes(self, t, x=0.0, y=0.0, blink=0.0, brow=0.0):
        self.move(t, "Gaze", x * 0.001, y * 0.001)
        for side, sign in ((".L", 1), (".R", -1)):
            self.key(t, "Head", "Blink" + side, blink)
            self.move(t, "Brow" + side, 0.0, brow * 0.001)
            self.rot(t, "Brow" + side, z=brow * 0.5 * sign)

    def p_arm(self, t, side, reach=14, bend=3, swing=-8, curl=-9, wrist=0):
        sign = -1 if side == ".L" else 1
        self.rot(t, "UpperArm" + side, swing, -sign * reach * 0.05, sign * reach)
        self.rot(t, "Forearm" + side, curl, sign * 4, sign * bend)
        self.rot(t, "Hand" + side, curl * 0.2, 0.0, sign * wrist)

    def p_arms(self, t, left=(), right=()):
        self.p_arm(t, ".L", *left)
        self.p_arm(t, ".R", *right)

    def p_paw_world(self, t, side, mix, popo_wrist, world_dir, scale, rx_w=0.0, ry_w=0.0, rz_w=0.0, yaw_deg=0.0, elbow=None):
        """Place partner IK_Hand using Popo-armature world coordinates divided by scale."""
        wx, wy, wz = popo_wrist
        a = radians(yaw_deg)
        dx_w = (wx - rx_w) / scale
        dy_w = (wy - ry_w) / scale
        dz_w = (wz - rz_w) / scale
        lx = cos(a) * dx_w + sin(a) * dy_w
        ly = -sin(a) * dx_w + cos(a) * dy_w
        lz = dz_w

        vx, vy, vz = world_dir
        ldx = cos(a) * vx + sin(a) * vy
        ldy = -sin(a) * vx + cos(a) * vy
        ldz = vz

        name = "IK_Hand" + side
        rest = self.b[name].bone.matrix_local
        ori = rest.to_3x3()
        delta = ori.col[1].rotation_difference(Vector((ldx, ldy, ldz)).normalized())
        rot = ori.transposed() @ delta.to_matrix() @ ori
        self.key(t, name, "rotation_euler", rot.to_euler("XYZ"))
        self.key(t, name, "location", rest.inverted() @ Vector((lx, ly, lz)))
        self.key(t, name, "IK", mix)
        if elbow is not None:
            self.move(t, "Pole_Elbow" + side, *elbow)
        else:
            self.move(t, "Pole_Elbow" + side, 0.24 if side == ".L" else -0.24, -0.18, 0.48)

    def p_walk_world(
        self,
        start,
        end,
        s_fn,
        scale,
        x0_w=0.0,
        y0_w=0.0,
        yaw_deg=0.0,
        step_len=7,
        stance=5,
        lift_h=0.14,
        lean_fwd=9.0,
        arm_amp=32.0,
        phase=0.0,
        plant_before=None,
        plant_after=None,
        head_fn=None,
        eye_fn=None,
        mouth_fn=None,
    ):
        """Zero-slide partner walk/run track where s_fn, x0_w, y0_w are in Popo armature units."""
        period = 2 * step_len
        a = radians(yaw_deg)
        fx, fy = sin(a), -cos(a)

        def s_loc(t):
            return s_fn(t) / scale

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
                ds = s_loc(t) - s_loc(t_c)
                half_span = 0.5 * (s_loc(min(end, t_c + stance)) - s_loc(max(start, t_c)))
                fwd = max(-0.19, min(0.19, half_span - ds))
                roll = -7.0 * (u / max(1, stance)) + 3.5
                return fwd, 0.0, roll, True
            swing_len = max(1, period - stance)
            v = (u - stance) / swing_len
            t_prev_c = start + k * period - offset
            t_next_c = start + (k + 1) * period - offset
            half_prev = 0.5 * (s_loc(min(end, t_prev_c + stance)) - s_loc(max(start, t_prev_c)))
            half_next = 0.5 * (s_loc(min(end, t_next_c + stance)) - s_loc(max(start, t_next_c)))
            fwd_start = -min(0.19, half_prev)
            fwd_end = min(0.19, half_next)
            fwd = fwd_start + (fwd_end - fwd_start) * _smoothstep(v)
            lift = lift_h * sin(pi * v)
            roll = -10.0 * (1.0 - v) + 8.0 * v
            return fwd, lift, roll, False

        ear_keys = []
        tail_keys = []
        for t in range(start, end + 1):
            s = s_fn(t)
            wx = x0_w + fx * s
            wy = y0_w + fy * s
            self.p_root(t, wx, wy, 0.0, scale, 0.0, yaw_deg, 0.0)

            l_fwd, l_lift, l_roll, l_on = foot_state(t, phase)
            r_fwd, r_lift, r_roll, r_on = foot_state(t, phase + step_len)
            self.foot(t, ".L", 0.0, l_lift, l_fwd, l_roll)
            self.foot(t, ".R", 0.0, r_lift, r_fwd, r_roll)

            moving = not (
                (plant_before is not None and t <= plant_before)
                or (plant_after is not None and t >= plant_after)
            )
            if not moving:
                h, twist, lean, bow, swing_s = -0.04, 0.0, 0.0, 2.0, 0.0
            else:
                ang = 2.0 * pi * ((t - start) + phase) / period
                h = (-0.085 + 0.025 * cos(2.0 * ang)) if (l_on or r_on) else -0.015
                swing_s = sin(ang)
                twist = 8.5 * swing_s
                lean = -3.8 * swing_s
                bow = lean_fwd + 2.0 * cos(2.0 * ang)

            self.body_at(t, -0.012 * swing_s, h, bow, lean, twist)
            la_sw = -arm_amp * swing_s - 5.0
            ra_sw = arm_amp * swing_s - 5.0
            self.p_arms(
                t,
                (24 + 8 * abs(swing_s), 12, la_sw, -32 - 8 * max(0.0, -swing_s), 3),
                (24 + 8 * abs(swing_s), 12, ra_sw, -32 - 8 * max(0.0, swing_s), 3),
            )
            if head_fn:
                self.head(t, *head_fn(t))
            else:
                self.head(t, -bow * 0.45, -twist * 0.35, -lean * 0.35)
            if eye_fn:
                eye_fn(t)
            elif t in (start, end):
                self.p_eyes(t, 0, 0, blink=0.0)
            if mouth_fn:
                self.key(t, "Head", "Jaw Open", mouth_fn(t))
            if t in (start, end) or (t - start) % 4 == 0:
                ear_keys.append((t, -5.0 * (h + 0.05) * 10.0, -5.0 * (h + 0.05) * 10.0))
                tail_keys.append((t, 10.0 + 28.0 * max(0.0, -h), 13.0 * swing_s))
        self.ear_wave(ear_keys, end)
        self.tail_follow(end, tail_keys)


# ============================================================================
# SHARED KINEMATIC CURVES FOR MULTI-RIG SYNCHRONIZATION
# ============================================================================

def _carry_to_prone_child_state(t):
    """#03 Ido (scale=0.48) state from upright carry near Popo chest to flat prone on ball."""
    # Ball center=(0, -0.32, 0.471), top z=0.942. Popo stands behind at y=+0.50 -> +0.34.
    if t <= 16:
        u = _smoothstep((t - 1) / 15.0)
        # Upright held near Popo's chest, gentle lift upward
        root = (0.0, 0.00 - 0.03 * u, 0.62 + 0.14 * u)
        pitch = 4.0 + 4.0 * u
    elif t <= 32:
        u = _smoothstep((t - 16) / 16.0)
        # Held upright close to chest, preparing to tilt forward
        root = (0.0, -0.03 - 0.05 * u, 0.76 - 0.02 * u)
        pitch = 8.0 + 10.0 * u
    elif t <= 46:
        u = _smoothstep((t - 32) / 14.0)
        # Tilting smoothly through diagonal onto ball surface!
        root = (0.0, -0.08 + 0.24 * u, 0.74 + 0.42 * u)
        pitch = 18.0 + 54.0 * u
    elif t <= 54:
        u = _smoothstep((t - 46) / 8.0)
        # Chest contacts ball top and settles flat prone
        root = (0.0, 0.16 + 0.10 * u, 1.16 - 0.04 * u)
        pitch = 72.0 + 13.0 * u
    else:
        u = _smoothstep((t - 54) / 10.0)
        # Flat prone resting gently on ball top with micro-settle
        root = (0.0, 0.26, 1.12 + 0.02 * sin(pi * u))
        pitch = 85.0
    return root, pitch


def _swing_child_state(t):
    """#04a Ido (scale=0.48) state: upright -> prone on ball -> swing out -> pull close -> low."""
    # Ball sits at (0, -0.34, 0.471), top z=0.942.
    if t <= 18:
        u = _smoothstep((t - 1) / 17.0)
        # Upright F1 -> laid prone across ball F18
        root = (0.0, 0.02 + 0.22 * u, 0.68 + 0.44 * u)
        pitch = 6.0 + 76.0 * u
    elif t <= 36:
        u = _smoothstep((t - 18) / 18.0)
        # Swung forward over ball as arms extend (F36 peak extension!)
        root = (0.0, 0.24 - 0.24 * u, 1.12 + 0.12 * sin(pi * u) + 0.04 * u)
        pitch = 82.0 - 12.0 * u
    elif t <= 48:
        u = _smoothstep((t - 36) / 12.0)
        # Drawn back close to Popo's chest as elbows tuck to ribs (F48!)
        root = (0.0, 0.00 + 0.08 * u, 1.16 - 0.26 * u)
        pitch = 70.0 - 38.0 * u
    else:
        u = _smoothstep((t - 48) / 16.0)
        # Settled gently low over ball (F64)
        root = (0.0, 0.08 + 0.16 * u, 0.90 + 0.22 * u)
        pitch = 32.0 + 50.0 * u
    return root, pitch


def _lift_from_ball_state(t):
    """#04b Ido (scale=0.48) state: low prone -> elongate -> lift shoulders first -> near face -> roll down."""
    if t <= 22:
        u = _smoothstep((t - 1) / 21.0)
        # Low prone F1 -> elongated along ball F22
        root = (0.0, 0.24 - 0.04 * u, 1.12 + 0.03 * u)
        pitch = 85.0 - 7.0 * u
    elif t <= 34:
        u = _smoothstep((t - 22) / 12.0)
        # Shoulders rise first! Tilted climb off ball
        root = (0.0, 0.20 - 0.18 * u, 1.15 - 0.22 * u)
        pitch = 78.0 - 44.0 * u
    elif t <= 42:
        u = _smoothstep((t - 34) / 8.0)
        # Lifted close to Popo's face (eye-to-eye smile!)
        root = (0.0, 0.02 - 0.04 * u, 0.93 + 0.05 * u)
        pitch = 34.0 - 20.0 * u
    elif t <= 50:
        u = _smoothstep((t - 42) / 8.0)
        # Rotating smoothly back down following ball curve
        root = (0.0, -0.02 + 0.20 * u, 0.98 + 0.16 * u)
        pitch = 14.0 + 56.0 * u
    else:
        u = _smoothstep((t - 50) / 10.0)
        # Back to calm prone resting on ball
        root = (0.0, 0.18 + 0.07 * u, 1.14 - 0.02 * u)
        pitch = 70.0 + 15.0 * u
    return root, pitch


def _chair_to_hug_child_state(t):
    """#64 Ido (scale=0.48) seated on chair (0, 0.18, 0) -> lifted cleanly into Popo's hug (camera-side visible!)."""
    # Chair seat top z=0.765. Ido sits near front of chair (y=-0.08); Popo stands slightly behind/left (y=+0.08)
    # so from front-right camera (-22 deg) BOTH Popo's face AND Ido in her arms stay 100% unobstructed!
    if t <= 22:
        u = _smoothstep((t - 1) / 21.0)
        root = (0.04 - 0.04 * u, -0.08 - 0.02 * u, 0.44)
        yaw = -24.0 - 10.0 * u
        pitch = 4.0 + 4.0 * u
    elif t <= 34:
        u = _smoothstep((t - 22) / 12.0)
        # Lifted cleanly off chair seat toward Popo's chest (stays on camera-front -Y side of Popo!)
        root = (0.00 - 0.24 * u, -0.10 - 0.14 * u, 0.44 + 0.44 * u)
        yaw = -34.0 - 10.0 * u
        pitch = 8.0 - 8.0 * u
    else:
        u = _smoothstep((t - 34) / 14.0)
        root = (-0.24 - 0.03 * u, -0.24 - 0.02 * u, 0.88 + 0.06 * sin(pi * u))
        yaw = -44.0
        pitch = 0.0 - 4.0 * sin(pi * u)
    return root, pitch, yaw


# ============================================================================
# GROUP A: ANGKAT & GENDONG (4 exercises: #03, #04a, #04b, #64)
# ============================================================================

def carry_to_prone(p, prop):
    """#03 — Dari gendongan tegak ke posisi tengkurap (64f, Popo + Ido 0.48 + yoga ball)."""
    scale = 0.48
    R = 0.349 * 1.35  # 0.471; ball top z = 0.942
    for t in range(1, 65):
        # Slight compression on ball as Ido's weight transfers onto it after F44
        comp = 0.0 if t < 44 else 0.07 * _smoothstep((t - 44) / 12.0)
        sx = 1.35 * (1.0 + 0.5 * comp)
        sz = 1.35 * (1.0 - comp)
        prop(t, (0.0, -0.32, R * (1.0 - comp)))
        prop.scale(t, (sx, sx, sz))

    for t in range(1, 65):
        c_root, c_pitch = _carry_to_prone_child_state(t)
        # Popo steps slightly closer & bends forward to guide Ido onto ball top
        if t <= 32:
            u = _smoothstep((t - 1) / 31.0)
            ry = 0.48 - 0.04 * u
            h = -0.05 - 0.02 * u
            bow = 6.0 + 4.0 * u
        elif t <= 52:
            u = _smoothstep((t - 32) / 20.0)
            ry = 0.44 - 0.10 * u
            h = -0.07 - 0.14 * u
            bow = 10.0 + 20.0 * u
        else:
            u = _smoothstep((t - 52) / 12.0)
            ry = 0.34
            h = -0.21 + 0.02 * sin(pi * u)
            bow = 30.0 - 2.0 * u

        p.root_at(t, 0.0, ry, 0.0, 0.0, 0.0, 0.0)
        p.body_at(t, 0.0, h, bow, 0.0, 0.0, back=0.04 * max(0.0, bow) / 30.0)
        # Small stabilizing step at F34-F44 as Popo leans over ball
        if t < 33:
            p.world_foot(t, ".L", 0.25, 0.48, 0.0, 0.0, ry, 0.0, 0.0)
            p.world_foot(t, ".R", -0.25, 0.48, 0.0, 0.0, ry, 0.0, 0.0)
        elif t <= 42:
            u = _smoothstep((t - 33) / 9.0)
            p.world_foot(t, ".L", 0.25, 0.48 - 0.14 * u, 0.08 * sin(pi * u), 0.0, ry, 0.0, 0.0)
            p.world_foot(t, ".R", -0.25, 0.48, 0.0, 0.0, ry, 0.0, 0.0)
        elif t <= 50:
            u = _smoothstep((t - 42) / 8.0)
            p.world_foot(t, ".L", 0.25, 0.34, 0.0, 0.0, ry, 0.0, 0.0)
            p.world_foot(t, ".R", -0.25, 0.48 - 0.14 * u, 0.07 * sin(pi * u), 0.0, ry, 0.0, 0.0)
        else:
            p.world_foot(t, ".L", 0.25, 0.34, 0.0, 0.0, ry, 0.0, 0.0)
            p.world_foot(t, ".R", -0.25, 0.34, 0.0, 0.0, ry, 0.0, 0.0)

        # Both hands locked onto Ido's left/right torso sides throughout!
        for side, sign in ((".L", 1.0), (".R", -1.0)):
            surf = partner_world_point(scale, c_root, c_pitch, 0.0, 0.0, (sign * 0.44, 0.04, 1.18))
            p.touch_world(
                t, side, 1.0, surf, (-sign * 0.28, -0.86, -0.34),
                rx=0.0, ry=ry, rz=0.0, yaw_deg=0.0,
                close=0.68, palm_back=0.10,
                elbow=(sign * 0.32, -0.15, 0.46),
            )

        # Gaze & Head follow Ido down onto ball (gaze leads by 3 frames!)
        nod = 14.0 if t < 30 else (14.0 + 18.0 * _smoothstep((t - 30) / 20.0))
        p.head(t, nod - bow * 0.65, -4.0 * sin(pi * t / 64.0), 2.0)

    p.arms(1, IN, IN); p.arms(64, IN, IN)
    p.eyes(1, 0, -48, brow=10)
    p.eyes(28, 0, -76, brow=14)   # Gaze drops ahead of F32 tilt!
    p.eyes(44, 0, -86, brow=12)
    p.eyes(54, smile=1, brow=14)
    p.eyes(60, smile=1, brow=14)
    p.eyes(64, 0, -64, brow=12)
    p.mouth((1, 0.20), (22, 0.36), (38, 0.14), (52, 0.48), (64, 0.32))
    p.ear_wave([(1, 2, 2), (18, 6, 6), (38, -6, -6), (52, 8, 8), (64, 3, 3)], 64)
    p.tail_follow(64, [(1, 8, 0), (20, 14, -10), (40, 22, 12), (54, 12, -8), (64, 8, 0)])


def carry_to_prone_ido(p):
    """Ido (scale=0.48) carried upright then rotated smoothly to prone on yoga ball (#03)."""
    scale = 0.48
    for t in range(1, 65):
        c_root, c_pitch = _carry_to_prone_child_state(t)
        p.p_root(t, c_root[0], c_root[1], c_root[2], scale, pitch=c_pitch, yaw=0.0, roll=0.0)
        p.body_at(t, 0.0, -0.02, -4.0 * sin(pi * t / 64.0), 0.0, 0.0)
        # Head counter-pitches so Ido keeps looking forward/happy even when prone!
        p.head(t, -c_pitch * 0.72, -6.0 * sin(pi * t / 32.0), 3.0)
        # Arms open joyfully as Ido tilts into airplane/prone pose
        u = _smoothstep((t - 26) / 24.0)
        p.p_arms(
            t,
            (28 + 56 * u, 14, -18 - 18 * u, -16 + 8 * u, 4),
            (28 + 56 * u, 14, -18 - 18 * u, -16 + 8 * u, 4),
        )
        # Cute kicking legs in the air
        kick = 0.12 * sin(2.0 * pi * t / 24.0)
        p.foot(t, ".L", 0.04, 0.10 + max(0.0, kick), 0.10 + kick * 0.5, 10)
        p.foot(t, ".R", -0.04, 0.10 + max(0.0, -kick), 0.10 - kick * 0.5, -10)
        if t in (1, 16, 32, 48, 64):
            p.p_eyes(t, 0, 24 if t > 36 else 10, blink=1.0 if t == 48 else 0.0, brow=12)
    p.mouth((1, 0.25), (36, 0.58), (52, 0.65), (64, 0.42))
    p.ear_wave([(1, 4, 4), (24, -6, -6), (44, 10, 10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 12, 8), (24, 18, -14), (48, 26, 16), (64, 16, -6)])


def swing_child(p, prop):
    """#04a — Mengayun anak dengan dua tangan (64f, Popo + Ido 0.48 + yoga ball)."""
    scale = 0.48
    R = 0.349 * 1.35
    for t in range(1, 65):
        # Ball rolls gently forward during swing-out F22-38 and back on pull-in F48
        if t <= 18:
            by = -0.34
        elif t <= 36:
            by = -0.34 - 0.14 * _smoothstep((t - 18) / 18.0)
        elif t <= 48:
            by = -0.48 + 0.12 * _smoothstep((t - 36) / 12.0)
        else:
            by = -0.36 + 0.02 * _smoothstep((t - 48) / 16.0)
        prop(t, (0.0, by, R))
        prop.rot(t, ((by + 0.34) / R, 0.0, 0.0))

    for t in range(1, 65):
        c_root, c_pitch = _swing_child_state(t)
        if t <= 18:
            u = _smoothstep((t - 1) / 17.0)
            ry = 0.48 - 0.08 * u
            h = -0.06 - 0.14 * u
            bow = 8.0 + 18.0 * u
        elif t <= 36:
            u = _smoothstep((t - 18) / 18.0)
            # Extend arms & lean forward swinging Ido out over ball
            ry = 0.40 - 0.10 * u
            h = -0.20 + 0.06 * u
            bow = 26.0 + 6.0 * u
        elif t <= 48:
            u = _smoothstep((t - 36) / 12.0)
            # Pull elbows into ribs drawing Ido back close!
            ry = 0.30 + 0.18 * u
            h = -0.14 + 0.08 * u
            bow = 32.0 - 28.0 * u
        else:
            u = _smoothstep((t - 48) / 16.0)
            # Settle body low over ball
            ry = 0.48 - 0.08 * u
            h = -0.06 - 0.18 * u
            bow = 4.0 + 22.0 * u

        p.root_at(t, 0.0, ry, 0.0, 0.0, 0.0, 0.0)
        p.body_at(t, 0.0, h, bow, 0.0, 0.0, back=0.05 * max(0.0, bow) / 30.0)
        # Wide stable stance feet planted on floor
        p.world_foot(t, ".L", 0.28, 0.42, 0.0, 0.0, ry, 0.0, 0.0)
        p.world_foot(t, ".R", -0.28, 0.48, 0.0, 0.0, ry, 0.0, 0.0)

        # Two-hand support on Ido's chest & pelvis/rib sides moving together
        elbow_y = -0.26 if (26 <= t <= 38) else (-0.06 if (44 <= t <= 52) else -0.16)
        for side, sign in ((".L", 1.0), (".R", -1.0)):
            surf = partner_world_point(scale, c_root, c_pitch, 0.0, 0.0, (sign * 0.44, 0.02, 1.14))
            p.touch_world(
                t, side, 1.0, surf, (-sign * 0.28, -0.88, -0.26),
                rx=0.0, ry=ry, rz=0.0, yaw_deg=0.0,
                close=0.70, palm_back=0.10,
                elbow=(sign * (0.28 if 44 <= t <= 52 else 0.34), elbow_y, 0.46),
            )
        p.head(t, 12.0 - bow * 0.55, 4.0 * sin(2.0 * pi * t / 64.0), 2.0)

    p.arms(1, IN, IN); p.arms(64, IN, IN)
    p.eyes(1, 0, -45, brow=12)
    p.eyes(15, 0, -78, brow=14)
    p.eyes(33, smile=1, brow=16)   # Joyful smile at swing peak
    p.eyes(39, smile=1, brow=16)
    p.eyes(44, 0, -42, brow=14)    # Eye contact when pulling Ido close!
    p.eyes(58, 0, -76, brow=12)
    p.eyes(64, 0, -72, brow=12)
    p.mouth((1, 0.28), (18, 0.44), (36, 0.72), (48, 0.55), (64, 0.32))
    p.ear_wave([(1, 4, 4), (18, -8, -8), (36, 12, 12), (48, -10, -10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 10, 0), (18, 18, -14), (36, 26, 16), (48, 10, -14), (64, 14, 6)])


def swing_child_ido(p):
    """Ido (scale=0.48) swung playfully forward and pulled back over yoga ball (#04a)."""
    scale = 0.48
    for t in range(1, 65):
        c_root, c_pitch = _swing_child_state(t)
        p.p_root(t, c_root[0], c_root[1], c_root[2], scale, pitch=c_pitch, yaw=0.0, roll=0.0)
        p.body_at(t, 0.0, -0.02, -5.0 * sin(2.0 * pi * t / 64.0), 0.0, 0.0)
        p.head(t, -c_pitch * 0.75, 5.0 * sin(pi * t / 32.0), 0.0)
        # Airplane arms open wide during forward swing F24-40
        fly = _smoothstep((t - 10) / 14.0) * (1.0 - 0.5 * _smoothstep((t - 40) / 10.0))
        p.p_arms(
            t,
            (32 + 64 * fly, 16, -24, -12, 5),
            (32 + 64 * fly, 16, -24, -12, 5),
        )
        kick = 0.13 * sin(2.0 * pi * t / 20.0)
        p.foot(t, ".L", 0.05, 0.12 + max(0.0, kick), 0.12, 12)
        p.foot(t, ".R", -0.05, 0.12 + max(0.0, -kick), 0.12, -12)
        if t in (1, 18, 36, 48, 64):
            p.p_eyes(t, 0, 20, blink=1.0 if t == 36 else 0.0, brow=15)
    p.mouth((1, 0.35), (18, 0.55), (36, 0.80), (48, 0.62), (64, 0.35))
    p.ear_wave([(1, 4, 4), (18, 8, 8), (36, -12, -12), (48, 10, 10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 12, -10), (18, 22, 14), (36, 30, -18), (48, 16, 14), (64, 18, 0)])


def lift_from_ball(p, prop):
    """#04b — Mengangkat dari bola lalu membaringkan lagi (60f, Popo + Ido 0.48 + yoga ball)."""
    scale = 0.48
    R = 0.349 * 1.35
    for t in range(1, 61):
        # Ball compresses slightly while Ido lies on it F1-24 & F50-60, springs round when lifted F34-44!
        lift_u = _smoothstep((t - 22) / 12.0) * (1.0 - _smoothstep((t - 44) / 10.0))
        comp = 0.065 * (1.0 - lift_u)
        sx = 1.35 * (1.0 + 0.5 * comp)
        sz = 1.35 * (1.0 - comp)
        prop(t, (0.0, -0.32, R * (1.0 - comp)))
        prop.scale(t, (sx, sx, sz))

    for t in range(1, 61):
        c_root, c_pitch = _lift_from_ball_state(t)
        if t <= 22:
            u = _smoothstep((t - 1) / 21.0)
            ry = 0.36 + 0.02 * u
            h = -0.22 + 0.02 * u
            bow = 28.0 - 2.0 * u
        elif t <= 42:
            u = _smoothstep((t - 22) / 20.0)
            # Popo straightens hips & lifts Ido's shoulders first up near her face!
            ry = 0.38 + 0.08 * u
            h = -0.20 + 0.16 * u
            bow = 26.0 - 28.0 * u
        elif t <= 50:
            u = _smoothstep((t - 42) / 8.0)
            # Follow Ido forward down along ball curve so hands stay comfortably within reach!
            ry = 0.46 - 0.12 * u
            h = -0.04 - 0.16 * u
            bow = -2.0 + 26.0 * u
        else:
            u = _smoothstep((t - 50) / 10.0)
            ry = 0.34
            h = -0.20 - 0.02 * u
            bow = 24.0 + 4.0 * u

        p.root_at(t, 0.0, ry, 0.0, 0.0, 0.0, 0.0)
        p.body_at(t, 0.0, h, bow, 0.0, 0.0, back=0.05 * max(0.0, bow) / 30.0)
        p.world_foot(t, ".L", 0.26, 0.40, 0.0, 0.0, ry, 0.0, 0.0)
        p.world_foot(t, ".R", -0.26, 0.42, 0.0, 0.0, ry, 0.0, 0.0)

        # Asymmetric support as instructed: Left lifts upper chest/rib slightly first,
        # Right stays supporting underneath torso!
        surf_l = partner_world_point(scale, c_root, c_pitch, 0.0, 0.0, (0.42, 0.02, 1.18))
        surf_r = partner_world_point(scale, c_root, c_pitch, 0.0, 0.0, (-0.42, -0.04, 1.00))
        p.touch_world(
            t, ".L", 1.0, surf_l, (-0.28, -0.84, -0.32),
            rx=0.0, ry=ry, rz=0.0, yaw_deg=0.0, close=0.68, palm_back=0.10,
            elbow=(0.34, -0.16, 0.50),
        )
        p.touch_world(
            t, ".R", 1.0, surf_r, (0.28, -0.84, 0.22),
            rx=0.0, ry=ry, rz=0.0, yaw_deg=0.0, close=0.66, palm_back=0.10,
            elbow=(-0.34, -0.16, 0.42),
        )
        # Head looks down at ball -> rises smiling at F40 face-to-face -> follows down
        lift_peak = _smoothstep((t - 24) / 14.0) * (1.0 - _smoothstep((t - 42) / 14.0))
        p.head(t, (14.0 - 16.0 * lift_peak) - bow * 0.55, 4.0 * lift_peak, 3.0 * lift_peak)

    p.arms(1, IN, IN); p.arms(60, IN, IN)
    p.eyes(1, 0, -78, brow=10)
    p.eyes(22, 0, -52, brow=14)     # Gaze leads upward lift!
    p.eyes(34, 0, -14, brow=16)
    p.eyes(40, smile=1, brow=18)    # Close to face smile!
    p.eyes(44, smile=1, brow=16)
    p.eyes(48, 0, -68, brow=12)     # Gaze leads lowering back to ball!
    p.eyes(60, 0, -76, brow=10)
    p.mouth((1, 0.16), (22, 0.34), (40, 0.72), (50, 0.36), (60, 0.18))
    p.ear_wave([(1, 2, 2), (24, -6, -6), (40, 12, 12), (52, -6, -6), (60, 2, 2)], 60)
    p.tail_follow(60, [(1, 10, 0), (24, 18, 12), (40, 12, -14), (52, 20, 10), (60, 10, 0)])


def lift_from_ball_ido(p):
    """Ido (scale=0.48) lifted shoulder-first off yoga ball then rolled gently back down (#04b)."""
    scale = 0.48
    for t in range(1, 61):
        c_root, c_pitch = _lift_from_ball_state(t)
        p.p_root(t, c_root[0], c_root[1], c_root[2], scale, pitch=c_pitch, yaw=0.0, roll=0.0)
        # Elongate spine slightly at F20-30 as body stretches
        stretch = _smoothstep((t - 10) / 14.0) * (1.0 - _smoothstep((t - 34) / 14.0))
        p.body_at(t, 0.0, -0.02, -8.0 * stretch, 0.0, 0.0)
        p.head(t, -c_pitch * 0.76, -6.0 * stretch, 0.0)
        p.p_arms(
            t,
            (66 - 24 * (1.0 - stretch), 16, -24, -14, 4),
            (66 - 24 * (1.0 - stretch), 16, -24, -14, 4),
        )
        kick = 0.11 * sin(2.0 * pi * t / 20.0)
        p.foot(t, ".L", 0.04, 0.11 + max(0.0, kick), 0.14, 10)
        p.foot(t, ".R", -0.04, 0.11 + max(0.0, -kick), 0.14, -10)
        if t in (1, 20, 34, 41, 52, 60):
            p.p_eyes(t, 0, 22, blink=1.0 if t == 41 else 0.0, brow=14)
    p.mouth((1, 0.22), (24, 0.45), (41, 0.75), (52, 0.35), (60, 0.22))
    p.ear_wave([(1, 4, 4), (24, 10, 10), (41, -8, -8), (60, 4, 4)], 60)
    p.tail_follow(60, [(1, 14, 6), (24, 24, -14), (41, 16, 16), (60, 14, 0)])


def chair_to_hug(p, prop):
    """#64 — Dari kursi ke pelukan sebelum melayang (48f, Popo + Ido 0.48 + chair, camera-side visible!)."""
    scale = 0.48
    prop(1, (0.0, 0.18, 0.0))
    prop(48, (0.0, 0.18, 0.0))

    for t in range(1, 49):
        c_root, c_pitch, c_yaw = _chair_to_hug_child_state(t)
        if t <= 8:
            u = _smoothstep((t - 1) / 7.0)
            rx = -0.64 + 0.08 * u
            ry = 0.02 + 0.04 * u
            yaw = 42.0 + 18.0 * u
            h = -0.04 - 0.14 * u
            bow = 6.0 + 16.0 * u
            mix = 0.0
        elif t <= 22:
            u = _smoothstep((t - 8) / 14.0)
            rx = -0.56 + 0.06 * u
            ry = 0.06
            yaw = 60.0 + 4.0 * u
            h = -0.18 - 0.05 * u
            bow = 22.0 + 4.0 * u
            mix = _smoothstep((t - 10) / 10.0)
        elif t <= 34:
            u = _smoothstep((t - 22) / 12.0)
            rx = -0.50 - 0.02 * u
            ry = 0.06
            yaw = 64.0 - 20.0 * u
            h = -0.23 + 0.19 * u
            bow = 26.0 - 28.0 * u
            mix = 1.0
        else:
            u = _smoothstep((t - 34) / 14.0)
            rx = -0.52
            ry = 0.06
            yaw = 44.0 - 10.0 * u
            h = -0.04 - 0.06 * sin(pi * u)
            bow = -2.0 + 6.0 * sin(pi * u)
            mix = 1.0

        p.root_at(t, rx, ry, 0.0, 0.0, yaw, 0.0)
        p.body_at(t, 0.0, h, bow, 0.0, 0.0, back=0.04 * max(0.0, bow) / 26.0)
        p.foot(t, ".L", 0.04, 0.0, 0.05)
        p.foot(t, ".R", -0.04, 0.0, -0.04)

        for side, sign in ((".L", 1.0), (".R", -1.0)):
            local_pt = (sign * 0.36, 0.04, 1.15)
            surf = partner_world_point(scale, c_root, c_pitch, c_yaw, 0.0, local_pt)
            p.touch_world(
                t, side, mix, surf, (0.64, -0.72, -0.18),
                rx=rx, ry=ry, rz=0.0, yaw_deg=yaw,
                close=0.72 if mix > 0.8 else 0.15, palm_back=0.11,
                elbow=(sign * 0.30, -0.18, 0.48),
            )
        p.head(t, 12.0 - bow * 0.5, -8.0 if t < 12 else 0.0, 2.0)

    p.arms(1, OPEN, OPEN); p.arms(12, OPEN, OPEN); p.arms(24, IN, IN); p.arms(48, IN, IN)
    p.eyes(1, 55, -24, brow=12)    # Gaze finds Ido first!
    p.eyes(12, 30, -56, brow=14)
    p.eyes(24, 10, -48, brow=16)
    p.eyes(32, smile=1, brow=18)   # Warm hug smile as Ido lifts!
    p.eyes(38, smile=1, brow=18)
    p.eyes(44, 15, -28, brow=16)
    p.eyes(48, 12, -26, brow=16)
    p.mouth((1, 0.18), (16, 0.38), (32, 0.68), (44, 0.56), (48, 0.45))
    p.ear_wave([(1, 4, 4), (16, -8, -8), (32, 12, 12), (48, 4, 4)], 48)
    p.tail_follow(48, [(1, 8, 0), (16, 18, -12), (32, 12, 14), (48, 10, 4)])


def chair_to_hug_ido(p):
    """Ido (scale=0.48) sits on chair then lifts happily into Popo's chest hug (#64)."""
    scale = 0.48
    for t in range(1, 49):
        c_root, c_pitch, c_yaw = _chair_to_hug_child_state(t)
        p.p_root(t, c_root[0], c_root[1], c_root[2], scale, pitch=c_pitch, yaw=c_yaw, roll=0.0)
        p.body_at(t, 0.0, -0.02, 4.0 if t < 24 else -4.0, 0.0, 0.0)
        p.head(t, -6.0 if t < 24 else 4.0, -18.0 if t < 20 else 6.0, 4.0)
        u = _smoothstep((t - 18) / 14.0)
        # Arms reach around Popo's shoulders when lifted!
        p.p_arms(
            t,
            (22 + 56 * u, 10 + 10 * u, -24 - 16 * u, -18 - 18 * u, 4),
            (22 + 56 * u, 10 + 10 * u, -24 - 16 * u, -18 - 18 * u, 4),
        )
        # Feet dangle off chair edge then tuck happily when lifted
        kick = 0.08 * sin(2.0 * pi * t / 18.0)
        p.foot(t, ".L", 0.05, 0.24 + 0.06 * u + max(0.0, kick), 0.20, 12)
        p.foot(t, ".R", -0.05, 0.24 + 0.06 * u + max(0.0, -kick), 0.20, -12)
        if t in (1, 14, 24, 34, 48):
            p.p_eyes(t, -35 if t < 24 else 0, 28 if t < 24 else 12, blink=1.0 if t == 34 else 0.0, brow=14)
    p.mouth((1, 0.20), (22, 0.52), (35, 0.72), (48, 0.56))
    p.ear_wave([(1, 4, 4), (24, 10, 10), (36, -6, -6), (48, 4, 4)], 48)
    p.tail_follow(48, [(1, 16, 10), (24, 24, -14), (36, 18, 12), (48, 14, 0)])


# ============================================================================
# GROUP B: INTERAKSI SOSIAL & REAKSI BERSAMA (10 exercises)
# ============================================================================

def eye_level_talk(p, prop):
    """#21 — Menemani anak sejajar mata (64f, Popo crouched steady eye-level with Ido 0.72)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(64, (0.0, 0.0, 0.0))

    # Popo stays steadily crouched (h=-0.38 -> eyes ~1.73, matching Ido 0.76 eyes ~1.61 within 0.12!)
    # Faces +X toward Ido at x=+0.82, leaving generous clear space between faces for Ido's raised hand.
    for t in range(1, 65):
        breath = 0.008 * sin(2.0 * pi * t / 48.0)
        p.root_at(t, -0.82, 0.0, 0.0, 0.0, 74.0, 0.0)
        p.body_at(t, 0.0, -0.38 + breath, 14.0, 0.0, 4.0 * sin(pi * t / 64.0), back=0.05)
        p.foot(t, ".L", 0.04, 0.0, 0.08)
        p.foot(t, ".R", -0.04, 0.0, -0.08)
        p.move(t, "Pole_Knee.L", 0.14, 0.0, 0.0)
        p.move(t, "Pole_Knee.R", -0.14, 0.0, 0.0)

    # Relaxed open knees/lap arms leaving clear corridor for Ido's hand at F48-64
    p.arms(1, (22, 8, -14, -28, 0, "Buka", 0.45), (24, 8, -16, -26, 0, "Buka", 0.45))
    p.arms(24, (28, 12, -18, -32, 4, "Buka", 0.65), (22, 6, -12, -24, 0, "Buka", 0.40))
    p.arms(42, (20, 6, -12, -26, 0, "Buka", 0.40), (20, 6, -12, -26, 0, "Buka", 0.40))
    p.arms(56, (30, 12, -10, -24, 4, "Buka", 0.70), (24, 8, -12, -26, 0, "Buka", 0.50))
    p.arms(64, (24, 8, -12, -26, 0, "Buka", 0.50), (22, 6, -12, -26, 0, "Buka", 0.45))

    # Gaze shifts upward BEFORE head nods up (F30 gaze -> F33 head!), then returns to Ido (F43 gaze -> F46 head!)
    p.eyes(1, 12, -12, brow=10)
    p.eyes(20, 15, -14, brow=12)
    p.eyes(30, 8, 76, brow=16)      # Gaze leads upward!
    p.eyes(38, 6, 72, brow=16)
    p.eyes(43, 18, -16, brow=12)    # Gaze returns to Ido first!
    p.eyes(52, 22, -6, brow=14)     # Notices Ido's raised hand
    p.eyes(58, smile=1, brow=16)
    p.eyes(64, 16, -10, brow=12)

    for t, nod, turn, tilt in [
        (1, -6, 6, 3), (20, -4, 8, 4), (33, -24, 2, -2),
        (40, -22, 2, -2), (46, -4, 8, 4), (56, -8, 10, 5), (64, -6, 8, 3),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0.14), (16, 0.42), (26, 0.12), (38, 0.08), (48, 0.36), (58, 0.52), (64, 0.26))
    p.ear_wave([(1, 2, 2), (20, 5, 5), (34, -8, -8), (48, 6, 6), (64, 3, 3)], 64)
    p.tail_follow(64, [(1, 8, 6), (20, 12, -8), (36, 16, 10), (52, 10, -8), (64, 8, 4)])


def eye_level_talk_ido(p):
    """Ido (scale=0.76) stands facing crouched Popo at eye-level and raises a hand at F48-64 (#21)."""
    scale = 0.76
    for t in range(1, 65):
        breath = 0.01 * sin(2.0 * pi * t / 44.0)
        p.p_root(t, 0.82, 0.0, 0.0, scale, 0.0, -74.0, 0.0)
        p.body_at(t, 0.0, -0.035 + breath, 4.0, 0.0, -4.0 * sin(pi * t / 64.0))
        p.foot(t, ".L", 0.0, 0.0, 0.02)
        p.foot(t, ".R", 0.0, 0.0, -0.02)
    # Ido listens quietly F1-44, then raises left hand into space between faces F48-64!
    p.p_arms(1, (16, 4, -8, -12, 0), (16, 4, -8, -12, 0))
    p.p_arms(40, (18, 6, -10, -14, 0), (16, 4, -8, -12, 0))
    p.p_arms(50, (74, 24, -36, -24, 6), (20, 6, -10, -14, 0))
    p.p_arms(58, (78, 22, -38, -22, 8), (20, 6, -10, -14, 0))
    p.p_arms(64, (64, 18, -28, -20, 4), (18, 4, -8, -12, 0))

    for t, nod, turn, tilt in [
        (1, -4, -6, -2), (24, -6, -8, -3), (36, -14, -4, 2),
        (46, -4, -8, -3), (56, -8, -10, -4), (64, -4, -6, -2),
    ]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, -12, 6, brow=10)
    p.p_eyes(32, -8, 52, brow=14)
    p.p_eyes(44, -15, 8, blink=1.0, brow=12)
    p.p_eyes(47, -15, 8, blink=0.0, brow=14)
    p.p_eyes(58, -18, 12, brow=16)
    p.p_eyes(64, -12, 8, brow=12)
    p.mouth((1, 0.08), (24, 0.16), (48, 0.44), (58, 0.56), (64, 0.30))
    p.ear_wave([(1, 2, 2), (34, 6, 6), (52, 10, 10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 10, -6), (34, 16, 10), (54, 20, -12), (64, 12, 4)])


def wait_left_behind(p, prop):
    """#32 — Menunggu saat ditinggal (64f, Popo stays planted watching adult Belang 1.16 leave)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(64, (0.0, 0.0, 0.0))

    # Popo's Hips stay strictly in place at x=-0.78 while Belang walks away to +X and exits frame completely!
    for t in range(1, 65):
        breath = 0.008 * sin(2.0 * pi * t / 52.0)
        p.root_at(t, -0.78, 0.0, 0.0, 0.0, 14.0, 0.0)
        # Subtle weight drop after Belang disappears past F38
        sag = 0.03 * _smoothstep((t - 36) / 14.0)
        p.body_at(t, 0.0, -0.04 - sag + breath, 4.0 + 4.0 * sag / 0.03, 0.0, 10.0 * _smoothstep((t - 10) / 24.0))
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

    # Small hopeful wave -> hands droop gently in front as Belang leaves
    p.arms(1, (16, 4, -8, -12), (16, 4, -8, -12))
    p.arms(16, (44, 14, -18, -22, 4, "Buka", 0.65), (16, 4, -8, -12))
    p.arms(28, (22, 6, -12, -18, 0, "Buka", 0.35), (16, 4, -8, -12))
    p.arms(42, IN, IN)
    p.arms(64, IN, IN)

    # Gaze leads head turn following Belang toward +X, then HOLDS steady after Belang exits (F38-64)!
    p.eyes(1, 35, 18, brow=10)
    p.eyes(12, 68, 18, brow=12)     # Gaze leads ahead of Belang's departure
    p.eyes(26, 86, 14, brow=8)
    p.eyes(38, 92, 8, top=0.18, brow=-4)
    p.eyes(50, 92, 4, top=0.26, brow=-6)  # Holding gaze quietly after Belang is gone
    p.eyes(64, 90, 4, top=0.24, brow=-6)

    for t, nod, turn, tilt in [
        (1, -6, 14, 2), (15, -5, 28, 2), (28, -2, 42, -2),
        (40, 2, 46, -4), (52, 4, 46, -5), (64, 4, 46, -5),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0.14), (16, 0.24), (32, 0.04), (48, 0.0), (64, 0.0))
    # Ears droop slightly as Popo waits alone
    p.ear_wave([(1, 4, 4), (18, 2, 2), (36, -8, -8), (52, -12, -12), (64, -11, -11)], 64)
    p.tail_follow(64, [(1, 10, 4), (20, 6, -6), (40, -6, 4), (64, -8, 2)])


def wait_left_behind_belang(p):
    """Adult Belang (scale=1.16) stands clearly beside Popo then walks completely offscreen right (+X) (#32)."""
    scale = 1.16

    def s_fn(t):
        if t <= 10:
            return 0.0
        u = (t - 10) / 36.0
        return 5.40 * _smoothstep(min(1.0, u))

    p.p_walk_world(
        1, 64, s_fn, scale, x0_w=0.86, y0_w=0.14, yaw_deg=90.0,
        step_len=8, stance=6, lift_h=0.12, lean_fwd=7.0, arm_amp=26.0,
        plant_before=10, plant_after=50,
        head_fn=lambda t: (6, -34, 2) if t < 11 else (-3, 0, 0),
        eye_fn=lambda t: p.p_eyes(t, -45 if t < 12 else 30, -18 if t < 12 else 0, brow=10) if t in (1, 10, 22, 40, 64) else None,
        mouth_fn=lambda t: 0.22 if t < 14 else 0.05,
    )


def laugh_together(p, prop):
    """#35 — Tertawa bersahutan (64f, Popo + Bobol 0.92 with staggered laugh & gaze peaks!)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(64, (0.0, 0.0, 0.0))

    # Popo laughs first (F14-28: eyes closed smiling, body bouncing up!), then opens eyes looking
    # at Bobol (F32-50) while Bobol has her laugh peak!
    for t in range(1, 65):
        if 12 <= t <= 30:
            u = sin(pi * (t - 12) / 18.0)
            bounce = 0.045 * u * abs(sin(3.0 * pi * (t - 12) / 18.0))
            h = -0.04 + bounce
            bow = -8.0 * u
            lean = -6.0 * u
        elif 38 <= t <= 52:
            # Gentle secondary chuckle watching Bobol laugh
            u = sin(pi * (t - 38) / 14.0)
            h = -0.04 + 0.02 * u
            bow = -3.0 * u
            lean = 5.0 * u
        else:
            h, bow, lean = -0.04, 0.0, 0.0
        p.root_at(t, -0.76, 0.0, 0.0, 0.0, 20.0, 0.0)
        p.body_at(t, 0.0, h, bow, lean, 12.0 if 30 <= t <= 52 else 4.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

    # Shoulders/elbows lift during Popo's laugh peak F16-28, relax to gesture toward Bobol F36-50
    p.arms(1, (20, 6, -10, -14), (20, 6, -10, -14))
    p.arms(15, (52, 22, -26, -42, 6, "Buka", 0.8), (52, 22, -26, -42, 6, "Buka", 0.8))
    p.arms(24, (64, 26, -28, -46, 8, "Buka", 0.9), (64, 26, -28, -46, 8, "Buka", 0.9))
    p.arms(34, (32, 10, -14, -24, 2, "Buka", 0.5), (26, 8, -12, -20, 0, "Buka", 0.4))
    p.arms(48, (40, 14, -18, -28, 4, "Buka", 0.6), (34, 12, -16, -24, 2, "Buka", 0.5))
    p.arms(64, (22, 6, -10, -16), (22, 6, -10, -16))

    # Staggered eyelids: Popo closes eyes F16-28; opens eyes looking at Bobol F32-52!
    p.eyes(1, 55, 4, brow=12)
    p.eyes(12, 65, 10, brow=16)
    p.eyes(16, smile=1, brow=18)
    p.eyes(28, smile=1, brow=18)
    p.eyes(32, 84, 8, brow=16)      # Eyes open looking right at laughing Bobol!
    p.eyes(48, 82, 10, brow=16)
    p.eyes(54, smile=1, brow=16)    # Quick shared grin
    p.eyes(58, 62, 6, brow=14)
    p.eyes(64, 54, 4, brow=12)

    for t, nod, turn, tilt in [
        (1, 0, 14, 0), (14, -14, 6, -6), (23, -18, 4, -8),
        (32, -4, 26, 4), (44, -6, 28, 6), (56, -4, 20, 2), (64, 0, 16, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0.20), (14, 0.72), (24, 0.82), (32, 0.42), (44, 0.56), (56, 0.48), (64, 0.28))
    p.ear_wave([(1, 4, 4), (16, 14, 14), (26, -10, -10), (36, 8, 8), (50, 10, 10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 12, 6), (18, 28, -18), (28, 20, 18), (42, 16, -12), (64, 12, 6)])


def laugh_together_bobol(p):
    """Bobol (scale=0.92) watches Popo laugh F16-28, then bursts into peak laugh F34-52 (#35)."""
    scale = 0.92
    for t in range(1, 65):
        if 32 <= t <= 54:
            u = sin(pi * (t - 32) / 22.0)
            bounce = 0.032 * u * abs(sin(3.0 * pi * (t - 32) / 22.0))
            h = -0.055 + bounce
            bow = -9.0 * u
            lean = 6.0 * u
        elif 16 <= t <= 28:
            u = sin(pi * (t - 16) / 12.0)
            h = -0.055 + 0.015 * u
            bow = -2.0 * u
            lean = -4.0 * u
        else:
            h, bow, lean = -0.055, 0.0, 0.0
        p.p_root(t, 0.76, 0.04, 0.0, scale, 0.0, -22.0, 0.0)
        p.body_at(t, 0.0, h, bow, lean, -12.0 if 14 <= t <= 30 else -4.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

    p.p_arms(1, (20, 6, -10, -14, 0), (20, 6, -10, -14, 0))
    p.p_arms(22, (34, 12, -16, -24, 2), (30, 10, -14, -22, 0))
    p.p_arms(36, (66, 26, -28, -46, 8), (66, 26, -28, -46, 8))
    p.p_arms(46, (70, 28, -30, -48, 8), (70, 28, -30, -48, 8))
    p.p_arms(58, (28, 10, -14, -20, 2), (28, 10, -14, -20, 2))
    p.p_arms(64, (20, 6, -10, -14, 0), (20, 6, -10, -14, 0))

    # Eyes OPEN looking at Popo during Popo's laugh (F16-30), then CLOSED laughing F34-52!
    p.p_eyes(1, -55, 6, blink=0.0, brow=12)
    p.p_eyes(18, -82, 8, blink=0.0, brow=16)
    p.p_eyes(30, -78, 10, blink=0.0, brow=16)
    p.p_eyes(34, -40, 10, blink=1.0, brow=18)
    p.p_eyes(50, -40, 10, blink=1.0, brow=18)
    p.p_eyes(54, -68, 6, blink=0.0, brow=14)
    p.p_eyes(64, -55, 4, blink=0.0, brow=12)

    for t, nod, turn, tilt in [
        (1, 0, -14, 0), (18, -4, -26, -4), (28, -6, -28, -5),
        (36, -18, -8, 8), (46, -20, -4, 10), (56, -4, -18, -2), (64, 0, -14, 0),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0.22), (20, 0.44), (34, 0.78), (46, 0.85), (56, 0.42), (64, 0.26))
    p.ear_wave([(1, 4, 4), (20, 8, 8), (36, 14, 14), (48, -10, -10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 10, -6), (22, 16, 12), (38, 28, -18), (50, 22, 16), (64, 12, -4)])


def kneel_touch_shoulder(p, prop):
    """#36 — Berlutut dan menyentuh bahu anak (72f, Popo lowers hips first, left paw on Ido's shoulder, right explains)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(72, (0.0, 0.0, 0.0))
    scale = 0.68
    # Clean head separation: Popo at -0.54, Ido at +0.52 (dist 1.06!) so Popo's arm extends clearly onto Ido's shoulder!
    ido_root = (0.52, 0.02, 0.0)
    ido_yaw = -42.0
    ido_shoulder = partner_world_point(scale, ido_root, 0.0, ido_yaw, 0.0, (-0.42, -0.06, 1.48))

    for t in range(1, 73):
        if t <= 18:
            u = _smoothstep((t - 1) / 17.0)
            # Lower hips FIRST before reaching out!
            rx = -0.60 + 0.06 * u
            h = -0.04 - 0.30 * u
            bow = 4.0 + 12.0 * u
            lean = 0.0
        elif t <= 42:
            u = _smoothstep((t - 18) / 24.0)
            # Left hand reaches & touches shoulder (F26), face leans gently closer (F38)
            rx = -0.54 + 0.04 * u
            h = -0.34
            bow = 16.0 + 6.0 * _smoothstep((t - 28) / 12.0)
            lean = -6.0 * _smoothstep((t - 28) / 12.0)
        else:
            u = _smoothstep((t - 42) / 30.0)
            rx = -0.50
            h = -0.34 + 0.008 * sin(2.0 * pi * u)
            bow = 22.0 - 4.0 * u
            lean = -6.0 + 2.0 * u

        p.root_at(t, rx, -0.02, 0.0, 0.0, 42.0, 0.0)
        p.body_at(t, 0.04 if t > 18 else 0.0, h, bow, lean, 6.0 if t > 44 else 2.0, back=0.05)
        p.foot(t, ".L", 0.04, 0.0, 0.06)
        p.foot(t, ".R", -0.04, 0.0, -0.06)
        p.move(t, "Pole_Knee.L", 0.14, 0.0, 0.0)
        p.move(t, "Pole_Knee.R", -0.14, 0.0, 0.0)

        # Left paw (.L, Popo's Ido-side hand!) activates IK ONLY AFTER hips lowered (F18->26) and stays locked F26-72!
        mix = 0.0 if t < 18 else (1.0 if t >= 26 else _smoothstep((t - 18) / 8.0))
        p.touch_world(
            t, ".L", mix, ido_shoulder, (0.86, 0.18, -0.36),
            rx=rx, ry=-0.02, rz=0.0, yaw_deg=42.0,
            close=0.35, palm_back=0.11,
            elbow=(0.30, -0.22, 0.44),
        )

    # Free right arm (.R, completely unobstructed on left of frame!) rises gently to explain F46-62, then lowers F66-72!
    p.arms(1, (18, 4, -8, -14), (18, 4, -8, -14))
    p.arms(24, IN, (20, 6, -12, -20))
    p.arms(44, IN, (24, 8, -16, -24, 0, "Buka", 0.4))
    p.arms(52, IN, (66, 22, -26, -24, 6, "Buka", 0.85))
    p.arms(62, IN, (70, 20, -24, -22, 8, "Buka", 0.85))
    p.arms(72, IN, (24, 8, -12, -20, 0, "Buka", 0.35))

    # Gaze leads head toward Ido's eyes, warm sincere apology expression
    p.eyes(1, 32, -22, brow=10)
    p.eyes(14, 38, -28, brow=14)
    p.eyes(26, 26, -12, brow=16)
    p.eyes(38, 20, -8, top=0.12, brow=16)
    p.eyes(52, 24, -4, brow=16)
    p.eyes(64, smile=1, brow=16)
    p.eyes(72, 22, -8, brow=14)

    for t, nod, turn, tilt in [
        (1, 6, 8, 2), (18, -4, 10, 4), (30, -6, 8, 5),
        (40, -2, 6, 6), (54, -8, 12, 4), (66, -4, 8, 3), (72, -4, 8, 2),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0.08), (22, 0.24), (36, 0.38), (48, 0.50), (58, 0.34), (72, 0.16))
    p.ear_wave([(1, 2, 2), (18, -6, -6), (34, 4, 4), (54, 8, 8), (72, 2, 2)], 72)
    p.tail_follow(72, [(1, 8, 4), (18, 14, -8), (40, 8, 6), (56, 12, -6), (72, 8, 2)])


def kneel_touch_shoulder_ido(p):
    """Ido (scale=0.68) listens calmly as Popo kneels and touches shoulder (#36)."""
    scale = 0.68
    for t in range(1, 73):
        p.p_root(t, 0.52, 0.02, 0.0, scale, 0.0, -42.0, 0.0)
        # Subtle comforting soften at F28 when Popo's paw touches shoulder
        soft = _smoothstep((t - 26) / 10.0)
        p.body_at(t, 0.0, -0.035 - 0.015 * soft, 3.0 - 2.0 * soft, -3.0 * soft, 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)
    p.p_arms(1, (14, 4, -8, -12, 0), (14, 4, -8, -12, 0))
    p.p_arms(36, (18, 6, -12, -18, 0), (16, 4, -10, -14, 0))
    p.p_arms(72, (16, 4, -10, -14, 0), (16, 4, -10, -14, 0))
    for t, nod, turn, tilt in [
        (1, 4, -10, 0), (20, 2, -12, -2), (32, -2, -10, -5),
        (48, -6, -14, -4), (62, -2, -10, -3), (72, -2, -10, -2),
    ]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, -24, 16, brow=4)
    p.p_eyes(22, -28, 8, brow=8)
    p.p_eyes(32, -22, 6, blink=1.0, brow=12)
    p.p_eyes(35, -22, 6, blink=0.0, brow=12)
    p.p_eyes(54, -26, 12, brow=14)
    p.p_eyes(72, -22, 8, brow=12)
    p.mouth((1, 0.04), (36, 0.14), (56, 0.24), (72, 0.18))
    p.ear_wave([(1, -4, -4), (28, 4, 4), (54, 8, 8), (72, 4, 4)], 72)
    p.tail_follow(72, [(1, 4, -4), (32, 12, 8), (56, 16, -8), (72, 10, 4)])


def head_pat_receive(p, prop):
    """#39 — Menerima sentuhan di kepala (72f, Popo listens, shifts gaze to taller Belang 1.26 who pats between ears!)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(72, (0.0, 0.0, 0.0))

    # Clean body separation: Popo at x=+0.44 (h=-0.26, crown z~2.33), Belang at x=-0.40 (dist=0.84, zero torso clip!)
    for t in range(1, 73):
        pat_dip = 0.025 * sin(pi * (t - 46) / 10.0) if (46 <= t <= 66) else 0.0
        p.root_at(t, 0.44, 0.0, 0.0, 0.0, -16.0, 0.0)
        p.body_at(t, 0.0, -0.26 - abs(pat_dip) * 0.5, 6.0, 2.0 if t > 38 else -2.0, -8.0 if t > 38 else 6.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

    # F1 hands near chest -> F18 open toward right -> F36 relax -> F50 soft tucked while receiving pat
    p.arms(1, IN, IN)
    p.arms(18, (44, 14, -18, -22, 4, "Buka", 0.75), (36, 12, -16, -20, 2, "Buka", 0.65))
    p.arms(32, (22, 6, -12, -18, 0, "Buka", 0.40), (22, 6, -12, -18, 0, "Buka", 0.40))
    p.arms(48, IN, IN)
    p.arms(72, IN, IN)

    # Gaze timeline: right speaker (F1-22) -> lower eyes (F28) -> glance left to Belang (F36, leads head!) -> stay on Belang (F46-72)
    p.eyes(1, 46, 12, brow=10)
    p.eyes(18, 52, 16, brow=12)
    p.eyes(28, 10, -76, top=0.22, brow=4)     # Menundukkan mata
    p.eyes(36, -82, 34, brow=14)              # Gaze shifts to Belang on left FIRST!
    p.eyes(46, -78, 44, brow=16)
    p.eyes(54, smile=1, brow=18)              # Happy warm squint on gentle pat!
    p.eyes(60, -76, 46, brow=16)
    p.eyes(72, -74, 44, brow=16)

    for t, nod, turn, tilt in [
        (1, 0, 12, 0), (18, -4, 18, 2), (29, 14, 4, -2),
        (39, -6, -18, -4), (48, -4, -20, -6), (56, 2, -20, -6),
        (64, -4, -20, -5), (72, -4, -18, -4),
    ]:
        p.head(t, nod, turn, tilt)

    p.mouth((1, 0.14), (18, 0.34), (29, 0.04), (42, 0.22), (54, 0.46), (72, 0.30))
    # Ears tilt slightly outward during F46-66 to leave extra wide crown space between ears!
    p.ear_wave([(1, 2, 2), (28, -6, -6), (40, 4, 4), (48, -10, -10), (64, -8, -8), (72, 2, 2)], 72)
    p.tail_follow(72, [(1, 8, 4), (24, 6, -6), (42, 14, 10), (56, 18, -10), (72, 12, 4)])


def head_pat_receive_belang(p):
    """Adult Belang (scale=1.32) stands clearly separated at x=-0.38 and reaches .L paw onto Popo's crown (#39)."""
    scale = 1.32
    bx, by, byaw = -0.38, -0.02, 34.0

    for t in range(1, 73):
        p.p_root(t, bx, by, 0.0, scale, 0.0, byaw, 0.0)
        lean_in = _smoothstep((t - 34) / 12.0)
        p.body_at(t, 0.14 * lean_in, -0.04, 6.0 * lean_in, -14.0 * lean_in, 10.0 * lean_in)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

        pat_z = 2.28 - (0.04 * sin(pi * (t - 46) / 10.0) if (46 <= t <= 66) else 0.0)
        if t < 36:
            mix = 0.0
            wrist = (0.14, -0.14, 2.05)
        elif t < 46:
            u = _smoothstep((t - 36) / 10.0)
            mix = u
            wrist = (0.14 + 0.17 * u, -0.14 + 0.06 * u, 2.12 + 0.16 * u)
        elif t <= 66:
            mix = 1.0
            wrist = (0.31, -0.08, pat_z)
        else:
            u = _smoothstep((t - 66) / 6.0)
            mix = 1.0 - 0.5 * u
            wrist = (0.31 - 0.06 * u, -0.10, pat_z + 0.03 + 0.05 * u)

        p.p_paw_world(
            t, ".L", mix, wrist, (0.72, 0.08, -0.68), scale,
            rx_w=bx, ry_w=by, rz_w=0.0, yaw_deg=byaw,
            elbow=(0.34, -0.18, 0.58),
        )

    p.p_arms(1, (18, 4, -8, -14, 0), (18, 4, -8, -14, 0))
    p.p_arms(36, (54, 16, -24, -22, 4), (20, 6, -10, -16, 0))
    p.p_arms(72, (42, 12, -18, -20, 2), (20, 6, -10, -16, 0))
    for t, nod, turn, tilt in [
        (1, 10, 12, 2), (34, 12, 16, 4), (48, 16, 14, 6), (62, 16, 14, 5), (72, 14, 14, 4),
    ]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, 35, -38, brow=10)
    p.p_eyes(36, 42, -44, brow=14)
    p.p_eyes(52, 40, -48, blink=1.0, brow=16)
    p.p_eyes(55, 40, -48, blink=0.0, brow=16)
    p.p_eyes(72, 38, -42, brow=14)
    p.mouth((1, 0.16), (36, 0.30), (52, 0.42), (72, 0.24))
    p.ear_wave([(1, 2, 2), (42, 6, 6), (56, 4, 4), (72, 2, 2)], 72)
    p.tail_follow(72, [(1, 8, -4), (42, 14, 8), (60, 10, -6), (72, 8, 2)])


def door_peek_turns(p, prop):
    """#42 — Mengintip dari pintu secara bergiliran (52f, hinged door opens separately, Popo peeks first then Ido 0.62 below arm!)."""
    # Doorframe fixed at (0, 0, 0); wall is on x > 0.06, doorway opening is on x < 0.
    prop(1, (0.0, 0.0, 0.0))
    prop(52, (0.0, 0.0, 0.0))
    # Separate hinged door_leaf sub-prop pivoted at (0.02, -0.04, 0).
    # Negative Z rotation swings door open toward -Y (toward camera), revealing faces sequentially!
    door = prop.sub("door")
    for t in range(1, 53):
        door(t, (0.02, -0.04, 0.0))
        if t <= 8:
            ang = -10.0 - 12.0 * _smoothstep((t - 1) / 7.0)
        elif t <= 24:
            ang = -22.0 - 30.0 * _smoothstep((t - 8) / 16.0)
        elif t <= 38:
            ang = -52.0 - 16.0 * _smoothstep((t - 24) / 14.0)
        else:
            ang = -68.0
        door.rot(t, (0.0, 0.0, radians(ang)))

    # Popo stands cleanly BEHIND the wall (y=+0.86, wall rear face is y=+0.17 -> zero eye/paw poke-through!)
    # and leans head out left past kusen (F10-20), opening right arm (.R) slightly up for Ido below!
    for t in range(1, 53):
        peek = _smoothstep((t - 6) / 12.0)
        p.root_at(t, 0.62 - 0.34 * peek, 0.86, 0.0, 0.0, -10.0, 0.0)
        p.body_at(t, -0.14 * peek, -0.04, 4.0 * peek, 18.0 * peek, -6.0 * peek)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

    # Keep left arm (.L, behind wall) tucked close so it never pokes through wall; right arm (.R) opens into doorway!
    p.arms(1, (10, 2, -4, -6), (14, 4, -8, -12))
    p.arms(14, (10, 2, -4, -6), (48, 14, -22, -26, 4, "Buka", 0.7))
    p.arms(24, (10, 2, -4, -6), (82, 18, -14, -18, 6, "Buka", 0.85))
    p.arms(52, (10, 2, -4, -6), (80, 16, -14, -18, 6, "Buka", 0.85))

    p.eyes(1, -40, 0, brow=10)
    p.eyes(10, -52, 10, brow=16)    # Popo peeks out curiously!
    p.eyes(22, -20, 8, brow=14)
    p.eyes(32, -32, -38, brow=16)   # Glances down warmly as Ido peeks below arm!
    p.eyes(42, smile=1, brow=18)
    p.eyes(52, -16, 6, brow=14)

    for t, nod, turn, tilt in [
        (1, 0, -6, 0), (14, -4, -14, 14), (24, -2, -10, 16),
        (36, 4, -12, 14), (52, 0, -10, 14),
    ]:
        p.head(t, nod, turn, tilt)
    p.mouth((1, 0.0), (14, 0.30), (28, 0.24), (42, 0.56), (52, 0.34))
    p.ear_wave([(1, 0, 0), (14, 10, 8), (28, 6, 4), (42, 12, 10), (52, 6, 6)], 52)
    p.tail_follow(52, [(1, 8, 0), (16, 16, 12), (34, 14, -10), (52, 10, 4)])


def door_peek_turns_ido(p):
    """Ido (scale=0.62) hides cleanly behind wall (y=+0.68) then peeks out below Popo's arm F26-52 (#42)."""
    scale = 0.62
    for t in range(1, 53):
        peek = 0.0 if t < 22 else _smoothstep((t - 22) / 16.0)
        p.p_root(t, 0.68 - 0.76 * peek, 0.68, 0.0, scale, 0.0, -8.0, 0.0)
        p.body_at(t, -0.10 * peek, -0.03, 6.0 * peek, 14.0 * peek, -6.0 * peek)
        # Small lateral step out during F24-36
        if t < 24:
            p.foot(t, ".L", 0.0, 0.0, 0.0)
            p.foot(t, ".R", 0.0, 0.0, 0.0)
        elif t <= 36:
            u = (t - 24) / 12.0
            p.foot(t, ".L", 0.0, 0.0, 0.0)
            p.foot(t, ".R", 0.0, 0.09 * sin(pi * u), 0.04 * sin(pi * u))
        else:
            p.foot(t, ".L", 0.0, 0.0, 0.0)
            p.foot(t, ".R", 0.0, 0.0, 0.0)
    p.p_arms(1, (16, 4, -8, -12, 0), (16, 4, -8, -12, 0))
    p.p_arms(34, (24, 8, -14, -18, 0), (42, 14, -22, -24, 4))
    p.p_arms(52, (28, 10, -14, -18, 0), (46, 14, -22, -24, 4))
    for t, nod, turn, tilt in [
        (1, 0, 0, 0), (22, 0, -6, 4), (34, -6, -12, 12), (44, -8, -10, 14), (52, -6, -10, 12),
    ]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, -20, 0, brow=10)
    p.p_eyes(28, -32, 14, brow=16)
    p.p_eyes(42, -14, 16, brow=18)
    p.p_eyes(52, -12, 12, brow=16)
    p.mouth((1, 0.0), (26, 0.16), (38, 0.54), (52, 0.42))
    p.ear_wave([(1, 0, 0), (28, 10, 8), (42, 12, 10), (52, 6, 6)], 52)
    p.tail_follow(52, [(1, 8, 0), (30, 18, 14), (44, 16, -10), (52, 12, 4)])


def palms_respond(p, prop):
    """#50 — Menanggapi teman dengan kedua telapak (64f, Popo + Bobol 0.92; slow approach, elbow-first separate!)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(64, (0.0, 0.0, 0.0))

    # Popo at x=-0.62 yaw=+54, Bobol at x=+0.62 yaw=-54 -> clear air gap between heads & all 4 palms within reach!
    for t in range(1, 65):
        meet = _smoothstep((t - 24) / 10.0) * (1.0 - _smoothstep((t - 40) / 10.0))
        p.root_at(t, -0.62, 0.0, 0.0, 0.0, 54.0, 0.0)
        p.body_at(t, 0.0, -0.04 - 0.025 * meet, 12.0 * meet, 0.0, 6.0 * meet)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

        if t < 24:
            mix = 0.0
            elbow_out = 0.24
            wx, wy, wz = -0.22, -0.24, 1.20
        elif t <= 34:
            u = _smoothstep((t - 24) / 10.0)
            mix = u
            elbow_out = 0.28
            wx = -0.22 + 0.16 * u     # Approaches x=-0.06 gently in clear central air!
            wy = -0.24
            wz = 1.18 + 0.06 * u
        elif t <= 40:
            mix = 1.0
            elbow_out = 0.26
            wx, wy, wz = -0.06, -0.24, 1.24
        elif t <= 50:
            u = _smoothstep((t - 40) / 10.0)
            mix = 1.0 - u
            elbow_out = 0.44
            wx = -0.06 - 0.18 * (u * u)
            wy = -0.24 - 0.04 * u
            wz = 1.24 - 0.10 * u
        else:
            mix = 0.0
            elbow_out = 0.26
            wx, wy, wz = -0.24, -0.28, 1.14

        p.touch_world(
            t, ".L", mix, (wx, wy + 0.08, wz + 0.03), (0.86, 0.18, 0.12),
            rx=-0.62, ry=0.0, rz=0.0, yaw_deg=54.0, close=0.12, palm_back=0.11,
            elbow=(elbow_out, -0.16, 0.36 if 40 < t < 50 else 0.48),
        )
        p.touch_world(
            t, ".R", mix, (wx, wy - 0.08, wz - 0.03), (0.86, -0.18, 0.12),
            rx=-0.62, ry=0.0, rz=0.0, yaw_deg=54.0, close=0.12, palm_back=0.11,
            elbow=(-elbow_out, -0.16, 0.36 if 40 < t < 50 else 0.48),
        )

    # FK choreography before F24 & after F50: F1 near chest -> F16 one arm opens -> F54 both open!
    p.arms(1, IN, IN)
    p.arms(16, (58, 18, -22, -24, 4, "Buka", 0.8), IN)
    p.arms(26, (44, 14, -20, -24, 2, "Buka", 0.7), (44, 14, -20, -24, 2, "Buka", 0.7))
    p.arms(48, (48, 22, -26, -34, 4, "Buka", 0.7), (48, 22, -26, -34, 4, "Buka", 0.7))
    p.arms(58, OPEN, OPEN)
    p.arms(64, (42, 12, -14, -18, 2, "Buka", 0.75), (42, 12, -14, -18, 2, "Buka", 0.75))

    # Gaze drops to palm meeting point BEFORE palms touch (F26 gaze -> F29 head)!
    p.eyes(1, 40, 6, brow=10)
    p.eyes(16, 48, 8, brow=14)
    p.eyes(26, 28, -52, brow=14)     # Eyes look down at meeting hands!
    p.eyes(38, 22, -56, brow=16)
    p.eyes(46, 36, -12, brow=14)     # Gaze rises back to Bobol as arms separate
    p.eyes(54, smile=1, brow=16)
    p.eyes(64, 42, 6, brow=14)

    for t, nod, turn, tilt in [
        (1, 0, 10, 0), (16, -4, 14, 3), (29, 14, 6, 2),
        (38, 16, 4, 3), (48, 4, 10, -2), (58, -4, 14, 2), (64, -2, 12, 0),
    ]:
        p.head(t, nod, turn, tilt)
    p.mouth((1, 0.14), (16, 0.42), (34, 0.20), (48, 0.48), (64, 0.30))
    p.ear_wave([(1, 2, 2), (16, 8, 8), (36, -6, -6), (52, 10, 10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 8, 4), (18, 14, -10), (36, 18, 12), (52, 14, -10), (64, 10, 4)])


def palms_respond_bobol(p):
    """Bobol (scale=0.92) mirrors palm meeting gently with Popo then separates elbows-first (#50)."""
    scale = 0.92
    bx, by, byaw = 0.62, 0.0, -54.0
    for t in range(1, 65):
        meet = _smoothstep((t - 24) / 10.0) * (1.0 - _smoothstep((t - 40) / 10.0))
        p.p_root(t, bx, by, 0.0, scale, 0.0, byaw, 0.0)
        p.body_at(t, 0.0, -0.04 - 0.025 * meet, 12.0 * meet, 0.0, -6.0 * meet)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

        if t < 24:
            mix = 0.0
            elbow_out = 0.24
            wx, wy, wz = 0.22, -0.24, 1.20
        elif t <= 34:
            u = _smoothstep((t - 24) / 10.0)
            mix = u
            elbow_out = 0.28
            wx = 0.22 - 0.16 * u
            wy = -0.24
            wz = 1.18 + 0.06 * u
        elif t <= 40:
            mix = 1.0
            elbow_out = 0.26
            wx, wy, wz = 0.06, -0.24, 1.24
        elif t <= 50:
            u = _smoothstep((t - 40) / 10.0)
            mix = 1.0 - u
            elbow_out = 0.44
            wx = 0.06 + 0.18 * (u * u)
            wy = -0.24 - 0.04 * u
            wz = 1.24 - 0.10 * u
        else:
            mix = 0.0
            elbow_out = 0.26
            wx, wy, wz = 0.24, -0.28, 1.14

        p.p_paw_world(
            t, ".R", mix, (wx + 0.10, wy + 0.08, wz + 0.03), (-0.86, 0.18, 0.12), scale,
            rx_w=bx, ry_w=by, rz_w=0.0, yaw_deg=byaw,
            elbow=(-elbow_out, -0.16, 0.36 if 40 < t < 50 else 0.48),
        )
        p.p_paw_world(
            t, ".L", mix, (wx + 0.10, wy - 0.08, wz - 0.03), (-0.86, -0.18, 0.12), scale,
            rx_w=bx, ry_w=by, rz_w=0.0, yaw_deg=byaw,
            elbow=(elbow_out, -0.16, 0.36 if 40 < t < 50 else 0.48),
        )

    p.p_arms(1, (16, 4, -10, -16, 0), (16, 4, -10, -16, 0))
    p.p_arms(22, (42, 12, -18, -22, 2), (42, 12, -18, -22, 2))
    p.p_arms(56, (66, 20, -14, -18, 4), (66, 20, -14, -18, 4))
    p.p_arms(64, (40, 12, -14, -18, 2), (40, 12, -14, -18, 2))
    for t, nod, turn, tilt in [
        (1, 0, -10, 0), (18, -2, -14, -2), (29, 14, -6, -2),
        (38, 16, -4, -3), (48, 4, -10, 2), (58, -4, -14, -2), (64, -2, -12, 0),
    ]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, -40, 6, brow=10)
    p.p_eyes(26, -28, -52, brow=14)
    p.p_eyes(38, -22, -56, brow=16)
    p.p_eyes(52, -38, 4, blink=1.0, brow=16)
    p.p_eyes(55, -38, 6, blink=0.0, brow=14)
    p.p_eyes(64, -42, 6, brow=12)
    p.mouth((1, 0.14), (20, 0.36), (36, 0.22), (50, 0.50), (64, 0.28))
    p.ear_wave([(1, 2, 2), (20, 6, 6), (36, -6, -6), (52, 10, 10), (64, 4, 4)], 64)
    p.tail_follow(64, [(1, 8, -4), (20, 14, 10), (36, 18, -12), (52, 14, 10), (64, 10, -4)])


def let_runner_pass(p, prop):
    """#58 — Membiarkan pelari lewat lalu diam (60f, Popo holds steady hip height as Ido 0.78 sprints past ball, then pulls arms to sides & half-lids)."""
    R = 0.349 * 0.95  # 0.3315
    prop(1, (0.0, -0.26, R))
    prop(60, (0.0, -0.26, R))

    # Popo stands at (0.0, +0.34, 0.0) keeping Hips height rock-steady while Ido runs across y=-0.76!
    for t in range(1, 61):
        # Lean gently forward early F1-26, then straighten calm F32-44 and stay completely still F46-60!
        lean_f = 12.0 * (1.0 - _smoothstep((t - 26) / 14.0))
        p.root_at(t, 0.0, 0.34, 0.0, 0.0, 0.0, 0.0)
        p.body_at(t, 0.0, -0.045, lean_f, 0.0, 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

    # Hands in front near ball F1-32 -> pull arms cleanly to sides F38-46 -> calm still at sides F46-60!
    p.arms(1, (36, 12, -26, -24, 0, "Buka", 0.65), (36, 12, -26, -24, 0, "Buka", 0.65))
    p.arms(26, (34, 10, -24, -22, 0, "Buka", 0.55), (34, 10, -24, -22, 0, "Buka", 0.55))
    p.arms(36, (22, 6, -16, -16, 0, "Buka", 0.30), (22, 6, -16, -16, 0, "Buka", 0.30))
    p.arms(44, (10, 2, -4, -6), (10, 2, -4, -6))
    p.arms(60, (10, 2, -4, -6), (10, 2, -4, -6))

    # Gaze tracks runner from left (-X) across front to right (+X), then AFTER body is calm:
    # F44 eyes closed -> F52 half-lids (Kelopak Atas=0.46) -> F60 calm steady gaze!
    p.eyes(1, -68, -28, brow=10)
    p.eyes(16, -24, -46, brow=12)
    p.eyes(24, 18, -52, brow=10)
    p.eyes(34, 62, -32, brow=6)
    p.eyes(42, 24, -22, top=0.92, brow=0)     # Eyes close softly once arms at sides
    p.eyes(46, 20, -20, top=0.92, brow=0)
    p.eyes(52, 18, -18, top=0.46, brow=2)     # Half-eyelids ("kelopak setengah")!
    p.eyes(60, 18, -16, top=0.42, brow=2)     # Holding calm gaze!

    for t, nod, turn, tilt in [
        (1, 10, -22, -2), (18, 16, -8, 0), (28, 14, 14, 2),
        (38, 6, 20, 0), (46, 4, 10, 0), (60, 4, 8, 0),
    ]:
        p.head(t, nod, turn, tilt)
    p.mouth((1, 0.16), (20, 0.24), (36, 0.08), (46, 0.0), (60, 0.0))
    p.ear_wave([(1, 4, 4), (22, -6, -6), (38, -2, -2), (50, -4, -4), (60, -4, -4)], 60)
    p.tail_follow(60, [(1, 10, -8), (24, 12, 10), (40, 4, -4), (60, 2, 0)])


def let_runner_pass_ido(p):
    """Ido (scale=0.78) sprints swiftly across in front of Popo and the ball from -X to +X (#58)."""
    scale = 0.78

    def s_fn(t):
        if t <= 6:
            return 0.0
        u = (t - 6) / 34.0
        return 5.4 * min(1.0, u)

    p.p_walk_world(
        1, 60, s_fn, scale, x0_w=-2.65, y0_w=-0.76, yaw_deg=90.0,
        step_len=5, stance=3, lift_h=0.18, lean_fwd=16.0, arm_amp=46.0,
        plant_before=6, plant_after=42,
        head_fn=lambda t: (-8, 0, 2),
        eye_fn=lambda t: p.p_eyes(t, 45, 10, brow=14) if t in (1, 18, 36, 60) else None,
        mouth_fn=lambda t: 0.45 if 8 <= t <= 38 else 0.15,
    )


def hug_two_stairs(p, prop):
    """#61 — Merangkul dua anak di tangga (56f, Popo + Ido 0.62 + Bobol 0.62 on pastel stairs!)."""
    # Stairs prop at (0, 0, 0): middle step top z=0.36, y in [0.08..0.56], width x in [-0.89..+0.89].
    prop(1, (0.0, 0.0, 0.0))
    prop(56, (0.0, 0.0, 0.0))

    ido_scale = 0.62
    bobol_scale = 0.62
    step_z = 0.36
    step_y = 0.30

    for t in range(1, 57):
        # Children draw slightly closer during F16-28 from x=±0.66 to x=±0.58 on the step
        draw = _smoothstep((t - 16) / 12.0)
        # Popo crouches slightly & softens chest after contact F28 so heads NEVER collide!
        crouch = _smoothstep((t - 16) / 12.0)
        soften = _smoothstep((t - 26) / 12.0)
        p.root_at(t, 0.0, step_y, step_z, 0.0, 0.0, 0.0)
        p.body_at(t, 0.0, -0.04 - 0.18 * crouch, 6.0 * crouch + 6.0 * soften, 0.0, 0.0)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

        # Separate shoulder target for each hand!
        ido_x = 0.72 - 0.07 * draw
        bobol_x = -0.72 + 0.07 * draw
        ido_sh = partner_world_point(ido_scale, (ido_x, step_y - 0.02, step_z), 0.0, -14.0 * draw, 0.0, (0.32, 0.04, 1.48))
        bobol_sh = partner_world_point(bobol_scale, (bobol_x, step_y - 0.02, step_z), 0.0, 14.0 * draw, 0.0, (-0.32, 0.04, 1.48))

        mix = 0.0 if t < 18 else (1.0 if t >= 26 else _smoothstep((t - 18) / 8.0))
        p.touch_world(
            t, ".L", mix, ido_sh, (0.48, -0.24, -0.84),
            rx=0.0, ry=step_y, rz=step_z, yaw_deg=0.0,
            close=0.45, palm_back=0.10,
            elbow=(0.42, 0.12, 0.56),
        )
        p.touch_world(
            t, ".R", mix, bobol_sh, (-0.48, -0.24, -0.84),
            rx=0.0, ry=step_y, rz=step_z, yaw_deg=0.0,
            close=0.45, palm_back=0.10,
            elbow=(-0.42, 0.12, 0.56),
        )

    # Open elbows WIDE at F14 before closing into hug at F26!
    p.arms(1, (18, 4, -8, -12), (18, 4, -8, -12))
    p.arms(14, OPEN, OPEN)
    p.arms(24, (58, 16, -24, -26, 4, "Buka", 0.7), (58, 16, -24, -26, 4, "Buka", 0.7))
    p.arms(56, (54, 16, -24, -26, 4, "Buka", 0.7), (54, 16, -24, -26, 4, "Buka", 0.7))

    # Glance left & right -> open arms -> contact F26 -> lower head warmly in gap F34 -> hold hug F56!
    p.eyes(1, 0, 0, brow=10)
    p.eyes(7, 68, -28, brow=14)
    p.eyes(13, -68, -28, brow=14)
    p.eyes(22, 0, -48, brow=16)
    p.eyes(30, smile=1, brow=18)
    p.eyes(56, smile=1, brow=18)

    for t, nod, turn, tilt in [
        (1, 0, 0, 0), (9, 6, 16, 4), (15, 6, -16, -4),
        (24, 10, 0, 0), (34, 18, 0, 2), (46, 16, 0, 0), (56, 16, 0, 0),
    ]:
        p.head(t, nod, turn, tilt)
    p.mouth((1, 0.14), (14, 0.44), (26, 0.58), (38, 0.46), (56, 0.36))
    p.ear_wave([(1, 4, 4), (15, 10, 10), (28, -6, -6), (42, 6, 6), (56, 4, 4)], 56)
    p.tail_follow(56, [(1, 10, 0), (15, 18, -12), (28, 12, 12), (44, 14, -8), (56, 10, 0)])


def hug_two_stairs_ido(p):
    """Ido (scale=0.62) stands on middle stair to Popo's left (+X) and leans warmly into the hug (#61)."""
    scale = 0.62
    step_z, step_y = 0.36, 0.28
    for t in range(1, 57):
        draw = _smoothstep((t - 16) / 12.0)
        x = 0.72 - 0.07 * draw
        p.p_root(t, x, step_y, step_z, scale, 0.0, -14.0 * draw, 0.0)
        # Gentle inward lean toward Popo (lean > 0 tilts toward -X) without head collision!
        p.body_at(t, 0.0, -0.035, 3.0 * draw, 7.0 * draw, -4.0 * draw)
        # Small inward step F16-24 so feet stay planted cleanly on step!
        if 16 < t < 24:
            u = (t - 16) / 8.0
            p.foot(t, ".L", 0.0, 0.07 * sin(pi * u), 0.0)
            p.foot(t, ".R", 0.0, 0.0, 0.0)
        else:
            p.foot(t, ".L", 0.0, 0.0, 0.0)
            p.foot(t, ".R", 0.0, 0.0, 0.0)
    p.p_arms(1, (16, 4, -8, -12, 0), (16, 4, -8, -12, 0))
    p.p_arms(28, (26, 8, -16, -24, 2), (46, 16, -26, -34, 4))
    p.p_arms(56, (26, 8, -16, -24, 2), (46, 16, -26, -34, 4))
    for t, nod, turn, tilt in [(1, 0, 0, 0), (12, -8, -22, 4), (28, -4, -14, 10), (56, -4, -12, 10)]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, -24, 18, brow=10)
    p.p_eyes(16, -42, 30, brow=14)
    p.p_eyes(30, -20, 20, blink=1.0, brow=16)
    p.p_eyes(56, -20, 20, blink=1.0, brow=16)
    p.mouth((1, 0.16), (26, 0.50), (56, 0.36))
    p.ear_wave([(1, 4, 4), (28, 8, 8), (56, 4, 4)], 56)
    p.tail_follow(56, [(1, 10, 6), (28, 18, -12), (56, 14, 6)])


def hug_two_stairs_bobol(p):
    """Bobol (scale=0.62) stands on middle stair to Popo's right (-X) and leans warmly into the hug (#61)."""
    scale = 0.62
    step_z, step_y = 0.36, 0.28
    for t in range(1, 57):
        draw = _smoothstep((t - 16) / 12.0)
        x = -0.72 + 0.07 * draw
        p.p_root(t, x, step_y, step_z, scale, 0.0, 14.0 * draw, 0.0)
        p.body_at(t, 0.0, -0.035, 3.0 * draw, -7.0 * draw, 4.0 * draw)
        if 16 < t < 24:
            u = (t - 16) / 8.0
            p.foot(t, ".L", 0.0, 0.0, 0.0)
            p.foot(t, ".R", 0.0, 0.07 * sin(pi * u), 0.0)
        else:
            p.foot(t, ".L", 0.0, 0.0, 0.0)
            p.foot(t, ".R", 0.0, 0.0, 0.0)
    p.p_arms(1, (16, 4, -8, -12, 0), (16, 4, -8, -12, 0))
    p.p_arms(28, (46, 16, -26, -34, 4), (26, 8, -16, -24, 2))
    p.p_arms(56, (46, 16, -26, -34, 4), (26, 8, -16, -24, 2))
    for t, nod, turn, tilt in [(1, 0, 0, 0), (12, -8, 22, -4), (28, -4, 14, -10), (56, -4, 12, -10)]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, 24, 18, brow=10)
    p.p_eyes(16, 42, 30, brow=14)
    p.p_eyes(30, 20, 20, blink=1.0, brow=16)
    p.p_eyes(56, 20, 20, blink=1.0, brow=16)
    p.mouth((1, 0.16), (26, 0.50), (56, 0.36))
    p.ear_wave([(1, 4, 4), (28, 8, 8), (56, 4, 4)], 56)
    p.tail_follow(56, [(1, 10, -6), (28, 18, 12), (56, 14, -6)])


def join_group_huddle(p, prop):
    """#62 — Masuk ke kelompok dan merapat (56f, Popo walks in, stops feet BEFORE reaching, then hugs Bobol 0.90 + Ido 0.78!)."""
    prop(1, (0.0, 0.0, 0.0))
    prop(56, (0.0, 0.0, 0.0))

    # Clean 3-character group spacing: Bobol at x=+0.10, Ido at x=+0.96 -> open space on left (-X)!
    # Phase 1 (F1-24): Popo walks in from x=-2.15 to x=-0.84 and PLANTS FEET at F24!
    def s_fn(t):
        if t >= 24:
            return 1.31
        return 1.31 * _smoothstep((t - 1) / 23.0)

    p.walk_track(
        1, 24, s_fn, x0=-2.15, y0=0.04, yaw_deg=90.0,
        step_len=7, lift_h=0.12, lean_fwd=8.0, arm_amp=26.0,
        plant_after=23,
        head_fn=lambda t: (-3, 0, 2),
        eye_fn=lambda t: p.eyes(t, 45, 8, brow=14) if t in (1, 12, 22) else None,
        mouth_fn=lambda t: 0.32,
    )

    # Phase 2 (F25-56): Feet STAY PLANTED at (-0.84, 0.04)! Popo pivots chest gently toward group & camera,
    # extends arms AFTER feet stop (F28->36), and touches Bobol's near shoulder (.R) cleanly with ZERO cheek clip!
    bobol_sh = partner_world_point(0.90, (0.10, 0.08, 0.0), 0.0, 8.0, 0.0, (-0.38, 0.02, 1.48))
    bobol_front = partner_world_point(0.90, (0.10, 0.08, 0.0), 0.0, 8.0, 0.0, (-0.42, -0.18, 1.18))

    for t in range(25, 57):
        u_turn = _smoothstep((t - 25) / 10.0)
        u_hug = _smoothstep((t - 30) / 12.0)
        yaw = 90.0 - 54.0 * u_turn
        p.root_at(t, -0.84, 0.04, 0.0, 0.0, yaw, 0.0)
        p.body_at(t, 0.02 * u_hug, -0.05 - 0.03 * u_hug, 6.0 * u_hug, -7.0 * u_hug, 6.0 * u_hug)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)

        mix = 0.0 if t < 27 else (1.0 if t >= 36 else _smoothstep((t - 27) / 9.0))
        p.touch_world(
            t, ".L", mix, bobol_sh, (0.72, 0.24, -0.58),
            rx=-0.84, ry=0.04, rz=0.0, yaw_deg=yaw,
            close=0.45, palm_back=0.10,
            elbow=(0.34, 0.22, 0.56),
        )
        # Keep outer right arm (.R) in natural warm FK gesture instead of stretching across Popo's chest!
        p.key(t, "IK_Hand.R", "IK", 0.0)

    p.arms(26, OPEN, OPEN)
    p.arms(38, (54, 16, -24, -26, 4, "Buka", 0.7), (46, 14, -22, -24, 4, "Buka", 0.65))
    p.arms(56, (54, 16, -24, -26, 4, "Buka", 0.7), (46, 14, -22, -24, 4, "Buka", 0.65))

    p.eyes(26, 62, 10, brow=16)
    p.eyes(36, 48, 8, brow=18)
    p.eyes(42, smile=1, brow=18)
    p.eyes(56, smile=1, brow=18)

    for t, nod, turn, tilt in [(26, -2, 14, 2), (36, 4, 18, -6), (48, 6, 16, -8), (56, 6, 16, -8)]:
        p.head(t, nod, turn, tilt)
    p.mouth((26, 0.44), (38, 0.62), (56, 0.40))
    p.ear_wave([(26, 8, 8), (38, -4, -4), (56, 4, 4)], 56)
    p.tail_follow(56, [(26, 16, -12), (38, 12, 10), (56, 10, 0)])


def join_group_huddle_bobol(p):
    """Bobol (scale=0.90) stands center of group without sliding, welcoming Popo into the huddle (#62)."""
    scale = 0.90
    for t in range(1, 57):
        hug = _smoothstep((t - 30) / 12.0)
        p.p_root(t, 0.10, 0.08, 0.0, scale, 0.0, 8.0, 0.0)
        p.body_at(t, 0.0, -0.04, 4.0 * hug, 4.0 * hug, -4.0 * hug)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)
    p.p_arms(1, (18, 4, -8, -12, 0), (18, 4, -8, -12, 0))
    p.p_arms(24, (24, 6, -12, -16, 2), (48, 16, -20, -24, 4))
    p.p_arms(38, (54, 18, -22, -26, 4), (56, 18, -22, -26, 4))
    p.p_arms(56, (54, 18, -22, -26, 4), (56, 18, -22, -26, 4))
    for t, nod, turn, tilt in [(1, 0, -20, 0), (20, -4, -26, 4), (36, 4, -10, 6), (56, 4, -8, 6)]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, -68, 8, brow=12)
    p.p_eyes(22, -54, 10, brow=16)
    p.p_eyes(40, -20, 6, blink=1.0, brow=18)
    p.p_eyes(56, -20, 6, blink=1.0, brow=18)
    p.mouth((1, 0.22), (24, 0.50), (42, 0.56), (56, 0.36))
    p.ear_wave([(1, 4, 4), (24, 10, 10), (42, 6, 6), (56, 4, 4)], 56)
    p.tail_follow(56, [(1, 10, 6), (26, 18, -10), (44, 14, 8), (56, 10, 2)])


def join_group_huddle_ido(p):
    """Ido (scale=0.78) stands on the right side of the group and leans gently inward at F32-56 (#62)."""
    scale = 0.78
    for t in range(1, 57):
        hug = _smoothstep((t - 32) / 12.0)
        p.p_root(t, 0.96, 0.06, 0.0, scale, 0.0, -18.0, 0.0)
        p.body_at(t, 0.0, -0.035, 3.0 * hug, 8.0 * hug, -6.0 * hug)
        p.foot(t, ".L", 0.0, 0.0, 0.0)
        p.foot(t, ".R", 0.0, 0.0, 0.0)
    p.p_arms(1, (16, 4, -8, -12, 0), (16, 4, -8, -12, 0))
    p.p_arms(26, (20, 6, -10, -14, 0), (46, 16, -24, -26, 4))
    p.p_arms(40, (26, 8, -14, -18, 2), (56, 18, -26, -30, 4))
    p.p_arms(56, (26, 8, -14, -18, 2), (56, 18, -26, -30, 4))
    for t, nod, turn, tilt in [(1, 0, -18, 0), (22, -4, -24, 4), (38, 2, -14, 8), (56, 2, -12, 8)]:
        p.head(t, nod, turn, tilt)
    p.p_eyes(1, -60, 12, brow=12)
    p.p_eyes(24, -48, 14, brow=16)
    p.p_eyes(42, -24, 10, blink=1.0, brow=18)
    p.p_eyes(56, -24, 10, blink=1.0, brow=18)
    p.mouth((1, 0.18), (26, 0.44), (44, 0.52), (56, 0.34))
    p.ear_wave([(1, 4, 4), (26, 10, 10), (44, 6, 6), (56, 4, 4)], 56)
    p.tail_follow(56, [(1, 10, -6), (28, 18, 12), (46, 14, -8), (56, 10, -2)])


# ============================================================================
# SHOT REGISTRY, PARTNERS, PROPS, CAMERAS & CONTACT CHECK METADATA
# ============================================================================

SHOTS = [
    # Group A: Angkat & Gendong (4)
    (carry_to_prone,       "Dari gendongan tegak ke tengkurap",    64, [3],  [1, 16, 32, 42, 50, 60]),
    (swing_child,          "Mengayun anak dengan dua tangan",      64, [4],  [1, 18, 30, 36, 48, 60]),
    (lift_from_ball,       "Angkat dari bola lalu baringkan lagi", 60, [4],  [1, 20, 30, 40, 48, 58]),
    (chair_to_hug,         "Dari kursi ke pelukan sebelum layang", 48, [64], [1, 8, 20, 28, 36, 46]),
    # Group B: Interaksi Sosial & Reaksi Bersama (10)
    (eye_level_talk,       "Menemani anak sejajar mata",           64, [21], [1, 16, 32, 44, 54, 62]),
    (wait_left_behind,     "Menunggu saat ditinggal",              64, [32], [1, 14, 24, 36, 48, 62]),
    (laugh_together,       "Tertawa bersahutan",                   64, [35], [1, 16, 24, 36, 46, 60]),
    (kneel_touch_shoulder, "Berlutut dan menyentuh bahu anak",     72, [36], [1, 16, 28, 40, 56, 70]),
    (head_pat_receive,     "Menerima sentuhan di kepala",          72, [39], [1, 18, 29, 40, 54, 68]),
    (door_peek_turns,      "Mengintip dari pintu bergiliran",      52, [42], [1, 14, 22, 32, 42, 50]),
    (palms_respond,        "Menanggapi teman dengan dua telapak",  64, [50], [1, 16, 28, 38, 48, 60]),
    (let_runner_pass,      "Membiarkan pelari lewat lalu diam",    60, [58], [1, 16, 24, 36, 46, 56]),
    (hug_two_stairs,       "Merangkul dua anak di tangga",         56, [61], [1, 10, 16, 26, 36, 52]),
    (join_group_huddle,    "Masuk ke kelompok dan merapat",        56, [62], [1, 12, 24, 32, 42, 54]),
]

# Partner specs per shot: dict[fn] -> list of (partner_key, scale, anim_fn, is_airborne)
# partner_key in ("ido", "bobol", "belang")
PARTNERS = {
    carry_to_prone:       [("ido",    0.48, carry_to_prone_ido,       True)],
    swing_child:          [("ido",    0.48, swing_child_ido,          True)],
    lift_from_ball:       [("ido",    0.48, lift_from_ball_ido,       True)],
    chair_to_hug:         [("ido",    0.48, chair_to_hug_ido,         True)],
    eye_level_talk:       [("ido",    0.76, eye_level_talk_ido,       False)],
    wait_left_behind:     [("belang", 1.16, wait_left_behind_belang,  False)],
    laugh_together:       [("bobol",  0.92, laugh_together_bobol,     False)],
    kneel_touch_shoulder: [("ido",    0.68, kneel_touch_shoulder_ido, False)],
    head_pat_receive:     [("belang", 1.32, head_pat_receive_belang,  False)],
    door_peek_turns:      [("ido",    0.62, door_peek_turns_ido,      False)],
    palms_respond:        [("bobol",  0.92, palms_respond_bobol,      False)],
    let_runner_pass:      [("ido",    0.78, let_runner_pass_ido,      False)],
    hug_two_stairs:       [("ido",    0.62, hug_two_stairs_ido,       False),
                           ("bobol",  0.62, hug_two_stairs_bobol,     False)],
    join_group_huddle:    [("bobol",  0.90, join_group_huddle_bobol,  False),
                           ("ido",    0.78, join_group_huddle_ido,    False)],
}

# Primary prop per shot: (kind, scale, has_shadow)
PROPS = {
    carry_to_prone:       ("ball",      1.35, True),
    swing_child:          ("ball",      1.35, True),
    lift_from_ball:       ("ball",      1.35, True),
    chair_to_hug:         ("chair",     1.00, False),
    eye_level_talk:       ("rug",       1.00, False),
    wait_left_behind:     ("rug",       1.00, False),
    laugh_together:       ("rug",       1.00, False),
    kneel_touch_shoulder: ("rug",       1.00, False),
    head_pat_receive:     ("rug",       1.00, False),
    door_peek_turns:      ("doorframe", 1.00, False),
    palms_respond:        ("rug",       1.00, False),
    let_runner_pass:      ("ball",      0.95, True),
    hug_two_stairs:       ("stairs",    1.00, False),
    join_group_huddle:    ("rug",       1.00, False),
}

EXTRA_PROPS = {
    door_peek_turns: [("door", "door_leaf", 1.00, False)],
}

# Per-action camera specification: (azimuth_deg, cam_z, ortho_scale, look_x, look_y, look_z)
CAMERAS = {
    carry_to_prone:       (58,  2.05, 4.10,  0.00, -0.02, 1.25),
    swing_child:          (60,  2.05, 4.20,  0.00, -0.05, 1.25),
    lift_from_ball:       (56,  2.05, 4.15,  0.00, -0.02, 1.25),
    chair_to_hug:         (-18, 2.05, 4.25, -0.22, -0.04, 1.26),
    eye_level_talk:       (12,  1.80, 4.25,  0.00,  0.00, 1.08),
    wait_left_behind:     (10,  2.15, 5.10,  0.05,  0.05, 1.38),
    laugh_together:       (8,   2.05, 4.40,  0.00,  0.00, 1.32),
    kneel_touch_shoulder: (14,  1.85, 4.10,  0.00,  0.00, 1.08),
    head_pat_receive:     (10,  2.20, 4.65,  0.00,  0.00, 1.50),
    door_peek_turns:      (12,  2.10, 4.45, -0.05,  0.10, 1.48),
    palms_respond:        (12,  2.00, 4.40,  0.00, -0.08, 1.26),
    let_runner_pass:      (14,  2.05, 5.10,  0.00, -0.10, 1.28),
    hug_two_stairs:       (12,  2.25, 4.65,  0.00,  0.22, 1.56),
    join_group_huddle:    (12,  2.15, 5.20, -0.05,  0.05, 1.34),
}
