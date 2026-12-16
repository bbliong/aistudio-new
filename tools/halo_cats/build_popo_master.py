"""Blender 5.3 -b --factory-startup --python-exit-code 1 -P tools/halo_cats/build_popo_master.py -- [--check] [--preview]"""
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import adapt_popo_motion as motion

target = motion.POPO_DIR / "Popo_Master.blend"
catalog = motion.load_catalog()
assert len(catalog) == len({e["action"] for e in catalog}) == 71

if "--check" not in sys.argv:
    bpy.ops.wm.open_mainfile(filepath=str(motion.POPO_DIR / "bicara/Popo_Bicara.blend"))
    sc = bpy.context.scene
    arm = bpy.data.objects["ARM_Popo"]
    motion.install_all_popo_actions(arm, catalog)
    sc.name = "Popo Master"
    sc.use_preview_range = False
    sc.timeline_markers.clear()
    notes = bpy.data.texts.new("Panduan Popo")
    notes.write("Pilih ARM_Popo > NLA Editor > Gerak Popo. Setiap strip adalah latihan terpisah.\n"
                "Head > Mulut Manual = 1 untuk mengatur Shape Keys pada SM_Rongga mulut.\n"
                "Untuk properti dan pemeran lain, buka file sumber di bawah.\n")
    for e in catalog:
        label = f'{e["index"]:02} {e["title"]}'
        sc.timeline_markers.new(label, frame=e["start"])
        notes.write(f'\n{e["start"]}-{e["end"]}   {label}   {e["action"]}\n')
        notes.write(f'{e["sourceBlend"]}   {e["requiresProp"] or ""} {e["requiresPartner"] or ""}\n')
    sc.frame_set(1)
    # Keep the whole body visible even when an action travels away from the origin.
    scale = arm.matrix_world.to_scale().z
    cam = bpy.data.objects.new("Master Preview", bpy.data.cameras.new("Master Preview"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    motion.aim_camera(cam, Vector((0, 0, .78 * scale)), -12, 11 * scale, .45 * scale, 6.1 * scale)
    follow = cam.constraints.new("COPY_LOCATION")
    follow.target = arm
    follow.subtarget = "Hips"
    follow.use_offset = True
    sc.frame_set(1)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)

bpy.ops.wm.open_mainfile(filepath=str(target))
sc = bpy.context.scene
arm = bpy.data.objects["ARM_Popo"]
keys = bpy.data.objects["SM_Rongga mulut"].data.shape_keys.key_blocks
track = arm.animation_data.nla_tracks["Gerak Popo"]
print("MASTER", len(arm.data.bones), len(keys), len(track.strips), sc.frame_end)
assert len(keys) == 21 and "Mulut Manual" in arm.pose.bones["Head"]
assert not bpy.data.libraries and len(track.strips) == len(catalog)
assert all(i.packed_file for i in bpy.data.images if i.source == "FILE" and i.users)
for e, strip in zip(catalog, track.strips):
    assert strip.action_slot and strip.action.name == e["action"]
    assert (strip.frame_start, strip.frame_end) == (e["start"], e["end"])
    for layer in strip.action.layers:
        for segment in layer.strips:
            for bag in segment.channelbags:
                for curve in bag.fcurves:
                    arm.path_resolve(curve.data_path)
    for f in ("start", "qaFrame", "end"):
        sc.frame_set(e[f])
print("Verified 71 actions")
if "--preview" in sys.argv:
    motion.setup_render(False)
    sc.cycles.samples = 2
    for pack, _, _ in motion.POPO_PACKS:
        e = next(x for x in catalog if x["pack"] == pack)
        sc.frame_set(e["qaFrame"])
        sc.render.filepath = str(motion.ROOT / "out/master" / (pack + ".png"))
        bpy.ops.render.render(write_still=True)
