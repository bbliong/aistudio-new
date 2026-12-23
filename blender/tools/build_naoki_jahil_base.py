"""
Builds the unified 3D base model for Naoki (`naoki-senyum-ke-jahil-3d.glb` and
`naoki-senyum-ke-jahil-3d.fbx`) directly in Blender so facial expressions,
warm-brown catchlight eyes, curved 3D eyelids, 3D mouth cavity/teeth/tongue,
teardrops, cheek blush, and 14 full-body + facial expression clips live inside
the model itself (portable across Blender, Unity, Unreal, and Three.js without
requiring JS-level GLSL shader overrides).
"""

import math
import os
import argparse
import hashlib
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

ROOT = Path(__file__).resolve().parents[2]
cli = argparse.ArgumentParser()
cli.add_argument("--source", type=Path, default=ROOT / "blender/library/naoki-jahil/source.glb")
cli.add_argument("--output", type=Path, default=ROOT / "production/candidates/naoki/r001")
cli.add_argument("--fbx", action="store_true", help="Also export FBX for interchange")
args = cli.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
folder = args.output.resolve()
if not (folder.is_relative_to(ROOT / "production/candidates/naoki") or
        folder.is_relative_to(ROOT / "blender/out")):
    cli.error("Use a candidate directory or blender/out")
if hashlib.sha256(args.source.read_bytes()).hexdigest() != "bb23efde0e75d2d6ebb02c9e1df71e63a12bbc153165eb3fa0dfa7e5793f7dd7":
    cli.error("Source differs from the original seven-rig Jahil model")
SRC_GLB = str(args.source.resolve())
OUT_GLB = str(folder / "naoki-senyum-ke-jahil-3d.glb")
OUT_FBX = str(folder / "naoki-senyum-ke-jahil-3d.fbx")
OUT_BLEND = str(folder / "Naoki.blend")
if any(Path(f).exists() for f in (OUT_BLEND, OUT_GLB, OUT_FBX, folder / "READY.json")):
    cli.error("Existing output or sealed package. Choose a fresh revision.")
folder.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Easing & Pose Library (matches naoki_expressions.js & naoki_jahil.js)
# ---------------------------------------------------------------------------

def clamp01(x):
    return 0.0 if x <= 0.0 else (1.0 if x >= 1.0 else float(x))


def smootherstep(t):
    x = clamp01(t)
    return x * x * x * (x * (x * 6.0 - 15.0) + 10.0)


def range_ease(t, a, b):
    if b <= a:
        return 1.0 if t >= b else 0.0
    return smootherstep((t - a) / (b - a))


def ease_out_back(t, overshoot=1.85):
    x = clamp01(t) - 1.0
    return 1.0 + (overshoot + 1.0) * x * x * x + overshoot * x * x


def lerp(a, b, t):
    return a + (b - a) * t


def evaluate_naoki_jahil(t_sec, duration=4.5):
    t_norm = ((t_sec % duration) + duration) % duration
    t = (t_norm / duration) * 4.5

    if t < 0.90:
        clip_time = lerp(0.0, 0.95, t / 0.90)
    elif t < 1.40:
        u = clamp01((t - 0.90) / (1.40 - 0.90))
        fast = 1.0 - math.pow(1.0 - u, 2.25)
        clip_time = lerp(1.0, 2.84, fast)
    elif t < 3.55:
        clip_time = lerp(2.84, 4.35, (t - 1.40) / (3.55 - 1.40))
    elif t < 4.12:
        u = smootherstep((t - 3.55) / (4.12 - 3.55))
        clip_time = lerp(2.84, 1.0, u / 0.82) if u < 0.82 else lerp(0.95, 0.0, (u - 0.82) / 0.18)
    else:
        clip_time = 0.0

    antic = range_ease(t, 0.30, 0.85) * (1.0 - range_ease(t, 0.86, 1.18))
    pop_raw = clamp01((t - 0.88) / 0.50)
    pop_back = ease_out_back(pop_raw, 1.85) if (0.88 <= t < 3.55) else 0.0
    pull_back = 1.0 - range_ease(t, 3.50, 4.20)
    cheeky = (pop_back if t < 3.50 else pull_back) * (1.0 if t >= 0.88 else 0.0)

    tease_env = range_ease(t, 1.28, 1.56) * (1.0 - range_ease(t, 3.30, 3.65))
    wiggle_phase = (t - 1.28) * math.pi * 2.0 * 1.55
    wiggle = tease_env * math.sin(wiggle_phase)
    bob = tease_env * (0.5 - 0.5 * math.cos(wiggle_phase * 2.0))
    breath = math.sin((t / 4.5) * math.pi * 2.0)

    hip_drop = -0.017 * antic + 0.016 * clamp01(cheeky) + 0.008 * bob + 0.002 * breath
    hip_sway = 0.010 * wiggle - 0.007 * antic
    hip_fwd = 0.012 * clamp01(cheeky) - 0.008 * antic

    head_pitch = 8.0 * antic - 10.5 * cheeky - 3.0 * bob - 0.8 * breath
    head_roll = 8.0 * antic - 21.0 * cheeky + 7.5 * wiggle
    head_yaw = -7.5 * antic + 12.0 * cheeky + 6.0 * wiggle

    neck_pitch = 3.5 * antic - 4.5 * clamp01(cheeky) - 1.5 * bob
    neck_roll = 3.0 * antic - 6.0 * clamp01(cheeky) + 2.5 * wiggle

    spine_pitch = 5.5 * antic + 7.5 * clamp01(cheeky) + 2.0 * bob + 1.2 * breath
    spine_roll = -3.0 * antic + 5.5 * clamp01(cheeky) - 3.2 * wiggle
    spine_yaw = 2.5 * antic - 4.5 * clamp01(cheeky) - 2.5 * wiggle

    arm_lift = clamp01(cheeky)
    arm_pop = max(0.0, cheeky)
    arm_sway = 4.5 * wiggle

    return clip_time, (hip_sway, hip_drop, hip_fwd), {
        "mixamorig:Hips": (0.0, 3.5 * wiggle, -2.5 * wiggle),
        "mixamorig:Spine": (spine_pitch * 0.45, spine_yaw * 0.4, spine_roll * 0.45),
        "mixamorig:Spine1": (spine_pitch * 0.25, spine_yaw * 0.3, spine_roll * 0.25),
        "mixamorig:Spine2": (spine_pitch * 0.55 + 0.9 * breath, spine_yaw * 0.3, spine_roll * 0.5),
        "mixamorig:Neck": (neck_pitch, 3.0 * wiggle, neck_roll),
        "mixamorig:Head": (head_pitch, head_yaw, head_roll),
        "mixamorig:LeftShoulder": (0.0, 0.0, -4.5 * arm_lift - 2.0 * bob + 2.0 * antic),
        "mixamorig:LeftArm": (lerp(16.0, -24.0, arm_pop) + 5.0 * antic - arm_sway * 0.5, 0.0, lerp(10.0, 34.0, arm_pop)),
        "mixamorig:LeftForeArm": (0.0, 0.0, lerp(22.0, 62.0, arm_pop) - 5.0 * antic + arm_sway),
        "mixamorig:LeftHand": (0.0, 0.0, -10.0 * arm_lift),
        "mixamorig:RightShoulder": (0.0, 0.0, 5.5 * arm_lift + 2.5 * bob - 2.0 * antic),
        "mixamorig:RightArm": (lerp(16.0, -32.0, arm_pop) + 5.0 * antic + arm_sway * 0.5, 0.0, lerp(-10.0, -42.0, arm_pop)),
        "mixamorig:RightForeArm": (0.0, 0.0, lerp(-22.0, -76.0, arm_pop) + 5.0 * antic + arm_sway),
        "mixamorig:RightHand": (0.0, 0.0, 12.0 * arm_lift),
    }


