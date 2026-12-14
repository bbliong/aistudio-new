"""Rig-attached details for the Halo cast."""

from math import cos, pi, sin

import bpy
from mathutils import Vector
from profiles import rgba

S = 0.005


def flat(label, hexcolor):
    m = bpy.data.materials.new(label)
    m.diffuse_color = rgba(hexcolor)
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = m.diffuse_color
    nt.links.new(em.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs[0])
    return m


def part(name, verts, faces, material, collection, parent):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(material)
    ob = bpy.data.objects.new(name, me)
    collection.objects.link(ob)
    ob.parent = parent
    ob.matrix_parent_inverse = parent.matrix_world.inverted()
    return ob


def makeup(key, prof, rig):
    d = bpy.data
    skull = d.objects["SM_Kepala"]
    head = d.objects["Kepala"]
    col = d.objects["SM_Mata.L"].users_collection[0]
    if prof["blush"]:
        # Two nested flushes lie directly on the cheek rather than on camera planes.
        tint = {
            "belang": "D98377",
            "ido": "CE7663",
            "bobol": "F58668",
            "cupi": "FFBDB9",
            "pontu": "FFBBBB",
            "popo": "FFC0B0",
        }[key]
        cheek = flat("Pipi • merona", tint)
        for sign, suf in [(-1, ".R"), (1, ".L")]:

            def project(u, v, sign=sign):
                x = sign * (71 + u * 17)
                z = 380 + v * 7 + u * 3
                origin = skull.matrix_world.inverted() @ Vector((S * x, -2, S * z))
                hit, p, normal, _ = skull.ray_cast(origin, Vector((0, 1, 0)))
                assert hit
                return skull.matrix_world @ (p + normal * 0.009)

            vs = [project(0, 0)]
            fs = []
            for j in range(1, 5):
                for i in range(48):
                    a = i * 2 * pi / 48
                    vs.append(project(cos(a) * j / 4, sin(a) * j / 4))
                    p = (j - 1) * 48 + i + 1
                    q = (j - 1) * 48 + (i + 1) % 48 + 1
                    fs.append((0, p, q) if j == 1 else (p - 48, p, q, q - 48))
            part("Blush" + suf, vs, fs, cheek, col, head)
    if prof["eyelashes"]:
        lash = flat("Bulu mata", "321F20")
        for sign, suf in [(-1, ".R"), (1, ".L")]:
            eye = d.objects["SM_Mata" + suf]
            keys = eye.data.shape_keys
            for i in [0, 1]:
                k = (sign * (15 + i * 2)) % 48

                def stroke(block, closed, eye=eye, k=k, i=i, sign=sign):
                    root = eye.matrix_world @ block.data[8 * 48 + k].co
                    pts = []
                    for j in range(9):
                        t = j / 8
                        width = 1.95 * (1 - t**2) + 0.06
                        h = (4 + 4 * i) * t**1.45
                        if closed:
                            h *= 0.36
                        v = Vector((sign * (t * (13 - i) - 1), -t * 6 - 0.8, h))
                        for b in [-1, 1]:
                            pts.append(
                                root
                                + S * (v + Vector((-sign * width * 0.37, 0, width)) * b)
                            )
                    return pts

                ob = part(
                    f"Lash {i + 1}{suf}",
                    stroke(keys.key_blocks[0], False),
                    [(j, j + 1, j + 3, j + 2) for j in range(0, 16, 2)],
                    lash,
                    col,
                    head,
                )
                ob.shape_key_add(name="Basis")
                for block in list(keys.key_blocks)[1:]:
                    sk = ob.shape_key_add(name=block.name, from_mix=False)
                    for v, pos in zip(
                        sk.data, stroke(block, block.name.startswith("Blink"))
                    ):
                        v.co = pos
                    dr = sk.driver_add("value").driver
                    dr.type = "AVERAGE"
                    var = dr.variables.new()
                    var.type = "SINGLE_PROP"
                    target = var.targets[0]
                    target.id_type = "KEY"
                    target.id = keys
                    target.data_path = block.path_from_id("value")
                solid = ob.modifiers.new("Ketebalan", "SOLIDIFY")
                solid.thickness = 0.006


