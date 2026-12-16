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


def stairs(root):
    # Three child-sized pastel wooden steps descending toward -Y with a far-side handrail.
    # Step tops: top landing z=.54 (y=.56..1.04), step 1 z=.36 (y=.08..0.56),
    # step 2 z=.18 (y=-.40..0.08), floor z=0.0 (y < -.40).
    for name, y, h in [("Undak atas", .80, .54), ("Undak tengah", .32, .36), ("Undak bawah", -.16, .18)]:
        box(root, name, (0, y, h/2), (1.72, .50, h), "C6845E", .028)
        box(root, name+" papan", (0, y-.01, h-.024), (1.78, .53, .062), "F1BC84", .020)
        box(root, name+" lis", (0, y-.26, h-.016), (1.72, .03, .03), "FFE1BA", .008)
    # Far-side posts & rail (+X) so camera on -X sees Popo's feet unobstructed.
    for i, (y, z) in enumerate([(.95, .54), (.32, .36), (-.30, .18)]):
        box(root, f"Tiang tangga {i}", (.80, y, z+.52), (.10, .10, 1.04), "BA7352", .022)
    rail = box(root, "Pegangan tangga", (.80, .32, 1.40), (.11, 1.56, .10), "ECA86F", .025)
    rail.rotation_euler[0] = -.27
    oval(root, "Bayangan tangga", (0, .32, .001), (1.02, .98, .001), "C1D9CE")


def mattress(root):
    # Soft pastel bed cushion pad (top surface z=.36).
    box(root, "Rangka kasur", (0, 0, .09), (2.46, 1.66, .18), "C6845E", .04)
    box(root, "Kasur bawah", (0, 0, .21), (2.42, 1.62, .20), "7BB9AE", .06)
    box(root, "Kasur atas", (0, 0, .31), (2.38, 1.58, .12), "FFF5E1", .055)
    box(root, "Selimut lipat", (.55, 0, .355), (1.15, 1.56, .045), "F2A488", .022)
    box(root, "Bantal", (-.82, 0, .42), (.56, 1.12, .16), "FDE09B", .065)
    oval(root, "Bayangan kasur", (0, 0, .001), (1.42, 1.02, .001), "C1D9CE")


def bench(root):
    # Garden bench with open clearance under z=2.08 so Popo (standing ~3.07)
    # must duck & crawl underneath (crawling top ~1.80-1.95).
    # Bench spans along X from -1.45 to +1.45; Popo crawls along -Y under it.
    for side in (-1, 1):
        x = side * 1.24
        for y in (-.46, .46):
            box(root, f"Kaki bangku {side}_{y:.1f}", (x, y, 1.04), (.14, .14, 2.08), "9C664C", .028)
            oval(root, f"Bayangan kaki bangku {side}_{y:.1f}", (x, y, .001), (.15, .14, .001), "B6D1C4")
        box(root, f"Palang bangku {side}", (x, 0, .38), (.10, .92, .10), "B87C5C", .02)
    box(root, "Dudukan bangku", (0, 0, 2.17), (2.78, 1.12, .18), "D58B5B", .045)
    box(root, "Papan bangku", (0, -.01, 2.22), (2.72, 1.06, .09), "F4C389", .03)
    box(root, "Sandaran bangku", (0, .52, 2.74), (2.72, .14, .56), "E4A56B", .04)
    oval(root, "Bayangan kolong", (0, 0, .001), (1.45, .72, .001), "BDD5CA")


def counter(root):
    # Kitchen counter/table for crouch-and-peek (#02). Top surface z=1.80.
    # Solid pastel front panel occludes crouched Popo cleanly from front camera.
    box(root, "Kabinet meja", (0, .04, .85), (2.42, .74, 1.70), "EEDCC5", .03)
    box(root, "Bingkai depan", (0, -.34, .85), (2.28, .05, 1.54), "DFC5A4", .02)
    for sx in (-.58, .58):
        box(root, f"Pintu kabinet {sx:.2f}", (sx, -.36, .85), (1.02, .04, 1.38), "F7EAD7", .022)
        oval(root, f"Gagang kabinet {sx:.2f}", (sx + (-.34 if sx > 0 else .34), -.40, .94), (.045, .035, .045), "C6845E")
    box(root, "Daun meja bawah", (0, 0, 1.70), (2.58, .90, .12), "C6845E", .035)
    box(root, "Daun meja atas", (0, -.01, 1.76), (2.60, .92, .08), "F3BE86", .028)
    box(root, "Lis meja", (0, -.46, 1.78), (2.54, .03, .03), "FFE1BA", .008)
    oval(root, "Bayangan meja", (0, 0, .001), (1.50, .70, .001), "C1D9CE")


