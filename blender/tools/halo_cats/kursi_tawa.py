"""Blender 5.3 background generator. Saves an editable scene only."""
import sys
from pathlib import Path
from math import atan2, hypot, radians, sin
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy
from mathutils import Vector
import bola_lorong as h
from physical_props import box, oval, empty
from kursi_timing import reaction, chair_x


def office_chair(root):
    teal, mint, deep, steel = "81C4BE", "B8E3D8", "486C73", "879699"
    for dx, dy in ((0,.55),(-.62,.17),(-.46,-.44),(.46,-.44),(.62,.17)):
        spoke = box(root,"Kaki roda",(dx/2,dy/2,.17),(hypot(dx,dy)+.08,.12,.09),deep,.03)
        spoke.rotation_euler.z = atan2(dy,dx)
        oval(root,"Roda",(dx,dy,.08),(.10,.09,.08),"524849")
        oval(root,"As",(dx,dy-.075,.08),(.045,.022,.045),steel)
    oval(root,"Poros",(0,0,.21),(.26,.26,.09),deep)
    box(root,"Tiang",(0,0,.46),(.18,.18,.54),steel,.06)
    oval(root,"Pelat",(0,0,.70),(.78,.57,.09),deep)
    box(root,"Alas",(0,0,.755),(2.30,1.30,.12),deep,.05)
    box(root,"Bantal",(0,0,.815),(2.30,1.30,.11),teal,.05)
    box(root,"Sandaran",(0,.57,1.39),(2.30,.16,1.22),deep,.075)
    box(root,"Busa",(0,.49,1.40),(2.14,.12,1.10),mint,.055)
    oval(root,"Bayangan",(0,0,.004),(.94,.50,.003),"C98B6D")


def room(offset, bedroom):
    r = empty("Kamar" if bedroom else "Ruang kerja",None)
    r.location.x = offset
    box(r,"Lantai",(0,0,-.05),(17,12,.10),"FFD49D")
    for i in range(-10,11):
        box(r,"Panel",(i*.80,2.1,3),(.798,.12,6),
            ("FFF0D9","FFEAD2")[i%2] if bedroom else ("B4D9CA","C0E1D4")[i%2])
    box(r,"Lis",(0,2,.22),(17,.08,.44),"FFF9E7")
    if not bedroom:
        for y,w,c in [(1.96,1.65,"D28D6A"),(1.90,1.51,"FFF9E7"),(1.84,1.32,"A2D9E4")]:
            box(r,"Lukisan",(.55,y,3.10),(w,.08,w*.7),c)
        oval(r,"Matahari",(.75,1.78,3.18),(.24,.035,.24),"FFE79D")
        return
    box(r,"Kasur",(1.25,.84,.64),(2.78,1.48,.61),"E59878",.14)
    box(r,"Selimut",(1.50,.80,.91),(2.33,1.52,.32),"FFF6DC",.14)
    for x in (-.14,.94):
        box(r,"Tiang ranjang",(x,.03,.60),(.14,.14,1.20),"AA7057")
    for z in (.26,.99):
        box(r,"Papan",(.4,.03,z),(1.1,.11,.10),"C48860")
    for i in range(5):
        box(r,"Kisi",(.04+i*.18,.03,.63),(.075,.08,.73),"D69D70")
    box(r,"Jendela",(1.56,1.94,2.54),(1.83,.14,1.93),"FFF9E7")
    box(r,"Langit",(1.56,1.84,2.54),(1.57,.08,1.69),"B1DDE4")
    box(r,"Palang",(1.56,1.77,2.54),(.08,.08,1.71),"FFF9E7")
    oval(r,"Karpet",(.3,.30,.008),(2.35,1.20,.007),"E9AA89")


