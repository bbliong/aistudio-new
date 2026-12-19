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
COLS = 53
# width, gape, muzzle dip, corner lift, upper teeth, lower teeth, tongue, bite, asymmetry, roundness, dimple, z_off
POSES = {
    "Basis":     (.196, 0,    .028, .034, 0,   0,    0,   0,     0,    0,   .30, 0),
    "Jaw Mid":   (.216, .122, .016, .032, .26, .08, .40, 0,     0,   .12, .50, .012),
    "Jaw Open":  (.236, .184, .006, .026, .26, .15, .44, 0,     0,   .18, .55, .020),
    "Mouth A":   (.202, .168, .004,-.008, .25, .12, .42, 0,     0,   .38, .12, .016),
    "Mouth I":   (.232, .092, .006, .036, .50, .50, 0,   .0048, 0,   .12, .65, .010),
    "Mouth U":   (.074, .094, 0,   -.034, 0,   0,   .14, 0,     0,   1.0, 0,   .008),
    "Mouth E":   (.210, .126, .008, .024, .32, .12, .36, 0,     0,   .14, .45, .012),
    "Mouth O":   (.132, .174, 0,   -.048, .22, .14, .36, 0,     0,   1.0, 0,   .016),
    "Mouth MBP": (.134, 0,    .006,-.010, 0,   0,   0,   0,     0,   0,   0,   0),
    "Mouth FV":  (.164, .062, .008,-.002, .80, .12, 0,   0,     0,   .08, .20, .006),
    "Mouth SZ":  (.200, .078, .006, .014, .48, .48, 0,   .0042, 0,   .16, .35, .008),
    "Mouth L":   (.168, .126, .006,-.006, .24, .10, .72, 0,     0,   .26, .12, .012),
    "Mouth TD":  (.174, .094, .008, .008, .30, .14, .48, 0,     0,   .18, .22, .008),
    "Smile":     (.236, 0,    .026, .066, 0,   0,   0,   0,     0,   0,   .85, .006),
    "Grin":      (.242, .104, .006, .048, .50, .50, 0,   .0048, 0,   .10, .82, .012),
    "Laugh":     (.256, .186, .002, .054, .26, .06, .44, 0,     0,   .16, .92, .022),
    "Frown":     (.172, 0,    .002,-.072, 0,   0,   0,   0,     0,   0,   0,   -.004),
    "Quiver":    (.162, .052, .004,-.054, .14, .12, .26, 0,     0,   .16, 0,   0),
    "Snarl":     (.206, .098,-.006,-.050, .78, .22, .08, 0,     .018,.08, .15, .006),
    "Smirk.L":   (.204, 0,    .014, .022, 0,   0,   0,   0,     .056,0,   .42, .004),
    "Smirk.R":   (.204, 0,    .014, .022, 0,   0,   0,   0,    -.056,0,   .42, .004),
}
# Top-to-bottom bands: outer ink, upper teeth, teeth/bite ink, cavity, tongue ink, tongue top, tongue hl, tongue bot, low-teeth ink, lower teeth, outer ink
MATERIALS = (2, 3, 2, 0, 2, 1, 4, 1, 2, 3, 2)


def _clamp01(v):
    return 0.0 if v < 0.0 else (1.0 if v > 1.0 else v)


