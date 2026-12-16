"""Build a two-cat dialogue with source scene inserts, Blender 5.3."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from dialog_plan import ROOT, schedule
from dialog_acting import acting, ease
import physical_props as props
from adapt_popo_motion import POPO_DIR, aim_camera, clear_pose, setup_render
from build_scene_library import text_to_visemes, VISEME_NAMES, EXPR_MOUTH_NAMES

parser = argparse.ArgumentParser()
parser.add_argument("--script", type=Path, default=POPO_DIR/"dialog/naskah.json")
parser.add_argument("--out", type=Path, default=POPO_DIR/"dialog")
parser.add_argument("--qa", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
script = json.loads(args.script.read_text(encoding="utf-8-sig"))
beats = schedule(script,args.script.parent)
partner = script.get("partner","ido")
pack = ROOT/"characters"/partner/"gerak-popo"
size = json.loads((pack/"gerak.json").read_text(encoding="utf8"))["scale"]
spacing = max(.98, .65*(size+.7))

out = args.out.resolve()
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.open_mainfile(filepath=str(POPO_DIR/"Popo_Master.blend"))
stage = bpy.context.scene
stage.name = "Percakapan"
stage.timeline_markers.clear()
stage.frame_end = beats[-1]["end"]
stage.camera.constraints.clear()
aim_camera(stage.camera, Vector((0,0,1.01)),0,11,.3,4.7)
popo = list(stage.objects)
with bpy.data.libraries.load(str(pack/f"{partner.title()}_Gerak_Popo.blend"),link=False) as (src,dst):
    dst.objects = [n for n in src.objects if not n.startswith(("WGT_", "Kamera"))]
ido = list(dst.objects)
for obj in ido:
    stage.collection.objects.link(obj)


push = next((b for b in beats if b["motion"]["index"]==44),None)
r = script.get("radius",.27)
reach = script.get("reach",.49)
if not .22 <= r <= .30 or not .46 <= reach <= .54:
    raise ValueError("Jangkauan bola tidak valid")


def ball_x(t):
    u = max(0,min(1,(t-9)/7))
    roll = min(1,max(0,(t-16)/24))
    return -spacing+reach+.196*u*u*(2-u)+(2*spacing-reach-.196-.56)*(1-(1-roll)**2)


def perform(cid, objects, side):
    arm = next(o for o in objects if o.type=="ARMATURE")
    root = arm.parent
    root.scale = (.7 if cid=="popo" else size,)*3
    root.location.x = -side*spacing
    root.rotation_euler.z = side*math.radians(29)
    for o in objects:
        if o.name.startswith(("SM_Bayangan","SM_Kontak")) and o.parent is None:
            o.parent = root
    mouth = next(o for o in objects if o.name.startswith("SM_Rongga mulut"))
    sk = mouth.data.shape_keys
    ad = arm.animation_data
    ad.use_nla = False
    ad.action = None
    clear_pose(arm)
    arm.pose.bones["Head"]["Mulut Manual"] = 1.
    ad.action = bpy.data.actions.new("Dialog "+cid)
    rows = []
    for beat in beats:
        start, end = beat["start"], beat["end"]
        talk = beat["speaker"] == cid
        sounds = text_to_visemes(beat["text"]) or ["REST"]
        item = beat["motion"]
        pushing = beat is push and cid=="popo"
        source = bpy.data.actions[item["action"]]
        channels = source.layers[0].strips[0].channelbags[0].fcurves
        for f in range(start,end+1):
            u = (f-start)/(end-start)
            phase = f*.13+side
            pose = {}
            weight = ease(min(f-start,end-f)/8) if talk else 0
            t = f-start+1
            if pushing:
                weight = ease(min(t-1,40-t)/8)
                root.rotation_euler.z = math.radians(29+57*weight)
                root.keyframe_insert("rotation_euler",frame=f)
            if talk or pushing:
                for c in channels:
                    if pushing and ('bones["Root"]' in c.data_path):
                        continue
                    pose[c.data_path,c.array_index] = weight*c.evaluate(1+u*(item["length"]-1))
            def control(bone,path,axis,value):
                pose[f'pose.bones["{bone}"]'+path,axis] = value
            control("Head",'["Jaw Open"]',0,0)
            face = acting(beat,f,talk,side)
            def rot(bone,axis,v,keep=0):
                path = f'pose.bones["{bone}"].rotation_euler'
                pose[path,axis] = v+keep*pose.get((path,axis),0)
            rot("Head",1,side*(.13+.02*math.sin(phase)),.18)
            rot("Head",0,face["pitch"]+.018*math.sin(phase),.32)
            rot("Head",2,face["tilt"],.28)
            control("Gaze",".location",0,face["gazeX"]*.78)
            control("Gaze",".location",1,face["gazeY"]+side*(size-.7)*.13)
            rot("Tail.01",2,.18*math.sin(phase*.65))
            rot("Chest",0,.021*math.sin(phase),1)
            control("Head",'["Kelopak Senyum"]',0,face["smile"] if beat["emotion"]=="joy" and not talk else 0)
            for suf,sign in ((".L",-1),(".R",1)):
                rot("UpperArm"+suf,2,sign*.25*(1-weight),1)
                rot("Ear"+suf,2,sign*(face["ear"]-.12*face["worried"]*math.sin(math.pi*u)),.2)
                rot("EarTip"+suf,2,sign*.06*math.sin(phase-.45))
                rot("Brow"+suf,2,sign*face["brow"]*(9 if face["worried"] else -4))
                control("Brow"+suf,".location",1,face["brow"]*(1+sign*.36))
                for name,v in (("Kelopak Atas",face["blink"]),("Kelopak Bawah",face["squint"]),("Squint Bawah",face["smile"]*.6)):
                    control("Head",'["'+name+suf+'"]',0,v)
            # Crossfade adjacent syllables, with a quiet listener mouth.
            levels = beat["levels"]
            j = f-start-3
            length = len(levels) or end-start-7
            gain = levels[j] if 0<=j<len(levels) else 0 if levels else 1
            amount = .78*gain*ease(min(j+1,length-j)/2) if talk else 0
            pos = max(0,min(len(sounds)-1,j*len(sounds)/max(1,length)))
            k = int(pos)
            mix = ease(pos-k)
            for name in VISEME_NAMES+EXPR_MOUTH_NAMES:
                v = amount*((1-mix)*(sounds[k]==name)+mix*(sounds[min(k+1,len(sounds)-1)]==name))
                if name == "Smile" and not face["worried"]:
                    v = (.09+.54*face["smile"])*(1-amount)
                if name == "Frown" and face["worried"]:
                    v = .46*math.sin(math.pi*u)*(1-amount)
                key = sk.key_blocks[name]
                key.value = v
                key.keyframe_insert("value",frame=f)
            if beat is push:
                watch = ease((t-1)/6)*ease((40-t)/7)
                rot("Head",0,.24*watch,.4)
                control("Gaze",".location",1,-.092*watch)
                progress = (ball_x(t)-ball_x(1))/(ball_x(40)-ball_x(1))
                proximity = 1-progress if pushing else progress
                control("Gaze",".location",0,side*(.044-.04*proximity*watch))
                control("Gaze",".location",1,-watch*(.047+.047*proximity))
            if pushing and 7<=t<=23:
                # Transform the rear contact point back through the planted body yaw.
                alpha = ease((t-7)/2)*ease((23-t)/7)
                x = (ball_x(min(16,t))+spacing-r)/.7+.06
                for suffix,y in ((".L",.19),(".R",-.20)):
                    name = "IK_Hand"+suffix
                    local = Vector((x,y,r/.7+.38))
                    local.rotate(root.rotation_euler.to_matrix().transposed())
                    delta = arm.pose.bones[name].bone.matrix_local.inverted() @ local
                    for axis in range(3):
                        key = (f'pose.bones["{name}"].location',axis)
                        pose[key] += (delta[axis]-pose[key])*alpha
                    control(name,'["IK"]',0,max(alpha,pose.get((f'pose.bones["{name}"]["IK"]',0),0)))
            rows.append(pose)
    for path,axis in sorted(set().union(*(p.keys() for p in rows))):
        curve = ad.action.fcurve_ensure_for_datablock(arm,path,index=axis)
        curve.keyframe_points.add(len(rows))
        for i,p in enumerate(rows):
            key = curve.keyframe_points[i]
            key.co = (i+1,p.get((path,axis),0))
            key.interpolation = "LINEAR"
        curve.update()


perform("popo",popo,1)
perform(partner,ido,-1)
edit = bpy.data.scenes.new("Putar Dialog")
edit.world = stage.world
edit.view_settings.view_transform = "Standard"
if push:
    ball = props.empty("Bola dialog",None)
    props.ball(ball)
    ball.scale = (r/.349,)*3
    for t in range(1,41):
        x = ball_x(t)
        ball.location = (x,-.014,r)
        ball.rotation_euler.y = (x+spacing-reach)/r
        ball.keyframe_insert("location",frame=push["start"]+t-1)
        ball.keyframe_insert("rotation_euler",frame=push["start"]+t-1)

edit.render.fps = 24
edit.render.resolution_x,edit.render.resolution_y = 960,720
edit.render.resolution_percentage = 100
edit.frame_end = stage.frame_end
seq = edit.sequence_editor_create()
sources = {}
for i,b in enumerate(beats):
    item = b["motion"]
    start,end = b["start"],b["end"]
    if b["speaker"] or b is push:
        sc,local = stage,start
        close = b["shot"]=="medium"
        scale = .7 if b["speaker"]=="popo" else size
        x = (-1 if b["speaker"]=="popo" else 1)*spacing*.76 if close else 0
        z = 2.05*scale if close else 1.38*max(size,.7)
        width = (3.86*scale if close else 2*spacing+3.76*max(size,.7))
        for f,zoom in ((start,1),(end,.965)):
            aim_camera(stage.camera,Vector((x,0,z)),(-5 if x<0 else 5) if close else 0,11,.30,width*zoom)
            stage.camera.keyframe_insert("location",frame=f)
            stage.camera.keyframe_insert("rotation_euler",frame=f)
            stage.camera.data.keyframe_insert("ortho_scale",frame=f)
        if b["audio"]:
            seq.strips.new_sound("Suara "+str(i),str((args.script.parent/b["audio"]).resolve()),3,start+3)
        label = item["title"] if b is push else b["speaker"].title()+" — "+b["text"]
    else:
        path = item["sourceBlend"]
        if path not in sources:
            with bpy.data.libraries.load(str(ROOT/path),link=False) as (src,dst):
                dst.scenes = [src.scenes[0]]
            sources[path] = dst.scenes[0]
        sc,local = sources[path],item["sourceStart"]
        label = item["title"]
    edit.timeline_markers.new(label,frame=start)
    strip = seq.strips.new_scene(label,sc,1,start-local+sc.frame_start)
    strip.frame_final_start = start
    strip.frame_final_end = end+1
    assert strip.frame_start+local-sc.frame_start == start
    if b["speaker"]:
        sub = seq.strips.new_effect("Dialog "+str(i),"TEXT",2,start,length=end-start+1)
        sub.text = b["speaker"].title()+": "+b["text"]
        sub.font_size = 34
        sub.location = (.5,.075)
        sub.use_box = True
        sub.box_color = (.06,.035,.02,.78)
        sub.wrap_width = .94

for sc in [stage,*sources.values()]:
    sc.render.resolution_x,sc.render.resolution_y = 960,720
    sc.render.resolution_percentage = 100
    sc.cycles.device = "CPU"
    sc.cycles.samples = 4
bpy.context.window.scene = edit
for sc in [edit,stage,*sources.values()]:
    sc.display.shading.light = "FLAT"
    sc.display.shading.color_type = "TEXTURE"
    sc.display.shading.background_type = "WORLD"
    if sc.world:
        sc.world.color = (.68,.79,.74)
for workspace in bpy.data.workspaces:
    workspace.sequencer_scene = edit
    workspace.use_scene_time_sync = True
for area in bpy.context.screen.areas:
    if area.type in {"VIEW_3D", "SEQUENCE_EDITOR"}:
        area.type = "SEQUENCE_EDITOR"
        # Preview-only regions created headlessly can reopen at 1x1.
        area.spaces.active.view_type = "SEQUENCER_PREVIEW"
edit.frame_set(1)
bpy.ops.file.pack_all()
target = out/f"Popo_{partner.title()}.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(target))
edit = bpy.context.scene
assert edit.name=="Putar Dialog"
assert bpy.context.workspace.sequencer_scene == edit
assert any(a.type == "SEQUENCE_EDITOR" and a.spaces.active.view_type == "SEQUENCER_PREVIEW"
           for a in bpy.context.screen.areas)
shots = sorted((s for s in edit.sequence_editor.strips if s.type=="SCENE"),key=lambda s:s.frame_final_start)
assert len(shots)==len(beats)
for s,b in zip(shots,beats):
    assert (s.frame_final_start,s.frame_final_end)==(b["start"],b["end"]+1)
(out/"timeline.json").write_text(json.dumps(beats,ensure_ascii=False,indent=2),encoding="utf8")
if args.qa:
    setup_render(False)
    for i,b in enumerate(beats):
        edit.frame_set(b["start"]+12 if b is push else (b["start"]+b["end"])//2)
        edit.render.filepath = str(out/f"pose{i}.png")
        bpy.ops.render.render(write_still=True)
