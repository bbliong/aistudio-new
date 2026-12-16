"""Build editable single-Popo performance from a JSON script in Blender 5.3."""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import physical_props as props
import physical_actions as moves
from popo_plan import plan
from adapt_popo_motion import POPO_DIR, ROOT, clear_pose, setup_render

parser = argparse.ArgumentParser()
parser.add_argument("--script", type=Path, default=ROOT / "scenes/sutradara/naskah.json")
parser.add_argument("--out", type=Path, default=ROOT / "scenes/sutradara")
parser.add_argument("--qa", action="store_true")
args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
out = args.out.resolve()
out.mkdir(parents=True, exist_ok=True)
script = json.loads(args.script.read_text(encoding="utf-8-sig"))
beats = plan(script)
cfg = script.get("star", {})
size = cfg.get("size", 1)
x, y = cfg.get("x", -.74), cfg.get("y", -.592)
if not (.8 <= size <= 1.15 and -.79 <= x <= -.64 and -.61 <= y <= -.51):
    raise ValueError("Bintang di luar jangkauan tangan kanan")
ground = Vector((x, y, .184*size))
offset = Vector((.128, .116, .144)) * size
high = Vector((-.87, -.53, 1.54))
bpy.ops.wm.open_mainfile(filepath=str(POPO_DIR / "Popo.blend"))
scene = bpy.context.scene
scene.timeline_markers.clear()
rig = bpy.data.objects["ARM_Popo"]
ad = rig.animation_data
ad.use_nla = False
ad.action = None
clear_pose(rig)
star = props.empty("Bintang • target", rig.parent)
props.star(star)
star.scale = (size,)*3
rest = rig.pose.bones["IK_Hand.R"].bone.matrix_local.inverted()


def curves(action):
    return {(c.data_path, c.array_index): c for c in action.layers[0].strips[0].channelbags[0].fcurves}


def idle(beat):
    ad.action = bpy.data.actions.new("Reaksi")
    p = moves.Shot(rig, 1)
    n = beat["duration"]
    mood = beat["mood"]
    for t in range(1, n+1):
        breath = math.sin(2*math.pi*(t-1)/54)
        blink = max(0, 1-abs((t-19)%65-3)/3)
        twitch = max(0, 1-abs((t-7)%49-3)/3)
        look = min(1, (t-1)/6)
        turn = min(1, max(0, (t-4)/9))
        p.body_at(t, h=-.04+.013*breath, bow=1.3*breath)
        p.head(t, -3*breath, -19*turn if mood=="penasaran" else 4*breath,
               (10 if mood=="penasaran" else -5 if mood=="cemas" else 2)*turn)
        p.eyes(t, -68*look if mood=="penasaran" else 9*breath,
               -65*look if mood=="penasaran" else 0, top=blink,
               smile=blink if mood=="senang" else 0, low=.25 if mood=="senang" else 0,
               brow={"senang":12,"penasaran":17,"cemas":-13,"tenang":1}[mood])
        p.arms(t)
        for j in range(4):
            p.rot(t, f"Tail.0{j+1}", 8/(j+1), 0, 15*math.sin((t-j*3)/10)/(j+1))
        p.rot(t, "Ear.R", 6*twitch, 0, -15*twitch)
        p.rot(t, "Ear.L", 0, 0, 3*breath)
        if beat["held"]:
            p.paw(t, ".R", 1, high+offset, (-.49,-.61,-.62), .87)
        elif beat["action"]=="garuk":
            mix = max(0, min(1, (t-8)/10, (n-6-t)/10))
            p.paw(t, ".R", mix, (-.48,-.37,1.73+.065*math.sin(t*.74)), (.22,-.18,.96), .25)
    result = ad.action
    ad.action = None
    return result


