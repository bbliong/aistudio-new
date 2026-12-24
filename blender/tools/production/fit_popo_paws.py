"""Fit Popo's existing skin to the broad, open figur-karakter-v2 silhouette."""
from pathlib import Path
import shutil
import bpy
import numpy as np

base = Path("production/candidates/popo/r009").resolve()
assert Path(bpy.data.filepath).resolve() == base / "Popo.blend"
out = base.parent / "r010"
out.mkdir(exist_ok=True)
obj = bpy.data.objects["SM_Tubuh menyatu"]
mesh = obj.data
keys = mesh.shape_keys.key_blocks


def coords(data):
    buf = np.empty(3 * len(data), np.float32)
    data.foreach_get("co", buf)
    return buf.reshape(-1, 3)


def ramp(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


points = coords(keys[0].data)
x, y, z = points.T
arm = np.array([sum(g.weight for g in v.groups if obj.vertex_groups[g.group].name.startswith(
    ("UpperArm", "Forearm", "Hand", "Finger"))) for v in mesh.vertices])
zone = ramp((arm-.08)/.8)*ramp((1.64-z)/.22)
# Cross sections measured on the r009 skin, not the offset joint pivots.
# Target diameter ~9% of total height with gradual taper into a four-digit paw.
levels = [.61,.72,.82,.88,.93,1.02,1.10,1.18,1.28,1.38,1.48,1.56]
def curve(values):
    return np.interp(z, levels, values)


cx = curve([.747,.708,.660,.630,.616,.595,.571,.555,.540,.524,.504,.470])
cy = curve([-.231,-.234,-.226,-.221,-.205,-.183,-.169,-.155,-.142,-.110,-.074,-.045])
shift = curve([.018,.019,.023,.028,.033,.038,.042,.044,.043,.039,.03,.015])
sx = curve([1.18,1.30,1.39,1.31,1.24,1.18,1.22,1.29,1.32,1.36,1.40,1.30])
sy = curve([1.22,1.22,1.19,1.16,1.18,1.20,1.21,1.18,1.11,1.06,1.03,1.0])
offset = np.column_stack((np.sign(x)*(shift+(abs(x)-cx)*(sx-1)),
                          (y-cy)*(sy-1), np.minimum(z-.9,0)*.18))
surface = points + zone[:,None]*offset
edges = np.array([e.vertices[:] for e in mesh.edges])
a,b = edges.ravel(), edges[:,::-1].ravel()
degree = np.maximum(1,np.bincount(b,minlength=len(points)))
# Relax wrist and shoulder transitions, leaving finger separation untouched.
mask = zone*ramp((z-.80)/.10)
for _ in range(10):
    mean = np.zeros_like(surface)
    np.add.at(mean,b,surface[a])
    surface += (.43*mask[:,None])*(mean/degree[:,None]-surface)
delta = surface-points
assert np.isfinite(delta).all() and np.max(abs(delta[arm==0])) == 0
for key in keys:
    key.data.foreach_set("co", (coords(key.data)+delta).astype(np.float32).ravel())
mesh.vertices.foreach_set("co",surface.astype(np.float32).ravel())
# In the raised pose the shoulder blends into the chest, while the outer
# elbow loses volume. Shape only the moving outer contour in bind space.
for side, sign in (("L", 1), ("R", -1)):
    key = keys["SpriteAxilla."+side]
    outer = ramp((sign*surface[:,0]-cx-.015)/.11)*ramp((arm-.25)/.57)
    contour = (.016*np.exp(-((z-1.50)/.10)**2)
               -.043*np.exp(-((z-1.341)/.105)**2)
               +.027*np.exp(-((z-1.194)/.093)**2))
    adjust = outer*contour
    for _ in range(10):
        adjust += .45*(np.bincount(b, weights=adjust[a], minlength=len(points))/degree-adjust)
    result = coords(key.data)
    result[:,0] += sign*adjust
    # Lift the chest-side edge of the shoulder saddle with partial skin influence.
    join = (ramp((sign*x-.31)/.14)*np.exp(-((z-1.535)/.093)**2)
            * np.exp(-((arm-.54)/.26)**2))
    for _ in range(18):
        join += .48*(np.bincount(b, weights=join[a], minlength=len(points))/degree-join)
    result[:,2] += .086*join
    result[:,0] += sign*.048*join
    key.data.foreach_set("co",result.ravel())
mesh.update()
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Popo.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"popo_showcase.glb"),export_animations=False,export_try_sparse_sk=True)
shutil.copyfile(base/"sprite.json",out/"sprite.json")
