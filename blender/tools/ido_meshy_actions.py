"""Sync Ido Meshy native actions with the GLBs. See characters/ido/meshy/README.md."""
import json
from pathlib import Path
import struct
import sys

import bpy
from mathutils import Quaternion
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SCENE = bpy.context.scene
FPS = SCENE.render.fps / SCENE.render.fps_base


def export_rest(rig, feet, directory):
    rig.animation_data.action = bpy.data.actions[f"Ido_{feet}_Menoleh"]
    rig.location.x = rig.rotation_euler.z = 0
    bpy.ops.object.select_all(action='DESELECT')
    for ob in rig.users_collection[0].objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = rig
    body = bpy.data.objects[f'Ido_{feet}_Body']
    for tex in body.active_material.node_tree.nodes:
        if tex.type == 'TEX_IMAGE' and tex.image.colorspace_settings.name == 'Non-Color':
            tex.image.scale(1536, 1536)
    bpy.ops.export_scene.gltf(
        filepath=str(directory / f"rest{feet}.glb"), use_selection=True, export_format='GLB',
        export_animation_mode='ACTIVE_ACTIONS', export_frame_range=True,
        export_anim_slide_to_zero=True, export_force_sampling=True,
        export_image_format='AUTO', export_extras=True)


def keys(bag, path, frames, values):
    linear = bpy.types.Keyframe.bl_rna.properties["interpolation"].enum_items["LINEAR"].value
    for i, column in enumerate(values.T):
        fc = bag.fcurves.new(path, index=i)
        data = np.column_stack((frames, column)).astype('f')
        if np.ptp(column) < 1e-7:
            data = data[[0, -1]]
        points = fc.keyframe_points
        points.add(len(data))
        points.foreach_set("co", data.ravel())
        points.foreach_set("interpolation", np.full(len(data), linear, dtype=np.int32))
        fc.update()


def sync(rig, feet):
    raw = (ROOT / f"shared/characters/ido/ido_meshy_{feet}.glb").read_bytes()
    end = 20 + struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:end])

    def floats(index, width):
        a = doc["accessors"][index]
        assert a["componentType"] == 5126
        view = doc["bufferViews"][a["bufferView"]]
        offset = end + 8 + view["byteOffset"] + a.get("byteOffset", 0)
        return np.frombuffer(raw, "<f4", a["count"]*width, offset).reshape(-1, width)

    for clip in doc["animations"][1:]:
        name = f"{feet}K | " + clip["name"]
        old = bpy.data.actions.get(name)
        if old:
            if old.get("ido_clip") != clip["name"] or old.users > 1:
                raise ValueError(f"Action already in use: {name}")
            bpy.data.actions.remove(old)
        action = bpy.data.actions.new(name)
        action.use_fake_user = True
        action["ido_clip"] = clip["name"]
        action["koleksi"] = clip["extras"]["group"]
        action["judul"] = clip["extras"]["title"]
        slot = action.slots.new('OBJECT', rig.name)
        strip = action.layers.new("Ido").strips.new(type='KEYFRAME')
        bag = strip.channelbag(slot, ensure=True)
        paths = set()
        for channel in clip["channels"]:
            target = channel["target"]
            sampler = clip["samplers"][channel["sampler"]]
            node = doc["nodes"][target["node"]]
            bone = rig.pose.bones[node["name"]]
            times = 1 + FPS*floats(sampler["input"], 1).ravel()
            # Local bind axes already include the glTF-to-Blender conversion.
            x, y, z, w = node.get("rotation", [0, 0, 0, 1])
            inv = Quaternion((w, x, y, z)).inverted()
            if target["path"] == "rotation":
                prop = "rotation_quaternion"
                q = floats(sampler["output"], 4)
                values = np.array([tuple(inv @ Quaternion(row)) for row in q[:, [3, 0, 1, 2]]])
            else:
                prop = "location"
                p = floats(sampler["output"], 3) - node.get("translation", [0, 0, 0])
                values = p @ np.array(inv.to_matrix()).T
            paths.add(bone.name)
            keys(bag, bone.path_from_id(prop), times, values)
        # Clear controls unused by this clip when changing actions without a reset.
        for bone in rig.pose.bones:
            if bone.name not in paths:
                move = bone.name.startswith(("Root", "Jaw", "Lid."))
                prop = "location" if move else "rotation_quaternion"
                default = [0, 0, 0] if move else [1, 0, 0, 0]
                keys(bag, bone.path_from_id(prop), times[[0, -1]], np.array([default, default]))
    print(rig.name, len(doc["animations"]), "actions")


if __name__ == "__main__":
    SCENE.frame_set(1)
    for n in (2, 4):
        armature = bpy.data.objects[f'ARM_Ido_{n}']
        if "--rest" in sys.argv:
            export_rest(armature, n, Path(sys.argv[sys.argv.index("--rest")+1]))
        else:
            sync(armature, n)
    if "--rest" not in sys.argv:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(
            filepath=str(ROOT / "blender/characters/ido/meshy/Ido_Meshy.blend"),
            compress=True, relative_remap=False)

