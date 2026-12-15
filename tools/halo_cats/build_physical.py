"""Build and inspect Popo's physical studies in Blender 5.3."""
from pathlib import Path
import json
import sys
from math import radians, sin, cos
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(Path(__file__).resolve().parent))
import physical_actions as moves
import physical_props as props
import cat_actions as cats
import locomotion_actions as loco
import prop_actions as prop_acts

SC = bpy.context.scene
RIG = bpy.data.objects["ARM_Popo"]
OUT = ROOT / "characters/popo/gerak-fisik"
MODEL = OUT / "Popo_Fisik.blend"
CACHE = ROOT / "out/gerak65/aksi"
NATURAL = "--cats" in sys.argv
LOCO = "--locomotion" in sys.argv
PROPS_MODE = "--props" in sys.argv
SHOTS = cats.SHOTS if NATURAL else (loco.SHOTS if LOCO else (prop_acts.SHOTS if PROPS_MODE else moves.SHOTS))
if NATURAL:
    OUT = ROOT / "characters/popo/gerak-kucing"
    MODEL = OUT / "Popo_Kucing.blend"
    CACHE = ROOT / "out/gerak65/kucing"
elif LOCO:
    OUT = ROOT / "characters/popo/gerak-lari"
    MODEL = OUT / "Popo_Lari.blend"
    CACHE = ROOT / "out/gerak65/lari"
elif PROPS_MODE:
    OUT = ROOT / "characters/popo/gerak-benda"
    MODEL = OUT / "Popo_Benda.blend"
    CACHE = ROOT / "out/gerak65/benda"


def clear(rig):
    for bone in rig.pose.bones:
        bone.matrix_basis.identity()
        for key in bone.keys():
            if isinstance(bone[key],float):
                bone[key] = 0.0


def prepare(rig):
    anim = rig.animation_data_create()
    anim.use_nla = False
    anim.action = None
    for track in list(anim.nla_tracks):
        anim.nla_tracks.remove(track)
    track = anim.nla_tracks.new()
    track.name = "Latihan fisik"
    return track


def polish(action):
    for curve in action.layers[0].strips[0].channelbags[0].fcurves:
        for key in curve.keyframe_points:
            key.interpolation = "BEZIER"
            key.handle_left_type = key.handle_right_type = "AUTO_CLAMPED"
        curve.update()


def place(rig,track,name,start,length,animate):
    clear(rig)
    action = bpy.data.actions.new(name)
    rig.animation_data.action = action
    SC.frame_set(1)
    shot_cls = prop_acts.PropShot if PROPS_MODE else (loco.LocoShot if LOCO else moves.Shot)
    animate(shot_cls(rig,1))
    polish(action)
    assert tuple(action.frame_range)==(1,length),(name,action.frame_range)
    rig.animation_data.action = None
    strip = track.strips.new(name,start,action)
    strip.extrapolation = "NOTHING"
    clear(rig)


def load_kitten(scale=.417):
    src = ROOT / "characters/ido/halo-mata-hitam/Ido_Halo.blend"
    with bpy.data.libraries.load(str(src),link=False) as (old,new):
        new.objects = [name for name in old.objects if not name.startswith(
            ("WGT_","Kamera","SM_Bayangan","SM_Kontak"))]
    coll = bpy.data.collections.new("Ido kecil")
    SC.collection.children.link(coll)
    for obj in new.objects:
        if obj:
            coll.objects.link(obj)
    rig = bpy.data.objects["ARM_Ido"]
    rig.parent.parent = RIG.parent
    rig.parent.scale = (scale,)*3
    return rig


def stage_item(obj,start,end,shadow=None):
    def key(t,xyz):
        obj.location = xyz
        obj.keyframe_insert(data_path="location",frame=start+t-1)
        if shadow:
            shadow.location = (xyz[0],xyz[1],.002)
            shadow.keyframe_insert(data_path="location",frame=start+t-1)
            z = max(0,xyz[2])
            shadow.scale = (.39/(1+z),.34/(1+z),.002)
            shadow.keyframe_insert(data_path="scale",frame=start+t-1)
    # One-frame cuts, no change of scale or visibility on the rig itself.
    park = (0,400,0) if LOCO else (0,40,0)
    key(0,park)
    key(end-start+2,park)
    return key


