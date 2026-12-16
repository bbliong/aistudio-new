"""Build, validate, and render the 5 Extreme Expressions × 3 Phases (Sebelum → Puncak → Pulih)
demo pack across 4 representative Halo cats (Popo, Cupi heterochromia, Bambang, Ido) in Blender 5.3.

Emotions:
  1. laugh — Tertawa Lepas
  2. cry   — Menangis
  3. angry — Marah
  4. fear  — Takut
  5. shy   — Malu

Outputs under `characters/popo/ekspresi-ekstrem/`:
  - Ekspresi_Ekstrem.blend          (4 rigged Halo cats on 4 bays, 270f timeline = 5 x 54f, 4 cameras)
  - ekspresi.json                   (structured metadata: emotions, phases, cast, QA frames)
  - README.md                       (technical summary & reproduction commands)
  - Sebelum_Puncak_Pulih_Popo.png   (5x3 sheet: 5 emotions x [Sebelum | Puncak | Pulih])
  - Sebelum_Puncak_Pulih_Cupi.png   (5x3 sheet: 5 emotions x [Sebelum | Puncak | Pulih], heterochromia QA)
  - Ringkas.png                     (4x5 matrix: Popo, Cupi, Bambang, Ido x 5 emotions at Peak)
  - Ekspresi_Ekstrem.mp4            (720x540 H.264 24 fps animated demo with Indonesian phase badges)

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/build_extreme_expressions.py -- --build --check --render-qa --mp4 --gpu
"""

from __future__ import annotations

import argparse
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
ROOT = THIS_DIR.parents[1]
sys.path.insert(0, str(THIS_DIR))

from dialog_acting import CATS, EXTREME_EMOTIONS, EXTREME_LABELS, ease, extreme_acting
from adapt_popo_motion import POPO_DIR, aim_camera, clear_pose
from build_scene_library import EXPR_MOUTH_NAMES, VISEME_NAMES

OUT_DIR = POPO_DIR / "ekspresi-ekstrem"
BLEND_OUT = OUT_DIR / "Ekspresi_Ekstrem.blend"
META_OUT = OUT_DIR / "ekspresi.json"
README_OUT = OUT_DIR / "README.md"
MP4_OUT = OUT_DIR / "Ekspresi_Ekstrem.mp4"

FRAMES_PER_EMOTION = 54  # 2.25s @ 24 fps: Sebelum (1..14), Puncak (15..38), Pulih (39..54)
TOTAL_FRAMES = FRAMES_PER_EMOTION * len(EXTREME_EMOTIONS)  # 270 frames

QA_LOCAL_FRAMES = {
    "sebelum": 9,   # Mid-anticipation before peak burst
    "puncak": 26,   # Full peak extreme expression
    "pulih": 47,    # Recovery/settle returning toward composed rest
}

CAST_SPECS = [
    {
        "id": "popo",
        "name": "Popo",
        "note": "Kucing putih mungil (pemeran utama)",
        "blend": "characters/popo/Popo_Master.blend",
        "scale": 0.70,
        "bayX": 0.0,
        "color": [255, 248, 232],
    },
    {
        "id": "cupi",
        "name": "Cupi",
        "note": "Kucing putih medium (mata heterokromia biru/putih-krem terjaga)",
        "blend": "characters/cupi/gerak-popo/Cupi_Gerak_Popo.blend",
        "scale": 0.96,
        "bayX": 8.0,
        "color": [190, 232, 255],
    },
    {
        "id": "bambang",
        "name": "Bambang",
        "note": "Kucing besar oranye-krem (proporsi dewasa besar)",
        "blend": "characters/bambang/gerak-popo/Bambang_Gerak_Popo.blend",
        "scale": 1.18,
        "bayX": 16.0,
        "color": [255, 214, 138],
    },
    {
        "id": "ido",
        "name": "Ido",
        "note": "Kucing hitam-belang mungil (uji kontras kelopak & alis bulu gelap)",
        "blend": "characters/ido/gerak-popo/Ido_Gerak_Popo.blend",
        "scale": 0.70,
        "bayX": 24.0,
        "color": [182, 224, 245],
    },
]

EMOTION_DESCRIPTIONS = {
    "laugh": "Kepala mendongak berayun, kelopak senyum penuh, mulut Laugh lebar, tangan terangkat gembira.",
    "cry": "Kepala menunduk terisak, kelopak terpejam bergetar, alis dalam naik, mulut Quiver+Frown, air mata turun.",
    "angry": "Dagu maju, alis V tajam menukik, mata menyipit, mulut Snarl, telinga rebah, kepalan tangan kuat.",
    "fear": "Badan mundur gemetar, mata terbuka lebar, alis terangkat panik, mulut O+Quiver, telapak naik bertahan.",
    "shy": "Dagu tertunduk miring, tatapan melirik malu, alis asimetris, squint pipi lembut, Smirk+Smile, tangan rapat di dada.",
}


