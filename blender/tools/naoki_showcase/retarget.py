"""Resample Halo FK, transfer directions and solve human contacts in sheet space."""

from mathutils import Quaternion, Vector
from math import pi, sin
import numpy as np

from asset import Source, SHARED, UNIT
from model import SIDES

V = Vector
UP = V((0, 1, 0))
DOWN = -UP
FORWARD = V((0, 0, 1))
IDENTITY = Quaternion()


def rotation(v):
    return Quaternion((v[3], *v[:3])).normalized()


def sample(source, animation):
    nodes = source.doc["nodes"]
    tracks = {}
    for c in animation["channels"]:
        sampler = animation["samplers"][c["sampler"]]
        target = c["target"]
        key = (nodes[target["node"]]["name"], target["path"])
        tracks[key] = source.read(sampler["output"])
    count = max(map(len, tracks.values()))
    assert set(map(len, tracks.values())) <= {2, count}
    times = max((source.read(s["input"]) for s in animation["samplers"]), key=len).flatten()
    for i in range(count):
        pos, rot = {}, {}

        def walk(j, parent=None):
            k = nodes[j]["name"]

            def get(path):
                vs = tracks[k, path]
                return vs[i if len(vs) > 2 else 0]

            q = rot.get(parent, IDENTITY)
            pos[k] = pos.get(parent, V()) + q @ V(get("translation"))
            rot[k] = q @ rotation(get("rotation"))
            for child in nodes[j].get("children", []):
                walk(child, k)

        walk(source.doc["skins"][0]["joints"][0])
        yield float(times[i]), pos, rot


def clamp(u):
    return max(0, min(1, u))


