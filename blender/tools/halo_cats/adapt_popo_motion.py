"""Adapt Popo's 71-action motion library and speech/viseme rig onto all compatible Halo cats.

Leaves every source file (`characters/<id>/halo/<Cat>_Halo.blend` and `halo-mata-hitam/`)
completely untouched. Builds self-contained copies under `characters/<id>/gerak-popo/`:
  - `<Cat>_Gerak_Popo.blend` (38-bone rig + Bingo eyelids + 4-finger hands + 21 speech viseme
    shape keys + all 71 `AN_Popo_*` Actions stacked on NLA track `Gerak Popo`, packed textures)
  - `gerak.json` (action catalog, frame ranges, prop/partner notes, speech viseme metadata, QA plan)
  - `README.md` (concise character documentation including prop/partner notes)

Usage (Blender 5.3):
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/adapt_popo_motion.py -- --build [cat_id ...]
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/adapt_popo_motion.py -- --check [cat_id ...]
  blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
      -P tools/halo_cats/adapt_popo_motion.py -- --render-qa <cat_id> <out_dir> [--gpu]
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

import build_popo_speech as speech
import profiles
import upgrade_halo_eyelids as eyelids

POPO_DIR = ROOT / "characters" / "popo"
PACKS_DIR = ROOT / "packs"
SCENES_DIR = ROOT / "scenes"
POPO_EXPR_BLEND = POPO_DIR / "Popo.blend"

COMPATIBLE_CATS = [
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

# Source packs in canonical order (total = 71 Actions covering 71/71 catalog exercises + 5 feline actions)
POPO_PACKS = [
    ("studi-gerak", PACKS_DIR / "studi-gerak" / "Popo_Studi.blend", PACKS_DIR / "studi-gerak" / "studi.json"),
    ("gerak-fisik", PACKS_DIR / "gerak-fisik" / "Popo_Fisik.blend", PACKS_DIR / "gerak-fisik" / "gerak.json"),
    ("gerak-kucing", PACKS_DIR / "gerak-kucing" / "Popo_Kucing.blend", PACKS_DIR / "gerak-kucing" / "gerak.json"),
    ("gerak-lari", PACKS_DIR / "gerak-lari" / "Popo_Lari.blend", PACKS_DIR / "gerak-lari" / "gerak.json"),
    ("gerak-benda", PACKS_DIR / "gerak-benda" / "Popo_Benda.blend", PACKS_DIR / "gerak-benda" / "gerak.json"),
    ("gerak-interaksi", PACKS_DIR / "gerak-interaksi" / "Popo_Interaksi.blend", PACKS_DIR / "gerak-interaksi" / "gerak.json"),
    ("gerak-akting", PACKS_DIR / "gerak-akting" / "Popo_Akting.blend", PACKS_DIR / "gerak-akting" / "gerak.json"),
]

STUDI_TITLES = {
    "AN_Popo_47_point": "Menunjuk dengan jari dan arah pandang",
    "AN_Popo_44_rub": "Mengusap telapak tangan",
    "AN_Popo_12_kicks": "Tendangan kecil bergantian",
    "AN_Popo_25_glance": "Melirik cepat ke samping",
    "AN_Popo_06_sway": "Mengayun badan santai",
    "AN_Popo_46_soften": "Melembutkan gestur dan tatapan",
    "AN_Popo_43_explain": "Menjelaskan dengan kedua tangan",
    "AN_Popo_49_present": "Menawarkan atau mempersembahkan",
}

# Explicit partner / prop requirements when staging each action in a full scene.
# All 71 actions run cleanly on the character rig itself (0 external constraints);
# actions listed below require scene props and/or secondary partner rigs for physical context.
PARTNER_REQUIREMENTS = {
    "AN_Popo_cradle": "Partner kucing kecil (pola Popo memakai Ido skala 0,417)",
    "AN_Popo_delayed_chase": "Partner pelari pengejar (pola Popo memakai Ido)",
    "AN_Popo_hallway_duo": "Partner pelari lorong (pola Popo memakai Ido)",
    "AN_Popo_carry_to_prone": "Partner kucing kecil digendong (Ido 0,48)",
    "AN_Popo_swing_child": "Partner kucing kecil diayun (Ido 0,48)",
    "AN_Popo_lift_from_ball": "Partner kucing kecil diangkat dari bola (Ido 0,48)",
    "AN_Popo_chair_to_hug": "Partner kucing kecil dipeluk (Ido 0,48)",
    "AN_Popo_eye_level_talk": "Partner anak sejajar mata (Ido 0,76)",
    "AN_Popo_wait_left_behind": "Partner dewasa berjalan pergi (Belang 1,16)",
    "AN_Popo_laugh_together": "Partner tertawa bersahutan (Bobol 0,92)",
    "AN_Popo_kneel_touch_shoulder": "Partner anak disentuh bahunya (Ido 0,68)",
    "AN_Popo_head_pat_receive": "Partner dewasa menepuk kepala (Belang 1,32)",
    "AN_Popo_door_peek_turns": "Partner mengintip bergiliran (Ido 0,62)",
    "AN_Popo_palms_respond": "Partner lawan bicara (Bobol 0,92)",
    "AN_Popo_let_runner_pass": "Partner pelari melintas (Ido 0,78)",
    "AN_Popo_hug_two_stairs": "Dua partner anak di tangga (Ido 0,62 + Bobol 0,62)",
    "AN_Popo_join_group_huddle": "Dua partner kelompok (Bobol 0,90 + Ido 0,78)",
    "AN_Popo_focus_art_and_person": "Partner lawan bicara di meja gambar (Bobol 0,94)",
    "AN_Popo_redirect_invite_lr": "Dua partner di kiri & kanan (Ido 0,78 + Bobol 0,86)",
}

PROP_REQUIREMENTS = {
    "AN_Popo_pickup": "Bintang / benda kecil lantai",
    "AN_Popo_catch": "Bola",
    "AN_Popo_chair": "Kursi",
    "AN_Popo_pounce": "Bola mini",
    "AN_Popo_run_chase": "Bola pengejar",
    "AN_Popo_stairs_hesitate": "Tangga",
    "AN_Popo_side_dodge": "Bola melintas",
    "AN_Popo_bed_glide": "Kasur",
    "AN_Popo_prone_land": "Kasur",
    "AN_Popo_walk_to_crawl": "Meja / kolong rendah",
    "AN_Popo_crawl_to_stand": "Meja / kolong rendah",
    "AN_Popo_ball_stand": "Bola yoga",
    "AN_Popo_table_peek": "Meja",
    "AN_Popo_ball_balance": "Bola yoga",
    "AN_Popo_chair_ride": "Kursi bergerak",
    "AN_Popo_cheek_talk": "Meja / tumpuan pipi",
    "AN_Popo_low_rise_cross": "Meja / kolong rendah",
    "AN_Popo_ball_bounce_duo": "Bola yoga",
    "AN_Popo_ball_push": "Bola yoga",
    "AN_Popo_ball_stairs": "Tangga + bola",
    "AN_Popo_ball_peek": "Bola yoga",
    "AN_Popo_table_hold_talk": "Meja + benda kecil",
    "AN_Popo_book_release": "Buku bacaan",
    "AN_Popo_push_chair_board": "Kursi + papan",
    "AN_Popo_carry_to_prone": "Bola yoga",
    "AN_Popo_swing_child": "Bola yoga",
    "AN_Popo_lift_from_ball": "Bola yoga",
    "AN_Popo_chair_to_hug": "Kursi",
    "AN_Popo_door_peek_turns": "Kusen & daun pintu berengsel",
    "AN_Popo_let_runner_pass": "Bola yoga",
    "AN_Popo_hug_two_stairs": "Tangga",
    "AN_Popo_prone_follow_ball": "Bola + karpet",
    "AN_Popo_balustrade_turn": "Pagar tangga (balustrade)",
    "AN_Popo_focus_art_and_person": "Meja gambar (drawing_sheet)",
    "AN_Popo_seated_answer": "Kasur (mattress)",
}

# 16 representative QA poses (4x4 Ringkas.png): 14 from all 7 motion packs + 2 close-up visemes
QA_CONTACT_SHEET = [
    {"id": "01", "kind": "action", "pack": "studi-gerak", "action": "AN_Popo_47_point", "localFrame": 14, "label": "01 Studi · Tunjuk 4 Jari"},
    {"id": "02", "kind": "action", "pack": "studi-gerak", "action": "AN_Popo_43_explain", "localFrame": 55, "label": "02 Studi · Jelaskan"},
    {"id": "03", "kind": "action", "pack": "gerak-fisik", "action": "AN_Popo_leap", "localFrame": 24, "label": "03 Fisik · Lompat"},
    {"id": "04", "kind": "action", "pack": "gerak-fisik", "action": "AN_Popo_feline", "localFrame": 48, "label": "04 Fisik · 4 Kaki"},
    {"id": "05", "kind": "action", "pack": "gerak-kucing", "action": "AN_Popo_stretch", "localFrame": 34, "label": "05 Kucing · Menggeliat"},
    {"id": "06", "kind": "action", "pack": "gerak-kucing", "action": "AN_Popo_pounce", "localFrame": 52, "label": "06 Kucing · Menerkam"},
    {"id": "07", "kind": "action", "pack": "gerak-lari", "action": "AN_Popo_run_chase", "localFrame": 24, "label": "07 Lari · Lari Samping"},
    {"id": "08", "kind": "action", "pack": "gerak-lari", "action": "AN_Popo_spin_star", "localFrame": 24, "label": "08 Lari · Pose Bintang"},
    {"id": "09", "kind": "action", "pack": "gerak-lari", "action": "AN_Popo_walk_to_crawl", "localFrame": 54, "label": "09 Lari · Merangkak"},
    {"id": "10", "kind": "action", "pack": "gerak-benda", "action": "AN_Popo_ball_balance", "localFrame": 30, "label": "10 Benda · Seimbang"},
    {"id": "11", "kind": "action", "pack": "gerak-benda", "action": "AN_Popo_table_peek", "localFrame": 50, "label": "11 Benda · Mengintip"},
    {"id": "12", "kind": "action", "pack": "gerak-interaksi", "action": "AN_Popo_laugh_together", "localFrame": 32, "label": "12 Interaksi · Tertawa"},
    {"id": "13", "kind": "action", "pack": "gerak-akting", "action": "AN_Popo_explain_to_hip", "localFrame": 72, "label": "13 Akting · Tolak Pinggang"},
    {"id": "14", "kind": "action", "pack": "gerak-akting", "action": "AN_Popo_plead_hands_cheek", "localFrame": 40, "label": "14 Akting · Tangan Pipi"},
    {"id": "15", "kind": "viseme", "pack": "bicara", "viseme": "Mouth A", "label": "15 Bicara · Viseme A"},
    {"id": "16", "kind": "viseme", "pack": "bicara", "viseme": "Mouth O", "label": "16 Bicara · Viseme O"},
]

SPEECH_VISEMES = [
    "Mouth A", "Mouth I", "Mouth U", "Mouth E", "Mouth O",
    "Mouth MBP", "Mouth FV", "Mouth SZ", "Mouth L", "Mouth TD",
]
SPEECH_EXPRESSIONS = [
    "Smile", "Grin", "Laugh", "Frown", "Quiver", "Snarl", "Smirk.L", "Smirk.R",
]

HEAD_PROPS = [
    "Blink.L", "Blink.R", "Jaw Open", "Mulut Manual",
    "Kelopak Senyum", "Kelopak Atas.L", "Kelopak Atas.R",
    "Kelopak Bawah.L", "Kelopak Bawah.R", "Squint Bawah.L", "Squint Bawah.R",
]
HAND_PROPS = ["Kepal", "Buka", "Tunjuk", "Genggam"]


def source_blend_for(cat_id: str) -> tuple[Path, str]:
    cap = cat_id.capitalize()
    mh = ROOT / "characters" / cat_id / "halo-mata-hitam" / f"{cap}_Halo.blend"
    if mh.exists():
        return mh, f"characters/{cat_id}/halo-mata-hitam/{cap}_Halo.blend"
    halo = ROOT / "characters" / cat_id / "halo" / f"{cap}_Halo.blend"
    return halo, f"characters/{cat_id}/halo/{cap}_Halo.blend"


def load_catalog() -> list[dict]:
    """Read metadata for all 71 Popo actions from the 7 Popo JSON manifests."""
    catalog = []
    cursor = 1
    idx = 1
    for pack_name, blend_path, json_path in POPO_PACKS:
        raw = json.loads(json_path.read_text(encoding="utf-8"))
        entries = raw["studies"] if pack_name == "studi-gerak" else raw
        for e in entries:
            act_name = e["action"]
            length = int(e["end"]) - int(e["start"]) + 1
            if pack_name == "studi-gerak":
                clips = [int(e["id"])]
                title = STUDI_TITLES.get(act_name, act_name)
                qa_local = max(1, min(length, length // 2))
            else:
                clips = [int(c) for c in e.get("clips", [])]
                title = e.get("title") or act_name
                qa_frames = e.get("qaFrames") or []
                qa_local = (int(qa_frames[len(qa_frames) // 2]) - int(e["start"]) + 1) if qa_frames else max(1, length // 2)
            req_prop = PROP_REQUIREMENTS.get(act_name)
            req_partner = PARTNER_REQUIREMENTS.get(act_name)
            catalog.append({
                "index": idx,
                "pack": pack_name,
                "sourceBlend": str(blend_path.relative_to(ROOT)),
                "action": act_name,
                "title": title,
                "clips": clips,
                "length": length,
                "start": cursor,
                "end": cursor + length - 1,
                "qaLocalFrame": qa_local,
                "qaFrame": cursor + qa_local - 1,
                "requiresProp": req_prop,
                "requiresPartner": req_partner,
                "soloClean": (req_prop is None and req_partner is None),
            })
            cursor += length
            idx += 1
    return catalog


def inject_smile_eye_nodes(arm: bpy.types.Object, fur_by_side: dict[str, tuple[float, float, float]]):
    """Add Kelopak Senyum curved smile-lid shader on SM_Mata.L/R using each cat's own head-fur color."""
    head = arm.pose.bones["Head"]
    eyelids.ensure_head_prop(head, "Kelopak Senyum", 0.0, "Tutup kedua mata dengan kelopak melengkung saat tersenyum")

    for side in ("L", "R"):
        eye = bpy.data.objects.get(f"SM_Mata.{side}")
        if eye is None or eye.type != "MESH":
            continue
        mesh = eye.data
        attr_name = "Lengkung senyum"
        if attr_name in mesh.attributes:
            mesh.attributes.remove(mesh.attributes[attr_name])
        arc = mesh.attributes.new(attr_name, "FLOAT", "POINT")
        for v in mesh.vertices:
            x, _, z = v.co
            arc.data[v.index].value = z - 0.043 + 0.080 * (x / 0.183) ** 2

        # Ensure slot 0 material is unique per side
        mat = mesh.materials[0]
        if mat is None or not mat.node_tree:
            continue
        if not mat.name.endswith(f".{side}"):
            tname = f"{mat.name}.{side}"
            smat = bpy.data.materials.get(tname)
            if smat is None:
                smat = mat.copy()
                smat.name = tname
            mesh.materials[0] = smat
            mat = smat

        tree = mat.node_tree
        if tree.nodes.get(attr_name):
            continue

        emit = next((n for n in tree.nodes if n.type == "EMISSION"), None)
        if emit is None or not emit.inputs[0].links:
            continue

        def add_control(driver):
            control = driver.variables.new()
            control.name = "smile"
            control.type = "SINGLE_PROP"
            control.targets[0].id = arm
            control.targets[0].data_path = head.path_from_id() + '["Kelopak Senyum"]'

        if mesh.shape_keys and mesh.shape_keys.animation_data and mesh.shape_keys.animation_data.drivers:
            for curve in mesh.shape_keys.animation_data.drivers:
                if "smile" not in [v.name for v in curve.driver.variables]:
                    add_control(curve.driver)
                    curve.driver.expression = f"({curve.driver.expression})*(1-smile)"

        fur_srgb = fur_by_side[side]
        fur_lin = (
            eyelids.srgb_to_linear(fur_srgb[0]),
            eyelids.srgb_to_linear(fur_srgb[1]),
            eyelids.srgb_to_linear(fur_srgb[2]),
            1.0,
        )
        luma = 0.2126 * fur_srgb[0] + 0.7152 * fur_srgb[1] + 0.0722 * fur_srgb[2]
        ink_lin = (0.004, 0.003, 0.003, 1.0) if luma < 0.30 else (0.015, 0.008, 0.005, 1.0)

        original = emit.inputs[0].links[0].from_socket
        attr_node = tree.nodes.new("ShaderNodeAttribute")
        attr_node.attribute_name = attr_node.name = attr_name
        attr_node.location = (-800, 840)

        def make_node(kind, label, x, y, *args):
            n = tree.nodes.new("ShaderNodeMixRGB" if kind == "MIX" else "ShaderNodeMath")
            if kind != "MIX":
                n.operation = kind
            n.location = (x, y)
            n.label = label
            for socket, value in zip(n.inputs, args):
                if isinstance(value, bpy.types.NodeSocket):
                    tree.links.new(value, socket)
                else:
                    socket.default_value = value
            return n.outputs[0]

        distance = make_node("ABSOLUTE", "Jarak ke lipatan", -570, 840, attr_node.outputs["Fac"])
        edge = make_node("SUBTRACT", "Bukaan mata", -360, 840, distance, 0.31)
        driver = edge.node.inputs[1].driver_add("default_value").driver
        add_control(driver)
        driver.expression = "0.31*(1-smile)"
        cover = make_node("MULTIPLY_ADD", "Tepi dalam", -140, 840, edge, 180.0, 1.65)
        skin = make_node("MULTIPLY_ADD", "Tepi luar", -140, 560, edge, 180.0, -0.65)
        cover.node.use_clamp = skin.node.use_clamp = True
        lid = make_node("MIX", "Garis dan kelopak", 80, 660, skin, ink_lin, fur_lin)
        color = make_node("MIX", "Kelopak Senyum", 490, 460, cover, original, lid)
        tree.links.new(color, emit.inputs[0])


