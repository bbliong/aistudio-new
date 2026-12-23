"""Read-only pilot comparison. Run Blender in background from the repository root."""
import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[3]
ROSTER = json.loads((ROOT / "docs/animation-production/roster.json").read_text("utf-8"))


def opened(entry, fmt):
    original = fmt == "master"
    path = entry["masterCandidate"] if original else entry["model"]["path"]
    expected = entry["masterSha256"] if original else entry["model"]["sha256"]
    file = ROOT / path
    if hashlib.sha256(file.read_bytes()).hexdigest() != expected:
        raise ValueError(f"Changed source: {path}")
    if original:
        bpy.ops.wm.open_mainfile(filepath=str(file), load_ui=False, use_scripts=False)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(file))
    scene = bpy.context.scene
    scene.frame_set(1)
    arms = [o for o in scene.objects if o.type == "ARMATURE"]
    data = dict(path=path, sha256=expected, scene=scene.name, frame=1, actions=len(bpy.data.actions),
                units=scene.unit_settings.scale_length, rigs=[], meshes=[])
    for arm in arms:
        data["rigs"].append(dict(name=arm.name, scale=list(arm.matrix_world.to_scale()),
            bones=[dict(name=b.name, parent=b.parent.name if b.parent else None,
                        deform=b.bone.use_deform, constraints=[c.type for c in b.constraints])
                   for b in arm.pose.bones]))
        arm.data.pose_position = "REST"
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    snapshots = []
    for o in scene.objects:
        if o.type != "MESH" or o.name.startswith(("WGT_", "Icosphere", "K200Prop_")):
            continue
        arm = o.find_armature()
        ancestor = o.parent
        while not arm and ancestor:
            if ancestor.type == "ARMATURE":
                arm = ancestor
            ancestor = ancestor.parent
        include = not o.hide_render and o.visible_get() and arm is not None
        if not original and entry["id"] != "naoki":
            include = True
        if not original and entry["id"] == "naoki":
            include = bool(arm and arm.name == "SmartRigArmature")
        shapes = o.data.shape_keys
        data["meshes"].append(dict(name=o.name, armature=arm.name if arm else None,
            vertices=len(o.data.vertices), groups=len(o.vertex_groups), displayed=include,
            modifiers=[m.type for m in o.modifiers], materials=[m.name for m in o.material_slots],
            shapes=[k.name for k in shapes.key_blocks] if shapes else []))
        if not include:
            continue
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(graph), depsgraph=graph)
        mesh.transform(o.matrix_world)
        mesh.materials.clear()
        snapshots.append(mesh)
    if not snapshots:
        raise ValueError("No visible rig geometry")
    for o in list(scene.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    points = [v.co for m in snapshots for v in m.vertices]
    low = Vector(min(v[k] for v in points) for k in range(3))
    high = Vector(max(v[k] for v in points) for k in range(3))
    data.update(bounds=[list(low), list(high)], height=high.z-low.z)
    return data, snapshots, (low+high)/2, high-low


def render(output, meshes, center, size):
    scene = bpy.context.scene
    scene.use_nodes = False
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 4
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 2
    scene.render.use_compositing = False
    scene.render.use_sequencer = False
    scene.render.film_transparent = False
    scene.render.resolution_x, scene.render.resolution_y = 1200, 440
    scene.render.resolution_percentage = 100
    scene.render.pixel_aspect_x = scene.render.pixel_aspect_y = 1
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.filepath = str(output)
    scene.world = bpy.data.worlds.new("Inspection")
    scene.world.color = (.32, .38, .46)
    scene.view_settings.view_transform = "AgX"

    def add(name, data):
        obj = bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        return obj

    span = max(size.z * 1.02, math.hypot(size.x, size.y)*1.02)
    for col, angle in enumerate([0, -45, -90]):
        for mesh in meshes:
            obj = add("Study", mesh)
            obj.matrix_world = (Matrix.Translation(((col-1)*span, 0, 0))
                                @ Matrix.Rotation(math.radians(angle), 4, "Z")
                                @ Matrix.Translation(-center))
    cam = add("Camera", bpy.data.cameras.new("QA"))
    scene.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 3.04*span
    cam.location = (0, -5*span, 0)
    cam.rotation_euler.x = math.pi/2
    for direction, power in [((-.6, -1, 1.6), 3.6), ((1, .55, 1), 2.4)]:
        light = add("Sun", bpy.data.lights.new("QA", "SUN"))
        light.data.energy = power
        light.data.angle = .4
        light.rotation_euler = (-Vector(direction)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.render.render(write_still=True)


def compare(cid):
    entry = next(c for c in ROSTER["characters"] if c["id"] == cid)
    folder = ROOT / "production/reviews" / cid / "baseline"
    folder.mkdir(parents=True, exist_ok=True)
    result = {"blender": bpy.app.version_string, "id": cid}
    for fmt in ("master", "glb"):
        data, meshes, center, size = opened(entry, fmt)
        result[fmt] = data
        render(folder / f"{fmt}.png", meshes, center, size)
    target = folder / "blender.json"
    target.write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n", "utf-8")
    print("A1 complete", cid, result["master"]["height"], result["glb"]["height"])


if __name__ == "__main__":
    for character in sys.argv[sys.argv.index("--")+1:]:
        compare(character)
