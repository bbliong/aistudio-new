import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
from mathutils import Vector
from math import cos, sin, pi, radians

import bola_lorong as h
from physical_props import box, oval, empty
from lorong_timing import track
from draw_room import room
from draw_act import act

FRAMES = 200


def grad(obj, axis="Z", strength=0.30):
    """Copy the object's material and multiply its flat emission colour by a
    subtle Generated-coordinate gradient along Z or Y."""
    if obj.type != "MESH" or not obj.data.materials:
        return
    mat = obj.data.materials[0]
    if mat is None or mat.node_tree is None:
        return
    m = mat.copy()
    m.name = mat.name + "_grad"
    obj.data.materials[0] = m
    nt = m.node_tree

    em = next((n for n in nt.nodes if n.type == "EMISSION"), None)
    sock = "Color"
    if em is None:
        em = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if em is None:
            return
        sock = "Emission Color" if "Emission Color" in em.inputs else "Color"

    base = tuple(em.inputs[sock].default_value)[:3]

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = 1.0
    mr.inputs["To Min"].default_value = 1.0 - strength
    mr.inputs["To Max"].default_value = 1.0
    vm = nt.nodes.new("ShaderNodeVectorMath")
    vm.operation = "MULTIPLY"
    vm.inputs[0].default_value = base

    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs[axis], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], vm.inputs[1])
    nt.links.new(vm.outputs["Vector"], em.inputs[sock])


def main():
    h.setup()
    sc = h.scene
    sc.name = "Popo dan Sketsa"
    sc.cycles.device = "GPU"
    sc.render.filepath = "//frames/sketsa_"
    root = empty("Room", None)
    room(root, box, oval)

    # ---- Popo, seated on the bedroom floor -------------------------------
    p = h.load("Popo")
    parent = p.rig.parent or p.rig
    parent.scale = (0.7, 0.7, 0.7)
    parent.location = (0.16, 0.0, -0.252)
    for f in range(1, FRAMES + 1):
        act(p, f, track)
        lift = track(f,(94,0),(104,1),(158,1),(170,0))
        h.fingers(p,f,".L",.32-.25*lift,.36+.55*lift)
        h.fingers(p,f,".R",.24,.48)
        p.rot(f,"Tail.01",0,0,-70)
        p.rot(f,"Tail.02",0,0,-15+8*sin(f*.07))
        for side,k in [(".L",1),(".R",-1)]:
            p.rot(f,"Ear"+side,0,0,k*(3*sin(f*.08)+8*lift))

    # ---- crayon drawing on the floor ------------------------------------
    px, py, pz = 0.68, -0.95, 0.015
    box(root, "Paper", (px, py, pz), (1.45, 1.02, 0.012), "fbf6ea", 0.006)
    top = pz + 0.010

    def fx(x, y, sx, sy, col, rot=0.0):
        o = box(root, "Crayon", (x, y, top), (sx, sy, 0.003), col, 0.0012)
        o.rotation_euler[2] = rot
        return o

    def fo(x, y, rx, ry, col, rot=0.0):
        o = oval(root, "Crayon", (x, y, top), (rx, ry, 0.0015), col)
        o.rotation_euler[2] = rot
        return o

    # sunny flower
    hx, hy = px - 0.28, py + 0.16
    for i in range(6):
        a = i * pi / 3.0
        fo(hx + 0.115 * cos(a), hy + 0.115 * sin(a), 0.095, 0.055,
           "f6b8cd" if i % 2 else "f9d3e0", a)
    fo(hx, hy, 0.075, 0.075, "ffe08a")
    fx(hx, hy - 0.24, 0.035, 0.36, "a8d8a0")
    fo(hx - 0.10, hy - 0.30, 0.10, 0.045, "a8d8a0", radians(30))
    fo(hx + 0.10, hy - 0.34, 0.10, 0.045, "a8d8a0", radians(-30))

    # sun with rays
    sx, sy = px + 0.42, py + 0.33
    fo(sx, sy, 0.10, 0.10, "ffe08a")
    for i in range(8):
        a = i * pi / 4.0
        fx(sx + 0.15 * cos(a), sy + 0.15 * sin(a), 0.020, 0.055, "ffcf5c", a)

    # grass tufts
    for gx, gy, gr in ((-0.18, -0.36, -10), (0.0, -0.40, 0), (0.16, -0.35, 9)):
        fx(hx + gx, py + gy, 0.020, 0.10, "8fc98a", radians(gr))

    # loose crayon strokes
    for dx, dy, ln, wd, rot, col in (
        (-0.60, 0.30, 0.26, 0.018, -18, "9fd4ea"),
        (0.52, -0.42, 0.22, 0.016, 12, "c9b6e4"),
        (-0.50, -0.42, 0.18, 0.014, 8, "f7c6d8"),
        (0.10, 0.44, 0.30, 0.014, -4, "a8d8a0"),
        (-0.20, -0.46, 0.16, 0.012, -10, "ffd66e"),
    ):
        fx(px + dx, py + dy, ln, wd, col, radians(rot))

    # ---- soft cat shadow under Popo --------------------------------------
    oval(root,"Contact",(.16,-.08,.004),(.56,.42,.003),"C68A6C")
    box(root,"Paper shadow",(px+.02,py-.025,.005),(1.46,1.04,.006),"C98970",.002)
    crayon=box(root,"Wax",(-.38,-.86,.043),(.54,.078,.081),"C35D77",.032)
    crayon.rotation_euler.z=.32
    wrap=box(root,"Wrapper",(-.38,-.86,.047),(.29,.084,.085),"F998A4",.025)
    wrap.rotation_euler.z=.32

    # ---- subtle gradients on backdrop and floor --------------------------
    def top_level(o):
        while o.parent:
            o = o.parent
        return o

    for o in bpy.data.objects:
        if o.type != "MESH" or top_level(o) != root:
            continue
        n = o.name.lower()
        if any(k in n for k in ("backdrop", "wall", "background", "bg")):
            grad(o, "Z", 0.28)
        elif any(k in n for k in ("floor", "ground")):
            grad(o, "Y", 0.32)
        elif not n.startswith(("crayon","shadow")):
            grad(o,"Z",.27)

    # ---- camera / output -------------------------------------------------
    sc.render.fps = 25
    sc.render.resolution_x = 640
    sc.render.resolution_y = 1080
    sc.render.resolution_percentage = 100
    sc.frame_start, sc.frame_end = 1, FRAMES

    cam_data = bpy.data.cameras.new("PopoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 5.48
    cam = bpy.data.objects.new("PopoCam", cam_data)
    sc.collection.objects.link(cam)
    cam.location = (0.0, -10.0, 5.0)
    cam.rotation_euler = (Vector((0.0, 0.0, 1.6)) - cam.location).to_track_quat(
        "-Z", "Y").to_euler()
    sc.camera = cam

    sc.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                v = area.spaces.active
                v.region_3d.view_perspective = "CAMERA"
                v.overlay.show_overlays = False
                v.shading.light = "FLAT"
                v.shading.color_type = "TEXTURE"
    # ---- save ------------------------------------------------------------
    out = Path(h.ROOT) / "scenes" / "popo-sketsa" / "Popo_Sketsa.blend"
    out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out), compress=True)


main()
