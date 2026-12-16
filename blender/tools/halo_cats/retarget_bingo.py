"""Retarget Bingo's 2D intro dance (AN_Bingo_IntroDance) onto Halo cat Blender rigs
and optionally export WebGL-ready <cat>_2d.glb + <cat>_2d_meta.json.

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/retarget_bingo.py -- popo
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/retarget_bingo.py -- popo belang bambang cupi ireng --export-glb
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/halo_cats/retarget_bingo.py -- all --export-glb
"""

from __future__ import annotations

import json
import math
import statistics
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parents[2]
REPO_ROOT = ROOT.parent
BINGO_BLEND = REPO_ROOT / "references" / "characters" / "bingo" / "Bingo_animated_2d.blend"
BINGO_META = REPO_ROOT / "references" / "characters" / "bingo" / "bingo_2d_npr_meta.json"
OUT_DIR = ROOT / "out" / "retarget_cats"

CAT_IDS = [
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
    "popo",
]

# Ordered parent-before-child so world orientations compose accurately
BONE_PAIRS = [
    ("Hips", "Hips"),
    ("Spine", "Spine"),
    ("Spine.002", "Chest"),
    ("Head", "Head"),
    ("Ear.L", "Ear.L"),
    ("Ear.R", "Ear.R"),
    ("shoulder.L", "Shoulder.L"),
    ("UpperArm.L", "UpperArm.L"),
    ("forearm.L", "Forearm.L"),
    ("Hand.L", "Hand.L"),
    ("shoulder.R", "Shoulder.R"),
    ("UpperArm.R", "UpperArm.R"),
    ("forearm.R", "Forearm.R"),
    ("Hand.R", "Hand.R"),
    ("thigh.L", "Thigh.L"),
    ("shin.L", "Shin.L"),
    ("Foot.L", "Foot.L"),
    ("thigh.R", "Thigh.R"),
    ("shin.R", "Shin.R"),
    ("Foot.R", "Foot.R"),
    ("Tail", "Tail.01"),
    ("Tail.001", "Tail.02"),
    ("Tail.002", "Tail.03"),
    ("Tail.003", "Tail.04"),
]

# Bones whose rest direction differs between Bingo (T-pose) and Halo cats (A-pose/curved tail)
AIM_ALIGN_BONES = {
    "Shoulder.L",
    "UpperArm.L",
    "Forearm.L",
    "Hand.L",
    "Shoulder.R",
    "UpperArm.R",
    "Forearm.R",
    "Hand.R",
    "Tail.01",
    "Tail.02",
    "Tail.03",
    "Tail.04",
}

EXCLUDE_EXPORT_PREFIXES = ("WGT_", "Kamera", "SM_Bayangan", "SM_Kontak")


def orthonormal_frame(primary_vec: Vector, hint_vec: Vector) -> Matrix:
    """Build a right-handed 3x3 basis with column 1 = primary_vec (normalized)."""
    y = primary_vec.normalized()
    proj = hint_vec - y * hint_vec.dot(y)
    if proj.length < 1e-5:
        fallback = Vector((1.0, 0.0, 0.0)) if abs(y.x) < 0.9 else Vector((0.0, 0.0, 1.0))
        proj = fallback - y * fallback.dot(y)
    z = proj.normalized()
    x = y.cross(z).normalized()
    z = x.cross(y).normalized()
    return Matrix((x, y, z)).transposed()


def capture_bingo_motion(frame_start: int = 1, frame_end: int = 156):
    """Open Bingo_animated_2d.blend and sample world-space bone orientations per frame."""
    bpy.ops.wm.open_mainfile(filepath=str(BINGO_BLEND))
    la = bpy.data.objects.get("Bingo_LineArt_2D")
    if la is not None:
        bpy.data.objects.remove(la, do_unlink=True)
    scene = bpy.context.scene
    arm = bpy.data.objects["Armature"]

    rest_frames = {}
    rest_mats = {}
    for src_name, _ in BONE_PAIRS:
        b = arm.data.bones[src_name]
        rest_mats[src_name] = b.matrix_local.to_3x3().copy()
        rest_frames[src_name] = orthonormal_frame(b.tail_local - b.head_local, Vector((0.0, -1.0, 0.0)))

    hips_rest_z = arm.data.bones["Hips"].head_local.z
    hips_rest_head = arm.data.bones["Hips"].head_local.copy()

    samples = []
    for f in range(frame_start, frame_end + 1):
        scene.frame_set(f)
        bpy.context.view_layer.update()
        frame_data = {
            "frame": f,
            "hips_delta": (arm.pose.bones["Hips"].head - hips_rest_head).copy(),
            "bones": {},
        }
        for src_name, _ in BONE_PAIRS:
            pb = arm.pose.bones[src_name]
            m3 = pb.matrix.to_3x3().copy()
            dir_world = m3 @ Vector((0.0, 1.0, 0.0))
            hint_local = rest_mats[src_name].inverted() @ rest_frames[src_name].col[2]
            hint_world = m3 @ hint_local
            pose_frame = orthonormal_frame(dir_world, hint_world)
            frame_data["bones"][src_name] = {
                "mat3": m3,
                "delta": m3 @ rest_mats[src_name].inverted(),
                "pose_frame": pose_frame,
            }
        samples.append(frame_data)

    return {
        "hips_rest_z": hips_rest_z,
        "rest_frames": rest_frames,
        "samples": samples,
    }


