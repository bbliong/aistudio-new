"""Refit the r011 shoulder and elbow in bind and presentation space.

Run from repo root on r011/Popo.blend. Keep donor fingers and paw controls
as authored. The raised target is solved back through the armature.
"""
from pathlib import Path
import sys
import json
import shutil
import bpy
import numpy as np
from mathutils import Quaternion, Vector


base = Path("production/candidates/popo/r011").resolve()
assert Path(bpy.data.filepath).resolve() == base / "Popo.blend"
seams = "--seams" in sys.argv
out = base.parent / ("r013" if seams else "r012")
out.mkdir(exist_ok=True)
rig = bpy.data.objects["ARM_Popo"]
body = bpy.data.objects["SM_Tubuh menyatu"]
mesh = body.data
keys = mesh.shape_keys.key_blocks
points = np.array([v.co[:] for v in mesh.vertices])
edges = np.array([e.vertices[:] for e in mesh.edges])
a, b = edges.ravel(), edges[:, ::-1].ravel()
degree = np.bincount(b)[:, None]
weights = np.zeros((len(points), len(body.vertex_groups)))
for vert in mesh.vertices:
    for group in vert.groups:
        weights[vert.index, group.group] = group.weight
arm = weights[:, [g.index for g in body.vertex_groups if g.name.startswith(
    ("UpperArm", "Forearm", "Hand", "Finger"))]].sum(axis=1)


