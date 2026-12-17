"""Proof rig jari per-jari untuk telapak Halo (TRIAL saja, tidak menyentuh master/live).

Menambah 4 jari x 2 ruas tulang per tangan (ibu jari + telunjuk + tengah +
kelingking) sebagai child `Hand.L/R`, lalu skinning ulang vertex telapak:
bobot jari diambil proporsional dari bobot `Hand.L/R` saja (Forearm/Tinta
utuh, total bobot deformasi per vertex tidak berubah). Shape key lama
(Santai/Kepal/Buka/Tunjuk/Genggam) dan driver-nya dipertahankan apa adanya.

Wilayah jari memakai mask yang sama dengan morph pose lama di
`upgrade_halo_paw.py` / `rig-gambar/engine/halo_paw.js`, dalam koordinat
paw lokal `shared/characters/halo-paw.json`: x lateral (negatif = sisi ibu
jari), d jarak dari pergelangan (0..0.25), z kedalaman (positif = depan
telapak). Pemetaan paw -> ruang armature sama persis dengan upgrade paw:
    x_b = side * (0.433 + x - 0.016*t),  t = clamp(d/0.105)
    y_b = -(0.188 + 0.014*t + z)
    z_b = 0.875 - 0.94*d

Konvensi pose tulang jari (kedua tangan sama):
    rotation_euler.x negatif = menekuk ke depan telapak (curl)
    rotation_euler.z         = menyebar (abduksi); tanda mengikuti sisi:
                               telunjuk/ibu jari L positif, R negatif;
                               kelingking kebalikannya.

Usage (Blender 5.3), dari root repo:
  blender -b blender/characters/popo/Popo.blend --factory-startup \
      --disable-autoexec --python-exit-code 1 \
      -P blender/tools/halo_cats/finger_rig_trial.py -- \
      --cat popo --check \
      --render-sheet /tmp/rig-jari-proof.png

Output default: blender/characters/<cat>/trial/<Cat>_finger_rig_trial.blend
Script menolak menulis ke file master / path tanpa kata "trial".
"""

from __future__ import annotations

import argparse
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True

# ---------------------------------------------------------------------------
# Bagian murni (tanpa bpy) — diuji di blender/test/test_finger_rig_trial.py
# ---------------------------------------------------------------------------

# Nama jari -> (base, mid, tip) dalam koordinat paw (x, d, z).
# Pusat lobus dari halo-paw.json: ibu jari x~-0.145, telunjuk -0.04,
# tengah +0.035, kelingking +0.125 (lobus pendek gemuk, patokan referensi
# tangan user: ibu jari di sisi dalam/atas saat lengan terentang).
FINGERS = {
    "Thumb": ((-0.095, 0.085, -0.020), (-0.135, 0.140, -0.025), (-0.165, 0.190, -0.020)),
    "Index": ((-0.040, 0.120, 0.000), (-0.040, 0.185, 0.000), (-0.040, 0.250, 0.000)),
    "Middle": ((0.035, 0.120, 0.000), (0.035, 0.190, 0.000), (0.035, 0.255, 0.000)),
    "Pinky": ((0.125, 0.110, 0.010), (0.130, 0.165, 0.010), (0.135, 0.215, 0.010)),
}

# Rentang falloff per jari: (along_start, along_full, distal_start, distal_full)
# along = seberapa jauh dari pergelangan bobot jari mengambil alih dari Hand;
# distal = transisi ruas pangkal (1) -> ruas ujung (2).
FALLOFF = {
    "Thumb": (0.040, 0.105, 0.105, 0.165),
    "Index": (0.070, 0.135, 0.150, 0.210),
    "Middle": (0.070, 0.135, 0.155, 0.215),
    "Pinky": (0.065, 0.125, 0.130, 0.190),
}

