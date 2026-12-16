"""Build character variants from the editable Popo performance (Blender 5.3)."""

import shutil
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from coats import bake, paint_uv
from details import bell, flat, makeup, silhouette
from profiles import CATS, PALETTES, SOURCE, profile, rgba


def uv_and_color(key, folder):
    d = bpy.data
    for im in list(d.images):
        if im.source != "FILE":
            continue
        name = im.name.replace("Popo_Eye", key.capitalize() + "_Eye")
        if name not in ["Body.png", "Body_Outline.png"]:
            shutil.copyfile(SOURCE.parent / im.name, folder / name)
        im.name = name
        im.filepath = str(folder / name)
        im.reload()
        assert im.size[0] > 0
    for ob in bpy.context.scene.objects:
        if ob.type != "MESH" or not ob.data.uv_layers:
            continue
        me = ob.data
        if not ob.name.startswith("SM_") or ob.name.startswith("SM_Mata"):
            continue
        uv = me.uv_layers.active
        if not uv:
            continue
        pts = [(ob.matrix_world @ v.co) * 200 for v in me.vertices]
        for f in me.polygons:
            for idx in f.loop_indices:
                pt = pts[me.loops[idx].vertex_index]
                u, v = paint_uv(ob.name, *pt)
                if ob.name.startswith("SM_Telinga") and f.normal.y > 0:
                    u, v = paint_uv(
                        ob.name, 70 if ob.name.endswith(".L") else -70, 0, 482
                    )
                uv.data[idx].uv = (u / 1024, 1 - v / 1024)
    for n, (x, y) in {
        "09": (900, 660),
        "10": (777, 671),
        "11": (183, 738),
        "12": (760, 804),
    }.items():
        mat = next(m for m in d.materials if m.name.startswith(n + " "))
        vec = next(v for v in mat.node_tree.nodes if v.type == "COMBXYZ")
        vec.inputs[0].default_value = x / 1024
        vec.inputs[1].default_value = 1 - y / 1024
    for o in list(bpy.context.scene.objects):
        if o.name.startswith("Bintik") and key != "popo":
            o.hide_render = o.hide_viewport = True
        if o.name.startswith("SM_Rumbai") and key in (
            "ireng",
            "ido",
            "pobi",
            "pobo",
            "bobol",
        ):
            o.hide_render = o.hide_viewport = True
    # Correct gaze in object space when scaling the rig.
    eye = d.materials["03 • Mata | UV"]
    nt = eye.node_tree
    vec = next(n for n in nt.nodes if n.type == "VECT_TRANSFORM")
    sep = next(n for n in nt.nodes if n.type == "SEPXYZ")
    unit = nt.nodes.new("ShaderNodeVectorMath")
    unit.operation = "NORMALIZE"
    unit.location = (-1450, -520)
    nt.links.new(vec.outputs[0], unit.inputs[0])
    nt.links.new(unit.outputs[0], sep.inputs[0])
    if key == "cupi":
        for sf, col in [(".R", "C1DEEA"), (".L", "FFF7F0")]:
            m = eye.copy()
            m.name = "03 • Cupi " + sf
            nodes = m.node_tree.nodes
            tex = next(n for n in nodes if n.type == "TEX_IMAGE")
            emit = next(n for n in nodes if n.type == "EMISSION")
            ramp = nodes.new("ShaderNodeValToRGB")
            ramp.location = (220, -210)
            ramp.color_ramp.elements[0].position = 0.015
            ramp.color_ramp.elements[0].color = rgba("2A2524")
            ramp.color_ramp.elements[1].position = 0.78
            ramp.color_ramp.elements[1].color = rgba(col)
            m.node_tree.links.new(tex.outputs[0], ramp.inputs[0])
            m.node_tree.links.new(ramp.outputs[0], emit.inputs[0])
            d.objects["SM_Mata" + sf].data.materials[0] = m
    if key in (
        "poncat",
        "pontu",
        "ireng",
        "ido",
        "belang",
        "pobi",
        "pobo",
        "bobol",
        "bambang",
    ):
        d.objects["Kilau hidung"].data.materials[0] = flat("Kilau hangat", "8C7370")
    if key in ("belang", "ido", "ireng", "poncat", "pontu", "bobol"):
        # Preserve individual paw lines even on socks of another colour.
        cream = flat("Garis kaus kaki", "C7946D")
        for o in bpy.context.scene.objects:
            if o.name.startswith("Jari ") and (
                key in ("belang", "bobol")
                or (key in ("poncat", "pontu") and o.name.startswith("Jari kaki"))
            ):
                o.data.materials[0] = cream


