"""Sutradara generik video Halo: bangun adegan Blender dari spec JSON.

Adaptasi pipeline terbukti build_bingo_recreate.py (append karakter master,
Action katalog Popo di NLA, akting wajah/viseme, kamera ortho per shot,
sumbu 180 sisi depan). Spec menentukan cast, shot, env, prop, dialog.

Usage:
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/direct_video.py -- --spec scenes/<slug>/spec.json --out scenes/<slug>
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
THIS_DIR = Path(__file__).resolve().parent
ROOT = THIS_DIR.parents[1]
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))
from profiles import rgba  # noqa: E402

FPS = 24
CAST_SPECS = {
    "popo":    {"name": "Popo",    "scale": 0.70, "source": "characters/popo/Popo.blend",       "color": (255, 248, 232)},
    "cupi":    {"name": "Cupi",    "scale": 0.96, "source": "characters/cupi/Cupi.blend",       "color": (255, 220, 240)},
    "bambang": {"name": "Bambang", "scale": 1.18, "source": "characters/bambang/Bambang.blend", "color": (255, 214, 138)},
    "belang":  {"name": "Belang",  "scale": 0.98, "source": "characters/belang/Belang.blend",  "color": (255, 198, 178)},
    "bobol":   {"name": "Bobol",   "scale": 0.72, "source": "characters/bobol/Bobol.blend",     "color": (255, 186, 114)},
    "ido":     {"name": "Ido",     "scale": 0.70, "source": "characters/ido/Ido.blend",         "color": (182, 224, 245)},
    "naoki":   {"name": "Naoki",   "scale": 0.68, "source": "characters/naoki/Naoki.blend",     "color": (170, 210, 255)},
}
PACK_BLENDS = [
    ROOT / "packs" / d / f for d, f in [
        ("studi-gerak", "Popo_Studi.blend"), ("gerak-fisik", "Popo_Fisik.blend"),
        ("gerak-kucing", "Popo_Kucing.blend"), ("gerak-lari", "Popo_Lari.blend"),
        ("gerak-benda", "Popo_Benda.blend"), ("gerak-interaksi", "Popo_Interaksi.blend"),
        ("gerak-akting", "Popo_Akting.blend"),
    ]
]
VISEME_NAMES = ["Mouth A", "Mouth I", "Mouth U", "Mouth E", "Mouth O",
                "Mouth MBP", "Mouth FV", "Mouth SZ", "Mouth L", "Mouth TD"]
EXPR_MOUTH_NAMES = ["Smile", "Grin", "Laugh", "Frown", "Quiver", "Snarl", "Smirk.L", "Smirk.R"]

SPEC: dict = {}
SHOTS: list[dict] = []
TOTAL_FRAMES = 0
ZONE_X: dict[str, float] = {}


# ---------------------------------------------------------------- helpers
def flat_mat(name, hex_color):
    key = f"FilmMat_{name}_{hex_color}"
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    mat = bpy.data.materials.new(key)
    col = rgba(hex_color)
    mat.diffuse_color = col
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = col
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return mat


def add_box(parent, name, loc, size, hex_color, bevel=0.025, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    obj = bpy.context.active_object
    for v in obj.data.vertices:
        v.co.x *= size[0]; v.co.y *= size[1]; v.co.z *= size[2]
    obj.name = name; obj.parent = parent; obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(flat_mat(name, hex_color))
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL"); mod.width = bevel; mod.segments = 3
    return obj


def add_cyl(parent, name, loc, radius, depth, hex_color, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=radius, depth=depth)
    obj = bpy.context.active_object
    obj.name = name; obj.parent = parent; obj.location = loc; obj.rotation_euler = rot
    obj.data.materials.append(flat_mat(name, hex_color))
    return obj


def add_oval(parent, name, loc, scale, hex_color, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18)
    obj = bpy.context.active_object
    obj.name = name; obj.parent = parent; obj.location = loc; obj.scale = scale
    obj.rotation_euler = rot
    obj.data.materials.append(flat_mat(name, hex_color))
    return obj


def make_empty(name, parent=None, loc=(0, 0, 0), scale=(1, 1, 1)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent; obj.location = loc; obj.scale = scale
    obj.empty_display_size = 0.1
    return obj


def iter_fcurves(action):
    if hasattr(action, "layers"):
        for layer in action.layers:
            for lstrip in layer.strips:
                for cb in lstrip.channelbags:
                    yield from cb.fcurves
    elif hasattr(action, "fcurves"):
        yield from action.fcurves


def recenter_action_copy(src_action, new_name):
    act = src_action.copy(); act.name = new_name; act.use_fake_user = True
    for fc in iter_fcurves(act):
        if fc.data_path == 'pose.bones["Root"].location' and fc.array_index in (0, 1):
            if len(fc.keyframe_points) == 0:
                continue
            v0 = fc.evaluate(1.0)
            if abs(v0) < 1e-6:
                continue
            for kp in fc.keyframe_points:
                kp.co[1] -= v0; kp.handle_left[1] -= v0; kp.handle_right[1] -= v0
            fc.update()
    return act


def text_to_visemes(text):
    seq = []
    vowel = {"a": "Mouth A", "i": "Mouth I", "u": "Mouth U", "e": "Mouth E", "o": "Mouth O"}
    cons = {"m": "Mouth MBP", "b": "Mouth MBP", "p": "Mouth MBP", "f": "Mouth FV",
            "v": "Mouth FV", "w": "Mouth FV", "s": "Mouth SZ", "z": "Mouth SZ",
            "c": "Mouth SZ", "j": "Mouth SZ", "l": "Mouth L", "r": "Mouth L",
            "t": "Mouth TD", "d": "Mouth TD", "n": "Mouth TD", "k": "Mouth TD",
            "g": "Mouth TD", "h": "Mouth TD", "y": "Mouth TD"}
    for ch in text.lower():
        vis = vowel.get(ch) or cons.get(ch) or ("REST" if ch in " ,.!?;:" else None)
        if vis and (not seq or seq[-1] != vis):
            seq.append(vis)
    return seq


# ---------------------------------------------------------------- cast
def setup_cast(cast_ids):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / CAST_SPECS["popo"]["source"]))
    sc = bpy.context.scene
    sc.name = SPEC["title"]; sc.render.fps = FPS
    sc.frame_start = 1; sc.frame_end = TOTAL_FRAMES
    sc.timeline_markers.clear()
    for obj in list(bpy.data.objects):
        if obj.type == "CAMERA" or obj.name.startswith("Kamera"):
            bpy.data.objects.remove(obj, do_unlink=True)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    if sc.world is None:
        sc.world = bpy.data.worlds.new("Dunia Pastel")
    sc.world.use_nodes = True
    wnt = sc.world.node_tree; wnt.nodes.clear()
    bg = wnt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = rgba(SPEC.get("worldColor", "F7F0D6"))
    bg.inputs["Strength"].default_value = 1.0
    wout = wnt.nodes.new("ShaderNodeOutputWorld")
    wnt.links.new(bg.outputs[0], wout.inputs["Surface"])

    cast = {}
    if "popo" in cast_ids:
        cast["popo"] = register_cat("popo", list(bpy.data.objects))
    for cid in cast_ids:
        if cid == "popo":
            continue
        spec = CAST_SPECS[cid]; cap = spec["name"]
        before = set(bpy.data.objects)
        with bpy.data.libraries.load(str(ROOT / spec["source"]), link=False) as (src, dst):
            dst.objects = [n for n in src.objects
                           if not n.startswith(("WGT_", "Kamera", "Potret", "Master"))
                           and n not in ("Lantai", "Jendela", "Pantulan", "Sinar pagi")]
        new_objs = [o for o in dst.objects if o is not None and o not in before]
        coll = bpy.data.collections.new(f"Pemeran {cap}")
        sc.collection.children.link(coll)
        for o in new_objs:
            if o.name not in coll.objects:
                coll.objects.link(o)
        if cid == "naoki":
            arm = next(o for o in new_objs if o.name.startswith("ARM_Naoki"))
            root = next(o for o in new_objs if o.name.startswith("Naoki • Skala"))
            arm.name = "ARM_Naoki"; root.name = "Naoki • Skala"
            root.scale = (spec["scale"],) * 3
            cast[cid] = {"root": root, "arm": arm, "mouth": None, "scale": spec["scale"], "objs": new_objs}
        else:
            cast[cid] = register_cat(cid, new_objs)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    for info in cast.values():
        ad = info["arm"].animation_data_create()
        ad.use_nla = True; ad.action = None
        for tr in list(ad.nla_tracks):
            ad.nla_tracks.remove(tr)
    return cast


def register_cat(cid, objs):
    spec = CAST_SPECS[cid]; cap = spec["name"]
    arm = next(o for o in objs if o.type == "ARMATURE" and o.name.startswith(f"ARM_{cap}"))
    root = next(o for o in objs if o.name.startswith(f"{cap} • Skala"))
    mouth = next(o for o in objs if o.name.startswith("SM_Rongga mulut"))
    lengan = [o for o in objs if o.name.startswith(("SM_Lengan.L", "SM_Lengan.R"))]
    shadows = [o for o in objs if o.name.startswith(("SM_Bayangan", "SM_Kontak"))]
    arm.name = f"ARM_{cap}"; root.name = f"{cap} • Skala"
    mouth.name = f"{cap}_SM_Rongga_mulut"
    for o in lengan:
        o.name = f"{cap}_{o.name.split('.')[0]}.{o.name.split('.')[-1]}"
    for s in shadows:
        s.name = f"{cap}_{s.name}"
        if s.parent is None:
            s.parent = root
        s.location.z = max(s.location.z, 0.012)
    for mesh_obj in [mouth] + lengan:
        sk = mesh_obj.data.shape_keys
        if sk and sk.animation_data and sk.animation_data.drivers:
            for fdrv in sk.animation_data.drivers:
                for var in fdrv.driver.variables:
                    for tgt in var.targets:
                        if tgt.id_type == "OBJECT":
                            tgt.id = arm
    root.scale = (spec["scale"],) * 3
    return {"root": root, "arm": arm, "mouth": mouth, "scale": spec["scale"], "objs": objs}


def load_catalog_actions():
    needed = sorted({a for s in SHOTS for cfg in s["actors"].values() for a in cfg["actions"]})
    loaded, remaining = {}, set(needed)
    for pack in PACK_BLENDS:
        if not remaining:
            break
        with bpy.data.libraries.load(str(pack), link=False) as (src, dst):
            found = [a for a in src.actions if a in remaining]
            if found:
                dst.actions = list(found)
        for a in found:
            act = bpy.data.actions[a]; act.use_fake_user = True
            loaded[a] = act; remaining.discard(a)
    assert not remaining, f"Action hilang: {sorted(remaining)}"
    return loaded


# ---------------------------------------------------------------- environments
def room_shell(parent, cx, wall, stripe, floor, planks=("F3C78A", "ECC080", "F7D29B")):
    add_box(parent, f"Lantai_{cx:.0f}", (cx, -1.6, -0.04), (13.4, 12.6, 0.08), floor, 0.0)
    for i in range(16):
        add_box(parent, f"Papan_{cx:.0f}_{i}", (cx, -7.2 + i * 0.72, 0.0008),
                (13.0, 0.66, 0.0016), planks[i % 3], 0.0)
    add_box(parent, f"Dinding_{cx:.0f}", (cx, 3.85, 2.95), (13.4, 0.14, 6.2), wall, 0.0)
    for i in range(int(13.0 / 0.68)):
        add_box(parent, f"Garis_{cx:.0f}_{i}", (cx - 6.0 + i * 0.68, 3.775, 2.95),
                (0.24, 0.01, 6.0), stripe, 0.0)
    add_box(parent, f"Plin_{cx:.0f}", (cx, 3.76, 0.14), (13.4, 0.05, 0.28), "FFF6E4", 0.008)


def sofa(parent, cx, y=3.0, col="E38377", col2="F39D91"):
    s = make_empty(f"Sofa_{cx:.0f}", parent, (cx, y, 0))
    for lx in (-1.65, 1.65):
        for ly in (-0.42, 0.42):
            add_box(s, "KakiSofa", (lx, ly, 0.11), (0.14, 0.14, 0.22), "C4815E", 0.02)
    add_box(s, "RangkaSofa", (0, 0, 0.36), (3.70, 1.05, 0.34), col, 0.06)
    add_box(s, "DudukanSofa", (0, -0.05, 0.62), (3.30, 0.96, 0.24), col2, 0.07)
    add_box(s, "SandaranSofa", (0, 0.44, 1.18), (3.55, 0.28, 1.08), col, 0.08)
    for side in (-1, 1):
        add_box(s, "LenganSofa", (side * 1.76, -0.02, 0.80), (0.30, 1.02, 0.64), col, 0.07)
    add_box(s, "BantalSofaKiri", (-1.15, 0.18, 1.02), (0.52, 0.22, 0.48), "FBE4A4", 0.06)
    add_box(s, "BantalSofaKanan", (1.18, 0.18, 1.02), (0.50, 0.22, 0.46), "FAD6CA", 0.06)
    return s


def window(parent, cx, x, z=2.55, sky="B9D9E8", rain=False, moon=False):
    w = make_empty(f"Jendela_{cx:.0f}_{x:.0f}", parent, (cx + x, 3.73, z))
    add_box(w, "BingkaiJendela", (0, 0, 0), (1.88, 0.08, 1.72), "FFF7E8", 0.025)
    add_box(w, "KacaLangit", (0, -0.03, 0.15), (1.62, 0.02, 1.15), sky, 0.0)
    add_box(w, "KacaDaun", (0, -0.035, -0.52), (1.62, 0.02, 0.42), "8FB8A8" if rain else "A9D9A7", 0.0)
    add_box(w, "PalangV", (0, -0.05, 0), (0.08, 0.04, 1.66), "FFF7E8", 0.01)
    add_box(w, "PalangH", (0, -0.05, 0), (1.76, 0.04, 0.08), "FFF7E8", 0.01)
    if rain:
        for i in range(14):
            add_box(w, f"Hujan{i}", (-0.7 + (i % 7) * 0.23, -0.06, 0.55 - (i // 7) * 0.7),
                    (0.025, 0.01, 0.34), "EAF6FF", 0.0, rot=(0, 0.18, 0))
    if moon:
        add_oval(w, "Bulan", (0.45, -0.06, 0.35), (0.20, 0.02, 0.20), "FFF3C4")
        for i, (sx, sz) in enumerate([(-0.6, 0.5), (-0.25, 0.2), (0.1, 0.55), (-0.5, -0.1)]):
            add_oval(w, f"Bintang{i}", (sx, -0.06, sz), (0.045, 0.02, 0.045), "FFF8DC")
    for sx in (-1.05, 1.05):
        add_box(w, "Tirai", (sx, -0.09, -0.15), (0.36, 0.08, 2.15), "F8DDD8", 0.04)
    return w


def rug(parent, cx, y=0.15):
    add_oval(parent, "KarpetLuar", (cx, y, 0.003), (2.9, 1.6, 0.004), "DE9B84")
    add_oval(parent, "KarpetTengah", (cx, y, 0.005), (2.5, 1.35, 0.004), "F5D7BC")
    add_oval(parent, "KarpetDalam", (cx, y, 0.007), (1.8, 0.95, 0.004), "EAB196")


def fort(parent, cx, x=3.4):
    """Benteng awan: selimut biru langit di atas bantal, gerbang di sisi kiri."""
    f = make_empty(f"Benteng_{cx:.0f}", parent, (cx + x, 1.5, 0))
    add_box(f, "SelimutAtap", (0, 0.25, 1.95), (2.6, 1.9, 0.16), "8FC7E8", 0.07, rot=(0.10, 0, 0))
    add_box(f, "SelimutBelakang", (0, 1.05, 0.95), (2.6, 0.14, 1.95), "A8D4F0", 0.05)
    add_box(f, "SelimutKanan", (1.28, 0.2, 0.95), (0.14, 1.8, 1.95), "7FB8DE", 0.05)
    add_box(f, "SelimutKiriAtas", (-1.28, 0.2, 1.62), (0.14, 1.8, 0.7), "7FB8DE", 0.05)
    for i, (px, py, c) in enumerate([(-0.8, 0.5, "F6B26B"), (0.1, 0.65, "FAD6CA"),
                                     (0.85, 0.45, "FBE4A4"), (-0.3, 0.1, "BFE3C8")]):
        add_box(f, f"BantalBenteng{i}", (px, py, 0.22), (0.85, 0.55, 0.42), c, 0.12)
    add_oval(f, "LampuBenteng", (0.95, 0.75, 1.15), (0.16, 0.16, 0.20), "FFD98A")
    add_cyl(f, "TiangBendera", (-1.35, -0.55, 1.15), 0.035, 2.3, "C88A62")
    add_box(f, "BenderaBenteng", (-1.05, -0.55, 2.05), (0.62, 0.03, 0.36), "FF9E7A", 0.01)
    return f


def build_env(env_id, cx):
    root = make_empty(f"Zona_{env_id}", None, (0, 0, 0))
    if env_id == "room":
        room_shell(root, cx, "F9F0C7", "F2E6B1", "EAB979")
        rug(root, cx); sofa(root, cx - 0.4)
        window(root, cx, -3.6, rain=True)
        fort(root, cx, 3.6)
        add_box(root, "MejaKopi", (cx - 0.4, 1.55, 0.30), (1.7, 0.7, 0.10), "D89A6D", 0.03)
        for lx in (-0.75, 0.75):
            add_box(root, "KakiMeja", (cx - 0.4 + lx, 1.55, 0.13), (0.09, 0.5, 0.26), "C4815E", 0.02)
    elif env_id == "fort":
        room_shell(root, cx, "E8D9C8", "DCC8B2", "D9A97E")
        # interior benteng memenuhi frame: selimut besar melengkung (kotak miring)
        add_box(root, "LangitBenteng", (cx, 2.6, 2.6), (9.5, 0.18, 3.4), "8FC7E8", 0.1, rot=(0.35, 0, 0))
        add_box(root, "DindingBentengKiri", (cx - 3.6, 1.6, 1.5), (0.18, 3.4, 3.2), "7FB8DE", 0.06)
        add_box(root, "DindingBentengKanan", (cx + 3.6, 1.6, 1.5), (0.18, 3.4, 3.2), "7FB8DE", 0.06)
        rug(root, cx, 0.3)
        for i, (px, c) in enumerate([(-2.4, "F6B26B"), (-1.2, "FAD6CA"), (0.0, "FBE4A4"),
                                     (1.2, "BFE3C8"), (2.4, "F6B26B")]):
            add_box(root, f"BantalLantai{i}", (cx + px, 1.15, 0.24), (1.05, 0.7, 0.46), c, 0.14)
        add_oval(root, "LampuHangat", (cx + 2.7, 1.9, 1.35), (0.24, 0.24, 0.30), "FFD98A")
        add_cyl(root, "KakiLampu", (cx + 2.7, 1.9, 0.55), 0.05, 1.1, "C88A62")
    elif env_id == "stage":
        add_box(root, "LantaiPanggung", (cx, -1.6, -0.04), (13.4, 12.6, 0.08), "B98AE0", 0.0)
        add_box(root, "LatarPanggung", (cx, 3.85, 2.95), (13.4, 0.14, 6.2), "7E6BC4", 0.0)
        for i, c in enumerate(["FF9E7A", "FFD98A", "9FE0B8", "8FC7E8", "F2A8C9"] * 3):
            add_box(root, f"Bunting{i}", (cx - 4.2 + i * 0.6, 3.6, 3.55 - abs(i - 7) * 0.045),
                    (0.42, 0.03, 0.5), c, 0.01, rot=(0, 0, 0.0))
        for i in range(9):
            add_oval(root, f"LampuPanggung{i}", (cx - 4.0 + i * 1.0, 3.55, 4.35),
                     (0.13, 0.05, 0.13), "FFF3C4")
        add_oval(root, "KarpetPanggung", (cx, 0.2, 0.005), (3.4, 1.7, 0.004), "F2A8C9")
        add_oval(root, "KarpetPanggung2", (cx, 0.2, 0.007), (2.6, 1.25, 0.004), "FFD9EC")
        for sx in (-4.3, 4.3):
            add_cyl(root, "Speaker", (cx + sx, 1.6, 0.65), 0.42, 1.3, "4A4468")
            add_oval(root, "SpeakerCone", (cx + sx, 1.15, 0.75), (0.26, 0.06, 0.26), "8F86C9")
    elif env_id == "outdoor":
        add_box(root, "Rumput", (cx, -1.6, -0.04), (13.4, 12.6, 0.08), "8FD694", 0.0)
        add_box(root, "Langit", (cx, 4.6, 3.4), (13.4, 0.14, 7.2), "BEE8F7", 0.0)
        add_oval(root, "Matahari", (cx - 3.8, 4.45, 4.6), (0.55, 0.06, 0.55), "FFD95E")
        for i, (ox, oz, s) in enumerate([(-1.5, 4.7, 1.0), (1.8, 5.0, 1.25), (4.2, 4.5, 0.85)]):
            add_oval(root, f"Awan{i}a", (cx + ox, 4.45, oz), (0.75 * s, 0.06, 0.34 * s), "FFFFFF")
            add_oval(root, f"Awan{i}b", (cx + ox + 0.5 * s, 4.45, oz + 0.16), (0.5 * s, 0.06, 0.3 * s), "FFFFFF")
        add_box(root, "JalanSetapak", (cx, -0.9, 0.004), (13.0, 1.5, 0.008), "F2D8A7", 0.0)
        for i, tx in enumerate([-4.6, -2.6, 2.9, 4.8]):
            add_cyl(root, f"Batang{i}", (cx + tx, 2.6, 0.85), 0.17, 1.7, "A9744F")
            add_oval(root, f"Daun{i}a", (cx + tx, 2.6, 2.15), (0.85, 0.5, 0.8), "5FB878")
            add_oval(root, f"Daun{i}b", (cx + tx + 0.45, 2.6, 1.75), (0.55, 0.4, 0.55), "74C98C")
        for i in range(16):
            fx = cx - 5.5 + (i * 0.73) % 11.0
            fy = -2.6 + (i % 4) * 0.85
            if abs(fy + 0.9) < 0.85:
                fy += 1.9
            add_oval(root, f"Bunga{i}", (fx, fy, 0.10), (0.09, 0.09, 0.07),
                     ["FF9EC6", "FFD95E", "FFFFFF", "F2A8C9"][i % 4])
        add_box(root, "PagarBelakang", (cx, 3.3, 0.45), (13.0, 0.08, 0.12), "E8C39A", 0.01)
        for i in range(18):
            add_box(root, f"Pagar{i}", (cx - 5.9 + i * 0.7, 3.3, 0.42), (0.13, 0.06, 0.85), "F2D3AC", 0.01)
    elif env_id == "night":
        room_shell(root, cx, "4A5A8A", "42537E", "6B5A7E",
                   planks=("7A6488", "6E5A7E", "846E92"))
        rug(root, cx, 0.3)
        window(root, cx, -3.4, sky="2E3A66", moon=True)
        # kasur + bantal + selimut
        add_box(root, "Kasur", (cx + 1.4, 1.9, 0.32), (4.6, 1.9, 0.5), "8FA8D8", 0.08)
        add_box(root, "SelimutTidur", (cx + 1.9, 1.75, 0.62), (3.4, 1.7, 0.22), "6E8CC4", 0.09)
        for i, px in enumerate([-0.5, 0.7, 1.9]):
            add_box(root, f"BantalTidur{i}", (cx + px, 2.35, 0.68), (0.95, 0.55, 0.3),
                    ["FAD6CA", "FBE4A4", "BFE3C8"][i], 0.12)
        add_cyl(root, "MejaLampu", (cx - 2.2, 2.2, 0.35), 0.34, 0.7, "8A6A9E")
        add_cyl(root, "KakiLampuMalam", (cx - 2.2, 2.2, 0.95), 0.045, 0.55, "C8A2D8")
        add_cyl(root, "KapLampu", (cx - 2.2, 2.2, 1.35), 0.30, 0.42, "FFD98A")
        add_oval(root, "CahayaLampu", (cx - 2.2, 1.95, 1.35), (0.55, 0.2, 0.55), "FFE9B8")
        for i, (sx, sz) in enumerate([(-1.0, 3.6), (0.6, 4.0), (2.4, 3.7), (3.8, 4.2)]):
            add_oval(root, f"BintangDinding{i}", (cx + sx, 3.72, sz), (0.11, 0.03, 0.11), "FFE9A8")
    elif env_id == "title":
        add_box(root, "LatarJudul", (cx, 3.85, 2.95), (13.4, 0.14, 6.2), SPEC.get("titleColor", "8FC7E8"), 0.0)
        add_box(root, "LantaiJudul", (cx, -1.6, -0.04), (13.4, 12.6, 0.08), "F7F0D6", 0.0)
        for i, (ox, oz, s) in enumerate([(-3.4, 3.9, 1.1), (0.2, 4.4, 1.4), (3.6, 3.8, 1.0),
                                         (-1.8, 1.1, 0.8), (2.2, 1.0, 0.9)]):
            add_oval(root, f"AwanJudul{i}a", (cx + ox, 3.6, oz), (0.85 * s, 0.08, 0.38 * s), "FFFFFF")
            add_oval(root, f"AwanJudul{i}b", (cx + ox + 0.55 * s, 3.6, oz + 0.2), (0.55 * s, 0.08, 0.32 * s), "FFFFFF")
    else:
        raise ValueError(f"env tak dikenal {env_id}")
    return root


# ---------------------------------------------------------------- props
def build_prop(kind, name):
    root = make_empty(name)
    if kind == "pillow_big":
        add_box(root, "BantalRaja", (0, 0, 0.62), (1.25, 0.42, 1.24), "F6A24B", 0.20)
        add_box(root, "BantalRajaDalam", (0, -0.20, 0.62), (1.02, 0.06, 1.0), "FFBE78", 0.16)
        for sx, sz in [(-0.58, 0.06), (0.58, 0.06), (-0.58, 1.18), (0.58, 1.18)]:
            add_oval(root, "RumbaiBantal", (sx, 0, sz), (0.09, 0.09, 0.09), "E8833A")
    elif kind == "bowl":
        add_cyl(root, "Mangkuk", (0, 0, 0.55), 0.34, 0.22, "7FB8DE")
        add_cyl(root, "MangkukBibir", (0, 0, 0.67), 0.37, 0.06, "A8D4F0")
        for i, (mx, my) in enumerate([(-0.15, 0), (0.05, -0.1), (0.18, 0.08), (-0.02, 0.14)]):
            add_oval(root, f"Mangga{i}", (mx, my, 0.74), (0.13, 0.11, 0.09), "FFC94D")
    elif kind == "duck":
        add_oval(root, "BebekBadan", (0, 0, 0.16), (0.24, 0.19, 0.17), "FFD95E")
        add_oval(root, "BebekKepala", (0.17, 0, 0.38), (0.14, 0.13, 0.14), "FFD95E")
        add_oval(root, "BebekParuh", (0.31, 0, 0.35), (0.09, 0.08, 0.05), "F68B3A")
        add_oval(root, "BebekMata", (0.24, -0.11, 0.43), (0.03, 0.02, 0.03), "333333")
    elif kind == "flag":
        add_cyl(root, "TiangBenderaKecil", (0, 0, 0.55), 0.03, 1.1, "C88A62")
        add_box(root, "BenderaKecil", (0.24, 0, 0.92), (0.48, 0.03, 0.30), "FF9E7A", 0.01)
    elif kind == "spoon":
        add_cyl(root, "GagangSendok", (0, 0, 0.45), 0.035, 0.9, "C88A62")
        add_oval(root, "KepalaSendok", (0, 0, 0.98), (0.11, 0.05, 0.16), "D89A6D")
    elif kind == "box":
        add_box(root, "KotakBekal", (0, 0, 0.30), (0.85, 0.6, 0.55), "C4815E", 0.04)
        add_box(root, "TutupKotak", (0, 0, 0.62), (0.92, 0.66, 0.12), "E0A878", 0.03)
        add_box(root, "PitaKotak", (0, -0.32, 0.42), (0.16, 0.03, 0.5), "FF9E7A", 0.01)
    elif kind == "ball":
        add_oval(root, "Bola", (0, 0, 0.34), (0.34, 0.34, 0.34), "FF8FA3")
        add_oval(root, "BolaGaris", (0, -0.30, 0.34), (0.20, 0.08, 0.20), "FFFFFF")
    elif kind == "book":
        add_box(root, "Buku", (0, 0, 0.42), (0.62, 0.08, 0.8), "7E6BC4", 0.02, rot=(0.35, 0, 0))
        add_box(root, "HalamanBuku", (0, -0.05, 0.44), (0.54, 0.03, 0.72), "FFF8E8", 0.01, rot=(0.35, 0, 0))
    elif kind == "pillow":
        add_box(root, "BantalKecil", (0, 0, 0.30), (0.8, 0.35, 0.6), "FAD6CA", 0.14)
    else:
        raise ValueError(f"prop tak dikenal {kind}")
    return root


def key_hide(obj, frame, hidden):
    obj.hide_render = hidden
    obj.keyframe_insert("hide_render", frame=frame)
    for ch in obj.children_recursive:
        ch.hide_render = hidden
        ch.keyframe_insert("hide_render", frame=frame)


# ---------------------------------------------------------------- animation
MOODS = {
    "happy":     {"top": 0.0,  "bot": 0.0,  "squint": 0.24, "brow": 0.008,  "mouth": "Smile"},
    "warm":      {"top": 0.04, "bot": 0.0,  "squint": 0.22, "brow": 0.006,  "mouth": "Smile"},
    "proud":     {"top": 0.0,  "bot": 0.0,  "squint": 0.30, "brow": 0.012,  "mouth": "Grin"},
    "excited":   {"top": 0.0,  "bot": 0.0,  "squint": 0.0,  "brow": 0.018,  "mouth": "Smile"},
    "curious":   {"top": 0.06, "bot": 0.0,  "squint": 0.0,  "brow": 0.012,  "mouth": "Basis"},
    "worried":   {"top": 0.10, "bot": 0.0,  "squint": 0.0,  "brow": 0.014,  "mouth": "Frown"},
    "surprised": {"top": 0.0,  "bot": 0.0,  "squint": 0.0,  "brow": 0.020,  "mouth": "Basis"},
    "frustrated": {"top": 0.42, "bot": 0.14, "squint": 0.0, "brow": -0.012, "mouth": "Frown"},
    "tired":     {"top": 0.36, "bot": 0.06, "squint": 0.0,  "brow": -0.006, "mouth": "Frown"},
    "sleepy":    {"top": 0.62, "bot": 0.10, "squint": 0.10, "brow": -0.004, "mouth": "Smile"},
    "sad":       {"top": 0.22, "bot": 0.06, "squint": 0.0,  "brow": 0.016,  "mouth": "Frown"},
    "angry":     {"top": 0.30, "bot": 0.18, "squint": 0.0,  "brow": -0.020, "mouth": "Snarl"},
    "shy":       {"top": 0.18, "bot": 0.0,  "squint": 0.16, "brow": 0.010,  "mouth": "Smile"},
    "laugh":     {"top": 0.10, "bot": 0.0,  "squint": 0.45, "brow": 0.012,  "mouth": "Laugh"},
    "cheeky":    {"top": 0.08, "bot": 0.0,  "squint": 0.28, "brow": 0.010,  "mouth": "Smirk.L"},
}


def animate(cast, catalog, env_roots=None):
    park = {cid: (i * 4.0, 420.0, 0.0) for i, cid in enumerate(cast)}
    tracks, face_tracks = {}, {}
    for cid, info in cast.items():
        ad = info["arm"].animation_data_create()
        ad.use_nla = True; ad.action = None
        tracks[cid] = ad.nla_tracks.new(); tracks[cid].name = "Gerak Pustaka"
        face_tracks[cid] = ad.nla_tracks.new(); face_tracks[cid].name = "Akting Wajah"
        root = info["root"]
        root.location = park[cid]; root.rotation_euler = (0, 0, 0)
        root.keyframe_insert("location", frame=1)
        root.keyframe_insert("rotation_euler", frame=1)
    cache = {}

    def get_action(name):
        if name not in cache:
            cache[name] = recenter_action_copy(catalog[name], f"{name}_Centered")
        return cache[name]

    for shot in SHOTS:
        f0, f1 = shot["start"], shot["end"]
        dur = f1 - f0 + 1
        cx = ZONE_X[shot["env"]]
        if env_roots:
            for env_id, eroot in env_roots.items():
                hidden = env_id != shot["env"]
                for o in [eroot] + list(eroot.children_recursive):
                    o.hide_render = hidden
                    o.keyframe_insert("hide_render", frame=f0)
        for cid, info in cast.items():
            hidden = cid not in shot["actors"]
            for o in info.get("objs", []):
                if o.type != "CAMERA":
                    o.hide_render = hidden
                    o.keyframe_insert("hide_render", frame=f0)
            root = info["root"]
            if cid not in shot["actors"]:
                root.location = park[cid]; root.rotation_euler = (0, 0, 0)
                root.keyframe_insert("location", frame=f0)
                root.keyframe_insert("rotation_euler", frame=f0)
                continue
            cfg = shot["actors"][cid]
            pos = (cx + cfg["pos"][0], cfg["pos"][1], cfg["pos"][2] if len(cfg["pos"]) > 2 else 0.0)
            pos2 = cfg.get("pos2")
            pos2 = (cx + pos2[0], pos2[1], pos2[2] if len(pos2) > 2 else 0.0) if pos2 else pos
            rot = math.radians(cfg.get("rotZ", 0.0))
            rot2 = math.radians(cfg.get("rotZ2", cfg.get("rotZ", 0.0)))
            bob = cfg.get("bob", 0.0)
            if bob:
                steps = max(2, int(dur / 12))
                for i in range(steps + 1):
                    f = f0 + round(i * (dur - 1) / steps)
                    t = i / steps
                    root.location = (pos[0] + (pos2[0] - pos[0]) * t,
                                     pos[1] + (pos2[1] - pos[1]) * t,
                                     pos[2] + (pos2[2] - pos[2]) * t + (bob if i % 2 else 0.0))
                    root.rotation_euler = (0, 0, rot + (rot2 - rot) * t)
                    root.keyframe_insert("location", frame=f)
                    root.keyframe_insert("rotation_euler", frame=f)
            else:
                root.location = pos; root.rotation_euler = (0, 0, rot)
                root.keyframe_insert("location", frame=f0)
                root.keyframe_insert("rotation_euler", frame=f0)
                root.location = pos2; root.rotation_euler = (0, 0, rot2)
                root.keyframe_insert("location", frame=f1)
                root.keyframe_insert("rotation_euler", frame=f1)
            acts = cfg["actions"]
            cursor = f0
            for idx, act_name in enumerate(acts):
                act = get_action(act_name)
                a0, a1 = float(act.frame_range[0]), float(act.frame_range[1])
                a_len = max(1.0, a1 - a0 + 1.0)
                seg_end = f1 if idx == len(acts) - 1 else min(f1 - (len(acts) - 1 - idx),
                                                              cursor + dur // len(acts) - 1)
                seg_len = max(1, seg_end - cursor + 1)
                strip = tracks[cid].strips.new(f"{shot['id']}_{act_name}", cursor, act)
                if hasattr(act, "slots") and len(act.slots) > 0:
                    strip.action_slot = act.slots[0]
                strip.action_frame_start = a0; strip.action_frame_end = a1
                if seg_len > a_len * 1.45:
                    strip.repeat = seg_len / a_len; strip.scale = 1.0
                else:
                    strip.repeat = 1.0; strip.scale = seg_len / a_len
                strip.frame_end = float(seg_end)
                strip.extrapolation = "NOTHING"
                cursor = seg_end + 1
        # props per shot
        for pi, pcfg in enumerate(shot.get("props", [])):
            prop = build_prop(pcfg["type"], f"Prop_{shot['id']}_{pi}_{pcfg['type']}")
            follow = pcfg.get("follow")
            off = pcfg.get("offset", [0, -0.45, 0])
            if follow and follow in shot["actors"]:
                acfg = shot["actors"][follow]
                p0 = [cx + acfg["pos"][0] + off[0], acfg["pos"][1] + off[1],
                      (acfg["pos"][2] if len(acfg["pos"]) > 2 else 0) + off[2]]
                end_pos = acfg.get("pos2", acfg["pos"])
                p1 = [cx + end_pos[0] + off[0], end_pos[1] + off[1],
                      (end_pos[2] if len(end_pos) > 2 else 0) + off[2]]
            else:
                p0 = [cx + pcfg["pos"][0], pcfg["pos"][1], pcfg["pos"][2] if len(pcfg["pos"]) > 2 else 0]
                p1 = [cx + pcfg["pos2"][0], pcfg["pos2"][1],
                      pcfg["pos2"][2] if len(pcfg["pos2"]) > 2 else 0] if pcfg.get("pos2") else p0
            prop.scale = (pcfg.get("scale", 1.0),) * 3
            prop.rotation_euler = (0, 0, math.radians(pcfg.get("rotZ", 0)))
            if f0 > 1:
                prop.location = p0; key_hide(prop, 1, True); key_hide(prop, f0 - 1, True)
            key_hide(prop, f0, False)
            prop.location = p0; prop.keyframe_insert("location", frame=f0)
            prop.location = p1; prop.keyframe_insert("location", frame=f1)
            if f1 < TOTAL_FRAMES:
                key_hide(prop, f1, False); key_hide(prop, f1 + 1, True)

    # ---- face acting + visemes (kucing; Naoki hanya gaze/brow bila ada)
    qa_frames = {s["qaFrame"] for s in SHOTS}
    for cid, info in cast.items():
        arm = info["arm"]
        if "Head" not in arm.pose.bones:
            continue
        head = arm.pose.bones["Head"]
        gaze = arm.pose.bones.get("Gaze")
        brow_l, brow_r = arm.pose.bones.get("Brow.L"), arm.pose.bones.get("Brow.R")
        fa = bpy.data.actions.new(f"AN_Face_{cid.capitalize()}"); fa.use_fake_user = True
        ad = arm.animation_data; ad.use_nla = False; ad.action = fa
        props_head = [p for p in ("Blink.L", "Blink.R", "Kelopak Senyum", "Kelopak Atas.L",
                                  "Kelopak Atas.R", "Kelopak Bawah.L", "Kelopak Bawah.R",
                                  "Squint Bawah.L", "Squint Bawah.R", "Mulut Manual") if p in head]
        for p in props_head:
            head[p] = 1.0 if p == "Mulut Manual" else 0.0
            head.keyframe_insert(f'["{p}"]', frame=1)
        if gaze:
            gaze.location = (0, 0, 0); gaze.keyframe_insert("location", frame=1)
        sk = info["mouth"].data.shape_keys if info["mouth"] else None
        if sk:
            for kb in sk.key_blocks:
                if kb.name not in ("Basis", "Jaw Mid", "Jaw Open"):
                    kb.value = 0.0; kb.keyframe_insert("value", frame=1)
        for shot in SHOTS:
            if cid not in shot["actors"]:
                continue
            f0, f1 = shot["start"], shot["end"]
            cfg = shot["actors"][cid]
            mood = MOODS.get(cfg.get("mood", "happy"), MOODS["happy"])
            gx, gz = cfg.get("gaze", [0.0, 0.0])
            mid = (f0 + f1) // 2
            if "Mulut Manual" in head:
                for f in (f0, f1):
                    head["Mulut Manual"] = 1.0; head.keyframe_insert('["Mulut Manual"]', frame=f)
            if gaze:
                for f, (dx, dz) in ((f0, (gx * 0.4, gz * 0.4)), (min(f1, f0 + 4), (gx, gz)),
                                    (mid, (gx * 1.12, gz + 0.008)), (f1, (gx, gz))):
                    gaze.location = (dx, 0.0, dz); gaze.keyframe_insert("location", frame=f)
            lid_map = {"Kelopak Atas.L": mood["top"], "Kelopak Atas.R": mood["top"],
                       "Kelopak Bawah.L": mood["bot"], "Kelopak Bawah.R": mood["bot"],
                       "Squint Bawah.L": mood["squint"], "Squint Bawah.R": mood["squint"],
                       "Kelopak Senyum": 0.0}
            for f, factor in ((f0, 0.85), (min(f1, f0 + 14), 1.0), (f1, 1.0)):
                for p, v in lid_map.items():
                    if p in head:
                        head[p] = v * factor; head.keyframe_insert(f'["{p}"]', frame=f)
                for brow in (brow_l, brow_r):
                    if brow:
                        brow.location = (0.0, mood["brow"] * factor, 0.0)
                        brow.keyframe_insert("location", frame=f)
            if "Blink.L" in head:
                for f in (f0, f1):
                    head["Blink.L"] = 0.0; head["Blink.R"] = 0.0
                    head.keyframe_insert('["Blink.L"]', frame=f)
                    head.keyframe_insert('["Blink.R"]', frame=f)
                bf = f0 + 30 + (abs(hash(f"{cid}_{shot['id']}")) % 16)
                while bf + 5 < f1:
                    if not any(abs(bf - q) <= 6 for q in qa_frames):
                        for f, v in ((bf - 2, 0.0), (bf, 1.0), (bf + 3, 0.0)):
                            head["Blink.L"] = v; head["Blink.R"] = v
                            head.keyframe_insert('["Blink.L"]', frame=f)
                            head.keyframe_insert('["Blink.R"]', frame=f)
                    bf += 62
            if sk:
                rest = mood["mouth"]
                dialogs = [d for d in shot["dialog"] if d["speaker"] == cid]
                key_mouth(sk, f0, rest, 0.85 if rest != "Basis" else 0.0)
                for d in dialogs:
                    key_mouth(sk, max(f0, d["start"] - 3), rest, 0.80 if rest != "Basis" else 0.0)
                    key_visemes(sk, d["start"], d["end"], d["text"])
                    key_mouth(sk, min(f1, d["end"] + 3), rest, 0.85 if rest != "Basis" else 0.0)
                key_mouth(sk, f1, rest, 0.85 if rest != "Basis" else 0.0)
        if sk and sk.animation_data and sk.animation_data.action:
            for fc in iter_fcurves(sk.animation_data.action):
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"
                fc.update()
        ad.action = None; ad.use_nla = True
        strip = face_tracks[cid].strips.new(f"Akting_{cid}", 1, fa)
        strip.blend_type = "REPLACE"; strip.extrapolation = "HOLD"
        if hasattr(fa, "slots") and len(fa.slots) > 0:
            strip.action_slot = fa.slots[0]
        strip.frame_end = float(TOTAL_FRAMES)


def key_mouth(sk, frame, active, strength):
    for name in VISEME_NAMES + EXPR_MOUTH_NAMES:
        if name in sk.key_blocks:
            sk.key_blocks[name].value = strength if name == active else 0.0
            sk.key_blocks[name].keyframe_insert("value", frame=frame)


def key_visemes(sk, f_start, f_end, text):
    visemes = text_to_visemes(text)
    if not visemes:
        return
    span = max(1, f_end - f_start)
    step = span / max(1, len(visemes))
    if step < 3.2:
        visemes = visemes[::max(1, int(round(3.4 / step)))]
        step = span / max(1, len(visemes))
    for idx, vis in enumerate(visemes):
        f = int(round(f_start + idx * step))
        if f > f_end:
            break
        for kname in VISEME_NAMES + EXPR_MOUTH_NAMES:
            if kname in sk.key_blocks:
                sk.key_blocks[kname].value = 0.88 if (vis != "REST" and kname == vis) else 0.0
                sk.key_blocks[kname].keyframe_insert("value", frame=f)
    for kname in VISEME_NAMES + EXPR_MOUTH_NAMES:
        if kname in sk.key_blocks:
            sk.key_blocks[kname].value = 0.0
            sk.key_blocks[kname].keyframe_insert("value", frame=f_end)


# ---------------------------------------------------------------- cameras/meta
def build_cameras():
    sc = bpy.context.scene
    coll = bpy.data.collections.new("Kamera Shot")
    sc.collection.children.link(coll)
    for shot in SHOTS:
        cdata = bpy.data.cameras.new(f"Cam_{shot['id']}")
        cam = bpy.data.objects.new(f"Kamera_{shot['id']}", cdata)
        coll.objects.link(cam)
        cp = shot["camera"]; cx = ZONE_X[shot["env"]]
        target = Vector((cx + cp["target"][0], cp["target"][1], cp["target"][2]))
        az = math.radians(cp.get("az", -8.0)); dist = cp.get("dist", 13.0)
        cam.location = Vector((target.x + dist * math.sin(az),
                               target.y - dist * math.cos(az),
                               target.z + cp.get("elev", 0.4)))
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        cdata.type = "ORTHO"; cdata.ortho_scale = cp["ortho"]
        cdata.clip_start = 0.1; cdata.clip_end = 100.0
        mk = sc.timeline_markers.new(f"{shot['id']}_{shot['title']}", frame=shot["start"])
        mk.camera = cam
        if shot is SHOTS[0]:
            sc.camera = cam
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0; sc.cycles.diffuse_bounces = 0
    sc.cycles.glossy_bounces = 0; sc.cycles.transmission_bounces = 0
    sc.cycles.volume_bounces = 0; sc.cycles.transparent_max_bounces = 4
    sc.render.resolution_x = 962; sc.render.resolution_y = 720
    sc.render.resolution_percentage = 42; sc.render.fps = FPS
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.compression = 12
    sc.render.use_persistent_data = True
    sc.render.use_simplify = True; sc.render.simplify_subdivision_render = 1
    sc.render.dither_intensity = 0.0
    sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"


def fmt_srt(frame):
    sec = max(0.0, (frame - 1) / FPS)
    h, m = int(sec // 3600), int(sec % 3600 // 60)
    s, ms = int(sec % 60), int(round((sec - int(sec)) * 1000))
    if ms >= 1000:
        s += 1; ms -= 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_meta(out_dir):
    subs, srt, idx = [], [], 1
    for shot in SHOTS:
        for d in shot["dialog"]:
            label = CAST_SPECS[d["speaker"]]["name"] if d["speaker"] in CAST_SPECS else ""
            subs.append({"index": idx, "shotId": shot["id"], "speaker": d["speaker"],
                         "speakerLabel": label, "startFrame": d["start"], "endFrame": d["end"],
                         "text": d["text"],
                         "color": list(CAST_SPECS[d["speaker"]]["color"]) if d["speaker"] in CAST_SPECS else [255, 245, 220]})
            srt += [str(idx), f"{fmt_srt(d['start'])} --> {fmt_srt(d['end'])}",
                    f"{label}: {d['text']}" if label else d["text"], ""]
            idx += 1
    payload = {
        "id": SPEC["id"], "title": SPEC["title"], "kind": SPEC.get("kind", ""),
        "fps": FPS, "totalFrames": TOTAL_FRAMES, "durationSec": round(TOTAL_FRAMES / FPS, 2),
        "resolution": {"width": 404, "height": 302},
        "cast": {c: CAST_SPECS[c]["name"] for c in SPEC["cast"]},
        "usedCatalogActions": sorted({a for s in SHOTS for cfg in s["actors"].values() for a in cfg["actions"]}),
        "shotCount": len(SHOTS),
        "shots": [{"id": s["id"], "title": s["title"], "start": s["start"], "end": s["end"],
                   "framing": s.get("framing", ""), "env": s["env"], "qaFrame": s["qaFrame"],
                   "badge": s.get("badge"), "cardText": s.get("cardText"),
                   "characters": list(s["actors"].keys())} for s in SHOTS],
        "subtitles": subs,
        "sfx": SPEC.get("sfx", []),
    }
    (out_dir / "shot.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (out_dir / "subtitles.srt").write_text("\n".join(srt), encoding="utf-8")
    readme = [f"# {SPEC['title']}", "",
              f"- Jenis: {SPEC.get('kind','')} · Durasi {TOTAL_FRAMES/FPS:.0f} detik · {len(SHOTS)} shot · 404x302 stepped 12fps@24fps",
              f"- Pemeran: {', '.join(CAST_SPECS[c]['name'] for c in SPEC['cast'])}",
              "- Generator: `blender/tools/halo_cats/direct_video.py` + `spec.json` di folder ini",
              "- Subtitle terbakar di MP4 + `subtitles.srt`", ""]
    (out_dir / "README.md").write_text("\n".join(readme), encoding="utf-8")


def normalize_spec():
    global TOTAL_FRAMES
    cursor = 1
    for i, shot in enumerate(SHOTS):
        shot.setdefault("id", f"S{i+1:02d}")
        dur = int(round(shot["dur"] * FPS))
        shot["start"], shot["end"] = cursor, cursor + dur - 1
        shot["qaFrame"] = cursor + dur // 2
        cursor += dur
        dialogs = shot.get("dialog", [])
        if dialogs and "start" not in dialogs[0]:
            slot = dur / len(dialogs)
            for j, d in enumerate(dialogs):
                d["start"] = shot["start"] + int(j * slot) + 6
                d["end"] = shot["start"] + int((j + 1) * slot) - 8
        shot["dialog"] = dialogs
    TOTAL_FRAMES = cursor - 1


def main():
    global SPEC, SHOTS
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    spec_path = Path(argv[argv.index("--spec") + 1])
    if not spec_path.is_absolute():
        spec_path = ROOT / spec_path
    out_dir = Path(argv[argv.index("--out") + 1])
    if not out_dir.is_absolute():
        out_dir = ROOT / out_dir
    SPEC = json.loads(spec_path.read_text(encoding="utf-8"))
    SHOTS = SPEC["shots"]
    normalize_spec()
    envs = []
    for s in SHOTS:
        if s["env"] not in envs:
            envs.append(s["env"])
    for i, env in enumerate(envs):
        ZONE_X[env] = i * 18.0
    cast = setup_cast(SPEC["cast"])
    catalog = load_catalog_actions()
    env_roots = {env: build_env(env, ZONE_X[env]) for env in envs}
    animate(cast, catalog, env_roots)
    build_cameras()
    bpy.ops.file.pack_all()
    bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    bpy.context.preferences.filepaths.save_version = 0
    out_dir.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.frame_set(1)
    blend_out = out_dir / f"{SPEC['blendName']}.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out), compress=True)
    write_meta(out_dir)
    print(f"[direct] {SPEC['title']}: {len(SHOTS)} shot, {TOTAL_FRAMES} frame, "
          f"{blend_out} {blend_out.stat().st_size/1048576:.2f} MB", flush=True)


if __name__ == "__main__":
    main()