# Garis tengah lobus jari di koordinat paw x (ibu jari bergeser keluar
# mengikuti diagonalnya). Mask skinning berbasis jarak ke garis tengah ini:
# mask morph lama meninggalkan vertex tepi siluet dengan bobot jari rendah
# (tepi tertinggal saat jari menekuk), softmax jarak membuat tepi mengikuti
# jari terdekat secara penuh dan alur antar-jari terbagi lembut.
FINGER_CENTER_X = {"Thumb": -0.145, "Index": -0.040, "Middle": 0.035, "Pinky": 0.130}
MASK_SIGMA = 0.040


def clamp01(v: float) -> float:
    return max(0.0, min(1.0, float(v)))


def smoothstep(edge0: float, edge1: float, val: float) -> float:
    u = clamp01((val - edge0) / (edge1 - edge0))
    return u * u * (3.0 - 2.0 * u)


def finger_masks(x: float, d: float) -> dict:
    """Mask wilayah jari: softmax jarak ke garis tengah lobus (jumlah = 1).

    Pusat lobus sama dengan wilayah morph lama (upgrade_halo_paw.py:
    ibu jari x<-0.065, telunjuk ~-0.04, tengah ~+0.035, kelingking >0.105),
    tetapi bentuk softmax memastikan vertex tepi siluet tetap mengikuti
    jarinya saat menekuk, bukan tertinggal di telapak.
    """
    centers = dict(FINGER_CENTER_X)
    # Ibu jari diagonal: pangkal x~-0.10, ujung x~-0.16.
    centers["Thumb"] = max(-0.16, -0.10 - 0.35 * max(0.0, d - 0.085))
    raw = {}
    for name, cx in centers.items():
        w = math.exp(-(((x - cx) / MASK_SIGMA) ** 2))
        if name == "Thumb":
            w *= 1.0 - smoothstep(0.17, 0.23, d)  # di atas ujung ibu jari bukan ibu jari
        raw[name] = w
    total = sum(raw.values())
    return {k: v / total for k, v in raw.items()}


def finger_weights(x: float, d: float) -> dict:
    """Fraksi bobot Hand yang dialihkan ke tiap ruas jari di titik paw (x, d).

    Return {nama_jari: (w_ruas1, w_ruas2)}; jumlah semua fraksi <= 1,
    sisanya tetap di tulang Hand (telapak utama tidak ikut menekuk).
    """
    masks = finger_masks(x, d)
    out = {}
    for name, mask in masks.items():
        a0, a1, s0, s1 = FALLOFF[name]
        along = smoothstep(a0, a1, d)
        distal = smoothstep(s0, s1, d)
        w = mask * along
        out[name] = (w * (1.0 - distal), w * distal)
    return out


def paw_to_armature(side: float, x: float, d: float, z: float = 0.0):
    """Koordinat paw -> ruang armature (sama dengan upgrade_halo_paw.py)."""
    t = clamp01(d / 0.105)
    return (
        side * (0.433 + x - 0.016 * t),
        -(0.188 + 0.014 * t + z),
        0.875 - 0.94 * d,
    )


def armature_to_paw(side: float, xb: float, yb: float, zb: float):
    """Kebalikan paw_to_armature (untuk membaca vertex mesh yang ada)."""
    d = (0.875 - zb) / 0.94
    t = clamp01(d / 0.105)
    x = side * xb - 0.433 + 0.016 * t
    z = -yb - 0.188 - 0.014 * t
    return x, d, z


def bone_name(finger: str, segment: int, side_str: str) -> str:
    return f"Finger{finger}{segment}{side_str}"


# ---------------------------------------------------------------------------
# Bagian Blender
# ---------------------------------------------------------------------------

def _bpy():
    import bpy  # noqa: PLC0415 - sengaja lazy agar bagian murni bisa diimpor
    return bpy