def sample(beat):
    kind = beat["action"]
    source = {"lompat":"leap", "ambil":"pickup", "taruh":"pickup",
              "mohon":"plead_hands_cheek", "jelas":"explain_to_hip"}.get(kind)
    action = bpy.data.actions["AN_Popo_"+source] if source else idle(beat)
    channels = curves(action)
    length = int(action.frame_range[1])
    duration = max(length, beat["duration"])
    for i in range(duration):
        t = 1 + i*(length-1)/(duration-1)
        if kind=="taruh":
            t = length+1-t
        pose = {k:c.evaluate(t) for k,c in channels.items()}
        if source == "leap":
            # Recenter the sideways jump only during flight so both cuts are planted.
            u = min(1, max(0, (t-15)/12))
            dx = .42 - .862*u
            pose['pose.bones["Hips"].location',0] += dx
            for side in (".R", ".L"):
                pose[f'pose.bones["IK_Foot{side}"].location',0] -= dx
        pos = high if beat["held"] else ground
        if source=="pickup":
            # Recover the toy path from the original wrist, then solve the new grip.
            path = 'pose.bones["IK_Hand.R"].location'
            wrist = rest.inverted() @ Vector([pose[path,j] for j in range(3)])
            pos = wrist - Vector((.128,.116,.144))
            u = min(1, max(0, (t-27)/21))
            pos += (ground-Vector((-.74,-.592,.184))) * (1-u*u*(3-2*u))
            if t <= 27:
                pos = ground
            for j,v in enumerate(rest @ (pos+offset)):
                pose[path,j] = v
        if beat["text"]:
            letter = beat["text"][min(len(beat["text"])-1, int(i*len(beat["text"])/duration))]
            pose['pose.bones["Head"]["Jaw Open"]',0] = (0 if i==duration-1 or not letter.isalpha()
                else .63 if letter.lower() in "ao" else .42 if letter.lower() in "iue" else .09)
        yield pose, pos.copy(), beat["held"] if source!="pickup" else t>=27


frames = []
for beat in beats:
    samples = list(sample(beat))
    if frames:
        left, a, grip = frames[-1]
        right, b, _ = samples[0]
        # Hold props through the bridge. Lead with gaze, follow with the tail.
        gap = 12 if beat["action"]=="lompat" else 9
        for i in range(1, gap+1):
            blend = {}
            for key in left.keys() | right.keys():
                delay = 0 if "Gaze" in key[0] else 3 if "Tail" in key[0] else 1
                u = max(0, min(1, (i-delay)/(gap-delay)))
                u = u*u*(3-2*u)
                # Preposition the inactive wrist before raising IK influence.
                wrist = "IK_Hand" in key[0] and key[0].endswith(("location","rotation_euler"))
                a0 = left.get(key, right[key] if wrist and key not in left else 0)
                b0 = right.get(key, left[key] if wrist and key not in right else 0)
                blend[key] = a0*(1-u)+b0*u
            frames.append((blend, a.lerp(b, i/gap), grip))
    beat["start"] = len(frames)+1
    frames.extend(samples)
    beat["end"] = len(frames)
    beat["duration"] = len(samples)
    scene.timeline_markers.new(beat["action"]+" "+beat["text"], frame=beat["start"])

clear_pose(rig)
ad.action = bpy.data.actions.new("Popo • Naskah")
for path, axis in sorted(set().union(*(p.keys() for p,_,_ in frames))):
    curve = ad.action.fcurve_ensure_for_datablock(rig, path, index=axis)
    curve.keyframe_points.add(len(frames))
    for i,(pose,_,_) in enumerate(frames):
        key = curve.keyframe_points[i]
        key.co = (i+1, pose.get((path,axis),0))
        key.interpolation = "LINEAR"
    curve.update()
for i,(_,pos,_) in enumerate(frames,1):
    star.location = pos
    star.keyframe_insert(data_path="location", frame=i)
scene.frame_start, scene.frame_end = 1, len(frames)
scene.frame_set(1)
# Lock framing to the floor so the prop stays in shot at the jump apex.
scene.frame_set(1)
matrix = scene.camera.matrix_world.copy()
scene.camera.constraints.clear()
scene.camera.matrix_world = matrix
scene.camera.data.ortho_scale *= .92
target = out / "Popo_Naskah.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)
bpy.ops.wm.open_mainfile(filepath=str(target))
scene = bpy.context.scene
rig = bpy.data.objects["ARM_Popo"]
star = bpy.data.objects["Bintang • target"]
errors = []
for i,(_,_,grip) in enumerate(frames,1):
    if grip:
        scene.frame_set(i)
        errors.append((rig.pose.bones["Hand.R"].head-star.location-offset).length)
print("GRIP",len(errors),max(errors,default=0))
assert max(errors,default=0)<.002
(out/"timeline.json").write_text(json.dumps(beats,indent=2,ensure_ascii=False),encoding="utf8")
if args.qa:
    setup_render(False)
    scene.cycles.samples = 2
    for i,b in enumerate(beats):
        scene.frame_set((b["start"]+b["end"])//2)
        scene.render.filepath = str(out/f"pose{i}.png")
        bpy.ops.render.render(write_still=True)
