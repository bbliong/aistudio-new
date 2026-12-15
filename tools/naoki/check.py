"""Reopen the two Naoki deliverables and verify skinning, controls and loop."""

from pathlib import Path

import bpy

folder = Path(__file__).resolve().parents[2] / "characters" / "naoki" / "halo"
for label in ("Rig", "Halo"):
    bpy.ops.wm.open_mainfile(
        filepath=str(folder / f"Naoki_{label}.blend"), use_scripts=False
    )
    rig = bpy.data.objects["ARM_Naoki"]
    scene = bpy.context.scene
    bones = rig.pose.bones
    assert rig.mode == "POSE"
    assert len(bones) == 31
    assert abs(rig.matrix_world.to_scale().x - 0.68) < 1e-5
    assets = [act for act in bpy.data.actions if act.asset_data]
    assert len(assets) == 6 and all(a.preview.image_size[0] > 0 for a in assets)
    assert not bpy.utils.blend_paths(absolute=True, packed=False)
    assert all(
        im.packed_file and im.size[0] for im in bpy.data.images if im.source == "FILE"
    )
    meshes = [
        ob for ob in scene.objects if ob.find_armature() == rig and ob.type == "MESH"
    ]
    assert len(meshes) > 40
    for ob in meshes:
        for v in ob.data.vertices:
            assert (
                0 < len(v.groups) <= 4
                and abs(sum(g.weight for g in v.groups) - 1) < 1e-5
            ), ob.name
    for obj in [
        *bpy.data.shape_keys,
        *scene.objects,
        *[mat.node_tree for mat in bpy.data.materials if mat.node_tree],
    ]:
        if obj.animation_data:
            for fc in obj.animation_data.drivers:
                assert fc.is_valid and fc.driver.is_valid, (obj.name, fc.data_path)
    if label == "Rig":
        assert not rig.animation_data or (
            not rig.animation_data.nla_tracks and rig.animation_data.action is None
        )
        for side in (".L", ".R"):
            hand = bones["IK_Hand" + side]
            hand["IK"] = 1.0
            hand.location.x += 0.03
            rig.update_tag()
            bpy.context.view_layer.update()
            assert (hand.head - bones["Hand" + side].head).length < 0.001, side
    else:
        assert (scene.frame_start, scene.frame_end, scene.render.fps) == (1, 120, 24)
        assert len(rig.animation_data.nla_tracks) == 1
        for t in range(1, 122):
            scene.frame_set(t)
            if t == 1:
                start = {b.name: b.matrix.copy() for b in bones}
            if t == 44:
                assert bones["Head"]["Blink.R"] > 0.99
                assert bones["Head"]["Blink.L"] < 0.1
            for side in (".L", ".R"):
                foot = bones["Foot" + side]
                target = bones["IK_Foot" + side]
                if target.head.z < 0.165:
                    assert (foot.head - target.head).length < 0.001, (
                        t,
                        side,
                        (foot.head - target.head).length,
                    )
        assert all(
            abs(start[b.name][i][j] - b.matrix[i][j]) < 1e-4
            for b in bones
            for i in range(4)
            for j in range(4)
        )
    print(label, "OK", len(bones), "bones", len(meshes), "meshes", len(assets), "poses")
