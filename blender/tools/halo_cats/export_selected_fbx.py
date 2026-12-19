"""Export pilihan evaluasi (JSON dari evaluasi-gerakan.html) menjadi satu FBX.

Membuka Popo.blend (berisi seluruh Action), menyisakan hanya klip yang
ditandai "keep", lalu mengekspor FBX armature murni — format sama dengan
halo_animations_all.fbx (1 track NLA per Action, bake step 2).

Usage (dari root repositori; Popo.blend tidak pernah diubah):
  blender -b blender/characters/popo/Popo.blend \
      -P blender/tools/halo_cats/export_selected_fbx.py -- \
      <selection.json> [out.fbx]
"""
import bpy, sys, json, time
from pathlib import Path

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SEL = Path(argv[0])
OUT = Path(argv[1]) if len(argv) > 1 else Path("shared/animations/halo_animations_selected.fbx")
t0 = time.time()
log = lambda *a: print("[selected-fbx]", *a, flush=True)

sel = json.loads(SEL.read_text(encoding="utf8"))
keep_names = [n for n in sel.get("keep", []) if n]
log(f"selection: keep {len(keep_names)}, drop {len(sel.get('drop', []))}")

arm = bpy.data.objects["ARM_Popo"]

# 1. Buang objek non-armature + normalisasi transform (tidak disimpan).
for obj in list(bpy.data.objects):
    if obj is not arm:
        bpy.data.objects.remove(obj, do_unlink=True)
arm.parent = None
arm.scale = (1.0, 1.0, 1.0)
arm.location = (0.0, 0.0, 0.0)
arm.rotation_euler = (0.0, 0.0, 0.0)
bpy.context.view_layer.update()
bpy.context.view_layer.objects.active = arm
if bpy.context.mode != "OBJECT":
    bpy.ops.object.mode_set(mode="OBJECT")

# 2. Sisakan Action pilihan.
missing = [n for n in keep_names if n not in bpy.data.actions]
assert not missing, f"Action tidak ada di Popo.blend: {missing[:5]}"
for act in list(bpy.data.actions):
    if act.name not in keep_names:
        bpy.data.actions.remove(act)
action_map = {}
for n in keep_names:
    act = bpy.data.actions[n]
    act.use_fake_user = True
    action_map[n] = (act, max(2, round(act.frame_range[1])))
log(f"actions kept: {len(action_map)}")

# 3. Satu track NLA per Action.
ad = arm.animation_data or arm.animation_data_create()
ad.action = None
ad.use_nla = True
for tr in list(ad.nla_tracks):
    ad.nla_tracks.remove(tr)
for aname, (act, length) in action_map.items():
    act.use_frame_range = True
    act.frame_start = 1.0
    act.frame_end = float(length)
    tr = ad.nla_tracks.new()
    tr.name = aname
    strip = tr.strips.new(aname, 1, act)
    strip.action_frame_start = 1.0
    strip.action_frame_end = float(length)
    if hasattr(act, "slots") and act.slots:
        strip.action_slot = act.slots[0]
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = max(l for _, (_, l) in action_map.items())

# 4. Export FBX.
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.context.view_layer.update()
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.fbx(
    filepath=str(OUT),
    use_selection=True,
    object_types={"ARMATURE"},
    bake_anim=True,
    bake_anim_use_all_bones=True,
    bake_anim_use_nla_strips=True,
    bake_anim_use_all_actions=False,
    bake_anim_force_startend_keying=True,
    bake_anim_step=2.0,
    bake_anim_simplify_factor=0.25,
    add_leaf_bones=False,
    use_armature_deform_only=False,
)
log(f"Exported {len(action_map)} clips -> {OUT} ({OUT.stat().st_size / 1024 / 1024:.2f} MB) "
    f"in {time.time() - t0:.1f}s")

# 5. Opsional: GLB animasi-only (untuk merge_showcase_glbs.mjs).
if "--glb" in argv:
    glb_out = Path(argv[argv.index("--glb") + 1])
    glb_out.parent.mkdir(parents=True, exist_ok=True)
    t1 = time.time()
    bpy.ops.export_scene.gltf(
        filepath=str(glb_out),
        export_format="GLB",
        use_selection=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_frame_step=2,
        export_optimize_animation_size=True,
        export_yup=True,
    )
    log(f"Exported GLB {len(action_map)} clips -> {glb_out} ({glb_out.stat().st_size / 1024 / 1024:.2f} MB) "
        f"in {time.time() - t1:.1f}s")
