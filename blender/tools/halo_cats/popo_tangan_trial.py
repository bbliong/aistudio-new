"""Trial tangan chubby Popo: hanya tangan diubah, sisanya terkunci.

Membuka Popo.blend, merender tangan lama, lalu melebarkan/memendekkan
daerah tangan (semua shape key ikut), menambah garis lekukan jari cokelat,
merender lagi, ekspor GLB trial terpisah. Aset live tidak ditimpa.
"""
import json, math, sys
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path("/tmp/popo-tangan-trial"); OUT.mkdir(exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(ROOT / "blender/characters/popo/Popo.blend"),
                         use_scripts=False)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
scene.cycles.device = "CPU"
scene.render.resolution_x = scene.render.resolution_y = 520
scene.render.film_transparent = False
if scene.world is None:
    scene.world = bpy.data.worlds.new("W")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.78, 0.95, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = 1.0

def camera(name, loc, rot, ortho):
    cd = bpy.data.cameras.new(name); cd.type = "ORTHO"; cd.ortho_scale = ortho
    ob = bpy.data.objects.new(name, cd); scene.collection.objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot
    scene.camera = ob
    return ob

def shot(name):
    scene.render.filepath = str(OUT / (name + ".png"))
    bpy.ops.render.render(write_still=True)
    print("SHOT", name)

# Pose netral: matikan NLA/action sementara
arm = bpy.data.objects["ARM_Popo"]
saved_action = arm.animation_data.action if arm.animation_data else None
nla = []
if arm.animation_data:
    for tr in arm.animation_data.nla_tracks:
        nla.append((tr, tr.mute)); tr.mute = True
    arm.animation_data.action = None
for b in arm.pose.bones:
    b.matrix_basis.identity()
bpy.context.view_layer.update()

# Tangan dunia: ambil posisi bone Hand.L
def hand_world(side=".L"):
    return arm.matrix_world @ arm.pose.bones["Hand" + side].head

FRONT = (math.radians(90), 0, 0)
camera("CamFront", (0, -6, 0.95), FRONT, 2.3)
shot("old_front")
hw = hand_world()
camera("CamHand", (hw.x, hw.y - 3, hw.z - 0.05), FRONT, 0.55)
shot("old_hand")

# --- Transform chubby: hanya vertex daerah tangan, semua shape key ---
def chubby(co, side):
    if co.z > -0.54:
        return co
    t = min(1.0, (-0.54 - co.z) / 0.10)          # halus di pergelangan
    sign = 1 if side == ".R" else -1
    cx = sign * 0.008
    x = cx + (co.x - cx) * (1 + 0.58 * t)        # lebih lebar gemuk
    y = -0.075 + (co.y + 0.075) * (1 + 0.30 * t) # lebih tebal
    z = -0.56 + (co.z + 0.56) * (1 - 0.30 * t)   # jari lebih pendek
    return Vector((x, y, z))

for side in (".L", ".R"):
    obj = bpy.data.objects["SM_Lengan" + side]
    for v in obj.data.vertices:
        v.co = chubby(v.co, side)
    if obj.data.shape_keys:
        for kb in obj.data.shape_keys.key_blocks:
            for d in kb.data:
                d.co = chubby(d.co, side)
    obj.data.update()

# --- Garis lekukan jari + lekukan telapak, cokelat tegas gaya 2D ---
mat = bpy.data.materials.new("Trial Garis Jari")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.23, 0.12, 0.07, 1)
bsdf.inputs["Roughness"].default_value = 0.9

def groove(name, side, points, radius=0.006):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"; cu.bevel_depth = radius; cu.bevel_resolution = 2
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(points) - 1)
    for bp, p in zip(sp.bezier_points, points):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.active_object
    vg = ob.vertex_groups.new(name="Hand" + side)
    vg.add(list(range(len(ob.data.vertices))), 1.0, "REPLACE")
    ob.matrix_world = bpy.data.objects["SM_Lengan" + side].matrix_world.copy()
    mod = ob.modifiers.new("Arm", "ARMATURE"); mod.object = arm
    return ob

for side in (".L", ".R"):
    sign = 1 if side == ".R" else -1
    # permukaan depan telapak y paling negatif sesudah penebalan
    y = -0.242
    for i, sx in enumerate((-0.030, 0.045)):      # celah antar jari
        x = sign * sx * 1.58
        groove(f"Trial Lekuk {i}{side}", side,
               [(x, y, -0.705), (x, y - 0.01, -0.745), (x, y, -0.775)])
    # lekukan telapak melengkung seperti referensi 2D
    pts = [(sign * x * 1.58, y, z) for x, z in
           ((-0.055, -0.645), (-0.01, -0.625), (0.04, -0.645))]
    groove("Trial Lekuk Telapak" + side, side, pts, 0.005)

bpy.context.view_layer.update()
camera("CamFront2", (0, -6, 0.95), FRONT, 2.3)
shot("new_front")
hw = hand_world()
camera("CamHand2", (hw.x, hw.y - 3, hw.z - 0.05), FRONT, 0.55)
shot("new_hand")
camera("CamSide", (6, 0, 0.95), (math.radians(90), 0, math.radians(90)), 2.3)
shot("new_side")

# Pose gerakan: action present
act = bpy.data.actions.get("AN_Popo_49_present")
if act and arm.animation_data:
    arm.animation_data.action = act
    scene.frame_set(40)
    camera("CamPose", (0, -6, 0.95), FRONT, 2.3)
    shot("new_pose")
    arm.animation_data.action = None
    scene.frame_set(1)

# --- Ekspor GLB trial terpisah (live tidak ditimpa) ---
trial_dir = ROOT / "shared/characters/popo/trial"
trial_dir.mkdir(exist_ok=True)
for ob in bpy.data.objects:
    ob.select_set(ob.type in ("MESH", "ARMATURE", "CURVE"))
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(
    filepath=str(trial_dir / "popo_tangan_trial.glb"),
    export_format="GLB", use_selection=True, export_apply=False,
    export_animations=False, export_skins=True, export_morph=True)
meta = json.loads((ROOT / "shared/characters/popo/popo_showcase_meta.json").read_text())
meta.update(id="popo_tangan_trial", title="Popo · Trial Tangan Chubby (belum live)",
            glb="/shared/characters/popo/trial/popo_tangan_trial.glb")
(trial_dir / "popo_tangan_trial_meta.json").write_text(json.dumps(meta, indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(trial_dir / "Popo_Tangan_Trial.blend"))
print("TRIAL DONE", trial_dir)
