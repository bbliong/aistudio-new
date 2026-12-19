"""Export Pobo + 30 Mixamo Actions to viewer GLB memakai pipeline yang sama
dengan `blender/tools/halo_cats/export_showcase_assets.py` (tanpa Draco,
dengan animasi, morph tidak diekspor).

Perbedaan utama dengan ekspor lama:
- objek `hide_render` (Pipi/Bintik/Rumbai/Jari tangan/Lipatan bahu) TIDAK ikut;
- `SM_TanganKontur.*` (shell kontur untuk Blender) TIDAK ikut, outline diurus viewer;
- SUBSURF pada `SM_Kepala` & `SM_Hidung` di-apply supaya siluet halus seperti showcase;
- kurva wajah (`Alis`, `Mulut`, `Kilau hidung`, `Jari kaki`) dikonversi ke mesh.

Input: Pobo_Mixamo_Pack.blend (dibuka oleh Blender, tidak pernah disimpan).
Usage:
  blender -b Pobo_Mixamo_Pack.blend --python export_viewer_glb.py -- <out.glb> [--no-scale-normalize]
"""
import sys
import time
from pathlib import Path

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not argv:
    raise SystemExit("Usage: blender -b Pobo_Mixamo_Pack.blend --python export_viewer_glb.py -- <out.glb>")
OUT = argv[0]
NORMALIZE_SCALE = "--no-scale-normalize" not in argv
t0 = time.time()

# Prep material/UV yang sama dengan export_showcase_assets.py (bake COMBXYZ -> warna
# solid, siapkan UV1 mata) supaya geometri + material identik dengan pobo_showcase.glb.
REPO_ROOT = Path(__file__).resolve().parents[4]
TOOLS_HALO = REPO_ROOT / "blender" / "tools" / "halo_cats"
if str(TOOLS_HALO) not in sys.path:
    sys.path.insert(0, str(TOOLS_HALO))

EXCLUDE_EXPORT_PREFIXES = (
    "WGT_", "Kamera", "Master Preview", "Lantai", "Bayangan", "SM_Bayangan",
    "SM_Kontak", "Jejak", "Jari tangan", "QA_", "Prop_", "Studio_", "SM_TanganKontur",
)
SUBSURF_APPLY_PREFIXES = ("SM_Kepala", "SM_Pipi", "SM_Hidung")


def log(*a):
    print("[viewer-export]", *a, flush=True)


# 1. Buang animasi Popo asli dari memori; sisakan 30 Action Mixamo.
keep = [a for a in bpy.data.actions if a.name.startswith("AN_Mixamo_")]
if len(keep) != 30:
    raise RuntimeError(f"Mixamo actions = {len(keep)}, harus 30")
for a in list(bpy.data.actions):
    if a not in keep:
        bpy.data.actions.remove(a)
arm = bpy.data.objects["ARM_Pobo"]
if arm.animation_data:
    for tr in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(tr)
    arm.animation_data.action = None
    arm.animation_data.use_nla = False
for obj in bpy.data.objects:
    if obj.animation_data:
        obj.animation_data.use_nla = False
        obj.animation_data.action = None
        for tr in list(obj.animation_data.nla_tracks):
            obj.animation_data.nla_tracks.remove(tr)
        for drv in list(obj.animation_data.drivers):
            obj.animation_data.drivers.remove(drv)
    if obj.type == "MESH" and obj.data.shape_keys and obj.data.shape_keys.animation_data:
        ad = obj.data.shape_keys.animation_data
        ad.action = None
        for drv in list(ad.drivers):
            ad.drivers.remove(drv)
        for kb in obj.data.shape_keys.key_blocks:
            kb.value = 0.0
for pb in arm.pose.bones:
    pb.matrix_basis.identity()
    for k in list(pb.keys()):
        if isinstance(pb[k], float):
            pb[k] = 0.0
if "Head" in arm.pose.bones:
    arm.pose.bones["Head"]["Mulut Manual"] = 1.0
log("actions kept", len(keep), "| remaining", len(bpy.data.actions))

# 2. Pilih objek yang sama dengan showcase exporter.
export_objs = []
curve_objs = []
for obj in list(bpy.data.objects):
    if any(obj.name.startswith(p) for p in EXCLUDE_EXPORT_PREFIXES):
        continue
    if obj.type in ("CAMERA", "LIGHT"):
        continue
    if obj.hide_render:
        continue
    if obj.type == "CURVE":
        curve_objs.append(obj)
    if obj.type in ("MESH", "CURVE", "ARMATURE", "EMPTY"):
        export_objs.append(obj)
for obj in export_objs:
    obj.hide_viewport = False
    try:
        obj.hide_set(False)
    except Exception:
        pass
    for mod in list(obj.modifiers):
        if mod.type == "SOLIDIFY":
            obj.modifiers.remove(mod)
log("export objects", len(export_objs), "| curves", len(curve_objs))

# 3. Root scale opsional: normalize seperti showcase (stage yang men-scale 0.7).
root_empty = arm.parent
if NORMALIZE_SCALE and root_empty is not None:
    root_empty.scale = (1.0, 1.0, 1.0)
bpy.context.view_layer.update()

# 3b. Prep showcase: bake COMBXYZ swatch (Jari/Bintik/Alias) -> warna linear solid,
#     dan tulis UV1 mata (tetap kompatibel dengan export_morph).
import build_all_expressive as expr_mod
expr_mod.prepare_eyes_preserve_uv0()
expr_mod.bake_combxyz_swatch_materials()
log("showcase material/UV prep done")

# 4. Apply SUBSURF hanya pada mesh statis non-shape-key (Kepala, Hidung, Pipi).
bpy.context.view_layer.objects.active = arm
try:
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
except Exception:
    pass
for obj in list(export_objs):
    if obj.type != "MESH" or obj.data.shape_keys is not None:
        continue
    if not obj.name.startswith(SUBSURF_APPLY_PREFIXES):
        continue
    for mod in list(obj.modifiers):
        if mod.type != "SUBSURF":
            continue
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
            log("applied subsurf", obj.name, "->", len(obj.data.vertices), "verts")
        except Exception as e:
            log("subsurf apply failed", obj.name, e)

# 5. Konversi kurva wajah ke mesh.
for cobj in curve_objs:
    bpy.ops.object.select_all(action="DESELECT")
    cobj.select_set(True)
    bpy.context.view_layer.objects.active = cobj
    bpy.ops.object.convert(target="MESH")
log("curves converted")

# 5b. Jangan evaluasi modifier non-Armature saat baking animasi (glTF export_apply=False
#     tidak memakai modifier untuk geometri; subsurf/solidify hanya memperlambat sampling).
for obj in bpy.data.objects:
    for mod in obj.modifiers:
        if mod.type != "ARMATURE":
            mod.show_viewport = False
            mod.show_render = False
log("non-armature modifiers disabled")

# 6. Export.
bpy.ops.object.select_all(action="DESELECT")
sel = 0
for obj in export_objs:
    if obj.name in bpy.data.objects:
        obj.select_set(True)
        sel += 1
bpy.context.view_layer.objects.active = arm
log("selected", sel, "elapsed", round(time.time() - t0, 1))
res = bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=False,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_image_format="AUTO",
    export_skins=True,
    export_morph=True,
    export_morph_normal=False,
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_force_sampling=True,
    export_frame_step=1,
    export_optimize_animation_size=True,
    export_anim_single_armature=True,
    export_reset_pose_bones=True,
    export_def_bones=False,
    export_yup=True,
    export_frame_range=False,
    export_current_frame=False,
)
log("export result", res, "time", round(time.time() - t0, 1), "->", OUT)