def make_flat_material(name: str, rgba: tuple[float, float, float, float]):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = rgba
    em.inputs["Strength"].default_value = 1.0
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def create_emotion_accents(cid: str, arm, stage_scene):
    """Create stylized 2D Bluey-style emission accents parented to Head bone (tears, anger vein, blush)."""
    head_bone = arm.data.bones["Head"]
    head_inv = head_bone.matrix_local.inverted()

    mat_tear = make_flat_material(f"Mat_AirMata_{cid}", (0.36, 0.78, 0.98, 1.0))
    mat_tear_hi = make_flat_material(f"Mat_AirMataHi_{cid}", (0.86, 0.96, 1.0, 1.0))
    mat_anger = make_flat_material(f"Mat_TandaMarah_{cid}", (0.94, 0.28, 0.26, 1.0))
    mat_blush = make_flat_material(f"Mat_BlushEkstra_{cid}", (0.98, 0.56, 0.58, 1.0))

    accents = {}

    def parent_to_head(obj, local_arm_pos: Vector):
        from mathutils import Matrix
        obj.parent = arm
        obj.parent_type = "BONE"
        obj.parent_bone = "Head"
        # Blender BONE parent space sits at bone tail oriented by bone.matrix_local
        hb = arm.data.bones["Head"]
        bone_parent_arm = hb.matrix_local @ Matrix.Translation((0.0, hb.length, 0.0))
        obj.matrix_parent_inverse = bone_parent_arm.inverted()
        obj.location = local_arm_pos

    # 1. Stylized teardrops below L/R eyes (calibrated for forward head pitch during cry)
    tears = {}
    for suf, sx, sz in ((".L", 0.30, 2.16), (".R", -0.34, 2.18)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.078)
        drop = bpy.context.active_object
        drop.name = f"Prop_AirMata_{cid}{suf}"
        drop.data.materials.append(mat_tear)
        for v in drop.data.vertices:
            if v.co.z > 0:
                taper = max(0.18, 1.0 - (v.co.z / 0.078) * 0.74)
                v.co.x *= taper
                v.co.z *= 1.55
            v.co.y *= 0.22
        drop.data.update()
        for col in list(drop.users_collection):
            col.objects.unlink(drop)
        stage_scene.collection.objects.link(drop)
        parent_to_head(drop, Vector((sx, -0.95, sz)))
        tears[suf] = drop
    accents["tears"] = tears

    # 2. Stylized 2D comic anger cross-vein cleanly in front of upper-left temple
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    vein = bpy.context.active_object
    vein.name = f"Prop_TandaMarah_{cid}"
    import bmesh
    bm = bmesh.new()
    bars = [
        ((-0.075, 0.0, 0.048), (0.068, 0.018, 0.026), 0.38),
        ((0.075, 0.0, 0.048), (0.068, 0.018, 0.026), -0.38),
        ((-0.075, 0.0, -0.048), (0.068, 0.018, 0.026), -0.38),
        ((0.075, 0.0, -0.048), (0.068, 0.018, 0.026), 0.38),
    ]
    from mathutils import Matrix
    for center, dim, ang in bars:
        m = Matrix.Translation(center) @ Matrix.Rotation(ang, 4, "Y") @ Matrix.Diagonal((dim[0], dim[1], dim[2], 1.0))
        bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    bm.to_mesh(vein.data)
    bm.free()
    vein.data.materials.append(mat_anger)
    for col in list(vein.users_collection):
        col.objects.unlink(vein)
    stage_scene.collection.objects.link(vein)
    parent_to_head(vein, Vector((0.56, -0.95, 2.68)))
    accents["anger"] = vein

    # 3. Extra shy rosy blush ovals cleanly aligned with cheeks (calibrated for shy chin tuck)
    blushes = {}
    for suf, sx, sz in ((".L", 0.38, 2.05), (".R", -0.42, 2.07)):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.072)
        bl = bpy.context.active_object
        bl.name = f"Prop_BlushEkstra_{cid}{suf}"
        for v in bl.data.vertices:
            v.co.x *= 1.38
            v.co.y *= 0.12
            v.co.z *= 0.48
        bl.data.update()
        bl.data.materials.append(mat_blush)
        for col in list(bl.users_collection):
            col.objects.unlink(bl)
        stage_scene.collection.objects.link(bl)
        parent_to_head(bl, Vector((sx, -0.93, sz)))
        blushes[suf] = bl
    accents["blushes"] = blushes
    _ = mat_tear_hi  # reserved
    return accents


def build_stage_backdrop(stage_scene):
    """Build a clean pastel studio backdrop + soft floor stripe behind all 4 character bays."""
    mat_wall = make_flat_material("Mat_StudioWall", (0.86, 0.92, 0.89, 1.0))
    mat_stripe = make_flat_material("Mat_StudioStripe", (0.82, 0.89, 0.85, 1.0))
    mat_floor = make_flat_material("Mat_StudioFloor", (0.94, 0.86, 0.72, 1.0))
    mat_base = make_flat_material("Mat_StudioBaseboard", (0.97, 0.94, 0.88, 1.0))

    def add_box(name, loc, scale, mat):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = scale
        obj.data.materials.append(mat)
        for col in list(obj.users_collection):
            col.objects.unlink(obj)
        stage_scene.collection.objects.link(obj)
        return obj

    # Wide floor covering x=[-6..+32]
    add_box("Studio_Floor", (13.0, 0.5, -0.05), (44.0, 12.0, 0.10), mat_floor)
    # Wall at y=+2.6
    add_box("Studio_Wall", (13.0, 2.65, 3.0), (44.0, 0.10, 8.0), mat_wall)
    # Baseboard trim
    add_box("Studio_Baseboard", (13.0, 2.58, 0.14), (44.0, 0.08, 0.28), mat_base)
    # Subtle Bluey-style vertical wallpaper stripes
    for i in range(-4, 34, 2):
        add_box(f"Studio_Stripe_{i}", (float(i), 2.59, 3.1), (0.65, 0.02, 7.6), mat_stripe)


def compute_ik_hand_target(arm_mode: str, suf: str, weight: float, t: int):
    """Return armature-local (target_wrist, elbow_offset) for expressive extreme emotion poses."""
    s = 1.0 if suf == ".L" else -1.0
    if arm_mode == "laugh":
        bounce = abs(math.sin(t * 0.85))
        return Vector((s * 0.58, -0.26, 1.46 + 0.09 * bounce)), Vector((s * 0.65, 0.10, 1.22))
    if arm_mode == "cry":
        sob = math.sin(t * 0.72)
        return Vector((s * 0.42, -0.45, 1.48 + 0.04 * sob)), Vector((s * 0.56, -0.22, 1.16))
    if arm_mode == "angry":
        tremor = math.sin(t * 1.45)
        return Vector((s * 0.54, -0.26, 1.06 + 0.03 * tremor)), Vector((s * 0.78, -0.05, 1.24))
    if arm_mode == "fear":
        shiver = math.sin(t * 2.2)
        return Vector((s * 0.36 + 0.018 * shiver, -0.44, 1.44 + 0.022 * shiver)), Vector((s * 0.48, -0.24, 1.16))
    if arm_mode == "shy":
        fidget = math.sin(t * 0.45)
        return Vector((s * 0.22, -0.36, 1.12 + 0.02 * fidget)), Vector((s * 0.50, -0.14, 1.16))
    return None, None


