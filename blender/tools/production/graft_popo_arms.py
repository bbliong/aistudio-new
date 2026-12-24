import bpy,bmesh,numpy as np, os
from pathlib import Path
from mathutils import Vector, Quaternion
base=Path('production/candidates/popo/r010').resolve()
out=base.parent/'r011'
assert Path(bpy.data.filepath).resolve()==base/'Popo.blend'
src=Path(os.environ['POPO_ARM_SOURCE'])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
donor=bpy.data.objects['Figur Karakter']
dm=bmesh.new()
dm.from_mesh(donor.data)
dm.transform(donor.matrix_world)
bmesh.ops.remove_doubles(dm,verts=list(dm.verts),dist=.000001)
def isolate(sign):
    part=dm.copy()
    bmesh.ops.delete(part,geom=[v for v in part.verts if v.co.x*sign<.327 or v.co.z>.11 or v.co.z<-.32 or v.co.y>-.065],context='VERTS')
    seed=max(part.verts,key=lambda v:sign*v.co.x)
    stack=[seed]
    seen={seed}
    while stack:
        v=stack.pop()
        for e in v.link_edges:
            u=e.other_vert(v)
            if u not in seen:
                stack.append(u)
                seen.add(u)
    bmesh.ops.delete(part,geom=[v for v in part.verts if v not in seen],context='VERTS')
    part.verts.index_update()
    return part
def loops(bm):
    edges={e for e in bm.edges if e.is_boundary}
    rings=[]
    while edges:
        e=edges.pop()
        ring=list(e.verts)
        while ring[-1]!=ring[0]:
            nxt=[e for e in ring[-1].link_edges if e in edges]
            if not nxt:break
            e=nxt[0]
            edges.remove(e)
            ring.append(e.other_vert(ring[-1]))
        rings.append(ring[:-1])
    return sorted(rings,key=len,reverse=True)
parts=[isolate(s) for s in [1,-1]]
dm.free()
bpy.ops.wm.open_mainfile(filepath=str(base/'Popo.blend'),load_ui=False,use_scripts=False)
o=bpy.data.objects['SM_Tubuh menyatu']
m=o.data
bm=bmesh.new()
bm.from_mesh(m)
w=np.array([sum(g.weight for g in v.groups if o.vertex_groups[g.group].name.startswith(('UpperArm','Forearm','Hand','Finger'))) for v in m.vertices])
bmesh.ops.delete(bm,geom=[v for v in bm.verts if w[v.index]>.38],context='VERTS')
import json,hashlib
bmesh.ops.delete(bm,geom=[e for e in bm.edges if e.is_wire],context='EDGES')
body_rings=loops(bm)
assert len(body_rings)==2
rig=bpy.data.objects['ARM_Popo']
deform=bm.verts.layers.deform.active
layers=bm.verts.layers.shape
uv=list(bm.loops.layers.uv.values())
def smooth(a):
    a=np.clip(a,0,1)
    return a*a*(3-2*a)

def stitch(a,b,posed):
    # Match the two arclengths around the socket, keeping the donor faces.
    def order(ring):
        yz=np.array([posed.get(v,v.co)[1:] for v in ring])
        y,z=(yz-yz.mean(0)).T
        if (y*np.roll(z,-1)-z*np.roll(y,-1)).sum()<0:
            ring=ring[::-1]
        start=np.argmax([posed.get(v,v.co)[1] for v in ring])
        ring=ring[start:]+ring[:start]
        ring.append(ring[0])
        s=np.cumsum([(Vector(posed.get(v,v.co))-Vector(posed.get(u,u.co))).length for u,v in zip(ring,ring[1:])])
        return ring,s/s[-1]
    a,sa=order(a)
    b,sb=order(b)
    i=j=0
    while i<len(sa) or j<len(sb):
        if j==len(sb) or (i<len(sa) and sa[i]<sb[j]):
            bm.faces.new((a[i],a[i+1],b[j]))
            i+=1
        else:
            bm.faces.new((a[i],b[j+1],b[j]))
            j+=1

