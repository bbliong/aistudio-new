"""Read saved animator rigs without resaving. Record FK stress and control wiring."""
from pathlib import Path
import json
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from audit_and_rig_body import ROOT, get_primary_armature_and_meshes, measure_fk, stress_poses

out = ROOT / "production/reviews/rig-audit"
out.mkdir(parents=True, exist_ok=True)
registry = json.loads((ROOT / "production/registry/candidate.json").read_text())["candidates"]
for cid, entry in registry.items():
    path = ROOT / f"blender/characters/{cid}/{cid.capitalize()}_production_rig.blend"
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    arm, meshes, bones = get_primary_armature_and_meshes(cid)
    def constraints():
        return {b.name + "/" + c.name: [c.type, c.mute, c.influence, getattr(c, "subtarget", "")]
                for b in arm.pose.bones for c in b.constraints}
    previous = constraints()
    results = measure_fk(arm, meshes, stress_poses(cid, bones))
    assert previous == constraints()
    drivers = {d.data_path: [t.data_path for v in d.driver.variables for t in v.targets]
               for d in arm.animation_data.drivers} if arm.animation_data else {}
    effects = {}
    for name in ["CTRL_ROOT", "CTRL_COG", "CTRL_GazeTarget"]:
        ctrl = arm.pose.bones[name]
        old = {b.name:b.matrix.copy() for b in arm.pose.bones if b.bone.use_deform}
        ctrl.location.x += .1
        bpy.context.view_layer.update()
        effects[name] = [b.name for b in arm.pose.bones if b.name in old and b.matrix != old[b.name]]
        ctrl.location.x -= .1
        bpy.context.view_layer.update()
    report = dict(id=cid, revision=entry["revision"], blender=bpy.app.version_string,
                  constraints=previous, drivers=drivers, movedDeformBones=effects, poses=results)
    (out / (cid+".json")).write_text(json.dumps(report, indent=2)+"\n")
    print("FK", cid, [(n, r["p99EdgeStretchRatio"],r["healthy"]) for n,r in results.items()])