def bell(rig):
    col = bpy.data.collections.new("09 • Kalung Bambang")
    bpy.context.scene.collection.children.link(col)

    def anchor(ob, name, color):
        ob.name = name
        ob.data.materials.append(flat(name, color))
        mw = ob.matrix_world.copy()
        ob.parent = rig
        ob.parent_type = "BONE"
        ob.parent_bone = "Chest"
        bpy.context.view_layer.update()
        ob.matrix_world = mw
        for c in list(ob.users_collection):
            c.objects.unlink(ob)
        col.objects.link(ob)

    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.418,
        minor_radius=0.047,
        major_segments=72,
        minor_segments=16,
        location=(0, 0, 316 * S),
    )
    o = bpy.context.object
    o.scale = (1.02, 0.89, 1.19)
    bpy.context.view_layer.update()
    anchor(o, "Pita leher", "623D36")

    def bead(name, pos, radii, color):
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=32, ring_count=16, location=Vector(pos) * S
        )
        o = bpy.context.object
        o.scale = Vector(radii) * S
        bpy.context.view_layer.update()
        anchor(o, name, color)

    bead("Pengait", (0, -84, 307), (5, 8, 13), "F0BA60")
    bead("Lonceng • tepi", (0, -97, 287), (22, 20, 22), "9B2821")
    bead("Lonceng • merah", (0, -100, 289), (20, 19, 19), "DF3628")
    bead("Lonceng • lubang", (0, -118, 285), (4.5, 2.5, 4.5), "661C19")
    bead("Lonceng • garis", (0, -116, 278), (1.6, 1.8, 6), "661C19")
    bead("Kilau", (6, -116, 298), (4.4, 2, 3.3), "FFB194")


def silhouette(key):
    """Adapt the existing ring cross sections while retaining Popo's skin weights."""
    d = bpy.data
    if key in ("bobol", "ireng"):
        for ob in d.objects:
            if ob.name.startswith("SM_Ekor") and not ob.name.endswith("utama"):
                ob.hide_render = ob.hide_viewport = True
        tail = d.objects["SM_Ekor • utama"]
        radii = (
            [16, 28, 31, 31, 31, 31, 32, 33, 28, 11]
            if key == "bobol"
            else [16, 31, 35, 36, 38, 41, 41, 36, 24, 9]
        )
        spine = (
            [158, 146, 133, 126, 115, 110, 109, 115, 125, 132]
            if key == "bobol"
            else [158, 145, 131, 124, 123, 128, 131, 125, 110, 103]
        )
        from math import cos, pi, sin

        for j, (r, z) in enumerate(zip(radii, spine)):
            vs = tail.data.vertices[j * 32 : j * 32 + 32]
            center = sum((v.co for v in vs), Vector((0, 0, 0))) / 32
            for i, v in enumerate(vs):
                a = i * pi / 16
                f = 1 if key == "bobol" else 0.87
                v.co = Vector(
                    (
                        center.x * f + 0.73 * r * S * sin(a),
                        center.y * f + 0.69 * r * S * sin(a),
                        (z - 159 - r * cos(a)) * S,
                    )
                )
        tail.data.update()
    if key in ("ireng", "pobi", "ido", "poncat", "pontu"):
        frac = {
            "ireng": 0.30,
            "pobi": 0.54,
            "ido": 0.67,
            "poncat": 0.68,
            "pontu": 0.69,
        }[key]
        for ob in d.objects:
            if ob.name.startswith("SM_Pipi"):
                for v in ob.data.vertices:
                    v.co.x *= 0.54 + frac * 0.56
                    v.co.y *= 0.55 + frac * 0.48
                ob.data.update()
    if key in ("ido", "pobi", "pobo", "poncat", "pontu", "cupi"):
        factor = {
            "ido": 0.65,
            "pobi": 0.7,
            "pobo": 0.92,
            "poncat": 1.13,
            "pontu": 1.13,
            "cupi": 1.1,
        }[key]
        for ob in d.objects:
            if ob.name.startswith("SM_Ekor"):
                for v in ob.data.vertices:
                    v.co.z *= factor
                ob.data.update()
