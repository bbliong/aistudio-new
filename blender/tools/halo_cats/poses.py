"""Refresh the six Blender Asset Browser pose previews on the generated cast."""

import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from profiles import CATS, PALETTES


def update_previews(key, output):
    assert key in PALETTES
    label = key.capitalize()
    path = CATS / key / "halo" / (label + "_Halo.blend")
    modified = path.stat().st_mtime_ns
    bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False)
    s = bpy.context.scene
    rig = bpy.data.objects["ARM_" + label]
    anim = rig.animation_data
    anim.use_nla = False
    actions = sorted(a.name for a in bpy.data.actions if a.asset_data)
    assert len(actions) == 6
    s.cycles.device = "CPU"
    s.cycles.samples = 5
    s.render.threads_mode = "FIXED"
    s.render.threads = 5
    s.render.use_simplify = True
    s.render.simplify_subdivision_render = 1
    s.render.resolution_percentage = 28
    s.render.dither_intensity = 0
    s.render.use_persistent_data = True
    for index, name in enumerate(actions):
        action = bpy.data.actions[name]
        anim.action = action
        anim.action_slot = action.slots[0]
        s.frame_set(1)
        s.camera = bpy.data.objects[
            "Kamera • " + ("Depan" if index in (1, 5) else "Tiga perempat")
        ]
        s.render.filepath = str(output / f"{index}.png")
        bpy.ops.render.render(write_still=True)
        anim.action = None
    # Reload to keep render settings, controls and animation exactly as delivered.
    assert path.stat().st_mtime_ns == modified
    bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False)
    for index, name in enumerate(actions):
        act = bpy.data.actions[name]
        with bpy.context.temp_override(id=act):
            bpy.ops.ed.lib_id_load_custom_preview(filepath=str(output / f"{index}.png"))
        assert act.preview.image_size[0] > 0
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, relative_remap=False)


if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        for key in sys.argv[sys.argv.index("--") + 1 :]:
            update_previews(key, Path(directory))
