"""Blender 5.3 --background --factory-startup --python build.py -- archive.zip model.glb"""

from pathlib import Path
import sys, math
import bpy
from mathutils import Vector

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here.parent / "naoki")]
import model as m
import expression, source_mesh

bpy.ops.wm.read_factory_settings(use_empty=True)
args = sys.argv[sys.argv.index("--") + 1 :]
out = m.ROOT / "v2"
out.mkdir(exist_ok=True)
s = bpy.context.scene
d = bpy.data
m.body = m.group("01 • Naoki")
m.face = m.group("02 • Ekspresi")
head = source_mesh.build(Path(args[0]), Path(args[1]))
expression.attach(head)
m.JOINTS = {}


def chain(names, points):
    for i, key in enumerate(names.split()):
        m.JOINTS[key] = points[i : i + 2]


chain(
    "Hips Spine Chest Neck Head",
    [
        (0, 15, 148),
        (0, 10, 233),
        (0, 10, 333),
        (0, 12, 389),
        (0, 15, 419),
        (0, 15, 660),
    ],
)
chain("Gaze", [(0, -190, 551), (0, -190, 593)])
for sign, sf in m.SIDES:

    def limb(names, pts):
        chain(
            " ".join(n + sf for n in names.split()),
            [(sign * x, y, z) for x, y, z in pts],
        )

    limb("Brow", [(77, -130, 625), (77, -130, 650)])
    arm = [
        (42, 18, 391),
        (127, 31, 388),
        (171, 42, 316),
        (197, 32, 244),
        (208, 32, 205),
    ]
    leg = [(75, 15, 148), (83, 5, 89), (83, 22, 26), (83, -35, 26)]
    limb("Shoulder UpperArm Forearm Hand", arm)
    limb("IK_Hand", arm[-2:])
    limb("Thigh Shin Foot", leg)
    limb("IK_Foot", leg[-2:])
    limb("Pole_Knee", [(83, -169, 89), (83, -169, 124)])
import rig as r

expression.connect(r)
r.master.scale = (0.68,) * 3
r.master.empty_display_size = 0.05
studio = m.group("05 • Studio")
s.world = d.worlds.new("Langit")

s.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.78, 0.84, 1, 1)
s.world.node_tree.nodes.get("Background").inputs[1].default_value = 0.68