CURATED_EXPRESSIONS = [
    {
        "clip": "Naoki_Angry",
        "id": "angry",
        "dur": 3.0,
        "face": {"blinkTopL": 0.44, "blinkTopR": 0.44, "blinkBotL": 0.56, "blinkBotR": 0.56,
                 "browAngryL": 1.0, "browAngryR": 1.0, "lidAngry": 1.0, "snarl": 0.95},
        "pose": {"mixamorig:Hips": [4, 0, 0], "mixamorig:Spine": [6, 0, 0], "mixamorig:Spine2": [8, 0, 0],
                 "mixamorig:Neck": [4, 0, 0], "mixamorig:Head": [10, -4, 3],
                 "mixamorig:LeftArm": [-26, 0, 18], "mixamorig:LeftForeArm": [0, 0, 48],
                 "mixamorig:RightArm": [-26, 0, -18], "mixamorig:RightForeArm": [0, 0, -48]},
    },
    {
        "clip": "Naoki_Pout",
        "id": "pout_sulk",
        "dur": 3.2,
        "face": {"eyeLookX": -0.76, "eyeLookY": 0.18, "blinkTopL": 0.62, "blinkTopR": 0.62,
                 "blinkBotL": 0.65, "blinkBotR": 0.65, "browAngryL": 0.72, "browAngryR": 0.45,
                 "lidAngry": 0.55, "frown": 0.85},
        "pose": {"mixamorig:Spine": [2, -8, 0], "mixamorig:Spine2": [3, -10, 3],
                 "mixamorig:Neck": [2, -8, 0], "mixamorig:Head": [6, 18, -9],
                 "mixamorig:LeftArm": [-22, 0, 8], "mixamorig:LeftForeArm": [0, 0, 56],
                 "mixamorig:RightArm": [-22, 0, -8], "mixamorig:RightForeArm": [0, 0, -56]},
    },
    {
        "clip": "Naoki_Sad",
        "id": "sad",
        "dur": 3.4,
        "face": {"eyeLookY": -0.55, "blinkTopL": 0.62, "blinkTopR": 0.62,
                 "blinkBotL": 0.72, "blinkBotR": 0.72, "browSadL": 0.95, "browSadR": 0.95,
                 "lidSad": 0.85, "frown": 0.92},
        "pose": {"mixamorig:Spine": [8, 0, 0], "mixamorig:Spine2": [10, 0, 0],
                 "mixamorig:Neck": [7, 0, 0], "mixamorig:Head": [16, 4, 6],
                 "mixamorig:LeftShoulder": [0, 0, -4], "mixamorig:LeftArm": [16, 0, 12], "mixamorig:LeftForeArm": [0, 0, 12],
                 "mixamorig:RightShoulder": [0, 0, 4], "mixamorig:RightArm": [16, 0, -12], "mixamorig:RightForeArm": [0, 0, -12]},
    },
    {
        "clip": "Naoki_Cry",
        "id": "cry",
        "dur": 3.6,
        "face": {"blinkTopL": 0.0, "blinkTopR": 0.0, "blinkBotL": 0.18, "blinkBotR": 0.18,
                 "browSadL": 1.0, "browSadR": 1.0, "lidSad": 0.0, "tears": 1.0, "mouthOpen": 0.78, "frown": 0.85},
        "pose": {"mixamorig:Spine": [10, 0, 0], "mixamorig:Spine2": [12, 0, 0],
                 "mixamorig:Neck": [6, 0, 0], "mixamorig:Head": [-6, 0, 0],
                 "mixamorig:LeftArm": [-56, 0, 26], "mixamorig:LeftForeArm": [0, 0, 74],
                 "mixamorig:RightArm": [-56, 0, -26], "mixamorig:RightForeArm": [0, 0, -74]},
    },
    {
        "clip": "Naoki_Fear",
        "id": "fear",
        "dur": 3.2,
        "face": {"eyeLookX": 0.36, "eyeLookY": 0.38, "pupilShrink": 1.0, "browSadL": 0.85, "browSadR": 0.85,
                 "browLiftL": 0.45, "browLiftR": 0.45, "mouthO": 0.85, "mouthOpen": 0.35},
        "pose": {"mixamorig:Hips": [-6, 0, 0], "mixamorig:Spine": [-4, 0, 0], "mixamorig:Spine2": [-5, 0, 0],
                 "mixamorig:Neck": [-3, 0, 0], "mixamorig:Head": [-4, 6, 4],
                 "mixamorig:LeftArm": [-34, 0, 12], "mixamorig:LeftForeArm": [0, 0, 62],
                 "mixamorig:RightArm": [-34, 0, -12], "mixamorig:RightForeArm": [0, 0, -62]},
    },
    {
        "clip": "Naoki_Surprised",
        "id": "surprised",
        "dur": 2.8,
        "face": {"eyeLookY": 0.34, "pupilShrink": 0.55, "browLiftL": 1.0, "browLiftR": 1.0, "mouthO": 0.92, "mouthOpen": 0.40},
        "pose": {"mixamorig:Spine": [-4, 0, 0], "mixamorig:Spine2": [-5, 0, 0],
                 "mixamorig:Neck": [-2, 0, 0], "mixamorig:Head": [-4, 0, -5],
                 "mixamorig:LeftArm": [-40, 0, 44], "mixamorig:LeftForeArm": [0, 0, 38],
                 "mixamorig:RightArm": [-40, 0, -44], "mixamorig:RightForeArm": [0, 0, -38]},
    },
    {
        "clip": "Naoki_Laugh",
        "id": "laugh",
        "dur": 3.4,
        "face": {"blinkTopL": 0.0, "blinkTopR": 0.0, "blinkBotL": 0.14, "blinkBotR": 0.14, "lidHappy": 0.0,
                 "browLiftL": 0.45, "browLiftR": 0.45, "blush": 0.70, "mouthLaugh": 1.0, "mouthOpen": 0.85},
        "pose": {"mixamorig:Hips": [4, 0, 0], "mixamorig:Spine": [-4, 0, 0], "mixamorig:Spine2": [-6, 0, 0],
                 "mixamorig:Head": [-6, 0, 5],
                 "mixamorig:LeftArm": [-16, 0, 46], "mixamorig:LeftForeArm": [0, 0, 32],
                 "mixamorig:RightArm": [-16, 0, -46], "mixamorig:RightForeArm": [0, 0, -32]},
    },
    {
        "clip": "Naoki_Starstruck",
        "id": "starstruck",
        "dur": 3.4,
        "face": {"eyeLookY": 0.36, "sparkle": 1.0, "browLiftL": 0.85, "browLiftR": 0.85,
                 "blush": 0.75, "mouthLaugh": 0.90, "mouthOpen": 0.65},
        "pose": {"mixamorig:Spine": [-3, 0, 0], "mixamorig:Spine2": [-4, 0, 0],
                 "mixamorig:Neck": [-2, 0, 0], "mixamorig:Head": [-5, -4, 9],
                 "mixamorig:LeftArm": [-34, 0, 20], "mixamorig:LeftForeArm": [0, 0, 72],
                 "mixamorig:RightArm": [-34, 0, -20], "mixamorig:RightForeArm": [0, 0, -72]},
    },
    {
        "clip": "Naoki_Shy",
        "id": "shy",
        "dur": 3.2,
        "face": {"eyeLookX": 0.72, "eyeLookY": -0.25, "blinkTopL": 0.78, "blinkTopR": 0.78,
                 "blinkBotL": 0.64, "blinkBotR": 0.64, "lidHappy": 0.45,
                 "browSadL": 0.35, "browSadR": 0.35, "blush": 1.0, "smileSmall": 0.75},
        "pose": {"mixamorig:Spine": [3, -6, 0], "mixamorig:Spine2": [4, -8, -4],
                 "mixamorig:Neck": [4, -6, 0], "mixamorig:Head": [10, -14, -12],
                 "mixamorig:LeftArm": [-22, 0, -10], "mixamorig:LeftForeArm": [0, 0, 56],
                 "mixamorig:RightArm": [-22, 0, 10], "mixamorig:RightForeArm": [0, 0, -56]},
    },
    {
        "clip": "Naoki_Skeptical",
        "id": "skeptical",
        "dur": 3.0,
        "face": {"eyeLookX": 0.70, "eyeLookY": 0.22, "blinkTopL": 0.56, "blinkTopR": 0.88,
                 "blinkBotL": 0.64, "blinkBotR": 0.78, "browDropL": 0.75, "browLiftR": 0.65,
                 "smileSmall": 0.65},
        "pose": {"mixamorig:Spine": [2, 6, 0], "mixamorig:Spine2": [2, 8, -3],
                 "mixamorig:Head": [4, -12, 10],
                 "mixamorig:LeftArm": [-10, 0, 26], "mixamorig:LeftForeArm": [0, 0, 48],
                 "mixamorig:RightArm": [16, 0, -12], "mixamorig:RightForeArm": [0, 0, -28]},
    },
    {
        "clip": "Naoki_Confused",
        "id": "confused",
        "dur": 3.2,
        "face": {"eyeLookX": -0.58, "eyeLookY": 0.62, "blinkTopL": 0.88, "blinkTopR": 0.70,
                 "browLiftL": 0.75, "browAngryR": 0.35, "mouthO": 0.62},
        "pose": {"mixamorig:Spine": [2, 0, -4], "mixamorig:Spine2": [3, 4, -5],
                 "mixamorig:Neck": [2, 4, -5], "mixamorig:Head": [4, 8, -16],
                 "mixamorig:LeftArm": [-42, 0, 28], "mixamorig:LeftForeArm": [0, 0, 74],
                 "mixamorig:RightArm": [16, 0, -16], "mixamorig:RightForeArm": [0, 0, -16]},
    },
    {
        "clip": "Naoki_Sleepy",
        "id": "sleepy",
        "dur": 3.6,
        "face": {"eyeLookY": -0.52, "blinkTopL": 0.28, "blinkTopR": 0.28,
                 "blinkBotL": 0.56, "blinkBotR": 0.56, "browSadL": 0.45, "browSadR": 0.45,
                 "mouthO": 0.88, "mouthOpen": 0.85, "yawnMouth": True},
        "pose": {"mixamorig:Spine": [6, 0, 0], "mixamorig:Spine2": [8, 0, 0],
                 "mixamorig:Neck": [6, 0, 0], "mixamorig:Head": [15, 0, 7],
                 "mixamorig:LeftShoulder": [0, 0, -5], "mixamorig:LeftArm": [16, 0, 8], "mixamorig:LeftForeArm": [0, 0, 16],
                 "mixamorig:RightShoulder": [0, 0, 5], "mixamorig:RightArm": [16, 0, -8], "mixamorig:RightForeArm": [0, 0, -16]},
    },
    {
        "clip": "Naoki_Dizzy",
        "id": "dizzy",
        "dur": 3.4,
        "face": {"blinkTopL": 0.45, "blinkTopR": 0.72, "blinkBotL": 0.64, "blinkBotR": 0.76,
                 "browSadL": 0.4, "browLiftR": 0.5, "mouthO": 0.52, "mouthOpen": 0.45, "dizzyEyes": True},
        "pose": {"mixamorig:Spine": [3, 0, 6], "mixamorig:Spine2": [4, 4, 8],
                 "mixamorig:Neck": [3, 5, 5], "mixamorig:Head": [6, 10, 12],
                 "mixamorig:LeftArm": [-24, 0, 48], "mixamorig:LeftForeArm": [0, 0, 32],
                 "mixamorig:RightArm": [-24, 0, -48], "mixamorig:RightForeArm": [0, 0, -32]},
    },
]