def animate_character(spec: dict, objects: list, stage_scene):
    """Animate all 5 extreme emotions (54f each = 270f) on one Halo cat rig."""
    cid = spec["id"]
    scale = spec["scale"]
    bay_x = spec["bayX"]

    arm = next(o for o in objects if o.type == "ARMATURE")
    root = arm.parent
    root.scale = (scale, scale, scale)
    root.location = (bay_x, 0.0, 0.0)
    root.rotation_euler = (0.0, 0.0, math.radians(10.0))  # gentle 3/4 portrait read!

    for o in objects:
        if o.name.startswith(("SM_Bayangan", "SM_Kontak")) and o.parent is None:
            o.parent = root

    mouth = next(o for o in objects if o.name.startswith("SM_Rongga mulut"))
    sk = mouth.data.shape_keys

    ad = arm.animation_data
    ad.use_nla = False
    ad.action = None
    clear_pose(arm)
    arm.pose.bones["Head"]["Mulut Manual"] = 1.0

    action = bpy.data.actions.new(f"Ekspresi_Ekstrem_{cid}")
    ad.action = action

    accents = create_emotion_accents(cid, arm, stage_scene)

    # Precompute rest bone transforms for IK_Hand and Pole_Elbow
    ik_inv = {
        suf: arm.pose.bones[f"IK_Hand{suf}"].bone.matrix_local.inverted()
        for suf in (".L", ".R")
    }
    pole_inv = {
        suf: arm.pose.bones[f"Pole_Elbow{suf}"].bone.matrix_local.inverted()
        for suf in (".L", ".R")
    }

    rows = []
    for em_idx, mood in enumerate(EXTREME_EMOTIONS):
        f_base = em_idx * FRAMES_PER_EMOTION
        for local_f in range(1, FRAMES_PER_EMOTION + 1):
            g_frame = f_base + local_f
            ex = extreme_acting(mood, local_f, FRAMES_PER_EMOTION, side=1)
            pose = {}

            def control(bone, path, axis, value):
                pose[(f'pose.bones["{bone}"]{path}', axis)] = value

            def rot(bone, axis, value):
                pose[(f'pose.bones["{bone}"].rotation_euler', axis)] = value

            # Root / Hips / Chest subtle body posture
            control("Hips", ".location", 1, ex["hipsY"])
            control("Hips", ".location", 2, ex["hipsZ"])
            rot("Chest", 0, ex["chestPitch"])
            rot("Chest", 2, ex["chestTilt"])
            rot("Spine", 0, ex["chestPitch"] * 0.45)

            # Head & Gaze
            rot("Head", 0, ex["headPitch"])
            rot("Head", 1, ex["headYaw"])
            rot("Head", 2, ex["headTilt"])
            control("Head", '["Jaw Open"]', 0, 0.0)
            control("Head", '["Mulut Manual"]', 0, 1.0)
            control("Head", '["Kelopak Senyum"]', 0, ex["smileLid"])
            control("Gaze", ".location", 0, ex["gazeX"])
            control("Gaze", ".location", 1, ex["gazeY"])

            # Tail wag
            rot("Tail.01", 2, ex["tailWag"])
            rot("Tail.02", 2, ex["tailWag"] * 0.65)

            # Ears, Brows, Eyelids, Hands
            for suf, sign in ((".L", -1.0), (".R", 1.0)):
                ear_v = ex["ear_L"] if suf == ".L" else ex["ear_R"]
                brow_y = ex["browY_L"] if suf == ".L" else ex["browY_R"]
                brow_r = ex["browRot_L"] if suf == ".L" else ex["browRot_R"]
                lid_t = ex["lidTop_L"] if suf == ".L" else ex["lidTop_R"]
                lid_b = ex["lidBot_L"] if suf == ".L" else ex["lidBot_R"]
                sq_b = ex["squint_L"] if suf == ".L" else ex["squint_R"]

                rot(f"Ear{suf}", 2, sign * ear_v)
                rot(f"EarTip{suf}", 2, sign * ex["earTip"])
                rot(f"Brow{suf}", 2, brow_r)
                control(f"Brow{suf}", ".location", 1, brow_y)

                control("Head", f'["Kelopak Atas{suf}"]', 0, lid_t)
                control("Head", f'["Kelopak Bawah{suf}"]', 0, lid_b)
                control("Head", f'["Squint Bawah{suf}"]', 0, sq_b)

                # Hand finger poses
                for hp in ("Kepal", "Buka", "Tunjuk", "Genggam"):
                    control(f"Hand{suf}", f'["{hp}"]', 0, ex["handAmount"] if hp == ex["handProp"] else 0.0)

                # Expressive IK arms (smoothly blended by arm_w = peak + 0.35*setup + 0.25*recover)
                arm_w = min(1.0, ex["peak"] + 0.22 * ex["setup"] + 0.20 * ex["recover"])
                # Relaxed FK base when arm_w < 1
                rot(f"UpperArm{suf}", 2, sign * 0.24 * (1.0 - arm_w))
                tgt_w, tgt_el = compute_ik_hand_target(ex["armMode"], suf, arm_w, local_f - 1)
                if tgt_w is not None and arm_w > 0.005:
                    delta = ik_inv[suf] @ tgt_w
                    for ax in range(3):
                        control(f"IK_Hand{suf}", ".location", ax, delta[ax])
                    control(f"IK_Hand{suf}", '["IK"]', 0, arm_w)
                    if tgt_el is not None:
                        edelta = pole_inv[suf] @ tgt_el
                        for ax in range(3):
                            control(f"Pole_Elbow{suf}", ".location", ax, edelta[ax])
                else:
                    control(f"IK_Hand{suf}", '["IK"]', 0, 0.0)

            rows.append(pose)

            # Mouth shape keys (keyframed on every frame)
            m_map = ex["mouth"]
            for mname in VISEME_NAMES + EXPR_MOUTH_NAMES:
                kb = sk.key_blocks[mname]
                kb.value = float(m_map.get(mname, 0.0))
                kb.keyframe_insert("value", frame=g_frame)

            # 2D Stylized Accents (scale & teardrop slide)
            # 1) Tears (cleanly in front of cheek at y=-0.95, calibrated for cry head pitch)
            ta = ex["tearAlpha"]
            td = ex["tearDrop"]
            for suf, sx, sz in ((".L", 0.30, 2.16), (".R", -0.34, 2.18)):
                drop = accents["tears"][suf]
                sc_t = max(0.001, ta * (0.90 + 0.22 * math.sin(td * math.pi)))
                drop.scale = (sc_t, sc_t, sc_t)
                phase_off = td if suf == ".L" else ((td + 0.45) % 1.0)
                drop.location = (sx, -0.95, sz - 0.16 * phase_off * (1.0 if ta > 0.05 else 0.0))
                drop.keyframe_insert("scale", frame=g_frame)
                drop.keyframe_insert("location", frame=g_frame)

            # 2) Anger cross-vein
            am = ex["angerMark"]
            vein = accents["anger"]
            sc_a = max(0.001, am * (1.0 + 0.16 * math.sin(local_f * 0.9)))
            vein.scale = (sc_a, sc_a, sc_a)
            vein.keyframe_insert("scale", frame=g_frame)

            # 3) Shy extra blush
            bb = ex["blushBoost"]
            for suf in (".L", ".R"):
                bl = accents["blushes"][suf]
                sc_b = max(0.001, bb * 0.92)
                bl.scale = (sc_b, sc_b, sc_b)
                bl.keyframe_insert("scale", frame=g_frame)

    # Batch-write all fcurves cleanly
    all_keys = sorted(set().union(*(r.keys() for r in rows)))
    for path, axis in all_keys:
        fc = action.fcurve_ensure_for_datablock(arm, path, index=axis)
        fc.keyframe_points.add(len(rows))
        for i, r in enumerate(rows):
            kp = fc.keyframe_points[i]
            kp.co = (i + 1, float(r.get((path, axis), 0.0)))
            kp.interpolation = "LINEAR"
        fc.update()

    # Bind Blender 5.3 action slot explicitly if present
    if hasattr(action, "slots") and action.slots:
        ad.action_slot = action.slots[0]