def geometry(project, name):
    width, gape, dip, lift, teeth, low_teeth, tongue, bite, bias, oval, dimple, z_off = POSES[name]
    rows = [[] for _ in range(len(MATERIALS) + 1)]
    arch_cols = COLS - 4
    z_base = 1.86 + z_off
    for col in range(COLS):
        if col < 2:
            # Left cheek dimple curl "(" hugging corner cleanly with X strictly increasing (col 0 -> 1 -> 2).
            corner_z = z_base + lift - bias
            d = _clamp01(dimple * (1.0 - max(0.0, -bias / 0.056) * 0.75))
            if col == 0:
                x = -width - 0.008 * d
                zm = corner_z + 0.015 * d
                ht = 0.0028 * d
            else:
                x = -width - 0.007 * d
                zm = corner_z + 0.004 * d
                ht = 0.0046 * d
            zs = (zm + ht,) + (zm - ht,) * len(MATERIALS)
        elif col >= COLS - 2:
            # Right cheek dimple curl ")" with X strictly increasing (COLS-3 -> COLS-2 -> COLS-1).
            corner_z = z_base + lift + bias
            d = _clamp01(dimple * (1.0 - max(0.0, bias / 0.056) * 0.75))
            if col == COLS - 2:
                x = width + 0.007 * d
                zm = corner_z + 0.004 * d
                ht = 0.0046 * d
            else:
                x = width + 0.008 * d
                zm = corner_z + 0.015 * d
                ht = 0.0028 * d
            zs = (zm + ht,) + (zm - ht,) * len(MATERIALS)
        else:
            i = col - 2
            a = pi * (i / (arch_cols - 1) - 0.5)
            t, c = sin(a), max(0.0, cos(a))
            x = width * t
            u = abs(t)
            top = z_base - dip * 4 * u * (1 - u) + lift * ((1 - oval) * (u ** 1.5) + oval * (1 - c)) + bias * t
            if name == "Quiver":
                top += 0.009 * sin(4 * pi * t)
            # Canvas-matched plump shapes: squircle D for smiles/vowels, smooth oval for O/U, rounded capsule when clenched
            squircle = max(0.0, 1.0 - (u ** 3.4)) ** 0.48
            round_oval = max(0.0, 1.0 - (u ** 2.1)) ** 0.55
            capsule = max(0.0, 1.0 - (u ** 5.2)) ** 0.36
            if bite > 0.0:
                shape_curve = capsule
            else:
                shape_curve = (1.0 - oval) * squircle + oval * round_oval
            height = gape * shape_curve
            if name.startswith("Smirk"):
                height *= max(0.0, 1.0 + t * bias / 0.056)
            rim = 0.0102 * (1.0 - 0.48 * (u ** 8))
            low = top - height

            if bite > 0.001 and height > 0.006:
                # Clenched Bluey teeth capsule: white upper half + horizontal bite ink line + white lower half
                bite_band = min(height * 0.25, bite * max(0.0, 1.0 - 0.55 * (u ** 4)))
                half_teeth = max(0.0, 0.5 * (height - bite_band))
                z_mid_top = top - half_teeth
                z_mid_bot = z_mid_top - bite_band
                zs = (
                    top + rim,
                    top,
                    z_mid_top,
                    z_mid_bot,
                    z_mid_bot,
                    z_mid_bot,
                    z_mid_bot,
                    z_mid_bot,
                    z_mid_bot,
                    z_mid_bot,
                    low,
                    low - rim,
                )
            else:
                teeth_band = height * teeth * (1.0 - 0.14 * t * t)
                t_ink = 0.0040 if (teeth > 0.02 and teeth_band > 0.005) else 0.0
                low_teeth_band = height * low_teeth * max(0.0, 1.0 - 0.24 * t * t)
                lt_ink = 0.0036 if (low_teeth > 0.02 and low_teeth_band > 0.004) else 0.0
                z_up_end = top - teeth_band - t_ink
                z_low_end = low + low_teeth_band + lt_ink
                avail = max(0.0, z_up_end - z_low_end)
                mound = max(0.0, 1.0 - (u / 0.72) ** 2)
                tongue_h = min(avail * 0.68, height * tongue * (mound ** 0.78))
                tong_ink = (
                    0.0044
                    if (tongue_h > 0.006 and avail - tongue_h > 0.005)
                    else min(0.0044, max(0.0, avail - tongue_h))
                )
                # Glossy pink tongue highlight island centered in upper ~55% of tongue mound
                hl_mound = max(0.0, 1.0 - (u / 0.36) ** 2)
                hl_h = tongue_h * 0.32 * hl_mound if tongue_h > 0.012 else 0.0
                hl_bot = z_low_end + tongue_h * 0.44
                hl_top = hl_bot + hl_h
                zs = (
                    top + rim,
                    top,
                    top - teeth_band,
                    z_up_end,
                    z_low_end + tongue_h + tong_ink,
                    z_low_end + tongue_h,
                    hl_top,
                    hl_bot,
                    z_low_end,
                    low + low_teeth_band,
                    low,
                    low - rim,
                )
        for row, z in zip(rows, zs):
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