# ---------------------------------------------------------------------------
# Atlas Painting + Skin Sampler Helpers
# ---------------------------------------------------------------------------

def linear_to_srgb_c(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * (max(c, 0.0) ** (1.0 / 2.4)) - 0.055


def build_face_sampler(naoki_obj):
    deps = bpy.context.evaluated_depsgraph_get()
    bvh = BVHTree.FromObject(naoki_obj, deps)
    me = naoki_obj.data
    uv_data = me.uv_layers.active.data if me.uv_layers.active else None
    col_data = me.color_attributes["Color"].data if "Color" in me.color_attributes else None

    base_img = None
    for m in me.materials:
        if m and m.name == "Naoki_Material" and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image and "baseColor" in n.image.name.lower():
                    base_img = n.image
                    break
    if base_img is not None:
        bw, bh = base_img.size
        base_px = np.array(base_img.pixels[:], dtype=np.float32).reshape(bh, bw, 4)[:, :, :3]
    else:
        bw, bh = 1, 1
        base_px = np.array([[[0.78, 0.36, 0.22]]], dtype=np.float32)

    def snap(bx, bz, normal_offset=0.0):
        hit, norm, idx, _ = bvh.ray_cast(Vector((bx, -0.75, bz)), Vector((0.0, 1.0, 0.0)))
        if hit is None:
            return Vector((bx, -0.35 + normal_offset, bz)), Vector((0.0, -1.0, 0.0))
        n = norm.normalized()
        if n.y > 0:
            n = -n
        return hit + n * normal_offset, n

    def sample_linear_rgb(bx, bz):
        hit, _, idx, _ = bvh.ray_cast(Vector((bx, -0.75, bz)), Vector((0.0, 1.0, 0.0)))
        if hit is None:
            return np.array([0.74, 0.33, 0.20], dtype=np.float32)
        poly = me.polygons[idx]
        l_ids = list(poly.loop_indices)
        pts = [me.vertices[me.loops[li].vertex_index].co for li in l_ids]
        # Simple inverse-distance weights across polygon corners
        ws = np.array([1.0 / (max(1e-6, (hit - p).length)) for p in pts[:3]], dtype=np.float32)
        ws /= ws.sum()
        if poly.material_index == 1 and col_data is not None:
            cols = np.array([col_data[li].color[:3] for li in l_ids[:3]], dtype=np.float32)
            return (cols * ws[:, None]).sum(axis=0)
        if uv_data is not None:
            uvs = np.array([uv_data[li].uv[:] for li in l_ids[:3]], dtype=np.float32)
            uv = (uvs * ws[:, None]).sum(axis=0)
            px = int(np.clip(uv[0] * bw, 0, bw - 1))
            py = int(np.clip(uv[1] * bh, 0, bh - 1))
            return base_px[py, px]
        return np.array([0.74, 0.33, 0.20], dtype=np.float32)

    return bvh, snap, sample_linear_rgb


def make_face3d_atlas(sample_linear_rgb):
    """Creates a clean 1024x1024 RGBA atlas with 4 regions:
       (0,0)-(0.5,0.5): Warm-brown iris + glossy catchlights
       (0.5,0)-(1.0,0.5): Off-white sclera + dark lash upper/lower lid skin
       (0,0.5)-(0.5,1.0): Cheek-matched mouth cover, teeth, tongue, tears, sparkle
       (0.5,0.5)-(1.0,1.0): Soft rosy blush (used with BLEND material)
    """
    W = 1024
    # Store linear pixels directly for Blender image buffer (color_space='Non-Color' -> no, sRGB!)
    img = bpy.data.images.new("naoki_face3d_atlas", width=W, height=W, alpha=True)
    # Paint using sRGB [0..1] array, then convert to linear for Blender RGBA pixels
    arr = np.zeros((W, W, 4), dtype=np.float32)

    # Sample actual Naoki skin colors from the BVH (all samples are Linear RGB in Blender -> convert to sRGB for atlas!)
    s_top = np.array([linear_to_srgb_c(c) for c in sample_linear_rgb(0.168, 1.355)], dtype=np.float32)
    s_bot = np.array([linear_to_srgb_c(c) for c in sample_linear_rgb(0.168, 1.132)], dtype=np.float32)
    s_m_l = np.array([linear_to_srgb_c(c) for c in sample_linear_rgb(-0.085, 1.045)], dtype=np.float32)
    s_m_c = np.array([linear_to_srgb_c(c) for c in sample_linear_rgb(0.0, 1.028)], dtype=np.float32)
    s_m_t = np.array([linear_to_srgb_c(c) for c in sample_linear_rgb(0.0, 1.125)], dtype=np.float32)
    skin_upper = np.clip(s_top * 0.45 + np.array([0.898, 0.635, 0.515]) * 0.55, 0.0, 1.0)
    skin_lower = np.clip(s_bot * 0.45 + np.array([0.865, 0.592, 0.482]) * 0.55, 0.0, 1.0)
    skin_mouth = np.clip(((s_m_l + s_m_c + s_m_t) / 3.0) * 0.55 + np.array([0.875, 0.602, 0.490]) * 0.45, 0.0, 1.0)

    yy, xx = np.mgrid[0:W, 0:W].astype(np.float32)
    u = xx / W
    v = yy / W

    # Quadrant A (u in [0..0.5], v in [0..0.5]): Warm Rich Brown Iris & Pupil + Crisp Catchlights
    lu = (u - 0.25) / 0.22
    lv = (v - 0.25) / 0.22
    r_iris = np.sqrt(lu * lu + lv * lv)
    mask_iris = (u < 0.5) & (v < 0.5)
    t_ring = np.clip((r_iris - 0.44) / 0.50, 0.0, 1.0)
    iris_rgb = (1.0 - t_ring[..., None]) * np.array([0.115, 0.048, 0.032]) + t_ring[..., None] * np.array([0.315, 0.155, 0.098])
    g1 = np.exp(-((lu + 0.28) ** 2 + (lv - 0.28) ** 2) / (0.165 ** 2))
    g2 = np.exp(-((lu - 0.24) ** 2 + (lv + 0.24) ** 2) / (0.10 ** 2))
    glint = np.clip(g1 * 1.45 + g2 * 0.85, 0.0, 1.0)
    iris_rgb = iris_rgb * (1.0 - glint[..., None]) + np.array([0.99, 0.985, 0.98]) * glint[..., None]
    iris_a = np.where(r_iris <= 0.98, 1.0, 0.0)
    arr[mask_iris, :3] = iris_rgb[mask_iris]
    arr[mask_iris, 3] = iris_a[mask_iris]

    # Quadrant B1 (u in [0.5..0.75], v in [0..0.25]): Soft Sclera
    su = (u - 0.625) / 0.115
    sv = (v - 0.125) / 0.115
    sr = np.sqrt(su * su + sv * sv)
    m_scl = (u >= 0.5) & (u < 0.75) & (v < 0.25)
    scl_shade = np.clip((sv - 0.35) / 0.65, 0.0, 1.0) * 0.10
    arr[m_scl, 0] = 0.965 - scl_shade[m_scl]
    arr[m_scl, 1] = 0.958 - scl_shade[m_scl]
    arr[m_scl, 2] = 0.950 - scl_shade[m_scl]
    arr[m_scl, 3] = np.where(sr[m_scl] <= 0.98, 1.0, 0.0)

    # Quadrant B2 (u in [0.75..1.0], v in [0..0.25]): Eyelid skin + dark cartoon lash edge at bottom
    m_lid_top = (u >= 0.75) & (v < 0.25)
    lt_v = (v - 0.0) / 0.25  # 0 at bottom rim (lash), 1 at top edge
    lid_col = (1.0 - lt_v[..., None]) * skin_lower + lt_v[..., None] * skin_upper
    lash = np.clip(1.0 - np.clip((lt_v - 0.11) / 0.05, 0.0, 1.0), 0.0, 1.0)
    lid_col = lid_col * (1.0 - lash[..., None]) + np.array([0.21, 0.095, 0.078]) * lash[..., None]
    arr[m_lid_top, :3] = lid_col[m_lid_top]
    arr[m_lid_top, 3] = 1.0

    # Quadrant B3 (u in [0.5..1.0], v in [0.25..0.5]): Mouth cover skin (matched to LowerFace)
    m_mcov = (u >= 0.5) & (v >= 0.25) & (v < 0.5)
    arr[m_mcov, :3] = skin_mouth
    arr[m_mcov, 3] = 1.0

    # Quadrant C1 (u in [0..0.16], v in [0.5..0.75]): Dark Mouth Cavity (#481210)
    m_cav = (u < 0.16) & (v >= 0.5) & (v < 0.75)
    arr[m_cav, :3] = np.array([0.34, 0.085, 0.08])
    arr[m_cav, 3] = 1.0

    # Quadrant C2 (u in [0.16..0.32], v in [0.5..0.75]): Pink Tongue (#F0706C)
    m_tng = (u >= 0.16) & (u < 0.32) & (v >= 0.5) & (v < 0.75)
    arr[m_tng, :3] = np.array([0.95, 0.44, 0.42])
    arr[m_tng, 3] = 1.0

    # Quadrant C3 (u in [0.32..0.5], v in [0.5..0.75]): Teeth Ivory (#FDF8EE)
    m_tth = (u >= 0.32) & (u < 0.5) & (v >= 0.5) & (v < 0.75)
    arr[m_tth, :3] = np.array([0.985, 0.96, 0.91])
    arr[m_tth, 3] = 1.0

    # Quadrant C4 (u in [0..0.25], v in [0.75..1.0]): Glossy Sky-Blue Tear
    tu = (u - 0.125) / 0.105
    tv = (v - 0.875) / 0.105
    # Teardrop pin shape: narrower top, rounder bottom
    tv_pin = tv * np.where(tv > 0, 1.0 + 0.5 * tv, 1.0)
    tr = np.sqrt(tu * tu + tv_pin * tv_pin)
    m_tear = (u < 0.25) & (v >= 0.75)
    t_gl = np.exp(-((tu + 0.25) ** 2 + (tv - 0.18) ** 2) / (0.22 ** 2))
    tear_col = np.array([0.55, 0.85, 1.0]) * (1.0 - t_gl[..., None] * 0.7) + np.array([0.98, 0.99, 1.0]) * (t_gl[..., None] * 0.7)
    arr[m_tear, :3] = tear_col[m_tear]
    arr[m_tear, 3] = np.where(tr[m_tear] <= 0.96, 1.0, 0.0)

    # Quadrant C5 (u in [0.25..0.5], v in [0.75..1.0]): Starburst Catchlight Star
    sp_u = (u - 0.375) / 0.11
    sp_v = (v - 0.875) / 0.11
    star_d = np.minimum(
        np.abs(sp_u) ** 0.7 + np.abs(sp_v) ** 2.2,
        np.abs(sp_u) ** 2.2 + np.abs(sp_v) ** 0.7,
    )
    m_star = (u >= 0.25) & (u < 0.5) & (v >= 0.75)
    arr[m_star, :3] = np.array([1.0, 0.995, 0.98])
    arr[m_star, 3] = np.where((np.sqrt(sp_u ** 2 + sp_v ** 2) <= 0.45) | (star_d <= 0.55), 1.0, 0.0)[m_star]

    # Quadrant D (u in [0.5..1.0], v in [0.5..1.0]): Soft Rosy Blush (Alpha Blend)
    bu = (u - 0.75) / 0.22
    bv = (v - 0.75) / 0.22
    br = np.sqrt(bu * bu + bv * bv)
    m_blush = (u >= 0.5) & (v >= 0.5)
    arr[m_blush, :3] = np.array([0.98, 0.39, 0.36])
    arr[m_blush, 3] = np.clip((1.0 - np.clip((br - 0.15) / 0.82, 0.0, 1.0)) ** 1.6, 0.0, 1.0)[m_blush] * 0.65

    # Write sRGB pixels directly into Blender's sRGB image buffer (avoid double gamma darkening!)
    img.pixels.foreach_set(arr.astype(np.float32).ravel())
    img.pack()
    return img


# ---------------------------------------------------------------------------
# Procedural 3D Face Part Mesh Builder (Curve-fitted onto Naoki_Senyum)
# ---------------------------------------------------------------------------

def build_face3d_object(naoki_obj, arm_obj, snap, atlas_img):
    """Builds Naoki_Face3D mesh parented/weighted to SmartRigArmature mixamorig:Head."""
    verts = []
    faces = []
    uvs_per_face = []
    mat_idx_per_face = []

    # Track per-part vertex index ranges for crisp Shape Keys!
    groups = {}

    def add_grid(part_name, cols, rows, pos_fn, uv_fn, mat_idx=0):
        start_v = len(verts)
        for j in range(rows + 1):
            tv = j / rows
            for i in range(cols + 1):
                tu = i / cols
                verts.append(pos_fn(tu, tv))
        for j in range(rows):
            for i in range(cols):
                v0 = start_v + j * (cols + 1) + i
                v1 = v0 + 1
                v2 = v0 + (cols + 1) + 1
                v3 = v0 + (cols + 1)
                faces.append((v0, v1, v2, v3))
                u00 = uv_fn(i / cols, j / rows)
                u10 = uv_fn((i + 1) / cols, j / rows)
                u11 = uv_fn((i + 1) / cols, (j + 1) / rows)
                u01 = uv_fn(i / cols, (j + 1) / rows)
                uvs_per_face.append([u00, u10, u11, u01])
                mat_idx_per_face.append(mat_idx)
        groups[part_name] = list(range(start_v, len(verts)))

    # 1. Curved Sclera + Iris + Upper/Lower Lids + Sparkles for L (+x) and R (-x)
    # EYE BOX in Blender coords: cx = 0.170, cy_z = 1.242, rx = 0.088, ry = 0.086
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        ecx = 0.170 * sgn
        ecz = 1.242

        # Sclera disc (almond oval strictly inside painted eye socket)
        def pos_sclera(u, v, _ecx=ecx, _ecz=ecz):
            ang = u * math.pi * 2.0
            rad = 0.15 + 0.85 * v
            bx = _ecx + math.cos(ang) * 0.082 * rad
            bz = _ecz + math.sin(ang) * 0.080 * rad
            # Recess the neutral sclera past the curvature of the cheeks.
            p, _ = snap(bx, bz, -0.015)
            return p

        def uv_sclera(u, v):
            ang = u * math.pi * 2.0
            rad = 0.15 + 0.85 * v
            return (0.625 + math.cos(ang) * 0.108 * rad, 0.125 + math.sin(ang) * 0.108 * rad)

        add_grid(f"Sclera_{side}", 16, 4, pos_sclera, uv_sclera, mat_idx=0)

        # Iris disc (with glossy brown gradient + highlights)
        def pos_iris(u, v, _ecx=ecx, _ecz=ecz, _sgn=sgn):
            ang = u * math.pi * 2.0
            rad = 0.10 + 0.90 * v
            bx = _ecx - 0.012 * _sgn + math.cos(ang) * 0.041 * rad
            bz = _ecz + math.sin(ang) * 0.044 * rad
            p, _ = snap(bx, bz, -0.0040)
            return p

        def uv_iris(u, v):
            ang = u * math.pi * 2.0
            rad = 0.10 + 0.90 * v
            return (0.25 + math.cos(ang) * 0.21 * rad, 0.25 + math.sin(ang) * 0.21 * rad)

        add_grid(f"Iris_{side}", 14, 3, pos_iris, uv_iris, mat_idx=0)

        # Starburst Sparkle (hidden inside head at Basis)
        def pos_sparkle(u, v, _ecx=ecx, _ecz=ecz, _sgn=sgn):
            bx = _ecx - 0.012 * _sgn + (u - 0.5) * 0.004
            bz = _ecz + (v - 0.5) * 0.004
            p, _ = snap(bx, bz, -0.005)
            return p

        add_grid(f"Sparkle_{side}", 2, 2, pos_sparkle, lambda u, v: (0.25 + u * 0.24, 0.75 + v * 0.24), mat_idx=0)

        # Upper Eyelid (curved almond top lid covering full 0.096 x 0.098 eye socket!)
        def pos_lid_top(u, v, _ecx=ecx, _ecz=ecz):
            xr = (u - 0.5) * 2.0
            bx = _ecx + xr * 0.096
            sock_top = _ecz + 0.098 * math.sqrt(max(0.0, 1.0 - xr * xr))
            bz = lerp(sock_top - 0.006, sock_top, v)
            p, _ = snap(bx, bz, -0.0045)
            return p

        add_grid(f"LidTop_{side}", 14, 3, pos_lid_top, lambda u, v: (0.76 + u * 0.22, 0.01 + v * 0.22), mat_idx=0)

        # Lower Eyelid (curved almond bottom lid covering full bottom eye socket! v=0 is lash rim at top -> 1-v!)
        def pos_lid_bot(u, v, _ecx=ecx, _ecz=ecz):
            xr = (u - 0.5) * 2.0
            bx = _ecx + xr * 0.094
            sock_bot = _ecz - 0.094 * math.sqrt(max(0.0, 1.0 - xr * xr))
            bz = lerp(sock_bot + 0.005, sock_bot, v)
            p, _ = snap(bx, bz, -0.0045)
            return p

        add_grid(f"LidBot_{side}", 14, 3, pos_lid_bot, lambda u, v: (0.76 + u * 0.22, 0.055 + (1.0 - v) * 0.175), mat_idx=0)

        # Sky-blue Teardrop on cheek (shrunk behind cheek at Basis)
        def pos_tear(u, v, _sgn=sgn):
            bx = 0.195 * _sgn + (u - 0.5) * 0.004
            bz = 1.112 + (v - 0.5) * 0.004
            p, _ = snap(bx, bz, -0.005)
            return p

        add_grid(f"Tear_{side}", 4, 4, pos_tear, lambda u, v: (0.01 + u * 0.23, 0.76 + v * 0.23), mat_idx=0)

        # Soft Rosy Cheek Blush (alpha-blended mat_idx=1, shrunk behind cheek at Basis)
        def pos_blush(u, v, _sgn=sgn):
            bx = 0.215 * _sgn + (u - 0.5) * 0.006
            bz = 1.102 + (v - 0.5) * 0.006
            p, _ = snap(bx, bz, -0.005)
            return p

        add_grid(f"Blush_{side}", 4, 4, pos_blush, lambda u, v: (0.51 + u * 0.48, 0.51 + v * 0.48), mat_idx=1)

    # 2. Mouth System (tucked behind Naoki_LowerFace at Basis so frame 0 looks 100% original!)
    # Mouth Cover plate (smooth OVAL skin collar matched to Naoki_LowerFace around z=1.080)
    def pos_mouth_cover(u, v):
        ang = u * math.pi * 2.0
        rad = 0.15 + 0.85 * v
        bx = math.cos(ang) * 0.004 * rad
        bz = 1.082 + math.sin(ang) * 0.002 * rad
        p, _ = snap(bx, bz, -0.005)
        return p

    add_grid("MouthCover", 16, 6, pos_mouth_cover, lambda u, v: (0.55 + u * 0.40, 0.28 + v * 0.18), mat_idx=0)

    # Mouth Cavity (dark maroon inner mouth)
    def pos_cavity(u, v):
        ang = u * math.pi * 2.0
        rad = 0.2 + 0.8 * v
        bx = math.cos(ang) * 0.003 * rad
        bz = 1.078 + math.sin(ang) * 0.002 * rad
        p, _ = snap(bx, bz, -0.005)
        return p

    add_grid("MouthCavity", 14, 2, pos_cavity, lambda u, v: (0.04 + u * 0.08, 0.54 + v * 0.16), mat_idx=0)

    # Mouth Tongue (pink lower curve inside cavity)
    def pos_tongue(u, v):
        bx = (u - 0.5) * 0.004
        bz = 1.072 + (v - 0.5) * 0.002
        p, _ = snap(bx, bz, -0.005)
        return p

    add_grid("MouthTongue", 8, 2, pos_tongue, lambda u, v: (0.18 + u * 0.10, 0.54 + v * 0.16), mat_idx=0)

    # Mouth Teeth (ivory tooth bar for snarl/grin)
    def pos_teeth(u, v):
        bx = (u - 0.5) * 0.004
        bz = 1.082 + (v - 0.5) * 0.002
        p, _ = snap(bx, bz, -0.005)
        return p

    add_grid("MouthTeeth", 10, 2, pos_teeth, lambda u, v: (0.34 + u * 0.12, 0.54 + v * 0.16), mat_idx=0)

    # Mouth Frown / Smile Line (dark crisp stroke, reshaped per expression!)
    def pos_lip_line(u, v):
        bx = (u - 0.5) * 0.004
        bz = 1.080 + (v - 0.5) * 0.001
        p, _ = snap(bx, bz, -0.005)
        return p

    add_grid("MouthLine", 14, 1, pos_lip_line, lambda u, v: (0.04 + u * 0.08, 0.54 + v * 0.16), mat_idx=0)

    # Create Blender Mesh + Object
    me = bpy.data.meshes.new("Naoki_Face3D_Mesh")
    me.from_pydata([v[:] for v in verts], [], faces)
    uv_layer = me.uv_layers.new(name="UVMap")
    for fi, poly in enumerate(me.polygons):
        poly.material_index = mat_idx_per_face[fi]
        poly.use_smooth = True
        for k, li in enumerate(poly.loop_indices):
            uv_layer.data[li].uv = uvs_per_face[fi][k]

    # Create crisp PBR materials matching Naoki_Material
    mat_clip = bpy.data.materials.new("Naoki_Face3D_Mat")
    mat_clip.use_nodes = True
    mat_clip.blend_method = "CLIP"
    mat_clip.alpha_threshold = 0.5
    nt = mat_clip.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = 0.55
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = atlas_img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])

    mat_blend = bpy.data.materials.new("Naoki_Face3D_BlushMat")
    mat_blend.use_nodes = True
    mat_blend.blend_method = "BLEND"
    nt2 = mat_blend.node_tree
    bsdf2 = nt2.nodes["Principled BSDF"]
    bsdf2.inputs["Roughness"].default_value = 0.65
    tex2 = nt2.nodes.new("ShaderNodeTexImage")
    tex2.image = atlas_img
    nt2.links.new(tex2.outputs["Color"], bsdf2.inputs["Base Color"])
    nt2.links.new(tex2.outputs["Alpha"], bsdf2.inputs["Alpha"])

    me.materials.append(mat_clip)
    me.materials.append(mat_blend)
    me.update()

    face_obj = bpy.data.objects.new("Naoki_Face3D", me)
    bpy.context.collection.objects.link(face_obj)
    face_obj.parent = arm_obj
    mod = face_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    vg = face_obj.vertex_groups.new(name="mixamorig:Head")
    vg.add(list(range(len(verts))), 1.0, "REPLACE")

    # Helper to create & author relative Shape Keys cleanly
    face_obj.shape_key_add(name="Basis", from_mix=False)
    basis_co = [v.co.copy() for v in me.vertices]

    def make_sk(sk_name, editor_fn):
        sk = face_obj.shape_key_add(name=sk_name, from_mix=False)
        for vi, bco in enumerate(basis_co):
            sk.data[vi].co = bco.copy()
        editor_fn(sk)
        return sk

    def set_part(sk, part_name, cols, rows, pos_fn):
        idxs = groups[part_name]
        k = 0
        for j in range(rows + 1):
            tv = j / rows
            for i in range(cols + 1):
                tu = i / cols
                sk.data[idxs[k]].co = pos_fn(tu, tv)
                k += 1

    # --- Shape Keys on Naoki_Face3D ---
    # 1. EyeActive: Sclera tighter inside socket (0.088x0.087) at +4.0mm, Iris at +5.4mm
    def ed_eye_active(sk):
        for side, sgn in (("L", 1.0), ("R", -1.0)):
            ecx, ecz = 0.170 * sgn, 1.242
            set_part(sk, f"Sclera_{side}", 16, 4,
                     lambda u, v, _cx=ecx, _cz=ecz: snap(_cx + math.cos(u * math.pi * 2) * 0.088 * (0.15 + 0.85 * v),
                                                         _cz + math.sin(u * math.pi * 2) * 0.087 * (0.15 + 0.85 * v), 0.0040)[0])
            set_part(sk, f"Iris_{side}", 14, 3,
                     lambda u, v, _cx=ecx, _cz=ecz, _s=sgn: snap(_cx - 0.012 * _s + math.cos(u * math.pi * 2) * 0.042 * (0.10 + 0.90 * v),
                                                                 _cz + math.sin(u * math.pi * 2) * 0.045 * (0.10 + 0.90 * v), 0.0054)[0])
    make_sk("EyeActive", ed_eye_active)

    # 2. Gaze Direction keys
    for sk_name, dx_mult, dz_off in (
        ("LookLeft", -0.024, 0.0),
        ("LookRight", 0.024, 0.0),
        ("LookUp", 0.0, 0.020),
        ("LookDown", 0.0, -0.020),
    ):
        def ed_gaze(sk, _dx=dx_mult, _dz=dz_off):
            for side, sgn in (("L", 1.0), ("R", -1.0)):
                ecx, ecz = 0.170 * sgn, 1.242
                idxs = groups[f"Iris_{side}"]
                k = 0
                for j in range(4):
                    rad = 0.10 + 0.90 * (j / 3.0)
                    for i in range(15):
                        ang = (i / 14.0) * math.pi * 2.0
                        bx0 = ecx - 0.012 * sgn + math.cos(ang) * 0.042 * rad
                        bz0 = ecz + math.sin(ang) * 0.045 * rad
                        p0, _ = snap(bx0, bz0, 0.0054)
                        p1, _ = snap(bx0 + _dx, bz0 + _dz, 0.0055)
                        sk.data[idxs[k]].co = basis_co[idxs[k]] + (p1 - p0)
                        k += 1
        make_sk(sk_name, ed_gaze)

    # 3. PupilShrink
    def ed_shrink(sk):
        for side, sgn in (("L", 1.0), ("R", -1.0)):
            ecx, ecz = 0.170 * sgn, 1.242
            idxs = groups[f"Iris_{side}"]
            k = 0
            for j in range(4):
                rad = 0.10 + 0.90 * (j / 3.0)
                for i in range(15):
                    ang = (i / 14.0) * math.pi * 2.0
                    bx0 = ecx - 0.012 * sgn + math.cos(ang) * 0.042 * rad
                    bz0 = ecz + math.sin(ang) * 0.045 * rad
                    bx1 = ecx - 0.012 * sgn + math.cos(ang) * 0.033 * rad
                    bz1 = ecz + math.sin(ang) * 0.035 * rad
                    p0, _ = snap(bx0, bz0, 0.0054)
                    p1, _ = snap(bx1, bz1, 0.0054)
                    sk.data[idxs[k]].co = basis_co[idxs[k]] + (p1 - p0)
                    k += 1
    make_sk("PupilShrink", ed_shrink)

    # 4. EyeSparkle (crisp starburst catchlight proud over iris!)
    def ed_sparkle(sk):
        for side, sgn in (("L", 1.0), ("R", -1.0)):
            ecx, ecz = 0.170 * sgn, 1.242
            set_part(sk, f"Sparkle_{side}", 2, 2,
                     lambda u, v, _cx=ecx, _cz=ecz, _s=sgn: snap(_cx - 0.016 * _s + (u - 0.5) * 0.048,
                                                                 _cz - 0.008 + (v - 0.5) * 0.048, 0.0076)[0])
    make_sk("EyeSparkle", ed_sparkle)

    # 5. Eyelids per side (L / R): wider than Sclera (0.097x0.099 vs 0.088x0.087) -> zero white border ring!
    for side, sgn in (("L", 1.0), ("R", -1.0)):
        ecx, ecz = 0.170 * sgn, 1.242

        def ed_blink_top(sk, _cx=ecx, _cz=ecz, _sd=side):
            def fn(u, v):
                xr = (u - 0.5) * 2.0
                bx = _cx + xr * 0.097
                el = math.sqrt(max(0.0, 1.0 - xr * xr))
                sock_top = _cz + 0.099 * el
                bz_bot = _cz - 0.022 * el
                return snap(bx, lerp(bz_bot, sock_top, v), 0.0074)[0]
            set_part(sk, f"LidTop_{_sd}", 14, 3, fn)
        make_sk(f"BlinkTop_{side}", ed_blink_top)

        def ed_squint_top(sk, _cx=ecx, _cz=ecz, _sd=side):
            def fn(u, v):
                xr = (u - 0.5) * 2.0
                bx = _cx + xr * 0.097
                el = math.sqrt(max(0.0, 1.0 - xr * xr))
                sock_top = _cz + 0.099 * el
                bz_bot = _cz + 0.032 * el
                return snap(bx, lerp(bz_bot, sock_top, v), 0.0074)[0]
            set_part(sk, f"LidTop_{_sd}", 14, 3, fn)
        make_sk(f"HalfLidTop_{side}", ed_squint_top)

        def ed_blink_bot(sk, _cx=ecx, _cz=ecz, _sd=side):
            def fn(u, v):
                xr = (u - 0.5) * 2.0
                bx = _cx + xr * 0.096
                el = math.sqrt(max(0.0, 1.0 - xr * xr))
                sock_bot = _cz - 0.096 * el
                bz_top = _cz - 0.016 * el
                return snap(bx, lerp(bz_top, sock_bot, v), 0.0078)[0]
            set_part(sk, f"LidBot_{_sd}", 14, 3, fn)
        make_sk(f"BlinkBot_{side}", ed_blink_bot)

    # Mood tilt modifiers for LidTop
    def make_lid_mood(sk_name, tilt_fn):
        def ed(sk):
            for side, sgn in (("L", 1.0), ("R", -1.0)):
                ecx, ecz = 0.170 * sgn, 1.242
                idxs = groups[f"LidTop_{side}"]
                k = 0
                for j in range(4):
                    tv = j / 3.0
                    for i in range(15):
                        xr = (i / 14.0 - 0.5) * 2.0
                        bx = ecx + xr * 0.097
                        inner = xr * sgn
                        dz_bot = tilt_fn(inner) * (1.0 - tv) * math.sqrt(max(0.0, 1.0 - xr * xr))
                        p0, _ = snap(bx, ecz + 0.032, 0.0074)
                        p1, _ = snap(bx, ecz + 0.032 + dz_bot, 0.0074)
                        sk.data[idxs[k]].co = basis_co[idxs[k]] + (p1 - p0)
                        k += 1
        make_sk(sk_name, ed)

    make_lid_mood("LidAngry", lambda inner: 0.028 * inner)
    make_lid_mood("LidSad", lambda inner: -0.022 * inner)
    make_lid_mood("LidHappy", lambda inner: 0.024 * (1.0 - inner * inner))

    # 6. Tears & Blush (11mm proud of rounded cheek bulge!)
    def ed_tears(sk):
        for side, sgn in (("L", 1.0), ("R", -1.0)):
            set_part(sk, f"Tear_{side}", 4, 4,
                     lambda u, v, _s=sgn: snap(0.195 * _s + (u - 0.5) * 0.044,
                                               1.124 + (v - 0.5) * 0.062, 0.0110)[0])
    make_sk("Tears", ed_tears)

    def ed_blush(sk):
        for side, sgn in (("L", 1.0), ("R", -1.0)):
            set_part(sk, f"Blush_{side}", 4, 4,
                     lambda u, v, _s=sgn: snap(0.212 * _s + (u - 0.5) * 0.115,
                                               1.126 + (v - 0.5) * 0.068, 0.0110)[0])
    make_sk("Blush", ed_blush)

    # 7. Mouth System Shape Keys (13.5mm proud oval cover + crisp cavity/tongue/teeth/lines cleanly in front of lip ridge!)
    def ed_mouth_active(sk):
        set_part(sk, "MouthCover", 16, 6,
                 lambda u, v: snap(math.cos(u * math.pi * 2) * 0.114 * (0.12 + 0.88 * v),
                                   1.084 + math.sin(u * math.pi * 2) * 0.048 * (0.12 + 0.88 * v), 0.0135)[0])
    make_sk("MouthActive", ed_mouth_active)

    def ed_mouth_open(sk):
        set_part(sk, "MouthCavity", 14, 2,
                 lambda u, v: snap(math.cos(u * math.pi * 2) * 0.056 * (0.2 + 0.8 * v),
                                   1.076 + math.sin(u * math.pi * 2) * 0.030 * (0.2 + 0.8 * v), 0.0148)[0])
        set_part(sk, "MouthTongue", 8, 2,
                 lambda u, v: snap((u - 0.5) * 0.060,
                                   1.055 + v * 0.018 * (1.0 - 0.5 * ((u - 0.5) * 2) ** 2), 0.0156)[0])
    make_sk("MouthOpen", ed_mouth_open)

    def ed_mouth_laugh(sk):
        set_part(sk, "MouthCavity", 14, 2,
                 lambda u, v: snap(math.cos(u * math.pi * 2) * 0.074 * (0.2 + 0.8 * v),
                                   1.078 + (math.sin(u * math.pi * 2) * 0.028 - 0.006 * math.cos(u * math.pi * 2) ** 2) * (0.2 + 0.8 * v), 0.0149)[0])
        set_part(sk, "MouthTongue", 8, 2,
                 lambda u, v: snap((u - 0.5) * 0.076,
                                   1.058 + v * 0.016 * (1.0 - 0.5 * ((u - 0.5) * 2) ** 2), 0.0157)[0])
    make_sk("MouthLaugh", ed_mouth_laugh)

    def ed_mouth_o(sk):
        set_part(sk, "MouthCavity", 14, 2,
                 lambda u, v: snap(math.cos(u * math.pi * 2) * 0.034 * (0.2 + 0.8 * v),
                                   1.075 + math.sin(u * math.pi * 2) * 0.032 * (0.2 + 0.8 * v), 0.0149)[0])
        set_part(sk, "MouthTongue", 8, 2,
                 lambda u, v: snap((u - 0.5) * 0.034,
                                   1.052 + v * 0.012, 0.0156)[0])
    make_sk("MouthO", ed_mouth_o)

    def ed_mouth_snarl(sk):
        set_part(sk, "MouthCavity", 14, 2,
                 lambda u, v: snap(math.cos(u * math.pi * 2) * 0.070 * (0.2 + 0.8 * v),
                                   1.076 + math.sin(u * math.pi * 2) * 0.018 * (0.2 + 0.8 * v), 0.0148)[0])
        set_part(sk, "MouthTeeth", 10, 2,
                 lambda u, v: snap((u - 0.5) * 0.114,
                                   1.076 + (v - 0.5) * 0.020, 0.0164)[0])
    make_sk("MouthSnarl", ed_mouth_snarl)

    def ed_mouth_frown(sk):
        def fn(u, v):
            xr = (u - 0.5) * 2.0
            bx = xr * 0.066
            bz = 1.084 - 0.016 * (xr * xr) + (v - 0.5) * 0.0055
            return snap(bx, bz, 0.0162)[0]
        set_part(sk, "MouthLine", 14, 1, fn)
    make_sk("MouthFrown", ed_mouth_frown)

    def ed_smile_small(sk):
        def fn(u, v):
            xr = (u - 0.5) * 2.0
            bx = xr * 0.064
            bz = 1.074 + 0.014 * (xr * xr) + (v - 0.5) * 0.0050
            return snap(bx, bz, 0.0162)[0]
        set_part(sk, "MouthLine", 14, 1, fn)
    make_sk("SmileSmall", ed_smile_small)

    return face_obj


