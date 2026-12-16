"""Run inside Blender on Popo_Bluey_Expressive.blend. See studi-gerak/README.md."""
from pathlib import Path
import sys
import json
import bpy

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = ROOT.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from study_actions import Pose, STUDIES

OUT = ROOT / "characters/popo/studi-gerak"
MODEL = OUT / "Popo_Studi.blend"
CACHE = ROOT / "out/gerak65/render"
SCENE = bpy.context.scene
RIG = bpy.data.objects["ARM_Popo"]


def reset():
    for b in RIG.pose.bones:
        b.matrix_basis.identity()
        for key in b.keys():
            if isinstance(b[key], float):
                b[key] = 0.0


def build():
    assert Path(bpy.data.filepath).name == "Popo_Bluey_Expressive.blend"
    OUT.mkdir(exist_ok=True, parents=True)
    catalog = json.loads((REPO_ROOT/"references/bluey-reference/gerak-65/klip.json").read_text(encoding="utf8"))
    assert catalog["fps"] == 25
    clips = {c["id"]: c for c in catalog["clips"]}
    anim = RIG.animation_data
    anim.use_nla = False
    for track in list(anim.nla_tracks):
        anim.nla_tracks.remove(track)
    SCENE.timeline_markers.clear()
    cursor = 1
    track = anim.nla_tracks.new()
    track.name = "Popo • Studi gerak"
    studies = []
    for number, animate in STUDIES.items():
        clip = clips[number]
        origin, last = clip["pose"][0][0], clip["pose"][-1][0]
        p = Pose(RIG, origin)
        length = p.frame(last)
        name = f"AN_Popo_{number:02}_{animate.__name__}"
        action = bpy.data.actions.new(name)
        reset()
        anim.action = action
        SCENE.frame_set(1)
        animate(p)
        curves = action.layers[0].strips[0].channelbags[0].fcurves
        for curve in curves:
            for key in curve.keyframe_points:
                key.interpolation = "BEZIER"
                key.handle_left_type = key.handle_right_type = "AUTO_CLAMPED"
            curve.update()
        assert tuple(action.frame_range) == (1, length), (name,action.frame_range,length)
        anim.action = None
        strip = track.strips.new(name, cursor, action)
        strip.extrapolation = "NOTHING"
        SCENE.timeline_markers.new(f"{number:02} {clip['judul']}",frame=cursor)
        studies.append(dict(id=number, start=cursor, end=cursor+length-1, source=[origin,last], action=name))
        cursor += length
    reset()
    anim.use_nla = True
    SCENE.frame_start = 1
    SCENE.frame_end = cursor-1
    SCENE.render.fps = 24
    SCENE.render.fps_base = 1
    SCENE.render.resolution_x = SCENE.render.resolution_y = 720
    SCENE.render.resolution_percentage = 100
    SCENE.render.filepath = "//../../../out/gerak65/render/popo_"
    SCENE.camera.data.ortho_scale = 2.8
    SCENE.frame_set(1)
    for image in bpy.data.images:
        if image.source == "FILE" and not image.packed_file:
            image.pack()
    for key in ("bluey_reference","bluey_action","bluey_motion_notes"):
        if key in SCENE:
            del SCENE[key]
    SCENE["studi_gerak"] = "8 adaptasi Popo • lihat marker dan NLA"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(MODEL), compress=True)
    (OUT/"studi.json").write_text(json.dumps(dict(fps=24,studies=studies),indent=2)+"\n",encoding="utf8")


def test_and_render():
    assert Path(bpy.data.filepath).resolve() == MODEL.resolve()
    studies = json.loads((OUT/"studi.json").read_text(encoding="utf8"))["studies"]
    assert all(i.packed_file for i in bpy.data.images if i.source == "FILE")
    bones = RIG.pose.bones
    for s in studies:
        for f in range(s["start"],s["end"]+1):
            SCENE.frame_set(f)
            for side in (".L",".R"):
                assert (bones["Foot"+side].head-bones["IK_Foot"+side].head).length < .0003, (f,side)
            if s["id"]==47 and f==s["start"]+8:
                assert bones["Hand.R"]["Tunjuk"] > .99
            if s["id"]==44 and f==s["end"]:
                assert bones["IK_Hand.L"]["IK"] > .99
            if s["id"]==25 and f==s["start"]+3:
                assert bones["Head"]["Kelopak Bawah.R"] > .25
    print("Studi OK",SCENE.frame_end,flush=True)
    if "--check" in sys.argv:
        return
    SCENE.render.use_persistent_data = True
    SCENE.render.use_simplify = True
    SCENE.render.simplify_subdivision_render = 1
    SCENE.render.dither_intensity = 0
    SCENE.render.image_settings.file_format = "PNG"
    SCENE.render.image_settings.compression = 12
    SCENE.cycles.samples = 7
    frames = range(1,SCENE.frame_end+1)
    if "--qa" in sys.argv:
        frames = [s["start"]+round((s["end"]-s["start"])*k/4) for s in studies for k in range(5)]
        SCENE.render.resolution_percentage = 50
        SCENE.cycles.samples = 4
    for f in frames:
        SCENE.frame_set(f)
        SCENE.render.filepath = str(CACHE / ("qa" if "--qa" in sys.argv else "full") / f"popo_{f:03}.png")
        bpy.ops.render.render(write_still=True)


if "--build" in sys.argv:
    build()
else:
    test_and_render()
