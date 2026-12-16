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
import interaction_actions as interact
import acting_actions as acting

SC = bpy.context.scene
RIG = bpy.data.objects["ARM_Popo"]
OUT = ROOT / "characters/popo/gerak-fisik"
MODEL = OUT / "Popo_Fisik.blend"
CACHE = ROOT / "out/gerak65/aksi"
NATURAL = "--cats" in sys.argv
LOCO = "--locomotion" in sys.argv
PROPS_MODE = "--props" in sys.argv
INTERACT = "--interaction" in sys.argv
ACTING = "--acting" in sys.argv
SHOTS = (
    cats.SHOTS if NATURAL else (
        loco.SHOTS if LOCO else (
            prop_acts.SHOTS if PROPS_MODE else (
                interact.SHOTS if INTERACT else (
                    acting.SHOTS if ACTING else moves.SHOTS
                )
            )
        )
    )
)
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
elif INTERACT:
    OUT = ROOT / "characters/popo/gerak-interaksi"
    MODEL = OUT / "Popo_Interaksi.blend"
    CACHE = ROOT / "out/gerak65/interaksi"
elif ACTING:
    OUT = ROOT / "characters/popo/gerak-akting"
    MODEL = OUT / "Popo_Akting.blend"
    CACHE = ROOT / "out/gerak65/akting"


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


def place(rig,track,name,start,length,animate,shot_cls=None):
    clear(rig)
    action = bpy.data.actions.new(name)
    rig.animation_data.action = action
    SC.frame_set(1)
    if shot_cls is None:
        shot_cls = (
            acting.ActingShot if ACTING
            else (interact.InteractionShot if INTERACT
                  else (prop_acts.PropShot if PROPS_MODE else (loco.LocoShot if LOCO else moves.Shot)))
        )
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


def load_partner(key, scale=.7):
    cap = key.capitalize()
    src = ROOT / f"characters/{key}/halo-mata-hitam/{cap}_Halo.blend"
    with bpy.data.libraries.load(str(src), link=False) as (old, new):
        new.objects = [name for name in old.objects if not name.startswith(
            ("WGT_", "Kamera", "SM_Bayangan", "SM_Kontak"))]
    coll = bpy.data.collections.new(f"Partner {cap}")
    SC.collection.children.link(coll)
    for obj in new.objects:
        if obj:
            coll.objects.link(obj)
    rig = bpy.data.objects[f"ARM_{cap}"]
    rig.parent.parent = RIG.parent
    rig.parent.scale = (scale,) * 3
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
    "rug": props.rug,
    "doorframe": props.doorframe,
    "door_leaf": props.door_leaf,
    "balustrade": props.balustrade,
    "drawing_sheet": props.drawing_sheet,
}