def add_brow_shape_keys_to_naoki(naoki_obj):
    """Adds real 3D eyebrow shape keys directly to Naoki_Senyum forehead verts."""
    me = naoki_obj.data
    if not me.shape_keys:
        naoki_obj.shape_key_add(name="Basis", from_mix=False)
    basis_co = [v.co.copy() for v in me.vertices]

    def add_brow_sk(name, side_sign, inner_dz, outer_dz):
        sk = naoki_obj.shape_key_add(name=name, from_mix=False)
        for vi, bco in enumerate(basis_co):
            co = bco.copy()
            # Target forehead brow band on side_sign (+1 L, -1 R): bx ~ 0.168*sgn, by < -0.17, bz in [1.34..1.49]
            if bco.x * side_sign > 0.03 and bco.y < -0.16 and 1.33 <= bco.z <= 1.49:
                dx = (bco.x * side_sign - 0.168) / 0.125
                dz = (bco.z - 1.412) / 0.068
                r2 = dx * dx + dz * dz
                if r2 < 1.0:
                    w = (1.0 - r2) ** 2
                    t_out = clamp01((dx + 0.7) / 1.4)
                    co.z += w * lerp(inner_dz, outer_dz, t_out)
            sk.data[vi].co = co

    for side, sgn in (("L", 1.0), ("R", -1.0)):
        add_brow_sk(f"BrowLift_{side}", sgn, 0.024, 0.020)
        add_brow_sk(f"BrowDrop_{side}", sgn, -0.018, -0.014)
        add_brow_sk(f"BrowAngry_{side}", sgn, -0.028, 0.014)
        add_brow_sk(f"BrowSad_{side}", sgn, 0.024, -0.012)


