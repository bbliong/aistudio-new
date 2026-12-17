"""Rig telapak kucing Halo. Default trial, --rollout memperbarui master.

Bentuk ulang telapak+jari mengikuti gambar ekspektasi user
(`.agent-handoff/target-tangan-kucing.webp`): tangan chubby 4 jari total
termasuk ibu jari, jari pendek gemuk membulat seperti lobus paw, pose
terbuka megar menghadap kamera dengan 4 lobus terpisah jelas, outline
cokelat lembut tingkat sedang, garis lekukan telapak kecil melengkung.

Kenapa mesh baru, bukan deformasi blob lama: telapak master adalah blob
profil menyamping satu lobus (ibu jari di belakang bidang telapak, takik
antar-jari hanya ~0,02) — deformasi siluet di koordinat paw terbukti
tertutup subsurf+outline dan lipatan permukaan. Jadi di file trial ini:

- Vertex telapak lama di `SM_Lengan.L/R` dikempiskan ke pergelangan di
  SEMUA shape key (Santai/Kepal/Buka/Tunjuk/Genggam + 4 driver tetap ada
  dan utuh, tapi morph lama tidak lagi membentuk tangan).
- Tangan baru `SM_TanganTrial.L/R`: kapsul telapak bulat + 3 lobus jari +
  lobus ibu jari diagonal + pergelangan, material bulu/kontur yang sama,
  outline inverted-hull `SM_TanganTrialKontur.L/R`, garis lekukan telapak
  `SM_GarisTelapakTrial.L/R`.
- Rig tulang per jari 4 jari x 2 ruas x 2 tangan (child `Hand.L/R`),
  skinning analitik di koordinat paw: bobot jari mengambil dari bobot
  Hand, pergelangan berbagi dengan Forearm.

Tanpa --rollout, path keluaran wajib memuat "trial". Klip lama tidak menganimasikan
tulang Finger*, jadi tanpa pose jari tangan trial tampil terbuka megar —
itu pose netral barunya; pose Kepal/Tunjuk/Genggam kini lewat tulang jari,
bukan morph lama (kekurangan yang disadari untuk proof ini).

Koordinat paw lokal: x lateral (negatif = sisi ibu jari), d jarak dari
pergelangan, z kedalaman (positif = depan telapak). Balik lateral supaya
ibu jari ada di atas ketika lengan dijulurkan seperti Meshy a5fe6ce7.
    x_b = side * (0.433 - x - 0.016*t),  t = clamp(d/0.105)
    y_b = -(0.188 + 0.014*t + z)
    z_b = 0.875 - 0.94*d

Konvensi pose tulang jari (kedua tangan sama):
    rotation_euler.x negatif = menekuk ke depan telapak (curl)
    rotation_euler.z         = menyebar (abduksi); tanda mengikuti sisi:
                               telunjuk/ibu jari L negatif, R positif;
                               kelingking kebalikannya.

Usage (Blender 5.3), dari root repo:
  blender -b blender/characters/popo/Popo.blend --factory-startup \
      --disable-autoexec --python-exit-code 1 \
      -P blender/tools/halo_cats/finger_rig_trial.py -- \
      --cat popo --check \
      --render-sheet /tmp/rig-jari-target-proof.png \
      --target-image .agent-handoff/target-tangan-kucing.webp

Output default: blender/characters/<cat>/trial/<Cat>_finger_rig_trial.blend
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

# Nama jari -> (base, mid, tip) dalam koordinat paw (x, d, z), mengikuti
# lobus tangan baru: telunjuk/tengah/kelingking di x -0,085/0/+0,085,
# ibu jari diagonal ke x -0,180. Revisi v2: ujung jari d 0,283..0,316
# (lebih panjang mendekati target, tetap gemuk: lebar lobus ~0,068,
# panjang tampak di atas telapak ~0,10).
FINGERS = {
    "Thumb": ((-0.095, 0.085, 0.010), (-0.142, 0.142, 0.014), (-0.180, 0.190, 0.014)),
    "Index": ((-0.085, 0.150, 0.004), (-0.085, 0.228, 0.004), (-0.085, 0.300, 0.004)),
    "Middle": ((0.000, 0.155, 0.004), (0.000, 0.238, 0.004), (0.000, 0.316, 0.004)),
    "Pinky": ((0.085, 0.145, 0.004), (0.085, 0.216, 0.004), (0.085, 0.283, 0.004)),
}

# Rentang falloff per jari: (along_start, along_full, distal_start, distal_full)
# along = seberapa jauh dari pergelangan bobot jari mengambil alih dari Hand;
# distal = transisi ruas pangkal (1) -> ruas ujung (2).
FALLOFF = {
    "Thumb": (0.065, 0.130, 0.120, 0.168),
    "Index": (0.130, 0.190, 0.200, 0.260),
    "Middle": (0.135, 0.195, 0.210, 0.270),
    "Pinky": (0.125, 0.185, 0.187, 0.245),
}

# Garis tengah lobus jari di koordinat paw x. Mask skinning berbasis jarak
# ke garis tengah ini (softmax): tepi siluet mengikuti jari terdekat secara
# penuh, alur antar-jari terbagi lembut.
FINGER_CENTER_X = {"Thumb": -0.140, "Index": -0.085, "Middle": 0.000, "Pinky": 0.085}
MASK_SIGMA = 0.028

# Bagian kapsul tangan baru: (pusat paw (x,d,z), jari-jari (rx,rd,rz),
# rotasi derajat di bidang x-d; positif memiringkan ujung ke -x/ibu jari).
HAND_PARTS = [
    ((0.000, 0.096, 0.000), (0.120, 0.109, 0.061), 0),
    ((0.000, 0.012, 0.000), (0.091, 0.101, 0.077), 0),
    ((-0.085, 0.214, 0.004), (0.035, 0.086, 0.035), 0),
    ((0.000, 0.223, 0.004), (0.035, 0.093, 0.036), 0),
    ((0.085, 0.205, 0.004), (0.034, 0.078, 0.034), 0),
    ((-0.132, 0.135, 0.014), (0.042, 0.075, 0.038), 38),
]

# Garis lekukan telapak: lekukan kecil MIRING asimetris di sisi ibu jari
# seperti target (bukan busur simetris yang terbaca seperti senyum):
# mulai tinggi di sisi ibu jari, turun melengkung ke tengah telapak.
CREASE_POINTS = [
    (-0.058, 0.122, 0.054),
    (-0.040, 0.106, 0.059),
    (-0.018, 0.094, 0.062),
    (0.008, 0.087, 0.062),
]


def clamp01(v: float) -> float:
    return max(0.0, min(1.0, float(v)))


def smoothstep(edge0: float, edge1: float, val: float) -> float:
    u = clamp01((val - edge0) / (edge1 - edge0))
    return u * u * (3.0 - 2.0 * u)


def finger_masks(x: float, d: float) -> dict:
    """Mask wilayah jari: softmax jarak ke garis tengah lobus (jumlah = 1)."""
    centers = dict(FINGER_CENTER_X)
    # Ibu jari diagonal: pangkal x~-0,10, ujung x~-0,165.
    centers["Thumb"] = max(-0.178, -0.10 - 0.48 * max(0.0, d - 0.08))
    raw = {}
    for name, cx in centers.items():
        w = math.exp(-(((x - cx) / MASK_SIGMA) ** 2))
        if name == "Thumb":
            w *= 1.0 - smoothstep(0.185, 0.25, d)  # di atas ujung ibu jari bukan ibu jari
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
    """Koordinat paw -> ruang armature, ibu jari ke sisi luar."""
    t = clamp01(d / 0.105)
    return (
        side * (0.433 - x - 0.016 * t),
        -(0.188 + 0.014 * t + z),
        0.875 - 0.94 * d,
    )


def armature_to_paw(side: float, xb: float, yb: float, zb: float):
    """Kebalikan paw_to_armature (untuk membaca vertex mesh yang ada)."""
    d = (0.875 - zb) / 0.94
    t = clamp01(d / 0.105)
    x = 0.433 - 0.016 * t - side * xb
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


def collapse_old_hand(arm, obj, side_str: str) -> int:
    """Kempiskan vertex telapak lama ke pergelangan di semua shape key.

    Shape key + driver dipertahankan (nama & jalur sama), tetapi blob lama
    tidak lagi membentuk tangan; Tinta di wilayah itu dinolkan supaya shell
    outline lama tidak menggores tangan baru.
    """
    from mathutils import Vector

    side = 1.0 if side_str == ".L" else -1.0
    m = arm.matrix_world.inverted() @ obj.matrix_world
    minv = m.inverted()
    basis = obj.data.shape_keys.key_blocks[0]
    paw = [armature_to_paw(side, *(m @ basis.data[i].co))
           for i in range(len(obj.data.vertices))]
    collapsed = []
    for i, (x, d, z) in enumerate(paw):
        if d > 0.01:
            f = 0.10
            collapsed.append((i, Vector(paw_to_armature(
                side, x * f, 0.005 + (d - 0.01) * f, z * f))))
    for key in obj.data.shape_keys.key_blocks:
        for i, co_arm in collapsed:
            key.data[i].co = minv @ co_arm
    tinta = obj.vertex_groups.get("Tinta")
    if tinta:
        for i, _ in collapsed:
            tinta.add([i], 0.0, "REPLACE")
    return len(collapsed)


def _skin_hand_object(arm, hand, side_str: str) -> dict:
    """Bobot analitik tangan kapsul: Forearm di pergelangan, Hand di telapak,
    ruas jari di lobus (finger_weights). Total bobot deformasi = 1."""
    side = 1.0 if side_str == ".L" else -1.0
    groups = {}
    for name in [f"Hand{side_str}", f"Forearm{side_str}", "Tinta"] + [
            bone_name(f, s, side_str) for f in FINGERS for s in (1, 2)]:
        groups[name] = hand.vertex_groups.get(name) or hand.vertex_groups.new(name=name)
    stats = {"verts": len(hand.data.vertices), "tip_distal_min": 1.0}
    for v in hand.data.vertices:
        x, d, _z = armature_to_paw(side, v.co.x, v.co.y, v.co.z)
        fore_w = 0.85 * (1.0 - smoothstep(-0.06, 0.04, d))
        rest = 1.0 - fore_w
        fracs = finger_weights(x, d)
        total_frac = sum(w1 + w2 for w1, w2 in fracs.values())
        groups[f"Forearm{side_str}"].add([v.index], fore_w, "REPLACE")
        groups[f"Hand{side_str}"].add([v.index], rest * (1.0 - total_frac), "REPLACE")
        for finger, (w1, w2) in fracs.items():
            groups[bone_name(finger, 1, side_str)].add([v.index], rest * w1, "REPLACE")
            groups[bone_name(finger, 2, side_str)].add([v.index], rest * w2, "REPLACE")
        groups["Tinta"].add([v.index], 0.9, "REPLACE")
        if d > 0.26:  # ujung jari: ruas ujung harus dominan
            distal = sum(w2 for _w1, w2 in fracs.values())
            stats["tip_distal_min"] = min(stats["tip_distal_min"], distal)
    return stats


def _crease_material(bpy, rollout=False):
    name = "Garis telapak" if rollout else "Garis telapak • trial"
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        nodes.clear()
        out = nodes.new("ShaderNodeOutputMaterial")
        emit = nodes.new("ShaderNodeEmission")
        emit.inputs["Color"].default_value = (0.42, 0.27, 0.17, 1.0)
        emit.inputs["Strength"].default_value = 1.0
        mat.node_tree.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    return mat



def parent_keep_world(obj, parent) -> None:
    """Parent-kan objek tangan ke hierarki lengan, transform dunia tetap.

    WAJIB: ekspor showcase menormalkan skala root (0,7 -> 1). Objek tangan
    tanpa parent mempertahankan skala 0,7-nya sendiri, sehingga posisi mesh
    di GLB terkalikan 0,7 sedangkan tulang/mesh lengan di ruang armature
    penuh -> tangan tampil kecil, melayang, dan copot dari pergelangan.
    """
    bpy = _bpy()
    if parent is None or obj.parent is parent:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    parent.select_set(True)
    bpy.context.view_layer.objects.active = parent
    bpy.ops.object.parent_set(type="OBJECT", keep_transform=True)


def build_hand(arm, side_str: str, rollout: bool = False) -> dict:
    """Bangun tangan kapsul chubby + outline inverted-hull + garis telapak."""
    bpy = _bpy()
    import bmesh
    from mathutils import Vector

    side = 1.0 if side_str == ".L" else -1.0
    # Idempoten: buang objek trial lama sisi ini.
    tag = "" if rollout else "Trial"
    for name in (f"SM_TanganTrial{side_str}", f"SM_TanganTrialKontur{side_str}",
                 f"SM_GarisTelapakTrial{side_str}", f"SM_Tangan{side_str}",
                 f"SM_TanganKontur{side_str}", f"SM_GarisTelapak{side_str}"):
        old = bpy.data.objects.get(name)
        if old:
            mesh = old.data
            bpy.data.objects.remove(old, do_unlink=True)
            if mesh.users == 0:
                bpy.data.meshes.remove(mesh)

    parts = []
    for i, ((cx, cd, cz), (rx, rd, rz), rot) in enumerate(HAND_PARTS):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, location=(0, 0, 0))
        ob = bpy.context.active_object
        a = math.radians(rot)
        for v in ob.data.vertices:
            # Bulatkan ujung seperti lobus Meshy. Pangkal masuk cukup jauh
            # ke telapak sehingga sambungannya tetap utuh saat ditekuk.
            t = v.co.y
            if i >= 2:
                t = math.copysign(1 - (1 - abs(t)) ** 1.6, t)
            px, py, pz = v.co.x * rx, t * rd, v.co.z * rz
            qx = px * math.cos(a) - py * math.sin(a)
            qd = px * math.sin(a) + py * math.cos(a)
            v.co = Vector(paw_to_armature(side, cx + qx, cd + qd, cz + pz))
        ob.matrix_world = arm.matrix_world.copy()
        parts.append(ob)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    hand = bpy.context.active_object
    # Satukan enam volume sebelum skinning. Permukaan yang saling tembus
    # menghasilkan garis palsu di pangkal jari dan pergelangan.
    hand.data.remesh_voxel_size = 0.007
    hand.data.use_remesh_preserve_volume = True
    bpy.ops.object.voxel_remesh()
    bm = bmesh.new()
    bm.from_mesh(hand.data)
    for _ in range(5):
        bmesh.ops.smooth_vert(bm, verts=list(bm.verts), factor=0.65,
                              use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges), "Telapak terbuka"
    bm.to_mesh(hand.data)
    bm.free()
    hand.name = f"SM_Tangan{tag}{side_str}"
    hand.data.name = hand.name
    # Center of the original paw on each side of the Halo frontal atlas.
    # V=0.85 samples the sleeve instead, leaving a stripe at the wrist.
    uv = hand.data.uv_layers.active or hand.data.uv_layers.new(name="UVMap")
    for loop in uv.data:
        loop.uv = (0.585 if side_str == ".L" else 0.460, 0.770)
    hand.data.materials.append(bpy.data.materials["01 • Bulu | UV"])
    for poly in hand.data.polygons:
        poly.use_smooth = True
    stats = _skin_hand_object(arm, hand, side_str)
    mod = hand.modifiers.new("Popo • deformasi", "ARMATURE")
    mod.object = arm
    sub = hand.modifiers.new("Permukaan • quad", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1

    # Outline cokelat lembut sedang: inverted hull (normals dibalik,
    # displace keluar 0,0085) dengan material kontur yang sama.
    outline = hand.copy()
    outline.data = hand.data.copy()
    outline.name = f"SM_Tangan{tag}Kontur{side_str}"
    outline.data.name = outline.name
    bpy.context.scene.collection.objects.link(outline)
    bm = bmesh.new()
    bm.from_mesh(outline.data)
    bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
    bm.to_mesh(outline.data)
    bm.free()
    outline.data.materials.clear()
    outline.data.materials.append(bpy.data.materials["02 • Kontur | UV"])
    dsp = outline.modifiers.new("Kontur • ketebalan", "DISPLACE")
    dsp.strength = -0.0055  # normal terbalik: negatif = mengembang keluar
    dsp.mid_level = 0.0

    # Garis lekukan telapak: tabung kecil mengikuti busur di depan telapak,
    # bobot Hand penuh (tidak ikut menekuk bersama jari).
    crease = _build_crease(arm, side_str, rollout)
    arm_parent = bpy.data.objects[f"SM_Lengan{side_str}"].parent
    for ob in (hand, outline, crease):
        parent_keep_world(ob, arm_parent)
    return {"hand": hand.name, "outline": outline.name, "crease": crease.name, **stats}


def _build_crease(arm, side_str: str, rollout: bool = False):
    bpy = _bpy()
    from mathutils import Vector

    side = 1.0 if side_str == ".L" else -1.0
    pts = [Vector(p) for p in CREASE_POINTS]
    # Catmull-Rom sampling busur.
    samples = []
    ext = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    for i in range(len(ext) - 3):
        p0, p1, p2, p3 = ext[i:i + 4]
        for j in range(8):
            t = j / 8.0
            samples.append(0.5 * ((2 * p1) + (-p0 + p2) * t
                                  + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                  + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    samples.append(pts[-1])
    radius, sides = 0.0028, 8
    verts, faces = [], []
    for i, p in enumerate(samples):
        tangent = (samples[min(i + 1, len(samples) - 1)]
                   - samples[max(i - 1, 0)]).normalized()
        normal = Vector((0, 0, 1))  # keluar telapak (paw z)
        binormal = tangent.cross(normal).normalized()
        normal = binormal.cross(tangent).normalized()
        for s in range(sides):
            a = 2 * math.pi * s / sides
            off = normal * (math.cos(a) * radius) + binormal * (math.sin(a) * radius)
            q = p + off
            verts.append(paw_to_armature(side, q.x, q.y, q.z))
        if i:
            base = (i - 1) * sides
            for s in range(sides):
                faces.append((base + s, base + (s + 1) % sides,
                              base + sides + (s + 1) % sides, base + sides + s))
    me = bpy.data.meshes.new(f"SM_GarisTelapak{'' if rollout else 'Trial'}{side_str}")
    me.from_pydata(verts, [], faces)
    me.update()
    crease = bpy.data.objects.new(me.name, me)
    bpy.context.scene.collection.objects.link(crease)
    crease.matrix_world = arm.matrix_world.copy()
    me.materials.append(_crease_material(bpy, rollout))
    for poly in me.polygons:
        poly.use_smooth = True
    vg = crease.vertex_groups.new(name=f"Hand{side_str}")
    vg.add(list(range(len(me.vertices))), 1.0, "REPLACE")
    mod = crease.modifiers.new("Popo • deformasi", "ARMATURE")
    mod.object = arm
    return crease


def _action_finger_paths(bpy) -> list:
    """Path fcurve yang menyentuh tulang Finger* di semua Action (harus kosong:
    klip lama tidak boleh menganimasikan tulang jari baru)."""
    hits = []
    for act in bpy.data.actions:
        fcurves = []
        if hasattr(act, "fcurves"):
            fcurves = list(act.fcurves)
        else:
            for layer in act.layers:
                for strip in layer.strips:
                    for bag in getattr(strip, "channelbags", []):
                        fcurves.extend(bag.fcurves)
        for fc in fcurves:
            if "Finger" in fc.data_path:
                hits.append(f"{act.name}:{fc.data_path}")
    return hits


def build_trial(cat: str, out_path: Path, rollout: bool = False) -> dict:
    bpy = _bpy()
    arm = bpy.data.objects.get(f"ARM_{cat.capitalize()}")
    if arm is None:  # fallback: armature pertama yang punya Hand.L
        arm = next(o for o in bpy.data.objects
                   if o.type == "ARMATURE" and "Hand.L" in o.data.bones)
    actions_before = sorted(a.name for a in bpy.data.actions)
    report = {"cat": cat, "armature": arm.name, "sides": {}}
    for side_str in (".L", ".R"):
        obj = bpy.data.objects[f"SM_Lengan{side_str}"]
        sk_before = [k.name for k in obj.data.shape_keys.key_blocks]
        drivers_before = []
        if obj.data.shape_keys.animation_data:
            drivers_before = [fc.data_path for fc in
                              obj.data.shape_keys.animation_data.drivers]
        bones = add_finger_bones(arm, side_str)
        collapsed = 0 if arm.get("finger_rig") else collapse_old_hand(arm, obj, side_str)
        hand_stats = build_hand(arm, side_str, rollout)
        sk_after = [k.name for k in obj.data.shape_keys.key_blocks]
        drivers_after = []
        if obj.data.shape_keys.animation_data:
            drivers_after = [fc.data_path for fc in
                             obj.data.shape_keys.animation_data.drivers]
        assert sk_before == sk_after, f"{obj.name}: shape key berubah {sk_before}->{sk_after}"
        assert drivers_before == drivers_after, f"{obj.name}: driver berubah"
        report["sides"][side_str] = {
            "bones": bones, "shape_keys": sk_after, "drivers": drivers_after,
            "collapsed_old_hand_verts": collapsed, **hand_stats,
        }
    # Verifikasi struktur: 16 tulang jari, parent ruas1=Hand, ruas2=ruas1,
    # Action lama utuh dan tidak ada yang menganimasikan tulang jari.
    finger_bones = [b for b in arm.data.bones if b.name.startswith("Finger")]
    assert len(finger_bones) == 16, [b.name for b in finger_bones]
    for b in finger_bones:
        side_str = ".L" if b.name.endswith(".L") else ".R"
        expected_parent = (f"Hand{side_str}" if b.name[-3] == "1"
                           else b.name[:-3] + "1" + side_str)
        assert b.parent and b.parent.name == expected_parent, (b.name, expected_parent)
        assert b.use_deform, b.name
    actions_after = sorted(a.name for a in bpy.data.actions)
    assert actions_before == actions_after, "daftar Action berubah"
    finger_paths = _action_finger_paths(bpy)
    assert not finger_paths, f"klip lama menyentuh tulang jari: {finger_paths}"
    if rollout:
        arm["finger_rig"] = "v3-paw"
        for side_str in (".L", ".R"):
            bpy.data.objects[f"SM_Tangan{side_str}"]["finger_rig"] = arm["finger_rig"]
    report["actions"] = len(actions_after)
    report["finger_bones"] = sorted(b.name for b in finger_bones)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(out_path), compress=True)
    report["out"] = str(out_path)
    return report


# ---------------------------------------------------------------------------
# Pose proof 6 panel target + render contact sheet target vs Blender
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


def _curl(arm, finger, side_str, deg1=62.0, deg2=54.0):
    arm.pose.bones[bone_name(finger, 1, side_str)].rotation_euler.x = -math.radians(deg1)
    arm.pose.bones[bone_name(finger, 2, side_str)].rotation_euler.x = -math.radians(deg2)


def _spread(arm, side_str, amounts):
    """Sebar jari (abduksi). amounts dalam konvensi tangan kiri (ibu jari/
    telunjuk positif = menjauhi tengah, kelingking negatif = menjauhi
    tengah, ibu jari negatif = melipat melintasi telapak); tanda dibalik
    otomatis untuk tangan kanan."""
    side = 1.0 if side_str == ".L" else -1.0
    for finger, deg in amounts.items():
        arm.pose.bones[bone_name(finger, 1, side_str)].rotation_euler.z = \
            -side * math.radians(deg)


# Rotasi lengan hasil sweep numerik (tulang Y Hand -> atas dunia, tulang Z
# Hand -> belakang dunia = telapak menghadap kamera depan). Diisi dari
# sweep; format (UpperArm xyz, Forearm xyz, Hand xyz) derajat tangan kanan,
# tangan kiri dicerminkan (x,z dibalik tandanya).
ARM_UP_R = ((-2, 0, 59), (118, -136, -34), (25, 28, 12))
ARM_HIP_R = ((2, 0, 8), (9, 113, 13), (-8, 74, 3))


def _apply_arm(arm, side_str, pose_r):
    mirror = 1.0 if side_str == ".R" else -1.0
    for bone, eul in zip(("UpperArm", "Forearm", "Hand"), pose_r):
        x, y, z = eul
        arm.pose.bones[f"{bone}{side_str}"].rotation_euler = (
            math.radians(mirror * x), math.radians(y), math.radians(mirror * z))


def pose_terbuka(arm, side=".R"):
    _apply_arm(arm, side, ARM_UP_R)
    _spread(arm, side, {"Thumb": 14, "Index": 9, "Middle": 0, "Pinky": -11})


def pose_melambai(arm, side=".R"):
    _apply_arm(arm, side, ARM_UP_R)
    # Tangan miring + jari rapat sedikit menekuk seperti melambai.
    arm.pose.bones[f"Hand{side}"].rotation_euler.z += math.radians(18)
    _spread(arm, side, {"Thumb": 8, "Index": 4, "Middle": 0, "Pinky": -5})
    for finger in ("Index", "Middle", "Pinky"):
        pb = arm.pose.bones[bone_name(finger, 1, side)]
        pb.rotation_euler.z += math.radians(10)
        _curl(arm, finger, side, 8, 10)


def pose_menunjuk(arm, side=".R"):
    _apply_arm(arm, side, ARM_UP_R)
    # Revisi v2: tekuk forearm menyamping supaya telunjuk lurus horizontal
    # ke samping seperti target (bukan mengarah ke atas). Sweep numerik:
    # Forearm.R rotation_euler.z +85 -> arah telunjuk dunia (+0,99, 0,16, 0);
    # +82 memberi sedikit angkat seperti panel target.
    mirror = 1.0 if side == ".R" else -1.0
    arm.pose.bones[f"Forearm{side}"].rotation_euler.z += mirror * math.radians(82)
    for finger in ("Middle", "Pinky"):
        _curl(arm, finger, side, 70, 60)
    _curl(arm, "Thumb", side, 62, 54)
    _spread(arm, side, {"Thumb": -42, "Index": 6})
    arm.pose.bones[bone_name("Index", 1, side)].rotation_euler.x = math.radians(6)


def pose_mengepal(arm, side=".R"):
    _apply_arm(arm, side, ARM_UP_R)
    for finger in ("Index", "Middle", "Pinky"):
        _curl(arm, finger, side, 72, 62)
    _curl(arm, "Thumb", side, 34, 28)
    _spread(arm, side, {"Thumb": -38})


def pose_pinggul(arm, side=".R"):
    _apply_arm(arm, side, ARM_HIP_R)
    # Revisi v2: forearm ditekuk supaya tangan menempel pinggul DI DEPAN
    # torso dan siku terbaca keluar (sweep 2 sumbu: Forearm.R x +30, z +10
    # -> tangan (-0,45, -0,24, 0,92), siku tetap (-0,48, -0,09, 1,15)).
    mirror = 1.0 if side == ".R" else -1.0
    fore = arm.pose.bones[f"Forearm{side}"]
    fore.rotation_euler.x += mirror * math.radians(30)
    fore.rotation_euler.z += mirror * math.radians(10)
    _spread(arm, side, {"Thumb": 6, "Index": 3, "Pinky": -4})


def pose_menggenggam(arm, side=".R"):
    _apply_arm(arm, side, ARM_UP_R)
    for finger in ("Index", "Middle", "Pinky"):
        _curl(arm, finger, side, 52, 48)
    _curl(arm, "Thumb", side, 30, 26)
    _spread(arm, side, {"Thumb": -22, "Index": 5, "Pinky": -6})


POSES = [
    ("1 Terbuka Megar", pose_terbuka),
    ("2 Melambai", pose_melambai),
    ("3 Menunjuk Satu Jari", pose_menunjuk),
    ("4 Mengepal", pose_mengepal),
    ("5 Di Pinggul", pose_pinggul),
    ("6 Menggenggam", pose_menggenggam),
]

# Kotak panel target (fraksi lebar/tinggi gambar ekspektasi 3x2 panel).
TARGET_BOXES = [
    (0.028, 0.165, 0.325, 0.495),
    (0.352, 0.165, 0.648, 0.495),
    (0.675, 0.165, 0.972, 0.495),
    (0.028, 0.565, 0.325, 0.890),
    (0.352, 0.565, 0.648, 0.890),
    (0.675, 0.565, 0.972, 0.890),
]


def render_sheet(arm, out_png: Path, target_image=None, tile=520):
    bpy = _bpy()
    from mathutils import Vector

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 0
    sc.render.resolution_x = tile
    sc.render.resolution_y = tile
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    if sc.world and sc.world.use_nodes:
        bg = sc.world.node_tree.nodes.get("Background")
        if bg:
            bg.inputs["Color"].default_value = (0.88, 0.92, 0.90, 1.0)
            bg.inputs["Strength"].default_value = 1.0
    cam_data = bpy.data.cameras.new("FingerProofCam")
    cam_data.type = "ORTHO"
    cam = bpy.data.objects.new("FingerProofCam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam

    # Bola kecil untuk pose menggenggam (render saja, tidak disimpan).
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=0.062)
    ball = bpy.context.active_object
    ball.name = "BolaGenggamProof"
    ball_mat = bpy.data.materials.new("Bola • proof")
    ball_mat.use_nodes = True
    nodes = ball_mat.node_tree.nodes
    nodes.clear()
    out_node = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = (0.85, 0.35, 0.25, 1.0)
    ball_mat.node_tree.links.new(emit.outputs["Emission"], out_node.inputs["Surface"])
    ball.data.materials.append(ball_mat)
    ball.hide_render = True

    # Tampilkan hanya lengan kanan + tangan trial (+ torso untuk pinggul);
    # objek lain disembunyikan selama render proof.
    keep = {"SM_TanganTrial.R", "SM_TanganTrialKontur.R",
            "SM_GarisTelapakTrial.R", "SM_Tangan.R", "SM_TanganKontur.R",
            "SM_GarisTelapak.R", "SM_Torso", "SM_Lengan.R",
            "BolaGenggamProof"}
    hidden = {}
    for ob in bpy.data.objects:
        hidden[ob.name] = ob.hide_render
        if ob.name not in keep:
            ob.hide_render = True

    work = Path(tempfile.mkdtemp(prefix="finger_proof_"))
    tiles = []
    try:
        for i, (label, pose_fn) in enumerate(POSES):
            _reset_pose(arm)
            pose_fn(arm, ".R")
            bpy.context.view_layer.update()
            hand_pb = arm.pose.bones["Hand.R"]
            head = arm.matrix_world @ hand_pb.head
            tail = arm.matrix_world @ hand_pb.tail
            finger_dir = (tail - head).normalized()
            target = head + finger_dir * 0.155 + Vector((-0.055, 0, 0))
            torso = bpy.data.objects.get("SM_Torso")
            arm_mesh = bpy.data.objects.get("SM_Lengan.R")
            if label.startswith("5"):
                # Panel pinggul: LENGAN kanan + tangan tampil penuh. Torso
                # disembunyikan di panel ini: materialnya sama dengan lengan
                # sehingga dari sudut mana pun lengan menyatu siluet torso
                # dan tidak terbaca (terbukti 3 iterasi render).
                if torso:
                    torso.hide_render = True
                if arm_mesh:
                    arm_mesh.hide_render = False
                cam_data.ortho_scale = 0.78
                target = head + finger_dir * 0.05 + Vector((-0.10, 0, 0.18))
            else:
                if torso:
                    torso.hide_render = True
                if arm_mesh:
                    arm_mesh.hide_render = True
                cam_data.ortho_scale = 0.45
            if label.startswith("6"):
                # Bola sedikit di belakang bidang jari agar lobus jari
                # yang menekuk tetap terbaca membungkus bola.
                palm = head + finger_dir * 0.085
                ball.location = palm + Vector((0, 0.012, 0))
                ball.hide_render = False
            else:
                ball.hide_render = True
            # Panel pinggul dari tiga perempat depan-samping: dari depan
            # persis lengan menyatu siluet torso (material sama), sudut ini
            # memisahkan lengan dari torso seperti panel target.
            cam_offset = Vector((0, -4, 0))
            cam.location = target + cam_offset
            cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
            png = work / f"tile_{i:02d}.png"
            sc.render.filepath = str(png)
            bpy.ops.render.render(write_still=True)
            tiles.append({"src": str(png), "label": label})
            print(f"[proof] tile {label}", flush=True)
    finally:
        for ob in bpy.data.objects:
            if ob.name in hidden:
                ob.hide_render = hidden[ob.name]
        bpy.data.objects.remove(ball, do_unlink=True)

    manifest = work / "sheet.json"
    manifest.write_text(json.dumps(
        {"out": str(out_png), "tiles": tiles, "tile": tile,
         "target": str(target_image) if target_image else None,
         "boxes": TARGET_BOXES,
         "title": "Proof tangan Popo megar — target (kiri) vs Blender trial (kanan)"},
        ensure_ascii=False), encoding="utf-8")
    compose = r"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
d = json.load(open(sys.argv[1]))
tile, pad, hdr, cap = d["tile"], 10, 52, 36
cols = 2 if d["target"] else 1
rows = len(d["tiles"])
W = cols * tile + (cols + 1) * pad
H = hdr + rows * (tile + cap + pad) + pad
sheet = Image.new("RGB", (W, H), (32, 28, 26))
dr = ImageDraw.Draw(sheet)
def font(size):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size)
dr.text((pad + 2, 12), d["title"], font=font(26), fill=(255, 255, 255))
target = Image.open(d["target"]).convert("RGB") if d["target"] else None
for i, t in enumerate(d["tiles"]):
    y = hdr + i * (tile + cap + pad)
    if target:
        tw, th = target.size
        x0, y0, x1, y1 = d["boxes"][i]
        crop = target.crop((int(x0 * tw), int(y0 * th), int(x1 * tw), int(y1 * th)))
        crop.thumbnail((tile, tile))
        bg = Image.new("RGB", (tile, tile), (245, 245, 240))
        bg.paste(crop, ((tile - crop.width) // 2, (tile - crop.height) // 2))
        sheet.paste(bg, (pad, y))
        dr.text((pad + 4, y + tile + 6), t["label"] + " — target", font=font(20), fill=(255, 255, 255))
    x = pad + (tile + pad if target else 0)
    sheet.paste(Image.open(t["src"]).convert("RGB").resize((tile, tile)), (x, y))
    dr.text((x + 4, y + tile + 6), t["label"] + " — Blender", font=font(20), fill=(255, 255, 255))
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
    parser.add_argument("--rollout", action="store_true",
                        help="tulis langsung ke master (proof v2 disetujui user)")
    parser.add_argument("--cats", default=None,
                        help="daftar kucing koma untuk --rollout, mis. popo,cupi")
    parser.add_argument("--target-image", default=None,
                        help="gambar ekspektasi target untuk kolom pembanding sheet")
    args = parser.parse_args(argv)

    bpy = _bpy()
    repo = Path(__file__).resolve().parents[3]
    if args.rollout:
        cats = [c.strip().lower() for c in (args.cats or args.cat).split(",") if c.strip()]
        reports = []
        for cat in cats:
            master = repo / "blender" / "characters" / cat / f"{cat.capitalize()}.blend"
            bpy.ops.wm.open_mainfile(filepath=str(master))
            rep = build_trial(cat, master, rollout=True)
            print(f"[rollout] {cat}: 16 tulang jari + tangan megar -> {master.name}", flush=True)
            reports.append(rep)
        print(json.dumps(reports, indent=2, ensure_ascii=False))
        if args.check:
            for rep in reports:
                assert len(rep["finger_bones"]) == 16, rep["cat"]
                for info in rep["sides"].values():
                    assert info["tip_distal_min"] > 0.55, rep["cat"]
            print("[rollout] check OK", len(reports), "kucing")
        return reports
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
            assert info["verts"] > 1000, info
            assert info["tip_distal_min"] > 0.55, info
            assert set(info["shape_keys"]) == {"Santai", "Kepal", "Buka", "Tunjuk", "Genggam"}
            assert len(info["drivers"]) == 4, info
        print("[proof] check OK")
    if args.render_sheet:
        arm = bpy.data.objects[report["armature"]]
        target = Path(args.target_image) if args.target_image else None
        if target and not target.is_absolute():
            target = repo / target
        render_sheet(arm, Path(args.render_sheet), target_image=target)
    return report


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