def sample_head_fur_srgb(side: str) -> list[float]:
    """Sample median sRGB head-fur color on SM_Kepala directly around SM_Mata.{L|R}."""
    kep = bpy.data.objects.get("SM_Kepala")
    mobj = bpy.data.objects.get(f"SM_Mata.{side}")
    if kep is None or mobj is None or not kep.data.materials:
        return [0.996, 0.953, 0.894]
    mat = kep.data.materials[0]
    img = (
        next((n.image for n in mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
        if mat and mat.node_tree
        else None
    )
    if img is None or img.size[0] == 0 or img.size[1] == 0:
        return [0.996, 0.953, 0.894]
    w, h = img.size[0], img.size[1]
    pixels = list(img.pixels)
    uv = kep.data.uv_layers.active
    if uv is None:
        return [0.996, 0.953, 0.894]
    v_uv = {}
    for poly in kep.data.polygons:
        for li in poly.loop_indices:
            vi = kep.data.loops[li].vertex_index
            if vi not in v_uv:
                v_uv[vi] = uv.data[li].uv.copy()
    pts = [mobj.matrix_world @ v.co for v in mobj.data.vertices]
    if not pts:
        return [0.996, 0.953, 0.894]
    center = sum(pts, Vector((0.0, 0.0, 0.0))) / len(pts)
    mw_k = kep.matrix_world
    dists = sorted(
        (((mw_k @ v.co - center).length, i) for i, v in enumerate(kep.data.vertices)),
        key=lambda x: x[0],
    )
    rs, gs, bs = [], [], []
    for _, vi in dists[:28]:
        if vi not in v_uv:
            continue
        u, v_coord = v_uv[vi].x, v_uv[vi].y
        px = max(0, min(w - 1, int((u % 1.0) * w)))
        py = max(0, min(h - 1, int((v_coord % 1.0) * h)))
        idx = (py * w + px) * 4
        rs.append(pixels[idx])
        gs.append(pixels[idx + 1])
        bs.append(pixels[idx + 2])
    if not rs:
        return [0.996, 0.953, 0.894]
    return [
        round(float(statistics.median(rs)), 4),
        round(float(statistics.median(gs)), 4),
        round(float(statistics.median(bs)), 4),
    ]


def prepare_eyes_for_glb_export():
    """Project clean uv0, pack (Lengkung senyum, Mata_Z_Norm) into uv1, and bypass
    Blender-only BingoLid_* Mix nodes in memory so glTF exports the eye pupil texture cleanly."""
    for side in ("L", "R"):
        obj = bpy.data.objects.get(f"SM_Mata.{side}")
        if obj is None or obj.type != "MESH" or len(obj.data.vertices) == 0:
            continue
        me = obj.data
        verts_m0 = {vi for p in me.polygons if p.material_index == 0 for vi in p.vertices}
        if not verts_m0:
            verts_m0 = set(range(len(me.vertices)))

        xs = [me.vertices[i].co.x for i in verts_m0]
        zs = [me.vertices[i].co.z for i in verts_m0]
        cx = 0.5 * (min(xs) + max(xs))
        cz = 0.5 * (min(zs) + max(zs))
        x_half = max(1e-4, 0.5 * (max(xs) - min(xs)))
        z_half = max(1e-4, 0.5 * (max(zs) - min(zs)))
        span = max(max(xs) - min(xs), max(zs) - min(zs), 1e-4) * 1.15

        uv0 = me.uv_layers[0] if len(me.uv_layers) > 0 else me.uv_layers.new(name="UVMap")
        me.uv_layers.active = uv0
        while len(me.uv_layers) < 2:
            me.uv_layers.new(name="UVMap_Senyum")
        uv1 = me.uv_layers[1]
        uv1.name = "UVMap_Senyum"

        att_s = me.attributes.get("Lengkung senyum")
        att_z = me.attributes.get("Mata_Z_Norm")
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                v = me.vertices[vi]
                uv0.data[li].uv = (
                    0.5 + (v.co.x - cx) / span,
                    0.5 + (v.co.z - cz) / span,
                )
                zn = float(att_z.data[vi].value) if att_z is not None else (v.co.z - cz) / z_half
                xn = (v.co.x - cx) / x_half
                sn = float(att_s.data[vi].value) if att_s is not None else 0.35 * (zn - (0.14 - 0.32 * (xn * xn)))
                uv1.data[li].uv = (sn, zn)

        # Bypass BingoLid_* shader nodes in memory so Blender glTF exporter keeps the eye texture intact
        for mat in me.materials:
            if mat is None or not mat.node_tree:
                continue
            nt = mat.node_tree
            mix_line = nt.nodes.get("BingoLid_MixLine")
            mix_rim = nt.nodes.get("BingoLid_MixRim")
            src_node = mix_line or mix_rim
            if src_node is None:
                continue
            emis = next((n for n in nt.nodes if n.type == "EMISSION"), None)
            if emis is None:
                continue
            orig_sock = src_node.inputs["A"].links[0].from_socket if src_node.inputs["A"].links else None
            orig_col = tuple(src_node.inputs["A"].default_value)
            for lnk in list(emis.inputs["Color"].links):
                nt.links.remove(lnk)
            if orig_sock is not None:
                nt.links.new(orig_sock, emis.inputs["Color"])
            else:
                emis.inputs["Color"].default_value = orig_col


def export_cat_glb(cat_id: str, cat_title: str, arm: bpy.types.Object, meta_template: dict):
    """Prepare a clean copy of the Halo cat scene in memory and export <cat>_2d.glb + meta JSON."""
    eyelid_colors = {
        "L": sample_head_fur_srgb("L"),
        "R": sample_head_fur_srgb("R"),
    }

    # Unhide any render-visible character objects and convert CURVE features to MESH so glTF keeps them
    scale_obj = bpy.data.objects.get(f"{cat_title} • Skala")
    if scale_obj is not None:
        # Normalize character height to ~1.0 scale in GLB (Bingo GLB height ~3.0m)
        scale_obj.scale = (1.0, 1.0, 1.0)
        bpy.context.view_layer.update()

    # Remove SOLIDIFY modifiers before GLB export (Three.js draws crisp screen-space outlines)
    # and convert CURVE objects (Alis, Mulut, Bintik, Jari, Senyum) to MESH
    curve_objs = []
    export_objs = []
    for obj in list(bpy.data.objects):
        if obj.name.startswith(EXCLUDE_EXPORT_PREFIXES) or obj.type in ("CAMERA", "LIGHT"):
            continue
        if obj.hide_render:
            continue
        if obj.type == "CURVE":
            curve_objs.append(obj)
        if obj.type in ("MESH", "CURVE", "ARMATURE", "EMPTY"):
            export_objs.append(obj)

    for obj in export_objs:
        obj.hide_viewport = False
        obj.hide_set(False)
        for mod in list(obj.modifiers):
            if mod.type == "SOLIDIFY":
                obj.modifiers.remove(mod)

    if bpy.context.mode != "OBJECT":
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="OBJECT")

    # Apply SUBSURF on non-shapekey head/cheek/nose meshes so facial overlays never sink into flat facets
    for obj in list(export_objs):
        if obj.type != "MESH" or obj.data.shape_keys is not None:
            continue
        if not obj.name.startswith(("SM_Kepala", "SM_Pipi", "SM_Hidung")):
            continue
        for mod in list(obj.modifiers):
            if mod.type == "SUBSURF":
                bpy.ops.object.select_all(action="DESELECT")
                obj.select_set(True)
                bpy.context.view_layer.objects.active = obj
                bpy.ops.object.modifier_apply(modifier=mod.name)

    for cobj in curve_objs:
        bpy.ops.object.select_all(action="DESELECT")
        cobj.select_set(True)
        bpy.context.view_layer.objects.active = cobj
        bpy.ops.object.convert(target="MESH")

    prepare_eyes_for_glb_export()

    # Keep only the retargeted dance action when exporting GLB
    keep_act = arm.animation_data.action if arm.animation_data else None
    for act in list(bpy.data.actions):
        if act != keep_act:
            bpy.data.actions.remove(act)

    bpy.ops.object.select_all(action="DESELECT")
    for obj in export_objs:
        if obj.name in bpy.data.objects:
            obj.select_set(True)

    char_dir = ROOT / "characters" / cat_id
    shared_char_dir = REPO_ROOT / "shared" / "characters" / cat_id
    shared_char_dir.mkdir(parents=True, exist_ok=True)
    glb_path = shared_char_dir / f"{cat_id}_2d.glb"
    meta_path = shared_char_dir / f"{cat_id}_2d_meta.json"

    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_skins=True,
        export_morph=True,
        export_animations=True,
        export_animation_mode="ACTIVE_ACTIONS",
        export_draco_mesh_compression_enable=True,
        export_yup=True,
    )

    halo_dir = char_dir / "halo"
    outline_file = "Body_Outline.png" if (halo_dir / "Body_Outline.png").exists() else "Body.png"
    meta_out = {
        "id": f"{cat_id}_2d",
        "title": f"{cat_title} 3D-to-2D (Bingo Dance)",
        "rigType": "halo_cat",
        "defaultScene": "intro_clip",
        "eyeShader": "halo_expressive",
        "eyelidColors": eyelid_colors,
        "glb": f"/shared/characters/{cat_id}/{cat_id}_2d.glb",
        "outlineTexture": f"/blender/characters/{cat_id}/halo/{outline_file}",
        "fps": 24,
        "frameCount": 156,
        "duration": 6.5,
        "npr": {
            "cameraLensMm": 150,
            "steppedFps": 12,
            "eyebrowOutline": False,
            "outlinePx": 3.0,
        },
        "eyeLookKeys": meta_template.get("eyeLookKeys", []),
        "beats": meta_template.get("beats", []),
    }
    meta_path.write_text(json.dumps(meta_out, indent=2) + "\n", encoding="utf-8")
    print(f"[{cat_id}] Exported GLB -> {glb_path} & meta -> {meta_path} | eyelidColors={eyelid_colors}")