class PropHandle:
    """Callable prop staging controller with scale, rotation, and sub-prop support."""

    def __init__(self, obj, start, end, shadow=None, base_scale=1.0, subs=None):
        self.obj = obj
        self.start = start
        self.end = end
        self.shadow = shadow
        self.base_scale = base_scale
        self.subs = subs or {}
        self._park()

    def _park(self):
        park = (0, 400, 0)
        self(0, park)
        self(self.end - self.start + 2, park)

    def __call__(self, t, xyz):
        f = self.start + t - 1
        self.obj.location = xyz
        self.obj.keyframe_insert(data_path="location", frame=f)
        if self.shadow:
            self.shadow.location = (xyz[0], xyz[1], .002)
            self.shadow.keyframe_insert(data_path="location", frame=f)
            z = max(0, xyz[2])
            sc = self.base_scale
            self.shadow.scale = (.39 * sc / (1 + z), .34 * sc / (1 + z), .002)
            self.shadow.keyframe_insert(data_path="scale", frame=f)

    def scale(self, t, sxyz):
        self.obj.scale = sxyz
        self.obj.keyframe_insert(data_path="scale", frame=self.start + t - 1)

    def rot(self, t, rxyz):
        self.obj.rotation_euler = rxyz
        self.obj.keyframe_insert(data_path="rotation_euler", frame=self.start + t - 1)

    def sub(self, name):
        return self.subs[name]

    def finalize(self):
        for target in (self.obj, self.shadow):
            if target and target.animation_data and target.animation_data.action:
                action = target.animation_data.action
                polish(action)
                # Keep parking jumps instantaneous so AUTO_CLAMPED never skews active boundaries.
                for curve in action.layers[0].strips[0].channelbags[0].fcurves:
                    for pt in curve.keyframe_points:
                        if pt.co[0] < self.start or pt.co[0] >= self.end:
                            pt.interpolation = "CONSTANT"
                    curve.update()
        for child in self.subs.values():
            child.finalize()


PROP_BUILDERS = {
    "ball": props.ball,
    "stairs": props.stairs,
    "mattress": props.mattress,
    "bench": props.bench,
    "chair": props.chair,
    "star": props.star,
    "counter": props.counter,
    "work_table": props.work_table,
    "cushion": props.cushion,
    "stairs_sofa": props.stairs_sofa,
    "side_stool": props.side_stool,
    "book": props.book,
    "board": props.board,
}


