"""Bola di Lorong. Run blender -b --factory-startup -P blender/tools/halo_cats/bola_lorong.py
Use -- --qa for small stills. Render the saved scene at 24 fps.
"""
import sys
from math import sin, cos, pi, radians
from pathlib import Path
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from locomotion_actions import LocoShot
from physical_props import box, oval, empty, ball
from lorong_timing import smooth, track, runner_path

ROOT = HERE.parents[1]
OUT = ROOT / "scenes" / "bola-lorong"


def setup():
    global scene
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Bola di Lorong"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 3
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 1
    scene.cycles.transparent_max_bounces = 16
    scene.render.use_simplify = True
    scene.render.simplify_subdivision_render = 1
    scene.render.use_persistent_data = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x, scene.render.resolution_y = 1280, 720
    scene.render.resolution_percentage = 100
    scene.frame_end = 192
    scene.render.fps = 24
    scene.render.filepath = "//frames/lorong_"
    scene.world = bpy.data.worlds.new("Pagi")
    scene.world.color = (.94,.9,.8)


def key(obj, frame, **props):
    for name, value in props.items():
        setattr(obj,name,value)
        obj.keyframe_insert(data_path=name,frame=frame)

def load(name):
    src = ROOT / 'characters' / name.lower() / (name+'.blend')
    with bpy.data.libraries.load(str(src),link=False) as (old,new):
        new.objects = [n for n in old.objects if not n.startswith(
            ('WGT_', 'SM_Bayangan','SM_Kontak','Kamera','Master Preview'))]
    cast = bpy.data.collections.new(name)
    scene.collection.children.link(cast)
    for o in new.objects:
        if o and o.type not in ('LIGHT','CAMERA'):
            cast.objects.link(o)
    rig = bpy.data.objects['ARM_'+name]
    anim = rig.animation_data_create()
    anim.action = None
    anim.use_nla = False
    for nla in list(anim.nla_tracks):
        anim.nla_tracks.remove(nla)
    rig.parent.animation_data_clear()
    for b in rig.pose.bones:
        b.matrix_basis.identity()
        for k in b.keys():
            if isinstance(b[k],float):
                b[k] = 0.
    rig.animation_data_create().action = bpy.data.actions.new('AN_'+name+'_BolaLorong')
    rig.parent.scale = (1.18 if name=='Bambang' else .70,)*3
    return LocoShot(rig,1)

def fingers(p,t,side,grip,spread):
    sign = 1 if side=='.L' else -1
    for i,(finger,fan) in enumerate(zip(('Thumb','Index','Middle','Pinky'),(26,16,0,-19))):
        a = grip*(.55 if not i else .91+.04*i)
        angle = fan*spread - (40*grip if not i else 0)
        p.rot(t,'Finger'+finger+'1'+side,-a*(62 if not i else 72),0,-sign*angle)
        p.rot(t,'Finger'+finger+'2'+side,-a*(54 if not i else 62))

def face(p,t,look,up,blink,jaw,brow,top=0):
    p.eyes(t,look,up,smile=blink,brow=brow,top=top)
    p.mouth((t,jaw))

def shadow(parent, label, width):
    return oval(parent,label,(0,0,.003),(width,.29,.003),'D59469')