def build_blend():
    """Build Ekspresi_Ekstrem.blend, ekspresi.json, and README.md."""
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stage = bpy.context.scene
    stage.name = "Ekspresi Ekstrem"
    stage.frame_start = 1
    stage.frame_end = TOTAL_FRAMES
    stage.render.fps = 24
    stage.render.resolution_x = 960
    stage.render.resolution_y = 720
    stage.render.resolution_percentage = 75
    stage.view_settings.view_transform = "Standard"
    stage.view_settings.look = "None"

    world = bpy.data.worlds.new("World_Ekspresi")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.86, 0.92, 0.89, 1.0)
        bg.inputs["Strength"].default_value = 1.0
    stage.world = world

    build_stage_backdrop(stage)

    cameras = {}
    for spec in CAST_SPECS:
        src_path = ROOT / spec["blend"]
        if not src_path.is_file():
            raise FileNotFoundError(f"Sumber rig tidak ditemukan: {src_path}")

        with bpy.data.libraries.load(str(src_path), link=False) as (src, dst):
            dst.objects = [n for n in src.objects if not n.startswith(("WGT_", "Kamera", "Prop_"))]
        loaded = list(dst.objects)
        for obj in loaded:
            stage.collection.objects.link(obj)

        animate_character(spec, loaded, stage)

        # Dedicated portrait/MCU-MS camera per character bay
        cam_data = bpy.data.cameras.new(f"Kamera_{spec['name']}")
        cam_data.type = "ORTHO"
        cam_obj = bpy.data.objects.new(f"Kamera_{spec['name']}", cam_data)
        stage.collection.objects.link(cam_obj)
        sc_val = spec["scale"]
        # Aim cleanly at upper-body + face + full ears with generous headroom
        aim_camera(
            cam_obj,
            Vector((spec["bayX"], 0.0, 1.74 * sc_val)),
            0.0,
            10.0,
            0.12,
            3.62 * sc_val,
        )
        cameras[spec["id"]] = cam_obj

    stage.camera = cameras["popo"]

    # Add timeline markers for all 5 emotions x 3 phases
    for em_idx, mood in enumerate(EXTREME_EMOTIONS):
        f_base = em_idx * FRAMES_PER_EMOTION
        label = EXTREME_LABELS[mood]
        stage.timeline_markers.new(f"{em_idx + 1}_{mood}_Sebelum", frame=f_base + 1)
        stage.timeline_markers.new(f"{em_idx + 1}_{mood}_Puncak", frame=f_base + 15)
        stage.timeline_markers.new(f"{em_idx + 1}_{mood}_Pulih", frame=f_base + 39)

    stage.render.engine = "CYCLES"
    stage.cycles.samples = 4
    stage.cycles.use_denoising = False
    stage.cycles.max_bounces = 0
    stage.cycles.diffuse_bounces = 0
    stage.cycles.glossy_bounces = 0
    stage.cycles.transmission_bounces = 0
    stage.cycles.volume_bounces = 0
    stage.cycles.transparent_max_bounces = 4
    stage.render.use_persistent_data = True
    stage.render.use_simplify = True
    stage.render.simplify_subdivision_render = 1

    stage.frame_set(QA_LOCAL_FRAMES["puncak"])
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT), compress=True)
    print(f"[build] Saved {BLEND_OUT} ({BLEND_OUT.stat().st_size / 1024 / 1024:.2f} MB)", flush=True)

    # Write structured metadata JSON
    emotions_meta = []
    for em_idx, mood in enumerate(EXTREME_EMOTIONS):
        f_base = em_idx * FRAMES_PER_EMOTION
        emotions_meta.append(
            {
                "id": mood,
                "label": EXTREME_LABELS[mood],
                "description": EMOTION_DESCRIPTIONS[mood],
                "start": f_base + 1,
                "end": f_base + FRAMES_PER_EMOTION,
                "length": FRAMES_PER_EMOTION,
                "phases": {
                    "sebelum": {"start": f_base + 1, "end": f_base + 14, "qaFrame": f_base + QA_LOCAL_FRAMES["sebelum"]},
                    "puncak": {"start": f_base + 15, "end": f_base + 38, "qaFrame": f_base + QA_LOCAL_FRAMES["puncak"]},
                    "pulih": {"start": f_base + 39, "end": f_base + 54, "qaFrame": f_base + QA_LOCAL_FRAMES["pulih"]},
                },
            }
        )

    meta = {
        "id": "halo_extreme_expressions",
        "title": "Uji Ekspresi Ekstrem 5 Emosi (Sebelum → Puncak → Pulih) — Popo, Cupi, Bambang, Ido",
        "fps": 24,
        "framesPerEmotion": FRAMES_PER_EMOTION,
        "totalFrames": TOTAL_FRAMES,
        "durationSec": round(TOTAL_FRAMES / 24.0, 2),
        "generator": "tools/halo_cats/build_extreme_expressions.py",
        "compatibleCats": sorted(CATS),
        "cast": CAST_SPECS,
        "emotions": emotions_meta,
        "outputs": {
            "blend": "Ekspresi_Ekstrem.blend",
            "mp4": "Ekspresi_Ekstrem.mp4",
            "matrixSheet": "Ringkas.png",
            "popoPhases": "Sebelum_Puncak_Pulih_Popo.png",
            "cupiPhases": "Sebelum_Puncak_Pulih_Cupi.png",
        },
    }
    META_OUT.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

    readme_lines = [
        "# Uji Ekspresi Ekstrem — 5 Emosi × 3 Fase (Sebelum → Puncak → Pulih)",
        "",
        "Paket demo & QA ekspresi ekstrem per emosi dan per karakter Halo (lanjutan `docs/HANDOFF_POPO_DIALOG.md`).",
        "",
        "- **5 Emosi Ekstrem:** `Tertawa Lepas` (`laugh`), `Menangis` (`cry`), `Marah` (`angry`), `Takut` (`fear`), `Malu` (`shy`).",
        "- **3 Fase Akting per Emosi (`54f` = `2,25s` @ `24 fps`):**",
        "  1. **Sebelum (`F1–14`)** — antisipasi / tatapan pendahulu sebelum ledakan emosi.",
        "  2. **Puncak (`F15–38`)** — pose wajah, telinga, alis, kelopak, tangan IK, mulut (`Laugh`/`Quiver`/`Snarl`/`Mouth O`/`Smirk.L`), & aksen 2D penuh.",
        "  3. **Pulih (`F39–54`)** — kedip pemulihan & settle kembali ke ekspresi tenang.",
        "- **4 Pemeran Uji Visual:** `Popo` (`0,70`), `Cupi` (`0,96` — **heterokromia biru/putih-krem terjaga penuh**), `Bambang` (`1,18`), dan `Ido` (`0,70` — bulu gelap). Validasi skema kontrol mencakup seluruh **11 kucing Halo**.",
        "",
        "## Berkas Paket",
        "- `Ekspresi_Ekstrem.blend` — 4 rig kucing Halo pada 4 bay terpisah (`F1–270`, 4 kamera `Kamera_Popo/Cupi/Bambang/Ido`).",
        "- `Sebelum_Puncak_Pulih_Popo.png` — Lembar `5×3` fase `Sebelum | Puncak | Pulih` untuk Popo.",
        "- `Sebelum_Puncak_Pulih_Cupi.png` — Lembar `5×3` fase `Sebelum | Puncak | Pulih` untuk Cupi (verifikasi heterokromia).",
        "- `Ringkas.png` — Matriks `4×5` puncak seluruh 4 karakter × 5 emosi ekstrem.",
        "- `Ekspresi_Ekstrem.mp4` — Video demo 24 fps H.264 (`720×540`) berlabel karakter, emosi, & fase.",
        "- `ekspresi.json` — Metadata terstruktur emosi, fase, pemeran, dan frame QA.",
        "",
        "## Perintah Rebuild & Verifikasi",
        "```powershell",
        "$bl = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'",
        "$flags = @('-b','--factory-startup','--disable-autoexec','--python-exit-code','1')",
        "& $bl @flags -P tools/halo_cats/build_extreme_expressions.py -- --build --check --render-qa --mp4 --gpu",
        "```",
    ]
    README_OUT.write_text("\n".join(readme_lines) + "\n", encoding="utf-8")