report={'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'arms':{}}
config=json.loads((base/'sprite.json').read_text())
for item in config['joints']:
    if item['bone'].startswith('Forearm.'):
        item.update(start=.04,end=1.00)
for fc in m.shape_keys.animation_data.drivers:
    if 'SpriteVolume.Forearm.' in fc.data_path:
        fc.driver.expression='min(1,max(0,(2*acos(min(1,abs(v)))-0.04)/0.96))'
old=set(bm.faces)
checks=[]
for sign,side,part in zip([1,-1],'LR',parts):
    ring,=loops(part)
    socket=next(r for r in body_rings if r[0].co.x*sign>0)
    P=np.array([v.co[:] for v in part.verts])
    x,y,z=P.T.copy()
    x*=sign
    # Rigid registration in the open-palm pose, same uniform scale both arms.
    target=P*1.72+[sign*.029,.231,1.765]
    for name,axis,angle,roll in [('UpperArm',(.239,.133,-.962),1.11,0),
                                 ('Forearm',(.816,.365,-.449),.85,.62),
                                 ('Hand',(.926,.04,-.377),.22,.48)]:
        bone=rig.pose.bones[name+'.'+side]
        bone.rotation_mode='QUATERNION'
        axis=Vector((sign*axis[0],*axis[1:])).normalized()
        bone.rotation_quaternion=Quaternion(axis,sign*angle)@Quaternion((0,1,0),sign*roll)
    bpy.context.view_layer.update()
    # Longitudinal and lateral coordinates in the plane of the open paw.
    u=.65*(x-.59)+.76*(z+.10)
    v=.76*(x-.59)-.65*(z+.10)
    elbow=smooth((x-.395)/.144)
    wrist=smooth((u+.065)/.121)
    fingers=smooth((u-.069)/.062)
    tip=smooth((u-.124)/.059)
    # Thumb lies on the medial edge in the source.
    digit=np.digitize(v,[-.060,-.004,.053])
    weights={'UpperArm':1-elbow,'Forearm':elbow*(1-wrist),'Hand':elbow*wrist*(1-fingers)}
    for k,label in enumerate(['Thumb','Index','Middle','Pinky']):
        for n,f in [(1,1-tip),(2,tip)]:
            weights['Finger'+label+str(n)]=elbow*wrist*fingers*f*(digit==k)
    assert np.allclose(sum(weights.values()),1)
    transform=np.zeros((len(P),3,4))
    groups=[]
    for name,weight in weights.items():
        bone=rig.pose.bones[name+'.'+side]
        groups.append((o.vertex_groups[bone.name].index,weight))
        transform+=weight[:,None,None]*np.array(bone.matrix@bone.bone.matrix_local.inverted())[:3]
    inv=np.linalg.inv(transform[:,:,:3])
    def local(pos):
        return np.einsum('ijk,ik->ij',inv,pos-transform[:,:,3])
    opened=local(target)
    # Fold the donor's fingers progressively toward the palm. Each key
    # operates on the new vertices, including a separate pointing index.
    def pose(angle,spread,point=False):
        reach=np.maximum(u-.055,0)
        turn=angle*smooth(reach/.128)
        if point:
            turn*=smooth((np.abs(v+.03)-.016)/.028)
        # Integrate the curl along the finger, rotating its thickness too.
        depth=y+.20
        du=reach*(np.sinc(turn/np.pi)-1)+depth*np.sin(turn)
        dy=-reach*.5*turn*np.sinc(turn/(2*np.pi))**2+depth*(np.cos(turn)-1)
        dv=-spread*v*smooth(reach/.10)
        return local(target+1.72*np.column_stack((sign*(.65*du+.76*dv),
                      dy,.76*du-.65*dv)))
    rest=pose(.18,.16)
    shapes={'Buka':opened,'Kepal':pose(2.05,.42),'Genggam':pose(1.39,.28),'Tunjuk':pose(1.99,.22,True)}
    # Keep volume responses small and cancel them at the reference pose.
    bumps={}
    for name,t,center in [('UpperArm',x-.388,[.388,-.2,-.183]),('Forearm',x-.47,[.47,-.2,-.185]),('Hand',u,[.59,-.2,-.1])]:
        mask=np.exp(-(t/.048)**2)
        bumps['SpriteVolume.'+name]=np.einsum('ijk,ik->ij',inv,(P-np.array(center)*[sign,1,1])*mask[:,None]*.045)
    reference=opened.copy()
    for key,bump in bumps.items():
        reference-=m.shape_keys.key_blocks[key+'.'+side].value*bump
    shapes['Buka']=reference
    shapes.update({k:rest+b for k,b in bumps.items()})
    # Straighten the resting limb in a rotating cross section. Restore the
    # original donor surface as the arm returns to the registration pose.
    blend=smooth((x-.345)/.085)*(1-smooth((u+.103)/.128))
    t=(x-.33)*1.72
    fore=smooth((t-.17)/.26)
    longitudinal=t*(1-fore)+(.50+1.72*u)*fore
    radial=(z+.188)*1.72*(1-fore)-1.72*v*fore
    depth=(y+.2)*1.72
    twist=1.03*smooth((longitudinal-.18)/.36)
    lateral=radial*np.cos(twist)-depth*np.sin(twist)
    straight=np.column_stack((sign*(.550+.29*longitudinal+.955*lateral),
                              -.104-.235*longitudinal+depth*np.cos(twist)+radial*np.sin(twist),
                              1.45-.965*longitudinal+.295*lateral))
    shift=smooth((u+.16)/.185)
    correction=(straight-rest)*blend[:,None]+(1-blend[:,None])*shift[:,None]*[sign*.123,-.055,.025]
    rest+=correction
    for key in shapes: shapes[key]+=correction
    # Straight-arm raises must not activate a bent-elbow correction.
    edges=np.array([[q.index for q in e.verts] for e in part.edges])
    src_i,dst_i=edges.ravel(),edges[:,::-1].ravel()
    degree=np.bincount(dst_i)[:,None]
    strength=(.44*smooth((x-.36)/.045)*(1-smooth((u+.055)/.082)))[:,None]
    neutral=rest.copy()
    for _ in range(21):
        avg=np.zeros_like(rest)
        np.add.at(avg,dst_i,neutral[src_i])
        neutral+=strength*(avg/degree-neutral)
    for key in shapes: shapes[key]+=neutral-rest
    shapes['SpriteVolume.Forearm']-=correction+neutral-rest
    rest=neutral
    verts=[]
    for i,co in enumerate(rest):
        vert=bm.verts.new(co)
        verts.append(vert)
        for layer in layers.values():
            vert[layer]=co
        for key,values in shapes.items():
            vert[layers[key+'.'+side]]=values[i]
        for idx,weight in groups:
            if weight[i]>1e-7:vert[deform][idx]=float(weight[i])
    for face in part.faces:
        bm.faces.new([verts[v.index] for v in face.verts])
    stitch(socket,[verts[v.index] for v in ring],dict(zip(verts,target)))
    # Relax the socket and harmonise deformation weights over the join.
    border=set(socket)|{verts[q.index] for q in ring}
    affected=list(border)
    fade=[1.]*len(affected)
    for f in [.95,.83,.65,.45,.25,.10,.04,0.]:
        nxt={e.other_vert(q) for q in border for e in q.link_edges}-border
        border.update(nxt)
        affected.extend(nxt)
        fade.extend([f]*len(nxt))
    keep={q:smooth((.396-x[i])/.048) for i,q in enumerate(verts)}
    fade=[val*keep.get(q,1.) for val,q in zip(fade,affected)]
    ix={q:i for i,q in enumerate(affected)}
    a,b=np.array([(i,ix[e.other_vert(q)]) for i,q in enumerate(affected) if fade[i] for e in q.link_edges]).T
    def relax(data,n):
        strength=.44*np.array(fade)[:,None]
        degree=np.maximum(1,np.bincount(a,minlength=len(data)))[:,None]
        for _ in range(n):
            avg=np.zeros_like(data)
            np.add.at(avg,a,data[b])
            data+=strength*(avg/degree-data)
        return data
    surface=relax(np.array([q.co[:] for q in affected]),32)
    names=[o.vertex_groups[name].index for name in ['Chest','Spine','Shoulder.'+side,'UpperArm.'+side]]
    skin=relax(np.array([[q[deform].get(k,0.) for k in names] for q in affected]),20)
    ax=layers['SpriteAxilla.'+side]
    correction=relax(np.array([(q[ax]-q.co)[:] for q in affected]),32)
    for i,q in enumerate(affected):
        if fade[i]==0:continue
        shift=Vector(surface[i])-q.co
        for layer in layers.values():
            q[layer]=q[layer]+shift
        q.co=surface[i]
        q[ax]=surface[i]+correction[i]
        total=sum(q[deform].get(k,0.) for k in names)
        if total>0:
            for k,val in zip(names,skin[i]):
                q[deform][k]=float(total*val/skin[i].sum())

    checks.append((verts,target,side))
    report['arms'][side]=dict(vertices=len(verts),triangles=len(part.faces),socket=len(socket),ring=len(ring))
    part.free()

for f in set(bm.faces)-old:
    f.smooth=True
    for loop in f.loops:
        for layer in uv:
            loop[layer].uv=(.590397,.804716)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.verts.index_update()
assert all(e.is_manifold for e in bm.edges)
indices=[([v.index for v in verts],target,side) for verts,target,side in checks]
bm.to_mesh(m)
bm.free()
m.update()
keys=m.shape_keys.key_blocks
for side in 'LR':keys['Buka.'+side].value=1
bpy.context.view_layer.update()
ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
actual=np.array([v.co[:] for v in ev.data.vertices])
for ids,target,side in indices:
    error=np.linalg.norm(actual[ids]-target,axis=1)
    distal=error[abs(target[:,0])>.72]
    report['arms'][side].update(socketMax=float(error.max()),distalMax=float(distal.max()),distalCount=len(distal))
print('QA',report)
for side in 'LR':
    keys['Buka.'+side].value=0
    for name in ('UpperArm','Forearm','Hand'):
        rig.pose.bones[name+'.'+side].rotation_quaternion.identity()
bpy.context.view_layer.update()
out.mkdir(exist_ok=True)
(out/'graft.json').write_text(json.dumps(report,indent=2)+'\n')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Popo.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'popo_showcase.glb'),export_animations=False,export_try_sparse_sk=True)
(out/'sprite.json').write_text(json.dumps(config,indent=2)+'\n')

