"""Sculpt connected paw poses on Popo's original weighted arm sleeves."""
from math import cos, sin, pi, radians

import bmesh
import bpy
from mathutils import Vector


# Width, depth, finger lengths (little to index), spread, curl and thumb
# offsets. All measurements are local to the arm in its rest pose.
POSES = {
    "Santai": (.133, .103, (.094, .108, .10), .003, .018, (.056, -.045, -.087)),
    "Kepal": (.139, .119, (.070, .078, .074), -.001, .043, (.037, -.115, -.050)),
    "Buka": (.137, .091, (.113, .136, .125), .039, -.012, (.094, -.027, -.054)),
    "Tunjuk": (.130, .104, (.066, .076, .188), .005, .045, (.052, -.076, -.053)),
    "Genggam": (.139, .107, (.093, .103, .097), .006, .086, (.075, -.109, -.087)),
}


def sculpt(arm, side):
    obj = bpy.data.objects["SM_Lengan" + side]
    mesh = obj.data
    if len(mesh.vertices) != 512 or mesh.shape_keys:
        raise ValueError("Gunakan mesh lengan asli Popo")
    sign = 1 if side == ".R" else -1  # local +X points toward the thumb
    hand = arm.pose.bones["Hand" + side]
    bm = bmesh.new()
    bm.from_mesh(mesh)
    rings = list(bm.verts)
    bmesh.ops.delete(bm, geom=rings[:128], context="VERTS")
    for row, scale in enumerate((.80, .68, .69, .71, .73, .74, .75, .79, .89, .96, 1, 1), 4):
        band = rings[row*32:(row+1)*32]
        center = sum((v.co for v in band), Vector()) / 32
        for v in band:
            v.co = center + (v.co-center) * scale
    weights = bm.verts.layers.deform.active
    ink = obj.vertex_groups["Tinta"].index
    joint = obj.vertex_groups[hand.name].index
    uv = bm.loops.layers.uv.active
    poses = {}

    def vertex(coords, line=1.0):
        v = bm.verts.new(coords[0])
        v[weights][joint] = 1
        v[weights][ink] = line
        poses[v] = coords
        return v

    def face(verts):
        f = bm.faces.new(verts)
        f.smooth = True
        for loop in f.loops:
            x, _, z = loop.vert.co
            loop[uv].uv = ((.458 if sign == 1 else .587) + x / 5.12, .913 + z / 5.12)

    def join(a, b, skip=()):
        for i in range(len(a)):
            if i not in skip:
                face((a[i-1], a[i], b[i], b[i-1]))

    # Two palm rings. Leave a window for the thumb, then divide the
    # distal opening into three closed loops sharing two interior seams.
    base = [rings[128 + (sign*i) % 32] for i in range(32)]
    palm = [base]
    for row in (1, 2):
        band = []
        for i in range(32):
            t = i*pi/16
            coords = []
            for width, depth, *_ in POSES.values():
                x = sin(t)
                y = cos(t)
                # Round at the wrist, slightly flatter at the knuckles.
                coords.append(Vector((sign*(.004*row + width*x*(1-.08*y*y)),
                                      -.076-.006*row + depth*y*(1+.42*x*x),
                                      -.630-.036*row)))
            band.append(vertex(coords))
        join(palm[-1], band, range(7, 11))
        palm.append(band)

    def extend(loop, sections):
        prev = loop
        for coords, line in sections:
            ring = [vertex(list(points), line) for points in zip(*coords)]
            join(prev, ring)
            prev = ring
        face(prev)

    tips = palm[-1]
    seams = {}
    for i in (-2, 2):
        seams[i] = [vertex([a.lerp(b, k/4) for a, b in zip(poses[tips[i]],
                    poses[tips[16-i]])], .65) for k in (1, 2, 3)]
    for digit, (lo, hi) in enumerate(((-8, -2), (-2, 2), (2, 8))):
        loop = [tips[i] for i in range(lo, hi+1)]
        loop += seams.get(hi, [])
        loop += [tips[16-i] for i in range(hi, lo-1, -1) if abs(i) != 8]
        loop += seams.get(lo, [])[::-1]
        # Use the same angular phase on both sides of each seam.
        def finger_sections():
            for u, scale in ((.26, 1), (.67, .94), (.91, .64), (1, .24)):
                coords = []
                for name, (width, depth, lengths, spread, curl, _) in POSES.items():
                    radius = width/3
                    x = .008 + (digit-1)*(2*radius + .003 + spread*u)
                    bend = -.009 if name == "Tunjuk" and digit == 2 else curl
                    y = -.088 + bend*u*u
                    z = -.702 - lengths[digit]*u
                    angles = [(i-(hi-lo)/2)*2*pi/len(loop) for i in range(len(loop))]
                    coords.append([Vector((sign*(x + radius*scale*sin(t)),
                                    y + depth*scale*(.95-.29*u)*cos(t), z)) for t in angles])
                yield coords, .73
        extend(loop, finger_sections())

    # A continuous thumb grows out of the palm. Its tip folds across
    # the front of the fist and swings away for the open wave.
    rim = base[6:11] + [palm[1][10]] + tips[6:11][::-1] + [palm[1][6]]
    def thumb_sections():
        for u, radius in ((.28, .046), (.65, .044), (.90, .032), (1, .014)):
            coords = []
            for width, _, *rest in POSES.values():
                dx, dy, dz = rest[-1]
                center = Vector((width+.016+dx*u+.023*sin(pi*u), -.085+dy*u, -.665+dz*u))
                axis = Vector((dx+.023*pi*cos(pi*u), dy, dz)).normalized()
                lateral = Vector((0, 1, 0)).cross(axis).normalized()
                up = lateral.cross(axis)
                angles = [(i-2)*pi/6 for i in range(12)]
                ring = []
                for t in angles:
                    pt = center + radius*(up*sin(t) - lateral*cos(t))
                    pt.x *= sign
                    ring.append(pt)
                coords.append(ring)
            yield coords, .88
    extend(rim, thumb_sections())
    # Remove the unused vertices inside the thumb window.
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_edges], context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges)
    bm.verts.index_update()
    targets = [(v.index, values) for v, values in poses.items() if v.is_valid]
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    for i in (1, 2):
        bpy.data.objects.remove(bpy.data.objects[f"Jari tangan {i}" + side], do_unlink=True)
    obj.shape_key_add(name="Santai", from_mix=False)
    controls = list(POSES)[1:]
    for name in controls:
        hand[name] = 0.0
        hand.id_properties_ui(name).update(min=0.0, max=1.0, default=0.0,
                                          description="Pose telapak " + name.lower())
    for i, name in enumerate(controls, 1):
        key = obj.shape_key_add(name=name, from_mix=False)
        for index, values in targets:
            key.data[index].co = values[i]
        driver = key.driver_add("value").driver
        for prop in controls:
            var = driver.variables.new()
            var.name = prop.lower()
            var.type = "SINGLE_PROP"
            var.targets[0].id = arm
            var.targets[0].data_path = hand.path_from_id() + f'["{prop}"]'
        driver.expression = name.lower() + "/max(1,kepal+buka+tunjuk+genggam)"


