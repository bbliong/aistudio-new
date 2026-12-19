"""Bangun paket Mixamo (30 Action) + GLB viewer showcase untuk SEMUA kucing Halo.

Semua 11 kucing berbagi rig identik (54 tulang, hash rest-pose sama — diverifikasi
dengan /tmp/mixamo_all/verify_rigs.py), sehingga 30 Action `AN_Mixamo_*` yang sudah
di-bake di `blender/characters/pobo/mixamo/Pobo_Mixamo_Pack.blend` cukup di-append
ke master tiap karakter (tanpa retarget ulang), lalu:

1. `<Nama>_Mixamo_Pack.blend` disimpan ke `blender/characters/<cat>/mixamo/`
   (master `.blend` TIDAK pernah disimpan/diubah; hanya save-as ke path baru).
2. `<cat>_mixamo.glb` diekspor dari file pack di memori memakai pipeline yang sama
   dengan `export_showcase_assets.py` / `export_viewer_glb.py` (identik dengan
   `shared/characters/<cat>/<cat>_showcase.glb` + 30 animasi).

Usage:
  blender -b --disable-autoexec --python build_all_mixamo_packs.py -- \
      [--cats popo,bambang,...] [--skip-export] [--only-export]

Default: semua kucing kecuali `pobo` (sudah ada sejak awal).
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent          # blender/tools/mixamo
BLENDER_ROOT = THIS_DIR.parents[1]                   # blender/
REPO_ROOT = BLENDER_ROOT.parent                      # aistudio-new-shorts
HALO_TOOLS = BLENDER_ROOT / "tools" / "halo_cats"
if str(HALO_TOOLS) not in sys.path:
    sys.path.insert(0, str(HALO_TOOLS))

import build_all_expressive as expr_mod  # noqa: E402  (prepare_eyes_preserve_uv0, bake_combxyz)

ALL_CATS = ["popo", "bambang", "belang", "bobol", "cupi", "ido", "ireng", "pobi", "pobo", "poncat", "pontu"]
POBO_PACK = BLENDER_ROOT / "characters" / "pobo" / "mixamo" / "Pobo_Mixamo_Pack.blend"

EXCLUDE_EXPORT_PREFIXES = (
    "WGT_", "Kamera", "Master Preview", "Lantai", "Bayangan", "SM_Bayangan",
    "SM_Kontak", "Jejak", "Jari tangan", "QA_", "Prop_", "Studio_", "SM_TanganKontur",
)
SUBSURF_APPLY_PREFIXES = ("SM_Kepala", "SM_Pipi", "SM_Hidung")
DEFAULT_ACTION = "AN_Mixamo_ChickenDance"
DEFAULT_END_FRAME = 115


def log(*a):
    print("[mixamo-all]", *a, flush=True)


def append_mixamo_actions(pack_src: Path) -> list:
    """Append 30 Action AN_Mixamo_* dari pack Pobo, kasih fake user.

    Catatan API 5.3: setelah context `libraries.load` keluar, list yang di-assign ke
    `dst.actions` diisi ulang dengan datablock Action hasil append (bukan string lagi),
    jadi simpan salinan nama dulu.
    """
    with bpy.data.libraries.load(str(pack_src), link=False) as (src, _):
        names = [a for a in src.actions if a.startswith("AN_Mixamo_")]
    if len(names) != 30:
        raise RuntimeError(f"AN_Mixamo_* di pack sumber = {len(names)}, harus 30")
    name_strs = list(names)
    with bpy.data.libraries.load(str(pack_src), link=False) as (_, dst):
        dst.actions = names
    acts = []
    for n in name_strs:
        act = bpy.data.actions.get(n)
        if act is None:
            raise RuntimeError(f"Action {n} gagal di-append")
        act.use_fake_user = True
        acts.append(act)
    if len({a.name for a in acts}) != 30:
        raise RuntimeError("Jumlah action append tidak unik 30")
    return acts


def export_viewer_glb_inmemory(out_path: Path):
    """Pipeline ekspor showcase (salinan export_viewer_glb.py, armature auto-detect)."""
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")

    # 1. Sisakan 30 Action Mixamo; bersihkan animasi/NLA/driver lain (di memori saja).
    keep = [a for a in bpy.data.actions if a.name.startswith("AN_Mixamo_")]
    if len(keep) != 30:
        raise RuntimeError(f"AN_Mixamo_* = {len(keep)}, harus 30")
    for a in list(bpy.data.actions):
        if a not in keep:
            bpy.data.actions.remove(a)
    if arm.animation_data:
        for tr in list(arm.animation_data.nla_tracks):
            arm.animation_data.nla_tracks.remove(tr)
        arm.animation_data.action = None
        arm.animation_data.use_nla = False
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

    # 2. Objek ekspor sama dengan showcase exporter.
    export_objs, curve_objs = [], []
    for obj in list(bpy.data.objects):
        if any(obj.name.startswith(p) for p in EXCLUDE_EXPORT_PREFIXES):
            continue
        if obj.type in ("CAMERA", "LIGHT"):
            continue
        if obj.hide_render:
            continue
        if obj.type == "CURVE":
            curve_objs.append(obj)
        if obj.type in ("MESH", "CURVE", "ARMATURE", "EMPTY"):
            export_objs.append(obj)
    for obj in export_objs:
        obj.hide_viewport = False
        try:
            obj.hide_set(False)
        except Exception:
            pass
        for mod in list(obj.modifiers):
            if mod.type == "SOLIDIFY":
                obj.modifiers.remove(mod)

    # 3. Normalisasi skala root + prep material/UV showcase.
    root_empty = arm.parent
    if root_empty is not None:
        root_empty.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()
    expr_mod.prepare_eyes_preserve_uv0()
    expr_mod.bake_combxyz_swatch_materials()

    bpy.context.view_layer.objects.active = arm
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    # 4. SUBSURF hanya pada mesh statis non-shape-key (Kepala/Pipi/Hidung).
    for obj in list(export_objs):
        if obj.type != "MESH" or obj.data.shape_keys is not None:
            continue
        if not obj.name.startswith(SUBSURF_APPLY_PREFIXES):
            continue
        for mod in list(obj.modifiers):
            if mod.type != "SUBSURF":
                continue
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                pass

    # 5. Kurva wajah -> mesh.
    for cobj in curve_objs:
        bpy.ops.object.select_all(action="DESELECT")
        cobj.select_set(True)
        bpy.context.view_layer.objects.active = cobj
        bpy.ops.object.convert(target="MESH")

    # 6. Modifier non-Armature dimatikan saat baking animasi (geometri GLB tidak
    #    memakai modifier karena export_apply=False).
    for obj in bpy.data.objects:
        for mod in obj.modifiers:
            if mod.type != "ARMATURE":
                mod.show_viewport = False
                mod.show_render = False

    # 7. Ekspor GLB: showcase + 30 animasi.
    bpy.ops.object.select_all(action="DESELECT")
    for obj in export_objs:
        if obj.name in bpy.data.objects:
            obj.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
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
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_frame_step=1,
        export_optimize_animation_size=True,
        export_anim_single_armature=True,
        export_reset_pose_bones=True,
        export_def_bones=False,
        export_yup=True,
        export_frame_range=False,
        export_current_frame=False,
    )


def build_cat(cat_id: str, skip_export: bool = False, only_export: bool = False):
    t0 = time.time()
    cap = cat_id.capitalize()
    cat_dir = BLENDER_ROOT / "characters" / cat_id
    mix_dir = cat_dir / "mixamo"
    mix_dir.mkdir(parents=True, exist_ok=True)
    master = cat_dir / f"{cap}.blend"
    pack_out = mix_dir / f"{cap}_Mixamo_Pack.blend"
    glb_out = mix_dir / f"{cat_id}_mixamo.glb"

    bpy.ops.wm.open_mainfile(filepath=str(master))
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")

    if not only_export:
        acts = append_mixamo_actions(POBO_PACK)
        default = next(a for a in acts if a.name == DEFAULT_ACTION)
        ad = arm.animation_data or arm.animation_data_create()
        ad.action = default
        if ad.action_slot is None and getattr(default, "slots", None):
            ad.action_slot = default.slots[0]
        sc = bpy.context.scene
        sc.frame_start = 1
        sc.frame_end = DEFAULT_END_FRAME
        bpy.ops.wm.save_as_mainfile(filepath=str(pack_out), compress=True)
        log(cat_id, "pack saved", pack_out.name, round(pack_out.stat().st_size / 1e6, 2), "MB",
            "actions", len(bpy.data.actions), "elapsed", round(time.time() - t0, 1))

    if not skip_export:
        if only_export:
            bpy.ops.wm.open_mainfile(filepath=str(pack_out))
        export_viewer_glb_inmemory(glb_out)
        log(cat_id, "glb exported", glb_out.name, round(glb_out.stat().st_size / 1e6, 2), "MB",
            "elapsed", round(time.time() - t0, 1))
    return {"cat": cat_id, "pack": str(pack_out), "glb": str(glb_out),
            "pack_mb": round(pack_out.stat().st_size / 1e6, 2),
            "glb_mb": round(glb_out.stat().st_size / 1e6, 2)}


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    skip_export = "--skip-export" in argv
    only_export = "--only-export" in argv
    cats = ALL_CATS
    cats = [c for c in cats if c != "pobo"]  # pobo sudah dibangun dengan retarget penuh
    if "--cats" in argv:
        idx = argv.index("--cats")
        if idx + 1 < len(argv):
            cats = [c.strip().lower() for c in argv[idx + 1].split(",") if c.strip()]

    results = []
    t_all = time.time()
    for c in cats:
        try:
            r = build_cat(c, skip_export=skip_export, only_export=only_export)
            results.append(r)
        except Exception as e:
            import traceback
            traceback.print_exc()
            log("FAILED", c, type(e).__name__, e)
            results.append({"cat": c, "error": f"{type(e).__name__}: {e}"})
    log("DONE", json.dumps(results), "total_s", round(time.time() - t_all, 1))


if __name__ == "__main__":
    main()