def runner(name, pop):
    p = load(name)
    root = p.rig.parent
    side = -1 if pop else 1
    start, stop, x_at = runner_path(pop)
    pad = shadow(root,'Bayangan '+name,.61)
    toe = {s:shadow(root,'Pijakan '+name+s,.18) for s in ['.L','.R']}
    for t in range(1,193):
        f = t if pop else t-2
        air = max(0,1-((f-126)/9)**2)
        brace = track(f,(108,0),(115,1),(119,0),(133,0),(136,1),(141,0))
        run = smooth((t-start+3)/6)*smooth((stop-t)/10)
        angle = 2*pi*(t-start)/12
        sway = sin(angle)*run
        rise = (.038 if pop else .018)*cos(2*angle)*run
        lane = .93 + .54*smooth((f-110)/14) - .57*smooth((f-135)/22)
        yaw = track(t,(1,-43),(19,-46),(33,-76),(53,-88),(108,-90),
                    (127,-90-side*24),(138,-83),(stop,-39),(170,-40),(185,side*22))
        key(root,t,location=(x_at(t),side*lane,0),rotation_euler=(0,0,radians(yaw)))
        bow = run*(11 if pop else 6)+brace*14+track(t,(1,1),(20,1),(25,9),(32,0),(stop-10,0),(stop,10),(stop+9,0))
        h = -.035-.034*run+rise-.16*brace+.42*air
        p.body_at(t,x=.024*sway,h=h,bow=bow,lean=(5 if pop else 2)*sway+side*10*air,twist=(12 if pop else 4)*sway)
        glance = track(t,(1,1),(17,1),(27,0),(69,0),(92,.65),(106,0),(stop,0),(174,0),(185,1))
        p.head(t,-bow*.75-5*glance+2*run*cos(2*angle+.4),
               (65 if t<50 else side*31)*glance+3*sway, -3*sway+side*7*air)
        for s,sign in [('.L',1),('.R',-1)]:
            # Stance anchored at mid-contact. Tuck heel, lead knee, extend toe.
            u = (t-start+(0 if sign==1 else 6))%12
            stance = 2 if pop else 3
            v = max(0,(u-stance)/(12-stance))
            a = t-u+stance/2
            forward = (x_at(t)-x_at(a))/0.70
            if u>stance:
                forward += (x_at(a)-x_at(a+12))/.70*smooth(v)
                forward -= (.10 if pop else .035)*sin(2*pi*v)
            forward *= run*(1-air)
            lift = (.225 if pop else .263)*sin(pi*v)**1.45*run
            lift += air*(.50+.10*sign*side)
            roll = -19*sin(2*pi*v)*run + 8*air
            p.foot(t,s,sign*.085*air,lift,forward,roll)
            r = max(.001,.19*(1-smooth(lift/.17)))
            key(toe[s],t,location=(sign*.25, -forward-.07,.009),scale=(r,r*1.23,.002))
            pump = sign*cos(angle+.25)*run
            open_arm = max(air,track(t,(1,0),(stop-7,0),(stop,.9),(stop+13,0)))
            if pop:
                p.arm(t,s,19+run*12+open_arm*46,5-12*run,54*pump-12,
                      -14-47*run-10*pump,6*pump)
                grip = (.32+.39*run+.08*pump)*(1-open_arm)
            else:
                # High elbows with short strokes held close to the bib.
                p.arm(t,s,14+run*18+open_arm*50,-6-43*run,-10-24*run+13*pump,
                      -24-79*run,-5*pump)
                grip = (.12+.29*run)*(1-open_arm)
            fingers(p,t,s,grip,.46+.51*open_arm)
            p.rot(t,'Ear'+s,3*run,-2*sign,sign*(4*cos(2*angle-.7)*run+14*brace))
            p.rot(t,'EarTip'+s,6*run,0,sign*6*sin(2*angle)*run)
        key(pad,t,scale=(.57-.17*air,.39-.10*air,.005))
        for j in range(4):
            p.rot(t,f'Tail.0{j+1}', (8+8*sin(2*angle-j*.7)*run-18*air)/(1+j),0,
                  side*(24+11*sin(angle-j*.6))/(1+j))
        opening = 82 if pop else 75
        blink = track(t,(1,0),(20 if pop else 16,0),(22 if pop else 18,1),
                      (24 if pop else 20,0),(55,0),(59,1),(opening-1,1),(opening,0),
                      (90,0),(92,1 if pop else 0),(94,0),(109,0),(111,1),(119,1),(121,0),
                      (170,0),(172,1 if pop else 0),(175,0))
        look = track(t,(1,83),(18,83),(22,-81),(54,-60),(74,0),(opening,side*67),
                     (101,side*66),(108,0),(128,side*77),(144,-75),(169,-68),(179,side*70))
        up = track(t,(1,65),(19,65),(24,0),(74,0),(93,69),(107,8),(125,-72),(150,-41),(180,14))
        jaw = track(t,(1,.35 if pop else .04),(26,.18),(42,.47 if pop else .09),
                    (64,.75 if pop else .15),(79,.22 if pop else .45),(98,.73 if pop else .08),
                    (109,.3),(114,0),(123,.88 if pop else .23),(151,.41),(169,.15),(182,.66 if pop else .04))
        face(p,t,look,up,blink,jaw,10+14*air+6*glance,0 if pop else .39*smooth((t-166)/6))
    return p

