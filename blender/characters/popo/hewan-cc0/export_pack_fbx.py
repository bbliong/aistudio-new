"""Export 32 Action gerak Popo (pack hewan-cc0) menjadi satu FBX library.

Format identik dengan `shared/animations/halo_animations_all.fbx` yang dibuat
`build_unified_assets.py`: armature murni (tanpa mesh/kamera), 1 track NLA per
Action, bake per-strip step 2. Klip bisa langsung dipakai ulang / di-propagate
ke rig kucing Halo lain (ARM_* skeleton sama).

Usage (dari root repositori; file .blend tidak pernah disimpan):
  blender -b blender/characters/popo/hewan-cc0/Popo_Hewan_CC0.blend \
      -P blender/characters/popo/hewan-cc0/export_pack_fbx.py -- <out.fbx>
"""
import bpy, sys, json, time
from pathlib import Path

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
HERE = Path(__file__).resolve().parent
OUT = Path(argv[0]) if argv and not argv[0].startswith("--") else HERE / "Popo_Hewan_CC0.fbx"
MANIFEST = HERE / "manifest.json"


def _name_list(value):
    """Terima path JSON atau daftar nama dipisah koma."""
    p = Path(value)
    if p.exists():
        data = json.loads(p.read_text(encoding="utf8"))
        if isinstance(data, dict):
            return list(data.get("keep") or data.get("drop") or [])
        return list(data)
    return [s.strip() for s in value.split(",") if s.strip()]


ONLY = None
DROP = None
if "--only" in argv:
    ONLY = set(_name_list(argv[argv.index("--only") + 1]))
if "--drop" in argv:
    DROP = set(_name_list(argv[argv.index("--drop") + 1]))
if ONLY is None and DROP is None and "--selection" in argv:
    # file hasil "Unduh JSON pilihan" dari evaluasi-gerakan.html
    sel = json.loads(Path(argv[argv.index("--selection") + 1]).read_text(encoding="utf8"))
    ONLY = set(sel.get("keep") or [])
    DROP = set(sel.get("drop") or [])
t0 = time.time()
log = lambda *a: print("[pack-fbx]", *a, flush=True)

with open(HERE / "gallery.json", encoding="utf8") as f:
    gallery = json.load(f)
entries = gallery["clips"]
if ONLY is not None:
    entries = [c for c in entries if c["action"] in ONLY]
if DROP:
    entries = [c for c in entries if c["action"] not in DROP]
assert entries, "Filter mengosongkan daftar klip — cek --only/--drop/--selection"
log(f"filter: {len(entries)}/{len(gallery['clips'])} klip dipakai")
action_map = {c["action"]: (None, int(c["frames"])) for c in entries}

arm = bpy.data.objects["ARM_Popo"]

# 1. Buang semua objek non-armature + normalisasi transform (file tidak disimpan).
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
for o in bpy.data.objects:
    o.select_set(False)
arm.select_set(True)

# 2. Sisakan 32 Action pustaka.
for act in list(bpy.data.actions):
    if act.name not in action_map:
        bpy.data.actions.remove(act)
missing = [n for n in action_map if n not in bpy.data.actions]
assert not missing, f"Action hilang: {missing}"
for n, (act, length) in action_map.items():
    action_map[n] = (bpy.data.actions[n], length)
log(f"actions kept: {len(action_map)}")

# 3. Satu track NLA per Action (pola _push_nla_tracks).
ad = arm.animation_data or arm.animation_data_create()
ad.action = None
ad.use_nla = True
for tr in list(ad.nla_tracks):
    ad.nla_tracks.remove(tr)
for aname, (act, length) in action_map.items():
    act.use_frame_range = True
    act.frame_start = 1.0
    act.frame_end = float(length)
    act.use_fake_user = True
    tr = ad.nla_tracks.new()
    tr.name = aname
    strip = tr.strips.new(aname, 1, act)
    strip.action_frame_start = 1.0
    strip.action_frame_end = float(length)
    if hasattr(act, "slots") and act.slots:
        strip.action_slot = act.slots[0]
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = max(length for _, (_, length) in action_map.items())

# 4. Export FBX (armature only, NLA strips).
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