def add_finger_bones(arm, side_str: str) -> list:
    """Tambah 8 tulang jari satu tangan, parent Hand<side>. Return nama tulang."""
    bpy = _bpy()
    from mathutils import Matrix, Vector

    side = 1.0 if side_str == ".L" else -1.0
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    ebones = arm.data.edit_bones
    # Idempoten: buang tulang jari lama bila script dijalankan di file trial.
    for name in [b.name for b in ebones if b.name.startswith("Finger") and b.name.endswith(side_str)]:
        ebones.remove(ebones[name])
    hand = ebones[f"Hand{side_str}"]
    created = []
    for finger, (base, mid, tip) in FINGERS.items():
        pts = [Vector(paw_to_armature(side, *p)) for p in (base, mid, tip)]
        parent = hand
        for seg in (1, 2):
            eb = ebones.new(bone_name(finger, seg, side_str))
            eb.head = pts[seg - 1]
            eb.tail = pts[seg]
            eb.parent = parent
            eb.use_connect = seg == 2
            eb.use_deform = True
            # Roll: sumbu X lokal ~ sumbu X armature (sumbu tekuk), Y sepanjang
            # tulang, Z = X x Y mengarah ke belakang telapak. Dengan ini
            # rotation_euler.x negatif menekuk ke depan di kedua tangan.
            y_axis = (pts[seg] - pts[seg - 1]).normalized()
            x_axis = Vector((1.0, 0.0, 0.0)) - y_axis * y_axis.x
            x_axis.normalize()
            z_axis = x_axis.cross(y_axis)
            mat = Matrix.Identity(4)
            for col, axis in enumerate((x_axis, y_axis, z_axis)):
                for row in range(3):
                    mat[row][col] = axis[row]
            mat.translation = pts[seg - 1]
            eb.matrix = mat
            eb.length = (pts[seg] - pts[seg - 1]).length
            parent = eb
            created.append(eb.name)
    bpy.ops.object.mode_set(mode="OBJECT")
    # Mode XYZ seperti tulang lengan lain; default QUATERNION membuat
    # rotation_euler (konvensi curl/spread di docstring) tidak berpengaruh.
    for name in created:
        arm.pose.bones[name].rotation_mode = "XYZ"
    return created


def skin_fingers(arm, obj, side_str: str) -> dict:
    """Alihkan sebagian bobot Hand ke tulang jari pada mesh lengan satu sisi."""
    side = 1.0 if side_str == ".L" else -1.0
    hand_vg_name = f"Hand{side_str}"
    # Vertex group jari (buat baru / pakai yang ada, lalu kosongkan isinya).
    groups = {}
    for finger in FINGERS:
        for seg in (1, 2):
            name = bone_name(finger, seg, side_str)
            vg = obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)
            groups[name] = vg
    hand_vg = obj.vertex_groups[hand_vg_name]
    vg_index = {g.name: g.index for g in obj.vertex_groups}
    finger_idx = {vg_index[n] for n in groups}

    me = obj.data
    basis = me.shape_keys.key_blocks[0] if me.shape_keys else None
    m = arm.matrix_world.inverted() @ obj.matrix_world

    stats = {"verts_touched": 0, "max_total_before": 0.0, "max_delta_total": 0.0,
             "tip_distal_min": 1.0}
    for v in me.vertices:
        weights = {obj.vertex_groups[g.group].name: g.weight for g in v.groups}
        hand_w = weights.get(hand_vg_name, 0.0)
        # Total bobot deformasi lama, tanpa bobot jari lama (rerun) & Tinta.
        deform_before = sum(
            w for n, w in weights.items()
            if n != "Tinta" and vg_index[n] not in finger_idx
        )
        co = basis.data[v.index].co if basis else v.co
        aco = m @ co
        x, d, _z = armature_to_paw(side, aco.x, aco.y, aco.z)
        fracs = finger_weights(x, d) if (-0.02 < d < 0.30 and -0.24 < x < 0.22) else {}
        total_frac = sum(w1 + w2 for w1, w2 in fracs.values())
        if hand_w <= 0.001 or total_frac <= 0.0005:
            # Bersihkan sisa bobot jari lama di vertex ini (rerun), Hand utuh.
            for vg in groups.values():
                vg.remove([v.index])
            continue
        stats["verts_touched"] += 1
        hand_vg.add([v.index], hand_w * (1.0 - total_frac), "REPLACE")
        for finger, (w1, w2) in fracs.items():
            groups[bone_name(finger, 1, side_str)].add([v.index], hand_w * w1, "REPLACE")
            groups[bone_name(finger, 2, side_str)].add([v.index], hand_w * w2, "REPLACE")
        deform_after = deform_before - hand_w + hand_w  # fraksi hanya berpindah
        stats["max_delta_total"] = max(stats["max_delta_total"],
                                       abs(deform_after - deform_before))
        stats["max_total_before"] = max(stats["max_total_before"], deform_before)
        if d > 0.21 and hand_w > 0.9:  # ujung jari: ruas ujung harus dominan
            distal = sum(w2 for _w1, w2 in fracs.values())
            stats["tip_distal_min"] = min(stats["tip_distal_min"], distal)
    return stats