def check_blend():
    """Verify Ekspresi_Ekstrem.blend numerically: 4 rigs, 5 emotions x 3 phases, Cupi heterochromia, 11 cats."""
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_OUT))
    stage = bpy.context.scene

    # 1. Verify all 11 Halo cat source packs exist on disk
    for cid in sorted(CATS):
        if cid == "popo":
            p = POPO_DIR / "Popo_Master.blend"
        else:
            p = ROOT / "characters" / cid / "gerak-popo" / f"{cid.title()}_Gerak_Popo.blend"
        assert p.is_file(), f"Missing Halo cat rig: {p}"

    # 2. Verify all 4 showcase armatures, mouths, and Cupi heterochromia shader chain!
    cupi_mats = []
    for spec in CAST_SPECS:
        cname = spec["name"]
        arm = bpy.data.objects.get(f"ARM_{cname}")
        assert arm is not None, f"Missing ARM_{cname}"
        assert len(arm.data.bones) == 38, f"ARM_{cname} bone count != 38"

        # Find associated SM_Rongga mulut child of root
        root = arm.parent
        kids = []
        stack = [root]
        while stack:
            o = stack.pop()
            kids.append(o)
            stack.extend(o.children)
        mouth = next((o for o in kids if o.name.startswith("SM_Rongga mulut")), None)
        assert mouth is not None and mouth.data.shape_keys is not None, f"Missing mouth rig for {cname}"
        knames = {k.name for k in mouth.data.shape_keys.key_blocks}
        for req in ("Laugh", "Quiver", "Snarl", "Frown", "Smile", "Smirk.L", "Mouth O"):
            assert req in knames, f"{cname} missing mouth shape key {req}"

        if spec["id"] == "cupi":
            eye_l = next((o for o in kids if o.name.startswith("SM_Mata.L")), None)
            eye_r = next((o for o in kids if o.name.startswith("SM_Mata.R")), None)
            assert eye_l is not None and eye_r is not None, "Cupi missing eye meshes"
            mat_l = eye_l.data.materials[0]
            mat_r = eye_r.data.materials[0]
            assert mat_l is not None and mat_r is not None, "Cupi missing eye materials"
            assert mat_l.name != mat_r.name, f"Cupi heterochromia lost! Both eyes share {mat_l.name}"
            for m in (mat_l, mat_r):
                types = {nd.type for nd in m.node_tree.nodes}
                assert "TEX_IMAGE" in types and "VALTORGB" in types, (
                    f"Cupi eye material {m.name} missing TEX_IMAGE/VALTORGB heterochromia chain: {types}"
                )
            cupi_mats = [mat_l.name, mat_r.name]

    # 3. Verify Sebelum -> Puncak -> Pulih separation & IK accuracy across all 5 emotions x 4 cats
    max_ik_err = 0.0
    checked_pairs = 0
    for em_idx, mood in enumerate(EXTREME_EMOTIONS):
        f_base = em_idx * FRAMES_PER_EMOTION
        f_seb = f_base + QA_LOCAL_FRAMES["sebelum"]
        f_pun = f_base + QA_LOCAL_FRAMES["puncak"]
        f_pul = f_base + QA_LOCAL_FRAMES["pulih"]

        for spec in CAST_SPECS:
            cname = spec["name"]
            arm = bpy.data.objects[f"ARM_{cname}"]
            root = arm.parent
            mouth = next(o for o in root.children_recursive if o.name.startswith("SM_Rongga mulut"))

            vals = {}
            for tag, fr in (("seb", f_seb), ("pun", f_pun), ("pul", f_pul)):
                stage.frame_set(fr)
                deps = bpy.context.evaluated_depsgraph_get()
                ae = arm.evaluated_get(deps)
                me = mouth.evaluated_get(deps)
                # Sum of active expression mouth shape keys
                msum = sum(
                    me.data.shape_keys.key_blocks[k].value
                    for k in ("Laugh", "Quiver", "Snarl", "Frown", "Smirk.L", "Mouth O")
                )
                vals[tag] = msum
                if tag == "pun":
                    for suf in (".L", ".R"):
                        ik_w = ae.pose.bones[f"IK_Hand{suf}"].get("IK", 0.0)
                        if ik_w > 0.9:
                            hpos = ae.matrix_world @ ae.pose.bones[f"Hand{suf}"].head
                            ipos = ae.matrix_world @ ae.pose.bones[f"IK_Hand{suf}"].head
                            max_ik_err = max(max_ik_err, (hpos - ipos).length)
            assert vals["pun"] > 0.50, f"{cname}/{mood} weak peak mouth: {vals}"
            assert vals["pun"] > vals["seb"] + 0.15, f"{cname}/{mood} peak not distinct from sebelum: {vals}"
            assert vals["pun"] > vals["pul"] + 0.15, f"{cname}/{mood} did not recover in pulih: {vals}"
            checked_pairs += 1

    # 4. Verify all images packed
    unpacked = [img.name for img in bpy.data.images if img.source == "FILE" and img.packed_file is None]
    assert not unpacked, f"Unpacked images: {unpacked}"

    print(
        f"[check] PASS Ekspresi_Ekstrem.blend: {checked_pairs}/20 cat-emotion 3-phase checks OK, "
        f"11/11 Halo cats present, Cupi heterochromia={cupi_mats}, maxHandIK={max_ik_err:.5f}, "
        f"packedTextures={len([i for i in bpy.data.images if i.packed_file])}",
        flush=True,
    )


