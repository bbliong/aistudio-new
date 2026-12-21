from pathlib import Path
import bpy

ROOT = Path(r"C:\Projects\puppet-aistudio")
ANIM_DIR = ROOT / "project" / "showcase" / "animations"
BUNDLE_FBX = ANIM_DIR / "halo_bluey_bundle.fbx"
FACE_FBX = ANIM_DIR / "halo_face_expressions.fbx"
MOUTH_FBX = ANIM_DIR / "halo_mouth_sprite.fbx"
OUT_BLUEY_GLB = ANIM_DIR / "halo_bluey_anims.glb"
OUT_FACE_GLB = ANIM_DIR / "halo_face_anims.glb"
OUT_MOUTH_GLB = ANIM_DIR / "halo_mouth_sprite.glb"

def clean_name(name):
    # Blender FBX import prefixes actions with "ARM_Popo|" or similar
    return name.split("|")[-1]

def convert_bundle_fbx():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(BUNDLE_FBX))

    for act in bpy.data.actions:
        act.name = clean_name(act.name)
        act.use_fake_user = True

    # Keep only armature + eye/lash meshes (for shape-key tracks) with empty/minimal geometry?
    # Actually glTF exporter requires meshes to keep shape keys; removing non-eye meshes shrinks GLB dramatically!
    keep_meshes = {"SM_Mata.L", "SM_Mata.R", "Lash 1.L", "Lash 1.R", "Lash 2.L", "Lash 2.R", "SM_Rongga mulut"}
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o.name not in keep_meshes:
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.export_scene.gltf(
        filepath=str(OUT_BLUEY_GLB),
        export_format="GLB",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_nla_strips=False,
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_skins=True,
        export_morph=True,
        export_morph_animation=True,
        export_materials="NONE",
    )
    print(f"Exported {OUT_BLUEY_GLB} ({OUT_BLUEY_GLB.stat().st_size / (1024*1024):.2f} MB)")

def convert_face_fbx():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(FACE_FBX))

    for act in bpy.data.actions:
        act.name = clean_name(act.name)
        act.use_fake_user = True

    keep_meshes = {"SM_Mata.L", "SM_Mata.R", "Lash 1.L", "Lash 1.R", "Lash 2.L", "Lash 2.R", "SM_Rongga mulut"}
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o.name not in keep_meshes:
            bpy.data.objects.remove(o, do_unlink=True)

    bpy.ops.export_scene.gltf(
        filepath=str(OUT_FACE_GLB),
        export_format="GLB",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_nla_strips=False,
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_skins=True,
        export_morph=True,
        export_morph_animation=True,
        export_materials="NONE",
    )
    print(f"Exported {OUT_FACE_GLB} ({OUT_FACE_GLB.stat().st_size / (1024*1024):.2f} MB)")


def convert_mouth_fbx():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(MOUTH_FBX))

    for act in bpy.data.actions:
        act.name = clean_name(act.name)
        act.use_fake_user = True

    bpy.ops.export_scene.gltf(
        filepath=str(OUT_MOUTH_GLB),
        export_format="GLB",
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_nla_strips=False,
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_skins=True,
        export_materials="EXPORT",
    )
    print(f"Exported {OUT_MOUTH_GLB} ({OUT_MOUTH_GLB.stat().st_size / (1024*1024):.2f} MB)")

if __name__ == "__main__":
    import sys
    if "--only-face" in sys.argv:
        convert_face_fbx()
    elif "--no-mouth" in sys.argv:
        convert_bundle_fbx()
        convert_face_fbx()
    else:
        convert_bundle_fbx()
        convert_face_fbx()
        convert_mouth_fbx()
