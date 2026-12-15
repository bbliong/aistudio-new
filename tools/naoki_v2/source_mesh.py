"""Rebuild the supplied Kotarou FBX by UV island, excluding the old ink shell."""

import bpy, bmesh, zipfile, struct, json
from tempfile import TemporaryDirectory
from pathlib import Path
import model as m
from fabric import palette
import toddler

d = bpy.data


def read_files(archive, glb):
    data = glb.read_bytes()
    n = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20 : 20 + n])
    view = doc["bufferViews"][doc["images"][0]["bufferView"]]
    start = 28 + n + view.get("byteOffset", 0)
    with TemporaryDirectory() as temp:
        ref = Path(temp)
        image = ref / "Kotarou_2K.png"
        image.write_bytes(data[start : start + view["byteLength"]])
        atlas = d.images.load(str(image))
        atlas.pack()
        atlas.filepath = "//Kotarou_2K.png"
        with zipfile.ZipFile(archive) as z:
            z.extract("source/kotarou4.fbx", ref)
        bpy.ops.import_scene.fbx(
            filepath=str(ref / "source/kotarou4.fbx"), use_image_search=False
        )
    return d.objects["Cube"], atlas


def islands(me):
    uv = me.uv_layers.active.data
    neighbors = {}
    for f in me.polygons:
        for i in f.loop_indices:
            key = (me.loops[i].vertex_index, tuple(round(v, 5) for v in uv[i].uv))
            neighbors.setdefault(key, []).append(f.index)
    touch = [set() for f in me.polygons]
    for ids in neighbors.values():
        for k in ids:
            touch[k].update(ids)
    unseen = set(range(len(touch)))
    parts = []
    while unseen:
        stack = [unseen.pop()]
        part = []
        while stack:
            v = stack.pop()
            part.append(v)
            stack += list(touch[v] & unseen)
            unseen -= touch[v]
        parts.append(sorted(part))
    parts.sort(key=lambda p: -len(p))
    assert [len(p) for p in parts[:9:2]] == [550, 376, 300, 228, 208], (
        "Expected kotarou4.fbx in Blender 5.3"
    )
    return parts


def weights(i, x, y, z):
    side = ".L" if x > 0 else ".R"
    if i in [6, 7]:
        return {"Hand" + side: 1}
    if i in (16, 17):
        if z > 365:
            return m.segment("UpperArm" + side, "Shoulder" + side, (z - 365) / 63)
        if z > 275:
            return m.segment("Forearm" + side, "UpperArm" + side, (z - 285) / 60)
        return m.segment("Hand" + side, "Forearm" + side, (z - 212) / 46)
    if i in (8, 14, 20):
        if z < 288:
            return m.segment("Hips", "Spine", (z - 222) / 66)
        if z > 385:
            return m.segment("Chest", "Neck", (z - 385) / 72)
        return m.segment("Spine", "Chest", (z - 288) / 60)
    return {"Head": 1}


