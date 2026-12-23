"""Run from repository root with Blender -b --disable-autoexec -P ... -- <v10.blend>."""
import json
from pathlib import Path
import sys
import bpy

out = Path("production/candidates/naoki/r004").resolve()
out.mkdir(parents=True, exist_ok=True)
assert not (out / "READY.json").exists()
bpy.ops.wm.open_mainfile(filepath=str(Path(sys.argv[sys.argv.index("--")+1]).resolve()),
                         load_ui=False, use_scripts=False)
ctrl = next(o for o in bpy.data.objects if o.name.startswith("CTRL Gaze"))
ctrl["Lirik Vertikal"] = 0.0
ctrl.id_properties_ui("Lirik Vertikal").update(min=-1., max=1.)
mounts = [bpy.data.objects["Gaze Mount."+s] for s in "LR"]
for obj in mounts:
    driver = next(f.driver for f in obj.animation_data.drivers if f.array_index == 0 and f.data_path == "rotation_euler")
    var = driver.variables.new()
    var.name = "vertical"
    var.type = "SINGLE_PROP"
    var.targets[0].id = ctrl
    var.targets[0].data_path = '["Lirik Vertikal"]'
    driver.expression += "-0.16*vertical"

def sample(center, left, right, up):
    for key, val in zip(("Mata Tengah", "Lirik Kiri", "Lirik Kanan", "Lirik Vertikal"), (center,left,right,up)):
        ctrl[key] = float(val)
    ctrl.update_tag()
    bpy.context.view_layer.update()
    return [list(o.rotation_euler) for o in mounts]

poses = dict(rest=sample(0,0,0,0), left=sample(1,1,0,0), right=sample(1,0,1,0),
             up=sample(1,0,0,1), center=sample(1,0,0,0))
print(poses)
for i in range(2):
    assert abs(poses["center"][i][0]-poses["up"][i][0]-.16)<1e-5
(out/"gaze.json").write_text(json.dumps(poses, indent=2))
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"Naoki.blend"), compress=True)
