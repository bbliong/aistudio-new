"""Satu .blend pustaka gabungan dari master Popo + Naoki yang sudah
memuat katalog 200. Popo di kiri, Naoki di kanan, semua Action K200 ikut.
"""
import bpy
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
POPO = ROOT / "blender/characters/popo/Popo.blend"
NAOKI = ROOT / "blender/characters/naoki/Naoki.blend"
OUT = ROOT / "blender/library/Katalog200_Master.blend"

bpy.ops.wm.open_mainfile(filepath=str(POPO))
before_actions = {a.name for a in bpy.data.actions}
before_objects = {o.name for o in bpy.data.objects}

# Append semua objek Naoki (karakter + properti katalognya)
with bpy.data.libraries.load(str(NAOKI), link=False) as (src, dst):
    dst.objects = list(src.objects)
    dst.actions = [a for a in src.actions if a.startswith("K200_")]
for a in bpy.data.actions:
    if a.name.startswith("K200_"): a.use_fake_user = True
new_objects = [o for o in bpy.data.objects if o.name not in before_objects]
for o in new_objects:
    if o.parent is None and not o.name.startswith("WGT_"):
        o.location.x += 2.3
    if o.name.startswith("WGT_"):
        o.hide_render = True; o.hide_viewport = True
    if o.name.startswith("K200Prop_"):
        o.hide_render = True
# kamera/lampu Naoki jangan mengganggu
for o in new_objects:
    if o.type in ("CAMERA", "LIGHT"):
        o.hide_render = True; o.hide_viewport = True

# Collection penanda
for name, objs in (("Katalog200 • Popo (A+C+D)", [o for o in bpy.data.objects if o.name in before_objects]),
                   ("Katalog200 • Naoki (B+D)", new_objects)):
    coll = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if coll.name not in [c.name for c in bpy.context.scene.collection.children]:
        bpy.context.scene.collection.children.link(coll)
    for o in objs:
        if o.name not in coll.objects:
            try: coll.objects.link(o)
            except Exception: pass

# Kamera depan lebar untuk dua karakter
cam_data = bpy.data.cameras.new("Kamera Katalog200")
cam = bpy.data.objects.new("Kamera Katalog200", cam_data)
bpy.context.scene.collection.objects.link(cam)
cam.location = (1.15, -8.5, 1.35)
cam.rotation_euler = (1.5708, 0, 0)
cam_data.lens = 42
bpy.context.scene.camera = cam

# Teks pendamping di dalam file
txt = bpy.data.texts.get("README_KATALOG200") or bpy.data.texts.new("README_KATALOG200")
txt.clear()
txt.write(
    "KATALOG 200 — PUSTAKA GABUNGAN MASTER\n"
    "Popo (kiri): K200_A01-A50 gerakan kucing, K200_C01-C50 gerakan kartun anak,\n"
    "             K200_D01-D50 ekspresi. Action lama AN_Popo_* (71) tetap ada.\n"
    "Naoki (kanan): K200_B01-B50 gerakan bayi, K200_D01-D50_..._Naoki ekspresi.\n"
    "Properti sederhana di collection 'Katalog200 • Properti' (hide_render,\n"
    "dimunculkan oleh Action-nya). Master sumber: blender/characters/popo/Popo.blend\n"
    "dan blender/characters/naoki/Naoki.blend — file ini dibangun dari keduanya\n"
    "oleh blender/tools/build_katalog200_library.py, jangan edit manual.\n"
    "Catatan: pose prosedural dari deskripsi katalog; item perlu rig tambahan/\n"
    "morph baru dikerjakan pendekatan terbaik rig sekarang (lihat dokumen pendamping).\n")

bpy.context.scene.frame_set(1)
for armname in ("ARM_Popo",):
    arm = bpy.data.objects.get(armname)
    if arm and arm.animation_data: arm.animation_data.action = None
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT), compress=True, relative_remap=False)
k200 = sorted(a.name for a in bpy.data.actions if a.name.startswith("K200_"))
from collections import Counter
print("LIBRARY", OUT, "k200", len(k200), Counter(a.split("_")[1][0] for a in k200),
      "old_popo", len([a for a in before_actions if not a.startswith("K200_")]),
      "objects", len(bpy.data.objects))
