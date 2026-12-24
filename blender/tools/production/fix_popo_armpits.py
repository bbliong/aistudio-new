"""Build r008. Retract the shared torso/arm web as the humerus swings."""
from pathlib import Path
import json
import bpy
import numpy as np

base = Path("production/candidates/popo/r007").resolve()
assert Path(bpy.data.filepath).resolve() == base / "Popo.blend"
out = base.parent / "r008"
out.mkdir(exist_ok=True)
config = json.loads((base/"sprite.json").read_text())
rig = bpy.data.objects["ARM_Popo"]
obj = bpy.data.objects["SM_Tubuh menyatu"]
mesh = obj.data
points = np.array([v.co[:] for v in mesh.vertices])
x, y, z = points.T
edges = np.array([e.vertices[:] for e in mesh.edges])
src, dest = edges.ravel(), edges[:,::-1].ravel()
degree = np.maximum(1,np.bincount(dest,minlength=len(points)))
# The shared strip is defined by mixed arm and torso weights. Ease its
# underside toward the shoulder without moving the outer arm or paw.
weights = np.array([sum(g.weight for g in v.groups if obj.vertex_groups[g.group].name.startswith(
    ("UpperArm","Forearm","Hand","Finger"))) for v in mesh.vertices])
def ramp(t):
    t = np.clip(t,0,1)
    return t*t*(3-2*t)

for side, sign in (("L",1),("R",-1)):
    bone = "UpperArm."+side
    # Elbow flexion must not drag the side of the ribcage outward.
    upper = obj.vertex_groups[bone]
    forearm = obj.vertex_groups["Forearm."+side]
    for i in np.flatnonzero((sign*x>.3)&(z>1.01)&(weights<.99999)):
        groups = {g.group:g.weight for g in mesh.vertices[int(i)].groups}
        amount = groups.get(forearm.index,0)*ramp((.99-weights[i])/.35)
        if amount>0:
            upper.add([int(i)],float(amount),'ADD')
            forearm.add([int(i)],float(groups[forearm.index]-amount),'REPLACE')
    name = "SpriteAxilla."+side
    zone = ramp((sign*x-.30)/.10)*ramp((z-.93)/.14)*ramp((.41-abs(y))/.12)
    blend = np.clip(4*weights*(1-weights),0,1)**.85
    delta = np.zeros_like(points)
    delta[:,2] = .82*np.clip(1.435-z,0,.34)*zone*blend
    delta[:,0] = -sign*.086*zone*blend*ramp((1.42-z)/.23)*ramp((.59-weights)/.45)
    for _ in range(16):
        for axis in (0,2):
            mean = np.bincount(dest,weights=delta[src,axis],minlength=len(points))/degree
            delta[:,axis] += .48*(mean-delta[:,axis])
    assert .1 < delta[:,2].max() < .33
    key = obj.shape_key_add(name=name,from_mix=False)
    key.data.foreach_set("co",(points+delta).astype(np.float32).ravel())
    driver = key.driver_add("value").driver
    driver.type = 'SCRIPTED'
    for var, axis in (("u","X"),("v","Z")):
        channel = driver.variables.new()
        channel.name = var
        channel.type = 'TRANSFORMS'
        target = channel.targets[0]
        target.id = rig
        target.bone_target = bone
        target.transform_type = 'ROT_'+axis
        target.rotation_mode = 'QUATERNION'
        target.transform_space = 'LOCAL_SPACE'
    driver.expression = "min(1,max(0,(2*asin(min(1,sqrt(u*u+v*v)))-0.12)/.98))"
    config["targets"][name] = [obj.name]
    config["joints"].append(dict(bone=bone,target=name,start=.12,end=1.10,swing=True))

mesh.update()
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Popo.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"popo_showcase.glb"),export_animations=False,export_try_sparse_sk=True)
(out/"sprite.json").write_text(json.dumps(config,indent=2)+"\n")

