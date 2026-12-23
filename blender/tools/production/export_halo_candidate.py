"""Export a portable Halo cat candidate (.blend + _showcase.glb) from its verified master .blend.

Usage (from repository root):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P blender/tools/production/export_halo_candidate.py -- --id ido --output production/candidates/ido/r001
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[3]
HALO_DIR = ROOT / "blender/tools/halo_cats"
if str(HALO_DIR) not in sys.path:
    sys.path.insert(0, str(HALO_DIR))

import build_all_expressive as expr_mod
from export_showcase_assets import EXCLUDE_EXPORT_PREFIXES
PROD_DIR = ROOT / "blender/tools/production"
if str(PROD_DIR) not in sys.path:
    sys.path.insert(0, str(PROD_DIR))
import upgrade_facial_rig as facial_mod


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--id", required=True, help="Halo cat character ID from roster.json (e.g. ido, popo)")
    cli.add_argument("--output", type=Path, required=True, help="Output directory under production/candidates/<id> or blender/out")
    cli.add_argument("--upgrade-facial", action="store_true", help="Apply 61-control r002 facial rig standard during export")
    args = cli.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])

    cid = args.id.strip().lower()
    cap = cid.capitalize()
    roster = json.loads((ROOT / "docs/animation-production/roster.json").read_text(encoding="utf-8"))
    entry = next((c for c in roster["characters"] if c["id"] == cid and c["variant"] == "halo_showcase"), None)
    if entry is None:
        cli.error(f"Unknown Halo showcase character: {cid}")

    folder = args.output.resolve()
    if not (folder.is_relative_to(ROOT / "production/candidates" / cid) or folder.is_relative_to(ROOT / "blender/out")):
        cli.error("Use a matching candidate directory or blender/out")

    out_blend = folder / f"{cap}.blend"
    out_glb = folder / f"{cid}_showcase.glb"
    if any(p.exists() for p in (out_blend, out_glb, folder / "READY.json")):
        cli.error("Existing output or sealed package. Choose a fresh revision or clean draft.")

    src_blend = (ROOT / entry["masterCandidate"]).resolve()
    actual_sha = hashlib.sha256(src_blend.read_bytes()).hexdigest()
    if actual_sha != entry["masterSha256"]:
        cli.error(f"Master hash mismatch for {src_blend}: {actual_sha}")

    folder.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(src_blend), load_ui=False, use_scripts=False)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    root_empty = arm.parent

    if root_empty is not None:
        root_empty.scale = (1.0, 1.0, 1.0)
        root_empty.location = (0.0, 0.0, 0.0)
        root_empty.rotation_euler = (0.0, 0.0, 0.0)
    arm.location = (0.0, 0.0, 0.0)
    arm.rotation_euler = (0.0, 0.0, 0.0)
    arm.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()

    # Clear animations/NLA/drivers so candidate is clean rest-pose rig + morph targets
    for obj in bpy.data.objects:
        if obj.animation_data:
            obj.animation_data.use_nla = False
            obj.animation_data.action = None
            for tr in list(obj.animation_data.nla_tracks):
                obj.animation_data.nla_tracks.remove(tr)
            for drv in list(obj.animation_data.drivers):
                obj.animation_data.drivers.remove(drv)
        if obj.type == "MESH" and obj.data.shape_keys and obj.data.shape_keys.animation_data:
            ad = obj.data.shape_keys.animation_data
            ad.action = None
            for drv in list(ad.drivers):
                ad.drivers.remove(drv)
            for kb in obj.data.shape_keys.key_blocks:
                kb.value = 0.0

    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
        for k in list(pb.keys()):
            if isinstance(pb[k], float):
                pb[k] = 0.0
    if "Head" in arm.pose.bones:
        arm.pose.bones["Head"]["Mulut Manual"] = 1.0
    bpy.context.view_layer.update()

    if cid == "cupi":
        for side in ("L", "R"):
            mat = bpy.data.objects[f"SM_Mata.{side}"].data.materials[0]
            ramp = next(n.color_ramp for n in mat.node_tree.nodes if n.type == "VALTORGB")
            ramp.elements[0].color = (0, 0, 0, 1)
            if side == "L":
                ramp.elements[-1].color = (1, 1, 1, 1)

    expr_mod.prepare_eyes_preserve_uv0()
    expr_mod.bake_combxyz_swatch_materials()

    bpy.context.view_layer.objects.active = arm
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    # Remove non-exportable/hidden helper objects so candidate .blend matches exported GLB 1:1
    keep_objs = []
    curve_objs = []
    for obj in list(bpy.data.objects):
        excluded = (
            any(obj.name.startswith(p) for p in EXCLUDE_EXPORT_PREFIXES)
            or obj.type in ("CAMERA", "LIGHT")
            or obj.hide_render
            or obj.type not in ("MESH", "CURVE", "ARMATURE", "EMPTY")
        )
        if excluded:
            bpy.data.objects.remove(obj, do_unlink=True)
            continue
        if obj.type == "CURVE":
            curve_objs.append(obj)
        keep_objs.append(obj)

    for obj in keep_objs:
        obj.hide_viewport = False
        obj.hide_set(False)
        for mod in list(obj.modifiers):
            if mod.type == "SOLIDIFY":
                obj.modifiers.remove(mod)

    for obj in list(keep_objs):
        if obj.type != "MESH" or obj.data.shape_keys is not None:
            continue
        if not obj.name.startswith(("SM_Kepala", "SM_Pipi", "SM_Hidung")):
            continue
        for mod in list(obj.modifiers):
            if mod.type == "SUBSURF":
                bpy.ops.object.select_all(action="DESELECT")
                obj.select_set(True)
                bpy.context.view_layer.objects.active = obj
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                except Exception:
                    pass

    for cobj in curve_objs:
        bpy.ops.object.select_all(action="DESELECT")
        cobj.select_set(True)
        bpy.context.view_layer.objects.active = cobj
        bpy.ops.object.convert(target="MESH")

    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)

    if args.upgrade_facial:
        facial_mod.upgrade_halo(cid)

    # Save self-contained candidate .blend before GLB export (compress=True keeps < 5 MiB)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)

    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type in ("MESH", "ARMATURE", "EMPTY"):
            obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=str(out_glb),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_skins=True,
        export_morph=True,
        export_morph_normal=False,
        export_animations=False,
        export_draco_mesh_compression_enable=True,
        export_yup=True,
    )
    print(f"Exported Halo candidate {cid}: {out_blend} ({out_blend.stat().st_size} B), {out_glb} ({out_glb.stat().st_size} B)")


if __name__ == "__main__":
    main()