def build():
    assert Path(bpy.data.filepath).name=="Popo_Bluey_Expressive.blend"
    OUT.mkdir(exist_ok=True)
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode='OBJECT')
    track = prepare(RIG)
    SC.timeline_markers.clear()
    SC.name = "Popo - Latihan fisik"
    if not NATURAL and not PROPS_MODE:
        helper = load_kitten(.84 if LOCO else .417)
        other_track = prepare(helper)
    studies = []
    partner_spans = []
    cursor = 1
    for run,title,length,refs,frames in SHOTS:
        end = cursor+length-1
        name = "AN_Popo_"+run.__name__
        obj = None
        shadow = None
        handle = None
        if NATURAL:
            if run==cats.pounce:
                obj=props.empty("Bola mini",RIG.parent)
                props.ball(obj)
                obj.scale=(.49,)*3
        elif PROPS_MODE:
            kind, sc, has_sh = prop_acts.PROPS[run]
            obj = props.empty(title, RIG.parent)
            PROP_BUILDERS[kind](obj)
            if sc != 1.0:
                obj.scale = (sc,)*3
            if has_sh:
                shadow = props.oval(RIG.parent, "Kontak "+title, (0,0,0), (1,1,1), "C4DAD1")
            subs = {}
            for sub_key, sub_kind, sub_sc, sub_sh in prop_acts.EXTRA_PROPS.get(run, []):
                sub_obj = props.empty(f"{title} - {sub_key}", RIG.parent)
                PROP_BUILDERS[sub_kind](sub_obj)
                if sub_sc != 1.0:
                    sub_obj.scale = (sub_sc,)*3
                sub_shadow = props.oval(RIG.parent, f"Kontak {title} - {sub_key}", (0,0,0), (1,1,1), "C4DAD1") if sub_sh else None
                subs[sub_key] = PropHandle(sub_obj, cursor, end, sub_shadow, sub_sc)
            handle = PropHandle(obj, cursor, end, shadow, sc, subs)
        elif LOCO:
            if run in loco.PARTNERS:
                place(helper,other_track,"AN_Ido_"+run.__name__,cursor,length,loco.PARTNERS[run])
                partner_spans.append((cursor,end))
            if run in loco.PROPS:
                kind,sc = loco.PROPS[run]
                obj = props.empty(title,RIG.parent)
                {"ball":props.ball,"stairs":props.stairs,"mattress":props.mattress,"bench":props.bench}[kind](obj)
                if sc != 1.0:
                    obj.scale = (sc,)*3
                if kind == "ball":
                    shadow = props.oval(RIG.parent,"Kontak "+title,(0,0,0),(1,1,1),"C4DAD1")
        elif run==moves.cradle:
            obj = helper.parent
            place(helper,other_track,"AN_Ido_cradle",cursor,length,moves.kitten)
        elif run not in (moves.leap,moves.feline):
            obj = props.empty(title,RIG.parent)
            {moves.pickup:props.star,moves.catch:props.ball,moves.chair:props.chair}[run](obj)
        if obj and not LOCO and not PROPS_MODE and run!=moves.chair:
            shadow=props.oval(RIG.parent,"Kontak "+title,(0,0,0),(1,1,1),"C4DAD1")
        key = handle if PROPS_MODE else (stage_item(obj,cursor,end,shadow) if obj else None)
        place(RIG,track,name,cursor,length,lambda p:run(p,key))
        if PROPS_MODE and handle:
            handle.finalize()
        elif obj:
            if not LOCO and run==moves.chair:
                key(length,(0,.765,0))
            if NATURAL and run==cats.pounce:
                curve = obj.animation_data.action.layers[0].strips[0].channelbags[0].fcurves.find("location",index=1)
                for pt in curve.keyframe_points:
                    f,y=pt.co
                    if cursor<=f<=end:
                        obj.rotation_euler.x=-(y+1.91)/.172
                        obj.keyframe_insert(data_path="rotation_euler",frame=f)
            if LOCO and loco.PROPS.get(run,("",1))[0] == "ball":
                rad = .349 * loco.PROPS[run][1]
                axis_idx = 0 if run == loco.run_chase else 1
                curve = obj.animation_data.action.layers[0].strips[0].channelbags[0].fcurves.find("location",index=axis_idx)
                for pt in curve.keyframe_points:
                    f,val = pt.co
                    if cursor<=f<=end:
                        if axis_idx == 0:
                            obj.rotation_euler.y = val / rad
                        else:
                            obj.rotation_euler.x = -val / rad
                        obj.keyframe_insert(data_path="rotation_euler",frame=f)
            polish(obj.animation_data.action)
            if shadow:
                polish(shadow.animation_data.action)
        SC.timeline_markers.new(title,frame=cursor)
        prop_name = obj.name if obj else (helper.parent.name if (LOCO and run in loco.PARTNERS) else None)
        studies.append(dict(action=name,title=title,start=cursor,end=end,clips=refs,
                            prop=prop_name,qaFrames=[cursor+i-1 for i in frames]))
        cursor=end+1
    if LOCO and partner_spans:
        # Stage Ido partner visibly only during partner shots, parked beyond camera clip_end otherwise.
        hp = helper.parent
        hp.location = (0,400,0)
        hp.keyframe_insert(data_path="location",frame=0)
        for s0,s1 in partner_spans:
            hp.location = (0,400,0)
            hp.keyframe_insert(data_path="location",frame=s0-1)
            hp.location = (0,0,0)
            hp.keyframe_insert(data_path="location",frame=s0)
            hp.keyframe_insert(data_path="location",frame=s1)
            hp.location = (0,400,0)
            hp.keyframe_insert(data_path="location",frame=s1+1)
        for curve in hp.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
            for pt in curve.keyframe_points:
                pt.interpolation = "CONSTANT"
            curve.update()
    RIG.animation_data.use_nla=True
    if not NATURAL and not PROPS_MODE:
        helper.animation_data.use_nla=True
    # Two additional contact patches under the forepaws during four-foot locomotion.
    SC.render.use_simplify=True
    SC.render.simplify_subdivision=0
    if not PROPS_MODE:
        start = 1 if (NATURAL or LOCO) else studies[-1]["start"]
        for side in (".L",".R"):
            paw = props.oval(RIG.parent,"Tumpuan depan"+side,(0,0,0),(1,1,1),"BAD1C7")
            con = paw.constraints.new("COPY_LOCATION")
            con.target,con.subtarget=RIG,"Hand"+side
            con.use_z=False
            con.use_offset=True
            paw.location=(0,-.115,.001)
            paw.scale=(.001,)*3
            paw.keyframe_insert(data_path="scale",frame=start-1)
            for f in range(start,cursor):
                SC.frame_set(f)
                if LOCO and RIG.pose.bones["IK_Hand"+side]["IK"] < .5:
                    strength = 0.0
                else:
                    strength=max(0,min(1,(.328-RIG.pose.bones["Hand"+side].head.z)/.115))
                paw.scale=(max(.001,.191*strength),max(.001,.214*strength),.001)
                paw.keyframe_insert(data_path="scale",frame=f)
    SC.render.simplify_subdivision=1
    SC.render.simplify_subdivision_render=1
    SC.frame_start,SC.frame_end=1,cursor-1
    SC.render.fps=24
    SC.render.fps_base=1
    SC.render.resolution_x,SC.render.resolution_y=960,720
    SC.render.resolution_percentage=100
    SC.render.filepath="//../../../out/gerak65/aksi/full/pose_"
    camera=SC.camera
    angle=radians(26)
    camera.location=(-7*sin(angle),-7*cos(angle),2.17)
    camera.rotation_euler=(Vector((0,0,1.246))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=3.99
    animal=camera.copy()
    animal.data=camera.data.copy()
    animal.name="Kamera - Empat kaki"
    SC.collection.objects.link(animal)
    animal.data.ortho_scale=3.49
    angle=radians(45)
    animal.location=(-7*sin(angle),-7*cos(angle),1.97)
    animal.rotation_euler=(Vector((0,-.134,.838))-animal.location).to_track_quat('-Z','Y').to_euler()
    SC.timeline_markers[studies[0]["title"]].camera=camera
    SC.timeline_markers[studies[-1]["title"]].camera=animal
    if NATURAL:
        SC.render.filepath="//../../../out/gerak65/kucing/full/pose_"
        for i,(deg,span,y,z) in enumerate([(46,3.18,-.24,.73),(55,3.38,-.26,.77),
                                          (24,2.73,-.164,.797),(63,3.87,-.116,.813)]):
            cam = [camera,animal][i] if i<2 else camera.copy()
            if i>=2:
                cam.data=camera.data.copy()
                SC.collection.objects.link(cam)
            cam.name="Kamera - "+studies[i]["title"]
            cam.data.ortho_scale=span
            cam.location=(-7*sin(radians(deg)),-7*cos(radians(deg)),1.89)
            cam.rotation_euler=(Vector((0,y,z))-cam.location).to_track_quat('-Z','Y').to_euler()
            SC.timeline_markers[studies[i]["title"]].camera=cam
    elif LOCO or PROPS_MODE:
        SC.render.filepath = "//../../../out/gerak65/benda/full/pose_" if PROPS_MODE else "//../../../out/gerak65/lari/full/pose_"
        cam_table = prop_acts.CAMERAS if PROPS_MODE else loco.CAMERAS
        for i,(run,title,_,_,_) in enumerate(SHOTS):
            deg,cz,span,lx,ly,lz = cam_table[run]
            cam = [camera,animal][i] if i<2 else camera.copy()
            if i>=2:
                cam.data=camera.data.copy()
                SC.collection.objects.link(cam)
            cam.name="Kamera - "+title
            cam.data.ortho_scale=span
            cam.location=(-7*sin(radians(deg)),-7*cos(radians(deg)),cz)
            cam.rotation_euler=(Vector((lx,ly,lz))-cam.location).to_track_quat('-Z','Y').to_euler()
            SC.timeline_markers[title].camera=cam
    SC.frame_set(1)
    for image in bpy.data.images:
        if image.source=="FILE" and not image.packed_file:
            image.pack()
    for k in ("bluey_reference","bluey_action","bluey_motion_notes"):
        if k in SC: del SC[k]
    SC["latihan"]="Popo - enam aksi / Ido versi kecil hanya untuk latihan"
    if NATURAL:
        SC["latihan"]="Popo - gerak alami kucing"
        SC.name="Popo - Gerak kucing"
    elif LOCO:
        SC["latihan"]="Popo - gerak lari, akrobatik, putaran, dan merangkak (Gelombang 1)"
        SC.name="Popo - Gerak lari"
    elif PROPS_MODE:
        SC["latihan"]="Popo - tumpuan, furnitur, dan interaksi benda (Gelombang 2)"
        SC.name="Popo - Gerak benda"
    doc = bpy.data.texts.get("MULAI DI SINI") or bpy.data.texts.new("MULAI DI SINI")
    doc.clear()
    header = (
        "POPO / GERAK BENDA (GELOMBANG 2)" if PROPS_MODE
        else ("POPO / GERAK LARI (GELOMBANG 1)" if LOCO
              else ("POPO / GERAK KUCING" if NATURAL else "POPO / GERAK FISIK"))
    )
    doc.write(header+"   24 fps\n\n"+"\n".join(
        f"{s['start']:03}-{s['end']:03}  {s['title']}" for s in studies))
    doc.write("\n\nSpasi untuk memutar. Edit strip ARM_Popo di NLA. Properti panggung memakai waktu global.")
    bpy.ops.object.select_all(action='DESELECT')
    RIG.select_set(True)
    bpy.context.view_layer.objects.active=RIG
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.overlay.show_overlays=False
                space.region_3d.view_camera_zoom=10
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(MODEL),compress=True)
    (OUT/"gerak.json").write_text(json.dumps(studies,indent=2)+"\n",encoding="utf8")
    template = Path(__file__).with_name("physical_player.html.in").read_text(encoding="utf8")
    if NATURAL or LOCO or PROPS_MODE:
        template=template.replace("Popo_Fisik",MODEL.stem).replace("current=shots.at(-1)","current=shots[0]")
    (OUT/"index.html").write_text(template.replace("__SHOTS__",json.dumps(studies)),encoding="utf8")


