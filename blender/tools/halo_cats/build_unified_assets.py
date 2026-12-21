"""Build unified 1-.blend + shared multi-clip .fbx bundles for all 11 Halo cats and Naoki.

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P blender/tools/halo_cats/build_unified_assets.py -- [--cats all] [--skip-fbx] [--skip-blends]

Outputs:
  1. `shared/animations/halo_animations_all.fbx` — 305 Halo 54-bone clips in 1 FBX
     (276 lama + 28 Hewan-CC0 + AN_Popo_Halo_Loop ikut kebawa dari pack).
  2. `C:/Users/.../scratch/halo_276_clips.glb` (or `--halo-glb PATH`) — baked 276-clip
     54-bone animation GLB ready to embed into each `<cat>_showcase.glb`.
  3. Updated master `.blend` files (`blender/characters/<id>/<Nama>.blend`):
     - All 11 Halo cats carry the complete 276 Halo Actions (`use_fake_user=True`).
     - `Naoki.blend` carries the full Naoki Actions (`78` Halo/Expressive + `100` K200
       + `70` Mesh2Motion + `39` Mixamo + `10` ActorCore + `30` AN_Mixamo).
  4. `shared/animations/naoki_animations_all.fbx` — 297 Naoki clips (plus optional `30` AN_Mixamo) in 1 FBX.
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
BLENDER_ROOT = THIS_DIR.parents[1]
REPO_ROOT = BLENDER_ROOT.parent
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

from dialog_acting import EXTREME_EMOTIONS  # noqa: E402

ALL_HALO_CATS = [
    "popo",
    "bambang",
    "belang",
    "bobol",
    "cupi",
    "ido",
    "ireng",
    "pobi",
    "pobo",
    "poncat",
    "pontu",
]


def _fcurves_of(act):
    for layer in getattr(act, "layers", ()):
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    yield fc


def _action_end_frame(act) -> float:
    lo, hi = act.frame_range
    if hi > 1.0:
        return float(hi)
    max_x = 2.0
    for fc in _fcurves_of(act):
        for kp in fc.keyframe_points:
            if kp.co.x > max_x:
                max_x = kp.co.x
    return float(max_x)


def _import_glb_actions(glb_path: Path, target_arm, name_filter=None) -> dict[str, tuple]:
    """Import an armature GLB, bind imported Actions onto `target_arm`, remove temp objects."""
    before_objs = set(bpy.data.objects)
    before_acts = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=str(glb_path))
    new_objs = [o for o in bpy.data.objects if o not in before_objs]
    new_acts = [a for a in bpy.data.actions if a not in before_acts]

    kept = {}
    for act in new_acts:
        if name_filter and not name_filter(act.name):
            bpy.data.actions.remove(act)
            continue
        # Ensure slot points to ARMATURE datablock compatibility
        if hasattr(act, "slots") and act.slots:
            for slot in act.slots:
                if slot.target_id_type != "OBJECT":
                    slot.target_id_type = "OBJECT"
        act.use_fake_user = True
        length = max(2, round(_action_end_frame(act)))
        kept[act.name] = (act, length)

    for obj in new_objs:
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    return kept


def _append_actions(blend_path: Path, predicate) -> dict[str, tuple]:
    """Append matching Actions from another .blend without importing extra objects."""
    before_acts = {a.name for a in bpy.data.actions}
    wanted_names = []
    with bpy.data.libraries.load(str(blend_path), link=False) as (src, dst):
        wanted_names = [name for name in src.actions if predicate(name) and name not in before_acts]
        dst.actions = list(wanted_names)
    out = {}
    for name in wanted_names:
        act = bpy.data.actions.get(name)
        if act is not None:
            act.use_fake_user = True
            out[name] = (act, max(2, round(_action_end_frame(act))))
    return out


def _split_extreme_actions(arm) -> dict[str, tuple]:
    """Split Ekspresi_Ekstrem_popo into 5 standalone 54-frame EX_<mood> Actions if absent."""
    out = {}
    ex_blend = BLENDER_ROOT / "scenes" / "ekspresi-ekstrem" / "Ekspresi_Ekstrem.blend"
    missing = [f"EX_{m}" for m in EXTREME_EMOTIONS if bpy.data.actions.get(f"EX_{m}") is None]
    if not missing:
        for m in EXTREME_EMOTIONS:
            aname = f"EX_{m}"
            act = bpy.data.actions[aname]
            act.use_fake_user = True
            out[aname] = (act, 54)
        return out

    with bpy.data.libraries.load(str(ex_blend), link=False) as (src, dst):
        dst.actions = ["Ekspresi_Ekstrem_popo"]
    ex_src = bpy.data.actions["Ekspresi_Ekstrem_popo"]
    ex_fcurves = list(_fcurves_of(ex_src))

    for idx, mood in enumerate(EXTREME_EMOTIONS):
        aname = f"EX_{mood}"
        if bpy.data.actions.get(aname) is not None:
            act = bpy.data.actions[aname]
            act.use_fake_user = True
            out[aname] = (act, 54)
            continue
        f0 = idx * 54 + 1
        act = bpy.data.actions.new(aname)
        if not arm.animation_data:
            arm.animation_data_create()
        arm.animation_data.action = act
        for fc in ex_fcurves:
            if not fc.data_path.startswith('pose.bones["') or fc.data_path.endswith('"]'):
                continue
            nfc = act.fcurve_ensure_for_datablock(arm, fc.data_path, index=fc.array_index)
            nfc.keyframe_points.add(54)
            for k in range(54):
                kp = nfc.keyframe_points[k]
                kp.co = (k + 1, fc.evaluate(f0 + k))
                kp.interpolation = "LINEAR"
            nfc.update()
        act.use_fake_user = True
        out[aname] = (act, 54)

    bpy.data.actions.remove(ex_src)
    return out


def _push_nla_tracks(arm, action_map: dict[str, tuple]):
    """Replace all NLA tracks on `arm` cleanly with one NLA track per Action."""
    ad = arm.animation_data or arm.animation_data_create()
    ad.action = None
    ad.use_nla = True
    for tr in list(ad.nla_tracks):
        ad.nla_tracks.remove(tr)

    for aname, (act, length) in action_map.items():
        act.use_frame_range = True
        act.frame_start = 1.0
        act.frame_end = float(length)
        act.use_fake_user = True
        tr = ad.nla_tracks.new()
        tr.name = aname
        strip = tr.strips.new(aname, 1, act)
        strip.action_frame_start = 1.0
        strip.action_frame_end = float(length)
        if hasattr(act, "slots") and act.slots:
            strip.action_slot = act.slots[0]


def _prepare_armature_only_export(arm):
    """Remove all non-armature objects & normalize `arm` transform for pure skeleton export."""
    for obj in list(bpy.data.objects):
        if obj is not arm:
            bpy.data.objects.remove(obj, do_unlink=True)
    arm.parent = None
    arm.scale = (1.0, 1.0, 1.0)
    arm.location = (0.0, 0.0, 0.0)
    arm.rotation_euler = (0.0, 0.0, 0.0)
    bpy.context.view_layer.update()
    bpy.context.view_layer.objects.active = arm
    if bpy.context.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.data.objects:
        o.select_set(False)
    arm.select_set(True)


def _export_fbx_and_glb(arm, action_map: dict[str, tuple], fbx_out: Path | None, glb_out: Path | None):
    _prepare_armature_only_export(arm)
    for act in list(bpy.data.actions):
        if act.name not in action_map:
            bpy.data.actions.remove(act)
    _push_nla_tracks(arm, action_map)

    if glb_out is not None:
        glb_out.parent.mkdir(parents=True, exist_ok=True)
        t0 = time.time()
        bpy.ops.export_scene.gltf(
            filepath=str(glb_out),
            export_format="GLB",
            use_selection=True,
            export_animations=True,
            export_animation_mode="NLA_TRACKS",
            export_force_sampling=True,
            export_frame_step=2,
            export_optimize_animation_size=True,
            export_yup=True,
        )
        print(f"[bundle-glb] Exported {len(action_map)} clips -> {glb_out} ({glb_out.stat().st_size / 1024 / 1024:.2f} MB) in {time.time() - t0:.1f}s", flush=True)

    if fbx_out is not None:
        fbx_out.parent.mkdir(parents=True, exist_ok=True)
        t0 = time.time()
        bpy.ops.export_scene.fbx(
            filepath=str(fbx_out),
            use_selection=True,
            object_types={"ARMATURE"},
            bake_anim=True,
            bake_anim_use_all_bones=True,
            bake_anim_use_nla_strips=True,
            bake_anim_use_all_actions=False,
            bake_anim_force_startend_keying=True,
            bake_anim_step=2.0,
            bake_anim_simplify_factor=0.25,
            add_leaf_bones=False,
            use_armature_deform_only=False,
        )
        print(f"[bundle-fbx] Exported {len(action_map)} clips -> {fbx_out} ({fbx_out.stat().st_size / 1024 / 1024:.2f} MB) in {time.time() - t0:.1f}s", flush=True)


def build_halo_master_and_bundles(halo_glb_out: Path | None, save_blends: bool, cats: list[str], export_fbx: bool):
    popo_blend = BLENDER_ROOT / "characters" / "popo" / "Popo.blend"
    bpy.ops.wm.open_mainfile(filepath=str(popo_blend))
    arm = bpy.data.objects["ARM_Popo"]

    ido_meta = json.loads((BLENDER_ROOT / "characters" / "ido" / "gerak.json").read_text(encoding="utf-8"))
    k200_meta = json.loads((REPO_ROOT / "project" / "showcase" / "animations" / "katalog200_manifest.json").read_text(encoding="utf-8"))["characters"]["popo"]
    pobo_mix_blend = BLENDER_ROOT / "characters" / "pobo" / "mixamo" / "Pobo_Mixamo_Pack.blend"
    m2m_popo_glb = REPO_ROOT / "project" / "showcase" / "animations" / "mesh2motion_popo.glb"

    actions_276: dict[str, tuple] = {}
    # 1. 71 Halo actions
    for ent in ido_meta["actions"]:
        act = bpy.data.actions.get(ent["action"])
        assert act is not None, f"Missing {ent['action']} in Popo.blend"
        act.use_fake_user = True
        actions_276[ent["action"]] = (act, int(ent["length"]))

    # 2. 5 Extreme actions
    actions_276.update(_split_extreme_actions(arm))

    # 3. 150 Katalog200 Popo actions (A+C+D) already in Popo.blend (with manifest lengths)
    k200_len_map = {c["action"]: max(2, int(c.get("frames") or round(_action_end_frame(bpy.data.actions[c["action"]]))))
                    for c in k200_meta["clips"] if bpy.data.actions.get(c["action"]) is not None}
    for aname, length in k200_len_map.items():
        act = bpy.data.actions[aname]
        act.use_fake_user = True
        actions_276[aname] = (act, length)

    # 4. 30 Mixamo Halo actions from Pobo_Mixamo_Pack.blend
    for aname, item in _append_actions(pobo_mix_blend, lambda n: n.startswith("AN_Mixamo_")).items():
        actions_276[aname] = item
    for act in bpy.data.actions:
        if act.name.startswith("AN_Mixamo_") and act.name not in actions_276:
            act.use_fake_user = True
            actions_276[act.name] = (act, max(2, round(_action_end_frame(act))))

    # 5. 20 Mesh2Motion Popo actions
    m2m_existing = {a.name: (a, max(2, round(_action_end_frame(a)))) for a in bpy.data.actions if a.name.startswith("M2M_")}
    if len(m2m_existing) < 20:
        m2m_existing.update(_import_glb_actions(m2m_popo_glb, arm, lambda n: n.startswith("M2M_")))
    actions_276.update(m2m_existing)

    # 6. 28 gerak hewan-cc0 Popo (10 kucing CC0 + 8 rubah + 10 kaiju/naga) + Halo_Loop.
    #    4 latihan `gerak-kucing` asli sudah ada di dalam 276, jadi net +29.
    #    Idempoten: action yang sudah ada di Popo.blend cukup dikumpulkan ulang.
    hewan_pack = BLENDER_ROOT / "characters" / "popo" / "hewan-cc0" / "Popo_Hewan_CC0.blend"
    hewan_dir = BLENDER_ROOT / "characters" / "popo" / "hewan-cc0"
    if hewan_pack.exists() and (hewan_dir / "gallery.json").exists():
        _append_actions(hewan_pack, lambda n: n.startswith("AN_Popo_"))
        hewan_gallery = json.loads((hewan_dir / "gallery.json").read_text(encoding="utf-8"))["clips"]
        wanted_hewan = [c["action"] for c in hewan_gallery] + ["AN_Popo_Halo_Loop"]
        for aname in wanted_hewan:
            act = bpy.data.actions.get(aname)
            if act is not None and aname not in actions_276:
                act.use_fake_user = True
                actions_276[aname] = (act, max(2, round(_action_end_frame(act))))
    else:
        print("[halo-276] pack hewan-cc0 tidak ditemukan, lewati langkah 6", flush=True)

    assert len(actions_276) == 305, f"Expected 305 Halo actions, got {len(actions_276)}"
    print(f"[halo-276] Assembled {len(actions_276)} actions on Popo.blend", flush=True)

    # Save master Popo.blend cleanly with all 276 actions marked fake_user (rest frame 1, active action intact)
    if save_blends and "popo" in cats:
        for _, (act, _) in actions_276.items():
            act.use_fake_user = True
        bpy.ops.wm.save_as_mainfile(filepath=str(popo_blend), compress=True, relative_remap=False)
        print(f"[save-blend] Updated {popo_blend} ({len(actions_276)} actions)", flush=True)

    # Export shared Halo FBX & GLB clip bundle from normalized ARM_Popo
    fbx_out = (REPO_ROOT / "project" / "showcase" / "animations" / "halo_animations_all.fbx") if export_fbx else None
    if fbx_out is not None or halo_glb_out is not None:
        _export_fbx_and_glb(arm, actions_276, fbx_out, halo_glb_out)

    # Propagate all 276 actions into the remaining 10 Halo cat master `.blend` files
    if save_blends:
        wanted_names = sorted(actions_276.keys())
        for cid in cats:
            if cid == "popo":
                continue
            cap = cid.capitalize()
            cpath = BLENDER_ROOT / "characters" / cid / f"{cap}.blend"
            bpy.ops.wm.open_mainfile(filepath=str(cpath))
            existing = {a.name for a in bpy.data.actions}
            missing = [n for n in wanted_names if n not in existing]
            if missing:
                with bpy.data.libraries.load(str(popo_blend), link=False) as (src, dst):
                    dst.actions = [n for n in missing if n in src.actions]
            count_matched = 0
            for n in wanted_names:
                act = bpy.data.actions.get(n)
                if act is not None:
                    act.use_fake_user = True
                    count_matched += 1
            bpy.ops.wm.save_as_mainfile(filepath=str(cpath), compress=True, relative_remap=False)
            print(f"[save-blend] Updated {cpath.name} ({count_matched}/276 actions)", flush=True)


def build_naoki_master_and_fbx(naoki_skel_glb: Path | None, save_blend: bool, export_fbx: bool):
    naoki_blend = BLENDER_ROOT / "characters" / "naoki" / "Naoki.blend"
    bpy.ops.wm.open_mainfile(filepath=str(naoki_blend))
    arm = bpy.data.objects["ARM_Naoki"]

    naoki_actions: dict[str, tuple] = {}
    # 1. Existing 100 K200_* actions + AN_Naoki_Halo_Loop in Naoki.blend
    k200_naoki = json.loads((REPO_ROOT / "project" / "showcase" / "animations" / "katalog200_manifest.json").read_text(encoding="utf-8"))["characters"]["naoki"]
    for c in k200_naoki["clips"]:
        act = bpy.data.actions.get(c["action"])
        if act is not None:
            act.use_fake_user = True
            naoki_actions[c["action"]] = (act, max(2, round(_action_end_frame(act))))

    # 2. 77 non-empty skeletal clips from naoki_final_skel.glb (71 AN_Popo retargets + 5 EX_* + AN_Naoki_Expressive_192f)
    if naoki_skel_glb and naoki_skel_glb.exists():
        imported = _import_glb_actions(naoki_skel_glb, arm, lambda n: n != "Mulut • senyum dan tawaAction")
        for n, item in imported.items():
            naoki_actions[n] = item
    else:
        # Tanpa GLB skel (mis. rebuild FBX saja): ambil action yang sudah ada di Naoki.blend.
        for act in bpy.data.actions:
            n = act.name
            if n == "AN_Naoki_Halo_Loop":
                continue
            if n.startswith(("AN_Popo_", "AN_Naoki_Expressive_", "EX_")):
                act.use_fake_user = True
                naoki_actions[n] = (act, max(2, round(_action_end_frame(act))))
    # Also ensure Mulut action exists or count 78 -> check if already present in Naoki.blend
    if bpy.data.actions.get("Mulut • senyum dan tawaAction"):
        ma = bpy.data.actions["Mulut • senyum dan tawaAction"]
        ma.use_fake_user = True
        naoki_actions[ma.name] = (ma, max(2, round(_action_end_frame(ma))))

    # 3. 70 Mesh2Motion + 39 Mixamo + 10 ActorCore + klip Meshy AI (3)
    for glb_rel, pref in [
        ("project/showcase/animations/mesh2motion_naoki.glb", "M2M_"),
        ("project/showcase/animations/mixamo_naoki.glb", "MIX_"),
        ("project/showcase/animations/actorcore_naoki.glb", "AC_"),
        ("shared/archive/animations/meshy_naoki.glb", "MESHY_"),
    ]:
        existing = {a.name: (a, max(2, round(_action_end_frame(a)))) for a in bpy.data.actions if a.name.startswith(pref)}
        if not existing:
            existing = _import_glb_actions(REPO_ROOT / glb_rel, arm, lambda n, p=pref: n.startswith(p))
        naoki_actions.update(existing)

    # 4. Also keep 30 AN_Mixamo_* from Naoki_Mixamo_Pack.blend so Naoki.blend has every clip
    naoki_mix_pack = BLENDER_ROOT / "characters" / "naoki" / "mixamo" / "Naoki_Mixamo_Pack.blend"
    mix30 = {a.name: (a, max(2, round(_action_end_frame(a)))) for a in bpy.data.actions if a.name.startswith("AN_Mixamo_")}
    if len(mix30) < 30 and naoki_mix_pack.exists():
        mix30.update(_append_actions(naoki_mix_pack, lambda n: n.startswith("AN_Mixamo_")))

    if save_blend:
        for _, (act, _) in list(naoki_actions.items()) + list(mix30.items()):
            act.use_fake_user = True
        bpy.ops.wm.save_as_mainfile(filepath=str(naoki_blend), compress=True, relative_remap=False)
        print(f"[save-blend] Updated {naoki_blend} ({len(naoki_actions)} + {len(mix30)} AN_Mixamo actions)", flush=True)

    # Export shared Naoki FBX with skeletal actions (including 297+ clips; omit morph-only Mulut action if empty)
    if export_fbx:
        fbx_actions = {k: v for k, v in naoki_actions.items() if k != "Mulut • senyum dan tawaAction"}
        fbx_actions.update(mix30)
        _export_fbx_and_glb(arm, fbx_actions, REPO_ROOT / "project" / "showcase" / "animations" / "naoki_animations_all.fbx", None)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    arg = lambda k, d=None: argv[argv.index(k) + 1] if k in argv and argv.index(k) + 1 < len(argv) else d

    raw_cats = arg("--cats", "all")
    cats = list(ALL_HALO_CATS) if raw_cats == "all" else [c.strip().lower() for c in raw_cats.split(",") if c.strip()]
    halo_glb_out = Path(arg("--halo-glb")) if "--halo-glb" in argv else None
    naoki_skel_glb = Path(arg("--naoki-skel")) if "--naoki-skel" in argv else None
    save_blends = "--skip-blends" not in argv
    export_fbx = "--skip-fbx" not in argv

    if "--naoki-only" not in argv:
        build_halo_master_and_bundles(halo_glb_out, save_blends, cats, export_fbx)
    if "--halo-only" not in argv:
        build_naoki_master_and_fbx(naoki_skel_glb, save_blends, export_fbx)


if __name__ == "__main__":
    main()