# ---------------------------------------------------------------------------
# Multi-Clip Bake Helper (NLA tracks across Armatures + Shape Keys)
# ---------------------------------------------------------------------------

def bake_curated_expression_nla(expr, arm_senyum, naoki_obj, face_obj, hidden_objs, fps=24):
    clip_name = expr["clip"]
    dur = expr["dur"]
    n_frames = int(round(dur * fps))
    frames = list(range(0, n_frames + 1))

    # Create dedicated Actions per animated object & push onto NLA track named clip_name
    act_arm = bpy.data.actions.new(f"{clip_name}__arm")
    act_naoki = bpy.data.actions.new(f"{clip_name}__naoki")
    act_face = bpy.data.actions.new(f"{clip_name}__face")

    # Ensure objects have animation_data + keyframe cleanly via action assignment
    if not arm_senyum.animation_data:
        arm_senyum.animation_data_create()
    arm_senyum.animation_data.action = act_arm

    if not naoki_obj.data.shape_keys.animation_data:
        naoki_obj.data.shape_keys.animation_data_create()
    naoki_obj.data.shape_keys.animation_data.action = act_naoki

    if not face_obj.data.shape_keys.animation_data:
        face_obj.data.shape_keys.animation_data_create()
    face_obj.data.shape_keys.animation_data.action = act_face

    # Cache rest quaternions
    rest_quats = {}
    for pb in arm_senyum.pose.bones:
        pb.rotation_mode = "QUATERNION"
        rest_quats[pb.name] = pb.rotation_quaternion.copy()

    f_cfg = expr["face"]
    p_cfg = expr["pose"]

    # Pre-zero all shape keys
    naoki_sks = naoki_obj.data.shape_keys.key_blocks
    face_sks = face_obj.data.shape_keys.key_blocks

    for f in frames:
        u = f / max(1, n_frames)
        up = smootherstep(u / 0.24)
        down = 1.0 - smootherstep((u - 0.76) / 0.24)
        bell = up if u < 0.24 else (down if u > 0.76 else 1.0)
        wave = bell * math.sin(u * math.pi * 6.0)
        tremble = bell * math.sin(u * math.pi * 18.0)

        # Body bones
        sway = tremble if expr["id"] == "fear" else wave
        for bname, rquat in rest_quats.items():
            if bname not in p_cfg and bname not in ("mixamorig:Head", "mixamorig:Spine2"):
                continue
            deg = list(p_cfg.get(bname, [0.0, 0.0, 0.0]))
            dx, dy, dz = deg[0] * bell, deg[1] * bell, deg[2] * bell
            if bname == "mixamorig:Head":
                if expr["id"] == "fear":
                    dy += 3.0 * sway; dz -= 2.0 * sway
                elif expr["id"] == "dizzy":
                    dx += 4.0 * sway; dy += 8.0 * sway; dz -= 12.0 * sway
                else:
                    dz -= 4.5 * sway
            elif bname == "mixamorig:Spine2":
                dz -= 2.0 * sway
            pb = arm_senyum.pose.bones[bname]
            e = Euler((math.radians(dx), math.radians(dy), math.radians(dz)), "ZYX")
            pb.rotation_quaternion = rquat @ e.to_quaternion()
            pb.keyframe_insert(data_path="rotation_quaternion", frame=f)

        # Brow shape keys on Naoki_Senyum
        for kname, target in (
            ("BrowLift_L", f_cfg.get("browLiftL", 0.0)),
            ("BrowLift_R", f_cfg.get("browLiftR", 0.0)),
            ("BrowDrop_L", f_cfg.get("browDropL", 0.0)),
            ("BrowDrop_R", f_cfg.get("browDropR", 0.0)),
            ("BrowAngry_L", f_cfg.get("browAngryL", 0.0)),
            ("BrowAngry_R", f_cfg.get("browAngryR", 0.0)),
            ("BrowSad_L", f_cfg.get("browSadL", 0.0)),
            ("BrowSad_R", f_cfg.get("browSadR", 0.0)),
        ):
            if kname in naoki_sks:
                naoki_sks[kname].value = target * bell
                naoki_sks[kname].keyframe_insert(data_path="value", frame=f)

        # Face3D activation envelope (steps in smoothly right at u=0.02..0.10 so parts never sit half-clipped)
        act_env = clamp01(bell * 5.0)
        ex = f_cfg.get("eyeLookX", 0.0) * bell
        ey = f_cfg.get("eyeLookY", 0.0) * bell
        if f_cfg.get("dizzyEyes"):
            ang = u * math.pi * 4.0
            ex = 0.85 * bell * math.cos(ang)
            ey = 0.72 * bell * math.sin(ang)
        elif expr["id"] == "fear":
            ex += 0.25 * tremble

        btl = lerp(1.0, f_cfg.get("blinkTopL", 1.0), bell)
        btr = lerp(1.0, f_cfg.get("blinkTopR", 1.0), bell)
        bbl = lerp(0.9, f_cfg.get("blinkBotL", 0.9), bell)
        bbr = lerp(0.9, f_cfg.get("blinkBotR", 0.9), bell)
        closed_l = clamp01(1.0 - btl)
        closed_r = clamp01(1.0 - btr)
        lower_l = clamp01(1.0 - bbl / 0.9)
        lower_r = clamp01(1.0 - bbr / 0.9)

        use_eye = 1.0 if (
            abs(f_cfg.get("eyeLookX", 0.0)) > 0.001 or abs(f_cfg.get("eyeLookY", 0.0)) > 0.001 or
            f_cfg.get("dizzyEyes") or f_cfg.get("pupilShrink", 0.0) > 0.0 or f_cfg.get("sparkle", 0.0) > 0.0 or
            f_cfg.get("blinkTopL", 1.0) < 0.95 or f_cfg.get("blinkTopR", 1.0) < 0.95 or
            f_cfg.get("blinkBotL", 0.9) < 0.85 or f_cfg.get("blinkBotR", 0.9) < 0.85
        ) else 0.0

        m_open = f_cfg.get("mouthOpen", 0.0)
        m_laugh = f_cfg.get("mouthLaugh", 0.0)
        m_o = f_cfg.get("mouthO", 0.0)
        m_snarl = f_cfg.get("snarl", 0.0)
        m_frown = f_cfg.get("frown", 0.0)
        m_smile = f_cfg.get("smileSmall", 0.0)
        yawn_mul = clamp01(bell * math.sin(clamp01((u - 0.14) / 0.72) * math.pi) * 1.15) if f_cfg.get("yawnMouth") else bell
        use_mouth = 1.0 if max(m_open, m_laugh, m_o, m_snarl, m_frown, m_smile) > 0.01 else 0.0

        vals = {
            "EyeActive": use_eye * act_env,
            "LookLeft": clamp01(-ex),
            "LookRight": clamp01(ex),
            "LookUp": clamp01(ey),
            "LookDown": clamp01(-ey),
            "PupilShrink": f_cfg.get("pupilShrink", 0.0) * bell,
            "EyeSparkle": f_cfg.get("sparkle", 0.0) * bell,
            "BlinkTop_L": clamp01((closed_l - 0.45) / 0.55) if closed_l > 0.45 else 0.0,
            "BlinkTop_R": clamp01((closed_r - 0.45) / 0.55) if closed_r > 0.45 else 0.0,
            "HalfLidTop_L": clamp01(closed_l / 0.45) if closed_l <= 0.45 else clamp01(1.0 - (closed_l - 0.45) / 0.55),
            "HalfLidTop_R": clamp01(closed_r / 0.45) if closed_r <= 0.45 else clamp01(1.0 - (closed_r - 0.45) / 0.55),
            "BlinkBot_L": max(lower_l, clamp01((closed_l - 0.65) / 0.35)),
            "BlinkBot_R": max(lower_r, clamp01((closed_r - 0.65) / 0.35)),
            "LidAngry": f_cfg.get("lidAngry", 0.0) * bell,
            "LidSad": f_cfg.get("lidSad", 0.0) * bell,
            "LidHappy": f_cfg.get("lidHappy", 0.0) * bell,
            "Tears": f_cfg.get("tears", 0.0) * act_env,
            "Blush": f_cfg.get("blush", 0.0) * act_env,
            "MouthActive": use_mouth * act_env,
            "MouthOpen": m_open * yawn_mul if (m_laugh == 0 and m_o == 0) else 0.0,
            "MouthLaugh": m_laugh * bell,
            "MouthO": m_o * yawn_mul,
            "MouthSnarl": m_snarl * bell,
            "MouthFrown": m_frown * bell * (1.0 - m_open * 0.5),
            "SmileSmall": m_smile * bell,
        }
        for kname, v in vals.items():
            if kname in face_sks:
                face_sks[kname].value = v
                face_sks[kname].keyframe_insert(data_path="value", frame=f)

    # Keyframe arm_senyum visible (1.0) cleanly inside this action
    arm_senyum.scale = (1.0, 1.0, 1.0)
    arm_senyum.keyframe_insert(data_path="scale", frame=0)
    arm_senyum.keyframe_insert(data_path="scale", frame=n_frames)

    # Keep transition armatures hidden during curated expressions via tiny scale action (meshes stay 1.0!)
    act_hide = bpy.data.actions.new(f"{clip_name}__hide")
    for ho in hidden_objs:
        if not ho.animation_data:
            ho.animation_data_create()
        ho.animation_data.action = act_hide
        ho.scale = (0.00007, 0.00007, 0.00007)
        ho.keyframe_insert(data_path="scale", frame=0)
        ho.keyframe_insert(data_path="scale", frame=n_frames)
        ho_slot = ho.animation_data.action_slot
        tr = ho.animation_data.nla_tracks.new()
        tr.name = clip_name
        st = tr.strips.new(clip_name, 0, act_hide)
        st.action_frame_start = 0
        st.action_frame_end = n_frames
        ho.animation_data.action = None
        if ho_slot:
            try:
                st.action_slot = ho_slot
            except Exception:
                pass

    # Push strips onto NLA tracks with matching name clip_name
    for target_ad, act_obj in (
        (arm_senyum.animation_data, act_arm),
        (naoki_obj.data.shape_keys.animation_data, act_naoki),
        (face_obj.data.shape_keys.animation_data, act_face),
    ):
        sl = target_ad.action_slot
        tr = target_ad.nla_tracks.new()
        tr.name = clip_name
        st = tr.strips.new(clip_name, 0, act_obj)
        st.action_frame_start = 0
        st.action_frame_end = n_frames
        target_ad.action = None
        if sl:
            try:
                st.action_slot = sl
            except Exception:
                pass


