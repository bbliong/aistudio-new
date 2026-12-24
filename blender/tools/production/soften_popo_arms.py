"""Build Popo r007 from r006. Retain the hand poses, UVs and topology."""
from pathlib import Path
import shutil
import bpy
import numpy as np

base = Path("production/candidates/popo/r006").resolve()
assert Path(bpy.data.filepath).resolve() == base / "Popo.blend"
out = base.parent / "r007"
out.mkdir(exist_ok=True)
obj = bpy.data.objects["SM_Tubuh menyatu"]
mesh = obj.data
keys = mesh.shape_keys.key_blocks
n = len(mesh.vertices)


def coords(points):
    buf = np.empty(n*3, np.float32)
    points.foreach_get("co", buf)
    return buf.reshape(-1, 3)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def curve(z, values):
    # Gaussian interpolation avoids creases at the limits of individual slices.
    levels = np.linspace(.84, 1.60, 20)
    w = np.exp(-((z[:, None]-levels)/.044)**2)
    return (w @ np.array(values))/w.sum(axis=1)


basis = coords(keys[0].data)
delta = np.zeros_like(basis)
x, y, z = basis.T
for suffix, sign in [(".L", 1), (".R", -1)]:
    groups = [obj.vertex_groups[name+suffix] for name in ("UpperArm","Forearm","Shoulder","Hand")]
    indices = {g.index:i for i,g in enumerate(groups)}
    weights = np.zeros((n,4))
    for v in mesh.vertices:
        for g in v.groups:
            if g.group in indices:
                weights[v.index,indices[g.group]] = g.weight
    mask = smooth((weights.sum(axis=1)-.08)/.85)*smooth((z-.88)/.105)*smooth((1.61-z)/.145)
    # At the arm/torso bridge keep the inner seam in place. Slim both
    # shoulder caps and the forearm crest, without squeezing the elbow.
    outer = smooth((sign*x-.405)/.205)
    inset = curve(z,[0,0,.013,.031,.035,.029,.021,.017,.012,.022,.032,.043,.051,.056,.06,.059,.056,.049,.03,0])
    delta[:,0] -= sign*mask*outer*inset
    center = curve(z,[-.24,-.23,-.205,-.194,-.186,-.18,-.171,-.164,-.157,-.15,-.145,-.138,-.127,-.115,-.10,-.084,-.065,-.05,-.04,-.03])
    depth = curve(z,[0,0,.04,.09,.115,.11,.09,.075,.09,.13,.18,.22,.25,.27,.29,.29,.28,.25,.21,.12])
    delta[:,1] -= mask*depth*(y-center)
    # Redistribute only the shared influence of the two arm bones around
    # the elbow, retaining the exact combined weight on each vertex.
    total = weights[:,0]+weights[:,1]
    mix = smooth((.217-abs(z-1.17))/.12)*smooth((total-.3)/.6)
    blend = smooth((1.335-z)/.33)
    fore = weights[:,1]+.66*mix*(blend*total-weights[:,1])
    for i in np.flatnonzero(mix>0):
        for group, value in zip(groups[:2],(total[i]-fore[i],fore[i])):
            group.add([int(i)],float(max(0,value)),'REPLACE')

# Relax skin weights across the armpit on the connected surface, never
# between nearby but unrelated triangles of the belly and the inner arm.
zone = smooth((abs(x)-.28)/.105)*smooth((.69-abs(x))/.11)
zone *= smooth((z-1.08)/.16)*smooth((1.71-z)/.16)
zone *= smooth((.43-abs(y))/.16)
edges = np.empty(len(mesh.edges)*2,np.int32)
mesh.edges.foreach_get("vertices",edges)
links = edges.reshape(-1,2)
links = links[np.any(zone[links]>0,axis=1)]
dest,src = np.concatenate((links,links[:,::-1])).T
active = np.flatnonzero(zone>0)
names = ["Chest","Spine","Hips"]+[part+"."+side for side in "LR" for part in ("Shoulder","UpperArm","Forearm")]
groups = [obj.vertex_groups[name] for name in names]
idx = {g.index:i for i,g in enumerate(groups)}
weights = np.zeros((n,len(groups)))
for i in np.unique(dest):
    for g in mesh.vertices[int(i)].groups:
        if g.group in idx:
            weights[i,idx[g.group]]=g.weight
total = weights.sum(axis=1)
degree = np.maximum(1,np.bincount(dest,minlength=n))
for step in range(32):
    mean = np.zeros_like(weights)
    np.add.at(mean,dest,weights[src])
    weights[active] += .68*zone[active,None]*(mean[active]/degree[active,None]-weights[active])
for i in active:
    if total[i] < .999:
        continue
    row = weights[i]
    row[row<.0001]=0
    row /= row.sum()
    for index in [g.group for g in mesh.vertices[int(i)].groups if g.group in idx]:
        obj.vertex_groups[index].remove([int(i)])
    for j in np.flatnonzero(row):
        groups[j].add([int(i)],float(row[j]),'REPLACE')

# Ease the old sculpt ridge into the shoulder. Move every shape key by
# exactly the same offset so the finger deltas stay relative to Basis.
surface = basis+delta
for step in range(9):
    mean = np.zeros_like(surface)
    np.add.at(mean,dest,surface[src])
    surface[active] += .48*zone[active,None]*(mean[active]/degree[active,None]-surface[active])
delta = surface-basis
assert np.max(abs(delta[z<.88])) == 0
for key in keys:
    points = coords(key.data)
    if key.name.startswith("SpriteVolume.UpperArm"):
        points = basis+.12*(points-basis)
    elif key.name.startswith("SpriteVolume.Forearm"):
        points = basis+.25*(points-basis)
    key.data.foreach_set("co",(points+delta).ravel())
mesh.vertices.foreach_set("co",(basis+delta).ravel())
mesh.update()
assert np.isfinite(delta).all()
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Popo.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"popo_showcase.glb"),export_animations=False,export_try_sparse_sk=True)
shutil.copyfile(base/"sprite.json",out/"sprite.json")
print("Updated vertices:",np.count_nonzero(np.linalg.norm(delta,axis=1)))
