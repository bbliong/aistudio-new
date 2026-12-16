"""Add a reusable Bluey-inspired expressive performance to the Popo Halo rig.

Run on halo-mata-hitam/Popo_Halo.blend and save to the separate bluey-motion
folder with its four matching PNGs. The smile has its own animated lid mask.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

import bpy


FPS = 24
END = 193
SMILE = "Kelopak Senyum"


def smile_eyes(arm):
    """Close over the pupil in eye-local space, preserving the oval outline."""
    head = arm.pose.bones["Head"]
    head[SMILE] = 0.0
    head.id_properties_ui(SMILE).update(
        min=0.0, max=1.0, default=0.0,
        description="Tutup kedua mata dengan kelopak melengkung saat Popo tersenyum",
    )
    for side in (".L", ".R"):
        eye = bpy.data.objects["SM_Mata" + side]
        mesh = eye.data
        # Signed height relative to the smile arc, independent of pupil UVs.
        name = "Lengkung senyum"
        arc = mesh.attributes.get(name) or mesh.attributes.new(name, "FLOAT", "POINT")
        for v in mesh.vertices:
            x, _, z = v.co
            arc.data[v.index].value = z - 0.043 + 0.080 * (x / 0.183) ** 2

        tree = mesh.materials[0].node_tree
        emit = next(n for n in tree.nodes if n.type == "EMISSION")
        if tree.nodes.get(name):
            continue
        # Keep eyelash and lid geometry in sync even if a blink overlaps
        # a smile. Lashes follow the driven shape keys of the eye.
        def add_control(driver):
            control = driver.variables.new()
            control.name = "smile"
            control.type = "SINGLE_PROP"
            control.targets[0].id = arm
            control.targets[0].data_path = head.path_from_id() + f'["{SMILE}"]'

        for curve in mesh.shape_keys.animation_data.drivers:
            add_control(curve.driver)
            curve.driver.expression = f"({curve.driver.expression})*(1-smile)"
        original = emit.inputs[0].links[0].from_socket
        attr = tree.nodes.new("ShaderNodeAttribute")
        attr.attribute_name = attr.name = name
        attr.location = (-800, 840)

        def node(kind, label, x, y, *args):
            n = tree.nodes.new("ShaderNodeMixRGB" if kind == "MIX" else "ShaderNodeMath")
            if kind != "MIX":
                n.operation = kind
            n.location = (x, y)
            n.label = label
            for socket, value in zip(n.inputs, args):
                if isinstance(value, bpy.types.NodeSocket):
                    tree.links.new(value, socket)
                else:
                    socket.default_value = value
            return n.outputs[0]

        # The two moving edges meet at the arch. The ink stays equally
        # thick when the lids touch. Soften each edge by about one pixel.
        distance = node("ABSOLUTE", "Jarak ke lipatan", -570, 840, attr.outputs["Fac"])
        edge = node("SUBTRACT", "Bukaan mata", -360, 840, distance, 0.31)
        driver = edge.node.inputs[1].driver_add("default_value").driver
        add_control(driver)
        driver.expression = "0.31*(1-smile)"
        cover = node("MULTIPLY_ADD", "Tepi dalam", -140, 840, edge, 180.0, 1.65)
        skin = node("MULTIPLY_ADD", "Tepi luar", -140, 560, edge, 180.0, -0.65)
        cover.node.use_clamp = skin.node.use_clamp = True
        lid = node("MIX", "Garis dan kelopak", 80, 660, skin,
                   (0.027, 0.012, 0.009, 1), (0.96, 0.69, 0.49, 1))
        color = node("MIX", SMILE, 490, 460, cover, original, lid)
        tree.links.new(color, emit.inputs[0])
        emit.location = (710, 460)
        next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL").location = (930, 460)


def build_action(arm):
    from popo_dance import choreograph
    from popo_paws import sculpt, animate_hands

    anim = arm.animation_data_create()
    for track in list(anim.nla_tracks):
        for strip in track.strips:
            strip.action.use_fake_user = True
        anim.nla_tracks.remove(track)
    action = bpy.data.actions.new("AN_Popo_Bluey_Expressive")
    anim.action = action
    for bone in arm.pose.bones:
        bone.matrix_basis.identity()
    for side in (".L", ".R"):
        sculpt(arm, side)
    choreograph(arm.pose.bones, SMILE)
    animate_hands(arm)
    curves = action.layers[0].strips[0].channelbags[0].fcurves
    for curve in curves:
        for key in curve.keyframe_points:
            key.interpolation = "CONSTANT" if "--block" in sys.argv else "BEZIER"
            key.handle_left_type = key.handle_right_type = "AUTO_CLAMPED"
        curve.update()
    anim.action = None
    track = anim.nla_tracks.new()
    track.name = "Popo • Ekspresi"
    track.strips.new(action.name, 1, action)
    return action


def main():
    arm = bpy.data.objects.get("ARM_Popo")
    if arm is None:
        raise RuntimeError("ARM_Popo tidak ditemukan")
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = END - 1
    scene.frame_set(1)
    for marker in list(scene.timeline_markers):
        scene.timeline_markers.remove(marker)
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    for frame, name in ((1, "Siap"), (6, "Lirik"), (15, "Ancang-ancang"),
                        (22, "Tendang"), (32, "Ganti tumpuan"), (62, "Tahan"),
                        (78, "Kedip"), (87, "Melirik balik"), (95, "Kedua tangan bertemu"),
                        (101, "Tertawa"), (108, "Buka tangan"),
                        (117, "Tekuk lutut"), (127, "Berputar"), (137, "Mendarat"),
                        (151, "Lompat bintang"), (161, "Redam"), (177, "Senyum")):
        scene.timeline_markers.new(name, frame=frame)
    # Near frontal staging keeps both arms visible through alternating kicks.
    cam = scene.camera
    angle = math.radians(-9)
    cam.rotation_euler.z = angle
    cam.location = (7 * math.sin(angle), -7 * math.cos(angle), 1.46)
    cam.data.ortho_scale = 2.94
    scene.render.filepath = "//../../../out/halo_cats/bluey-popo-motion/popo_"
    smile_eyes(arm)
    action = build_action(arm)
    # Store the source and intent in the blend for future retargeting.
    scene["bluey_reference"] = "Yoga_Ball_Full_Episode_Bluey-vAdXLDVkjVA-potong.webm"
    scene["bluey_motion_notes"] = "Lean, gaze lead, side-eye, blink, laugh, weight shift, tail overlap"
    scene["bluey_action"] = action.name
    scene.frame_set(1)

    out = Path(sys.argv[-1]) if len(sys.argv) > 1 else Path("Popo_Bluey_Expressive.blend")
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.resolve() == Path(bpy.data.filepath).resolve():
        raise ValueError("Pilih tujuan terpisah dari file sumber")
    for image in bpy.data.images:
        if image.source == "FILE":
            if not (out.parent / image.name).is_file():
                raise FileNotFoundError(out.parent / image.name)
            image.filepath_raw = "//" + image.name
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()), relative_remap=False, compress=True)
    print(f"SAVED {out.resolve()} ACTION={action.name} FRAMES={END}")


if __name__ == "__main__":
    main()
