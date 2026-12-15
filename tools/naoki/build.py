"""Build Naoki in Blender 5.3. Run with -- draft, -- preview or -- save."""

import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import features
import model as m

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = "Naoki • Halo!"
scene.render.engine = "CYCLES"
scene.cycles.samples = 10
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 1
scene.cycles.transparent_max_bounces = 36
scene.render.resolution_x = scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.dither_intensity = 0
scene.render.use_persistent_data = True
scene.view_settings.view_transform = "Standard"
scene.world = bpy.data.worlds.new("Studio • hijau muda")
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = m.rgb("D8E8E2")
scene.world.node_tree.nodes.get("Background").inputs[1].default_value = 1
out = Path.cwd() / "out/naoki"
out.mkdir(parents=True, exist_ok=True)
mode = sys.argv[sys.argv.index("--") + 1]
m.setup()
m.head_model()
m.clothes()
features.eyes()
features.limbs()


def camera(name, angle):
    import math

    data = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, data)
    m.studio.objects.link(obj)
    a = math.radians(angle)
    obj.location = m.point((3150 * math.sin(a), -3150 * math.cos(a), 873))
    obj.rotation_euler = (
        (m.point((0, 0, 438)) - obj.location).to_track_quat("-Z", "Y").to_euler()
    )
    data.type = "ORTHO"
    data.ortho_scale = 1075 * m.S
    return obj


front = camera("Kamera • Depan", 0)
angle = camera("Kamera • Tiga perempat", -27)
side = camera("Kamera • Samping", -85)
scene.camera = front


def render(name, cam, frame=1, pct=60):
    scene.camera = cam
    scene.frame_set(frame)
    scene.render.resolution_percentage = pct
    scene.render.filepath = str(out / (name + ".png"))
    bpy.ops.render.render(write_still=True)


if mode == "draft":
    for label, cam in [("front", front), ("angle", angle), ("side", side)]:
        render(label, cam)
else:
    import rig as r
    from poses import pose, stage

    stage()
    if mode == "preview":
        for index in range(6):
            pose(index)
            render("test" + str(index), angle if index in (2, 3) else front)
    if mode in ("save", "motion"):
        from motion import animate, library

        folder = m.ROOT / "halo"
        folder.mkdir(exist_ok=True)

        def save(label, animated):
            scene.camera = front
            scene.frame_set(1)
            scene.render.resolution_percentage = 100
            scene.render.filepath = "//../../../out/naoki/frames/Naoki_"
            scene.name = "Naoki • " + label
            for area in bpy.context.screen.areas:
                if area.type == "VIEW_3D":
                    space = area.spaces.active
                    space.shading.type = "MATERIAL"
                    space.shading.use_scene_world = True
                    space.region_3d.view_perspective = "CAMERA"
                    space.region_3d.view_camera_zoom = 4
                    space.overlay.show_overlays = not animated
                    space.overlay.show_floor = False
                    space.overlay.show_axis_x = False
                    space.overlay.show_axis_y = False
                    space.overlay.show_cursor = False
                    space.overlay.show_relationship_lines = False
                    space.overlay.show_object_origins = False
                if area.type == "PROPERTIES":
                    area.spaces.active.context = "DATA"
            path = folder / f"Naoki_{label}.blend"
            if path.exists() and "--replace" not in sys.argv:
                raise FileExistsError(path)
            bpy.context.preferences.filepaths.save_version = 0
            bpy.ops.wm.save_as_mainfile(
                filepath=str(path), compress=True, relative_remap=False
            )

        if mode == "save":
            library(render, front, angle, out)
            for ob in scene.objects:
                if ob.type in ("CAMERA", "EMPTY"):
                    ob.hide_set(True)
            r.activate(r.rig)
            bpy.ops.object.mode_set(mode="POSE")
            for bone in r.pb:
                bone.select = False
            r.ad.bones.active = r.ad.bones["Head"]
            r.pb["Head"].select = True
            doc = bpy.data.texts.new("MULAI DI SINI")
            doc.write((Path(__file__).parent / "panduan.md").read_text(encoding="utf8"))
            save("Rig", False)
        animate(scene)
        if mode == "save":
            save("Halo", True)
        else:
            for t in (1, 13, 28, 34, 44, 54, 74, 84, 89, 97, 104, 120):
                render(f"frame{t:03d}", front, t, 40)
