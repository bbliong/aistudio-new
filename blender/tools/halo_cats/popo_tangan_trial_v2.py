"""Trial tangan Popo v2: empat jari pendek gemuk terpisah jelas.

Di atas trial v1 (chubby), takik antar-jari diperdalam dan ujung jari
dibulatkan lewat sculpt transform pada basis + semua shape key, garis
lekukan dibuat melengkung organik mengikuti referensi 2D user.
Hanya tangan diubah; katalog live dan aset Popo live tidak ditimpa.
"""
import json, math
from pathlib import Path
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path("/tmp/popo-tangan-trial-v2"); OUT.mkdir(exist_ok=True)

def setup_scene():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16
    scene.cycles.device = "CPU"
    scene.render.resolution_x = scene.render.resolution_y = 520
    scene.render.film_transparent = False
    if scene.world is None:
        scene.world = bpy.data.worlds.new("W")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.55, 0.78, 0.95, 1)
    bg.inputs[1].default_value = 1.0
    return scene

def camera(scene, name, loc, rot, ortho):
    cd = bpy.data.cameras.new(name); cd.type = "ORTHO"; cd.ortho_scale = ortho
    ob = bpy.data.objects.new(name, cd); scene.collection.objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot
    scene.camera = ob
    return ob

def shot(scene, name):
    scene.render.filepath = str(OUT / (name + ".png"))
    bpy.ops.render.render(write_still=True)
    print("SHOT", name)

def neutral_pose():
    arm = bpy.data.objects["ARM_Popo"]
    if arm.animation_data:
        for tr in arm.animation_data.nla_tracks:
            tr.mute = True
        arm.animation_data.action = None
    for b in arm.pose.bones:
        b.matrix_basis.identity()
    bpy.context.view_layer.update()
    return arm

FRONT = (math.radians(90), 0, 0)

# --- Render trial v1 untuk pembanding ---
bpy.ops.wm.open_mainfile(
    filepath=str(ROOT / "shared/characters/popo/trial/Popo_Tangan_Trial.blend"),
    use_scripts=False)
scene = setup_scene()
arm = neutral_pose()
hw = arm.matrix_world @ arm.pose.bones["Hand.L"].head
camera(scene, "CamV1Front", (0, -6, 0.95), FRONT, 2.3); shot(scene, "v1_front")
camera(scene, "CamV1Hand", (hw.x, hw.y - 3, hw.z - 0.05), FRONT, 0.55); shot(scene, "v1_hand")

# --- Bangun v2 dari Popo live (tidak ditimpa) ---
bpy.ops.wm.open_mainfile(filepath=str(ROOT / "blender/characters/popo/Popo.blend"),
                         use_scripts=False)
scene = setup_scene()
arm = neutral_pose()

# Pusat jari & celah dalam koordinat lokal lengan kiri (profil terukur:
# ujung lobus x=-0.205/-0.105/-0.005/+0.095, takik dangkal di antaranya).
# Untuk .R dicerminkan terhadap x=0.
TIPS = (-0.205, -0.105, -0.005, 0.095)
GAPS = (-0.155, -0.055, 0.045)
KEY_STRENGTH = {"Basis": 1.0, "Santai": 1.0, "Buka": 1.0,
                "Tunjuk": 0.55, "Kepal": 0.30, "Genggam": 0.35}

def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)

def sculpt(co, side, strength=1.0):
    """Perdalam takik antar-jari + bulatkan ujung, lalu chubby v1."""
    if co.z > -0.54:
        return co
    sign = 1 if side == ".R" else -1
    # bekerja di ruang kiri: cerminkan x untuk .R
    x = -co.x if side == ".R" else co.x
    y, z = co.y, co.z
    depth = smoothstep(0.60, 0.78, -z)
    for gx in GAPS:
        d = x - gx
        w = math.exp(-(d / 0.020) ** 2) * depth * strength
        z += 0.085 * w                       # takik naik = jari terpisah
        x += (0.016 if d >= 0 else -0.016) * w  # celah melebar
    for tx in TIPS:
        d = x - tx
        w = math.exp(-(d / 0.030) ** 2) * depth * strength
        z -= 0.012 * w                       # ujung jari membulat turun
    co2 = Vector((-x if side == ".R" else x, y, z))
    # chubby v1
    t = min(1.0, (-0.54 - co2.z) / 0.10)
    cx = sign * 0.008
    out = Vector((
        cx + (co2.x - cx) * (1 + 0.58 * t),
        -0.075 + (co2.y + 0.075) * (1 + 0.30 * t),
        -0.56 + (co2.z + 0.56) * (1 - 0.30 * t),
    ))
    # Susutkan jari lama ke pangkal telapak; lobus jari eksplisit
    # (ditambah di bawah) yang membentuk empat jari trial v2.
    if out.z < -0.54:
        k = smoothstep(0.54, 0.78, -out.z)
        out.z = -0.54 + (out.z + 0.54) * (1 - 0.82 * k)
        out.x = cx + (out.x - cx) * (1 - 0.35 * k)
    return out

for side in (".L", ".R"):
    obj = bpy.data.objects["SM_Lengan" + side]
    for v in obj.data.vertices:
        v.co = sculpt(v.co, side, 1.0)
    if obj.data.shape_keys:
        for kb in obj.data.shape_keys.key_blocks:
            s = KEY_STRENGTH.get(kb.name, 1.0)
            for d in kb.data:
                d.co = sculpt(d.co, side, s)
    obj.data.update()

# --- Garis lekukan melengkung organik cokelat tegas ---
mat = bpy.data.materials.new("Trial Garis Jari V2")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.23, 0.12, 0.07, 1)
bsdf.inputs["Roughness"].default_value = 0.9

