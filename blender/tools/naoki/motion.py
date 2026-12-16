"""Editable pose assets and a 5-second in-place greeting."""

import bpy
import rig as r
from poses import pose
from rig import gaze, move, pb, rest, rig, rotate, update

NAMES = ["Netral", "Melambai", "Jongkok", "Melangkah", "Tertawa", "Meraih"]
KEYS = ("IK", "Blink.R", "Blink.L", "Jaw Open")
BEATS = {
    1: "Netral",
    9: "Menoleh",
    19: "Ancang-ancang",
    30: "Halo!",
    44: "Kedip",
    64: "Turun",
    74: "Tekuk lutut",
    84: "Tertawa",
    104: "Mendarat",
    121: "Sambung",
}


def insert(t):
    for b in pb:
        if r.meta[b.name][2] == 5:
            continue
        for field, locks in [
            ("location", b.lock_location),
            ("rotation_euler", b.lock_rotation),
        ]:
            if not all(locks):
                b.keyframe_insert(data_path=field, frame=t, group=b.name)
        for key in KEYS:
            if key in b:
                b.keyframe_insert(data_path=f'["{key}"]', frame=t, group=b.name)


def library(render, front, angle, out):
    rig.animation_data_create()
    for i, label in enumerate(NAMES):
        pose(i)
        name = f"Naoki {i + 1:02} • {label}"
        action = bpy.data.actions.new(name)
        rig.animation_data.action = action
        insert(1)
        action.asset_mark()
        action.use_fake_user = True
        action.asset_data.tags.new("Naoki")
        action.asset_data.description = "Pose Naoki • " + label
        render("pose" + str(i + 1), angle if i in (2, 3) else front, 1, 55)
        with bpy.context.temp_override(id=action):
            bpy.ops.ed.lib_id_load_custom_preview(
                filepath=str(out / f"pose{i + 1}.png")
            )
        rig.animation_data.action = None
    rest()


def animate(scene):
    action = bpy.data.actions.new("AN_Naoki_Halo_Loop")
    rig.animation_data.action = action
    # Frame, hip shift, crouch, pitch, tilt, turn, gaze, wave, forearm, wrist, joy, smile.
    beats = [
        (1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
        (6, 0, 1, 0, 0, 0, -21, 0, 0, 0, 0, 0),
        (13, -6, 4, -3, 3, -21, -11, 0, 0, 0, 0, 0.18),
        (19, 9, 19, 6, -4, -8, 5, -4, 3, 0, 0, 0.08),
        (25, 7, 5, 0, 2, -2, 3, 38, 28, -15, 0.06, 0.48),
        (30, 0, 0, -3, 6, -4, 1, 66, 57, 15, 0.1, 0.92),
        (34, -3, 2, -2, 6, -5, 0, 64, 63, 37, 0.08, 0.96),
        (39, -5, 4, -1, 5, -3, 0, 61, 48, 2, 0.06, 0.78),
        (44, 0, 1, 0, 7, 0, 0, 64, 66, 39, 0.06, 0.8),
        (49, 3, 5, 0, 4, 0, 0, 61, 49, 5, 0.05, 0.69),
        (54, 4, 4, 0, 4, 1, 0, 62, 63, 31, 0.02, 0.61),
        (59, 5, 6, 2, 3, 4, 9, 55, 46, 15, 0, 0.45),
        (66, 0, 11, 4, 0, 5, 5, 16, 25, 0, 0, 0.1),
        (70, -3, 22, 8, -2, 2, 0, 2, 12, 0, 0, 0.01),
        (74, -2, 43, 12, -3, 0, 0, -4, 7, 0, 0, 0.08),
        (79, 0, 4, 2, -4, 0, 0, 2, 0, 0, 0.58, 0.73),
        (84, 0, 0, -7, -3, 0, 0, 0, 0, 0, 1, 0.98),
        (89, 0, 0, -9, 1, 0, 0, 0, 0, 0, 1.06, 1),
        (94, 0, 0, -4, 3, 0, 0, 0, 0, 0, 0.95, 0.92),
        (99, 0, 7, 1, 2, 0, 0, 0, 0, 0, 0.75, 0.63),
        (104, 0, 28, 8, 0, 0, 0, 0, 0, 0, 0.33, 0.37),
        (110, 0, 2, -2, 0, 0, 0, 0, 0, 0, 0.05, 0.19),
        (116, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0),
        (121, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    ]
    for t, dx, dip, pitch, lean, yaw, look, wave, arm, wrist, joy, smile in beats:
        rest()
        lift = {84: 47, 89: 65, 94: 47}.get(t, 0)
        move("Hips", (dx, dip * 0.32, lift - dip))
        rotate("Spine", dip * 0.18, lean * -0.34, yaw * 0.18)
        rotate("Chest", -joy * 3, lean * 0.1, yaw * 0.13)
        rotate("Head", pitch, lean, yaw)
        gaze(look, -dip * 0.52)
        rotate("UpperArm.R", -wave * 0.12 - joy * 6, wave + joy * 90, 0)
        rotate("Forearm.R", -wave * 0.08 - joy * 3, arm + joy * 25, 0)
        rotate("Hand.R", 0, wrist + joy * 12, 0)
        rotate("UpperArm.L", dip * 0.21 - joy * 7, -wave * 0.08 - joy * 94, 0)
        rotate("Forearm.L", -dip * 0.35, -22 * joy, 0)
        rotate("Hand.L", 0, -12 * joy, 0)
        for sign, sf in [(1, ".L"), (-1, ".R")]:
            move("Brow" + sf, (0, 0, smile * 7 + sign * lean * 0.64))
            move("IK_Foot" + sf, (sign * lift * 0.33, lift * 0.32, lift * 1.22))
            rotate("IK_Foot" + sf, lift * 0.32, 0, sign * lift * 0.16)
        pb["Head"]["Jaw Open"] = smile
        insert(t)
    for sf, cycles in [
        (".L", [(16, 20), (81, 98)]),
        (".R", [(16, 20), (41, 48), (81, 98)]),
    ]:
        for start, end in cycles:
            for t, value in [
                (start, 0.0),
                (start + 2, 1.0),
                (end - 1, 1.0),
                (end + 1, 0.0),
            ]:
                key = "Blink" + sf
                pb["Head"][key] = value
                pb["Head"].keyframe_insert(
                    data_path=f'["{key}"]', frame=t, group="Head"
                )
    bag = action.layers[0].strips[0].channelbags[0]
    for curve in bag.fcurves:
        if "Blink" in curve.data_path:
            wink = ".R" in curve.data_path
            for key in curve.keyframe_points:
                t = key.co.x
                if 18 <= t <= 19 or 83 <= t <= 97 or (wink and 43 <= t <= 47):
                    key.co.y = 1
        for key in curve.keyframe_points:
            key.interpolation = "BEZIER"
            key.handle_left_type = key.handle_right_type = "AUTO_CLAMPED"
        curve.update()
    rig.animation_data.action = None
    rest()
    track = rig.animation_data.nla_tracks.new()
    track.name = "01 • Sapaan"
    strip = track.strips.new("Halo!", 1, action)
    strip.name = "Halo!"
    strip.extrapolation = "NOTHING"
    for t, label in BEATS.items():
        scene.timeline_markers.new(label, frame=t)
    scene.frame_start = 1
    scene.frame_end = 120
    scene.frame_set(1)
    update()
