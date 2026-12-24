"""Run from repository root with Blender 5.3 -b production/candidates/popo/r005/Popo.blend -P this_file."""
import json
from pathlib import Path
import bpy
from mathutils import Vector

root = Path("production/candidates/popo")
assert Path(bpy.data.filepath).resolve() == (root / "r005/Popo.blend").resolve()
out = root / "r006"
out.mkdir(exist_ok=True)
objects = bpy.data.objects
rig = objects["ARM_Popo"]
body = objects["SM_Tubuh menyatu"]
head = objects["SM_Kepala"]
mouth = objects["SM_Rongga mulut"]
assert len(rig.data.bones) == 54
drivers = []
rig_map = {"version": 1, "targets": {}, "joints": []}


def control(name, minimum=0.0):
    rig[name] = 0.0
    rig.id_properties_ui(name).update(min=minimum, max=1.0)


def drive(curve, variable, expression, bone=None):
    driver = curve.driver
    drivers.append(driver)
    v = driver.variables.new()
    v.name = "v"
    v.type = 'TRANSFORMS' if bone else 'SINGLE_PROP'
    t = v.targets[0]
    t.id = rig
    if bone:
        t.bone_target = bone
        t.transform_type = 'ROT_W'
        t.rotation_mode = 'QUATERNION'
        t.transform_space = 'LOCAL_SPACE'
    else:
        t.data_path = f'["{variable}"]'
    driver.expression = expression


def shape(obj, name, prop=None):
    key = obj.shape_key_add(name=name, from_mix=False)
    rig_map["targets"].setdefault(name, []).append(obj.name)
    if prop:
        drive(key.driver_add("value"), prop, "v")
    return key


# Scale the entire assembly, including bone-parented lips, whiskers and eyes.
control("SpriteSquash", -1.0)
control("SpriteJoy")
control("SpriteGrin")
for axis in range(3):
    drive(rig.pose.bones["Head"].driver_add("scale", axis), "SpriteSquash",
          "1-0.115*v" if axis == 1 else "1/sqrt(1-0.115*v)")

# Bake a local 5x3x5 cheek lattice into one portable morph. No cage in GLB.
data = bpy.data.lattices.new("Cheek cage")
data.points_u, data.points_v, data.points_w = 5, 3, 5
cage = objects.new("Cheek cage", data)
bpy.context.scene.collection.objects.link(cage)
cage.location = head.matrix_world.translation
cage.scale = (1.3/4, 1.5/2, 1.2/4)
for i, pt in enumerate(data.points):
    u, v, w = i % 5, (i // 5) % 3, i // 15
    if v == 0 and w == 1 and u != 2:
        pt.co_deform += Vector((.12 if u > 2 else -.12, -.018, .29))
mod = head.modifiers.new("Sprite cheeks", 'LATTICE')
mod.object = cage
bpy.context.view_layer.objects.active = head
bpy.ops.object.modifier_apply_as_shapekey(modifier=mod.name)
cheek = head.data.shape_keys.key_blocks[-1]
cheek.name = "SpriteCheek"
assert max((p.co-v.co).length for p,v in zip(cheek.data, head.data.vertices)) > .005
rig_map["targets"][cheek.name] = [head.name]
drive(cheek.driver_add("value"), "SpriteJoy", "v")
objects.remove(cage, do_unlink=True)
bpy.data.lattices.remove(data)

grin = shape(mouth, "SpriteCorners", "SpriteGrin")
for pt in grin.data:
    x = pt.co.x
    pt.co += Vector((x*.16, .0, .041*(x/.2)**2))

for side in ("L", "R"):
    # Use identical interpolation on the eyelashes so they follow the lids.
    for name in ("SM_Mata", "Lash 1", "Lash 2"):
        obj = objects[name+"."+side]
        keys = obj.data.shape_keys.key_blocks
        key = shape(obj, "SpriteHappy."+side, "SpriteJoy")
        # Follow the closed-lid silhouette, then lift the middle of the arc.
        # Keep the ink slightly proud of the cheeks at full compression.
        for i, pt in enumerate(key.data):
            pt.co = keys["Blink."+side].data[i].co
            if name == "SM_Mata":
                arc = max(0, 1-(pt.co.x/.197)**2)
                pt.co.z = pt.co.z*.48 + .083*arc - .028
                pt.co.y -= .018*arc
            else:
                pt.co.z -= .015

    # Local volume compensation. Restrict by both distance and skin weights,
    # otherwise an elbow near the flank would inflate the belly too.
    for part, parent, radius, gain, start, end in [
        ("UpperArm","Shoulder",.23,.028,.55,1.75),
        ("Forearm","UpperArm",.165,.023,.38,1.85),
        ("Hand","Forearm",.12,.014,.24,1.35),
    ]:
        bone = part+"."+side
        center = rig.data.bones[bone].head_local
        axis = rig.data.bones[bone].vector.normalized()
        groups = {body.vertex_groups[n].index for n in (bone,parent+"."+side)}
        key = shape(body,"SpriteVolume."+bone)
        count = 0
        for v in body.data.vertices:
            offset = v.co-center
            if offset.length >= radius:
                continue
            weight = sum(g.weight for g in v.groups if g.group in groups)
            if weight <= .01:
                continue
            radial = offset-axis*offset.dot(axis)
            delta = radial.normalized()*gain*weight*(1-(offset.length/radius)**2)**2
            key.data[v.index].co += delta
            count += 1
        assert count > 10, bone
        rig_map["joints"].append(dict(bone=bone,target=key.name,start=start,end=end))
        drive(key.driver_add("value"), None,
              f"min(1,max(0,(2*acos(min(1,abs(v)))-{start})/({end}-{start})))",bone)

bpy.context.scene.frame_set(1)
assert all(d.is_valid for d in drivers)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str((out/"Popo.blend").resolve()))
bpy.ops.export_scene.gltf(filepath=str((out/"popo_showcase.glb").resolve()), export_animations=False,
                         export_try_sparse_sk=True)
(out/"sprite.json").write_text(json.dumps(rig_map, indent=2), encoding="utf8")
print("Sprite drivers:",len(drivers))