def check():
    assert Path(bpy.data.filepath).resolve()==MODEL.resolve()
    assert all(i.packed_file for i in bpy.data.images if i.source=="FILE")
    studies=json.loads((OUT/"gerak.json").read_text(encoding="utf8"))
    SC.render.use_simplify=True
    SC.render.simplify_subdivision=0
    strips=RIG.animation_data.nla_tracks[0].strips
    assert len(strips)==len(studies)==len(SHOTS)
    assert SC.render.fps==24 and SC.frame_end==studies[-1]["end"]
    for strip,s in zip(strips,studies):
        assert strip.action.name==s["action"]
        assert (strip.frame_start,strip.frame_end)==(s["start"],s["end"])
        errors={}
        previous={}
        for f in range(s["start"],s["end"]+1):
            SC.frame_set(f)
            for side in (".L",".R"):
                b=RIG.pose.bones
                for limb in ("Foot","Hand"):
                    ik=b["IK_"+limb+side]
                    if limb=="Hand" and ik["IK"]<.999: continue
                    distance=(b[limb+side].head-ik.head).length
                    assert distance<.0005,(limb+side,f,distance)
                    errors[limb+side]=max(errors.get(limb+side,(0,0)),(round(distance,4),f))
            if NATURAL or LOCO or PROPS_MODE:
                assert SC.camera.name=="Kamera - "+s["title"],(s["title"],f,SC.camera.name)
            if PROPS_MODE:
                for side in (".L",".R"):
                    fz = b["Foot"+side].head.z
                    assert fz > .175,("floor_sink",s["action"],side,f,fz)
                local_f = f - s["start"] + 1
                # Ensure no non-active props leak into active orthographic view at midpoint
                if f == (s["start"] + s["end"]) // 2:
                    allowed = {s["title"]} | {f"{s['title']} - {k}" for k, _, _, _ in prop_acts.EXTRA_PROPS.get(
                        next(fn for fn, t, _, _, _ in SHOTS if t == s["title"]), [])}
                    for other in studies:
                        if other["title"] == s["title"]:
                            continue
                        pobj = bpy.data.objects.get(other["prop"]) if other.get("prop") else None
                        if pobj:
                            assert pobj.location.y > 200, ("prop_leak", s["action"], other["prop"], pobj.location.y)
                if s["action"] == "AN_Popo_table_peek":
                    if local_f == 38:
                        max_ear = max(b["EarTip.L"].tail.z, b["EarTip.R"].tail.z)
                        assert max_ear < 1.80, ("counter_hide_fail", f, max_ear)
                        # Verify head stays strictly behind counter rear face (y=-0.20) with nose margin
                        assert b["Head"].tail.y > 0.30, ("counter_clip_fail", f, b["Head"].tail.y)
                    if local_f == 82:
                        assert b["Head"].tail.z > 2.20, ("counter_pop_fail", f, b["Head"].tail.z)
                elif s["action"] == "AN_Popo_chair_ride":
                    chair_obj = bpy.data.objects[s["prop"]]
                    root_x = b["Root"].head.x
                    assert abs(root_x - chair_obj.location.x) < 0.02, ("chair_track_drift", f, root_x, chair_obj.location.x)
                elif s["action"] == "AN_Popo_ball_stairs":
                    ball_obj = bpy.data.objects[s["prop"]]
                    assert ball_obj.location.z >= 0.20, ("ball_floor_sink", f, ball_obj.location.z)
                    if local_f == 1:
                        assert ball_obj.location.z > 0.75, ("ball_stairs_top", f, ball_obj.location.z)
                    if local_f == 62:
                        assert ball_obj.location.z > 0.55, ("ball_stairs_bounce", f, ball_obj.location.z)
                elif s["action"] == "AN_Popo_ball_push" and local_f == 40:
                    ball_obj = bpy.data.objects[s["prop"]]
                    assert ball_obj.location.x > 1.80, ("ball_push_roll", f, ball_obj.location.x)
                elif s["action"] == "AN_Popo_push_chair_board" and local_f == 104:
                    chair_obj = bpy.data.objects[s["prop"]]
                    board_obj = bpy.data.objects[f"{s['title']} - board"]
                    assert chair_obj.location.x > 1.10, ("chair_push_dist", f, chair_obj.location.x)
                    assert board_obj.location.z < 0.96, ("board_lower_fail", f, board_obj.location.z)
            if LOCO:
                for side in (".L",".R"):
                    # Foot must never sink below floor plane (armature z=0.21; allow tiny Bezier margin 0.175)
                    fz = b["Foot"+side].head.z
                    assert fz > .175,("floor_sink",s["action"],side,f,fz)
                if s["action"] in ("AN_Popo_delayed_chase","AN_Popo_hallway_duo"):
                    ido = bpy.data.objects["ARM_Ido"]
                    for side in (".L",".R"):
                        ib = ido.pose.bones
                        dist_i = (ib["Foot"+side].head - ib["IK_Foot"+side].head).length
                        assert dist_i < .0005,("ido_foot",s["action"],side,f,dist_i)
                if s["action"] in ("AN_Popo_walk_to_crawl","AN_Popo_crawl_to_stand"):
                    # Verify ears clear bench underside (z=2.08) while crawling under the bench
                    local_f = f - s["start"] + 1
                    under = (s["action"]=="AN_Popo_walk_to_crawl" and local_f >= 42) or (
                        s["action"]=="AN_Popo_crawl_to_stand" and local_f <= 14)
                    if under:
                        max_ear = max(b["EarTip.L"].tail.z, b["EarTip.R"].tail.z)
                        assert max_ear < 2.08,("bench_clip",s["action"],f,max_ear)
            if NATURAL:
                for segment in ("UpperArm","Forearm","Hand"):
                    for side in (".L",".R"):
                        name = segment+side
                        rot = b[name].matrix.to_quaternion()
                        if name in previous:
                            # Quaternion signs are interchangeable. Reject sudden IK flips.
                            assert abs(previous[name].dot(rot))>cos(radians(45/2)),(name,f)
                        previous[name]=rot
                if s["action"]=="AN_Popo_pounce" and f-s["start"] in (53,74,89):
                    paw=bpy.data.objects["SM_Lengan.R"].evaluated_get(bpy.context.evaluated_depsgraph_get())
                    center=bpy.data.objects[s["prop"]].matrix_world.translation
                    radius=.172*RIG.matrix_world.to_scale().x
                    gap=min((paw.matrix_world @ v.co-center).length for v in paw.data.vertices)-radius
                    assert abs(gap)<.012,(f,gap)
            if s["action"]=="AN_Popo_feline":
                assert SC.camera.name.startswith("Kamera - Empat")
                assert min(b["IK_Hand"+side]["IK"] for side in (".L",".R"))>.999
                assert min(b["Hand"+side].head.z for side in (".L",".R"))<.28
            if s["action"]=="AN_Popo_cradle":
                lift=bpy.data.objects[s["prop"]].location.z
                if f in (s["start"],s["end"]):
                    assert abs(lift)<.001
                if s["start"]+36<=f<=s["start"]+72:
                    assert lift>.4
        print("CONTACT",s["action"],errors,flush=True)
    return studies


