"""Small staged props. Coordinates are in units of the unscaled Popo armature."""
from math import cos, sin, pi
import bpy
from profiles import rgba


def material(color):
    name = "Fisik "+color
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgba(color)
    m.use_nodes = True
    n = m.node_tree.nodes
    light = n.new('ShaderNodeEmission')
    light.inputs[0].default_value = m.diffuse_color
    m.node_tree.links.new(light.outputs[0], n.get('Material Output').inputs[0])
    return m


def empty(name, parent):
    obj = bpy.data.objects.new(name,None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    obj.empty_display_size = .06
    return obj


def finish(obj,parent,name,at,color,edge=0):
    obj.name = name
    obj.parent = parent
    obj.location = at
    obj.data.materials.append(material(color))
    if edge:
        mod = obj.modifiers.new("Tepi lembut","BEVEL")
        mod.width,mod.segments = edge,5
    return obj


def box(parent,name,at,size,color,edge=.035):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    for v in obj.data.vertices:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    return finish(obj,parent,name,at,color,edge)


def oval(parent,name,at,size,color):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28)
    obj = bpy.context.object
    obj.scale = size
    return finish(obj,parent,name,at,color)


def star(root):
    # Five-point wooden toy, bevelled front and back.
    for depth,r,color in [(0,.235,"B56349"),(-.019,.216,"FFBA55"),(-.04,.174,"FFE29A")]:
        mesh = bpy.data.meshes.new("Bintang")
        pts=[]
        for y in (-.067,.067):
            for k in range(10):
                a=k*pi/5
                radius=r*(.61 if k%2 else 1)
                pts.append((radius*sin(a),y,radius*cos(a)))
        faces=[tuple(reversed(range(10))),tuple(range(10,20))]
        for i in range(10):
            j=(i+1)%10
            faces.append((i,j,j+10,i+10))
        mesh.from_pydata(pts,[],faces)
        obj=bpy.data.objects.new("Bintang",mesh)
        bpy.context.scene.collection.objects.link(obj)
        finish(obj,root,"Bintang",(0,depth,0),color,.017)
    oval(root,"Kancing",(0,-.107,0),(.055,.019,.055),"EC895A")


def ball(root):
    oval(root,"Bola", (0,0,0),(.349,)*3,"337E80")
    oval(root,"Toska",(-.009,-.012,.009),(.336,)*3,"60BDB4")
    oval(root,"Cahaya",(-.036,-.03,.047),(.294,)*3,"87DBCA")
    for k in (-1,1):
        bpy.ops.mesh.primitive_torus_add(major_radius=.329,minor_radius=.024,major_segments=64,minor_segments=12)
        obj=finish(bpy.context.object,root,"Pita",(k*.039,0,k*.118),"FFF1B1")
        obj.rotation_euler[1]=.32
    oval(root,"Kilau",(-.125,-.259,.184),(.066,.032,.04),"DFFFF3")


def chair(root):
    for side in (-1,1):
        for y in (-.44,.44):
            x=side*.59
            box(root,"Kaki kursi",(x,y,.32),(.138,.14,.64),"B77056")
            box(root,"Kayu",(x-.009,y-.012,.338),(.122,.134,.61),"EAA46C")
            oval(root,"Bayangan kaki",(x,y,.002),(.153,.135,.002),"B6D1C4")
        box(root,"Tiang sandaran",(side*.59,.47,1.14),(.14,.14,1.09),"C37A57")
    box(root,"Sandaran",(0,.49,1.45),(1.51,.17,.63),"B97458",.078)
    box(root,"Panel",(0,.45,1.45),(1.46,.14,.57),"F3B87D",.065)
    box(root,"Alas",(0,0,.57),(1.58,1.28,.15),"B16C50",.072)
    box(root,"Bantalan",(0,0,.676),(1.585,1.286,.143),"D06E62",.071)
    box(root,"Puncak bantalan",(0,-.008,.71),(1.55,1.28,.11),"FFA48A",.053)
    box(root,"Lis",(0,-.647,.693),(1.42,.014,.018),"FFDBC0",.006)
    oval(root,"Bayangan kursi",(0,0,.001),(.98,.79,.001),"C1D9CE")