def smooth(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def aim(base, axis, direction):
    return (base @ axis).rotation_difference(direction.normalized()) @ base


def solve(start, target, pole, a, b):
    """Law of cosines with an explicit bend plane and no bone stretching."""
    direction = target - start
    d = max(abs(a - b) + 12, min(direction.length, a + b - 0.1))
    direction.normalize()
    along = (a * a - b * b + d * d) / (2 * d)
    normal = pole - direction * pole.dot(direction)
    joint = start + direction * along + normal.normalized() * (a * a - along * along) ** 0.5
    return joint - start, start + direction * d - joint


def transfer(name, u, p, q, center, dance):
    action = name.removeprefix("AN_Popo_")
    root = q["Root"]
    chest = q["Chest"]
    hip = q["Hips"]
    forward = root @ FORWARD
    low = smooth((0.82 - (p["Head"] - p["Hips"]).y) / 0.65)
    crawl = (
        low
        if action in ("walk_to_crawl", "crawl_to_stand", "feline", "wake", "stretch", "pounce", "wash")
        else 0
    )
    prone = low if action in ("prone_follow_ball", "prone_land", "bed_glide") else 0
    peak = smooth((u - 0.18) / 0.16) * smooth((0.83 - u) / 0.16)
    # Separate a moving crawl from a held knee pose, a yawn and a two-handed dive.
    kneel = 0
    if action == "wash":
        crawl = kneel = 1
    if action == "stretch":
        kneel = peak
    if action == "wake":
        prone = 1 - smooth((u - 0.36) / 0.49)
        crawl = 1 - prone
    if action == "feline":
        prone = smooth((u - 0.73) / 0.18)
        kneel = smooth((u - 0.23) / 0.2) * (1 - prone)
        crawl = 1 - prone
    # Redirect the cat's horizontal spine into a child's supported kneel.
    pitch = 1.29 - kneel * 1.25
    chest = chest.slerp(root @ Quaternion((1, 0, 0), pitch), crawl)
    hip = hip.slerp(root @ Quaternion((1, 0, 0), 1.17 - kneel * 1.13), crawl)
    hip = hip.slerp(root @ Quaternion((1, 0, 0), 1.40), prone)
    spine = q["Spine"].slerp(hip.slerp(chest, 0.56), max(crawl, prone))
    head = root.slerp(q["Head"], 0.52 if name.startswith("EX_") else 0.84)
    if action in ("table_peek", "cheek_talk", "ball_bounce_duo"):
        # Source leans on a tabletop/ball. A barefoot child crouches or tilts
        # sideways with a smaller bend, preserving the original timing.
        hip = root.slerp(hip, 0.28)
        spine = root.slerp(spine, 0.31)
        chest = root.slerp(chest, 0.34)
        head = root.slerp(head, 0.33)
        if action == "cheek_talk":
            head = head @ Quaternion((0, 0, 1), 0.32)
    neck = chest.slerp(head, 0.44)
    rotations = dict(Root=root, Hips=hip, Spine=spine, Chest=chest, Neck=neck, Head=head)
    # Strip partner/set offsets. Preserve travel and jumps, keeping a solo subject on stage.
    root_pos = (p["Root"] - center) * 315
    root_pos.x *= 0.70
    if action == "air_float":
        root_pos.y += 120
    h = (p["Hips"] - p["Root"]) * (420 if dance else 350)
    h.y = (h.y - 218) + 250 if dance else (h.y - 248) * 1.05 + 239
    h.y = (1 - crawl) * h.y + crawl * 151
    h.y = (1 - prone) * h.y + prone * 114
    shoulder_center = hip @ (UP * 68) + spine @ (UP * 88) + chest @ (UP * 48)
    support = []
    running = action in (
        "run_chase",
        "run_to_cam",
        "run_front_read",
        "start_sprint",
        "hallway_duo",
        "delayed_chase",
    )
    for sign, side in SIDES:
        thigh, shin, foot, upper, lower, hand = [
            k + side for k in ("Thigh", "Shin", "Foot", "UpperArm", "Forearm", "Hand")
        ]
        out = root @ V((sign, 0, 0))
        socket = hip @ V((sign * 71, 0, 0))
        heel = (p[foot] - p["Hips"]) * (460 if dance else 373)
        heel -= out * (60 if dance else 22)
        heel.y = (p[foot].y - p["Root"].y - (0.091 if dance else 0.21)) * (435 if dance else 350) + 45 - h.y
        step = sin(u * 6 * pi) * sign if action in ("walk_to_crawl", "crawl_to_stand", "feline") else 0
        stride = (p[foot] - p["Hips"]).dot(forward)
        if running:
            heel += forward * (stride * 145)
        if prone:
            heel = heel.lerp(out * 84 - forward * 193 - UP * 54, prone)
        a, b = solve(socket, heel, forward + out * 0.18, 109, 100)
        if crawl:
            # Knee and instep both support the kneel. Avoid a forced feline toe plant.
            reach = step * 29 + 30 * kneel
            a = a.lerp(forward * reach + DOWN * (109**2 - reach**2) ** 0.5, crawl).normalized() * 109
            b = b.lerp(-forward * 98 + UP * 19, crawl).normalized() * 100
        rotations[thigh] = aim(root, DOWN, a)
        rotations[shin] = aim(root, DOWN, b)
        foot_dir = q[foot] @ UP
        foot_rot = aim(root, FORWARD, foot_dir)
        foot_rot = foot_rot.slerp(root @ Quaternion((1, 0, 0), 2.99), min(1, crawl + prone))
        rotations[foot] = foot_rot
        # Measure both heel and toes before planting. Includes shin/knee contact.
        ankle = socket + a + b
        support.extend([(socket + a).y - 49, ankle.y - 45])
        for z in (-38, 30, 98):
            support.append((ankle + foot_rot @ V((0, -44, z))).y)
        # Shoulder and upper arm have different rest axes on Popo and Naoki.
        shoulder = shoulder_center + chest @ V((131 * sign, 0, 0))
        rotations["Shoulder" + side] = chest
        target = (p[hand] - p[upper]) * 352
        elbow = (p[lower] - p[upper]) * 352
        target += out * max(0, 36 - target.dot(out)) * clamp(-target.y / 180)
        target += forward * max(0, 64 - target.dot(forward)) * clamp(-target.dot(out) / 85)
        palm_dir = (p[hand] - p[lower]).normalized()
        if running:
            # Pump the arm opposite the leading leg. Delay the drive during the start hold.
            drive = clamp(abs(stride) * 6 + abs(p[foot].y - p["Root"].y - 0.21) * 7)
            target = target.lerp(
                out * 43 + forward * (65 - stride * 670) - UP * (127 + stride * 195), drive
            )
            elbow = elbow.lerp(out * 34 - forward * (50 + stride * 320) - UP * 80, drive)
            palm_dir = palm_dir.lerp(forward - UP * (stride * 4), drive)
        if crawl:
            hand_goal = out * 137 + forward * (239 + step * 46) - UP * (119 - max(0, step) * 36) - shoulder
            if action == "stretch":
                hand_goal = hand_goal.lerp(out * 172 + UP * 132 + forward * 42, kneel)
            else:
                hand_goal = hand_goal.lerp(out * 13 + forward * 105 - UP * 165, kneel)
            target = target.lerp(hand_goal, crawl)
            palm_dir = palm_dir.lerp(forward, crawl)
            if action == "stretch":
                palm_dir = palm_dir.lerp(UP + out * 0.6, kneel)
        if prone:
            target = target.lerp(out * 176 + forward * 321 - UP * 70 - shoulder, prone)
            palm_dir = palm_dir.lerp(forward, prone)
        if action in (
            "cradle",
            "swing_child",
            "lift_from_ball",
            "carry_to_prone",
            "chair_to_hug",
            "hug_two_stairs",
        ):
            # Hold the implied partner below the chin and turn the palm inward.
            target.y = min(target.y, 35)
            target += forward * max(0, 153 - target.dot(forward))
            palm_dir = (forward * 0.8 - out * 0.58 + UP * 0.14).normalized()
        # These Halo clips keep the wrist IK near the hip despite their titles.
        # Open the silhouette at the named beat and allow the elbow to follow.
        if action in ("high_arm_sway", "spin_star", "spin_brake", "side_dodge"):
            height = 154 if action == "high_arm_sway" else 69
            reach = 1 if action == "high_arm_sway" else peak
            if action == "spin_brake":
                reach = smooth((u - 0.62) / 0.19)
            goal = chest @ V((sign * (131 if height > 100 else 192), height, 44))
            target = target.lerp(goal, reach)
            palm_dir = palm_dir.lerp(goal.normalized(), reach)
        if action == "redirect_invite_lr":
            reach = smooth((u - 0.02) / 0.2) * smooth((0.98 - u) / 0.16)
            turn = smooth((u - 0.39) / 0.22)
            reach *= turn if sign > 0 else 1 - turn
            target = target.lerp(out * 173 + forward * 101 + UP * 35, reach)
            palm_dir = palm_dir.lerp(out + UP * 0.36, reach)
        if action == "44_rub":
            target = (
                out * (25 + sin(u * 6 * pi) * 7)
                + forward * 175
                + UP * (-68 + sign * 22 * sin(u * 6 * pi))
                - chest @ V((sign * 131, 0, 0))
            )
            palm_dir = forward * 0.35 + UP
        if action == "47_point" and sign < 0:
            target = target.lerp(out * 170 + forward * 121 + UP * 39, peak)
            palm_dir = palm_dir.lerp(out + forward * 0.6, peak)
        if action in ("EX_cry", "EX_fear", "EX_shy", "plead_hands_cheek", "wash"):
            reach = peak
            dx, dy, dz = {
                "EX_cry": (132, 64, 190),
                "EX_fear": (163, 6, 202),
                "EX_shy": (42, -61, 158),
                "plead_hands_cheek": (106, 48, 192),
                "wash": (132, 65 + sin(8 * pi * u) * 21, 183),
            }[action]
            if action == "wash":
                reach = smooth((p[hand].y - p["Root"].y - 0.34) / 0.30)
            target = target.lerp(chest @ V((sign * (dx - 131), dy, dz)), reach)
            palm_dir = palm_dir.lerp(UP - out * 0.27, reach)
        pole = (elbow - target * 0.5).normalized() + out * 0.44 + DOWN * 0.52
        a, b = solve(V(), target, pole, 112, 102)
        rotations[upper] = aim(chest, DOWN, a)
        rotations[lower] = aim(rotations[upper], DOWN, b)
        # Bound wrist flexion even when the source paw controller flips.
        wrist = aim(rotations[lower], DOWN, palm_dir)
        delta = rotations[lower].rotation_difference(wrist)
        rotations[hand] = rotations[lower].slerp(wrist, min(1, 1.28 / max(0.01, delta.angle)))
        palm_flat = max(crawl * (1 - kneel), prone)
        rotations[hand] = rotations[hand].slerp(root @ Quaternion((1, 0, 0), -pi / 2), palm_flat)
    airborne = (
        max(0, min(p["Foot" + sf].y for _, sf in SIDES) - p["Root"].y - (0.10 if dance else 0.225)) * 350
    )
    if action in (
        "chair_ride",
        "seated_answer",
        "head_pat_receive",
        "focus_art_and_person",
        "eye_level_talk",
        "balustrade_turn",
        "cheek_talk",
    ):
        airborne = 0
    # The virtual ball is a support surface in this solo viewer.
    if action in ("ball_balance", "ball_bounce_duo", "ball_stand"):
        airborne = max(0, airborne - 132)
    h.y = -min(support) + airborne * (1 - max(crawl, prone))
    h.y = max(h.y, 116 * prone)
    if action in ("prone_land", "bed_glide"):
        h.y += prone * max(0, (p["Hips"] - p["Root"]).y - 0.56) * 350
    if action == "pounce":
        h.y += max(0, (p["Hips"] - p["Root"]).y - 0.63) * 370
    # A three-quarter view makes two separate supports readable in the solo player.
    if action in (
        "walk_to_crawl",
        "crawl_to_stand",
        "feline",
        "wake",
        "pounce",
        "prone_land",
        "prone_follow_ball",
        "bed_glide",
        "air_float",
    ):
        view = Quaternion((0, 1, 0), 0.98)
        h = view @ h
        rotations = {bone: view @ q for bone, q in rotations.items()}
    return root_pos, rotations["Root"].inverted() @ h, rotations


def bake(asset, source, clip, dance=False):
    frames = list(sample(source, clip))
    center = V(
        (
            np.min([p["Root"] for _, p, _ in frames], axis=0)
            + np.max([p["Root"] for _, p, _ in frames], axis=0)
        )
        * 0.5
    )
    center.y = min(p["Root"].y for _, p, _ in frames)
    name = clip["name"]
    tracks = {"Root": [], "Hips": []}
    quats = {}
    times = []
    for t, p, q in frames:
        times.append(t)
        root, h, rot = transfer(name, t / frames[-1][0], p, q, center, dance)
        tracks["Root"].append(root * UNIT)
        tracks["Hips"].append(h * UNIT)
        for bone, world in rot.items():
            parent = asset.parents.get(bone)
            local = rot.get(parent, IDENTITY).inverted() @ world
            keys = quats.setdefault(bone, [])
            value = np.array([local.x, local.y, local.z, local.w])
            keys.append(-value if keys and keys[-1].dot(value) < 0 else value)
    anim = dict(name=name, channels=[], samplers=[])
    time_id = asset.access(times, "SCALAR")
    for key, values in (("translation", tracks), ("rotation", quats)):
        for bone, data in values.items():
            target = dict(node=asset.names.index(bone), path=key)
            anim["channels"].append(dict(sampler=len(anim["samplers"]), target=target))
            output = asset.access(data, "VEC4" if key == "rotation" else "VEC3")
            anim["samplers"].append(dict(input=time_id, output=output, interpolation="LINEAR"))
    asset.doc["animations"].append(anim)


def animate(asset):
    source = Source(SHARED / "animations/halo_clips_all.glb")
    for clip in source.doc["animations"]:
        bake(asset, source, clip)
    dance = Source(SHARED / "characters/naoki/naoki_2d.glb")
    bake(asset, dance, dance.doc["animations"][0], dance=True)