def work_table(root):
    # Waist-height table (top z=1.14) with a pastel green jar/object on top (#44).
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * .92, sy * .36
            box(root, f"Kaki meja {sx}_{sy}", (x, y, .54), (.12, .12, 1.08), "B77056", .02)
            oval(root, f"Bayangan kaki meja {sx}_{sy}", (x, y, .001), (.13, .12, .001), "B6D1C4")
    box(root, "Rangka meja", (0, 0, 1.02), (1.98, .82, .10), "C6845E", .025)
    box(root, "Permukaan meja", (0, 0, 1.10), (2.14, .92, .08), "F2BD85", .028)
    box(root, "Lis meja kerja", (0, -.46, 1.12), (2.08, .025, .025), "FFE1BA", .008)
    # Green ceramic kitchen jar/canister held steady by Popo's right paw.
    gx, gy = -.34, -.02
    box(root, "Benda hijau dasar", (gx, gy, 1.29), (.34, .32, .30), "3D8E6B", .065)
    box(root, "Benda hijau utama", (gx, gy - .01, 1.30), (.31, .30, .27), "63BD91", .06)
    box(root, "Tutup benda hijau", (gx, gy, 1.46), (.30, .28, .06), "EAA46C", .022)
    oval(root, "Kilau benda hijau", (gx - .09, gy - .16, 1.35), (.045, .018, .065), "C2F2D6")
    oval(root, "Bayangan meja kerja", (0, 0, .001), (1.28, .68, .001), "C1D9CE")


def cushion(root):
    # Cozy pastel floor cushion landmark for #53 (low rise & cross).
    box(root, "Bantal lantai bawah", (0, 0, .10), (.84, .78, .18), "D97A64", .065)
    box(root, "Bantal lantai atas", (0, 0, .19), (.80, .74, .14), "F8B195", .06)
    oval(root, "Kancing bantal", (0, 0, .265), (.065, .065, .022), "FDE09B")
    oval(root, "Bayangan bantal", (0, 0, .001), (.56, .52, .001), "C1D9CE")


def stairs_sofa(root):
    # Stairs descending along -Y plus a pastel living-room sofa past the bottom step (#28).
    stairs(root)
    sx, sy = -.22, -1.72
    for dx in (-.78, .78):
        for dy in (-.34, .34):
            box(root, f"Kaki sofa {dx:.2f}_{dy:.2f}", (sx + dx, sy + dy, .09), (.11, .11, .18), "A66549", .02)
    box(root, "Rangka sofa", (sx, sy, .24), (1.76, .84, .18), "C6845E", .035)
    box(root, "Dudukan sofa", (sx, sy - .02, .40), (1.62, .76, .20), "6EAFA5", .06)
    box(root, "Bantal duduk sofa", (sx, sy - .04, .47), (1.56, .70, .12), "92CEC4", .05)
    box(root, "Sandaran sofa", (sx, sy + .34, .72), (1.72, .22, .62), "5C9C93", .065)
    for side in (-1, 1):
        box(root, f"Lengan sofa {side}", (sx + side * .84, sy, .52), (.20, .82, .46), "5C9C93", .055)
    oval(root, "Bayangan sofa", (sx, sy, .001), (1.12, .62, .001), "C1D9CE")


def side_stool(root):
    # Low wooden bedside stool (top surface z=0.78) for placing the book in #48.
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * .29, sy * .23
            box(root, f"Kaki nakas {sx}_{sy}", (x, y, .36), (.095, .095, .72), "B77056", .018)
            oval(root, f"Bayangan kaki nakas {sx}_{sy}", (x, y, .001), (.10, .095, .001), "B6D1C4")
    box(root, "Rak nakas", (0, 0, .28), (.60, .48, .05), "DFA16B", .015)
    box(root, "Papan nakas", (0, 0, .74), (.78, .64, .08), "F2BD85", .025)
    box(root, "Lis nakas", (0, -.32, .76), (.74, .02, .02), "FFE1BA", .006)
    oval(root, "Bayangan nakas", (0, 0, .001), (.50, .44, .001), "C1D9CE")