def apply_motion_to_cat(
    cat_id: str,
    bingo_data: dict,
    meta_template: dict,
    step_twos: bool = True,
    do_export_glb: bool = False,
):
    """Apply Bingo's retargeted motion onto <Cat>_Halo.blend and export blend (+ optional glb)."""
    cat_title = cat_id.capitalize()
    halo_blend = ROOT / "characters" / cat_id / "halo" / f"{cat_title}_Halo.blend"
    if not halo_blend.exists():
        raise FileNotFoundError(f"Missing Halo blend: {halo_blend}")

    bpy.ops.wm.open_mainfile(filepath=str(halo_blend))
    scene = bpy.context.scene
    arm = bpy.data.objects.get(f"ARM_{cat_title}")
    if arm is None:
        arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")

    # Disable leg/arm IK constraints so FK retargeted bones drive the rig cleanly
    for pb in arm.pose.bones:
        for con in pb.constraints:
            if con.type in ("IK", "COPY_ROTATION") and con.subtarget and con.subtarget.startswith("IK_"):
                con.influence = 0.0

    dst_rest_mats = {}
    dst_rest_frames = {}
    for _, dst_name in BONE_PAIRS:
        if dst_name not in arm.data.bones:
            continue
        b = arm.data.bones[dst_name]
        dst_rest_mats[dst_name] = b.matrix_local.to_3x3().copy()
        dst_rest_frames[dst_name] = orthonormal_frame(b.tail_local - b.head_local, Vector((0.0, -1.0, 0.0)))

    cat_hips_z = arm.data.bones["Hips"].head_local.z
    hips_scale = cat_hips_z / max(1e-4, bingo_data["hips_rest_z"])

    act_name = f"AN_{cat_title}_BingoDance"
    if act_name in bpy.data.actions:
        bpy.data.actions.remove(bpy.data.actions[act_name])
    new_act = bpy.data.actions.new(act_name)
    if not arm.animation_data:
        arm.animation_data_create()
    for tr in list(arm.animation_data.nla_tracks):
        arm.animation_data.nla_tracks.remove(tr)
    arm.animation_data.action = new_act

    for pb in arm.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion((1.0, 0.0, 0.0, 0.0))
        pb.scale = (1.0, 1.0, 1.0)

    samples = bingo_data["samples"]
    n_frames = len(samples)
    scene.frame_start = 1
    scene.frame_end = n_frames
    scene.render.fps = 24

    for s_idx, sample in enumerate(samples):
        f = sample["frame"]

        hips_pb = arm.pose.bones["Hips"]
        hips_delta_arm = sample["hips_delta"] * hips_scale
        hips_pb.location = dst_rest_mats["Hips"].inverted() @ hips_delta_arm
        hips_pb.keyframe_insert(data_path="location", frame=f)

        # Track world 3x3 orientation in pure math (parent-before-child) to avoid 3,700+ slow view_layer.update() calls
        computed_world = {}
        for src_name, dst_name in BONE_PAIRS:
            if dst_name not in arm.pose.bones:
                continue
            pb = arm.pose.bones[dst_name]
            b_data = sample["bones"][src_name]

            if dst_name in AIM_ALIGN_BONES:
                target_world = b_data["pose_frame"] @ dst_rest_frames[dst_name].inverted() @ dst_rest_mats[dst_name]
            else:
                target_world = b_data["delta"] @ dst_rest_mats[dst_name]

            if pb.parent is not None:
                parent_rest = pb.parent.bone.matrix_local.to_3x3()
                anc = pb.parent
                while anc is not None and anc.name not in computed_world:
                    anc = anc.parent
                if anc is not None:
                    anc_rest = anc.bone.matrix_local.to_3x3()
                    parent_world = computed_world[anc.name] @ anc_rest.inverted() @ parent_rest
                else:
                    parent_world = parent_rest
            else:
                parent_rest = Matrix.Identity(3)
                parent_world = Matrix.Identity(3)

            rest_rel = parent_rest.inverted() @ dst_rest_mats[dst_name]
            local_rot = (rest_rel.inverted() @ parent_world.inverted() @ target_world).to_quaternion()

            if s_idx > 0 and local_rot.dot(pb.rotation_quaternion) < 0.0:
                local_rot = -local_rot
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = local_rot
            computed_world[dst_name] = target_world
            pb.keyframe_insert(data_path="rotation_quaternion", frame=f)

    if "Gaze" in arm.pose.bones and meta_template.get("eyeLookKeys"):
        gaze_pb = arm.pose.bones["Gaze"]
        for kf, gx, gz in meta_template["eyeLookKeys"]:
            gaze_pb.location = (float(gx) * 1.4, 0.0, float(gz) * 1.4)
            gaze_pb.keyframe_insert(data_path="location", frame=int(kf))

    if step_twos and new_act:
        fcs = []
        if hasattr(new_act, "layers") and new_act.layers:
            for layer in new_act.layers:
                for strip in layer.strips:
                    if hasattr(strip, "channelbags"):
                        for cb in strip.channelbags:
                            fcs.extend(cb.fcurves)
        elif hasattr(new_act, "fcurves"):
            fcs.extend(new_act.fcurves)
        for fc in fcs:
            sm = fc.modifiers.new("STEPPED")
            sm.frame_step = 2.0
            sm.frame_offset = 0.0

    # Set up clean 150mm NPR telephoto perspective camera framing the full character
    scale_obj = bpy.data.objects.get(f"{cat_title} • Skala")
    char_scale = scale_obj.scale.z if scale_obj else 1.0
    cam = scene.camera
    if cam and cam.type == "CAMERA":
        for con in list(cam.constraints):
            cam.constraints.remove(con)
        if cam.animation_data:
            cam.animation_data_clear()
        cam.parent = None
        cam.data.type = "PERSP"
        cam.data.lens = 150.0
        cam.data.sensor_fit = "AUTO"
        cam.data.sensor_width = 36.0
        cam.data.clip_end = 200.0
        cam.location = (0.0, -29.0 * char_scale, 1.55 * char_scale)
        cam.rotation_euler = (math.radians(90.0), 0.0, 0.0)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out_blend = OUT_DIR / f"{cat_id}_BingoDance.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend))
    print(f"[{cat_id}] Saved retargeted blend -> {out_blend}")

    if do_export_glb:
        export_cat_glb(cat_id, cat_title, arm, meta_template)

    return out_blend


def main():
    raw_args = [a for a in sys.argv[sys.argv.index("--") + 1 :]] if "--" in sys.argv else ["popo"]
    do_export_glb = "--export-glb" in raw_args
    args = [a for a in raw_args if not a.startswith("--")]
    if not args:
        args = ["popo"]
    targets = CAT_IDS if "all" in args else [a.lower() for a in args]

    meta_template = json.loads(BINGO_META.read_text(encoding="utf-8"))
    bingo_data = capture_bingo_motion(1, 156)

    for cat_id in targets:
        apply_motion_to_cat(
            cat_id,
            bingo_data,
            meta_template,
            step_twos=True,
            do_export_glb=do_export_glb,
        )


if __name__ == "__main__":
    main()