def child(name, ride, lead):
    p = h.load(name)
    root = p.rig.parent
    root.parent = ride
    root.location = (.49 if lead else -.49,-.24,.87-.36*.70)
    for f in range(1,151):
        jaw, blink, nod, gaze, clasp = reaction(f)
        laugh = (1 if not lead else .24)*max(0,1-(f-1)/16)*abs(sin(f*.57))
        if not lead:
            jaw, blink, nod, gaze, clasp = .18+.76*laugh, h.track(f,(6,0),(9,1),(12,0)), -9*laugh, 55, 0
        p.body_at(f,h=-.215,bow=nod*.46-6*laugh,lean=2*sin(f*.12))
        p.head(f,nod, -14 if f<82 else 19, 3*sin(f*.1))
        h.face(p,f,gaze if f<82 else 62,34-84*clasp,blink,jaw,10+12*jaw)
        if lead and "Mouth O" in p.b["Head"]:
            p.key(f,"Head","Mulut Manual",h.track(f,(24,0),(28,1),(50,1),(58,0)))
            p.key(f,"Head","Mouth O",min(1,jaw*1.9))
        for s,k in [(".L",1),(".R",-1)]:
            p.foot(f,s,.09*k,.21+.045*laugh,.39,18*k)
            p.move(f,"Pole_Knee"+s,.32*k,-.16,.26)
            p.arm(f,s,19,4,-15,-26)
            p.paw(f,s,clasp,(k*.145,-.58,.85),(-k,-.45,.04),.26)
            h.fingers(p,f,s,.2+.28*clasp,.6-.3*clasp)
            p.rot(f,"Ear"+s,3*nod/5,0,k*6*laugh)
        p.rot(f,"Tail.01",0,0,65 if lead else -65)


def main():
    h.setup()
    scene = h.scene
    scene.name = "Kursi Tawa"
    scene.cycles.device = "GPU"
    scene.cycles.samples = 2
    scene.render.filepath = "//frames/kursi_"
    scene.frame_end, scene.render.fps = 150,25
    scene.render.resolution_x, scene.render.resolution_y = 950,1080
    room(0,False)
    room(24,True)
    ride = empty("Kursi bergerak",None)
    office_chair(ride)
    child("Popo",ride,True)
    child("Ido",ride,False)
    dad = h.load("Bambang")
    dad.rig.parent.location = (-2.03,-.64,0)
    dad.rig.parent.rotation_euler.z = radians(67)
    h.shadow(dad.rig.parent,"Kontak",.55)
    cam = bpy.data.objects.new("Kamera",bpy.data.cameras.new("Potret"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    for f in range(1,151):
        h.key(ride,f,location=(chair_x(f),-.72 if f>=82 else 0,0))
        reach = h.track(f,(5,0),(17,1),(26,1),(33,0))
        dad.body_at(f,bow=15*reach)
        dad.head(f,10,3)
        h.face(dad,f,52,-44,0,.1+.35*reach,6)
        for s in (".L",".R"):
            dad.foot(f,s)
            dad.arm(f,s)
        dad.paw(f,".R",reach,(-.40,-.99,1.21),(.13,-1,0),.08)
        x,z,size = (-.76,1.65,4.95) if f<28 else (.59,1.64,2.25) if f<82 else (24,1.70,4.48)
        target = Vector((x,0,z))
        at = target+Vector((0,-10,1.65))
        h.key(cam,f,location=at,rotation_euler=(target-at).to_track_quat('-Z','Y').to_euler())
        h.key(cam.data,f,ortho_scale=size)
    for f,title in [(1,"Tawa"),(17,"Isyarat"),(28,"Reaksi"),(59,"Kedip"),(68,"Rapat"),(82,"Kamar"),(134,"Masuk")]:
        scene.timeline_markers.new(title,frame=f)
    scene.frame_set(1)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                view = area.spaces.active
                view.region_3d.view_perspective = 'CAMERA'
                view.overlay.show_overlays = False
                view.shading.light = 'FLAT'
                view.shading.color_type = 'TEXTURE'
    out = h.ROOT/"scenes/kursi-tawa"
    out.mkdir(exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"Kursi_Tawa.blend"),compress=True)


if __name__ == "__main__":
    main()
