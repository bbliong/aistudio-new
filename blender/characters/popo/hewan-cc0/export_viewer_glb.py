"""Export Popo + 14 gerak-kucing Actions (4 asli + 10 retarget CC0) ke GLB viewer.

Mengikuti pola `blender/characters/pobo/mixamo/export_viewer_glb.py`.
Input: Popo_Hewan_CC0.blend (dibuka Blender, tidak pernah disimpan).
Usage:
  blender -b Popo_Hewan_CC0.blend --python export_viewer_glb.py -- <out.glb>
"""
import sys
import time
from pathlib import Path

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not argv:
    raise SystemExit("Usage: blender -b Popo_Hewan_CC0.blend --python export_viewer_glb.py -- <out.glb>")
OUT = argv[0]
t0 = time.time()

REPO_ROOT = Path(__file__).resolve().parents[4]
TOOLS_HALO = REPO_ROOT / "blender" / "tools" / "halo_cats"
if str(TOOLS_HALO) not in sys.path:
    sys.path.insert(0, str(TOOLS_HALO))

KEEP_ACTIONS = [
    # 4 latihan asli packs/gerak-kucing
    "AN_Popo_wake", "AN_Popo_stretch", "AN_Popo_wash", "AN_Popo_pounce",
    # 10 retarget CC0 (Vuena free-low-poly-animals-cc0)
    "AN_Popo_walk", "AN_Popo_run", "AN_Popo_idle", "AN_Popo_idle_alt",
    "AN_Popo_sit", "AN_Popo_eat", "AN_Popo_sleep", "AN_Popo_jump",
    "AN_Popo_attack", "AN_Popo_call",
    # 8 rubah (mesh2motion fox, CC0)
    "AN_Popo_play_bow", "AN_Popo_sneak", "AN_Popo_howl", "AN_Popo_bark",
    "AN_Popo_bite", "AN_Popo_shake_off", "AN_Popo_scratch_ear", "AN_Popo_flip",
    # 10 monster (mesh2motion kaiju + dragon, CC0)
    "AN_Popo_kaiju_walk", "AN_Popo_kaiju_roar", "AN_Popo_kaiju_attack",
    "AN_Popo_kaiju_tail_attack", "AN_Popo_kaiju_idle",
    "AN_Popo_dragon_walk", "AN_Popo_dragon_roar", "AN_Popo_dragon_fire_breath",
    "AN_Popo_dragon_attack", "AN_Popo_dragon_idle",
]
EXCLUDE_EXPORT_PREFIXES = (
    "WGT_", "Kamera", "Master Preview", "Lantai", "Bayangan", "SM_Bayangan",
    "SM_Kontak", "Jejak", "Jari tangan", "QA_", "Prop_", "Studio_",
    "SM_TanganKontur", "Bola", "Tumpuan", "Kontak",
)
# Kurva dekor wajah yang nyasar ter-parent ke prop parkir (Bola mini) di
# packs/gerak-kucing — kalau ikut, mereka menyeret wrapper scene glTF jauh
# dari karakter dan viewer gagal mem-frame model.
EXCLUDE_DECOR_PARENTS = {"Bola mini"}
SUBSURF_APPLY_PREFIXES = ("SM_Kepala", "SM_Pipi", "SM_Hidung")


def log(*a):
    print("[viewer-export]", *a, flush=True)


# 1. Sisakan 14 Action gerak kucing.
keep = [a for a in bpy.data.actions if a.name in KEEP_ACTIONS]
if len(keep) != len(KEEP_ACTIONS):
    missing = [n for n in KEEP_ACTIONS if n not in bpy.data.actions]
    raise RuntimeError(f"missing actions: {missing}")
for a in list(bpy.data.actions):
    if a not in keep:
        bpy.data.actions.remove(a)
arm = bpy.data.objects["ARM_Popo"]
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
for pb in arm.pose.bones:
    pb.matrix_basis.identity()
    for k in list(pb.keys()):
        if isinstance(pb[k], float):
            pb[k] = 0.0
# Klip gerak kucing menggerakkan rahang lewat Head["Jaw Open"], jadi mulut
# tetap di mode otomatis (0) — jangan pakai mode shape-key manual.
if "Head" in arm.pose.bones and "Mulut Manual" in arm.pose.bones["Head"]:
    arm.pose.bones["Head"]["Mulut Manual"] = 0.0
log("actions kept", len(keep), "| remaining", len(bpy.data.actions))

# 2. Pilih objek yang sama dengan showcase exporter.
export_objs = []
curve_objs = []
for obj in list(bpy.data.objects):
    if any(obj.name.startswith(p) for p in EXCLUDE_EXPORT_PREFIXES):
        continue
    par = obj.parent
    if par is not None and (par.name in EXCLUDE_DECOR_PARENTS):
        log("skip decor parented to prop:", obj.name, "<-", par.name)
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

# 3. Normalize root scale (stage men-scale 0.7; viewer memakai skala penuh).
root_empty = arm.parent
if root_empty is not None:
    root_empty.scale = (1.0, 1.0, 1.0)
bpy.context.view_layer.update()

# 3b. Prep showcase (swatch COMBXYZ + UV mata) — best effort.
try:
    import build_all_expressive as expr_mod
    expr_mod.prepare_eyes_preserve_uv0()
    expr_mod.bake_combxyz_swatch_materials()
    log("showcase material/UV prep done")
except Exception as e:
    log("showcase prep skipped:", e)

# 4. Apply SUBSURF hanya pada mesh statis non-shape-key.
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

# 5b. Modifier non-armature tidak ikut sampling.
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