def setup(data, pos, target=(0, 0, 1)):
    o = d.objects.new(data.name, data)
    studio.objects.link(o)
    o.location = pos
    o.rotation_euler = (
        (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    )
    return o


cam = setup(d.cameras.new("Potret"), (0, -10, 1.66))
cam.data.type = "ORTHO"
cam.data.ortho_scale = 2.45
s.camera = cam
for label, pos, power, width, tint in [
    ("Jendela", (-3, -4, 5), 440, 4, (1, 0.85, 0.72)),
    ("Pantulan", (3, -3, 2.4), 165, 3, (0.78, 0.86, 1)),
    ("Sinar pagi", (1.5, 2, 3.5), 330, 2.5, (1, 0.85, 0.65)),
]:
    l = d.lights.new(label, "AREA")
    l.energy = power
    l.shape = "DISK"
    l.size = width
    l.color = tint
    setup(l, pos)
bpy.ops.mesh.primitive_plane_add(size=200)
plane = bpy.context.object
plane.name = "Lantai"
for c in list(plane.users_collection):
    c.objects.unlink(plane)
studio.objects.link(plane)
from fabric import paint

plane.data.materials.append(paint("Mint", "B5DBD3"))
s.render.engine = "CYCLES"
s.cycles.samples = 3 if "draft" in args else 12
s.cycles.use_denoising = True
s.cycles.max_bounces = 3
s.render.use_persistent_data = True
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Medium High Contrast"
s.render.resolution_percentage = 100
s.render.resolution_x = s.render.resolution_y = 512 if "draft" in args else 1000


def turn(yaw):
    a = math.radians(yaw)
    cam.location = (10 * math.sin(a), -10 * math.cos(a), 1.65)
    cam.rotation_euler = (
        (Vector((0, 0, 1.04)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    )


def render(label, yaw=0):
    turn(yaw)
    s.render.filepath = str(out / (label + ".png"))
    if "--reuse-previews" not in args:
        bpy.ops.render.render(write_still=True)


from motion import animate, insert

s.render.fps = 24
r.rig.animation_data_create()


def asset(label, yaw=0):
    render(label, yaw)
    action = d.actions.new("Naoki • " + label)
    r.rig.animation_data.action = action
    insert(1)
    r.pb["Head"].keyframe_insert(data_path='["Tatapan tajam"]', frame=1, group="Head")
    action.asset_mark()
    action.use_fake_user = True
    action.asset_data.tags.new("Naoki")
    with bpy.context.temp_override(id=action):
        bpy.ops.ed.lib_id_load_custom_preview(filepath=str(out / (label + ".png")))
    r.rig.animation_data.action = None


def sharp(value):
    r.pb["Head"][expression.CONTROL] = float(value)
    r.rig.update_tag()
    r.update()


asset("Naoki")
render("Tatapan", -23)
sharp(0)
asset("Senyum")
r.rotate("UpperArm.R", -9, 62, 0)
r.rotate("Forearm.R", -6, 64, 0)
r.rotate("Head", 0, 5, 1)
r.gaze(-10, 3)
r.pb["Head"]["Jaw Open"] = 0.78
r.rig.update_tag()
r.update()
asset("Halo", -22)
r.rest()
r.pb["Head"]["Blink.L"] = 1
r.pb["Head"]["Blink.R"] = 1
r.pb["Head"]["Jaw Open"] = 1
r.move("Hips", (0, 0, -20))
r.rig.update_tag()
r.update()
asset("Tawa", 16)
r.rest()
sharp(1)
render("Balik", 157)
render("Samping", -90)
turn(0)
work = here.parents[1] / "out" / "naoki" / "review"
work.mkdir(exist_ok=True, parents=True)


def save(mode):
    s.render.use_persistent_data = False
    s.render.filepath = "//../../../out/naoki/v2/Naoki_"
    s.name = "Naoki • " + mode
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.shading.type = "MATERIAL"
            space.shading.use_scene_lights = True
            space.shading.use_scene_world = True
            space.region_3d.view_perspective = "CAMERA"
            space.region_3d.view_camera_zoom = 5
            space.overlay.show_overlays = mode == "Rig"
            for flag in (
                "floor",
                "axis_x",
                "axis_y",
                "cursor",
                "relationship_lines",
                "object_origins",
            ):
                setattr(space.overlay, "show_" + flag, False)
        if area.type == "PROPERTIES":
            area.spaces.active.context = "DATA"
    bpy.context.preferences.filepaths.save_version = 0
    path = out / ("Naoki_" + mode + ".blend")
    if path.exists() and "--replace" not in args:
        raise FileExistsError(path)
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, relative_remap=False)


for obj in s.objects:
    if obj.type in ("LIGHT", "CAMERA", "EMPTY"):
        obj.hide_set(True)
r.activate(r.rig)
bpy.ops.object.mode_set(mode="POSE")
for b in r.pb:
    b.select = False
r.ad.bones.active = r.ad.bones["Head"]
r.pb["Head"].select = True
if "draft" not in args:
    d.texts.new("MULAI DI SINI").write((out / "README.md").read_text(encoding="utf8"))
    save("Rig")
cam.data.ortho_scale = 2.58
animate(s)
track = r.rig.animation_data.nla_tracks[0]
action = track.strips[0].action
bag = action.layers[0].strips[0].channelbags[0]
curve = bag.fcurves.new(r.pb["Head"].path_from_id('["Tatapan tajam"]'))
for frame, value in [(1, 1), (14, 1), (19, 0), (104, 0), (115, 1), (121, 1)]:
    key = curve.keyframe_points.insert(frame, value)
    key.interpolation = "BEZIER"
    key.handle_left_type = key.handle_right_type = "AUTO_CLAMPED"
curve.update()
s.frame_set(1)
if "draft" not in args:
    save("Halo")
else:
    out = work
    s.render.resolution_x = s.render.resolution_y = 320
    for frame in (30, 74, 89):
        s.frame_set(frame)
        render(str(frame))