def ramp(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def relax(pos, region, steps):
    pos = pos.copy()
    for _ in range(steps):
        avg = np.zeros_like(pos)
        for k in range(3):
            avg[:, k] = np.bincount(b, weights=pos[a,k], minlength=len(pos))
        pos += .48*region[:,None]*(avg/degree-pos)
    return pos


def sample():
    bpy.context.view_layer.update()
    ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return np.array([v.co[:] for v in ev.data.vertices])


def shift(key, change):
    buf = np.empty(points.size, np.float32)
    key.data.foreach_get("co", buf)
    key.data.foreach_set("co", (buf+change.ravel()).astype(np.float32))


# Same rotation order as palmStudy. Keep the original open hand as the
# locked reference from the wrist outward.
for sign, side in zip([1,-1], "LR"):
    for name, axis, angle, roll in [
        ("UpperArm", (.239,.133,-.962), 1.11, 0),
        ("Forearm", (.816,.365,-.449), .85, .62),
        ("Hand", (.926,.04,-.377), .22, .48)
    ]:
        bone = rig.pose.bones[name+"."+side]
        axis = Vector((sign*axis[0], *axis[1:])).normalized()
        bone.rotation_quaternion = Quaternion(axis,sign*angle) @ Quaternion((0,1,0),sign*roll)
    keys["Buka."+side].value = 1
posed = sample()
linear = np.zeros((len(points),3,3))
for g in body.vertex_groups:
    bone = rig.pose.bones[g.name]
    mat = bone.matrix @ bone.bone.matrix_local.inverted()
    linear += weights[:,g.index,None,None]*np.array(mat)[:3,:3]

# Redistribute the sharp inner fold across the two bones.
x,y,z = points.T
s = np.sign(x)
X = abs(x)
region = ramp((arm-.10)/.57)*ramp((z-.936)/.145)*ramp((1.635-z)/.18)
neutral = relax(points, region, 21)
nx,ny,nz = neutral.T.copy()
cx = .70-.31*(nz-.94)
cy = -.232+.28*(nz-.94)
dx,dy = abs(nx)-cx,ny-cy
radius = np.maximum(.05, np.hypot(dx,dy))
goal = .132+.025*ramp((nz-.95)/.42)
fit = region*ramp((1.53-nz)/.20)
neutral[:,0] += s*fit*dx*(goal/radius-1)
neutral[:,1] += fit*dy*(goal/radius-1)
neutral = relax(neutral,region,7)
# Round off the shoulder cap in the down position.
neutral[:,0] -= s*.028*np.exp(-((nz-1.355)/.095)**2)*ramp((abs(nx)-.606)/.084)
delta = neutral-points

# Measure the shoulder in posed space. The donor's upper arm is a
# gently descending tube, blending into the chest at the axilla.
px,py,pz = posed.T
ax = abs(px)
sock = ramp((ax-.365)/.155)*(1-ramp((ax-.625)/.115))*ramp((arm-.055)/.285)
target = relax(posed,sock,18)
tx,ty,tz = target.T.copy()
u = abs(tx)
center = 1.473-.205*(u-.545)
lateral = ty+.109
vertical = tz-center
radius = np.maximum(.035,np.hypot(lateral,vertical))
goal = .159+.021*ramp((.706-u)/.196)
diff = sock*(goal/radius-1)
target[:,1] += lateral*diff
target[:,2] += vertical*diff
target[:,2] += .061*ramp((.69-u)/.26)*ramp((u-.235)/.17)*ramp((tz-1.42)/.155)*ramp((1.84-tz)/.155)
target = relax(target,np.maximum(sock,.84*region*ramp((.68-u)/.20)),10)

# Recess only the lower corner of the socket to avoid a membrane
# between the flank and the raised upper arm.
corner = np.exp(-((abs(target[:,0])-.536)/.105)**2-((target[:,2]-1.245)/.100)**2)
corner *= ramp((.72-ax)/.075)*ramp((.17-abs(target[:,1]+.11))/.10)
target[:,0] -= s*.026*corner
target[:,2] += .028*corner
if seams:
    # A narrow bevel at the intersection of the chest and the inside arm.
    # Relax both end poses, not the whole limb or the paw.
    socket = (ramp((ax-.33)/.115)*ramp((.729-ax)/.10)
              *ramp((posed[:,2]-1.00)/.15)*ramp((1.425-posed[:,2])/.11))
    neutral = relax(neutral,socket,41)
    target = relax(target,socket,34)
    delta = neutral-points

for key in keys:
    shift(key,delta)
mesh.vertices.foreach_set("co",neutral.astype(np.float32).ravel())
compensation = np.linalg.solve(linear,(target-posed)[:,:,None])[:,:,0]-delta
for sign,side in zip([1,-1],"LR"):
    shift(keys["SpriteAxilla."+side], compensation*(sign*x>0)[:,None]/keys["SpriteAxilla."+side].value)
mesh.update()
body.update_tag()
final = sample()
locked = ax>.74
error = np.linalg.norm(final-posed,axis=1)
stats = dict(lockedVertices=int(locked.sum()), maxOpenDelta=float(error[locked].max()),
             maxResidual=float(np.linalg.norm(final-target,axis=1).max()))
print("QA",stats)
assert stats["maxResidual"] < 1e-5 and stats["maxOpenDelta"] < 1e-6
for side in "LR":
    keys["Buka."+side].value=0
    for name in ("UpperArm","Forearm","Hand"):
        rig.pose.bones[name+"."+side].rotation_quaternion.identity()
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Popo.blend"))
bpy.ops.export_scene.gltf(filepath=str(out/"popo_showcase.glb"),export_animations=False,export_try_sparse_sk=True)
shutil.copyfile(base/"sprite.json",out/"sprite.json")
(out/"arm-fit.json").write_text(json.dumps(stats,indent=2)+"\n")
# Blender exports morph normals in isolation. The open pose combines
# forearm and shoulder correctives, so solve their combined normal from
# the posed surface and move it back through the same skin matrices.
def unit(v):
    return v/np.maximum(np.linalg.norm(v,axis=1)[:,None],1e-9)


def normals(pos):
    mesh.calc_loop_triangles()
    tri = np.array([t.vertices[:] for t in mesh.loop_triangles])
    i,j,k = tri.T
    face = np.cross(pos[j]-pos[i],pos[k]-pos[i])
    n = np.zeros_like(pos)
    for corner in tri.T:
        np.add.at(n,corner,face)
    return unit(relax(unit(n),np.ones(len(n)),12))


def fit_normals(path):
    import struct
    from mathutils.kdtree import KDTree
    buf = bytearray(path.read_bytes())
    header_size = struct.unpack_from("<I",buf,12)[0]
    gltf = json.loads(buf[20:20+header_size])
    prim_mesh = next(p for p in gltf["meshes"] if "Buka.L" in p.get("extras",{}).get("targetNames",[]))
    prim, = prim_mesh["primitives"]

    def attr(ref,typ,shape):
        view = gltf["bufferViews"][ref["bufferView"]]
        assert "byteStride" not in view
        offset = 28+header_size+view.get("byteOffset",0)+ref.get("byteOffset",0)
        return np.ndarray(shape,dtype=typ,buffer=buf,offset=offset)

    def fetch(idx):
        acc = gltf["accessors"][idx]
        assert acc["type"]=="VEC3" and acc["componentType"]==5126
        if "sparse" not in acc:
            return np.arange(acc["count"]),attr(acc,"<f4",(acc["count"],3))
        sp = acc["sparse"]
        ind = sp["indices"]
        return (attr(ind,{5121:"u1",5123:"<u2",5125:"<u4"}[ind["componentType"]],(sp["count"],)),
                attr(sp["values"],"<f4",(sp["count"],3)))

    _,positions = fetch(prim["attributes"]["POSITION"])
    _,base_normal = fetch(prim["attributes"]["NORMAL"])
    tree = KDTree(len(neutral))
    for i,vec in enumerate(neutral):
        tree.insert(vec,i)
    tree.balance()
    ids = np.array([tree.find((u,-w,v))[1] for u,v,w in positions])
    def gl(v):
        return v[ids][:,[0,2,1]]*[1,1,-1]
    mask = (ramp((arm-.03)/.32)*ramp((1.105-ax)/.122))[ids,None]
    base_normal[:] = unit(base_normal*(1-mask)+gl(normals(neutral))*mask)
    normal = normals(final)
    # Smooth the taper across changes of triangle density at the elbow.
    fx,fy,fz = final.T
    station = abs(fx)
    h = np.clip(station-.756,0,.32)
    slope = -.22+3.2*h
    vertical = fz-(1.436-.22*(station-.756)+1.60*h*h)
    side_n = unit(np.column_stack((-np.sign(fx)*slope*vertical,
                                  fy+.115,vertical)))
    factor = (ramp((station-.43)/.176)*ramp((1.09-station)/.14))[:,None]
    normal = unit(normal*(1-factor)+side_n*factor)
    if seams:
        # Fade with distance across the chest instead of abruptly switching
        # normal fields at the upper arm weight boundary.
        zone = (ramp((ax-.135)/.161)*ramp((.74-ax)/.15)*
                ramp((posed[:,2]-.91)/.245)*ramp((1.82-posed[:,2])/.164))
        mask = np.maximum(mask,zone[ids,None])
        base = normals(neutral)
        base = unit(relax(base,zone,65))
        # At half raise, the chest-side edge and the inside of the arm
        # nearly coincide. Align their shading over the inner arc, using
        # bind position rather than weight to follow adjacent vertices.
        nx,ny,nz = neutral.T
        crease = (ramp((abs(nx)-.323)/.10)*ramp((.60-abs(nx))/.105)*
                  ramp((nz-1.068)/.119)*ramp((1.395-nz)/.124)*
                  ramp((.196-abs(ny+.135))/.104))[:,None]
        mask = np.maximum(mask,crease[ids])
        zone = np.maximum(zone,crease[:,0])
        depth = (ny+.11)/.117
        down = unit(np.column_stack((-.38*s,depth,-.43*np.ones_like(s))))
        base = unit(base*(1-crease)+down*crease)
        base_normal[:] = unit(base_normal*(1-zone[ids,None])+gl(base)*zone[ids,None])
        normal = unit(relax(normal,zone,85))
        up = unit(np.column_stack((.04*s,depth,-.73*np.ones_like(s))))
        normal = unit(normal*(1-crease)+up*crease)
    local_n = unit(np.linalg.solve(linear,normal[:,:,None])[:,:,0])
    axilla = []
    for name, morph in zip(prim_mesh["extras"]["targetNames"],prim["targets"]):
        if "NORMAL" not in morph:
            continue
        ii,delta_n = fetch(morph["NORMAL"])
        mix = mask[ii]
        delta_n *= 1-mix
        if name.startswith("SpriteAxilla"):
            axilla.append((name,morph))
    # Dense deltas cover split UV vertices that had no shoulder normal
    # in Blender's individual sparse corrective.
    binary = buf[28+header_size:]
    for name,morph in axilla:
        sign = 1 if name.endswith(".L") else -1
        correction = (gl(local_n)-base_normal)*mask*(sign*positions[:,:1]>0)
        payload = correction.astype("<f4").tobytes()
        gltf["accessors"][morph["NORMAL"]] = dict(bufferView=len(gltf["bufferViews"]),
            componentType=5126,count=len(positions),type="VEC3")
        gltf["bufferViews"].append(dict(buffer=0,byteOffset=len(binary),byteLength=len(payload),target=34962))
        binary.extend(payload)
    gltf["buffers"][0]["byteLength"]=len(binary)
    doc=json.dumps(gltf,separators=(",",":")).encode()
    doc+=b" "*(-len(doc)%4)
    buf=struct.pack("<4sIII4s",b"glTF",2,28+len(doc)+len(binary),len(doc),b"JSON")
    buf+=doc+struct.pack("<I4s",len(binary),b"BIN\x00")+binary
    path.write_bytes(buf)


fit_normals(out/"popo_showcase.glb")

