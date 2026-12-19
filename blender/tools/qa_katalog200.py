"""QA render sampel Action K200 dari master (tidak menyimpan perubahan)."""
import bpy, sys, os
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2] if '__file__' in globals() else Path.cwd()
# arg: -- <blend> <arm> <prefix> <outdir> <nomor...>
argv = sys.argv[sys.argv.index("--")+1:]
blend, armname, prefix, outdir = argv[:4]
nums = [int(x) for x in argv[4:]]
bpy.ops.wm.open_mainfile(filepath=blend)
arm = bpy.data.objects[armname]
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.samples = 4
sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0
sc.render.resolution_x = 360; sc.render.resolution_y = 360
sc.render.resolution_percentage = 100; sc.render.film_transparent = False
if sc.world and sc.world.use_nodes:
    bg = sc.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.90,0.93,0.91,1)
        bg.inputs["Strength"].default_value = 1.0
cam = bpy.data.objects.get("Kamera • Depan") or bpy.data.objects.get("Potret")
if cam: sc.camera = cam
for o in bpy.data.objects:
    if o.name.startswith("WGT_"): o.hide_render = True
os.makedirs(outdir, exist_ok=True)
actions = sorted([a for a in bpy.data.actions if a.name.startswith(prefix)],
                 key=lambda a: a.name)
print("QA actions", prefix, len(actions))
for n in nums:
    a = actions[n-1]
    if not arm.animation_data: arm.animation_data_create()
    arm.animation_data.use_nla = False
    arm.animation_data.action = a
    for slot in a.slots:
        if slot.identifier == 'OB'+armname:
            try: arm.animation_data.action_slot = slot
            except Exception: pass
            break
    # properti: tampilkan manual di depan (slot objek tidak selalu ikut)
    prop_name = a.get("katalog200_prop_objek")
    for o in bpy.data.objects:
        if o.name.startswith("K200Prop_"):
            o.hide_render = True
    if prop_name and bpy.data.objects.get(prop_name):
        po = bpy.data.objects[prop_name]
        po.hide_render = False
        po.location = (0.42,-0.62,0.52)
    frame = int(a.frame_range[1]//2)
    sc.frame_set(frame)
    sc.render.filepath = str(Path(outdir)/f"{a.name}.png")
    bpy.ops.render.render(write_still=True)
    print("QA rendered", a.name, frame, flush=True)
print("QA_DONE")