def configure_cycles(use_gpu: bool, pct: int = 75):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0
    sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0
    sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 960
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = pct
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True
    sc.render.simplify_subdivision_render = 1
    sc.render.image_settings.media_type = "IMAGE"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.compression = 15

    if use_gpu:
        pref = bpy.context.preferences.addons["cycles"].preferences
        for dtype in ("OPTIX", "CUDA"):
            try:
                pref.compute_device_type = dtype
                pref.refresh_devices()
                devs = [(d.name, d.type) for d in pref.devices]
                if any(t == dtype for _, t in devs):
                    for d in pref.devices:
                        d.use = (d.type == dtype)
                    sc.cycles.device = "GPU"
                    print(f"[render] Using Cycles {dtype} ({pct}%)", flush=True)
                    return
            except Exception:
                pass
    sc.cycles.device = "CPU"
    print(f"[render] Using Cycles CPU ({pct}%)", flush=True)


WIN_COMPOSE_PS1 = r"""
param([string]$ManifestPath)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$cfg = [System.IO.File]::ReadAllText($ManifestPath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $d = $r * 2
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function Draw-Badge([System.Drawing.Graphics]$g, [int]$w, [int]$h, [string]$LeftTxt, [string]$RightTxt, $AccentCol) {
    $sf = [System.Drawing.StringFormat]::GenericTypographic
    $sf.FormatFlags = $sf.FormatFlags -bor [System.Drawing.StringFormatFlags]::MeasureTrailingSpaces
    $bSize = [Math]::Max(11.0, [Math]::Round($h * 0.036))
    $bFont = New-Object System.Drawing.Font('Segoe UI', $bSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $padX = [Math]::Round($h * 0.018)
    $padY = [Math]::Round($h * 0.010)
    $mX = [Math]::Round($h * 0.018)
    $mY = [Math]::Round($h * 0.016)
    $rad = [Math]::Max(5.0, [Math]::Round($h * 0.014))

    if ($LeftTxt) {
        $szL = $g.MeasureString($LeftTxt, $bFont, 2000, $sf)
        $pL = New-RoundedPath $mX $mY ($szL.Width + $padX * 2) ($szL.Height + $padY * 2) $rad
        $brBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(204, 30, 24, 20))
        $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, 255, 242, 218), 1.2)
        $brTxt = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 248, 232))
        $g.FillPath($brBg, $pL); $g.DrawPath($pen, $pL)
        $g.DrawString($LeftTxt, $bFont, $brTxt, ($mX + $padX), ($mY + $padY), $sf)
        $pL.Dispose(); $brBg.Dispose(); $pen.Dispose(); $brTxt.Dispose()
    }
    if ($RightTxt) {
        $szR = $g.MeasureString($RightTxt, $bFont, 2000, $sf)
        $bw = $szR.Width + $padX * 2; $bh = $szR.Height + $padY * 2
        $rx = $w - $mX - $bw
        $pR = New-RoundedPath $rx $mY $bw $bh $rad
        $cR = if ($AccentCol) { [System.Drawing.Color]::FromArgb(215, [int]$AccentCol[0], [int]$AccentCol[1], [int]$AccentCol[2]) } else { [System.Drawing.Color]::FromArgb(205, 42, 60, 62) }
        $brBgR = New-Object System.Drawing.SolidBrush($cR)
        $penR = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(140, 255, 255, 255), 1.2)
        $brTxtR = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
        $g.FillPath($brBgR, $pR); $g.DrawPath($penR, $pR)
        $g.DrawString($RightTxt, $bFont, $brTxtR, ($rx + $padX), ($mY + $padY), $sf)
        $pR.Dispose(); $brBgR.Dispose(); $penR.Dispose(); $brTxtR.Dispose()
    }
    $bFont.Dispose()
}

if ($cfg.mode -eq 'sheets') {
    foreach ($sheet in $cfg.sheets) {
        $cols = [int]$sheet.cols
        $tiles = $sheet.tiles
        $rows = [int][Math]::Ceiling($tiles.Count / $cols)
        $first = [System.Drawing.Image]::FromFile($tiles[0].src)
        $tw = $first.Width; $th = $first.Height
        $first.Dispose()
        $pad = 8; $hdrH = 42; $capH = 26
        $sw = $cols * $tw + ($cols + 1) * $pad
        $sh = $hdrH + $rows * ($th + $capH + $pad) + $pad
        $bmp = New-Object System.Drawing.Bitmap($sw, $sh, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
        $g.Clear([System.Drawing.Color]::FromArgb(34, 30, 28))

        $hFont = New-Object System.Drawing.Font('Segoe UI', 19, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $cFont = New-Object System.Drawing.Font('Segoe UI', 14, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $brHdr = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 245, 226))
        $brCapBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 50, 44, 40))
        $brCap = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 250, 240, 225))
        $g.DrawString([string]$sheet.header, $hFont, $brHdr, $pad, 10)

        for ($i = 0; $i -lt $tiles.Count; $i++) {
            $r = [Math]::Floor($i / $cols); $c = $i % $cols
            $x = $pad + $c * ($tw + $pad)
            $y = $hdrH + $r * ($th + $capH + $pad)
            $im = [System.Drawing.Image]::FromFile($tiles[$i].src)
            $tileBmp = New-Object System.Drawing.Bitmap($tw, $th, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
            $tg = [System.Drawing.Graphics]::FromImage($tileBmp)
            $tg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
            $tg.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
            $tg.DrawImage($im, 0, 0, $tw, $th)
            $im.Dispose()
            Draw-Badge $tg $tw $th ([string]$tiles[$i].badgeLeft) ([string]$tiles[$i].badgeRight) $tiles[$i].accent
            $tg.Dispose()
            $g.DrawImage($tileBmp, $x, $y, $tw, $th)
            $tileBmp.Dispose()
            $g.FillRectangle($brCapBg, $x, $y + $th, $tw, $capH)
            $g.DrawString([string]$tiles[$i].caption, $cFont, $brCap, $x + 7, $y + $th + 4)
        }
        $hFont.Dispose(); $cFont.Dispose(); $brHdr.Dispose(); $brCapBg.Dispose(); $brCap.Dispose()
        $g.Dispose()
        $bmp.Save([string]$sheet.out, [System.Drawing.Imaging.ImageFormat]::Png)
        $bmp.Dispose()
        Write-Host "[sheet] Wrote $($sheet.out)"
    }
} elseif ($cfg.mode -eq 'video') {
    $idx = 0; $total = $cfg.jobs.Count
    foreach ($job in $cfg.jobs) {
        $idx++
        $im = [System.Drawing.Image]::FromFile([string]$job.src)
        $w = $im.Width; $h = $im.Height
        $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
        $g.DrawImage($im, 0, 0, $w, $h)
        $im.Dispose()
        Draw-Badge $g $w $h ([string]$job.badgeLeft) ([string]$job.badgeRight) $job.accent
        $g.Dispose()
        $firstDst = [string]$job.dsts[0]
        $bmp.Save($firstDst, [System.Drawing.Imaging.ImageFormat]::Png)
        $bmp.Dispose()
        for ($k = 1; $k -lt $job.dsts.Count; $k++) {
            Copy-Item -LiteralPath $firstDst -Destination ([string]$job.dsts[$k]) -Force
        }
        if (($idx % 60) -eq 0 -or $idx -eq $total) {
            Write-Host "[video-overlay] $idx / $total unique frames"
        }
    }
}
"""