def unwrap_existing_bingo_lid(mat: bpy.types.Material):
    """Restore original eye shader connection (e.g. Cupi heterochromia Color Ramp) before re-injecting eyelids."""
    if mat is None or not mat.node_tree:
        return
    nt = mat.node_tree
    src_node = nt.nodes.get("BingoLid_MixLine") or nt.nodes.get("BingoLid_MixRim")
    _, color_in = eyelids.find_color_output_node(nt)
    if src_node is not None and color_in is not None:
        orig_sock = src_node.inputs["A"].links[0].from_socket if src_node.inputs["A"].links else None
        orig_col = tuple(src_node.inputs["A"].default_value)
        for lnk in list(color_in.links):
            nt.links.remove(lnk)
        if orig_sock is not None:
            nt.links.new(orig_sock, color_in)
        else:
            color_in.default_value = orig_col
    eyelids.clear_bingo_lid_nodes(nt)


def upgrade_eyelids_in_memory(arm: bpy.types.Object):
    """Ensure full Bingo sliding eyelids + Kelopak Senyum on SM_Mata.L/R without touching source .blend."""
    head_pb = arm.pose.bones["Head"]
    eyelids.ensure_head_prop(head_pb, "Kelopak Senyum", 0.0, "Tutup mata senyum 2D (0=buka, 1=tutup)")
    for side in ("L", "R"):
        eyelids.ensure_head_prop(head_pb, f"Kelopak Atas.{side}", 0.0, "Turunkan kelopak mata atas ala Bingo/Bluey")
        eyelids.ensure_head_prop(head_pb, f"Kelopak Bawah.{side}", 0.0, "Naikkan kelopak mata bawah ala Bingo/Bluey")
        eyelids.ensure_head_prop(head_pb, f"Squint Bawah.{side}", 0.0, "Lengkungkan kelopak bawah (senyum/curiga)")

    fur_by_side = {side: eyelids.sample_head_fur_srgb(side) for side in ("L", "R")}

    # If the source blend already had BingoLid_* nodes (e.g. Cupi halo/), unwrap them first
    # so Kelopak Senyum connects cleanly to the original eye texture/Color Ramp shader.
    for side in ("L", "R"):
        mata = bpy.data.objects.get(f"SM_Mata.{side}")
        if mata is None:
            continue
        for slot_idx in range(min(2, len(mata.data.materials))):
            unwrap_existing_bingo_lid(mata.data.materials[slot_idx])

    # First inject curved Kelopak Senyum shader (underneath BingoLid nodes)
    inject_smile_eye_nodes(arm, fur_by_side)

    # Next add Mata_Z_Norm & Mata_X_Norm attributes (preserving Lengkung senyum!) and BingoLid_* nodes
    for side in ("L", "R"):
        mata = bpy.data.objects.get(f"SM_Mata.{side}")
        if mata is None:
            continue
        me = mata.data
        verts_m0 = {vi for p in me.polygons if p.material_index == 0 for vi in p.vertices} or set(range(len(me.vertices)))
        zs = [me.vertices[i].co.z for i in verts_m0]
        xs = [me.vertices[i].co.x for i in verts_m0]
        z_mid = 0.5 * (min(zs) + max(zs))
        z_half = max(1e-4, 0.5 * (max(zs) - min(zs)))
        x_mid = 0.5 * (min(xs) + max(xs))
        x_half = max(1e-4, 0.5 * (max(xs) - min(xs)))
        for attr_name in ("Mata_Z_Norm", "Mata_X_Norm"):
            if attr_name in me.attributes:
                me.attributes.remove(me.attributes[attr_name])
        att_z = me.attributes.new(name="Mata_Z_Norm", type="FLOAT", domain="POINT")
        att_x = me.attributes.new(name="Mata_X_Norm", type="FLOAT", domain="POINT")
        for i, v in enumerate(me.vertices):
            att_z.data[i].value = (v.co.z - z_mid) / z_half
            att_x.data[i].value = (v.co.x - x_mid) / x_half

        for slot_idx in range(min(2, len(me.materials))):
            mat = me.materials[slot_idx]
            if mat is None:
                continue
            is_rim = (slot_idx == 1) or ("Tepi mata" in mat.name)
            suffix = f".{side}"
            if not mat.name.endswith(suffix):
                tname = f"{mat.name}{suffix}"
                smat = bpy.data.materials.get(tname)
                if smat is None:
                    smat = mat.copy()
                    smat.name = tname
                me.materials[slot_idx] = smat
                mat = smat
            eyelids.inject_eyelid_nodes(mat, arm, side, is_rim=is_rim, fur_srgb=fur_by_side[side])

    eyelids.bind_lash_follow_top_lid(arm)


