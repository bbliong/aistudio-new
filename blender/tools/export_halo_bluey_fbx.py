import json
import math
import sys
from pathlib import Path
import bpy
from mathutils import Euler, Vector

ROOT = Path(r"C:\Projects\puppet-aistudio")
DATA_JSON = ROOT / "blender" / "tools" / "bluey_80_export_data.json"
POPO_BLEND = ROOT / "blender" / "characters" / "popo" / "Popo.blend"
ATLAS_PNG = ROOT / "project" / "showcase" / "animations" / "halo_mouth_2d_atlas.png"
MANIFEST_JSON = ROOT / "project" / "showcase" / "animations" / "halo_mouth_2d_manifest.json"
OUT_FACE_FBX = ROOT / "project" / "showcase" / "animations" / "halo_face_expressions.fbx"
OUT_BUNDLE_FBX = ROOT / "project" / "showcase" / "animations" / "halo_bluey_bundle.fbx"
OUT_MOUTH_FBX = ROOT / "project" / "showcase" / "animations" / "halo_mouth_sprite.fbx"

KEEP_HEAD_MESHES = {
    "SM_Kepala", "SM_Mata.L", "SM_Mata.R", "Lash 1.L", "Lash 1.R",
    "Lash 2.L", "Lash 2.R", "SM_Telinga.L", "SM_Telinga.R", "SM_Hidung",
    "SM_Rongga mulut",
    "Blush.L", "Blush.R", "SM_Pipi 1.L", "SM_Pipi 1.R",
    "SM_Pipi 2.L", "SM_Pipi 2.R", "SM_Pipi 3.L", "SM_Pipi 3.R",
    "SM_Rumbai 1.L", "SM_Rumbai 1.R", "SM_Rumbai 2.L", "SM_Rumbai 2.R",
    "SM_Rumbai 3.L", "SM_Rumbai 3.R", "SM_Rumbai 4.L", "SM_Rumbai 4.R",
    "SM_Rumbai • inti", "SM_Rumbai • ujung",
}


def set_linear_action_keys(act):
    if hasattr(act, "fcurves"):
        for fc in act.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"