def book(root):
    # Illustrated hardcover picture book (~0.62 wide x 0.44 tall) for #48 — high contrast coral/teal!
    box(root, "Sampul buku", (0, .016, 0), (.64, .038, .44), "C85645", .014)
    box(root, "Sampul depan", (0, -.004, 0), (.59, .026, .40), "E87660", .010)
    box(root, "Halaman kiri", (-.14, -.020, 0), (.26, .022, .36), "FFF3D6", .008)
    box(root, "Halaman kanan", (.14, -.020, 0), (.26, .022, .36), "FFF3D6", .008)
    box(root, "Punggung buku", (0, .016, 0), (.052, .048, .445), "9E3F32", .008)
    box(root, "Ilustrasi buku", (-.14, -.034, .04), (.19, .008, .17), "4DA89C", .003)
    box(root, "Aksen buku", (-.14, -.038, -.08), (.17, .006, .06), "F2B857", .002)
    box(root, "Teks buku", (.14, -.034, .06), (.18, .008, .05), "9E7654", .002)
    box(root, "Teks buku 2", (.14, -.034, -.04), (.17, .008, .05), "9E7654", .002)


def board(root):
    # Flat pastel wooden/cork drawing board (~0.70 wide x 0.56 tall) for #57 — bold contrasting colors!
    box(root, "Bingkai papan", (0, 0, 0), (.70, .060, .56), "A85E3D", .020)
    box(root, "Panel papan", (0, -.016, 0), (.59, .040, .46), "79C6B8", .012)
    box(root, "Kertas papan", (0, -.032, -.02), (.48, .016, .35), "FFF5DA", .006)
    box(root, "Jepit papan", (0, -.034, .23), (.22, .036, .065), "E26A54", .012)
    box(root, "Gambar papan 1", (-.10, -.044, .02), (.17, .008, .15), "E87C64", .003)
    box(root, "Gambar papan 2", (.10, -.044, -.05), (.16, .008, .14), "F4BA4E", .003)


def rug(root):
    # Soft pastel living-room floor rug for grounded two/three-character interactions.
    oval(root, "Karpet luar", (0, 0, .003), (1.72, 1.18, .004), "D9BE9A")
    oval(root, "Karpet tengah", (0, 0, .006), (1.50, 1.00, .004), "F2DFC4")
    oval(root, "Karpet dalam", (0, 0, .008), (1.06, .70, .004), "E3B492")


def doorframe(root):
    # Pastel interior wall & wooden doorframe on the right (+X) side of the opening (#42).
    # Opening is to the left (x < 0); wall stands x in [0.06, 2.30], door hinge sits at (0.02, -0.02, 0).
    box(root, "Dinding pintu", (1.22, .06, 1.72), (2.28, .22, 3.44), "F6EAD7", .02)
    box(root, "Plin dinding", (1.22, -.05, .11), (2.28, .04, .22), "E6CFAF", .01)
    box(root, "Kusen kanan", (.05, 0, 1.62), (.14, .28, 3.24), "C9845B", .022)
    box(root, "Kusen atas", (-.82, 0, 3.18), (1.88, .28, .14), "C9845B", .022)
    box(root, "Lis kusen", (.05, -.14, 1.62), (.10, .03, 3.18), "EAA974", .008)
    oval(root, "Bayangan kusen", (.95, .04, .001), (1.30, .42, .001), "C1D9CE")


def door_leaf(root):
    # Hinged wooden door panel pivoted at local origin (0, 0, 0), extending toward -X (width 1.48).
    # Rotating Z negative swings the door open toward -Y (toward camera), occluding lower bodies.
    box(root, "Daun pintu", (-.74, 0, 1.54), (1.48, .10, 3.06), "DFA06A", .022)
    box(root, "Panel pintu atas", (-.74, -.052, 2.24), (1.08, .025, 1.04), "F0BE8A", .015)
    box(root, "Panel pintu bawah", (-.74, -.052, .88), (1.08, .025, 1.12), "F0BE8A", .015)
    oval(root, "Gagang pintu", (-1.28, -.08, 1.32), (.07, .055, .07), "B56B45")
    oval(root, "Gagang pintu belakang", (-1.28, .08, 1.32), (.07, .055, .07), "B56B45")


