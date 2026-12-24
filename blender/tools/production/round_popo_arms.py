"""Recover Popo's rounded r006 limbs while keeping the r008 axilla and skin."""
from pathlib import Path
import shutil
import bpy
import numpy as np

base = Path("production/candidates/popo/r008").resolve()
assert Path(bpy.data.filepath).resolve() == base / "Popo.blend"
out = base.parent / "r009"
out.mkdir(exist_ok=True)
body = "SM_Tubuh menyatu"


def coords(data):
    buf = np.empty(3*len(data), np.float32)
    data.foreach_get("co", buf)
    return buf.reshape(-1,3)


def ramp(t):
    t = np.clip(t,0,1)
    return t*t*(3-2*t)


# Read the source in isolation so no extra armature, materials or drivers
# from the old file can enter the exported scene.
bpy.ops.wm.open_mainfile(filepath=str(base.parent/"r006"/"Popo.blend"),load_ui=False,use_scripts=False)
source = bpy.data.objects[body].data
original = coords(source.shape_keys.key_blocks[0].data)
edges = np.array([e.vertices[:] for e in source.edges])
bpy.ops.wm.open_mainfile(filepath=str(base/"Popo.blend"),load_ui=False,use_scripts=False)
obj = bpy.data.objects[body]
mesh = obj.data
assert np.array_equal(edges, np.array([e.vertices[:] for e in mesh.edges]))
keys = mesh.shape_keys.key_blocks
points = coords(keys[0].data)
x,y,z = points.T

# Keep the ribcage/inner seam fixed. Restore more depth than lateral
# width at the shoulder, then blend into the original forearm.
arm = np.array([sum(g.weight for g in v.groups if obj.vertex_groups[g.group].name.startswith(
    ("UpperArm","Forearm","Shoulder"))) for v in mesh.vertices])
zone = ramp((arm-.25)/.65)*ramp((z-.87)/.12)*ramp((1.64-z)/.21)
distal = ramp((1.34-z)/.28)
offset = (original-points)*zone[:,None]
offset[:,0] *= .57+.34*distal
offset[:,1] *= .84+.12*distal
offset[:,2] *= .50
# Relax just the displaced surface to avoid a bump at the deltoid.
a,b = edges.ravel(), edges[:,::-1].ravel()
degree = np.maximum(1,np.bincount(b,minlength=len(points)))
surface = points+offset
for _ in range(6):
    mean = np.zeros_like(surface)
    np.add.at(mean,b,surface[a])
    surface += (.45*zone[:,None])*(mean/degree[:,None]-surface)
delta = surface-points
assert np.isfinite(delta).all() and np.max(abs(delta[z<.87])) == 0
for key in keys:
    key.data.foreach_set("co",(coords(key.data)+delta).ravel())
mesh.vertices.foreach_set("co",surface.ravel())
mesh.update()
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Popo.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"popo_showcase.glb"),export_animations=False,export_try_sparse_sk=True)
shutil.copyfile(base/"sprite.json",out/"sprite.json")