def build_face_expressions_fbx(data):
    bpy.ops.wm.open_mainfile(filepath=str(POPO_BLEND))
    arm = bpy.data.objects["ARM_Popo"]

    # Remove non-head meshes (props, widgets, body/limbs) so the face library FBX is clean & light
    to_remove = [o for o in bpy.data.objects if o != arm and o.name not in KEEP_HEAD_MESHES]
    for o in to_remove:
        bpy.data.objects.remove(o, do_unlink=True)

    # Clear existing actions so only the 80 face-only actions are exported
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)

    # Reset all pose bones to rest
    if arm.animation_data is None:
        arm.animation_data_create()
    for pb in arm.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)

    eye_meshes = [bpy.data.objects[n] for n in ("SM_Mata.L", "SM_Mata.R", "Lash 1.L", "Lash 1.R", "Lash 2.L", "Lash 2.R", "SM_Rongga mulut") if n in bpy.data.objects]
    for m in eye_meshes:
        if m.data.shape_keys and m.data.shape_keys.animation_data is None:
            m.data.shape_keys.animation_data_create()

    bpy.context.scene.render.fps = int(data.get("fps", 24))

    for sample in data["samples"]:
        act_name = sample["actionName"]
        act = bpy.data.actions.new(name=act_name)
        act.use_fake_user = True
        arm.animation_data.action = act

        # Create matching shape-key actions on eye/lash meshes if desired, or drive on arm + shape keys
        sk_actions = {}
        for m in eye_meshes:
            if m.data.shape_keys:
                ska = bpy.data.actions.new(name=f"{act_name}__{m.name}")
                ska.use_fake_user = True
                m.data.shape_keys.animation_data.action = ska
                sk_actions[m.name] = ska

        for fr in sample["frames"]:
            frame_num = fr["f"] + 1
            face = fr["face"]

            # 1. Gaze bone (eyeLookX, eyeLookY)
            gaze = arm.pose.bones.get("Gaze")
            if gaze:
                gaze.location = (float(face.get("eyeLookX", 0.0)) * 0.035, float(face.get("eyeLookY", 0.0)) * 0.035, 0.0)
                gaze.keyframe_insert(data_path="location", frame=frame_num)

            # 2. Brows (Brow.L, Brow.R) — face-only!
            for side, sgn in (("L", 1.0), ("R", -1.0)):
                pb = arm.pose.bones.get(f"Brow.{side}")
                if not pb:
                    continue
                happy = float(face.get(f"browHappy{side}", face.get("browHappy", 0.0)))
                sad = float(face.get(f"browSad{side}", face.get("browSad", 0.0)))
                mad = float(face.get(f"browMad{side}", face.get("browMad", 0.0)))
                lift = (happy * 0.85 - sad * 0.35 - mad * 0.55) * 0.045
                tilt = sgn * (sad * 0.38 - mad * 0.42 - happy * 0.14)
                pb.location = (0.0, lift, 0.0)
                pb.rotation_mode = "XYZ"
                pb.rotation_euler = (0.0, 0.0, tilt)
                pb.keyframe_insert(data_path="location", frame=frame_num)
                pb.keyframe_insert(data_path="rotation_euler", frame=frame_num)

            # 3. Ears (optional expressive ear perk/droop from sample)
            ears = fr.get("ears", {})
            for eb_name in ("Ear.L", "Ear.R", "EarTip.L", "EarTip.R"):
                pb = arm.pose.bones.get(eb_name)
                rot = ears.get(eb_name)
                if pb:
                    if isinstance(rot, (list, tuple)) and len(rot) >= 3:
                        pb.rotation_mode = "XYZ"
                        pb.rotation_euler = (math.radians(rot[0]), math.radians(rot[1]), math.radians(rot[2]))
                    else:
                        pb.rotation_mode = "XYZ"
                        pb.rotation_euler = (0.0, 0.0, 0.0)
                    pb.keyframe_insert(data_path="rotation_euler", frame=frame_num)

            # 4. Eye & Eyelid Shape Keys (Blink, Lid, Squint) + 3D Mouth Shape Keys
            mouth_dict = fr.get("mouth", {})
            for m in eye_meshes:
                sk = m.data.shape_keys
                if not sk:
                    continue
                if m.name == "SM_Rongga mulut":
                    for kb in sk.key_blocks:
                        if kb.name == "Basis":
                            continue
                        kb.value = max(0.0, min(1.0, float(mouth_dict.get(kb.name, 0.0))))
                        kb.keyframe_insert(data_path="value", frame=frame_num)
                    continue
                side = "L" if m.name.endswith(".L") else "R"
                closed = 1.0 if float(face.get("eyesClosed", 0.0)) > 0.5 else 0.0
                b_top = max(0.0, min(1.0, 1.0 - float(face.get(f"blinkTop{side}", 1.0))))
                b_bot = max(0.0, min(1.0, 1.0 - float(face.get(f"blinkBot{side}", 0.9)) / 0.9))
                squint = max(0.0, min(1.0, float(face.get(f"squnt{side}", 0.0))))
                blink_val = max(closed, b_top)
                lid_val = max(b_bot, squint * 0.5)

                for kname, val in ((f"Blink.{side}", blink_val), (f"Lid.{side}", lid_val), (f"Squint.{side}", squint)):
                    kb = sk.key_blocks.get(kname)
                    if kb:
                        kb.value = val
                        kb.keyframe_insert(data_path="value", frame=frame_num)

        set_linear_action_keys(act)

    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.select_set(True)
    bpy.context.view_layer.objects.active = arm

    bpy.ops.export_scene.fbx(
        filepath=str(OUT_FACE_FBX),
        use_selection=True,
        bake_anim=True,
        bake_anim_use_all_actions=True,
        bake_anim_use_nla_strips=False,
        bake_anim_force_startend_keying=True,
        bake_anim_step=1.0,
        bake_anim_simplify_factor=0.0,
        add_leaf_bones=False,
        path_mode="COPY",
        embed_textures=True,
    )
    print(f"Exported {OUT_FACE_FBX} with {len(data['samples'])} face-only actions.")


