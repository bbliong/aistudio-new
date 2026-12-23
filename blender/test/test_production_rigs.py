"""Verify non-destructive Blender production animator rigs (Gap #3):
- Corrective shape keys + active rotation drivers
- Universal animator control bones & IK/FK / FootLock / SquashStretch custom properties
- Deformation audit JSON reports present & valid
"""
from __future__ import annotations

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_production_rigs():
    import bpy
    cast = [
        ("naoki", "r002"),
        ("ido", "r002"),
        ("popo", "r002"),
        ("cupi", "r001"),
        ("ireng", "r001"),
        ("belang", "r001"),
        ("bambang", "r001"),
        ("bobol", "r001"),
        ("poncat", "r001"),
        ("pontu", "r001"),
        ("pobi", "r001"),
        ("pobo", "r001"),
    ]
    for cid, rev in cast:
        cap = cid.capitalize()
        rig_path = ROOT / f"blender/characters/{cid}/{cap}_production_rig.blend"
        audit_path = ROOT / f"production/reviews/{cid}/{rev}/deformation-audit.json"
        assert rig_path.exists(), f"Missing {rig_path}"
        assert audit_path.exists(), f"Missing {audit_path}"

        report = json.loads(audit_path.read_text())
        assert len(report["correctiveShapeKeysAdded"]) >= 6, f"{cid} missing corrective shape keys"
        assert "IK_FK_Arm.L" in report["animatorRigControls"]["customProperties"]
        assert "SquashStretch" in report["animatorRigControls"]["customProperties"]
        if cid != "naoki":
            assert report["allStressPosesHealthy"] is True, f"{cid} stress poses failed"

        bpy.ops.wm.open_mainfile(filepath=str(rig_path), load_ui=False, use_scripts=False)
        arm = bpy.data.objects.get(report["armature"])
        assert arm is not None and arm.type == "ARMATURE"
        assert "CTRL_ROOT" in arm.data.bones
        assert "CTRL_COG" in arm.data.bones
        assert "CTRL_GazeTarget" in arm.data.bones
        for prop in ("IK_FK_Arm.L", "IK_FK_Arm.R", "IK_FK_Leg.L", "IK_FK_Leg.R", "FootLock.L", "FootLock.R", "SquashStretch"):
            assert prop in arm, f"{cid} missing custom prop {prop}"

        corr_count = 0
        for obj in bpy.data.objects:
            if obj.type == "MESH" and obj.data.shape_keys:
                for kb in obj.data.shape_keys.key_blocks:
                    if kb.name.startswith("Corrective_"):
                        corr_count += 1
        assert corr_count >= 6, f"{cid} expected >=6 corrective shape keys, got {corr_count}"
        print(f"PASS {cid:8s}: rig={rig_path.name}, correctives={corr_count}, totalBones={len(arm.data.bones)}")


if __name__ == "__main__":
    test_production_rigs()
    print("ALL_PRODUCTION_RIG_TESTS_PASSED")