def install_four_finger_hands(arm: bpy.types.Object):
    """Install Popo's 4-finger articulated hand meshes onto SM_Lengan.L/R while keeping each cat's own materials."""
    # Read Popo's vertex group order and 4-finger meshes cleanly via library load
    with bpy.data.libraries.load(str(POPO_EXPR_BLEND), link=False) as (src, dst):
        dst.objects = [n for n in ("SM_Lengan.L", "SM_Lengan.R") if n in src.objects]

    loaded_arms = {}
    for obj in list(bpy.data.objects):
        if obj.name.startswith("SM_Lengan.L.") or (obj.name == "SM_Lengan.L" and len(obj.data.vertices) == 691):
            pass
    # Identify the newly appended objects (they are not linked to any collection in the scene)
    scene_objs = set(bpy.context.scene.collection.all_objects)
    for side in ("L", "R"):
        dst_obj = bpy.data.objects.get(f"SM_Lengan.{side}")
        if dst_obj is None:
            continue
        tpl_obj = next(
            (o for o in bpy.data.objects if o not in scene_objs and o.type == "MESH"
             and o.name.startswith(f"SM_Lengan.{side}") and len(o.data.vertices) == 691),
            None,
        )
        assert tpl_obj is not None, f"Failed to load 4-finger template SM_Lengan.{side} from {POPO_EXPR_BLEND}"

        cat_mats = list(dst_obj.data.materials)
        want_vgs = [vg.name for vg in tpl_obj.vertex_groups]
        if [vg.name for vg in dst_obj.vertex_groups] != want_vgs:
            dst_obj.vertex_groups.clear()
            for vg_name in want_vgs:
                dst_obj.vertex_groups.new(name=vg_name)

        new_mesh = tpl_obj.data.copy()
        new_mesh.name = f"Lengan.{side}_Expressive"
        new_mesh.materials.clear()
        for m in cat_mats:
            new_mesh.materials.append(m)
        dst_obj.data = new_mesh

        # Verify 100% skin weights intact
        weighted = sum(1 for v in dst_obj.data.vertices if len(v.groups) > 0)
        assert weighted == len(dst_obj.data.vertices), f"SM_Lengan.{side} lost skin weights ({weighted}/{len(dst_obj.data.vertices)})"

        # Add Hand.L/R custom properties
        hb = arm.pose.bones[f"Hand.{side}"]
        for pname in HAND_PROPS:
            hb[pname] = 0.0
            hb.id_properties_ui(pname).update(min=0.0, max=1.0, soft_min=0.0, soft_max=1.0, default=0.0)

        # Wire shape-key drivers to ARM_<Cat>
        sk = dst_obj.data.shape_keys
        if sk.animation_data and sk.animation_data.drivers:
            for d in list(sk.animation_data.drivers):
                sk.animation_data.drivers.remove(d)
        for pname in HAND_PROPS:
            kb = sk.key_blocks[pname]
            kb.value = 0.0
            drv = kb.driver_add("value").driver
            drv.type = "SCRIPTED"
            vlow = pname.lower()
            drv.expression = f"{vlow}/max(1,kepal+buka+tunjuk+genggam)"
            for var_prop in HAND_PROPS:
                v = drv.variables.new()
                v.name = var_prop.lower()
                v.type = "SINGLE_PROP"
                tgt = v.targets[0]
                tgt.id_type = "OBJECT"
                tgt.id = arm
                tgt.data_path = f'pose.bones["Hand.{side}"]["{var_prop}"]'

        # Clean up temporary template object
        bpy.data.objects.remove(tpl_obj, do_unlink=True)

    # Hide legacy drawn-on mitten-finger crease curves
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Jari tangan"):
            obj.hide_viewport = True
            obj.hide_render = True