def throw():
    p = load('Bambang')
    root = p.rig.parent
    root.location = (2.28,0,0)
    root.rotation_euler.z = radians(-61)
    shadow(root,'Bayangan Bambang',.63)
    toy = empty('Bola mint',None)
    ball(toy)
    bands = empty('Putaran pita',toy)
    for ob in toy.children:
        if ob.name.startswith('Pita'):
            ob.parent = bands
    toy.scale = (2.1,)*3
    shade = shadow(None,'Bayangan bola',.5)
    for t in range(1,193):
        wind = track(t,(1,0),(15,1),(37,1),(43,0))
        push = track(t,(36,0),(46,1),(52,.94),(68,0))
        bend = track(t,(37,0),(44,1),(52,.62),(65,0))
        p.body_at(t,h=-.05-.16*bend,bow=-7*wind+32*bend,twist=11*wind-6*push,back=.10*wind-.13*push)
        p.head(t,-21*bend+4*wind,-3,5*wind)
        face(p,t,-66,-16-56*bend,0,.12+.55*push,12*push,.42*(1-wind)*(1-push))
        p.foot(t,'.R',0,.29*wind,.24*wind,-16*wind)
        p.foot(t,'.L',0,.22*push,-.21*push,8*push)
        cy = -.88+.09*wind-.51*push
        cz = track(t,(1,1.14),(16,1.34),(37,1.34),(44,.622))
        for s,sgn in [('.L',1),('.R',-1)]:
            reach = track(t,(1,1),(49,1),(64,0))
            p.arm(t,s)
            p.paw(t,s,reach,(sgn*(.58-.10*push),cy+.28+.12*push,cz+.05+.23*max(0,push-bend)),
                  (-sgn*.15,-1,-.25+.5*push),.16)
            fingers(p,t,s,.20*(1-push),.65+.3*push)
        if t<=44:
            x,y = 2.28+1.18*cy*sin(radians(61)),1.18*cy*cos(radians(61))
            release, release_y = x,y
        else:
            x = release-.136*(t-44)
            y = release_y*(1-smooth((t-44)/36))
        key(toy,t,location=(x,y,1.18*cz))
        key(bands,t,rotation_euler=(.1,-max(0,t-44)*.136/.733,.1))
        key(shade,t,location=(x,y,.006),scale=(.51-.18*wind,.36-.12*wind,.003))

def stage(palette=None):
    # Map the set locally so a shared hex value never changes the cast.
    colors = palette or {}
    def panel(parent, name, at, size, color, *edge):
        return box(parent, name, at, size, colors.get(color, color), *edge)

    room = empty('Lorong matahari',None)
    panel(room,'Lantai',(-7,0,-.06),(32,9,.11),'D89A65',0)
    for i in range(14):
        panel(room,'Papan',(-7,(i-6.5)*.56,-.03),(32,.553,.06),('FFD49D','FFCE90','FFD09A')[i%3],0)
    panel(room,'Plafon',(-7,0,5.5),(32,8,.1),'FFF6E4',0)
    panel(room,'Ujung lorong',(6,0,2.7),(.1,8,5.5),'FCEBBD',0)
    for sign in [-1,1]:
        wall = empty('Panel',room)
        wall.location.y = 3.6*sign
        wall.scale.y = sign
        panel(wall,'Cat krem',(-7,0,2.7),(32,.1,5.5),'FFF0BC',0)
        panel(wall,'Panel hijau',(-7,-.06,.69),(32,.06,1.38),'ABD6C9',0)
        for z in (.105,1.41,5.21):
            panel(wall,'Lis',(-7,-.11,z),(32,.16,.17),'FFF9E7',.018)
            panel(wall,'Aksen',(-7,-.108,z-.108),(32,.11,.045),'89B6AE',0)
        for i in range(-50,14):
            panel(wall,'Nat',(i*.435,-.098,.74),(.013,.02,1.13),'97C4B9',0)
        for i in range(-4,1):
            x = i*5.2+2.45
            panel(wall,'Kusen',(x,-.13,1.99),(2.21,.22,3.98),'CE9669',.07)
            panel(wall,'Bingkai',(x,-.16,1.96),(2.13,.24,3.92),'FFF8E4',.07)
            panel(wall,'Pintu',(x,-.2,1.88),(1.83,.18,3.76),'E69878',.05)
            for z in (.94,2.78):
                panel(wall,'Panel pintu',(x,-.31,z),(1.46,.07,1.49),'CD785F',.025)
                panel(wall,'Panel pintu',(x,-.33,z+.03),(1.37,.07,1.40),'F9AF88',.024)
            oval(wall,'Kenop',(x-.65,-.43,1.87),(.11,.12,.11),'FCE394')
            x -= 2.55
            for j,(w,h,col) in enumerate([(1.69,1.25,'B97655'),(1.58,1.14,'EFB881'),(1.42,1.02,'FFFBEE'),(1.2,.82,'9BD6E3')]):
                panel(wall,'Bingkai foto',(x,-.11-.025*j,2.94),(w,.08,h),col)
            oval(wall,'Senja',(x+.27,-.23,3.06),(.17,.02,.17),'FFE296')
            for j in range(2):
                oval(wall,'Bukit',(x-.18+.38*j,-.24-.022*j,2.76-j*.06),(.4,.022,.20),['82BDA8','B8D795'][j])
    for i in range(-4,2):
        oval(room,'Lampu',(i*4,0,5.36),(.53,.53,.12),'E5AC6B')
        oval(room,'Cahaya',(i*4,0,5.31),(.44,.44,.11),'FFFBD4')
    # Open the camera-side wall for profile shots.
    near = next(o for o in room.children if o.location.y<0 and o.type=='EMPTY')
    for f,y in [(1,-16),(52,-16),(53,-3.6),(135,-3.6),(136,-16)]:
        key(near,f,location=(0,y,0))

    return room

