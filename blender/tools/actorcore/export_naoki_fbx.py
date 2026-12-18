"""Ekspor Naoki (mesh+rig) ke FBX bersih untuk upload ActorCore/AccuRIG.

Jalankan:
  blender -b blender/characters/naoki/Naoki.blend -P export_naoki_fbx.py -- <out.fbx>

Tidak mengubah file master: semua perubahan hanya di sesi Blender ini.
- Hanya mesh karakter yang tampil (tanpa properti K200, WGT, lampu, lantai,
  tangan lama, dan kontur tangan duplikat).
- Meshy 443 rb vertex di-decimate ke ~12% supaya upload ringan.
- Tulang IK/pole dibuang, constraint dibersihkan: yang tersisa rig deform FK
  bernama jelas (Hips/Spine/Chest/Neck/Head/Shoulder/UpperArm/...).
- Pose rest = A-pose bawaan rig. Tinggi dinormalkan ke ~0,95 m (bayi),
  kaki di z=0.
"""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

TARGET_HEIGHT = 0.95
# Badan utuh live = mesh Meshy + tangan rig jari. Potongan v2 lama
# (kepala/jaket/popok terpisah) skalanya beda dan tidak ikut showcase.
INCLUDE = {"Naoki Meshy", "SM_Tangan.L", "SM_Tangan.R"}
DROP_BONES = ("IK_", "Pole_")


def world_bbox(objects):
    dg = bpy.context.evaluated_depsgraph_get()
    mins = Vector((1e9,) * 3)
    maxs = Vector((-1e9,) * 3)
    for o in objects:
        eo = o.evaluated_get(dg)
        for c in eo.bound_box:
            w = eo.matrix_world @ Vector(c)
            for i in range(3):
                mins[i] = min(mins[i], w[i])
                maxs[i] = max(maxs[i], w[i])
    return mins, maxs


def main():
    out = Path(sys.argv[sys.argv.index("--") + 1])
    out.parent.mkdir(parents=True, exist_ok=True)
    arm = bpy.data.objects["ARM_Naoki"]
    arm.data.pose_position = "REST"
    if arm.animation_data:
        arm.animation_data.action = None

    meshes = [
        o for o in bpy.data.objects
        if o.type == "MESH" and o.parent is arm and o.name in INCLUDE
    ]
    print("MESHES", [o.name for o in meshes])

    # Decimate Meshy + terapkan modifier non-armature (subsurf/displace).
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        bpy.context.view_layer.objects.active = o
        if o.data.shape_keys:  # basis saja; ekspresi tidak ikut ke ActorCore
            o.shape_key_clear()
        if o.name == "Naoki Meshy":
            mod = o.modifiers.new("ActorCoreDecimate", "DECIMATE")
            mod.ratio = 0.12
            bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
        for mod in list(o.modifiers):
            if mod.type != "ARMATURE":
                bpy.ops.object.modifier_apply(modifier=mod.name)
        print("VERTS", o.name, len(o.data.vertices))

    # Buang constraint + tulang IK/pole.
    for pb in arm.pose.bones:
        for con in list(pb.constraints):
            pb.constraints.remove(con)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for eb in list(arm.data.edit_bones):
        if eb.name.startswith(DROP_BONES):
            arm.data.edit_bones.remove(eb)
    bpy.ops.object.mode_set(mode="OBJECT")
    print("BONES", [b.name for b in arm.data.bones])

    # Normalkan tinggi lewat empty skala induk armature.
    mins, maxs = world_bbox(meshes)
    height = maxs.z - mins.z
    print("HEIGHT_BEFORE", round(height, 3), "zmin", round(mins.z, 3))
    empty = arm.parent
    factor = TARGET_HEIGHT / height
    if empty:
        empty.scale = [s * factor for s in empty.scale]
    else:
        arm.scale = [s * factor for s in arm.scale]
    bpy.context.view_layer.update()
    mins, maxs = world_bbox(meshes)
    print("HEIGHT_AFTER", round(maxs.z - mins.z, 3),
          "bbox", [round(v, 3) for v in mins], [round(v, 3) for v in maxs])

    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.fbx(
        filepath=str(out),
        use_selection=True,
        object_types={"ARMATURE", "MESH"},
        apply_scale_options="FBX_SCALE_ALL",
        global_scale=1.0,
        axis_forward="-Z",
        axis_up="Y",
        add_leaf_bones=False,
        bake_anim=False,
        mesh_smooth_type="FACE",
    )
    print("FBX_WRITTEN", out, out.stat().st_size)


main()
