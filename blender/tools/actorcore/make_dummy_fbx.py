"""Dummy uji retarget: ekspor armature Naoki + satu Action yang sudah ada
sebagai FBX animasi, meniru bentuk FBX motion dari ActorCore.

  blender -b Naoki.blend -P make_dummy_fbx.py -- <out.fbx> [nama_action]
"""
import sys

import bpy

out = sys.argv[sys.argv.index("--") + 1]
action_name = sys.argv[sys.argv.index("--") + 2] if len(sys.argv) > sys.argv.index("--") + 2 else "K200_B09_DadahMelambaiBayi"
arm = bpy.data.objects["ARM_Naoki"]
arm.data.pose_position = "POSE"
if not arm.animation_data:
    arm.animation_data_create()
act = bpy.data.actions[action_name]
arm.animation_data.action = act
f0, f1 = (int(round(v)) for v in act.frame_range)
bpy.context.scene.frame_start, bpy.context.scene.frame_end = f0, f1
print("DUMMY_ACTION", action_name, f0, f1)
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.fbx(
    filepath=out, use_selection=True, object_types={"ARMATURE"},
    apply_scale_options="FBX_SCALE_ALL", axis_forward="-Z", axis_up="Y",
    add_leaf_bones=False, bake_anim=True,
    bake_anim_use_all_bones=True, bake_anim_use_nla_strips=False,
    bake_anim_use_all_actions=False, bake_anim_force_startend_keying=True,
)
print("DUMMY_WRITTEN", out)