def camera(lead, partner):
    _, _, popo_x = runner_path(True)
    data = bpy.data.cameras.new('Lorong')
    cam = bpy.data.objects.new('Kamera lorong',data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    for f in range(1,193):
        if f<=52:
            x = -.12-.65*smooth((f-26)/26)
            at,focus,lens = (x,-12,3.15),(x,0,1.73),48
        elif f<=135:
            x = popo_x(f)
            dist = track(f,(53,7.9),(104,6.45),(116,6.6),(127,7.1),(135,7.1))
            at,focus,lens = (x-dist,0,1.52),(x,0,1.05),41
        else:
            x = track(f,(136,-11.8),(162,-13.4),(192,-13.28))
            at,focus,lens = (x-2.7,-10,2.86),(x,0,1.10),track(f,(136,45),(157,51),(192,66))
        key(cam,f,location=at,rotation_euler=(Vector(focus)-Vector(at)).to_track_quat('-Z','Y').to_euler())
        key(data,f,lens=lens)
    for t,name in [(1,'Siap'),(26,'Lari'),(44,'Lepas'),(53,'Kejar'),(75,partner+' melirik'),(82,lead+' menyusul'),(115,'Tekuk'),(126,'Lompat'),(136,'Mendarat'),(178,'Saling pandang')]:
        scene.timeline_markers.new(name,frame=t)

def build(lead='Popo', partner='Ido', palette=None, background_only=False):
    setup()
    room = stage(palette)
    if not background_only:
        runner(lead, True)
        runner(partner, False)
        throw()
    camera(lead, partner)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active
                v.region_3d.view_perspective='CAMERA'
                v.overlay.show_overlays=False
                v.shading.type='SOLID'
                v.shading.light='FLAT'
                v.shading.color_type='TEXTURE'
    scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version=0
    return scene, room


if __name__ == "__main__":
    build()
    OUT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Bola_Lorong.blend'),compress=True)
    if '--preview' in sys.argv:
        scene.render.image_settings.file_format = 'PNG'
        scene.render.image_settings.compression = 8
        scene.cycles.samples = 4
        for i, f in enumerate(range(1,193,2)):
            scene.frame_set(f)
            scene.render.filepath = str(ROOT.parent/'out'/'bola-lorong'/'full'/f'f{i:03d}.png')
            bpy.ops.render.render(write_still=True)
    if '--qa' in sys.argv:
        scene.cycles.samples = 1
        scene.render.resolution_percentage=50
        for f in [15,44,85,126,181,52,55,108,115,136,153]:
            scene.frame_set(f)
            scene.render.filepath=str(ROOT.parent/'out'/'bola-lorong'/f'qa{f}.png')
            bpy.ops.render.render(write_still=True)