# ---------------------------------------------------------------------------
# Main Build Pipeline
# ---------------------------------------------------------------------------

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC_GLB)

# 1. Remove unused Icosphere helper meshes
for obj in list(bpy.data.objects):
    if obj.name.startswith("Icosphere"):
        bpy.data.objects.remove(obj, do_unlink=True)

# 2. Match Naoki_LowerFace PBR roughness/specular cleanly to Naoki_Material
lf_mat = bpy.data.materials.get("Naoki_LowerFace")
if lf_mat and lf_mat.node_tree:
    for n in lf_mat.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED":
            n.inputs["Roughness"].default_value = 0.50
            if "Specular IOR Level" in n.inputs:
                n.inputs["Specular IOR Level"].default_value = 0.50

# 3. Downscale oversized 4K textures
TARGET_RES = {
    "naoki_baseColor": (2048, 2048),
    "naoki_normal": (1024, 1024),
    "naoki_metallicRoughness": (1024, 1024),
}
for img in bpy.data.images:
    for prefix, (w, h) in TARGET_RES.items():
        if img.name.startswith(prefix) and (img.size[0] > w or img.size[1] > h):
            img.scale(w, h)

# 4. Optimize original "Senyum ke Jahil Asli" action & push to NLA tracks on all animated objects!
KEEP_POSES = {
    "Naoki - transisi 1": {"Basis", "Pose 0", "Pose 1", "Pose 2", "Pose 3"},
    "Naoki - transisi 2": {"Basis", "Pose 2", "Pose 3", "Pose 4"},
    "Naoki - transisi 3": {"Basis", "Pose 3", "Pose 4", "Pose 5"},
    "Naoki - transisi 4": {"Basis", "Pose 4", "Pose 5", "Pose 6", "Pose 7"},
    "Naoki - transisi 5": {"Basis", "Pose 6", "Pose 7", "Pose 8"},
}