def build():
    assert Path(bpy.data.filepath).name=="Popo_Bluey_Expressive.blend"
    OUT.mkdir(exist_ok=True)
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode='OBJECT')
    track = prepare(RIG)
    SC.timeline_markers.clear()
    SC.name = "Popo - Latihan fisik"
    if INTERACT or ACTING:
        partner_keys = ("ido", "bobol", "belang") if INTERACT else ("ido", "bobol")
        partners = {k: load_partner(k, 0.7) for k in partner_keys}
        partner_tracks = {k: prepare(r) for k, r in partners.items()}
        partner_multi_spans = {k: [] for k in partners}
    elif not NATURAL and not PROPS_MODE:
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
        elif PROPS_MODE or INTERACT or ACTING:
            prop_map = acting.PROPS if ACTING else (interact.PROPS if INTERACT else prop_acts.PROPS)
            extra_map = acting.EXTRA_PROPS if ACTING else (interact.EXTRA_PROPS if INTERACT else prop_acts.EXTRA_PROPS)
            kind, sc, has_sh = prop_map[run]
            obj = props.empty(title, RIG.parent)
            PROP_BUILDERS[kind](obj)
            if sc != 1.0:
                obj.scale = (sc,)*3
            if has_sh:
                shadow = props.oval(RIG.parent, "Kontak "+title, (0,0,0), (1,1,1), "C4DAD1")
            subs = {}
            for sub_key, sub_kind, sub_sc, sub_sh in extra_map.get(run, []):
                sub_obj = props.empty(f"{title} - {sub_key}", RIG.parent)
                PROP_BUILDERS[sub_kind](sub_obj)
                if sub_sc != 1.0:
                    sub_obj.scale = (sub_sc,)*3
                sub_shadow = props.oval(RIG.parent, f"Kontak {title} - {sub_key}", (0,0,0), (1,1,1), "C4DAD1") if sub_sh else None
                subs[sub_key] = PropHandle(sub_obj, cursor, end, sub_shadow, sub_sc)
            handle = PropHandle(obj, cursor, end, shadow, sc, subs)
            if INTERACT or ACTING:
                p_map = acting.PARTNERS if ACTING else interact.PARTNERS
                for pkey, pscale, pfn, is_air in p_map.get(run, []):
                    place(
                        partners[pkey],
                        partner_tracks[pkey],
                        f"AN_{pkey.capitalize()}_{run.__name__}",
                        cursor,
                        length,
                        pfn,
                        shot_cls=interact.PartnerShot,
                    )
                    partner_multi_spans[pkey].append((cursor, end, pscale, is_air))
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
        if obj and not LOCO and not PROPS_MODE and not INTERACT and not ACTING and run!=moves.chair:
            shadow=props.oval(RIG.parent,"Kontak "+title,(0,0,0),(1,1,1),"C4DAD1")
        key = handle if (PROPS_MODE or INTERACT or ACTING) else (stage_item(obj,cursor,end,shadow) if obj else None)
        place(RIG,track,name,cursor,length,lambda p:run(p,key))
        if (PROPS_MODE or INTERACT or ACTING) and handle:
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
    if INTERACT or ACTING:
        # Stage each partner rig at (0,0,0) with its shot scale during active spans, parked at (0,400,0) otherwise.
        for pkey, prig in partners.items():
            hp = prig.parent
            spans = partner_multi_spans[pkey]
            active_starts = {s0 for s0, _, _, _ in spans}
            active_ends = {s1 for _, s1, _, _ in spans}
            hp.location = (0, 400, 0)
            hp.scale = (0.7, 0.7, 0.7)
            hp.keyframe_insert(data_path="location", frame=0)
            hp.keyframe_insert(data_path="scale", frame=0)
            for s0, s1, pscale, _ in spans:
                if (s0 - 1) not in active_ends:
                    hp.location = (0, 400, 0)
                    hp.keyframe_insert(data_path="location", frame=s0 - 1)
                hp.location = (0, 0, 0)
                hp.scale = (pscale, pscale, pscale)
                hp.keyframe_insert(data_path="location", frame=s0)
                hp.keyframe_insert(data_path="scale", frame=s0)
                hp.keyframe_insert(data_path="location", frame=s1)
                hp.keyframe_insert(data_path="scale", frame=s1)
                if (s1 + 1) not in active_starts:
                    hp.location = (0, 400, 0)
                    hp.keyframe_insert(data_path="location", frame=s1 + 1)
            for curve in hp.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
                for pt in curve.keyframe_points:
                    pt.interpolation = "CONSTANT"
                curve.update()
            prig.animation_data.use_nla = True
    RIG.animation_data.use_nla=True
    if not NATURAL and not PROPS_MODE and not INTERACT and not ACTING:
        helper.animation_data.use_nla=True
    # Two additional contact patches under the forepaws during four-foot locomotion.
    SC.render.use_simplify=True
    SC.render.simplify_subdivision=0
    if not PROPS_MODE and not INTERACT and not ACTING:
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
    elif LOCO or PROPS_MODE or INTERACT or ACTING:
        SC.render.filepath = (
            "//../../../out/gerak65/akting/full/pose_" if ACTING
            else ("//../../../out/gerak65/interaksi/full/pose_" if INTERACT
                  else ("//../../../out/gerak65/benda/full/pose_" if PROPS_MODE else "//../../../out/gerak65/lari/full/pose_"))
        )
        cam_table = (
            acting.CAMERAS if ACTING
            else (interact.CAMERAS if INTERACT else (prop_acts.CAMERAS if PROPS_MODE else loco.CAMERAS))
        )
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
    elif INTERACT:
        SC["latihan"]="Popo - interaksi dua/tiga karakter dan gendong lanjutan (Gelombang 3)"
        SC.name="Popo - Gerak interaksi"
    elif ACTING:
        SC["latihan"]="Popo - akting halus, fokus pandang, dan dialog (Gelombang 4)"
        SC.name="Popo - Gerak akting"
    doc = bpy.data.texts.get("MULAI DI SINI") or bpy.data.texts.new("MULAI DI SINI")
    doc.clear()
    header = (
        "POPO / GERAK AKTING (GELOMBANG 4)" if ACTING
        else ("POPO / GERAK INTERAKSI (GELOMBANG 3)" if INTERACT
              else ("POPO / GERAK BENDA (GELOMBANG 2)" if PROPS_MODE
                    else ("POPO / GERAK LARI (GELOMBANG 1)" if LOCO
                          else ("POPO / GERAK KUCING" if NATURAL else "POPO / GERAK FISIK"))))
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
    if NATURAL or LOCO or PROPS_MODE or INTERACT or ACTING:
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
        acting_stats = {
            "head_pts": [], "head_rots": [], "hips_zs": [],
            "cheek_l_dists": [], "cheek_r_dists": [],
        }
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
            if NATURAL or LOCO or PROPS_MODE or INTERACT or ACTING:
                assert SC.camera.name=="Kamera - "+s["title"],(s["title"],f,SC.camera.name)
            if ACTING:
                inv_popo = RIG.matrix_world.inverted()
                def bone_pt_a(arm_obj, bname, frac=0.0):
                    pb = arm_obj.pose.bones[bname]
                    pt_w = arm_obj.matrix_world @ pb.head.lerp(pb.tail, frac)
                    return inv_popo @ pt_w

                for side in (".L", ".R"):
                    fz = b["Foot" + side].head.z
                    assert fz > .175, ("floor_sink", s["action"], side, f, fz)

                run_fn = next(fn for fn, t, _, _, _ in SHOTS if t == s["title"])
                active_partners = {pk: (sc, air) for pk, sc, _, air in acting.PARTNERS.get(run_fn, [])}
                for pk in ("ido", "bobol"):
                    prig = bpy.data.objects[f"ARM_{pk.capitalize()}"]
                    if pk in active_partners:
                        sc, air = active_partners[pk]
                        assert prig.parent.location.y < 1.0, ("partner_not_staged", s["action"], pk, f)
                        pb = prig.pose.bones
                        for side in (".L", ".R"):
                            for limb in ("Foot", "Hand"):
                                ik = pb["IK_" + limb + side]
                                if limb == "Hand" and ik["IK"] < .999:
                                    continue
                                d_p = (pb[limb + side].head - ik.head).length
                                assert d_p < .0005, ("partner_ik", s["action"], pk, limb + side, f, d_p)
                        if not air:
                            for side in (".L", ".R"):
                                pfz = bone_pt_a(prig, "Foot" + side, 0.0).z
                                assert pfz > 0.175 * sc - 0.02, ("partner_floor_sink", s["action"], pk, side, f, pfz)
                    else:
                        if f == (s["start"] + s["end"]) // 2:
                            assert prig.parent.location.y > 200, ("partner_leak", s["action"], pk, prig.parent.location.y)

                local_f = f - s["start"] + 1
                if f == (s["start"] + s["end"]) // 2:
                    for other in studies:
                        if other["title"] == s["title"]:
                            continue
                        pobj = bpy.data.objects.get(other["prop"]) if other.get("prop") else None
                        if pobj:
                            assert pobj.location.y > 200, ("prop_leak", s["action"], other["prop"], pobj.location.y)

                # Acting-specific numeric verification (gaze-lead, real contact, non-clipping, pose limits)
                if s["action"] == "AN_Popo_prone_follow_ball":
                    acting_stats["head_pts"].append(b["Head"].tail.copy())
                    ball_obj = bpy.data.objects[s["prop"]]
                    d_ball = (b["Head"].tail - ball_obj.location).length
                    assert d_ball >= 0.42, ("ball_face_clip", f, d_ball)
                    if local_f == 22:
                        assert b["Gaze"].location.x > 0.05, ("prone_gaze_lead_right", f, b["Gaze"].location.x)
                    elif local_f == 42:
                        assert b["Gaze"].location.x < -0.05, ("prone_gaze_track_left", f, b["Gaze"].location.x)
                elif s["action"] == "AN_Popo_hold_doubt_gaze":
                    if 1 <= local_f <= 50:
                        acting_stats["head_rots"].append(b["Head"].rotation_euler.copy())
                        assert b["Brow.L"].location.y >= 0.013, ("doubt_brow_drop", f, b["Brow.L"].location.y)
                    if local_f == 9:
                        assert b["Head"]["Jaw Open"] >= 0.30, ("doubt_mouth_accent", f, b["Head"]["Jaw Open"])
                    elif local_f == 39:
                        assert b["Head"]["Jaw Open"] <= 0.02, ("doubt_jaw_not_closed", f, b["Head"]["Jaw Open"])
                    elif local_f == 48:
                        assert b["Gaze"].location.y >= 0.05, ("doubt_gaze_not_held", f, b["Gaze"].location.y)
                    elif local_f == 60:
                        assert b["Gaze"].location.y < 0.0, ("doubt_gaze_not_released", f, b["Gaze"].location.y)
                elif s["action"] == "AN_Popo_explain_to_hip":
                    if local_f == 42:
                        assert b["Hand.L"].head.z > 1.05 and b["Hand.R"].head.z > 1.05, (
                            "explain_elbows_low", f, b["Hand.L"].head.z, b["Hand.R"].head.z)
                    elif 68 <= local_f <= 80:
                        assert b["IK_Hand.R"]["IK"] > 0.99 and b["IK_Hand.L"]["IK"] < 0.05, ("hip_ik_state", f)
                        hips_b = b["Hips"]
                        h_xf = hips_b.matrix @ hips_b.bone.matrix_local.inverted()
                        waist_pt = h_xf @ Vector((-0.42, -0.05, 0.96))
                        assert (b["Hand.R"].head - waist_pt).length <= 0.05, ("hip_hand_miss", f)
                        assert b["Forearm.R"].head.x < -0.52, ("hip_elbow_not_out", f, b["Forearm.R"].head.x)
                elif s["action"] == "AN_Popo_balustrade_turn":
                    assert b["Head"].head.y > -0.40, ("balustrade_clip", f, b["Head"].head.y)
                    eye_z = b["Head"].head.lerp(b["Head"].tail, 0.68).z
                    assert 1.60 < eye_z < 2.55, ("balustrade_eye_gap", f, eye_z)
                    if local_f == 23:
                        assert b["Gaze"].location.x > 0.05 and b["Head"].rotation_euler.y < -radians(10), (
                            "balustrade_gaze_lead", f, b["Gaze"].location.x, b["Head"].rotation_euler.y)
                elif s["action"] == "AN_Popo_focus_art_and_person":
                    assert b["Head"].rotation_euler.x <= radians(16.5), (
                        "focus_head_pitch_exceeded", f, b["Head"].rotation_euler.x)
                    bobol_rig = bpy.data.objects["ARM_Bobol"]
                    assert (bone_pt_a(RIG, "Chest", 0.5) - bone_pt_a(bobol_rig, "Chest", 0.5)).length >= 0.90, (
                        "focus_partner_clip", f)
                    if local_f == 10:
                        assert b["Gaze"].location.y > 0.03 and b["Head"].rotation_euler.x > radians(6), (
                            "focus_gaze_lead_up1", f)
                    elif local_f == 44:
                        assert b["Gaze"].location.y < -0.05 and b["Head"].rotation_euler.x < 0.0, (
                            "focus_gaze_lead_down", f)
                    elif local_f == 67:
                        assert b["Gaze"].location.y > 0.03 and b["Head"].rotation_euler.x > radians(2), (
                            "focus_gaze_lead_up2", f)
                elif s["action"] == "AN_Popo_plead_hands_cheek":
                    assert b["IK_Hand.L"]["IK"] > 0.99 and b["IK_Hand.R"]["IK"] > 0.99, ("plead_ik_off", f)
                    hb = b["Head"]
                    h_xf = hb.matrix @ hb.bone.matrix_local.inverted()
                    cheek_l = h_xf @ Vector((0.48, -0.37, 1.77))
                    cheek_r = h_xf @ Vector((-0.48, -0.37, 1.77))
                    dl = (b["Hand.L"].head - cheek_l).length
                    dr = (b["Hand.R"].head - cheek_r).length
                    acting_stats["cheek_l_dists"].append(dl)
                    acting_stats["cheek_r_dists"].append(dr)
                    assert dl <= 0.05 and dr <= 0.05, ("plead_cheek_miss", f, dl, dr)
                    if local_f >= 20:
                        assert b["Brow.L"].location.y >= 0.018, ("plead_brow_low", f, b["Brow.L"].location.y)
                        assert b["Gaze"].location.y >= 0.06, ("plead_gaze_low", f, b["Gaze"].location.y)
                    if local_f >= 39:
                        assert b["Head"].rotation_euler.x <= -radians(10.0), (
                            "plead_head_not_up", f, b["Head"].rotation_euler.x)
                elif s["action"] == "AN_Popo_redirect_invite_lr":
                    ido_rig = bpy.data.objects["ARM_Ido"]
                    bobol_rig = bpy.data.objects["ARM_Bobol"]
                    p_ch = bone_pt_a(RIG, "Chest", 0.5)
                    assert (p_ch - bone_pt_a(ido_rig, "Chest", 0.5)).length >= 1.10, ("invite_ido_clip", f)
                    assert (p_ch - bone_pt_a(bobol_rig, "Chest", 0.5)).length >= 1.10, ("invite_bobol_clip", f)
                    if local_f == 13:
                        assert b["Gaze"].location.x < -0.05 and abs(b["Head"].rotation_euler.y) < radians(8), (
                            "invite_gaze_lead_left", f)
                    elif local_f == 18:
                        assert b["Hand.R"].head.z > 1.02 and b["Hand.R"]["Buka"] > 0.7, (
                            "invite_left_palm_up", f, b["Hand.R"].head.z)
                    elif local_f == 36:
                        assert b["Hand.R"].head.z < 1.00 and b["Head"]["Jaw Open"] > 0.35, (
                            "invite_mid_low_talk", f, b["Hand.R"].head.z, b["Head"]["Jaw Open"])
                    elif local_f == 47:
                        assert b["Gaze"].location.x > 0.05 and abs(b["Head"].rotation_euler.y) < radians(8), (
                            "invite_gaze_lead_right", f)
                    elif local_f == 54:
                        assert b["Hand.L"].head.z > 1.02 and b["Hand.L"]["Buka"] > 0.7, (
                            "invite_right_palm_up", f, b["Hand.L"].head.z)
                    elif local_f == 69:
                        assert b["Gaze"].location.x < -0.04 and b["Head"].rotation_euler.y > radians(6), (
                            "invite_gaze_lead_back_left", f)
                elif s["action"] == "AN_Popo_seated_answer":
                    acting_stats["hips_zs"].append(b["Hips"].head.z)
                    if local_f == 22:
                        assert b["Hand.L"].head.x - b["Hand.R"].head.x > 1.20, (
                            "seated_arms_not_wide", f, b["Hand.L"].head.x - b["Hand.R"].head.x)
                    elif local_f == 60:
                        assert b["Head"]["Kelopak Senyum"] > 0.8, ("seated_eyes_not_closed", f)
                        assert b["Hand.L"].head.z - b["Hand.R"].head.z > 0.25, (
                            "seated_one_elbow_not_dropped", f, b["Hand.L"].head.z, b["Hand.R"].head.z)
                        assert b["Hand.L"].head.x > 0.62, ("seated_other_arm_not_open", f, b["Hand.L"].head.x)
                    elif local_f == 68:
                        assert b["Head"]["Kelopak Senyum"] < 0.2, ("seated_eyes_not_reopened", f)
            if INTERACT:
                inv_popo = RIG.matrix_world.inverted()
                def bone_pt(arm_obj, bname, frac=0.0):
                    pb = arm_obj.pose.bones[bname]
                    pt_w = arm_obj.matrix_world @ pb.head.lerp(pb.tail, frac)
                    return inv_popo @ pt_w

                for side in (".L", ".R"):
                    fz = b["Foot" + side].head.z
                    assert fz > .175, ("floor_sink", s["action"], side, f, fz)

                run_fn = next(fn for fn, t, _, _, _ in SHOTS if t == s["title"])
                active_partners = {pk: (sc, air) for pk, sc, _, air in interact.PARTNERS.get(run_fn, [])}
                for pk in ("ido", "bobol", "belang"):
                    prig = bpy.data.objects[f"ARM_{pk.capitalize()}"]
                    if pk in active_partners:
                        sc, air = active_partners[pk]
                        assert prig.parent.location.y < 1.0, ("partner_not_staged", s["action"], pk, f)
                        pb = prig.pose.bones
                        for side in (".L", ".R"):
                            for limb in ("Foot", "Hand"):
                                ik = pb["IK_" + limb + side]
                                if limb == "Hand" and ik["IK"] < .999:
                                    continue
                                d_p = (pb[limb + side].head - ik.head).length
                                assert d_p < .0005, ("partner_ik", s["action"], pk, limb + side, f, d_p)
                        if not air:
                            for side in (".L", ".R"):
                                pfz = bone_pt(prig, "Foot" + side, 0.0).z
                                assert pfz > 0.175 * sc - 0.02, ("partner_floor_sink", s["action"], pk, side, f, pfz)
                    else:
                        if f == (s["start"] + s["end"]) // 2:
                            assert prig.parent.location.y > 200, ("partner_leak", s["action"], pk, prig.parent.location.y)

                local_f = f - s["start"] + 1
                if f == (s["start"] + s["end"]) // 2:
                    for other in studies:
                        if other["title"] == s["title"]:
                            continue
                        pobj = bpy.data.objects.get(other["prop"]) if other.get("prop") else None
                        if pobj:
                            assert pobj.location.y > 200, ("prop_leak", s["action"], other["prop"], pobj.location.y)

                # Interaction-specific contact, non-clipping, eyeline, and staging checks
                ido_rig = bpy.data.objects["ARM_Ido"]
                bobol_rig = bpy.data.objects["ARM_Bobol"]
                belang_rig = bpy.data.objects["ARM_Belang"]
                if s["action"] in ("AN_Popo_carry_to_prone", "AN_Popo_swing_child", "AN_Popo_lift_from_ball", "AN_Popo_chair_to_hug"):
                    if s["action"] != "AN_Popo_chair_to_hug" or local_f >= 24:
                        p_chest = bone_pt(RIG, "Chest", 0.5)
                        i_chest = bone_pt(ido_rig, "Chest", 0.5)
                        sep = (p_chest - i_chest).length
                        assert sep >= 0.34, ("carry_body_clip", s["action"], f, sep)
                        for side in (".L", ".R"):
                            palm = bone_pt(RIG, "Hand" + side, 0.5)
                            cdist = (palm - i_chest).length
                            assert cdist <= 0.38, ("carry_hand_miss", s["action"], side, f, cdist)
                elif s["action"] == "AN_Popo_eye_level_talk" and local_f == 32:
                    p_eye = bone_pt(RIG, "Head", 0.68).z
                    i_eye = bone_pt(ido_rig, "Head", 0.68).z
                    assert abs(p_eye - i_eye) <= 0.22, ("eyeline_mismatch", f, p_eye, i_eye)
                elif s["action"] == "AN_Popo_wait_left_behind":
                    if local_f == 60:
                        assert bone_pt(belang_rig, "Root", 0.0).x > 4.5, ("adult_not_offscreen", f)
                    assert abs(bone_pt(RIG, "Hips", 0.0).x - (-0.78)) < 0.03, ("wait_hips_drift", f)
                elif s["action"] == "AN_Popo_laugh_together":
                    if local_f == 22:
                        assert b["Head"]["Kelopak Senyum"] > 0.8 and bobol_rig.pose.bones["Head"]["Blink.L"] < 0.2, ("laugh_sync_1", f)
                    if local_f == 42:
                        assert b["Head"]["Kelopak Senyum"] < 0.2 and bobol_rig.pose.bones["Head"]["Blink.L"] > 0.8, ("laugh_sync_2", f)
                elif s["action"] == "AN_Popo_kneel_touch_shoulder" and 28 <= local_f <= 70:
                    palm = bone_pt(RIG, "Hand.L", 0.5)
                    ish = bone_pt(ido_rig, "UpperArm.R", 0.15)
                    assert (palm - ish).length <= 0.26, ("shoulder_touch_miss", f, (palm - ish).length)
                elif s["action"] == "AN_Popo_head_pat_receive" and 48 <= local_f <= 64:
                    palm = bone_pt(belang_rig, "Hand.L", 0.5)
                    crown = bone_pt(RIG, "Head", 1.0) + Vector((0.0, 0.0, 0.20))
                    assert (palm - crown).length <= 0.28, ("head_pat_miss", f, (palm - crown).length)
                    ear_l = bone_pt(RIG, "Ear.L", 0.2).x
                    ear_r = bone_pt(RIG, "Ear.R", 0.2).x
                    assert min(ear_l, ear_r) < palm.x < max(ear_l, ear_r), ("head_pat_ear_clip", f, palm.x, ear_r, ear_l)
                elif s["action"] == "AN_Popo_door_peek_turns" and local_f == 44:
                    door_obj = bpy.data.objects[f"{s['title']} - door"]
                    assert door_obj.rotation_euler.z < -0.8, ("door_not_open", f, door_obj.rotation_euler.z)
                    assert bone_pt(ido_rig, "Head", 0.5).z < bone_pt(RIG, "Head", 0.5).z - 0.5, ("door_child_height", f)
                elif s["action"] == "AN_Popo_palms_respond":
                    if local_f == 37:
                        d_l = (bone_pt(RIG, "Hand.L", 0.5) - bone_pt(bobol_rig, "Hand.R", 0.5)).length
                        d_r = (bone_pt(RIG, "Hand.R", 0.5) - bone_pt(bobol_rig, "Hand.L", 0.5)).length
                        assert max(d_l, d_r) <= 0.26, ("palms_miss", f, d_l, d_r)
                    elif local_f == 56:
                        d_l = (bone_pt(RIG, "Hand.L", 0.5) - bone_pt(bobol_rig, "Hand.R", 0.5)).length
                        assert d_l >= 0.40, ("palms_not_separated", f, d_l)
                elif s["action"] == "AN_Popo_let_runner_pass":
                    if local_f == 1:
                        assert bone_pt(ido_rig, "Root", 0.0).x < -2.0
                    elif local_f == 45:
                        assert bone_pt(ido_rig, "Root", 0.0).x > 2.0
                elif s["action"] == "AN_Popo_hug_two_stairs" and 28 <= local_f <= 54:
                    d_i = (bone_pt(RIG, "Hand.L", 0.5) - bone_pt(ido_rig, "UpperArm.L", 0.15)).length
                    d_b = (bone_pt(RIG, "Hand.R", 0.5) - bone_pt(bobol_rig, "UpperArm.R", 0.15)).length
                    assert d_i <= 0.28 and d_b <= 0.28, ("stairs_hug_miss", f, d_i, d_b)
                    p_hd = bone_pt(RIG, "Head", 0.5)
                    assert (p_hd - bone_pt(ido_rig, "Head", 0.5)).length >= 0.40, ("stairs_head_clip_ido", f)
                    assert (p_hd - bone_pt(bobol_rig, "Head", 0.5)).length >= 0.40, ("stairs_head_clip_bobol", f)
                elif s["action"] == "AN_Popo_join_group_huddle" and 38 <= local_f <= 54:
                    d_sh = (bone_pt(RIG, "Hand.L", 0.5) - bone_pt(bobol_rig, "UpperArm.R", 0.15)).length
                    assert d_sh <= 0.30, ("group_hug_miss", f, d_sh)
                    assert abs(bone_pt(bobol_rig, "Root", 0.0).x - 0.10) < 0.02, ("group_partner_shifted", f)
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
        if ACTING:
            if s["action"] == "AN_Popo_prone_follow_ball":
                p0 = acting_stats["head_pts"][0]
                max_drift = max((pt - p0).length for pt in acting_stats["head_pts"])
                assert max_drift < 0.08, ("prone_cheek_drift", max_drift)
            elif s["action"] == "AN_Popo_hold_doubt_gaze":
                r0 = acting_stats["head_rots"][0]
                max_ang = max(
                    max(abs(r.x - r0.x), abs(r.y - r0.y), abs(r.z - r0.z))
                    for r in acting_stats["head_rots"]
                )
                assert max_ang < radians(3.0), ("doubt_head_drift", max_ang)
            elif s["action"] == "AN_Popo_plead_hands_cheek":
                assert max(acting_stats["cheek_l_dists"]) - min(acting_stats["cheek_l_dists"]) < 0.025
                assert max(acting_stats["cheek_r_dists"]) - min(acting_stats["cheek_r_dists"]) < 0.025
            elif s["action"] == "AN_Popo_seated_answer":
                span_z = max(acting_stats["hips_zs"]) - min(acting_stats["hips_zs"])
                assert span_z < 0.02, ("seated_hips_drift", span_z)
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