def render(studies):
    qa="--qa" in sys.argv
    SC.render.use_persistent_data=True
    SC.render.use_simplify=True
    SC.render.simplify_subdivision_render=1
    SC.render.dither_intensity=0
    SC.render.image_settings.file_format="PNG"
    SC.render.image_settings.compression=12
    SC.cycles.samples=4 if qa else 8
    if not qa and "--gpu" in sys.argv:
        pref=bpy.context.preferences.addons["cycles"].preferences
        pref.compute_device_type="OPTIX"
        pref.refresh_devices()
        if any(d.type=="OPTIX" for d in pref.devices):
            for d in pref.devices:
                d.use=d.type=="OPTIX"
            SC.cycles.device="GPU"
    SC.render.resolution_percentage=42 if qa else 100
    frames=[f for s in studies for f in s["qaFrames"]] if qa else range(1,SC.frame_end+1)
    if "--action" in sys.argv:
        name=sys.argv[sys.argv.index("--action")+1]
        selected=next(s for s in studies if s["action"]==name)
        frames=[f for f in frames if selected["start"]<=f<=selected["end"]]
    if not NATURAL and "--animal" in sys.argv:
        frames=[375,380,392,406,416,423,429,439,455,468,479,487,495,510,518]
    for f in frames:
        SC.frame_set(f)
        SC.render.filepath=str(CACHE/("qa" if qa else "full")/f"pose_{f:03}.png")
        bpy.ops.render.render(write_still=True)


if "--build" in sys.argv:
    build()
else:
    studies=check()
    if "--check" not in sys.argv:
        render(studies)
