"""Render selected Halo actors. The preview option checks framing before production."""

import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from profiles import CATS, PALETTES, profile


def setup(key, gpu=False):
    name = key.capitalize()
    path = CATS / key / "halo" / (name + "_Halo.blend")
    bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False)
    d = bpy.data
    s = bpy.context.scene
    rig = d.objects["ARM_" + name]
    p = profile(key)
    assert len(rig.pose.bones) == 38 and len(rig.animation_data.nla_tracks) == 1
    assert rig.animation_data.use_nla and (
        s.frame_start,
        s.frame_end,
        s.render.fps,
    ) == (1, 192, 24)
    assets = [a for a in d.actions if a.asset_data]
    assert len(assets) == 6 and all(
        a.preview and a.preview.image_size[0] > 0 for a in assets
    )
    assert abs(rig.matrix_world.to_scale().x - p["defaultScale"]) < 0.0001
    assert bool(d.objects.get("Blush.L")) == p["blush"]
    assert bool(d.objects.get("Lash 1.L")) == p["eyelashes"]
    files = bpy.utils.blend_paths(absolute=True, packed=False)
    assert len(files) == 4 and all(Path(f).is_file() for f in files), files
    assert all(i.size[0] for i in d.images if i.source == "FILE")
    for n in (1, 35, 88, 105, 123, 133, 160, 193):
        s.frame_set(n)
        if n == 1:
            start = [b.matrix.copy() for b in rig.pose.bones]
        if n == 193:
            assert all(
                (m.translation - b.matrix.translation).length < 1.0e-4
                for m, b in zip(start, rig.pose.bones)
            )
        for sf in [".L", ".R"]:
            foot = rig.pose.bones["Foot" + sf]
            target = rig.pose.bones["IK_Foot" + sf]
            if abs(target.head.z - 0.21) < 0.0001:
                assert (foot.head - target.head).length < 0.0002
    s.frame_set(1)
    for block in [
        *d.shape_keys,
        *s.objects,
        *[m.node_tree for m in d.materials if m.node_tree],
    ]:
        if block.animation_data:
            for fc in block.animation_data.drivers:
                assert fc.is_valid and fc.driver.is_valid, (block.name, fc.data_path)
    s.render.use_persistent_data = True
    s.render.use_simplify = True
    s.render.simplify_subdivision_render = 1
    s.render.dither_intensity = 0
    s.render.image_settings.compression = 9
    s.cycles.samples = 12
    s.render.threads_mode = "FIXED"
    s.render.threads = 10
    s.cycles.device = "GPU" if gpu else "CPU"
    return s


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    if (
        len(args) < 3
        or args[0] not in ("check", "preview", "movie")
        or not set(args[2:]) <= PALETTES.keys()
    ):
        raise ValueError("Expected check|preview|movie OUTPUT_DIR CAT [CAT ...]")
    preview = args[0] == "preview"
    output = Path(args[1]).resolve()
    output.mkdir(exist_ok=True, parents=True)
    pref = bpy.context.preferences.addons["cycles"].preferences
    gpu = False
    if (
        "OPTIX"
        in [
            i.identifier
            for i in pref.bl_rna.properties["compute_device_type"].enum_items
        ]
        or sys.platform == "win32"
    ):
        try:
            pref.compute_device_type = "OPTIX"
            pref.refresh_devices()
            gpu = any(d.type == "OPTIX" for d in pref.devices)
            for d in pref.devices:
                d.use = d.type == "OPTIX" if gpu else d.type == "CPU"
        except (TypeError, RuntimeError):
            pass
    for key in args[2:]:
        s = setup(key, gpu)
        if args[0] == "check":
            print(key, "OK")
            continue
        if preview:
            s.render.resolution_percentage = 49
            s.cycles.samples = 7
            for t in [1, 35, 133]:
                s.frame_set(t)
                s.render.filepath = str(output / (key + str(t) + ".png"))
                bpy.ops.render.render(write_still=True)
        else:
            s.render.filepath = str(output / key / "halo_")
            s.render.use_overwrite = True
            bpy.ops.render.render(animation=True)