def build_mouth_sprite_fbx(data, manifest):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = int(data.get("fps", 24))

    # Build lightweight armature: Root -> Head -> Mouth_00 .. Mouth_80
    arm_data = bpy.data.armatures.new("ARM_Mouth_2D")
    arm = bpy.data.objects.new("ARM_Mouth_2D", arm_data)
    scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")

    eb_root = arm_data.edit_bones.new("Root")
    eb_root.head = (0.0, 0.0, 0.0)
    eb_root.tail = (0.0, 0.0, 0.2)

    eb_head = arm_data.edit_bones.new("Head")
    eb_head.head = (0.0, 0.0, 1.67)
    eb_head.tail = (0.0, 0.0, 2.405)
    eb_head.parent = eb_root

    cols = int(manifest["cols"])
    rows = int(manifest["rows"])
    cells = manifest["cells"]

    for item in cells:
        c = item["cell"]
        eb = arm_data.edit_bones.new(f"Mouth_{c:02d}")
        eb.head = (0.0, -0.95, 2.02)
        eb.tail = (0.0, -0.95, 2.12)
        eb.parent = eb_head

    bpy.ops.object.mode_set(mode="OBJECT")

    # Build single mesh SM_Mulut_2D containing 81 UV-mapped quads, each weighted 1.0 to Mouth_XX
    mesh_data = bpy.data.meshes.new("SM_Mulut_2D")
    mesh_obj = bpy.data.objects.new("SM_Mulut_2D", mesh_data)
    scene.collection.objects.link(mesh_obj)
    mesh_obj.parent = arm
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm

    verts = []
    faces = []
    uvs = []
    hw, hh = 0.24, 0.24
    y_pos = -0.955
    z_mid = 2.03

    for idx, item in enumerate(cells):
        c = item["cell"]
        col = c % cols
        row = c // cols
        u0 = col / cols
        u1 = (col + 1) / cols
        # Blender UV v=0 is bottom, image row=0 is top
        v1 = 1.0 - (row / rows)
        v0 = 1.0 - ((row + 1) / rows)

        vi = len(verts)
        verts.extend([
            (-hw, y_pos, z_mid - hh),
            (hw, y_pos, z_mid - hh),
            (hw, y_pos, z_mid + hh),
            (-hw, y_pos, z_mid + hh),
        ])
        faces.append((vi, vi + 1, vi + 2, vi + 3))
        uvs.extend([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])

    mesh_data.from_pydata(verts, [], faces)
    uv_layer = mesh_data.uv_layers.new(name="UVMap")
    for li, uv in enumerate(uvs):
        uv_layer.data[li].uv = uv

    for idx, item in enumerate(cells):
        c = item["cell"]
        vg = mesh_obj.vertex_groups.new(name=f"Mouth_{c:02d}")
        vg.add([idx * 4, idx * 4 + 1, idx * 4 + 2, idx * 4 + 3], 1.0, "REPLACE")

    # Material with embedded halo_mouth_2d_atlas.png (unlit / emission + alpha clip/blend)
    mat = bpy.data.materials.new("MAT_Mouth_2D_Atlas")
    mat.use_nodes = True
    mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    nt = mat.node_tree
    nt.nodes.clear()
    out_node = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 1.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(str(ATLAS_PNG))
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 1.0
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out_node.inputs["Surface"])
    mesh_data.materials.append(mat)

    # Create 80 mouth-switcher Actions: frame 1 = cell 0 (neutral), middle = cell index, end = cell 0
    if arm.animation_data is None:
        arm.animation_data_create()

    for sample in data["samples"]:
        act = bpy.data.actions.new(name=sample["mouthActionName"])
        act.use_fake_user = True
        arm.animation_data.action = act
        total = sample["frameCount"]
        f_start = 1
        f_on = max(2, round(total * 0.15) + 1)
        f_off = max(f_on + 1, round(total * 0.85) + 1)
        f_end = total + 1
        active_cell = sample["index"]

        for f_num, show_cell in ((f_start, 0), (f_on, active_cell), (f_off, active_cell), (f_end, 0)):
            for item in cells:
                c = item["cell"]
                pb = arm.pose.bones[f"Mouth_{c:02d}"]
                s = 1.0 if c == show_cell else 0.0
                pb.scale = (s, s, s)
                pb.keyframe_insert(data_path="scale", frame=f_num)

        if hasattr(act, "fcurves"):
            for fc in act.fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = "CONSTANT"

    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm

    bpy.ops.export_scene.fbx(
        filepath=str(OUT_MOUTH_FBX),
        use_selection=True,
        bake_anim=True,
        bake_anim_use_all_actions=True,
        bake_anim_use_nla_strips=False,
        bake_anim_force_startend_keying=True,
        bake_anim_step=1.0,
        bake_anim_simplify_factor=0.0,
        add_leaf_bones=False,
        path_mode="COPY",
        embed_textures=True,
    )
    print(f"Exported {OUT_MOUTH_FBX} with {len(data['samples'])} mouth-sprite actions.")