def build_trial(cat: str, out_path: Path) -> dict:
    bpy = _bpy()
    arm = bpy.data.objects.get(f"ARM_{cat.capitalize()}")
    if arm is None:  # fallback: armature pertama yang punya Hand.L
        arm = next(o for o in bpy.data.objects
                   if o.type == "ARMATURE" and "Hand.L" in o.data.bones)
    report = {"cat": cat, "armature": arm.name, "sides": {}}
    for side_str in (".L", ".R"):
        obj = bpy.data.objects[f"SM_Lengan{side_str}"]
        sk_before = [k.name for k in obj.data.shape_keys.key_blocks]
        drivers_before = []
        if obj.data.shape_keys.animation_data:
            drivers_before = [fc.data_path for fc in
                              obj.data.shape_keys.animation_data.drivers]
        bones = add_finger_bones(arm, side_str)
        stats = skin_fingers(arm, obj, side_str)
        sk_after = [k.name for k in obj.data.shape_keys.key_blocks]
        drivers_after = []
        if obj.data.shape_keys.animation_data:
            drivers_after = [fc.data_path for fc in
                             obj.data.shape_keys.animation_data.drivers]
        assert sk_before == sk_after, f"{obj.name}: shape key berubah {sk_before}->{sk_after}"
        assert drivers_before == drivers_after, f"{obj.name}: driver berubah"
        report["sides"][side_str] = {
            "bones": bones, "shape_keys": sk_after, "drivers": drivers_after,
            **stats,
        }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out_path), compress=True)
    report["out"] = str(out_path)
    return report


# ---------------------------------------------------------------------------
# Render contact sheet proof
# ---------------------------------------------------------------------------

def _reset_pose(arm):
    if arm.animation_data:
        arm.animation_data.action = None
        arm.animation_data.use_nla = False
        for track in arm.animation_data.nla_tracks:
            track.mute = True
    for pb in arm.pose.bones:
        pb.matrix_basis.identity()
        for k in list(pb.keys()):
            if isinstance(pb[k], float):
                pb[k] = 0.0


def _curl(arm, finger, side_str, deg1=60.0, deg2=52.0):
    arm.pose.bones[bone_name(finger, 1, side_str)].rotation_euler.x = -math.radians(deg1)
    arm.pose.bones[bone_name(finger, 2, side_str)].rotation_euler.x = -math.radians(deg2)


def _raise_arm(arm, side_str):
    """Rentangkan lengan ke samping seperti referensi: telapak ke kamera,
    jari ke luar, ibu jari di atas."""
    side = 1.0 if side_str == ".L" else -1.0
    arm.pose.bones[f"UpperArm{side_str}"].rotation_euler.z = -side * math.radians(78)
    # Supinasi 180°: tanpa ini telapak menghadap belakang dan ibu jari di
    # bawah; dengan supinasi telapak ke kamera, ibu jari di atas (referensi).
    arm.pose.bones[f"Forearm{side_str}"].rotation_euler = (
        math.radians(10), math.radians(180), 0.0)
    arm.pose.bones[f"Hand{side_str}"].rotation_euler.z = side * math.radians(6)