def groove(name, side, points, radius=0.0045):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"; cu.bevel_depth = radius; cu.bevel_resolution = 3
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

def chubby_x(x_left, side):
    """x ruang-kiri sesudah sculpt+chubby (t=1 di daerah jari)."""
    sign = 1 if side == ".R" else -1
    x = -x_left if side == ".R" else x_left
    cx = sign * 0.008
    return cx + (x - cx) * 1.58

# --- Telapak + empat lobus jari eksplisit (ibu jari + 3 jari) ---
from mathutils import Matrix
def flat_mat(name, color):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = 1.0
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs[0])
    return m
cream = flat_mat("Trial Paw Krem V2", (0.99, 0.93, 0.85))
ink = flat_mat("Trial Paw Outline V2", (0.45, 0.29, 0.18))

def lobe(name, side, center_left, radii, material, tilt=0.0):
    """Ellipsoid di ruang lokal lengan; center_left dalam ruang kiri."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=1.0)
    ob = bpy.context.active_object
    ob.name = name
    cx = -center_left[0] if side == ".R" else center_left[0]
    local = (Matrix.Translation((cx, center_left[1], center_left[2]))
             @ Matrix.Rotation(tilt if side == ".L" else -tilt, 4, "Y")
             @ Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0)))
    # Bake ke mesh: objek harus se-transform lengan agar deform armature benar
    ob.data.transform(local)
    ob.data.update()
    ob.matrix_world = bpy.data.objects["SM_Lengan" + side].matrix_world.copy()
    ob.data.materials.append(material)
    vg = ob.vertex_groups.new(name="Hand" + side)
    vg.add(list(range(len(ob.data.vertices))), 1.0, "REPLACE")
    mod = ob.modifiers.new("Arm", "ARMATURE"); mod.object = arm
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob

# (pusat x ruang-kiri, pusat z, radius x, radius z, miring)
FINGERS = [(-0.215, -0.800, 0.043, 0.080, 0.12),
           (-0.115, -0.830, 0.046, 0.090, 0.04),
           (-0.015, -0.830, 0.046, 0.090, -0.04),
           (0.105, -0.755, 0.048, 0.075, -0.55)]  # ibu jari, lebih tinggi+ miring
for side in (".L", ".R"):
    # outline cokelat: salinan lebih besar sedikit di belakang
    lobe("Trial V2 Telapak Outline" + side, side,
         (-0.055, -0.088, -0.705), (0.158, 0.088, 0.112), ink)
    lobe("Trial V2 Telapak" + side, side,
         (-0.055, -0.100, -0.705), (0.150, 0.088, 0.105), cream)
    for i, (fx, fz, rx, rz, tilt) in enumerate(FINGERS):
        lobe(f"Trial V2 Jari Outline {i}{side}", side,
             (fx, -0.088, fz), (rx * 1.14, 0.050, rz * 1.08), ink, tilt)
        lobe(f"Trial V2 Jari {i}{side}", side,
             (fx, -0.100, fz), (rx, 0.050, rz), cream, tilt)
    # garis celah melengkung di antara jari, di permukaan depan
    for i, gx in enumerate((-0.150, -0.060, 0.032)):
        x = -gx if side == ".R" else gx
        pts = [(x, -0.150, -0.720),
               (x + (0.008 if side == ".L" else -0.008), -0.162, -0.770),
               (x, -0.150, -0.820)]
        groove(f"Trial V2 Lekuk {i}{side}", side, pts, 0.004)
    # lekukan telapak melengkung seperti referensi 2D
    pts = [((-x if side == ".R" else x), -0.185, z) for x, z in
           ((-0.140, -0.675), (-0.060, -0.650), (0.020, -0.655), (0.070, -0.685))]
    groove("Trial V2 Lekuk Telapak" + side, side, pts, 0.0038)

bpy.context.view_layer.update()
hw = arm.matrix_world @ arm.pose.bones["Hand.L"].head
camera(scene, "CamFront", (0, -6, 0.95), FRONT, 2.3); shot(scene, "v2_front")
camera(scene, "CamHand", (hw.x - 0.04, hw.y - 3, hw.z - 0.08), FRONT, 0.72); shot(scene, "v2_hand")
camera(scene, "CamSide", (6, 0, 0.95), (math.radians(90), 0, math.radians(90)), 2.3)
shot(scene, "v2_side")
act = bpy.data.actions.get("AN_Popo_49_present")
if act and arm.animation_data:
    arm.animation_data.action = act
    scene.frame_set(40)
    camera(scene, "CamPose", (0, -6, 0.95), FRONT, 2.3); shot(scene, "v2_pose")
    arm.animation_data.action = None
    scene.frame_set(1)

trial_dir = ROOT / "shared/characters/popo/trial"
for ob in bpy.data.objects:
    ob.select_set(ob.type in ("MESH", "ARMATURE", "CURVE"))
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(
    filepath=str(trial_dir / "popo_tangan_trial_v2.glb"),
    export_format="GLB", use_selection=True, export_apply=False,
    export_animations=False, export_skins=True, export_morph=True)
meta = json.loads((ROOT / "shared/characters/popo/popo_showcase_meta.json").read_text())
meta.update(id="popo_tangan_trial_v2",
            title="Popo · Trial Tangan 4 Jari V2 (belum live)",
            glb="/shared/characters/popo/trial/popo_tangan_trial_v2.glb")
(trial_dir / "popo_tangan_trial_v2_meta.json").write_text(json.dumps(meta, indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(trial_dir / "Popo_Tangan_Trial_V2.blend"))
print("TRIAL V2 DONE", trial_dir)
