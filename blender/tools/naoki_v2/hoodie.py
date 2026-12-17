"""Run from repo root on the original Naoki rig (18f0a2e) with Blender 5.3."""
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

root = Path(__file__).resolve().parents[3]
src = root / "references/naoki/hoodie"
scene = bpy.context.scene
rig = bpy.data.objects["ARM_Naoki"]
assert "Naoki Meshy" not in scene.objects
legacy = bpy.data.collections.new("Naoki • original facial and body rig")
scene.collection.children.link(legacy)
for obj in list(scene.objects):
    if obj.type == "MESH" and obj.parent == rig:
        legacy.objects.link(obj)
        for coll in list(obj.users_collection):
            if coll != legacy:
                coll.objects.unlink(obj)
legacy.hide_render = legacy.hide_viewport = True
bpy.ops.import_scene.gltf(merge_vertices=True, filepath=str(src / "model.glb"))
obj, = [o for o in bpy.context.selected_objects if o.type == 'MESH']
obj.name = "Naoki Meshy"
bpy.context.view_layer.update()
mesh = obj.data
mesh.transform(obj.matrix_world)
obj.parent = rig
obj.matrix_parent_inverse.identity()
obj.matrix_basis.identity()
coords = np.empty((len(mesh.vertices), 3), dtype=np.float32)
mesh.vertices.foreach_get("co", coords.ravel())
coords -= (coords.max(0)+coords.min(0))/2
coords *= 2 / np.ptp(coords[:,2])
coords[:,2] += 1
coords[:,1] += .04
# The scan bridges each sleeve to the waist. Duplicate its shared boundary
# and close both surfaces with matching blue cloth, preserving original UVs.
assert len(mesh.loops) == len(mesh.polygons)*3
tri = np.empty((len(mesh.polygons),3),dtype=np.int32)
mesh.loops.foreach_get("vertex_index",tri.ravel())
uv = np.empty((len(mesh.loops),2),dtype=np.float32)
mesh.uv_layers.active.data.foreach_get("uv",uv.ravel())
cx,cy,cz = coords[tri].mean(1).T
cut = np.interp(cz,[.40,.54,.60,.68,.80,.88,.94,1.01],[.345,.344,.35,.322,.292,.274,.281,.39])
sleeve = (abs(cx)>cut)&(cz>.39)&(cz<1.01)
rim = np.intersect1d(tri[sleeve],tri[~sleeve])
index = np.arange(len(coords))
index[rim] = len(coords)+np.arange(len(rim))
tri[sleeve] = index[tri[sleeve]]
arm = np.zeros(len(coords)+len(rim))
arm[tri[sleeve]] = 1
coords = np.vstack((coords,coords[rim]))
extra = []
for layer in (0,1):
    faces = tri[sleeve == layer]
    boundary = rim if not layer else index[rim]
    adjacent = faces[np.isin(faces,boundary).sum(1)>=2]
    edges = np.vstack([adjacent[:,[i,(i+1)%3]] for i in range(3)])
    edges = edges[np.isin(edges,boundary).all(1)]
    _,ids,counts = np.unique(np.sort(edges,axis=1),axis=0,return_index=True,return_counts=True)
    edges = edges[ids[counts==1]]
    for sign in (-1,1):
        side = edges[coords[edges[:,0],0]*sign>0]
        assert len(side) and np.array_equal(np.sort(side[:,0]),np.sort(side[:,1]))
        pivot = len(coords)
        center = [sign*(.236 if layer else .345),.035,.813]
        coords = np.vstack((coords,center))
        arm = np.append(arm,layer)
        extra.extend((b,a,pivot) for a,b in side)
# Round out the sleeve heads under the seam. Their inner edges follow
# the chest while the outer cloth follows the upper arm through the swing.
import bmesh
cap = bmesh.new()
bmesh.ops.create_icosphere(cap, subdivisions=4, radius=1.)
cap.verts.index_update()
for sign in (-1,1):
    offset = len(coords)
    unit = np.array([tuple(v.co) for v in cap.verts])
    shoulder = unit * [.129,.122,.119] + [sign*.268,.032,.866]
    coords = np.vstack((coords,shoulder))
    arm = np.append(arm,np.zeros(len(unit)))
    extra.extend(tuple(offset+v.index for v in f.verts) for f in cap.faces)