def balustrade(root):
    # Pastel wooden stair landing + front stair balustrade with wide viewing window (#30).
    # Popo sits on the rear landing (top z=0.56, y=+0.08..+0.96) behind the front railing (y=-0.82).
    # Lower panel (z=0..1.28) occludes hips/feet; wide gap x in [-0.52, +0.58] between balusters
    # keeps Popo's eyes cleanly readable between lower rail (~1.32) and top handrail (~2.68).
    box(root, "Undakan duduk", (0, .48, .28), (2.28, .92, .56), "C6845E", .03)
    box(root, "Papan undakan", (0, .47, .54), (2.34, .96, .065), "F1BC84", .022)
    box(root, "Undakan belakang", (0, 1.12, .48), (2.28, .50, .96), "BA7352", .028)
    box(root, "Papan belakang", (0, 1.11, .94), (2.34, .54, .065), "EAA86D", .02)
    # Front stair balustrade at y=-0.82 (gentle upward slope toward +X)
    box(root, "Panel bawah pagar", (0, -.82, .62), (2.42, .12, 1.24), "EEDCC5", .025)
    box(root, "Bingkai panel pagar", (0, -.88, .62), (2.22, .035, .96), "F7EAD7", .018)
    low_rail = box(root, "Rel bawah pagar", (0, -.82, 1.30), (2.48, .14, .11), "C9845B", .022)
    low_rail.rotation_euler[1] = -.075
    top_rail = box(root, "Pegangan atas pagar", (0, -.82, 2.74), (2.54, .16, .13), "DFA06A", .028)
    top_rail.rotation_euler[1] = -.075
    top_trim = box(root, "Lis pegangan pagar", (0, -.84, 2.79), (2.48, .12, .04), "F5C892", .012)
    top_trim.rotation_euler[1] = -.075
    # Newel posts at ends
    for sx, h in ((-1.18, 2.72), (1.18, 2.90)):
        box(root, f"Tiang pagar {sx:.2f}", (sx, -.82, h * .5), (.16, .16, h), "BA7352", .025)
        oval(root, f"Kenop pagar {sx:.2f}", (sx, -.82, h + .07), (.105, .105, .095), "EAA86D")
    # Vertical balusters framing a wide central eye-line gap [-0.70, +0.70] so eyes never clip bars
    for bx in (-1.00, -.72, .72, 1.00):
        slope_z = bx * .075
        bh = 1.44
        bz = 2.02 + slope_z
        box(root, f"Jeruji pagar {bx:.2f}", (bx, -.82, bz), (.072, .072, bh), "D59062", .016)
    oval(root, "Bayangan pagar", (0, -.15, .001), (1.42, .92, .001), "C1D9CE")


def drawing_sheet(root):
    # Low child-sized pastel drawing desk (top z=0.50) with illustrated paper & two crayons (#33).
    for sx in (-.48, .48):
        for sy in (-.32, .32):
            box(root, f"Kaki meja gambar {sx:.2f}_{sy:.2f}", (sx, sy, .23), (.085, .085, .46), "BA7352", .015)
            oval(root, f"Bayangan kaki meja gambar {sx:.2f}_{sy:.2f}", (sx, sy, .001), (.09, .085, .001), "B6D1C4")
    box(root, "Papan meja gambar", (0, 0, .475), (1.16, .82, .055), "F2BD85", .022)
    box(root, "Lis meja gambar", (0, -.41, .485), (1.10, .02, .02), "FFE1BA", .006)
    oval(root, "Bayangan meja gambar", (0, 0, .001), (.72, .52, .001), "C1D9CE")
    z0 = .505
    box(root, "Kertas gambar", (-.04, 0, z0 + .008), (.82, .62, .014), "FFF8E7", .005)
    box(root, "Bingkai gambar", (-.04, 0, z0 + .016), (.74, .54, .004), "EEDEC1", .002)
    # Pastel illustration on the sheet (grass, house, roof, sun, sky cloud)
    box(root, "Rumput gambar", (-.04, -.15, z0 + .019), (.68, .15, .004), "86C4A6", .002)
    box(root, "Dinding rumah gambar", (-.12, -.02, z0 + .020), (.24, .18, .004), "F5B88B", .002)
    box(root, "Atap rumah gambar", (-.12, .10, z0 + .021), (.30, .11, .004), "DF6B57", .002)
    box(root, "Pintu rumah gambar", (-.12, -.08, z0 + .022), (.065, .085, .004), "A66549", .001)
    oval(root, "Matahari gambar", (.16, .13, z0 + .021), (.088, .088, .004), "F6C756")
    oval(root, "Awan gambar", (-.26, .16, z0 + .021), (.10, .06, .004), "84C9D6")
    # Two pastel crayons resting next to the sheet on desk top
    c1 = box(root, "Krayon koral", (.44, -.08, z0 + .022), (.20, .042, .042), "E26A54", .012)
    c1.rotation_euler[2] = .36
    c2 = box(root, "Krayon toska", (.45, .07, z0 + .022), (.20, .042, .042), "4FA89C", .012)
    c2.rotation_euler[2] = -.28