def animate_hands(arm):
    bones = arm.pose.bones
    for side in (".L", ".R"):
        hand = bones["Hand" + side]
        high = side == ".L"
        cues = {
            "Kepal": [(10, 0), (15, 1), (19, .3), (60, .4), (65, 0),
                      (91, 0), (95, 1), (102, 1), (107, 0),
                      (112, 0), (117, 1), (121, .45), (133, .3), (138, 1), (146, 0)],
            "Buka": [(17, 0), *((f+1, .72 if (i%2 == 0) == high else 0)
                       for i, f in enumerate((22, 32, 42, 52, 62))),
                     (67, 0), (79, 0), (85, 0 if high else .92), (89, 0 if high else .86),
                     (94, 0), (103, 0), (109, .93), (115, 0),
                     (143, 0), (149, 1), (154, 1), (161, 0),
                     (169, 0), (174, 0 if high else 1), (183, 0 if high else 1), (189, 0)],
            "Tunjuk": [(63, 0), (67, 1 if high else 0), (72, 1 if high else 0), (78, 0)],
            "Genggam": [(75, 0), (79, .67), (84, 0), (158, 0), (163, .8), (169, 0)],
        }
        for prop, keys in cues.items():
            for f, value in [(1, 0), *keys, (193, 0)]:
                hand[prop] = float(value)
                hand.keyframe_insert(data_path=f'["{prop}"]', frame=f, group=hand.name)

    # Track the chest through the laugh. The IK controls live under Root,
    # so their local transforms must include the lean and breathing motion.
    chest = bones["Chest"]
    for f, mix in [(1, 0), (90, 0), (92, .43), *((i, 1) for i in range(95, 103)),
                   (104, .6), (107, 0), (193, 0)]:
        bpy.context.scene.frame_set(f)
        transform = chest.matrix @ chest.bone.matrix_local.inverted()
        for side, sign in ((".L", 1), (".R", -1)):
            wrist = bones["IK_Hand" + side]
            pole = bones["Pole_Elbow" + side]
            if mix:
                pos = Vector((sign*.2215, -.565 + (.023 if sign > 0 else 0), 1.233))
                aim = Vector((-sign*.56, -.72, -.43)).normalized()
                rest = wrist.bone.matrix_local
                q = rest.to_3x3().col[1].rotation_difference(aim)
                target = transform @ q.to_matrix().to_4x4() @ rest
                target.translation = transform @ pos
                wrist.matrix = target
                wrist.rotation_euler.rotate_axis("Y", radians(37 if sign < 0 else 16))
                pole.location = (sign*.19, -.09, .51)
            else:
                wrist.matrix_basis.identity()
                pole.matrix_basis.identity()
            wrist["IK"] = float(mix)
            wrist.keyframe_insert(data_path='["IK"]', frame=f, group=wrist.name)
            for bone, path in ((wrist, "location"), (wrist, "rotation_euler"), (pole, "location")):
                bone.keyframe_insert(path, frame=f, group=bone.name)
    bpy.context.scene.frame_set(1)