def build_bluey_bundle_fbx(data):
    bpy.ops.wm.open_mainfile(filepath=str(POPO_BLEND))
    arm = bpy.data.objects["ARM_Popo"]

    # Remove props & widget helpers, keep full character body + head + eyes
    to_remove = [o for o in bpy.data.objects if o != arm and (o.name.startswith("K200Prop_") or o.name.startswith("WGT_"))]
    for o in to_remove:
        bpy.data.objects.remove(o, do_unlink=True)

    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)

    if arm.animation_data is None:
        arm.animation_data_create()
    for pb in arm.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)

    eye_meshes = [bpy.data.objects[n] for n in ("SM_Mata.L", "SM_Mata.R", "Lash 1.L", "Lash 1.R", "Lash 2.L", "Lash 2.R", "SM_Rongga mulut") if n in bpy.data.objects]
    for m in eye_meshes:
        if m.data.shape_keys and m.data.shape_keys.animation_data is None:
            m.data.shape_keys.animation_data_create()

    bpy.context.scene.render.fps = int(data.get("fps", 24))

    for sample in data["samples"]:
        act_name = sample.get("bundleActionName") or f"BLUEY_{sample['index']:02d}_{sample['id']}"
        act = bpy.data.actions.new(name=act_name)
        act.use_fake_user = True
        arm.animation_data.action = act

        for m in eye_meshes:
            if m.data.shape_keys:
                ska = bpy.data.actions.new(name=f"{act_name}__{m.name}")
                ska.use_fake_user = True
                m.data.shape_keys.animation_data.action = ska

        # Collect all bones referenced in this sample
        used_bones = set()
        for fr in sample["frames"]:
            for bn in fr.get("bones", {}).keys():
                if bn in arm.pose.bones:
                    used_bones.add(bn)

        for fr in sample["frames"]:
            frame_num = fr["f"] + 1
            face = fr["face"]
            bones = fr.get("bones", {})

            # 1. Full body + head + limb + tail + ear bones from Bluey bundle
            for bn in used_bones:
                pb = arm.pose.bones[bn]
                rot = bones.get(bn)
                pb.rotation_mode = "XYZ"
                if isinstance(rot, (list, tuple)) and len(rot) >= 3:
                    pb.rotation_euler = (math.radians(rot[0]), math.radians(rot[1]), math.radians(rot[2]))
                else:
                    pb.rotation_euler = (0.0, 0.0, 0.0)
                pb.keyframe_insert(data_path="rotation_euler", frame=frame_num)

            # 2. Gaze bone
            gaze = arm.pose.bones.get("Gaze")
            if gaze:
                gaze.location = (float(face.get("eyeLookX", 0.0)) * 0.035, float(face.get("eyeLookY", 0.0)) * 0.035, 0.0)
                gaze.keyframe_insert(data_path="location", frame=frame_num)

            # 3. Brows
            for side, sgn in (("L", 1.0), ("R", -1.0)):
                pb = arm.pose.bones.get(f"Brow.{side}")
                if not pb:
                    continue
                happy = float(face.get(f"browHappy{side}", face.get("browHappy", 0.0)))
                sad = float(face.get(f"browSad{side}", face.get("browSad", 0.0)))
                mad = float(face.get(f"browMad{side}", face.get("browMad", 0.0)))
                lift = (happy * 0.85 - sad * 0.35 - mad * 0.55) * 0.045
                tilt = sgn * (sad * 0.38 - mad * 0.42 - happy * 0.14)
                pb.location = (0.0, lift, 0.0)
                pb.rotation_mode = "XYZ"
                pb.rotation_euler = (0.0, 0.0, tilt)
                pb.keyframe_insert(data_path="location", frame=frame_num)
                pb.keyframe_insert(data_path="rotation_euler", frame=frame_num)

            # 4. Eye & Eyelid Shape Keys
            for m in eye_meshes:
                sk = m.data.shape_keys
                if not sk:
                    continue
                side = "L" if m.name.endswith(".L") else "R"
                closed = 1.0 if float(face.get("eyesClosed", 0.0)) > 0.5 else 0.0
                b_top = max(0.0, min(1.0, 1.0 - float(face.get(f"blinkTop{side}", 1.0))))
                b_bot = max(0.0, min(1.0, 1.0 - float(face.get(f"blinkBot{side}", 0.9)) / 0.9))
                squint = max(0.0, min(1.0, float(face.get(f"squnt{side}", 0.0))))
                blink_val = max(closed, b_top)
                lid_val = max(b_bot, squint * 0.5)
                for kname, val in ((f"Blink.{side}", blink_val), (f"Lid.{side}", lid_val), (f"Squint.{side}", squint)):
                    kb = sk.key_blocks.get(kname)
                    if kb:
                        kb.value = val
                        kb.keyframe_insert(data_path="value", frame=frame_num)

        set_linear_action_keys(act)

    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.select_set(True)
    bpy.context.view_layer.objects.active = arm

    bpy.ops.export_scene.fbx(
        filepath=str(OUT_BUNDLE_FBX),
        use_selection=True,
        bake_anim=True,
        bake_anim_use_all_actions=True,
        bake_anim_use_nla_strips=False,
        bake_anim_force_startend_keying=True,
        bake_anim_step=1.0,
        bake_anim_simplify_factor=0.0,
        add_leaf_bones=False,
        path_mode="COPY",
        embed_textures=True,
    )
    print(f"Exported {OUT_BUNDLE_FBX} with {len(data['samples'])} full-bundle Bluey actions.")


def main():
    data = json.loads(DATA_JSON.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
    if "--only-bundle" in sys.argv:
        build_bluey_bundle_fbx(data)
        return
    build_face_expressions_fbx(data)
    build_bluey_bundle_fbx(data)
    if "--no-mouth" not in sys.argv:
        build_mouth_sprite_fbx(data, manifest)


if __name__ == "__main__":
    main()
