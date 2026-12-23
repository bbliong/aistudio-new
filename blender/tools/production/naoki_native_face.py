"""Naoki r002 local eye refinement and expression keys, in Blender bind space."""
import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def falloff(x, inner, outer):
    t = min(1, max(0, (abs(x)-inner)/(outer-inner)))
    return 1-t*t*(3-2*t)


def build(obj, add_key):
    # Retire the duplicate sclera/iris even for raw NLA playback in Blender.
    # Keep morph indices intact for the old actions and retain the moving lids.
    overlay = bpy.data.objects["Naoki_Face3D"]
    keys = overlay.data.shape_keys.key_blocks
    for i, base in enumerate(keys[0].data):
        if (keys["EyeActive"].data[i].co-base.co).length > .0001:
            for key in keys:
                key.data[i].co.y += .09
        elif any((keys[name].data[i].co-base.co).length > .0001
                 for name in ("BlinkTop_L","BlinkTop_R","BlinkBot_L","BlinkBot_R")):
            for key in keys:
                if not key.name.startswith(("BlinkTop","HalfLidTop","BlinkBot")):
                    key.data[i].co.y += .012
    # The painted pupils share a few large faces. Split linearly so UVs,
    # weights and old corrective deltas interpolate along the original edges.
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    # BMesh packed custom normals are relative to the old loop fan. Interpolate
    # object-space normals instead, independently on either side of seams.
    layer = bm.loops.layers.float_vector.new("source_normal")
    for f in bm.faces:
        for loop, index in zip(f.loops,mesh.polygons[f.index].loop_indices):
            loop[layer] = mesh.corner_normals[index].vector
    edges = {e for f in bm.faces if any(v.co.y < -.22 and .05 < abs(v.co.x) < .282
             and 1.195 < v.co.z < 1.32 for v in f.verts) for e in f.edges}
    bmesh.ops.subdivide_edges(bm, edges=list(edges), cuts=4, use_grid_fill=True, smooth=0)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    normals = mesh.attributes["source_normal"]
    mesh.normals_split_custom_set([v.vector.normalized() for v in normals.data])
    mesh.attributes.remove(mesh.attributes["source_normal"])
    surface = BVHTree.FromPolygons([v.co for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons])

    def move(co, dx, dz):
        if co.y > -.23 or abs(dx)+abs(dz)<1e-7:
            return co
        p = co + Vector((dx,0,dz))
        hit = surface.ray_cast(Vector((p.x,-.7,p.z)),Vector((0,1,0)))[0]
        if hit and abs(hit.y-co.y)<.055:
            p.y = hit.y
        return p

    def look(co, dx, dz):
        weight = falloff(abs(co.x)-.155,.042,.09)*falloff(co.z-1.239,.032,.076)
        return move(co, dx*weight, dz*weight)

    for name, dx, dz in [('Left',.018,0),('Right',-.018,0),('Up',0,.014),('Down',0,-.011)]:
        add_key(obj, 'Gaze'+name, lambda i, co: look(co, dx, dz))

    def wide(co):
        h = co.z-1.236
        amount = falloff(abs(co.x)-.17,.056,.126)*falloff(h,.061,.127)
        return move(co, 0, amount*max(-.014,min(.026,h*.43)))

    add_key(obj, 'StartledEyes', lambda i, co: wide(co))

    def narrow(co, side):
        h = co.z-1.235
        amount = falloff(co.x-.17*side,.06,.126)*falloff(h,.066,.14)
        return move(co, 0, -h*.42*amount)

    for name, side in [('Squint_L',1),('Squint_R',-1)]:
        add_key(obj, name, lambda i, co: narrow(co,side))

    def smile(co, side):
        x = co.x
        mask = falloff(co.z-1.09,.018,.079)*falloff(x,.096,.195)
        corner = min(1,abs(x)/.094)
        pull = max(0,min(1,x*side/.084))
        dx = mask*(.23*x if not side else .046*side*pull)
        dz = mask*(.014*corner**2-.003 if not side else .044*pull**2-.009*(1-corner))
        return move(co, dx, dz)

    for name, side in [('SoftSmile',0),('CrookedSmile_L',1),('CrookedSmile_R',-1)]:
        add_key(obj, name, lambda i, co: smile(co, side))
