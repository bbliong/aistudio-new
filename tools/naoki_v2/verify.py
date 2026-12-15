"""Smoke-test the self-contained scene in a new Blender process."""

import bpy
from pathlib import Path


d = bpy.data
s = bpy.context.scene
arm = d.objects["ARM_Naoki"]
anim = arm.animation_data
rig = arm.pose.bones
assert d.images["Kotarou_2K.png"].packed_file
assert len([a for a in d.actions if a.asset_data]) == 4
assert "Cao Anh" in d.texts["MULAI DI SINI"].as_string()
for name in (
    "Naoki • jaket",
    "Naoki • popok",
    "Popok • karet pinggang",
    "Popok • perekat.L",
    "Popok • perekat.R",
):
    assert name in s.objects and not s.objects[name].hide_render, name
assert "Tatapan tajam" in rig["Head"]
assert "Naoki • jaket" in s.objects
assert "Naoki • celana dan kaus kaki" not in s.objects
for suffix in (".L", ".R"):
    foot = s.objects["Naoki • kaki" + suffix]
    assert abs(min(v.co.z for v in foot.data.vertices)) < 0.001
    assert "Foot" + suffix in foot.vertex_groups
    assert "Shin" + suffix in foot.vertex_groups
for ob in s.objects:
    if (
        ob.type != "MESH"
        or not ob.data.polygons
        or ob.hide_render
        or ob.name == "Lantai"
    ):
        continue
    assert ob.find_armature() == arm, ob.name
    for v in ob.data.vertices:
        assert abs(sum(g.weight for g in v.groups) - 1) < 1e-5, ob.name


def check_drivers():
    for obj in [arm, *d.shape_keys, *[m.node_tree for m in d.materials if m.node_tree]]:
        if obj.animation_data:
            for fc in obj.animation_data.drivers:
                assert fc.driver.is_valid, fc.data_path


if Path(d.filepath).stem == "Naoki_Rig":
    assert not anim or (not anim.action and not anim.nla_tracks)
    sharp = d.objects["Mata.L"].data.shape_keys.key_blocks["Tatapan tajam"]
    assert sharp.value > 0.99
    rig["Head"]["Tatapan tajam"] = 0.0
    arm.update_tag()
    bpy.context.view_layer.update()
    assert sharp.value < 0.01
    rig["Head"]["Tatapan tajam"] = 1.0
    rig["Head"]["Blink.L"] = 1
    rig["Head"]["Jaw Open"] = 0.57
    hand = rig["IK_Hand.L"]
    hand["IK"] = 1
    hand.location.y = -0.08
    arm.update_tag()
    bpy.context.view_layer.update()
    assert sharp.value < 0.01
    assert d.objects["Mata.L"].data.shape_keys.key_blocks[1].value > 0.99
    assert (
        abs(
            d.objects["Mulut • senyum dan tawa"].data.shape_keys.key_blocks[1].value
            - 0.57
        )
        < 0.01
    )
    assert (rig["Hand.L"].head - hand.head).length < 0.01
    check_drivers()
else:
    assert len(anim.nla_tracks) == 1
    assert s.render.fps == 24 and s.frame_end == 120
    s.render.use_persistent_data = True
    for f in (1, 13, 17, 19, 30, 44, 54, 74, 84, 89, 104, 120):
        s.frame_set(f)
        check_drivers()
        if f in (1, 13, 120):
            assert rig["Head"]["Tatapan tajam"] > 0.99
        if f in (19, 30, 44, 54, 74, 84, 89):
            assert rig["Head"]["Tatapan tajam"] < 0.01
        if f == 1:
            pos = rig["Hand.R"].head.copy()
        if f == 30:
            assert rig["Hand.R"].head.z > pos.z + 0.5
        if f == 44:
            assert rig["Head"]["Blink.R"] > 0.99
        if f == 89:
            assert rig["Hips"].location.length > 0.1
        if f == 120:
            assert (pos - rig["Hand.R"].head).length < 0.01
        s.cycles.samples = 3
        s.render.resolution_percentage = 32
        s.render.filepath = str(
            Path(__file__).resolve().parents[2]
            / "out"
            / "naoki"
            / "review"
            / f"{f}.png"
        )
        bpy.ops.render.render(write_still=True)
print("PASS", s.name, len(rig), "bones")