def customize(key, folder):
    d = bpy.data
    s = bpy.context.scene
    name = key.capitalize()
    prof = profile(key)
    sc = prof["defaultScale"]
    rig = d.objects["ARM_Popo"]
    s.frame_set(1)
    bpy.ops.object.mode_set(mode="OBJECT")
    rig.data.pose_position = "REST"
    bpy.context.view_layer.update()
    silhouette(key)
    uv_and_color(key, folder)
    rig.data.pose_position = "POSE"
    bpy.context.view_layer.update()
    makeup(key, prof, rig)
    if key == "bambang":
        bell(rig)
    rig.name = "ARM_" + name
    rig.data.name = name + " • Skeleton"
    s.name = name + " • Halo!"
    for k, v in prof.items():
        rig[k] = v
    for o in list(s.objects):
        if o.name.startswith(("SM_Kontak ", "SM_Bayangan")) and o.animation_data:
            for fc in o.animation_data.drivers:
                fc.driver.expression = fc.driver.expression.replace(
                    "height-", f"height/{sc}-"
                )
        if o.type == "CAMERA":
            o.location *= sc
            o.data.ortho_scale *= sc
    # Apply canonical height to all controls and the floor shadows together.
    master = d.objects.new(name + " • Skala", None)
    d.collections["00  •  Popo"].objects.link(master)
    for o in list(s.objects):
        if o == rig or o.name.startswith(("SM_Kontak ", "SM_Bayangan")):
            o.parent = master
    master.scale = (sc, sc, sc)
    master.empty_display_size = 0.05
    for col in list(d.collections):
        col.name = col.name.replace("Popo", name)
    for act in list(d.actions):
        act.name = act.name.replace("Popo", name)
        if act.asset_data:
            act.asset_data.description = act.asset_data.description.replace(
                "Popo", name
            )
            for tag in act.asset_data.tags:
                tag.name = name
    for o in list(s.objects):
        if o.name == "Popo":
            o.name = name
        for mod in o.modifiers:
            mod.name = mod.name.replace("Popo", name)
    doc = d.texts["MULAI DI SINI"]
    intro = doc.as_string().replace("Popo", name).replace("POPO", name.upper())
    doc.clear()
    doc.write(name + "   /   " + prof["sizeClass"] + "   /   " + str(sc) + "\n" + intro)
    s.render.filepath = "//../../../out/halo_cats/" + key + "/frames/f_"
    for im in d.images:
        if im.source == "FILE":
            im.filepath_raw = "//" + im.name
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")
    s.frame_set(1)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(
        filepath=str(folder / (name + "_Halo.blend")),
        compress=True,
        relative_remap=False,
    )


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    keys = [arg for arg in args if arg != "--replace"]
    if not keys or not set(keys) <= PALETTES.keys() or len(keys) != len(set(keys)):
        raise ValueError(f"Choose unique cats from {list(PALETTES)}")
    for key in keys:
        folder = CATS / key / "halo"
        if folder.exists() and any(folder.iterdir()) and "--replace" not in args:
            raise FileExistsError(
                f"{folder} already contains files. Use --replace to rebuild."
            )
    for key in keys:
        folder = CATS / key / "halo"
        folder.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bake(key, folder)
        bpy.ops.wm.open_mainfile(filepath=str(SOURCE), use_scripts=False)
        customize(key, folder)
