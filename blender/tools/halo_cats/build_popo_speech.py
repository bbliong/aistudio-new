"""Blender 5.3. Add a deformable mouth to a copy of the eight Popo studies."""
from math import sin, cos, pi
from pathlib import Path
import sys
import json
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_popo_expressive as export

POPO = export.ROOT / "characters/popo"
OUT = export.ROOT / "scenes/bicara"
MODEL = POPO / "Popo.blend"
SOURCE = export.ROOT / "packs/studi-gerak/Popo_Studi.blend"
COLS = 49
# width, gape, muzzle dip, corner lift, upper teeth, tongue, asymmetry, roundness
POSES = {
    "Basis":     (.194, 0,    .044, .031, 0,   0,    0, 0),
    "Jaw Mid":   (.193, .096, .038, .025, .17, .35,  0, 0),
    "Jaw Open":  (.198, .156, .027, .025, .17, .39,  0, 0),
    "Mouth A":   (.162, .151, .012,-.015, .16, .38,  0, .43),
    "Mouth I":   (.202, .063, .012, .034, .69, .06,  0, 0),
    "Mouth U":   (.059, .081, 0,   -.041, 0,   .05,  0, 1),
    "Mouth E":   (.179, .098, .015, .017, .29, .31,  0, .08),
    "Mouth O":   (.089, .149, 0,   -.075, 0,   .23,  0, 1),
    "Mouth MBP": (.128, 0,    .009,-.012, 0,   0,    0, 0),
    "Mouth FV":  (.143, .048, .012,-.006, .79, 0,    0, 0),
    "Mouth SZ":  (.172, .056, .008, .009, .47, .04,  0, .22),
    "Mouth L":   (.138, .108, .009,-.011, .17, .82,  0, .28),
    "Mouth TD":  (.150, .075, .011, .002, .27, .50,  0, .18),
    "Smile":     (.205, 0,    .038, .055, 0,   0,    0, 0),
    "Grin":      (.213, .094, .017, .056, .94, 0,    0, 0),
    "Laugh":     (.215, .161, .011, .043, .22, .42,  0, .1),
    "Frown":     (.151, 0,    .002,-.083, 0,   0,    0, 0),
    "Quiver":    (.143, .033, .006,-.065, 0,   .26,  0, 0),
    "Snarl":     (.184, .079,-.008,-.058, .84, .03, .018, 0),
    "Smirk.L":   (.178, .022, .021, .013, 0,   0,   .052, 0),
    "Smirk.R":   (.178, .022, .021, .013, 0,   0,  -.052, 0),
}
# Cross-section through the line, teeth, throat and tongue, from top to bottom.
MATERIALS = (2, 3, 0, 0, 1, 2)


def geometry(project, name):
    width, gape, dip, lift, teeth, tongue, bias, oval = POSES[name]
    rows = [[] for _ in range(len(MATERIALS)+1)]
    for i in range(COLS):
        a = pi * (i/(COLS-1) - .5)
        t, c = sin(a), max(0, cos(a))
        x = width*t
        u = abs(t)
        top = 1.86 - dip*4*u*(1-u) + lift*((1-oval)*u*u + oval*(1-c)) + bias*t
        if name == "Quiver":
            top += .009*sin(4*pi*t)
        height = gape*((1-oval)*c**2 + oval*c)
        if name.startswith("Smirk"):
            height *= max(0, 1 + t*bias/.052)
        rim = .008*(1-.60*u**8)
        band = height*teeth*(1-.3*t*t)
        pink = height*tongue*max(0, 1-1.6*t*t)
        low = top-height
        for row, z in zip(rows, (top+rim, top, top-band, (top-band+low+pink)/2,
                                 low+pink, low, low-rim)):
            row.append(project(x, z))
    return sum(rows, [])


def flat_color(name, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*color, 1)
    nodes = mat.node_tree.nodes
    nodes.clear()
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = mat.diffuse_color
    output = nodes.new("ShaderNodeOutputMaterial")
    mat.node_tree.links.new(emission.outputs[0], output.inputs["Surface"])
    return mat


def build():
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    scene = bpy.context.scene
    scene.frame_set(1)
    obj = bpy.data.objects["SM_Rongga mulut"]
    head = bpy.data.objects["SM_Kepala"]
    transform = head.matrix_world.inverted() @ obj.matrix_world
    inverse = transform.inverted()
    direction = transform.to_3x3() @ Vector((0,1,0))

    def project(x,z):
        # Keep the graphic attached to the curved face, with room for interpolation.
        ok, hit, _, _ = head.ray_cast(transform @ Vector((x,-1,z)), direction)
        assert ok, (x,z)
        return x, (inverse @ hit).y-.014, z

    faces = []
    for row in range(len(MATERIALS)):
        for i in range(COLS-1):
            j = row*COLS+i
            faces.append((j,j+COLS,j+COLS+1,j+1))
    mesh = bpy.data.meshes.new("Rongga bicara")
    mesh.from_pydata(geometry(project, "Basis"), [], faces)
    for mat in obj.data.materials:
        mesh.materials.append(mat)
    # The original smile uses an atlas UV. The new deforming contour has no UV.
    ink = flat_color("Kontur mulut Popo", (.175,.048,.023))
    mesh.materials[2] = ink
    bpy.data.objects["Mulut"].data.materials[0] = ink
    mesh.materials.append(flat_color("Gigi Popo", (1,.94,.80)))
    for p in mesh.polygons:
        p.material_index = MATERIALS[p.index//(COLS-1)]
    mesh.update()
    obj.data = mesh
    for name in ("Senyum.L","Senyum.R"):
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
    rig = bpy.data.objects["ARM_Popo"]
    ctrl = rig.pose.bones["Head"]
    ctrl["Mulut Manual"] = 0.0
    ctrl.id_properties_ui("Mulut Manual").update(min=0,max=1,description="1 untuk shape keys, 0 untuk Jaw Open")
    for name in POSES:
        key = obj.shape_key_add(name=name, from_mix=False)
        if name == "Basis":
            continue
        key.value = 0.0
        for pt, xyz in zip(key.data, geometry(project,name)):
            pt.co = xyz
        if name in ("Jaw Mid","Jaw Open"):
            drv = key.driver_add("value").driver
            for variable, prop in (("v","Jaw Open"), ("m","Mulut Manual")):
                var = drv.variables.new()
                var.name = variable
                var.targets[0].id = rig
                var.targets[0].data_path = f'pose.bones["Head"]["{prop}"]'
            drv.expression = "(1-m)*max(0,1-abs(2*v-1))" if name=="Jaw Mid" else "(1-m)*max(0,2*v-1)"
    OUT.mkdir(exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene.frame_set(1)
    assert all(key.value == 0 for key in mesh.shape_keys.key_blocks if key.name not in ("Basis","Jaw Mid","Jaw Open"))
    bpy.ops.wm.save_as_mainfile(filepath=str(MODEL), compress=True)


def export_web():
    timeline = json.loads((SOURCE.parent/"studi.json").read_text(encoding="utf8"))["studies"]
    beats = [{"frame": s["start"], "label": s["action"]} for s in timeline]
    export.main(MODEL, OUT/"popo_bicara.glb", OUT/"popo_bicara.json", timeline[-1]["end"], beats,
                dict(id="popo_bicara", title="Popo · Bicara", studies=timeline,
                     mouthShapes=list(POSES)[1:]), standalone=True)


if __name__ == "__main__":
    build()
    export_web()
