"""Create a separate Halo pack with plain white eyes and black pupils."""

import argparse
import shutil
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from poses import update_previews
from profiles import CATS, PALETTES
from render import setup


def use_eye_texture(eye, side):
    # Keep the original animated UV coordinates and remove any iris or glint shader.
    material = eye.data.materials[0].copy()
    eye.data.materials[0] = material
    material.name = "Mata hitam putih" + side
    tree = material.node_tree
    texture = next(n for n in tree.nodes if n.type == "TEX_IMAGE")
    emit = next(n for n in tree.nodes if n.type == "EMISSION")
    output = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL")
    # The round Ido portrait already has a separate blink driver on each eye.
    mix = emit.inputs[0].links[0].from_node
    if mix.type != "MIX_RGB" or mix.blend_type != "MIX":
        mix = tree.nodes.new("ShaderNodeMixRGB")
        mix.location = (texture.location.x + 310, texture.location.y)
        emit.location.x = mix.location.x + 230
        output.location.x = emit.location.x + 220
        driver = mix.inputs[0].driver_add("default_value").driver
        var = driver.variables.new()
        var.name = "blink"
        var.type = "SINGLE_PROP"
        target = var.targets[0]
        target.id_type = "KEY"
        target.id = eye.data.shape_keys
        target.data_path = target.id.key_blocks["Blink" + side].path_from_id("value")
        driver.expression = "max(0, (blink-0.90)*10)"
    mix.inputs[2].default_value = (0, 0, 0, 1)
    tree.links.new(texture.outputs[0], mix.inputs[1])
    tree.links.new(mix.outputs[0], emit.inputs[0])
    # Preserve every connected input, including the animated gaze offset.
    keep = {output}
    pending = list(keep)
    while pending:
        node = pending.pop()
        for socket in node.inputs:
            for link in socket.links:
                if link.from_node not in keep:
                    keep.add(link.from_node)
                    pending.append(link.from_node)
    for node in list(tree.nodes):
        if node not in keep:
            tree.nodes.remove(node)


def read_portrait(path):
    """Take only geometry and UVs. Each sibling keeps its own materials and rig."""
    bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False)
    portrait = {}
    for name in ("SM_Kepala", "SM_Telinga.L", "SM_Telinga.R", "SM_Mata.L", "SM_Mata.R"):
        obj = bpy.data.objects[name]
        mesh = obj.data
        shapes = mesh.shape_keys.key_blocks if mesh.shape_keys else []
        portrait[name] = (
            [v.co.copy() for v in mesh.vertices],
            {k.name: [v.co.copy() for v in k.data] for k in shapes},
            [loop.uv.copy() for loop in mesh.uv_layers.active.data],
        )
    return portrait


def apply_portrait(portrait):
    for name, (vertices, shapes, uvs) in portrait.items():
        mesh = bpy.data.objects[name].data
        for vert, co in zip(mesh.vertices, vertices, strict=True):
            vert.co = co
        for label, coords in shapes.items():
            block = mesh.shape_keys.key_blocks[label]
            for vert, co in zip(block.data, coords, strict=True):
                vert.co = co
        for loop, uv in zip(mesh.uv_layers.active.data, uvs, strict=True):
            loop.uv = uv
        mesh.update()
    for obj in bpy.context.scene.objects:
        if obj.name.startswith("SM_Pipi"):
            obj.hide_render = obj.hide_viewport = True


def create_pack(key, source, destination, portrait=None):
    name = key.capitalize()
    filename = name + "_Halo.blend"
    target = destination / filename
    destination.mkdir(parents=True, exist_ok=False)
    for texture in ("Body.png", "Body_Outline.png"):
        shutil.copyfile(source / texture, destination / texture)
    bingo = CATS / "bingo"
    shutil.copyfile(bingo / "Bingo_Eye.png", destination / (name + "_Eye.png"))
    shutil.copyfile(bingo / "eye_outline.png", destination / "eye_outline.png")
    bpy.ops.wm.open_mainfile(filepath=str(source / filename), use_scripts=False)
    if key in ("pobi", "pobo"):
        apply_portrait(portrait)
    for side in (".L", ".R"):
        use_eye_texture(bpy.data.objects["SM_Mata" + side], side)
    for image in bpy.data.images:
        if image.source == "FILE":
            assert (destination / image.name).is_file()
            image.filepath_raw = "//" + image.name
    bpy.context.scene.render.filepath = "//../../../out/halo_cats/mono/" + key + "/f_"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True, relative_remap=False)
    with TemporaryDirectory() as temp:
        update_previews(key, Path(temp), path=target)
    setup(key, path=target)
    print(key, "OK", target, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("cats", nargs="+", choices=sorted(set(PALETTES) - {"cupi"}))
    parser.add_argument("--ido-source", type=Path, help="Folder with a custom Ido portrait")
    parser.add_argument("--output", type=Path, default=CATS)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    ido = (args.ido_source or CATS / "ido" / "halo-mata-hitam").resolve()
    portrait = None
    if {"pobi", "pobo"}.intersection(args.cats):
        portrait = read_portrait(ido / "Ido_Halo.blend")
    for cat in args.cats:
        folder = CATS / cat / "halo"
        if cat == "ido":
            folder = ido
        create_pack(cat, folder, args.output.resolve() / cat / "halo-mata-hitam", portrait)