act = bpy.data.actions["Senyum ke Jahil Asli"]
FRAMES = list(range(0, 109))
WARPED = [evaluate_naoki_jahil(f / 24.0, 4.5) for f in FRAMES]

for layer in act.layers:
    for strip in layer.strips:
        for bag in list(strip.channelbags):
            slot_id = bag.slot.identifier if bag.slot else ""
            kept_set = KEEP_POSES.get(slot_id[2:]) if slot_id.startswith("KE") else None
            for fc in list(bag.fcurves):
                dp = fc.data_path
                if kept_set is not None and dp.startswith('key_blocks["'):
                    pose_name = dp.split('"')[1]
                    if pose_name not in kept_set:
                        bag.fcurves.remove(fc)
                        continue
                interp = "CONSTANT" if dp == "scale" else "LINEAR"
                sampled = []
                for f, (clip_t, _, _) in zip(FRAMES, WARPED):
                    val = fc.evaluate(clip_t * 24.0)
                    if dp == "scale":
                        val = 1.0 if val > 0.5 else 0.00007
                    sampled.append((float(f), float(val)))
                while len(fc.keyframe_points) > 0:
                    fc.keyframe_points.remove(fc.keyframe_points[-1], fast=True)
                fc.keyframe_points.add(len(sampled))
                for kp, (fx, fy) in zip(fc.keyframe_points, sampled):
                    kp.co = (fx, fy)
                    kp.interpolation = interp
                fc.update()