def build(archive, glb):
    original, atlas = read_files(archive, glb)
    parts = islands(original.data)
    mats = palette(atlas)

    def piece(name, which, sub):
        me = original.data.copy()
        me.name = name
        ob = d.objects.new(name, me)
        m.body.objects.link(ob)
        me.materials.clear()
        tags = {f: i for i in which for f in parts[i]}
        bm = bmesh.new()
        bm.from_mesh(me)
        for f in bm.faces:
            f.material_index = tags.get(f.index, 999)
        bmesh.ops.delete(
            bm, geom=[f for f in bm.faces if f.material_index == 999], context="FACES"
        )
        bmesh.ops.delete(
            bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"
        )
        if 0 in which:
            rim = [
                e
                for e in bm.edges
                if e.is_boundary
                and ((e.verts[0].co + e.verts[1].co) * 0.5).y < -0.62
                and -1.2 < ((e.verts[0].co + e.verts[1].co) * 0.5).z < -0.06
            ]
            filled = bmesh.ops.holes_fill(bm, edges=rim, sides=16)["faces"]
            print("Eye and mouth repairs", len(rim), len(filled))
            for f in filled:
                f.material_index = 0
            neck = [
                e
                for e in bm.edges
                if e.is_boundary and max(v.co.z for v in e.verts) < -1.2
            ]
            for vertex in {v for e in neck for v in e.verts}:
                vertex.co.x *= 0.44
                vertex.co.y *= 0.66
                vertex.co.z = -1.53
            for f in bmesh.ops.holes_fill(bm, edges=neck, sides=28)["faces"]:
                f.material_index = 0
            for v in bm.verts:
                x, y, z = v.co
                if y < -0.42 and -1.31 < z < 0.58:
                    t = (
                        m.smooth((1.31 + z) / 0.47)
                        * m.smooth((0.58 - z) / 0.52)
                        * m.smooth((-y - 0.42) / 0.33)
                    )
                    v.co.y += t * (-1.45 + 0.325 * x * x - y)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        slots = list(dict.fromkeys(mats[i] for i in which))
        for mat in slots:
            me.materials.append(mat)
        bindings = []
        pattern = []
        bm.verts.index_update()
        for v in bm.verts:
            x, y, z = v.co
            pt = (x * 100, y * 100, (z + 5.744) * 100)
            if 2 in which and y < -0.82 and z > 0:
                a, b, c = pt
                fall = (
                    m.smooth((810 - c) / 100)
                    * m.smooth((165 - abs(a)) / 78)
                    * m.smooth((c - 625) / 78)
                )
                pt = (a - 27 * fall, b - 5 * fall, c - 31 * fall)
            idx = max(f.material_index for f in v.link_faces)
            pattern.append(pt)
            if idx == 8:
                # The raised hem rests at the diaper waistband, below the armholes.
                lift = max(0, (331 - pt[2]) / 181) ** 1.42
                pt = (
                    pt[0] * (1 - 0.078 * lift),
                    pt[1] * (1 - 0.045 * lift),
                    pt[2] + 66 * lift,
                )
            bindings.append(weights(idx, *pt))
            v.co = m.point(pt)
        for f in bm.faces:
            f.material_index = slots.index(mats[f.material_index])
            f.smooth = True
        bm.to_mesh(me)
        bm.free()
        for loop in me.uv_layers.active.data:
            loop.uv.y = 1 - loop.uv.y
        rest = me.attributes.new("Rest", "FLOAT_VECTOR", "POINT")
        for v in me.vertices:
            rest.data[v.index].vector = pattern[v.index]
        m.finish(ob, sub, None, 0)
        if sub:
            ob.modifiers[-1].levels = sub
        m.BIND.append((ob, bindings))
        return ob

    skin = piece("Naoki • kepala dan telinga", [0, 22, 23, 88, 90], 2)
    piece("Naoki • rambut", [2, 4], 1)
    # A row of swept tufts replaces the scattered spikes on the original cap.
    for k, path in enumerate(
        [
            [
                (-25, 12, 819, 10, 10),
                (-39, 13, 841, 32, 47),
                (-75, 15, 846, 23, 31),
                (-107, 16, 855, 11, 16),
                (-121, 16, 874, 1, 2),
            ],
            [
                (65, 34, 810, 13, 20),
                (76, 32, 820, 33, 32),
                (104, 29, 841, 18, 21),
                (136, 28, 846, 11, 14),
                (158, 27, 829, 1, 2),
            ],
            [
                (-101, 18, 761, 20, 25),
                (-148, 16, 773, 29, 39),
                (-182, 14, 776, 16, 19),
                (-209, 13, 795, 1, 2),
            ],
        ]
    ):
        m.sweep("Jambul " + str(k + 1), path, m.body, mats[2], "Head", sub=2)
    piece("Naoki • tangan", [6, 7], 1)
    piece("Naoki • jaket", [8, 14, 16, 17, 20], 2)
    toddler.build()
    d.objects.remove(original, do_unlink=True)
    bpy.context.view_layer.update()
    return skin