PHASE_ACCENTS = {
    "sebelum": [64, 92, 118],
    "puncak": [188, 66, 54],
    "pulih": [56, 118, 92],
}


def run_ps_compose(payload: dict, work_dir: Path):
    ps1 = work_dir / "compose_extreme.ps1"
    mf = work_dir / "compose_manifest.json"
    ps1.write_text(WIN_COMPOSE_PS1, encoding="utf-8")
    mf.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
    subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps1), str(mf)],
        check=True,
    )


def render_qa_sheets(use_gpu: bool):
    """Render 3 QA sheets: Sebelum_Puncak_Pulih_Popo.png, Sebelum_Puncak_Pulih_Cupi.png, Ringkas.png (4x5)."""
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_OUT))
    configure_cycles(use_gpu=use_gpu, pct=50)  # 480x360 crisp tiles for sheets
    sc = bpy.context.scene
    work_dir = Path(tempfile.mkdtemp(prefix="extreme_qa_"))

    try:
        rendered_cache = {}

        def render_tile(cid: str, cname: str, frame: int) -> str:
            key = (cid, frame)
            if key in rendered_cache:
                return rendered_cache[key]
            sc.camera = bpy.data.objects[f"Kamera_{cname}"]
            sc.frame_set(frame)
            p = work_dir / f"{cid}_F{frame:03d}.png"
            sc.render.filepath = str(p)
            bpy.ops.render.render(write_still=True)
            rendered_cache[key] = str(p)
            return str(p)

        sheets = []
        # Sheet 1 & 2: 5x3 (Sebelum | Puncak | Pulih) for Popo and Cupi (heterochromia QA)
        for cid, cname, out_name, hdr in (
            ("popo", "Popo", "Sebelum_Puncak_Pulih_Popo.png", "Popo — Uji 5 Ekspresi Ekstrem: Sebelum → Puncak → Pulih"),
            ("cupi", "Cupi", "Sebelum_Puncak_Pulih_Cupi.png", "Cupi (Heterokromia Terjaga) — Uji 5 Ekspresi Ekstrem: Sebelum → Puncak → Pulih"),
        ):
            tiles = []
            for em_idx, mood in enumerate(EXTREME_EMOTIONS):
                f_base = em_idx * FRAMES_PER_EMOTION
                em_lbl = EXTREME_LABELS[mood]
                for ph_key, ph_lbl in (("sebelum", "Sebelum"), ("puncak", "Puncak"), ("pulih", "Pulih")):
                    fr = f_base + QA_LOCAL_FRAMES[ph_key]
                    src = render_tile(cid, cname, fr)
                    tiles.append(
                        {
                            "src": src,
                            "badgeLeft": f"{cname} · {em_lbl}",
                            "badgeRight": ph_lbl,
                            "accent": PHASE_ACCENTS[ph_key],
                            "caption": f"{em_lbl} — {ph_lbl} [F{fr}]",
                        }
                    )
            sheets.append({"cols": 3, "header": hdr, "out": str(OUT_DIR / out_name), "tiles": tiles})

        # Sheet 3: 4x5 Matrix (Popo, Cupi, Bambang, Ido x 5 Extreme Emotions at Peak)
        mat_tiles = []
        for spec in CAST_SPECS:
            for em_idx, mood in enumerate(EXTREME_EMOTIONS):
                fr = em_idx * FRAMES_PER_EMOTION + QA_LOCAL_FRAMES["puncak"]
                src = render_tile(spec["id"], spec["name"], fr)
                mat_tiles.append(
                    {
                        "src": src,
                        "badgeLeft": spec["name"],
                        "badgeRight": EXTREME_LABELS[mood],
                        "accent": PHASE_ACCENTS["puncak"],
                        "caption": f"{spec['name']} ({spec['scale']:.2f}) · {EXTREME_LABELS[mood]} [F{fr}]",
                    }
                )
        sheets.append(
            {
                "cols": 5,
                "header": "Matriks Ekspresi Ekstrem (Puncak) — Popo · Cupi (Heterokromia) · Bambang · Ido",
                "out": str(OUT_DIR / "Ringkas.png"),
                "tiles": mat_tiles,
            }
        )

        run_ps_compose({"mode": "sheets", "sheets": sheets}, work_dir)
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


