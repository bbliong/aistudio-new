"""Controls, skin binding and constrained limb setup for Naoki."""

from math import cos, pi, radians, sin

import bpy
import model
from mathutils import Matrix, Vector
from model import S
from model import point as P

d = bpy.data
s = bpy.context.scene


def update():
    bpy.context.view_layer.update()


def activate(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.hide_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def collection(name):
    c = d.collections.new(name)
    s.collection.children.link(c)
    return c


controls = collection("07  •  Rangka dan kontrol")
widgets = collection("08  •  Bentuk kontrol")
widgets.hide_render = True
widgets.hide_viewport = True
ad = d.armatures.new("Naoki • Skeleton")
rig = d.objects.new("ARM_Naoki", ad)
controls.objects.link(rig)
rig.show_in_front = True
ad.display_type = "BBONE"
ad.pose_position = "POSE"
activate(rig)
groups = {
    k: ad.collections.new(k)
    for k in [
        "01 • Pusat",
        "02 • Kepala",
        "03 • Lengan FK",
        "04 • Tangan IK",
        "05 • Kaki IK",
        "07 • Deformasi",
    ]
}
g = list(groups)
meta = {}
bpy.ops.object.mode_set(mode="EDIT")


def bone(n, a, b, parent=None, group=0, deform=True, connected=False, roll=None):
    a, b = getattr(model, "JOINTS", {}).get(n, (a, b))
    e = ad.edit_bones.new(n)
    e.head = P(a)
    e.tail = P(b)
    if parent:
        e.parent = ad.edit_bones[parent]
        e.use_connect = connected
    e.use_deform = deform
    if roll:
        e.align_roll(Vector(roll))
    e.bbone_x = e.bbone_z = 0.025
    groups[g[group]].assign(e)
    meta[n] = (Vector(a), Vector(b), group)
    return n


bone("Root", (0, 0, 0), (0, 0, 90), deform=False)
bone("Hips", (0, 0, 194), (0, 0, 256), "Root")
bone("Spine", (0, 0, 256), (0, 0, 360), "Hips", connected=True)
bone("Chest", (0, 0, 360), (0, 0, 457), "Spine", connected=True)
bone("Neck", (0, 0, 457), (0, 0, 501), "Chest", 1, True, True)
bone("Head", (0, 0, 501), (0, 0, 725), "Neck", 1, True, True)
bone("Gaze", (0, -198, 638), (0, -198, 675), "Head", 1, False)
for sig, sf in model.SIDES:

    def p(x, y, z, sig=sig):
        return (sig * x, y, z)

    bone("Brow" + sf, p(68, -121, 715), p(68, -121, 741), "Head", 1)
    shoulder = p(107, 0, 435)
    elbow = p(157, 4, 350)
    wrist = p(181, -19, 284)
    bone("Shoulder" + sf, p(37, 0, 433), shoulder, "Chest", 2, True)
    bone("UpperArm" + sf, shoulder, elbow, "Shoulder" + sf, 2, True, True, (0, 1, 0))
    bone("Forearm" + sf, elbow, wrist, "UpperArm" + sf, 2, True, True, (0, 1, 0))
    bone("Hand" + sf, wrist, p(186, -25, 232), "Forearm" + sf, 2, True, True, (0, 1, 0))
    bone("IK_Hand" + sf, wrist, p(186, -25, 232), "Root", 3, False, False, (0, 1, 0))
    shoulder, elbow = meta["UpperArm" + sf][:2]
    wrist = meta["Forearm" + sf][1]
    # project actual rest bend to preserve the elbow plane
    a, b, c = map(Vector, (shoulder, elbow, wrist))
    pole = b + (b - b.project(c - a) - (a - a.project(c - a))).normalized() * 192
    bone("Pole_Elbow" + sf, pole, pole + Vector((0, 0, 29)), "Root", 3, False)
    hip = p(74, 0, 194)
    knee = p(75, -13, 118)
    ankle = p(76, 0, 47)
    bone("Thigh" + sf, hip, knee, "Hips", 5, True, False, (0, 1, 0))
    bone("Shin" + sf, knee, ankle, "Thigh" + sf, 5, True, True, (0, 1, 0))
    bone("Foot" + sf, ankle, p(76, -84, 47), "Shin" + sf, 5, True, True, (0, 0, 1))
    bone("IK_Foot" + sf, ankle, p(76, -84, 47), "Root", 4, False, False, (0, 0, 1))
    bone("Pole_Knee" + sf, p(75, -210, 118), p(75, -210, 153), "Root", 4, False)

bpy.ops.object.mode_set(mode="OBJECT")
pb = rig.pose.bones
for key, b in pb.items():
    b.rotation_mode = "XYZ"
    b.lock_scale = (True, True, True)
    if not key.startswith(("Root", "Hips", "Gaze", "Brow", "IK_", "Pole_")):
        b.lock_location = (True, True, True)
    if key.startswith(("Pole_", "Gaze", "Brow")):
        b.lock_rotation = (True, True, True)
    if key.startswith("Brow"):
        b.lock_location = (True, False, True)
    if key == "Gaze":
        b.lock_location = (False, False, True)


def prop(ob, name, value, lo, hi, doc):
    ob[name] = value
    ob.id_properties_ui(name).update(min=lo, max=hi, default=value, description=doc)


def driven(f, inputs, expr):
    dr = f.driver
    dr.type = "SCRIPTED"
    for name, path in inputs:
        v = dr.variables.new()
        v.name = name
        v.type = "SINGLE_PROP"
        v.targets[0].id = rig
        v.targets[0].data_path = path
    dr.expression = expr
    return dr


def constraint_copy(bn, target):
    c = pb[bn].constraints.new("COPY_ROTATION")
    c.name = "Orientasi telapak"
    c.target = rig
    c.subtarget = target
    c.owner_space = c.target_space = "POSE"
    return c


def angle_correction(c, bones):
    # Exact IK resting plane and bone roll by matching evaluated matrices.
    def error(a):
        c.pole_angle = (a + pi) % (2 * pi) - pi
        update()
        err = 0
        for n in bones:
            b = pb[n]
            r = b.bone.matrix_local.inverted() @ b.matrix
            err += (
                r.to_quaternion().to_euler().to_matrix().to_quaternion().angle ** 2
                + r.translation.length_squared
            )
        return err

    z = min([i * pi / 8 for i in range(-8, 8)], key=error)
    step = pi / 8
    for _ in range(16):
        step *= 0.5
        z = min([z - step, z, z + step], key=error)
    print("IK rest", bones[0], round(z * 180 / pi, 3), error(z))


for sf in [".L", ".R"]:
    for arm in [False, True]:
        upper = ("UpperArm" if arm else "Thigh") + sf
        lower = ("Forearm" if arm else "Shin") + sf
        end = ("Hand" if arm else "Foot") + sf
        target = "IK_" + end
        c = pb[lower].constraints.new("IK")
        c.name = "IK • " + end
        c.target = rig
        c.subtarget = target
        c.chain_count = 2
        c.use_stretch = False
        c.pole_target = rig
        c.pole_subtarget = ("Pole_Elbow" if arm else "Pole_Knee") + sf
        c.iterations = 160
        for n in [upper, lower]:
            pb[n].ik_stretch = 0.0
        rot = constraint_copy(end, target)
        angle_correction(c, [upper, lower])
        if arm:
            prop(
                pb[target],
                "IK",
                0.0,
                0.0,
                1.0,
                "0 untuk putaran FK, 1 untuk sasaran IK dan arah telapak",
            )
            for cc in [c, rot]:
                driven(
                    cc.driver_add("influence"),
                    [("mix", pb[target].path_from_id('["IK"]'))],
                    "mix",
                )
update()


def skin(ob, weights, preserve=True):
    group = {}
    for v in ob.data.vertices:
        pos = (ob.matrix_world @ v.co) / S
        mapping = weights[v.index] if isinstance(weights, list) else weights(*pos)
        m = {k: w for k, w in mapping.items() if w > 1e-7}
        total = sum(m.values())
        assert total > 0 and len(m) <= 4
        for n, w in m.items():
            assert n in pb, n
            if n not in group:
                group[n] = ob.vertex_groups.new(name=n)
            group[n].add([v.index], w / total, "REPLACE")
    mod = ob.modifiers.new("Naoki • deformasi", "ARMATURE")
    mod.object = rig
    mod.use_deform_preserve_volume = preserve
    ob.modifiers.move(len(ob.modifiers) - 1, 0)


for ob, weight in model.BIND:
    if isinstance(weight, str):
        vg = ob.vertex_groups.new(name=weight)
        vg.add(list(range(len(ob.data.vertices))), 1, "REPLACE")
        mod = ob.modifiers.new("Naoki • rangka", "ARMATURE")
        mod.object = rig
        ob.modifiers.move(len(ob.modifiers) - 1, 0)
    else:
        skin(ob, weight)
    ob.parent = rig
for key in ["Blink.L", "Blink.R", "Jaw Open"]:
    prop(
        pb["Head"],
        key,
        0.0,
        0.0,
        1.0,
        "Tutup mata"
        if key.startswith("Blink")
        else "Buka mulut dari senyum hingga tertawa",
    )
for ob, field, control in model.DRIVERS:
    if isinstance(control, int):
        driven(
            ob.driver_add(field, control),
            [("v", pb["Gaze"].path_from_id("location") + "[" + str(control) + "]")],
            "0.5+max(-0.19,min(0.19,v*1.7))",
        )
    else:
        driven(
            ob.driver_add(field),
            [("v", pb["Head"].path_from_id('["' + control + '"]'))],
            "v",
        )
rig.update_tag()
update()


def wire(n, paths, colour):
    b = pb[n]
    verts = []
    edges = []
    inv = b.bone.matrix_local.to_3x3().inverted()
    for pts in paths:
        offset = len(verts)
        verts.extend([inv @ P(pt) for pt in pts])
        edges.extend(
            [(offset + i, offset + (i + 1) % len(pts)) for i in range(len(pts))]
        )
    m = d.meshes.new("WGT_" + n)
    m.from_pydata(verts, edges, [])
    o = d.objects.new(m.name, m)
    widgets.objects.link(o)
    b.custom_shape = o
    b.use_custom_shape_bone_size = False
    b.custom_shape_wire_width = 2.0
    b.color.palette = "CUSTOM"
    b.color.custom.normal = colour
    b.color.custom.select = (1.0, 0.7, 0.18)
    b.color.custom.active = (1.0, 0.97, 0.56)


def oval(w, h, offset=(0, 0, 0), tilt=0, count=48, angle=0):
    return [
        (offset[0] + w * cos(t), offset[1] + tilt * sin(t), offset[2] + h * sin(t))
        for t in [2 * pi * i / count + angle for i in range(count)]
    ]


def box(w, h, dx=0, dz=0):
    return [
        (dx + x, 0, dz + z)
        for x, z in [
            (w, h * 0.76),
            (w * 0.78, h),
            (-w * 0.78, h),
            (-w, h * 0.76),
            (-w, -h * 0.76),
            (-w * 0.78, -h),
            (w * 0.78, -h),
            (w, -h * 0.76),
        ]
    ]


green = (0.08, 0.62, 0.34)
yellow = (0.83, 0.45, 0.06)
pink = (0.86, 0.17, 0.37)
blue = (0.05, 0.43, 0.9)
violet = (0.48, 0.2, 0.88)

wire(
    "Root",
    [
        oval(220, 15, (0, 0, -8), 140),
        [(0, -163, -20), (-25, -138, -16), (25, -138, -16)],
    ],
    green,
)
wire("Hips", [oval(148, 22, (0, 0, 12), 100)], green)
wire("Spine", [oval(66, 22, (0, 0, 45), 48)], green)
wire("Chest", [oval(134, 22, (0, 0, 40), 88)], green)
wire("Head", [oval(200, 188, (0, 0, 169))], yellow)
wire("Neck", [oval(56, 10, (0, 0, 15))], yellow)
wire("Gaze", [box(27, 16), oval(6, 6)], violet)
for sf, color, sign in [(".L", blue, 1), (".R", pink, -1)]:
    wire("Brow" + sf, [box(23, 8, 0, 10)], violet)
    wire("Shoulder" + sf, [oval(17, 17, (sign * 26, 0, 9), count=4)], color)
    for n in ["UpperArm", "Forearm", "Hand"]:
        v = (meta[n + sf][1] - meta[n + sf][0]) * 0.5
        wire(n + sf, [oval(30, 22, v, 8)], color)
    wire("IK_Hand" + sf, [box(41, 38, 0, -21)], violet)
    wire("IK_Foot" + sf, [box(54, 25, 0, -20), oval(55, 9, (0, -22, -42), 81)], color)
    wire("Pole_Elbow" + sf, [oval(18, 18, count=4)], violet)
    wire("Pole_Knee" + sf, [oval(18, 18, (sign * 94, 0, 0), count=4)], green)
groups[g[5]].is_visible = False
groups[g[3]].is_visible = False
ad.show_bone_custom_shapes = True
ad.show_axes = False
ad.show_names = False
master = d.objects.new("Naoki • Skala", None)
controls.objects.link(master)
rig.parent = master


def rest():
    for b in pb:
        b.matrix_basis = Matrix.Identity(4)
    for sf in [".L", ".R"]:
        pb["IK_Hand" + sf]["IK"] = 0.0
    for propname in ["Blink.L", "Blink.R", "Jaw Open"]:
        pb["Head"][propname] = 0.0
    rig.update_tag()
    update()


def rotate(n, x=0, y=0, z=0):
    bm = pb[n].bone.matrix_local.to_3x3()
    rot = (
        Matrix.Rotation(radians(z), 3, "Z")
        @ Matrix.Rotation(radians(y), 3, "Y")
        @ Matrix.Rotation(radians(x), 3, "X")
    )
    pb[n].rotation_euler = (bm.inverted() @ rot @ bm).to_euler()


def move(n, xyz):
    pb[n].location = pb[n].bone.matrix_local.to_3x3().inverted() @ P(xyz)


def gaze(x, z):
    pb["Gaze"].location = (x * S, z * S, 0)


def ik(sf, end, pole):
    h = pb["IK_Hand" + sf]
    h["IK"] = 1.0
    rig.update_tag()
    for n, p in [("IK_Hand", end), ("Pole_Elbow", pole)]:
        k = n + sf
        move(k, Vector(p) - meta[k][0])
    update()
