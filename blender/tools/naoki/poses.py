"""Naoki's studio, pose library and short motion test."""

import json

import model as m
import rig as r
from rig import gaze, move, pb, rest, rig, rotate, update


def stage():
    profile = json.loads(
        (m.SHARED_ROOT / "character-full.json").read_text(encoding="utf-8-sig")
    )["profile"]
    for name, value in profile.items():
        rig[name] = value
    sc = profile["defaultScale"]
    r.master.scale = (sc, sc, sc)
    for obj in m.studio.objects:
        if obj.type == "CAMERA":
            obj.data.ortho_scale *= sc
            obj.location *= sc
    for label, rad, tint, x, z, target in [
        ("Bayangan", (216, 86, 1), "C1D7D1", 0, 0, "Hips"),
        ("Jejak.L", (80, 85, 1), "A7C4BC", 76, 1, "IK_Foot.L"),
        ("Jejak.R", (80, 85, 1), "A7C4BC", -76, 1, "IK_Foot.R"),
    ]:
        obj = m.oval(
            label,
            (0, -20, 0),
            rad,
            m.studio,
            m.material(label, tint, shade=False),
            None,
        )
        obj.parent = r.master
        obj.location = m.point((x, 0, z))
        c = obj.constraints.new("COPY_LOCATION")
        c.target = rig
        c.subtarget = target
        c.use_z = False
        if x:
            for i in (0, 1):
                dr = obj.driver_add("scale", i).driver
                var = dr.variables.new()
                var.name = "height"
                var.type = "TRANSFORMS"
                var.targets[0].id = rig
                var.targets[0].bone_target = target
                var.targets[0].transform_type = "LOC_Z"
                dr.expression = f"max(0.001,min(1,1-(height/{sc * m.S}-47)/35))"
    update()


def pose(index):
    rest()
    if index == 1:
        rotate("UpperArm.R", -8, 62, 0)
        rotate("Forearm.R", -5, 58, 0)
        rotate("Hand.R", 0, 22, 0)
        rotate("Head", 1, 6, -5)
        pb["Head"]["Blink.R"] = 1.0
        pb["Head"]["Jaw Open"] = 0.84
        move("Brow.L", (0, 0, 6))
        gaze(-10, 3)
    elif index == 2:
        move("Hips", (0, 24, -52))
        rotate("Spine", 14, 0, 0)
        rotate("Head", -12, 0, 10)
        for sign, sf in m.SIDES:
            rotate("UpperArm" + sf, -40, sign * 7, 0)
            rotate("Forearm" + sf, -28, 0, 0)
        gaze(18, -18)
    elif index == 3:
        move("Hips", (24, 0, -8))
        move("IK_Foot.R", (0, -63, 37))
        rotate("IK_Foot.R", -12, 0, 0)
        rotate("UpperArm.L", -39, -4, 0)
        rotate("UpperArm.R", 28, 0, 0)
        rotate("Head", 0, -4, 22)
        gaze(10, 0)
    elif index == 4:
        for sign, sf in m.SIDES:
            rotate("UpperArm" + sf, -8, -sign * 91, 0)
            rotate("Forearm" + sf, 0, -sign * 22, 0)
            pb["Head"]["Blink" + sf] = 1.0
        rotate("Head", -7, 0, 0)
        pb["Head"]["Jaw Open"] = 1.0
    elif index == 5:
        r.ik(".L", (206, -121, 468), (280, 86, 274))
        rotate("IK_Hand.L", -65, -58, 0)
        rotate("Head", 0, -7, 24)
        gaze(22, 8)
        pb["Head"]["Jaw Open"] = 0.45
    rig.update_tag()
    update()