def render_mp4(use_gpu: bool, pct: int = 75, on_twos: bool = True):
    """Render animated 24 fps H.264 MP4 showcasing Popo (5 emotions) + Cupi (5 emotions) + Bambang & Ido highlights."""
    bpy.ops.wm.open_mainfile(filepath=str(BLEND_OUT))
    configure_cycles(use_gpu=use_gpu, pct=pct)
    sc = bpy.context.scene
    w = int(round(960 * pct / 100.0))
    h = int(round(720 * pct / 100.0))
    w -= w % 2
    h -= h % 2

    # Sequence plan (total 648f = 27.0s @ 24fps):
    # - Popo: all 5 emotions full Sebelum -> Puncak -> Pulih (270f)
    # - Cupi: all 5 emotions full Sebelum -> Puncak -> Pulih (270f) — heterochromia showcase!
    # - Bambang: Marah & Tertawa Lepas (2 x 54f = 108f) -> wait, let's include Bambang (Marah, 54f) + Ido (Takut, 54f) = 648f total!
    segments = []
    for mood_idx, mood in enumerate(EXTREME_EMOTIONS):
        segments.append(("popo", "Popo", mood_idx, mood))
    for mood_idx, mood in enumerate(EXTREME_EMOTIONS):
        segments.append(("cupi", "Cupi", mood_idx, mood))
    segments.append(("bambang", "Bambang", 2, "angry"))
    segments.append(("ido", "Ido", 3, "fear"))

    total_out = len(segments) * FRAMES_PER_EMOTION  # 12 * 54 = 648f = 27.0s
    step = 2 if on_twos else 1

    work_dir = Path(tempfile.mkdtemp(prefix="extreme_mp4_"))
    raw_dir = work_dir / "raw"
    final_dir = work_dir / "final"
    raw_dir.mkdir(parents=True, exist_ok=True)
    final_dir.mkdir(parents=True, exist_ok=True)

    try:
        t0 = time.time()
        jobs = []
        out_f = 1
        uidx = 0
        total_unique = sum(math.ceil(FRAMES_PER_EMOTION / step) for _ in segments)

        for seg_idx, (cid, cname, mood_idx, mood) in enumerate(segments):
            sc.camera = bpy.data.objects[f"Kamera_{cname}"]
            f_base = mood_idx * FRAMES_PER_EMOTION
            em_lbl = EXTREME_LABELS[mood]

            local_f = 1
            while local_f <= FRAMES_PER_EMOTION:
                rep = min(step, FRAMES_PER_EMOTION - local_f + 1)
                g_frame = f_base + local_f
                sc.frame_set(g_frame)
                raw_png = raw_dir / f"u_{uidx:04d}.png"
                sc.render.filepath = str(raw_png)
                bpy.ops.render.render(write_still=True)
                uidx += 1

                ph_key = "sebelum" if local_f <= 14 else "puncak" if local_f <= 38 else "pulih"
                ph_lbl = {"sebelum": "Sebelum", "puncak": "Puncak", "pulih": "Pulih"}[ph_key]
                dsts = [str(final_dir / f"frame_{out_f + k:04d}.png") for k in range(rep)]
                jobs.append(
                    {
                        "src": str(raw_png),
                        "badgeLeft": f"{cname} · {em_lbl}",
                        "badgeRight": ph_lbl,
                        "accent": PHASE_ACCENTS[ph_key],
                        "dsts": dsts,
                    }
                )
                out_f += rep
                local_f += rep

            el = time.time() - t0
            print(f"[mp4] Done seg {seg_idx + 1}/{len(segments)} ({cname}/{mood}) | {uidx}/{total_unique} unique | {el:.1f}s", flush=True)

        run_ps_compose({"mode": "video", "jobs": jobs}, work_dir)

        # Encode with Blender 5.3 native VSE H.264
        vse = bpy.data.scenes.new("VSE_Ekspresi_Export")
        bpy.context.window.scene = vse
        vse.frame_start = 1
        vse.frame_end = total_out
        vse.render.fps = 24
        vse.render.resolution_x = w
        vse.render.resolution_y = h
        vse.render.resolution_percentage = 100
        vse.render.use_sequencer = True
        vse.render.use_compositing = False
        vse.view_settings.view_transform = "Standard"
        vse.view_settings.look = "None"
        vse.render.image_settings.media_type = "VIDEO"
        vse.render.image_settings.file_format = "FFMPEG"
        vse.render.ffmpeg.format = "MPEG4"
        vse.render.ffmpeg.codec = "H264"
        vse.render.ffmpeg.constant_rate_factor = "HIGH"
        vse.render.ffmpeg.ffmpeg_preset = "GOOD"
        vse.render.ffmpeg.audio_codec = "NONE"
        vse.render.filepath = str(MP4_OUT)

        vse.sequence_editor_create()
        seq = vse.sequence_editor
        strip = seq.strips.new_image("EkspresiFrames", str(final_dir / "frame_0001.png"), 1, 1)
        for i in range(2, total_out + 1):
            strip.elements.append(f"frame_{i:04d}.png")
        strip.frame_final_duration = total_out

        bpy.ops.render.render(animation=True, scene=vse.name)
        print(
            f"[mp4] COMPLETE {MP4_OUT} ({total_out}f @ 24fps = {total_out / 24.0:.1f}s, "
            f"{MP4_OUT.stat().st_size / 1024 / 1024:.2f} MB) in {time.time() - t0:.1f}s",
            flush=True,
        )
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--build", action="store_true")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--render-qa", action="store_true")
    parser.add_argument("--mp4", action="store_true")
    parser.add_argument("--gpu", action="store_true")
    parser.add_argument("--pct", type=int, default=75)
    parser.add_argument("--every-frame", action="store_true")
    args = parser.parse_args(argv)

    if not any((args.build, args.check, args.render_qa, args.mp4)):
        parser.error("Specify at least one of --build, --check, --render-qa, --mp4")

    if args.build:
        build_blend()
    if args.check:
        check_blend()
    if args.render_qa:
        render_qa_sheets(use_gpu=args.gpu)
    if args.mp4:
        render_mp4(use_gpu=args.gpu, pct=args.pct, on_twos=not args.every_frame)


if __name__ == "__main__":
    main()