def install_speech_viseme_rig(cat_id: str, arm: bpy.types.Object):
    """Install Popo's 21-shape-key deformable speech/viseme mouth onto SM_Rongga mulut."""
    scene = bpy.context.scene
    scene.frame_set(1)
    bpy.context.view_layer.update()

    obj = bpy.data.objects["SM_Rongga mulut"]
    head = bpy.data.objects["SM_Kepala"]
    transform = head.matrix_world.inverted() @ obj.matrix_world
    inverse = transform.inverted()
    direction = transform.to_3x3() @ Vector((0, 1, 0))

    def project(x, z):
        ok, hit, _, _ = head.ray_cast(transform @ Vector((x, -1, z)), direction)
        assert ok, (cat_id, x, z)
        return x, (inverse @ hit).y - 0.014, z

    faces = []
    for row in range(len(speech.MATERIALS)):
        for i in range(speech.COLS - 1):
            j = row * speech.COLS + i
            faces.append((j, j + speech.COLS, j + speech.COLS + 1, j + 1))

    mesh = bpy.data.meshes.new(f"Rongga bicara {cat_id.capitalize()}")
    mesh.from_pydata(speech.geometry(project, "Basis"), [], faces)
    old_mesh = obj.data
    for mat in old_mesh.materials:
        mesh.materials.append(mat)

    def _set_slot(idx, mat):
        while len(mesh.materials) <= idx:
            mesh.materials.append(mat)
        mesh.materials[idx] = mat

    # Rich dark maroon cavity + bright coral tongue contrast with crisp white teeth
    _set_slot(0, speech.flat_color(f"Rongga {cat_id.capitalize()}", (0.058, 0.005, 0.004)))
    _set_slot(1, speech.flat_color(f"Lidah {cat_id.capitalize()}", (0.82, 0.105, 0.075)))

    # Match mouth contour ink color to each cat's own palette smile color
    smile_rgb = profiles.rgba(profiles.palette(cat_id)["smile"])[:3]
    ink = speech.flat_color(f"Kontur mulut {cat_id.capitalize()}", smile_rgb)
    _set_slot(2, ink)
    mulut_obj = bpy.data.objects.get("Mulut")
    if mulut_obj and mulut_obj.data and len(mulut_obj.data.materials) > 0:
        mulut_obj.data.materials[0] = ink
    _set_slot(3, speech.flat_color(f"Gigi {cat_id.capitalize()}", (1.0, 0.98, 0.92)))
    _set_slot(4, speech.flat_color(f"Lidah Highlight {cat_id.capitalize()}", (0.93, 0.29, 0.25)))

    for p in mesh.polygons:
        p.material_index = speech.MATERIALS[p.index // (speech.COLS - 1)]
    mesh.update()
    if obj.data.shape_keys and obj.data.shape_keys.animation_data:
        for d in list(obj.data.shape_keys.animation_data.drivers):
            obj.data.shape_keys.animation_data.drivers.remove(d)
    obj.data = mesh
    if old_mesh and old_mesh.users == 0:
        bpy.data.meshes.remove(old_mesh)

    for name in ("Senyum.L", "Senyum.R"):
        s_obj = bpy.data.objects.get(name)
        if s_obj is not None:
            bpy.data.objects.remove(s_obj, do_unlink=True)

    ctrl = arm.pose.bones["Head"]
    ctrl["Mulut Manual"] = 0.0
    ctrl.id_properties_ui("Mulut Manual").update(
        min=0.0, max=1.0, default=0.0,
        description="1 untuk shape keys viseme manual, 0 untuk Jaw Open",
    )

    for name in speech.POSES:
        key = obj.shape_key_add(name=name, from_mix=False)
        if name == "Basis":
            continue
        key.value = 0.0
        for pt, xyz in zip(key.data, speech.geometry(project, name)):
            pt.co = xyz
        if name in ("Jaw Mid", "Jaw Open"):
            drv = key.driver_add("value").driver
            drv.type = "SCRIPTED"
            for variable, prop in (("v", "Jaw Open"), ("m", "Mulut Manual")):
                var = drv.variables.new()
                var.name = variable
                var.type = "SINGLE_PROP"
                var.targets[0].id = arm
                var.targets[0].data_path = f'pose.bones["Head"]["{prop}"]'
            drv.expression = "(1-m)*max(0,1-abs(2*v-1))" if name == "Jaw Mid" else "(1-m)*max(0,2*v-1)"


def clear_pose(arm: bpy.types.Object):
    for bone in arm.pose.bones:
        bone.matrix_basis.identity()
        for key in list(bone.keys()):
            if not key.startswith("_") and isinstance(bone[key], (int, float)):
                bone[key] = 0.0


def install_all_popo_actions(arm: bpy.types.Object, catalog: list[dict]):
    """Append all 71 AN_Popo_* actions and arrange them on NLA track `Gerak Popo`."""
    ad = arm.animation_data_create()
    ad.use_nla = True
    ad.action = None
    for tr in list(ad.nla_tracks):
        ad.nla_tracks.remove(tr)

    # Remove pre-existing actions from source Halo blend so only the 71 Popo actions remain
    for old_act in list(bpy.data.actions):
        bpy.data.actions.remove(old_act)

    # Load actions pack by pack
    by_pack: dict[str, list[str]] = {}
    for entry in catalog:
        by_pack.setdefault(entry["pack"], []).append(entry["action"])

    for pack_name, blend_path, _ in POPO_PACKS:
        want = by_pack.get(pack_name, [])
        if not want:
            continue
        with bpy.data.libraries.load(str(blend_path), link=False) as (src, dst):
            missing = [a for a in want if a not in src.actions]
            assert not missing, f"Missing actions in {blend_path}: {missing}"
            dst.actions = want

    track = ad.nla_tracks.new()
    track.name = "Gerak Popo"
    clear_pose(arm)

    for entry in catalog:
        act = bpy.data.actions[entry["action"]]
        act.use_fake_user = True
        strip = track.strips.new(entry["action"], entry["start"], act)
        strip.extrapolation = "NOTHING"
        if hasattr(act, "slots") and len(act.slots) > 0:
            strip.action_slot = act.slots[0]
        # Ensure strip length matches catalog exactly
        strip.action_frame_start = 1.0
        strip.action_frame_end = float(entry["length"])
        strip.frame_end = float(entry["end"])

    scene = bpy.context.scene
    scene.render.fps = 24
    scene.frame_start = 1
    scene.frame_end = catalog[-1]["end"]
    scene.frame_set(1)
    bpy.context.view_layer.update()


def write_readme(cat_id: str, out_dir: Path, src_rel: str, scale: float, catalog: list[dict]):
    cap = cat_id.capitalize()
    prof = profiles.profile(cat_id)
    solo_list = [e for e in catalog if e["soloClean"]]
    prop_only = [e for e in catalog if e["requiresProp"] and not e["requiresPartner"]]
    partner_list = [e for e in catalog if e["requiresPartner"]]

    lines = [
        f"# {cap} — Paket Adaptasi Pustaka Gerak Popo (71 Action + Rig Bicara)",
        "",
        f"- **Karakter:** `{cat_id}` ({prof.get('gender', '?')}, ukuran `{prof.get('sizeClass', '?')}`, skala `{scale:.2f}`)",
        f"- **Sumber rig (tidak diubah):** `{src_rel}` (`ARM_{cap}`, 38/38 tulang identik `ARM_Popo`)",
        f"- **File produksi:** `{cap}_Gerak_Popo.blend` (tekstur ter-pack, kelopak `BingoLid_*` + `Kelopak Senyum`, tangan 4 jari berartikulasi, rig bicara 21 shape key `SM_Rongga mulut`, dan 71 Action `AN_Popo_*` di NLA track `Gerak Popo`)",
        f"- **Total frame NLA:** `1–{catalog[-1]['end']}` ({catalog[-1]['end']} frame @ 24 fps, 71 Action dari 7 paket Popo)",
        f"- **Lembar QA Visual:** `Ringkas.png` (`4×4` = 16 pose: 14 sampel dari 7 paket gerak + 2 close-up viseme bicara `Mouth A` & `Mouth O`)",
        "",
        "## Rig Bicara & Viseme (`SM_Rongga mulut`)",
        "",
        "- Atur `Head[\"Mulut Manual\"] = 1.0` untuk memakai 10 viseme (`Mouth A`, `Mouth I`, `Mouth U`, `Mouth E`, `Mouth O`, `Mouth MBP`, `Mouth FV`, `Mouth SZ`, `Mouth L`, `Mouth TD`) dan 8 ekspresi (`Smile`, `Grin`, `Laugh`, `Frown`, `Quiver`, `Snarl`, `Smirk.L`, `Smirk.R`).",
        "- Atur `Head[\"Mulut Manual\"] = 0.0` (bawaan saat memutar 71 Action Popo) agar `Head[\"Jaw Open\"]` menggerakkan `Jaw Mid` / `Jaw Open` otomatis.",
        "",
        "## Catatan Penggunaan Action (Solo vs Membutuhkan Properti / Partner)",
        "",
        f"Seluruh **71/71 Action** terpasang dan berjalan bersih di `ARM_{cap}` (0 tulang hilang, 0 constraint eksternal, skala `{scale:.2f}` di `{cap} • Skala` menjaga kaki tidak amblas). Untuk menjaga ukuran `.blend` tetap ramping, mesh properti adegan dan rig partner sekunder tidak ikut di-bundle di file solo ini:",
        "",
        f"- **Siap pakai solo langsung ({len(solo_list)} Action):** seluruh `studi-gerak` (8), `AN_Popo_leap`, `AN_Popo_feline`, `AN_Popo_wake`, `AN_Popo_stretch`, `AN_Popo_wash`, 9 Action lari/akrobatik/putar solo, serta 3 Action akting solo (`AN_Popo_hold_doubt_gaze`, `AN_Popo_explain_to_hip`, `AN_Popo_plead_hands_cheek`).",
        f"- **Membutuhkan properti adegan saat dipentaskan ({len(prop_only)} Action):** gerak tubuh/IK bersih, namun membutuhkan properti agar kontak tangan/kaki terbaca kontekstual:",
    ]
    for e in prop_only:
        lines.append(f"  - `{e['action']}` (`{e['pack']}`, F{e['start']}–{e['end']}): butuh properti **{e['requiresProp']}**.")
    lines.append(f"- **Membutuhkan rig partner sekunder saat dipentaskan ({len(partner_list)} Action):** gerak tubuh/eyeline bersih, namun membutuhkan karakter partner (dan properti bila tercantum) di adegan:")
    for e in partner_list:
        extra = f" + properti **{e['requiresProp']}**" if e["requiresProp"] else ""
        lines.append(f"  - `{e['action']}` (`{e['pack']}`, F{e['start']}–{e['end']}): butuh **{e['requiresPartner']}**{extra}.")
    lines.append("")
    (out_dir / "README.md").write_text("\n".join(lines), encoding="utf-8")


def build_cat(cat_id: str, catalog: list[dict]):
    cap = cat_id.capitalize()
    src_blend, src_rel = source_blend_for(cat_id)
    assert src_blend.exists(), f"Missing source blend: {src_blend}"

    bpy.ops.wm.open_mainfile(filepath=str(src_blend))
    arm = bpy.data.objects.get(f"ARM_{cap}") or next(o for o in bpy.data.objects if o.type == "ARMATURE")
    if bpy.context.mode != "OBJECT":
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="OBJECT")

    # Reset animation before modifying meshes/raycasts
    if arm.animation_data:
        arm.animation_data.use_nla = False
        arm.animation_data.action = None
    clear_pose(arm)
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()

    # 1. Upgrade eyelids (Kelopak Senyum + BingoLid_*)
    upgrade_eyelids_in_memory(arm)
    # 2. Install 4-finger articulated hands preserving cat materials
    install_four_finger_hands(arm)
    # 3. Install 21-shape-key speech/viseme mouth rig
    install_speech_viseme_rig(cat_id, arm)
    # 4. Install all 71 Popo actions on NLA track
    install_all_popo_actions(arm, catalog)

    # Purge orphaned datablocks BEFORE packing so unused template textures never get packed
    for _ in range(3):
        bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    bpy.ops.file.pack_all()

    out_dir = ROOT / "characters" / cat_id
    out_dir.mkdir(parents=True, exist_ok=True)
    out_blend = out_dir / f"{cap}.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)

    scale = round(float(arm.parent.scale.z), 4) if arm.parent else 1.0

    # Build contact sheet plan resolved to absolute NLA frame numbers
    by_action = {e["action"]: e for e in catalog}
    qa_sheet = []
    for item in QA_CONTACT_SHEET:
        row = dict(item)
        if row["kind"] == "action":
            ent = by_action[row["action"]]
            lf = max(1, min(ent["length"], int(row["localFrame"])))
            row["localFrame"] = lf
            row["frame"] = ent["start"] + lf - 1
        qa_sheet.append(row)

    meta = {
        "character": cat_id,
        "title": f"{cap} · Pustaka Gerak Popo (71 Action + Bicara)",
        "armature": arm.name,
        "scale": scale,
        "sourceBlend": src_rel,
        "blend": f"{cap}.blend",
        "fps": 24,
        "totalFrames": catalog[-1]["end"],
        "actionCount": len(catalog),
        "speech": {
            "mesh": "SM_Rongga mulut",
            "mouthManualProp": "Mulut Manual",
            "visemes": SPEECH_VISEMES,
            "expressions": SPEECH_EXPRESSIONS,
            "shapeKeyCount": len(speech.POSES),
        },
        "qaContactSheet": qa_sheet,
        "actions": catalog,
    }
    (out_dir / "gerak.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    write_readme(cat_id, out_dir, src_rel, scale, catalog)
    size_mb = out_blend.stat().st_size / (1024 * 1024)
    print(f"[build] {cat_id}: {out_blend.name} ({size_mb:.2f} MB) | scale={scale} | actions={len(catalog)} | frames={catalog[-1]['end']}")


def check_cat(cat_id: str) -> dict:
    """Run strict numerical validation on characters/<cat_id>/<Cat>.blend."""
    cap = cat_id.capitalize()
    out_dir = ROOT / "characters" / cat_id
    blend_path = out_dir / f"{cap}.blend"
    json_path = out_dir / "gerak.json"
    assert blend_path.exists(), f"Missing {blend_path}"
    assert json_path.exists(), f"Missing {json_path}"
    meta = json.loads(json_path.read_text(encoding="utf-8"))

    bpy.ops.wm.open_mainfile(filepath=str(blend_path))
    scene = bpy.context.scene
    arm = bpy.data.objects.get(f"ARM_{cap}")
    assert arm is not None, f"Missing ARM_{cap}"
    assert len(arm.data.bones) == 38, f"{cat_id}: expected 38 bones, got {len(arm.data.bones)}"

    scale = float(arm.parent.scale.z) if arm.parent else 1.0
    assert abs(scale - meta["scale"]) < 1e-3, f"{cat_id}: scale mismatch {scale} vs {meta['scale']}"

    # Check Head & Hand custom properties
    head_pb = arm.pose.bones["Head"]
    for p in HEAD_PROPS:
        assert p in head_pb, f"{cat_id}: missing Head prop {p}"
    for side in ("L", "R"):
        hb = arm.pose.bones[f"Hand.{side}"]
        for p in HAND_PROPS:
            assert p in hb, f"{cat_id}: missing Hand.{side} prop {p}"
        lobj = bpy.data.objects[f"SM_Lengan.{side}"]
        assert len(lobj.data.vertices) == 691, f"{cat_id}: SM_Lengan.{side} not 4-finger (verts={len(lobj.data.vertices)})"
        assert set(HAND_PROPS).issubset(set(lobj.data.shape_keys.key_blocks.keys()))
        mata = bpy.data.objects[f"SM_Mata.{side}"]
        has_lid = any(
            m and m.node_tree and any(n.name.startswith("BingoLid_") for n in m.node_tree.nodes)
            for m in mata.data.materials
        )
        has_smile = any(
            m and m.node_tree and m.node_tree.nodes.get("Lengkung senyum") is not None
            for m in mata.data.materials
        )
        assert has_lid, f"{cat_id}: missing BingoLid_ shader on SM_Mata.{side}"
        assert has_smile, f"{cat_id}: missing Kelopak Senyum shader on SM_Mata.{side}"
        # Verify eye slot 0 Emission traces back to an Image Texture (catches broken/unlinked shader graphs)
        mat0 = mata.data.materials[0]
        nt0 = mat0.node_tree
        emit0 = next((n for n in nt0.nodes if n.type == "EMISSION"), None)
        assert emit0 is not None and emit0.inputs["Color"].links, f"{cat_id}: SM_Mata.{side} Emission unlinked"
        visited = set()
        stack = [emit0]
        found_tex = False
        while stack:
            cur = stack.pop()
            if cur in visited:
                continue
            visited.add(cur)
            if cur.type == "TEX_IMAGE" and cur.image is not None:
                found_tex = True
                break
            for inp in cur.inputs:
                for lnk in inp.links:
                    stack.append(lnk.from_node)
        assert found_tex, f"{cat_id}: SM_Mata.{side} shader chain disconnected from eye TEX_IMAGE!"

    # Check textures packed & valid
    packed_imgs = [i for i in bpy.data.images if i.name != "Render Result"]
    assert len(packed_imgs) >= 4, f"{cat_id}: expected >=4 images, got {len(packed_imgs)}"
    for img in packed_imgs:
        assert img.packed_file is not None, f"{cat_id}: unpacked image {img.name}"
        assert img.size[0] > 0 and img.size[1] > 0, f"{cat_id}: invalid image size {img.name}"

    # Check speech/viseme mesh & deformation
    mouth = bpy.data.objects["SM_Rongga mulut"]
    sk_names = set(mouth.data.shape_keys.key_blocks.keys())
    for k in speech.POSES:
        assert k in sk_names, f"{cat_id}: missing speech shape key {k}"

    # Check all 71 actions present, zero missing target bones, and NLA strips wired with action_slot
    ad = arm.animation_data
    assert ad is not None and ad.use_nla and len(ad.nla_tracks) == 1
    strips = list(ad.nla_tracks[0].strips)
    assert len(strips) == 71, f"{cat_id}: expected 71 NLA strips, got {len(strips)}"

    missing_bones = set()
    for ent, st in zip(meta["actions"], strips):
        act = st.action
        assert act is not None and act.name == ent["action"]
        assert st.action_slot is not None, f"{cat_id}: NLA strip {st.name} has no action_slot!"
        for layer in act.layers:
            for lstrip in layer.strips:
                for cb in lstrip.channelbags:
                    for fc in cb.fcurves:
                        dp = fc.data_path
                        if dp.startswith('pose.bones["'):
                            bn = dp.split('"')[1]
                            if bn not in arm.pose.bones:
                                missing_bones.add((act.name, bn))
    assert not missing_bones, f"{cat_id}: missing F-Curve bones {sorted(missing_bones)[:10]}"

    # Evaluate key frames across ALL 71 actions (5 sample frames per action = 355 evaluations)
    max_foot_ik_err = 0.0
    max_hand_ik_err = 0.0
    min_foot_local_z = 1e9
    min_foot_world_z = 1e9
    worst_foot_info = None
    worst_ik_info = None

    for ent in meta["actions"]:
        s, e = ent["start"], ent["end"]
        length = ent["length"]
        sample_frames = sorted({
            s,
            s + max(0, length // 4),
            ent["qaFrame"],
            s + max(0, (3 * length) // 4),
            e,
        })
        for f in sample_frames:
            scene.frame_set(f)
            bpy.context.view_layer.update()
            for side in ("L", "R"):
                ft = arm.pose.bones[f"Foot.{side}"]
                ikf = arm.pose.bones[f"IK_Foot.{side}"]
                ferr = (ft.head - ikf.head).length
                if ferr > max_foot_ik_err:
                    max_foot_ik_err = ferr
                    worst_ik_info = (ent["action"], f, f"Foot.{side}", round(ferr, 5))
                if ft.head.z < min_foot_local_z:
                    min_foot_local_z = ft.head.z
                    worst_foot_info = (ent["action"], f, f"Foot.{side}", round(ft.head.z, 4))
                wz = (arm.matrix_world @ ft.head).z
                if wz < min_foot_world_z:
                    min_foot_world_z = wz

                ikh = arm.pose.bones[f"IK_Hand.{side}"]
                if float(ikh.get("IK", 0.0)) > 0.99:
                    hnd = arm.pose.bones[f"Hand.{side}"]
                    herr = (hnd.head - ikh.head).length
                    if herr > max_hand_ik_err:
                        max_hand_ik_err = herr

    # Test speech viseme activation (Mulut Manual=1 + Mouth A/O deformation)
    ad.use_nla = False
    clear_pose(arm)
    head_pb["Mulut Manual"] = 1.0
    arm.update_tag()
    scene.frame_set(1)
    bpy.context.view_layer.update()
    basis_cos = [v.co.copy() for v in mouth.data.shape_keys.key_blocks["Basis"].data]
    viseme_deltas = {}
    deps = bpy.context.evaluated_depsgraph_get()
    for vname in ("Mouth A", "Mouth O", "Mouth I", "Smile"):
        for kb in mouth.data.shape_keys.key_blocks:
            if kb.name != "Basis":
                kb.value = 1.0 if kb.name == vname else 0.0
        bpy.context.view_layer.update()
        eo = mouth.evaluated_get(deps)
        me_eval = eo.to_mesh()
        md = max((v.co - b).length for v, b in zip(me_eval.vertices, basis_cos))
        eo.to_mesh_clear()
        viseme_deltas[vname] = round(float(md), 4)
        assert md > 0.02, f"{cat_id}: viseme {vname} deformation too small ({md})"
    # Reset visemes and verify Jaw Open + 4-finger Hand drivers work cleanly
    for kb in mouth.data.shape_keys.key_blocks:
        if kb.name != "Basis":
            kb.value = 0.0
    head_pb["Mulut Manual"] = 0.0
    head_pb["Jaw Open"] = 1.0
    arm.pose.bones["Hand.L"]["Tunjuk"] = 1.0
    arm.pose.bones["Hand.R"]["Kepal"] = 1.0
    arm.update_tag()
    scene.frame_set(2)
    bpy.context.view_layer.update()
    assert mouth.data.shape_keys.key_blocks["Jaw Open"].value > 0.95, f"{cat_id}: Jaw Open driver failed"
    assert bpy.data.objects["SM_Lengan.L"].data.shape_keys.key_blocks["Tunjuk"].value > 0.95, f"{cat_id}: Hand.L Tunjuk driver failed"
    assert bpy.data.objects["SM_Lengan.R"].data.shape_keys.key_blocks["Kepal"].value > 0.95, f"{cat_id}: Hand.R Kepal driver failed"

    # Strict thresholds matching Popo wave checks
    assert max_foot_ik_err <= 0.002, f"{cat_id}: Foot IK error too high: {worst_ik_info}"
    assert max_hand_ik_err <= 0.002, f"{cat_id}: Hand IK error too high: {max_hand_ik_err}"
    assert min_foot_local_z >= 0.140, f"{cat_id}: Foot sunk below floor threshold: {worst_foot_info}"

    result = {
        "character": cat_id,
        "scale": round(scale, 4),
        "actions": 71,
        "missingBones": 0,
        "maxFootIkErr": round(max_foot_ik_err, 5),
        "maxHandIkErr": round(max_hand_ik_err, 5),
        "minFootLocalZ": round(min_foot_local_z, 4),
        "minFootWorldZ": round(min_foot_world_z, 4),
        "worstFoot": worst_foot_info,
        "visemeDeltas": viseme_deltas,
        "sizeMb": round(blend_path.stat().st_size / (1024 * 1024), 2),
    }
    print(f"[check] PASS {cat_id}: footIK<={result['maxFootIkErr']} handIK<={result['maxHandIkErr']} minFootLocalZ={result['minFootLocalZ']} minFootWorldZ={result['minFootWorldZ']} viseme={viseme_deltas}")
    return result


def setup_render(use_gpu: bool):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 960
    sc.render.resolution_y = 720
    sc.render.resolution_percentage = 42
    sc.render.image_settings.file_format = "PNG"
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
                    print(f"[render] Using Cycles {dtype}: {devs}", flush=True)
                    return
            except Exception as exc:
                print(f"[render] {dtype} unavailable: {exc}", flush=True)
    sc.cycles.device = "CPU"


def aim_camera(cam: bpy.types.Object, target: Vector, az_deg: float, dist: float, elev_z: float, ortho_scale: float):
    az = math.radians(az_deg)
    cam.location = Vector((
        target.x + dist * math.sin(az),
        target.y - dist * math.cos(az),
        target.z + elev_z,
    ))
    direction = target - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = ortho_scale


def render_qa_frames(cat_id: str, out_dir: Path, use_gpu: bool):
    """Render all 16 QA tiles (14 motion poses + 2 close-up visemes) for one character."""
    cap = cat_id.capitalize()
    char_dir = ROOT / "characters" / cat_id
    blend_path = char_dir / f"{cap}.blend"
    meta = json.loads((char_dir / "gerak.json").read_text(encoding="utf-8"))

    bpy.ops.wm.open_mainfile(filepath=str(blend_path))
    setup_render(use_gpu)
    sc = bpy.context.scene
    arm = bpy.data.objects[f"ARM_{cap}"]
    cam = sc.camera
    scale = float(arm.parent.scale.z) if arm.parent else 1.0
    out_dir.mkdir(parents=True, exist_ok=True)

    # Ensure a crisp clean floor plane exists below shadow disks so floor grounding is clearly visible
    if "QA_Floor" not in bpy.data.objects:
        bpy.ops.mesh.primitive_plane_add(size=40.0, location=(0.0, 0.0, -0.008 * scale))
        fl = bpy.context.active_object
        fl.name = "QA_Floor"
        mat = bpy.data.materials.new("QA_Floor_Mat")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = (0.86, 0.84, 0.80, 1.0)
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(em.outputs[0], out.inputs["Surface"])
        fl.data.materials.append(mat)

    mouth = bpy.data.objects["SM_Rongga mulut"]
    head_pb = arm.pose.bones["Head"]
    shadow_objs = [o for o in bpy.data.objects if o.name.startswith(("SM_Bayangan", "SM_Kontak"))]

    for item in meta["qaContactSheet"]:
        tile_path = out_dir / f"tile_{item['id']}.png"
        if item["kind"] == "action":
            arm.animation_data.use_nla = True
            head_pb["Mulut Manual"] = 0.0
            for kb in mouth.data.shape_keys.key_blocks:
                if kb.name not in ("Basis", "Jaw Mid", "Jaw Open"):
                    kb.value = 0.0
            sc.frame_set(int(item["frame"]))
            arm.update_tag()
            bpy.context.view_layer.update()

            # Compute world bounding center of armature bones to keep moving actions nicely framed
            pts = [arm.matrix_world @ pb.head for pb in arm.pose.bones if not pb.name.startswith(("Pole_", "Gaze"))]
            xs = [p.x for p in pts]
            ys = [p.y for p in pts]
            zs = [p.z for p in pts]
            cx = 0.5 * (min(xs) + max(xs))
            cy = 0.5 * (min(ys) + max(ys))
            # Hide static origin shadow disks when character translates far from origin
            hips_w = arm.matrix_world @ arm.pose.bones["Hips"].head
            far_origin = (hips_w.x ** 2 + hips_w.y ** 2) ** 0.5 > 0.45 * scale
            for so in shadow_objs:
                so.hide_render = far_origin
            cz = max(0.95 * scale, 0.5 * (min(zs) + max(zs)) + 0.12 * scale)
            span = max(max(xs) - min(xs), max(zs) - min(zs))
            ortho = max(3.65 * scale, span * 1.48)
            az = -26.0
            if item["action"] in ("AN_Popo_run_chase", "AN_Popo_stretch", "AN_Popo_pounce", "AN_Popo_walk_to_crawl"):
                az = -38.0
            elif item["action"] in ("AN_Popo_explain_to_hip", "AN_Popo_plead_hands_cheek", "AN_Popo_laugh_together"):
                az = -14.0
            aim_camera(cam, Vector((cx, cy, cz)), az_deg=az, dist=11.0 * scale, elev_z=0.35 * scale, ortho_scale=ortho)
        else:
            # Close-up speech viseme pose
            arm.animation_data.use_nla = False
            sc.frame_set(1)
            clear_pose(arm)
            for so in shadow_objs:
                so.hide_render = False
            head_pb["Mulut Manual"] = 1.0
            for kb in mouth.data.shape_keys.key_blocks:
                if kb.name != "Basis":
                    kb.value = 1.0 if kb.name == item["viseme"] else 0.0
            if item["viseme"] == "Mouth O":
                arm.pose.bones["Brow.L"].location.y = 0.020
                arm.pose.bones["Brow.R"].location.y = 0.020
            arm.update_tag()
            bpy.context.view_layer.update()
            head_pos = arm.matrix_world @ head_pb.head
            target = Vector((head_pos.x, head_pos.y, head_pos.z + 0.48 * scale))
            aim_camera(cam, target, az_deg=-10.0, dist=8.0 * scale, elev_z=0.08 * scale, ortho_scale=1.65 * scale)

        sc.render.filepath = str(tile_path)
        bpy.ops.render.render(write_still=True)
        print(f"[render] {cat_id} tile {item['id']} ({item['label']}) -> {tile_path.name}", flush=True)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if "--build" in argv:
        cats = [a.lower() for a in argv if not a.startswith("--")] or COMPATIBLE_CATS
        catalog = load_catalog()
        assert len(catalog) == 71, f"Expected 71 catalog actions, got {len(catalog)}"
        for c in cats:
            assert c in COMPATIBLE_CATS, f"Incompatible cat id: {c}"
            build_cat(c, catalog)
    elif "--check" in argv:
        cats = [a.lower() for a in argv if not a.startswith("--")] or COMPATIBLE_CATS
        results = [check_cat(c) for c in cats]
        print(f"[check] ALL {len(results)}/{len(results)} PASSED")
    elif "--render-qa" in argv:
        idx = argv.index("--render-qa")
        cat_id = argv[idx + 1].lower()
        out_dir = Path(argv[idx + 2])
        use_gpu = "--gpu" in argv
        render_qa_frames(cat_id, out_dir, use_gpu=use_gpu)
    elif "--upgrade-speech" in argv:
        cats = [a.lower() for a in argv if not a.startswith("--")] or (["popo"] + COMPATIBLE_CATS)
        for cat_id in cats:
            cap = cat_id.capitalize()
            master_blend = ROOT / "characters" / cat_id / f"{cap}.blend"
            bpy.ops.wm.open_mainfile(filepath=str(master_blend))
            arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
            install_speech_viseme_rig(cat_id, arm)
            bpy.context.preferences.filepaths.save_version = 0
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_as_mainfile(filepath=str(master_blend), compress=True)
            print(f"[upgrade-speech] Updated {master_blend.relative_to(ROOT)}", flush=True)
    else:
        print("Specify --build, --check, --upgrade-speech, or --render-qa <cat_id> <out_dir>")
        sys.exit(2)


if __name__ == "__main__":
    main()