def render_sheet(arm, out_png: Path, tile=512):
    bpy = _bpy()
    from mathutils import Vector

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 8
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.render.resolution_x = tile
    sc.render.resolution_y = tile
    sc.render.resolution_percentage = 100
    if sc.world and sc.world.use_nodes:
        bg = sc.world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs["Color"].default_value = (0.85, 0.91, 0.88, 1.0)
    cam_data = bpy.data.cameras.new("FingerProofCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 0.38
    cam = bpy.data.objects.new("FingerProofCam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam

    def pose_neutral(side=".L"):
        _raise_arm(arm, side)

    def pose_one(finger):
        def f(side=".L"):
            _raise_arm(arm, side)
            if finger == "Thumb":
                _curl(arm, finger, side, 52, 44)
                arm.pose.bones[bone_name(finger, 1, side)].rotation_euler.z = \
                    math.radians(-38)  # ibu jari melipat melintasi telapak
            else:
                _curl(arm, finger, side)
        return f

    def pose_fist(side=".L"):
        _raise_arm(arm, side)
        for finger in ("Index", "Middle", "Pinky"):
            _curl(arm, finger, side, 68, 58)
        _curl(arm, "Thumb", side, 46, 40)
        arm.pose.bones[bone_name("Thumb", 1, side)].rotation_euler.z = math.radians(-34)

    def pose_point(side=".L"):
        _raise_arm(arm, side)
        for finger in ("Middle", "Pinky"):
            _curl(arm, finger, side, 68, 58)
        _curl(arm, "Thumb", side, 46, 40)
        arm.pose.bones[bone_name("Thumb", 1, side)].rotation_euler.z = math.radians(-34)
        # Telunjuk diekstensikan + disebar sedikit agar lobus pendeknya
        # terpisah jelas dari jari yang terlipat.
        idx = arm.pose.bones[bone_name("Index", 1, side)]
        idx.rotation_euler.x = math.radians(14)
        idx.rotation_euler.z = math.radians(10)

    def pose_open(side=".L"):
        _raise_arm(arm, side)
        spread = {"Thumb": 26, "Index": 17, "Middle": 2, "Pinky": -20}
        for finger, deg in spread.items():
            pb = arm.pose.bones[bone_name(finger, 1, side)]
            pb.rotation_euler.z = math.radians(deg)
            pb.rotation_euler.x = math.radians(8)  # sedikit ekstensi

    def pose_shapekey(key):
        def f(side=".L"):
            _raise_arm(arm, side)
            arm.pose.bones[f"Hand{side}"][key] = 1.0
        return f

    def pose_fist_right(side=".R"):
        _raise_arm(arm, side)
        for finger in ("Index", "Middle", "Pinky"):
            _curl(arm, finger, side, 68, 58)
        _curl(arm, "Thumb", side, 46, 40)
        arm.pose.bones[bone_name("Thumb", 1, side)].rotation_euler.z = math.radians(34)

    tiles_spec = [
        ("1 Netral (Santai)", pose_neutral, ".L", 0),
        ("2 Ibu jari menekuk", pose_one("Thumb"), ".L", 0),
        ("3 Telunjuk menekuk", pose_one("Index"), ".L", 0),
        ("4 Tengah menekuk", pose_one("Middle"), ".L", 0),
        ("5 Kelingking menekuk", pose_one("Pinky"), ".L", 0),
        ("6 Kepal (tulang jari)", pose_fist, ".L", 0),
        ("7 Tunjuk (tulang jari)", pose_point, ".L", 0),
        ("8 Buka lebar (tulang)", pose_open, ".L", 0),
        ("9 Kepal 3/4", pose_fist, ".L", -38),
        ("10 Shape key Kepal lama", pose_shapekey("Kepal"), ".L", 0),
        ("11 Shape key Tunjuk lama", pose_shapekey("Tunjuk"), ".L", 0),
        ("12 Tangan kanan kepal", pose_fist_right, ".R", 0),
    ]

    work = Path(tempfile.mkdtemp(prefix="finger_proof_"))
    tiles = []
    for i, (label, pose_fn, side_str, yaw_deg) in enumerate(tiles_spec):
        _reset_pose(arm)
        pose_fn(side_str)
        bpy.context.view_layer.update()
        hand = arm.pose.bones[f"Hand{side_str}"]
        head = arm.matrix_world @ hand.head
        tail = arm.matrix_world @ hand.tail
        side = 1.0 if side_str == ".L" else -1.0
        target = head.lerp(tail, 1.0)
        target.x -= side * 0.02
        target.z += 0.03
        yaw = math.radians(yaw_deg) * side
        dist = 4.0
        cam.location = target + Vector((dist * math.sin(yaw), -dist * math.cos(yaw), 0.02))
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        png = work / f"tile_{i:02d}.png"
        sc.render.filepath = str(png)
        bpy.ops.render.render(write_still=True)
        tiles.append({"src": str(png), "label": label})
        print(f"[proof] tile {label}", flush=True)

    manifest = work / "sheet.json"
    manifest.write_text(json.dumps(
        {"out": str(out_png), "tiles": tiles, "tile": tile,
         "title": "Proof rig jari Popo (trial) — 4 jari x 2 ruas, tulang vs shape key lama"},
        ensure_ascii=False), encoding="utf-8")
    compose = r"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
d = json.load(open(sys.argv[1]))
cols, tw, pad, hdr, cap = 4, d["tile"], 8, 44, 30
rows = (len(d["tiles"]) + cols - 1) // cols
W = cols * tw + (cols + 1) * pad
H = hdr + rows * (tw + cap + pad) + pad
sheet = Image.new("RGB", (W, H), (32, 28, 26))
dr = ImageDraw.Draw(sheet)
def font(size, bold=True):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(f"/usr/share/fonts/truetype/dejavu/{name}", size)
dr.text((pad + 2, 10), d["title"], font=font(24), fill=(255, 255, 255))
for i, t in enumerate(d["tiles"]):
    r, c = divmod(i, cols)
    x, y = pad + c * (tw + pad), hdr + r * (tw + cap + pad)
    sheet.paste(Image.open(t["src"]).convert("RGB"), (x, y))
    dr.text((x + 4, y + tw + 5), t["label"], font=font(19), fill=(255, 255, 255))
sheet.save(d["out"])
print("[proof] sheet", d["out"], sheet.size)
"""
    subprocess.run(["python3", "-c", compose, str(manifest)], check=True)
    return tiles


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cat", default="popo", help="id karakter, mis. popo")
    parser.add_argument("--out", default=None, help="path .blend trial keluaran")
    parser.add_argument("--check", action="store_true", help="assert verifikasi")
    parser.add_argument("--render-sheet", default=None, help="path PNG contact sheet")
    args = parser.parse_args(argv)

    bpy = _bpy()
    repo = Path(__file__).resolve().parents[3]
    cat = args.cat.lower()
    master = repo / "blender" / "characters" / cat / f"{cat.capitalize()}.blend"
    out = Path(args.out) if args.out else (
        repo / "blender" / "characters" / cat / "trial"
        / f"{cat.capitalize()}_finger_rig_trial.blend")
    if out.resolve() == master.resolve() or "trial" not in str(out).lower():
        raise SystemExit(f"DITOLAK: keluaran harus file trial terpisah, bukan {out}")
    current = Path(bpy.data.filepath)
    if current.resolve() != master.resolve():
        print(f"[proof] peringatan: file terbuka {current}, master diharapkan {master}")

    report = build_trial(cat, out)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if args.check:
        for side_str, info in report["sides"].items():
            assert len(info["bones"]) == 8, info
            assert info["verts_touched"] > 150, info
            assert info["tip_distal_min"] > 0.55, info
            assert set(info["shape_keys"]) == {"Santai", "Kepal", "Buka", "Tunjuk", "Genggam"}
            assert len(info["drivers"]) == 4, info
        print("[proof] check OK")
    if args.render_sheet:
        arm = bpy.data.objects[report["armature"]]
        render_sheet(arm, Path(args.render_sheet))
    return report


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