cap_start = len(coords)-2*len(unit)
cap.free()
print("Sleeve caps:",len(extra))
tri = np.vstack((tri,extra)).astype(np.int32)
uv = np.vstack((uv,np.tile([800/2048,1-416/2048],(3*len(extra),1)))).astype(np.float32)
mesh.clear_geometry()
mesh.vertices.add(len(coords))
mesh.vertices.foreach_set("co",(coords/rig.matrix_world.to_scale().x).astype(np.float32).ravel())
mesh.loops.add(tri.size)
mesh.loops.foreach_set("vertex_index",tri.ravel())
mesh.polygons.add(len(tri))
mesh.polygons.foreach_set("loop_start",np.arange(0,tri.size,3,dtype=np.int32))
mesh.polygons.foreach_set("use_smooth",np.ones(len(tri),dtype=bool))
assert np.all(np.ptp(arm[tri],axis=1)==0), "Sleeve still shares a triangle with the torso"
mesh.update(calc_edges=True)
mesh.uv_layers.new(name="UVMap").data.foreach_set("uv",uv.ravel())
def smooth(a,b,t):
    u = np.clip((t-a)/(b-a),0,1)
    return u*u*(3-2*u)

# Partition normalized body space, blending across wrists, elbows and knees.
x,y,z = coords.T
width = abs(x)
head = smooth(.97,1.08,z)
arm *= 1 - .91*smooth(.79,.967,z)
arm[cap_start:] = .39*smooth(.21,.385,width[cap_start:])
# Inner toes must travel with the same foot, never with the pelvis.
# Restrict the medial blend to the diaper seam above the knee.
leg = (1-smooth(.31,.425,z))*(1-smooth(.23,.34,z)*(1-smooth(.035,.144,width)))
core = (1-head)*(1-arm-leg)
spine = smooth(.4,.63,z)
chest = smooth(.65,.88,z)
neck = smooth(.89,1,z)
weights = dict(Head=head,Hips=core*(1-spine),Spine=core*(spine-chest),
               Chest=core*(chest-neck),Neck=core*neck)
for side,mask in [('.L',x>=0),('.R',x<0)]:
    a = arm*mask*(1-head)
    l = leg*mask*(1-head)
    wrist = smooth(.465,.64,z)
    elbow = smooth(.662,.836,z)
    knee = smooth(.17,.25,z)
    ankle = smooth(.055,.128,z + .28*np.minimum(y+.025,0))
    for name,w in [('UpperArm',a*elbow),('Forearm',a*(wrist-elbow)),('Hand',a*(1-wrist)),
                   ('Thigh',l*knee),('Shin',l*(ankle-knee)),('Foot',l*(1-ankle))]:
        weights[name+side] = w
assert np.allclose(sum(weights.values()),1)
assert np.allclose((weights["Foot.L"]+weights["Foot.R"])[z < .055],1)
assert not np.any(weights["Hips"][z < .22])
for name,w in weights.items():
    group = obj.vertex_groups.new(name=name)
    bins = np.rint(w*1000).astype(int)
    order = bins.argsort()
    for value,start,count in zip(*np.unique(bins[order],return_index=True,return_counts=True)):
        if value:
            group.add(order[start:start+count].tolist(),value/1000,'REPLACE')
obj.modifiers.new('Naoki','ARMATURE').object = rig
mat = obj.active_material
tree = mat.node_tree
tex = next(n for n in tree.nodes if n.type=='TEX_IMAGE')
tex.image = bpy.data.images.load(str(src / 'atlas.png'))
tex.image.pack()
bsdf = next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
for key in ['Base Color','Emission Color']:
    tree.links.new(tex.outputs[0],bsdf.inputs[key])
bsdf.inputs['Emission Strength'].default_value=.94
atten = tree.nodes.new('ShaderNodeMixRGB')
atten.blend_type='MULTIPLY'
atten.inputs[0].default_value=1
atten.inputs[2].default_value=(.038,.038,.038,1)
tree.links.new(tex.outputs[0],atten.inputs[1])
tree.links.new(atten.outputs[0],bsdf.inputs['Base Color'])
tree.nodes.active=tex
bsdf.inputs['Roughness'].default_value=.85
bsdf.inputs['Specular IOR Level'].default_value=0
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
scene.frame_set(1)
cam = scene.camera
cam.animation_data_clear()
cam.constraints.clear()
cam.location=(0,-5,1)
cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
cam.data.ortho_scale=2.24
scene.render.resolution_x=960
scene.render.resolution_y=1200
scene.render.resolution_percentage=100
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.overlay.show_overlays=False
        space.shading.type='SOLID'
        space.shading.color_type='TEXTURE'
        space.shading.light='FLAT'
        space.region_3d.view_perspective='CAMERA'
out=root/'out/naoki'
out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Naoki.blend'),compress=True)