for mname, keep in KEEP_POSES.items():
    obj = bpy.data.objects.get(mname)
    if obj and obj.data.shape_keys:
        for kb in list(obj.data.shape_keys.key_blocks):
            if kb.name not in keep:
                obj.shape_key_remove(kb)

armatures = [obj for obj in bpy.data.objects if obj.type == "ARMATURE"]
for arm in armatures:
    if not arm.animation_data:
        arm.animation_data_create()
    arm.animation_data.action = act
    slot = arm.animation_data.action_slot
    rest = {}
    for bname in WARPED[0][2].keys():
        pb = arm.pose.bones.get(bname)
        if pb:
            pb.rotation_mode = "QUATERNION"
            rest[bname] = (pb.location.copy(), pb.rotation_quaternion.copy())
    for f, (_, hip_off, bone_degs) in zip(FRAMES, WARPED):
        for bname, deg in bone_degs.items():
            pb = arm.pose.bones.get(bname)
            if not pb or bname not in rest:
                continue
            rpos, rquat = rest[bname]
            if bname == "mixamorig:Hips":
                pb.location = (rpos.x + hip_off[0], rpos.y + hip_off[1], rpos.z + hip_off[2])
                pb.keyframe_insert(data_path="location", frame=f)
            e = Euler((math.radians(deg[0]), math.radians(deg[1]), math.radians(deg[2])), "ZYX")
            pb.rotation_quaternion = rquat @ e.to_quaternion()
            pb.keyframe_insert(data_path="rotation_quaternion", frame=f)
    for layer in act.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                if bag.slot == slot:
                    for fc in bag.fcurves:
                        if "pose.bones" in fc.data_path:
                            for kp in fc.keyframe_points:
                                kp.interpolation = "LINEAR"

# Convert all animated slots of "Senyum ke Jahil Asli" onto NLA tracks named "Senyum ke Jahil Asli"
for o in bpy.data.objects:
    if o.animation_data and o.animation_data.action == act:
        slot = o.animation_data.action_slot
        tr = o.animation_data.nla_tracks.new()
        tr.name = "Senyum ke Jahil Asli"
        st = tr.strips.new("Senyum ke Jahil Asli", 0, act)
        st.action_frame_start = 0
        st.action_frame_end = 108
        o.animation_data.action = None
        if slot and tr.strips:
            try:
                st.action_slot = slot
            except Exception:
                pass
    if o.type == "MESH" and o.data.shape_keys and o.data.shape_keys.animation_data and o.data.shape_keys.animation_data.action == act:
        sk_ad = o.data.shape_keys.animation_data
        slot = sk_ad.action_slot
        tr = sk_ad.nla_tracks.new()
        tr.name = "Senyum ke Jahil Asli"
        st = tr.strips.new("Senyum ke Jahil Asli", 0, act)
        st.action_frame_start = 0
        st.action_frame_end = 108
        sk_ad.action = None
        if slot and tr.strips:
            try:
                st.action_slot = slot
            except Exception:
                pass

# 5. Build 3D Eyebrow Shape Keys on Naoki_Senyum & 3D Facial Overlay Rig (Naoki_Face3D)
naoki_senyum = bpy.data.objects["Naoki_Senyum"]
arm_senyum = naoki_senyum.parent  # SmartRigArmature
_, snap_fn, skin_fn = build_face_sampler(naoki_senyum)
atlas_img = make_face3d_atlas(skin_fn)
add_brow_shape_keys_to_naoki(naoki_senyum)
face3d = build_face3d_object(naoki_senyum, arm_senyum, snap_fn, atlas_img)

# Keep Naoki_Face3D tucked cleanly inside head during "Senyum ke Jahil Asli"
if not face3d.data.shape_keys.animation_data:
    face3d.data.shape_keys.animation_data_create()
act_zero_face = bpy.data.actions.new("Senyum ke Jahil Asli__facezero")
face3d.data.shape_keys.animation_data.action = act_zero_face
for kname in ("EyeActive", "MouthActive", "Tears", "Blush", "EyeSparkle"):
    kb = face3d.data.shape_keys.key_blocks[kname]
    kb.value = 0.0
    kb.keyframe_insert(data_path="value", frame=0)
    kb.keyframe_insert(data_path="value", frame=108)
tr_zf = face3d.data.shape_keys.animation_data.nla_tracks.new()
tr_zf.name = "Senyum ke Jahil Asli"
st_zf = tr_zf.strips.new("Senyum ke Jahil Asli", 0, act_zero_face)
st_zf.action_frame_end = 108
face3d.data.shape_keys.animation_data.action = None

# Reset pose bones to rest before baking curated expressions
for pb in arm_senyum.pose.bones:
    pb.location = (0.0, 0.0, 0.0)
    pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
    pb.scale = (1.0, 1.0, 1.0)

hidden_in_exprs = [
    o for o in bpy.data.objects
    if o.type == "ARMATURE" and o != arm_senyum
]
for expr in CURATED_EXPRESSIONS:
    bake_curated_expression_nla(expr, arm_senyum, naoki_senyum, face3d, hidden_in_exprs, fps=24)

# Keep ALL mesh scales at 1.0 and only hide transition/jahil armatures at rest!
for o in bpy.data.objects:
    if o.type == "MESH":
        o.scale = (1.0, 1.0, 1.0)
arm_senyum.scale = (1.0, 1.0, 1.0)
for ho in hidden_in_exprs:
    ho.scale = (0.00007, 0.00007, 0.00007)
for sk_holder in (naoki_senyum, face3d):
    if sk_holder.data.shape_keys:
        for kb in sk_holder.data.shape_keys.key_blocks:
            kb.value = 0.0

# Preserve editable actions and images independently of the delivery GLB.
bpy.context.scene.frame_set(0)
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, compress=True)

# 6. Export self-contained GLB (all 14 clips + Shape Keys + Draco + WebP) & FBX
bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format="GLB",
    export_apply=False,
    export_animations=True,
    export_animation_mode="NLA_TRACKS",
    export_nla_strips=True,
    export_morph=True,
    export_morph_animation=True,
    export_optimize_animation_size=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
    export_image_format="WEBP",
    export_image_quality=88,
)
print("Exported unified GLB:", OUT_GLB, "bytes:", os.path.getsize(OUT_GLB))

if args.fbx:
    bpy.ops.export_scene.fbx(
        filepath=OUT_FBX,
        use_selection=False,
        apply_scale_options="FBX_SCALE_ALL",
        object_types={"ARMATURE", "MESH"},
        use_mesh_modifiers=False,
        add_leaf_bones=False,
        bake_anim=True,
        bake_anim_use_all_bones=False,
        bake_anim_use_nla_strips=True,
        bake_anim_use_all_actions=False,
        bake_anim_step=1.0,
        bake_anim_simplify_factor=1.0,
        path_mode="COPY",
        embed_textures=True,
    )
    print("Exported unified FBX:", OUT_FBX, "bytes:", os.path.getsize(OUT_FBX))
